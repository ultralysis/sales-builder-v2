## Context

See `proposal.md` for motivation and `specs/` for the required behaviour.
`docs/legacy-sales-builder-analysis.md` records how the legacy backend works; this design refers to its sections instead of repeating them.

Constraints that shape the approach:

- `comphp/index.php` routes `destination=<ns\Class>` to `classes\<ns>\<Class>::go($settingVars)` and prints the returned array as JSON (analysis section 1).
  Before `go()` runs, `AccessebilityChecker` checks the session, `settingsGateway` maps `projectID` to a client settings class, and `RedisCache` may answer the whole request from cache.
  After `go()`, the response is stored in that cache unless the destination is excluded.
- `AccessebilityChecker` and `db\QueryHandler` live in the shared library outside this `comphp` checkout, so their exact behaviour is not visible here.
  The legacy PIN flow is in the frontend repo, at `sales-builder/projectv5/php/classes/PinAuthenticate.php`.
- Client settings constructors read `$_REQUEST['GID']` and `$_REQUEST['filtered_territory']` and splice them into SQL (for example `FerreroSalesBuilderV5.php` lines 19 and 65-92).
- Labels come from `client_config.csv_column`; `UlConfig::buildFilter` reads them from `settingVars->clientConfiguration` with `array_search`, which takes the first matching row.
- The whole-response cache key is the request URL only (`RedisCache::prepareCommonHash` hashes `REQUEST_URI`, with `projectID` decoded).
  A POST body is not part of the key, which is why the live apps add a random `getRandomId` to POST URLs.
  The key is not scoped to the user either, so a cached response is shared by every user of the project.
- The legacy Sales Builder frontend calls the same-origin path `/comphp/index.php`, mostly with GET, and always sends `projectType=sales-builder` and `v=v4` (`sales-builder/projectv5/js/services/sendRequestService.js`).
  With `v=v4`, `settingsGateway` picks `FerreroSalesBuilderV5` for project 497 and `PandgMultsDailySalesBuilderV4` for project 781.
- Customer colours live in `data_color_config` on the project-manager database, ranked project over client over global and matched on the customer name (`InitialiseProject::getGidColorConfig`).
- Hosts: staging is `staging.ultralysis.com` and live is `insight4.ultralysis.com`, both serving `/comphp/index.php`.
- `comphp` has no automated tests and no Composer setup.
- The Angular app is an empty Angular 22 scaffold (standalone, zoneless, Vitest with jsdom).
- Both repos use the branch `montasir_development-16738` for this work.

## Goals / Non-Goals

**Goals:**

- One `tabappv2` code path for every Sales Builder project, driven by its existing configuration.
- A small, typed JSON contract between Angular and `tabappv2` that later steps extend without breaking.
- No request value reaches SQL unless it matched a known value first.
- Logic that can be tested without a database lives in plain classes and functions, on both sides.

**Non-Goals:**

- Changing any existing `comphp` file, legacy endpoint or legacy frontend.
- A new authentication mechanism or a PIN page.
- Store attributes beyond customer, store name and store number (the prototype's town line is dropped for now).
- Offline support.

## Decisions

### 1. One PHP class per resource under `classes/tabappv2/`

```
comphp/classes/tabappv2/
  StoryBuilderBase.php     extends config\UlConfig; init, envelope, errors, shared lookups
  ProjectConfig.php        destination=tabappv2\ProjectConfig
  Territories.php          destination=tabappv2\Territories
  Stores.php               destination=tabappv2\Stores   (full list, or search)
  domain/                  plain PHP, no globals, no DB
    LevelSettings.php      parses level_to_chart_settings, resolves labels
    ProjectShape.php       territory mode, store list mode from pm_config values
    StoreMatcher.php       search, sorting, 50-row cap
    CustomerColours.php    customer colour ranking
    InputGuard.php         whitelist checks for territory, customer, search text
  tests/                   PHPUnit tests for domain/
```

`destination` already selects the class, so an `action` switch is unnecessary.
Each resource stays small and maps to one Angular call.
The alternative, one `StoryBuilderPage` with an `action` switch like `SalesBuilder5Page`, recreates the 1900-line class this rebuild replaces.

`domain/` classes receive plain arrays and return plain arrays.
The resource classes do the I/O: they read `settingVars` and `projectConfiguration`, run queries, and pass the results to `domain/`.

### 2. Response envelope in the body, HTTP status as a hint

Every `tabappv2` response is:

```
{ "ok": true,  "data": { ... } }
{ "ok": false, "error": { "code": "VALIDATION", "message": "...", "param": "territory" } }
```

Error codes: `PROJECT_NOT_FOUND`, `CONFIG_INVALID`, `VALIDATION`, `SERVER`.
The class also sets the HTTP status (400, 404, 500), but the frontend decides from the body.
This is because a Redis cache hit replays only the body, with status 200.

`VALIDATION`, `PROJECT_NOT_FOUND` and `CONFIG_INVALID` depend only on the request and the configuration, so caching them is harmless.
A `SERVER` error is transient, so `StoryBuilderBase` prints the envelope and ends the request itself, before `index.php` can cache it.

`comphp/index.php` treats every request before `tabappv2` runs, which shapes how inputs are read:

- `bringSafety()` replaces each `$_REQUEST` value with its `mysqli_real_escape_string` form, so "Sainsbury's" would arrive as `Sainsbury\'s`.
  `tabappv2` therefore reads its inputs from `$_GET`, which keeps the raw values; every value is then checked by `InputGuard` before use.
- `PreventInjection::user_injection_check` stops the request with an HTML body ("Invalid Input: ...", status 200) when a value contains words such as `or`, `null`, `order`, `limit` or `into`.
  The spec's injection example therefore never reaches `tabappv2` and no query runs, but the response is that HTML body rather than a `VALIDATION` envelope.
  `TabappV2Client` maps a successful body starting with "Invalid Input" to a `validation` error, so the user sees a search message instead of "session ended".
  A search for a store whose name contains one of those words as a whole word (for example "Stoke or Trent") is blocked the same way; this is an open question below.

Unauthenticated requests never reach `tabappv2`.
Recorded on staging on 2026-12-11 (task 1.1), a request without a session gets:

```
HTTP/1.1 302 Found
Location: http://ultralysis.com
Set-Cookie: PHPSESSID=...; path=/
Content-Length: 0
```

A browser would follow that redirect to a plain-`http` page, which fails as mixed content and looks like a network error.
So `TabappV2Client` sends every request with `redirect: 'manual'`.
Angular's fetch backend then reports the 302 as an error with `responseType: 'opaqueredirect'` and status 0, which the client maps to `unauthenticated`.
`tabappv2` itself never redirects, so an opaque redirect always means "no session".

### 2a. A PHP entry page starts the session

The legacy page `sales-builder/projectv5/index.php` is PHP.
When opened with `projectID` (and the portal's `var` token), it calls `lib\AccessebilityChecker::advanceSecureCheck("config.xml")`, which starts the PHP session every later `comphp` call relies on.
A static Angular build cannot do that, so the v2 build ships the same kind of entry page:

```
public/index.php   if projectID is present: include AutoLoader.php,
                   AccessebilityChecker::advanceSecureCheck("config.xml");
                   then output the built index.html unchanged
public/config.xml  <development>false</development>, as in projectv5
```

Without `projectID`, `index.php` serves `index.html` as is, and the app shows the "link incomplete" message.
The portal link for v2 has the same shape as the legacy one, with the v2 path in place of `projectv5`.
This reuses the existing sign-in unchanged, and keeps the PIN flow (`projectv5/php/classes/PinAuthenticate.php`) available to add later.

Alternative considered: a `tabappv2\Session` endpoint that the Angular app calls with `var`.
It would duplicate `AccessebilityChecker`'s behaviour, which lives outside `comphp`, so the entry page is the safer copy of a proven flow.

### 3. `tabappv2` builds its own Step 1 queries and never sends legacy filter parameters

The frontend sends `territory`, `customer` and `q`.
It never sends `GID` or `filtered_territory`, so the client settings class is built with its defaults (all of the project's customers, no territory filter).
`tabappv2` then builds the territory, customer and store queries from the settings metadata: `storetable`, `territorytable`, `territoryField`, `grouptable`, `GID`, `aid`, and the store name field from `storeDataHelper` (`market_settings` in `pm_config`).

Values reach SQL only after `InputGuard` matched them against a list loaded from the database (territory codes, customer IDs).
They are then escaped with the connection's escape function as a second line of defence.
The search text never reaches SQL: search runs in PHP over the cached store list.

Alternative considered: pass `filtered_territory` and `GID` through to the settings classes and reuse `getProductStoreFiltersData`.
That reuses tested legacy SQL, but it keeps the unquoted concatenation listed as a hazard in analysis section 8, and it ties v2 to per-client query quirks.

### 4. Store list and search

`Stores` always loads the full store list for the scope (the territory, or the whole project) as rows of `{ gid, customer, customerColor, sno, name }`, sorted by customer then store name.
`customerColor` comes from `data_color_config` with the same ranking `InitialiseProject` uses, and is `null` when no row matches.
Each row also carries `customerLogo`: the site path of the customer's logo in `/assets/img/apk-group-logo/` (the folder legacy Sales Builder uses, by GID), or `null`.
`domain/CustomerLogos` looks for `<gid>.png`, `<gid>.jpg` and `<gid>.jpeg` under the document root in that order, as the portal's `AdminLogin` does for company logos, once per GID per request, and adds `?v=<file change time>` so a replaced file is fetched again.
The path is relative to the site root, so it works on every host and through the dev proxy.
Because `Stores` answers are cached by URL, a logo added later shows once the project's cache is cleared, as with other settings.
The card falls back to the name badge when `customerLogo` is `null` or the image fires `error`.
The list is cached in Redis under a `tabappv2` key built from the project ID, the territory and the client settings class.
In "full" mode the whole list is returned, along with the customers it contains.
In "search" mode, `StoreMatcher` filters the cached list by `q` and `customer` and returns the first 50 plus a `truncated` flag.
`Territories` returns the territory codes and, for search mode, the customer list.

This mirrors the legacy `getStoreFiltersDataFromStaticHash`, which also searched a cached list in PHP, without its SQL hazards.

### 5. Configuration resolution

`ProjectConfig` returns:

```
{
  projectName, currencySign,
  territoryMode: "single" | "none",
  storeListMode: "full" | "search", minSearchLength: 3,
  timeUnits: ["week"] (plus "day" when the class lists date),
  levels: [ { key: "PNAME_ROLLUP", label: "SKU", showsId: true }, ... ]
}
```

`ProjectShape` maps `has_territory` and `salesbuilder_store_dd_max_count` as the spec states.
`LevelSettings` parses `level_to_chart_settings` and resolves each label from `client_config` rows for the account.
It prefers the row whose `projectID` equals the project over the row with `projectID` NULL, and matches `db_table` against the client's product table (`skutable`).
That rule is applied explicitly, without relying on `array_search` order in `UlConfig`.
Task 1.2 (answered from the code): `settingVars->clientConfiguration` is loaded by `Base::getAllClientConfig` (`comphp/projectsettings/Base.php:970`, called from the `BaseLcl` constructor; `baseMultsSummary.php:1334` has the same rule).
It reads the account rows (`projectID IS NULL`) and the project rows for the project's `database_name`, then replaces all account rows of a table with the project rows when the project has any row for that table, and drops the `projectID` column.
The result is cached in Redis with the other static settings.
`ProjectConfig` passes these merged rows to `LevelSettings`, so labels are exactly the ones the legacy app shows; `LevelSettings` treats rows without `projectID` as account rows, and keeps its per-column precedence for callers that pass raw rows.

The level `key` is the column name without the table prefix and without the ID part (`PNAME_ROLLUP`), so Step 2 can send it back as a whitelisted value.

### 6. Angular structure

```
src/app/
  core/
    api/            TabappV2Client, DTO types, ApiError, error mapping
    project/        ProjectContext (projectID from URL, config resource)
    storage/        TerritoryMemory (localStorage, per project)
  shell/            AppShell (top bar), StepProgress, AppMessage (full-page states)
  features/
    store-selection/  StoreStepPage, TerritoryField, StoreFilters, StoreCard,
                      SelectedStoreBar, store-filters.ts (pure), territory-match.ts (pure)
    step-placeholder/ StepPlaceholder
  shared/
    format/         formatLevelLabel (pure)
  flow/             StoryFlow (selected store, step completion), step guards
```

- `TabappV2Client` sends GET requests to `index.php?destination=tabappv2\<Resource>&projectType=sales-builder&v=v4&projectID=<id>` plus every input as a query parameter, in a fixed order.
  Inputs never go in a POST body, because the Redis cache key is the URL alone; a fixed order keeps equal requests on one cache entry.
  `v=v4` makes `settingsGateway` choose the same client settings class the legacy v5 frontend gets.
  No random cache-buster is added, since it would defeat the shared cache; PHP's session headers already stop browser caching.
  The client unwraps the envelope and maps failures to an `ApiError` union: `unauthenticated`, `projectNotFound`, `configInvalid`, `validation`, `server`, `network`.
- Data is loaded with `rxResource` over `TabappV2Client` methods, keyed by signals (project ID, territory, search text), so changing an input unsubscribes the older request; the spec's "superseded search" scenario follows from that.
  Going through the client (instead of calling `httpResource` in components) keeps the fake client as the single test seam for screens.
  Search text is debounced by 300 ms in a small signal utility before it feeds the resource.
- Routes are `#/store`, `#/uplift` and `#/story` (hash routing, like the legacy app) as lazy children of the shell.
  Every step is served by `index.php`, so the server needs no rewrite rules, and `projectID` stays in the real query string, where `ProjectContext` reads it.
  The build writes the page as `app.html` (Angular `index.output`) and `index.php` serves it, so `index.php` is the only directory index and every web server runs the sign-in check, as in `sales-builder/projectv5`.
  A `.htaccess` `DirectoryIndex` was tried first and dropped: the local server is nginx, which ignores it and served `index.html` without the check (found in `sales-builder-v2-project-setup` task 2.1).
  `index.html` has no `<base href>`: browsers resolve the router's `history.replaceState('#/store')` against the base URL, so a base of `/` dropped the query string, and with it `projectID`, on the first navigation (found in the browser check).
  Without it, asset paths stay relative to the page, so the build also runs from any folder.
- Step 1 differs from the prototype in three places found during the browser check:
  the customer badge shows a one- or two-letter monogram ("T", "CG"), because real customer names such as "CO-OPERATIVE GROUP" break mid-word in a badge;
  the selected-store bar stays pinned to the bottom of the screen so "Continue" is visible on long lists, with `scroll-padding-bottom` keeping focused cards clear of it (WCAG 2.2 focus not obscured);
  and three colours are replaced by AA-compliant tokens (form control edges, placeholder text, selected state).
  Guards send the user back to `/store` when no store is chosen.
- `StoryFlow` keeps the chosen store in a signal for the session; it is not persisted, because the remember option covers only the territory.
- `TerritoryMemory` stores `sb2.territory.<projectID>` and swallows storage errors (private mode), so Step 1 still works without storage.
- Styles port the prototype's colour and spacing tokens into CSS custom properties in `src/styles.scss`, with no UI library.
  Each component has its own SCSS file.

### 6a. The territory field is an Angular Aria combobox
The field uses `@angular/aria`: a `Combobox` on the input and a `Listbox` of `Option`s in `activedescendant` focus mode, so focus stays in the input while the arrow keys move through the codes.
The list is rendered inside the field's wrapper and placed under the input with CSS (`top: 100%`), and the active option scrolls into view.
A CDK connected overlay was tried first and dropped: without the browser popover API (jsdom, older tablet browsers) it moves the list to the end of `<body>`, outside the page landmarks, which axe reports.
`@angular/cdk` stays as Aria's required peer and for its `cdk-visually-hidden` class; both packages use the same version range as the framework packages and are headless, so the field keeps the app's own styles.
The list opens on click, on typing, or with the Down arrow, showing every code until the user types; it does not open on focus alone, so it neither reopens after a choice nor pops up for keyboard users tabbing past.
It closes on a choice, Escape or blur; the first code is active when it opens, so Enter takes the first match; a visually hidden live region says when no territory matches.
`suggestTerritories` returns the codes containing the typed text, those starting with it first, otherwise in project order.
The store area gains a "chooseTerritory" state for text that is part of at least one code, so "No territory matches" appears only for text found in no code.
Alternatives: the native `<datalist>` (rejected: the browser draws it beside the field, it cannot be styled, and it cannot show every code on click, found in the user's check on 2026-12-14), a hand-written ARIA combobox (rejected: it would duplicate the keyboard and ARIA handling the official library already tests).
Test seams, confirmed by the user on 2026-12-14: unit tests of `suggestTerritories`, page DOM tests in `store-step-page.territory.spec.ts`, and the axe check of Step 1 with the list open.

### 7. Hosting and dev proxy

In production the v2 build is served from the same host as `comphp`, like the legacy Sales Builder, for example under `/sales-builder-v2/`.
The session cookie then flows without CORS configuration.
For `pnpm start`, `proxy.conf.mjs` forwards `/comphp` and `/sales-builder` to the host in the `SB2_API_TARGET` environment variable, which defaults to the staging host.
To get a session, the developer opens a legacy Sales Builder portal link with its host replaced by `http://localhost:4200`.
Staging runs the sign-in check and sets `PHPSESSID` without a domain, so the browser keeps it for `localhost` and sends it on the proxied `/comphp` calls.
The developer then opens `http://localhost:4200/?projectID=<same id>`.
Live is never a proxy target.
`API_BASE_URL` is an injection token defaulting to `/comphp/index.php`.

### 8. Testing

Frontend, with Vitest:

- Pure functions (`formatLevelLabel`, store filtering, territory matching) get table-style unit tests.
- Components and pages are tested through the rendered DOM with a fake `TabappV2Client` provided at the injection token.
  That fake is the seam between the UI and the backend.
- `TabappV2Client` is tested against Angular's `HttpTestingController` for URL building, envelope unwrapping and error mapping.
- Accessibility: `axe-core` runs on each page test in jsdom.
  Colour contrast, which jsdom cannot check, is verified in a real browser during the final check.

Backend:

- `domain/` classes get PHPUnit tests, run with a PHPUnit PHAR kept outside the repo (`php phpunit.phar -c classes/tabappv2/tests/phpunit.xml`).
  This adds no Composer setup to `comphp`.
- The resource classes are checked against the staging host with a scripted request list (`classes/tabappv2/tests/http/`), using one project from each group in the analysis doc: 497 (territory, full list), 781 (territory, multi-select config), 580 (no territory, full list), 1414 (no territory, search), 1138 (Duracell).

The TDD skill requires these seams to be confirmed with the user before the first test is written.

### Store list pages

Step 1 shows the store cards in pages of 5 grid rows (8 until 2026-12-17), so a territory of hundreds of stores opens quickly on a tablet and the user can move through it with a pager (Previous, page numbers, Next).
This replaced an earlier "Load more" and load-on-scroll design at the user's request on 2026-12-15.
A page is 8 times the number of cards per row, read from the grid's computed `grid-template-columns` by a `ResizeObserver`, so it follows the 4, 3, 2 and 1 column breakpoints without repeating them in TypeScript.
The watcher sits behind a `StoreListWatcher` service (`watch(grid, { columns })`, returning a stop function), so the page tests replace it with a fake that sets the column count by hand.
The page keeps the index of the first store of the page as a `linkedSignal` of the visible stores: a new territory, search text or customer filter starts again at the first store (or at the selected store, when Step 1 opens with one), and a change in cards per row keeps that store on the page.
The page numbers come from a pure `pageItems(page, count)` function (all pages up to 7, otherwise the first, the last and the current one's neighbours with gap marks), shown by a small `Pager` component that marks the current page with `aria-current="page"`.
After a page change the top of the grid is scrolled into view and focus stays on the pager button that was pressed, and the "Showing 33-64 of 120 stores" text is a polite live region.

## Risks / Trade-offs

- [A proxy or server change could turn the 302 into another shape] -> `TabappV2Client` also maps a success body that is a whole HTML page (`<!DOCTYPE` or `<html`) to `unauthenticated`, and its tests cover both shapes.
  Any other text, such as comphp's `die('Class not found')` when the backend checkout lacks `tabappv2`, or a PHP error printed as text, is a server failure, so the user is offered "Try again" and is not told to sign in again.
- [The portal's `var` token may be single-use] -> The dev sign-in steps say to open a fresh portal link when the session is lost.
- [Client settings classes may differ in table and field names (`storetable`, `territoryField`, `market_settings`)] -> The HTTP check covers one project from every settings-class family, and `ProjectConfig` returns `CONFIG_INVALID` naming the missing setting instead of guessing.
- [Store numbers repeat across customers] -> The store key is `{ gid, sno }` everywhere.
- [The `comphp` checkout is behind production (`FbcukSalesBuilderV5` is missing)] -> Projects 1642 and 1926 are checked on the staging host, where the class exists, and the gap is noted in the HTTP check results.
- [A cached `CONFIG_INVALID` response outlives a configuration fix] -> The legacy cache is cleared per project when `pm_config` changes, as today; no extra handling.
- [Large P&G store lists in one Redis entry] -> Only the cap-mode projects hit this; the list holds 4 short fields per store, and is filtered in PHP.
- [The shared cache returns one user's response to another] -> `tabappv2` responses in this change hold project data only, never user data; any later user-specific resource must be excluded from the cache.
- [The proxy session for `pnpm start` needs a staging sign-in] -> The developer signs in to staging in the browser, and the proxy forwards the session cookie; no credentials are stored in the repo.
- [Dropping the town line from store cards] -> Customer, store name and store number still identify the store; town can be added later from `market_settings` if asked.

## Migration Plan

- Everything is additive: new files under `comphp/classes/tabappv2/` and a new Angular app.
- Deploy `tabappv2` first; it is unreachable until the v2 frontend calls it.
- Deploy the v2 build under its own path, and share links with a pilot project before others.
- Rollback: remove the v2 build path; `tabappv2` can stay, since nothing else calls it.

## Open Questions

- The exact production path for the v2 build on the `comphp` host.
- Whether the territory field should use the project's territory label from `client_config` (Ferrero calls `Level1` "GFE") instead of "Territory code".
- Whether some projects need the store town on the cards; this would add a field to the store DTO, but no new behaviour.
- `comphp`'s injection filter blocks a search text containing whole words such as "or", "null", "order", "limit" or "into" before `tabappv2` runs.
  Options: accept it (rare in store names), or have `index.php` skip the filter for `tabappv2` parameters that never reach SQL (`q`), which changes shared `comphp` code.

## Context

See `proposal.md` for the motivation and `specs/` for the required behavior.
The facts below were read from the code and the local databases, and they shape the approach.

How a project opens today:

```
portal report list (secure, AdminLogin getProject)
  --> AdminLogin checkPoint(pid)
        projects.mid --> master_projects.url, projectTypeID, serverlist.server
  --> userlogin_secure.php?var=...       sets the session
  --> <server>/<master url>?projectID=<enc>&var=...&version=newDB
        (with projects.loadLatest = 1: <server>/<master url>/#?projectID=<var>)
```

- Legacy Sales Builder versions are separate master projects of type 12 (for example master 371 `sales-builder/projectv5`).
  Project 1431 "Ferrero Sales Builder V5" is on master 371, account 3 (Ferrero UK), with 29 `pm_config` rows and no project-level `client_config` rows.
- comphp picks the settings class in `settingsGateway::initiateSettingVars()`.
  1431 has a hard-coded `case 1431: new FerreroSalesBuilderV5($aid, $pid, [1,2,3,4,6,7])`, which fixes `maintable = ferrero_mults`, `territorytable = territory`, `clientID = FERRERO`, the GIDs and `territoryField = territory.Level1` in code.
  A project with no `case` gets `BaseLclAdvance`, which reads `main_table`, `time_table`, `client_id`, `gids` (`1|2|3`), `database_name`, `market_table`, `territory_table` and `has_territory_level` from `pm_config`, as written by project-manager's Project Class Configuration and General Settings pages.
  `BaseLclAdvance` never sets `territoryField`, which `tabappv2` needs; this is the one real gap.
- The store name already works for both class kinds: `UlConfig::buildFilter` turns `market_settings` into `storeDataHelper` and `dataArray` entries for the columns listed in `client_config`, and `tabappv2` reads the last entry, like the legacy store list.
- comphp caches `pm_config` per project in Redis and re-reads it only when `isInitialisePage` is set; for Sales Builder that is `projectType=sales-builder&VeryFirstRequest=true`, which the legacy app sends on its first request and v2 does not send yet.
- Store data comes from the ClickHouse database configured for comphp (locally `canadalcl_dev` on the cloud host in `.env`); `pm_config` and `logindb` are in the local MySQL.
- Project-manager builds its Project Configuration sub-pages in code (`menuBuilt::assignSubMenus`, a type-12 block), not from menu rows.
  The project is picked at the top of the Project Configuration page, after the sub-pages are built, and each sub-page receives it through `$rootScope.projectConfig*` and a broadcast of its `serviceName`.
  `UltraUtility::getProjects()` returns each project's master `url`, and lists a project only when a user of the selected company has a `userprojectpermission` row for it.
- `CacheManagement`/`UlConfig::flushCacheProjects($pid)` clears a project's Redis database, which holds both the cached `pm_config` and the `tabappv2` caches.

## Goals / Non-Goals

**Goals:**
- A v2 project opens from the local portal and shows real stores from the configured data, with no comphp code per project.
- One rule decides "is a v2 project", applied the same way in project-manager and in the setup SQL.
- Saved settings reach the app on its next opening, whichever project-manager page saved them.

**Non-Goals:**
- Creating the project on staging or live; there, the master project and project are created in `secure/admin-manager` (Manage Master Projects, Manage Projects) and configured in project-manager, following `docs/local-setup.md`.
- A new project type, changes to the portal, or changes to `settingsGateway.php` and the settings classes.
- Sales Builder PINs (`sales_builder_pin`) for v2 projects; v2 does not support PIN access.
- Supporting the "load latest" link format in the app.

## Decisions

### 1. A v2 project is a type-12 project on a `sales-builder-v2/` master URL
The master URL already decides which app opens, so it is the one fact that cannot disagree with reality.
Project-manager gets one helper, `SalesBuilderV2Project` (in `project-manager/php/utils/`), that answers `isV2(pid)` and `linkStatus(pid)` (master URL, type, `loadLatest`) from `logindb` through its own `db\ULConnection` link, as `UltraUtility` does.
The helper lives in project-manager, so the shared root `lib/` (a different repository, with unrelated local changes) stays untouched.
Alternatives: a `pm_config` flag such as `is_sales_builder_v2` (rejected: a second source of truth that can disagree with the URL that actually opens), a new project type (rejected by the user, see the proposal).

### 2. Build into `sales-builder-v2/project/`
`angular.json` sets `outputPath` to `{ "base": "project", "browser": "" }`, so the page, assets and the `public/` files (`index.php`, `config.xml`) land directly in `project/`.
The page is written as `app.html` (`index.output`), so `index.php` is the folder's only directory index and runs the sign-in check on nginx (the local server) and Apache alike; the earlier `.htaccess` `DirectoryIndex` was removed because nginx ignores it.
`project/` is committed (since 2026-12-17), so a server deploys by pulling the repo; it was first ignored by git.
`pnpm build` writes the production build there and `pnpm watch` rebuilds the development build there on every change.
The local loop is then: `pnpm watch`, open the project from `http://ult.loc/secure/cpanel.php`, reload after changes.
The session cookie belongs to `ult.loc`, so this loop is fully signed in and talks to the local comphp at `/comphp/index.php` with no proxy.
`pnpm start` with its staging proxy stays available for UI work without the local backend, and `pnpm test` uses a fake API client.
Alternatives: pointing the master URL at `dist/sales-builder-v2/browser` (rejected: a build-tool path in a database row, different from any server layout), a symlink (rejected: depends on Apache `FollowSymLinks` and breaks on copy deploys).

### 3. `tabappv2` resolves its data source once, before any query
A new pure domain class `DataSource` (in `classes/tabappv2/domain/`, with PHPUnit tests) takes the values the settings class ended up with (`maintable`, `GID`, `territorytable`, `territoryField`, `storetable`) and the `pm_config` values, and returns the checked names `tabappv2` puts into SQL:
- `territoryField`: the class value when non-empty; otherwise `<territorytable>.Level<N>` with `N` from `has_territory_level`, default 1, allowed 1 to 10.
- table and column names must match `^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)?$`; GIDs must contain at least one positive integer (`BaseLclAdvance` turns an empty `gids` into GID `0`, which counts as none).
- each failure throws `ConfigInvalid` with the `pm_config` setting name that fixes it (`main_table`, `gids`, `territory_table`, `has_territory_level`).
`StoryBuilderBase` builds the `DataSource` after `initiate()` and before `handle()`, so `ProjectConfig`, `Territories` and `Stores` all answer `CONFIG_INVALID` for an incomplete project; the app then shows "not set up for Sales Builder" on load instead of failing in Step 1.
`Territories` and `Stores` read the territory field and table names from the `DataSource` instead of the settings class.
Hand-written classes pass through unchanged, because their `territoryField` is set.
Alternatives: setting `territoryField` inside `BaseLclAdvance` (rejected: changes a class every LCL project uses), a hard-coded `case` per v2 project (rejected by the user).

### 4. The app asks for fresh settings on its first request
`TabappV2Client.projectConfig()` adds `VeryFirstRequest=true`, so comphp re-reads `pm_config` and refreshes its cache exactly as for the legacy Sales Builder.
The other requests do not send it, so they keep using the cache.
comphp caches `pm_config` in Redis for every project, so without this parameter v2 would keep old settings after edits on pages that do not flush the cache (such as General Settings).
The parameter passes the injection filter (`true` contains no blocked word), and it changes no response.
Limit found during apply: with `has_redis_caching` = 1, `comphp/index.php` also caches whole answers under a hash of the request URL (`RedisCache::prepareCommonHash`) and replays them before any class runs, so a cached `ProjectConfig` answer stays until the project's cache is flushed.
The user chose to leave the shared `utils/RedisCache.php` unchanged (an `excludeDestinations` entry for `tabappv2\ProjectConfig` was the alternative), so on such projects edits made outside the v2 page apply after Flush Cache, as for the legacy app; the v2 page flushes the cache itself (Decision 5).
Alternative: `tabappv2` reading `pm_config` directly (rejected: duplicates the gateway's loading and its account and project rules).

### 5. Project-manager page: one sub-page, server-side rules
- `menuBuilt::assignSubMenus`, type-12 block: add sub-page step 120, caption "Sales Builder V2 Settings", slug `sales_builder_v2_settings`, view `views/salesBuilderV2SettingsPage.html`, controller `js/controllers/salesBuilderV2SettingsController.js`, service `SalesBuilderV2SettingsPage`.
- `php/classes/SalesBuilderV2SettingsPage.php` extends `config\UlConfig` and follows the other page classes: `Auth::getAccessPermission()` for view and edit rights, `companyID`, `projectID` and `configDatabase` from the request, and the actions `getSettings` and `saveSettings`.
- `getSettings` answers `{ isV2: false }` and nothing else for a legacy project.
  For a v2 project it returns the setup check (Decision 1 link status, plus the presence of `database_name`, `client_id`, `main_table`, `time_table`, `gids`, and the territory table when territory is on), the four editable values, the store column options, and the read-only summaries (`level_to_chart_settings`, customer colour count from `data_color_config`, `has_currency`).
- Store column options come from `client_config` for the account and database, project rows replacing account rows per table as comphp does, filtered to the store table (`market_table` or `store`).
- `saveSettings` accepts only `has_territory`, `has_territory_level`, `salesbuilder_store_dd_max_count` and the store name field, validates all of them first, and saves nothing on any error, answering `{ errors: { field: message } }`.
  It rewrites `market_settings` by replacing the field of its last `|` entry and keeping the `#` part and the other entries.
  It writes `pm_config` the way the filter settings pages do (update the row when the setting exists, else insert it with `MAX(id) + 1`, `actionuser` from the session), in one transaction, then calls `flushCacheProjects($pid)`.
  Rows keep their `id`, because some pages update a setting by its `id`.
- The controller reads and saves through `sendRequestService`, shows field errors next to their inputs, and shows the setup check as a list with a link per not-ready item.
  The view uses the same markup and classes as the neighbouring pages, so it looks native to project-manager.
Alternatives: extending the legacy General Settings page with a v2 section (rejected: its 2,200-line controller mixes every project type, and the user asked for a separate v2 page), saving through the generic `updateSettings` action of other pages (rejected: it accepts any key, so it cannot enforce the v2 rules).

### 6. Seed the first project with one idempotent SQL file
`setup/local-v2-project.sql` in this repository, run by the user with the `mysql` client against the local server.
Variables at the top: `@source_pid = 1431`, `@account_id = 3`, `@project_name = 'Ferrero Sales Builder V2'`, `@master_url = 'sales-builder-v2/project'`, `@grant_user_ids` (a comma-separated list the user fills in), and the class configuration values.
In one transaction it:
1. inserts the master project (type 12, same `serverID` as 1431's master) if no master has `@master_url`;
2. inserts the project (`isUnderDevelopment = 1`, `loadLatest = 0`) if none with that name is on that master;
3. inserts `userprojectpermission` rows for `@grant_user_ids` (set to `2881`, Ferrero UK's only Developer-type user, as agreed on 2026-12-12) that do not exist yet;
   `userprojectpermission.userID` is a `logindb.user.aid` of the account's company; a developer account (`adminlogin`) needs no row, because its report list shows every project that at least one active user of the company may open, and `checkPoint` does not check its access;
4. copies each `pm_config` row of 1431 whose `setting_name` the new project does not have (new `pm_config` rows get `MAX(id) + 1` onwards, as the project-manager pages give them, because some pages update a setting by its `id`);
5. adds the class configuration rows the new project does not have: `database_name`, `client_id = FERRERO`, `main_table = ferrero_mults`, `time_table = period_list`, `territory_table = territory`, `gids = 1|2|3|4|6|7`, `has_territory_level = 1`, `project_structure_type = MEASURE_AS_DIFF_COLUMN_AND_TYLY_AS_ROW`, and for Step 2 the week, value and units settings 1431's class uses (`has_time_filter_selection = 1`, `time_filter_selection_configuration = weekYear@@period_list.CALENDAR WEEK|period_list.YEAR|period_list.WEEK ENDING@@1`, `time_table_join_field = period_list.mydate`, `weekYear_join_link` joining `ferrero_mults.mydate` and `GID` to `period_list`, `project_value = ferrero_mults.VALUE`, `project_volume = ferrero_mults.QTY`; added on 2026-12-14, found by `story-builder-find-uplift` task 1.2).
It never updates or deletes, so a second run inserts nothing and later edits made in project-manager survive a re-run.
It ends with a `SELECT` that prints the new master ID, project ID and row counts.
Legacy-only data of 1431 (`pm_assign_client_pages`, `pm_assignmenus`, `sales_builder_pin`) is not copied.
`database_name` is the database project-manager shows for 1431 (`canadalcl`); the apply step confirms it by comparing the v2 store list with the legacy one for the same territory.

### 7. Test seams (confirmed by the user on 2026-12-11)
- PHPUnit for the pure comphp class `tabappv2/domain/DataSource`.
- PHPUnit for a pure project-manager rules class (the four v2 settings and the `market_settings` rewrite), in a new `project-manager/php/tests/` folder.
- Vitest for the API client: only the project configuration request sends `VeryFirstRequest=true`.
The page class, the seed SQL and the menu wiring are checked with requests and in the browser.

## Risks / Trade-offs

- [The class configuration for 1431's data may not reproduce `FerreroSalesBuilderV5` exactly, for example its time table or database] → The apply step compares territory codes and store counts for two territories between the legacy app (1431) and v2, and fixes the seed values before marking the task done.
- [`BaseLclAdvance`'s store filter differs from the legacy class: it keeps stores with sales in the main table for the account, while the legacy class joins the main table directly] → Same comparison; a difference is recorded in `docs/local-setup.md` and raised with the user, because it changes which stores v2 lists.
- [The portal report list for some accounts comes from project groups, not `userprojectpermission`] → The apply step opens the portal as the developer account; if the project is missing there, the seed also adds the project to the account's project group, after asking the user.
- [Two pages edit the same keys (General Settings and the v2 page)] → Both write the same `pm_config` row and the last save wins; on projects with response caching, a General Settings edit reaches v2 only after Flush Cache (Decision 4), which `docs/local-setup.md` states.
- [Store data queries run against the ClickHouse cloud host] → Only read queries; the setup guide states which database the local comphp uses.
- [`ng build` empties `project/` before writing] → The folder holds build output only; it is committed after each `pnpm build`, so the commit shows exactly what the server will serve.
- [project-manager has uncommitted work on another branch] → The branch is created only after the user commits or stashes it; no command touches that change.

- [A deleted legacy project (pid 801, master 270) already has the name "Ferrero Sales Builder V2"] → It does not appear in the portal, and the seed matches on name and master URL, so they never clash; `@project_name` changes the name if the overlap confuses people.

## Migration Plan

1. Local: run `setup/local-v2-project.sql`, `pnpm build` (or `pnpm watch`), open the project from the local portal.
2. Staging and live, later and outside this change: deploy the comphp and project-manager branches and the `project/` build, create the master project and project in `secure/admin-manager`, configure it in project-manager.
Rollback: the v2 project is separate from every legacy project; deactivating it in Manage Projects hides it, and the comphp and project-manager changes only affect v2 projects and `tabappv2`.

## Open Questions

- Which system reads `sales_builder_pin`? Nothing in this workspace does; v2 projects get no PIN until that is known.

## Why

Sales Builder v2 replaces the legacy multi-step store, product and uplift-grid flow with the 3-step Store Story Builder from `docs/prototype/story-builder-prototype.html`.
Nothing in v2 runs yet: the Angular app is an empty scaffold and there is no `tabappv2` backend.
This change delivers the first working slice, from opening the app for a project to having a store chosen, for every current Sales Builder project.
It also lays the foundation the later steps build on: the app shell, the API client, the `tabappv2` base class, and the per-project configuration that tells the frontend each project's shape.

## What Changes

- Add a `comphp/classes/tabappv2/` backend namespace with one class per resource, built on the existing `comphp` framework (`index.php` routing, `AccessebilityChecker`, `settingsGateway`, client settings classes, Redis).
- Add a project configuration endpoint that returns each project's shape: whether territory exists, how stores are listed (full list or search), the chart levels with their display labels, the time units, and the currency sign.
- Add territory, customer and store endpoints that return a flat store list for a territory (or for the whole project when it has no territory), with server-side search for projects whose store count exceeds `salesbuilder_store_dd_max_count`.
- Validate every request value in `tabappv2` against known values before it reaches SQL or a client settings class.
- Add the Angular app shell: project context from the URL, top bar with the 3-step progress, and the error states for a missing project or an expired session.
- Add Step 1 "Choose your store" as in the prototype: territory code with suggestions and a per-tablet remembered code, a store card grid with text search and an optional customer filter, and a Continue action.
- Adapt Step 1 for projects without territory (store list or search straight away) and for projects with a capped store list (type to search).
- Steps 2 and 3 appear in the progress bar but are not built in this change; Continue leads to a placeholder.

## Capabilities

### New Capabilities

- `story-builder/project-config`: The per-project shape that `tabappv2` derives from `pm_config`, `client_config` and the client settings class, and how the frontend loads and displays it (level labels included).
- `story-builder/app-shell`: Opening v2 for a project, the step progress bar, and the app-level loading and error states.
- `story-builder/store-selection`: Step 1, choosing a territory (when the project has one) and a store, including search, customer filter, store-search mode for large store lists, and remembering the territory on the tablet.

### Modified Capabilities

None. There are no existing specs.

## Impact

- New Angular code in this repo: app shell, routing, an API client for `tabappv2`, Step 1 components, and their Vitest tests.
- A small PHP entry page shipped with the v2 build, which starts the session the same way the legacy `projectv5/index.php` does.
- New PHP code in the sibling repo `../comphp`: `classes/tabappv2/` (no changes to existing `comphp` files).
- Every current Sales Builder project is in scope (see `docs/legacy-sales-builder-analysis.md` section 6), including the 10 without territory and the 4 with server-side store search.
- Legacy Sales Builder frontends and `classes/tabapp/` stay untouched and keep running side by side.
- Dev setup: `pnpm start` proxies API calls to a `comphp` staging host.
- Out of scope: Steps 2 and 3, PIN entry (a later change; the legacy flow is in `sales-builder/projectv5/php/classes/PinAuthenticate.php`), daily data, and every legacy-only feature (compare store, PPT, saved reports, average price, stock).

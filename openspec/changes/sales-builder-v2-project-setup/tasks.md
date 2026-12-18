## 1. Preparation

- [x] 1.1 Confirm the test seams with the user, as the TDD skill requires: PHPUnit for the `tabappv2` `DataSource` domain class, PHPUnit for a pure project-manager rules class (validation and the `market_settings` rewrite), and Vitest for the API client's `VeryFirstRequest` parameter; verify by the user's recorded confirmation.
- [x] 1.2 After the user has committed or stashed the uncommitted `settingsGateway.php` change in project-manager, create branch `montasir_development-16738` there from `master-v1`; verify `git -C ../project-manager branch --show-current` and a clean `git status`.

## 2. Build location and local loop (sales-builder-v2)

- [x] 2.1 Set the build `outputPath` to `project/` (no `browser` subfolder), write the page as `app.html` so `index.php` is the only directory index, add `/project` to `.gitignore`, and point `pnpm watch` at the same folder; verify `pnpm build` writes `project/app.html`, `project/index.php` and `project/config.xml`, the folder URL redirects to sign-in without a session, and `git status` does not list `project/`.
- [x] 2.2 Add `VeryFirstRequest=true` to the project configuration request only, test-first; verify a Vitest test asserts the parameter on `projectConfig()` and its absence on `territories()` and `stores()`, and `pnpm test` passes.
- [x] 2.3 Write `docs/local-setup.md` (one sentence per line): running the seed SQL, `pnpm watch`, opening the project from the local portal, the mock-backend alternative, which databases the local comphp reads, and creating a v2 project on a server through `secure/admin-manager` and project-manager; verify every command in it runs as written.

## 3. tabappv2 data source (comphp, test-first)

- [x] 3.1 Implement `domain/DataSource` (territory field from the class or `Level<N>`, level 1 to 10, identifier pattern, at least one positive GID, `ConfigInvalid` naming the setting); verify PHPUnit tests cover the class-defined field, default and configured level, level `0` and `abc`, the unsafe `territory_table` example, empty `gids` (GID `0`) and a valid config-driven setup.
- [x] 3.2 Build the `DataSource` in `StoryBuilderBase` after `initiate()` and before `handle()`, and make `Territories` and `Stores` read the territory field and table names from it; verify the full PHPUnit suite passes and the smoke harness (stubbed `BaseLclAdvance`-style settings) returns `CONFIG_INVALID` for empty `gids` from `ProjectConfig`, `Territories` and `Stores`, and the expected SQL with `territory.Level2` for level 2.
- [x] 3.3 Run `ProjectConfig`, `Territories` and `Stores` for project 1431 (hand-written class) against the local comphp after 3.2; verify they answer real data, and that `DataSourceTest` proves the hand-written class's territory field, tables and GIDs pass through unchanged. (A literal before/after run was not possible: `tabappv2` has no committed earlier version, and 1431's response cache replays identical requests. The legacy comparison in 4.4 covers the results.)

## 4. Seed the first v2 project (local databases)

- [x] 4.1 Write `setup/local-v2-project.sql` as in `design.md` Decision 6 (variables at the top, one transaction, insert-only, summary `SELECT`); verify by review with the user, who fills in `@grant_user_ids`.
- [x] 4.2 The user runs the file twice; verify with read-only queries that the first run created the master project, the project, the permissions, all of 1431's `pm_config` names plus the class configuration rows, that the second run inserted nothing, and that 1431's rows are unchanged.
- [ ] 4.3 Open the new project from the local portal with `pnpm build` output in place; verify Step 1 shows "Ferrero Sales Builder V2" and the territory field, and that the project is missing from the list of a user not in `@grant_user_ids` (if the developer account's list comes from project groups instead, ask the user before adding the group mapping).
- [x] 4.4 Compare v2 (new project) with the legacy app (1431) for two territories; verify the territory codes and store counts match, or record each difference in `docs/local-setup.md`, fix the seed values where the cause is configuration, and raise any remaining difference with the user. (Compared through `tabappv2` for both projects, since 1431's `tabappv2` answers come from the same hand-written class as the legacy app: RDM23010 and RDM11001 match exactly; the territory list and "NOT CALLED" differ because locally the two projects read different ClickHouse databases, recorded in `docs/local-setup.md` and raised with the user on 2026-12-12.)

## 5. Project-manager v2 settings page

- [x] 5.1 Add `php/utils/SalesBuilderV2Project` (`isV2`, `linkStatus` from `logindb`); verify with a scratch script against the local database that the new project is v2, 1431 is not, and `loadLatest` and the master URL are reported.
- [x] 5.2 Implement the pure rules class (validate `has_territory`, level 1 to 10, threshold 0 to 100000 or full list, store name field in the allowed columns; rewrite the last `market_settings` entry), test-first; verify PHPUnit tests cover every spec scenario of "The page edits the settings v2 reads" and "Saving validates input".
- [x] 5.3 Implement `php/classes/SalesBuilderV2SettingsPage.php` with `getSettings` and `saveSettings` (permissions, v2 check, setup check, store column options from `client_config`, insert per setting with `actionuser`, `flushCacheProjects`); verify with requests to the local project-manager that a legacy project gets `isV2: false` and a refused save, an invalid save changes no row, and a valid save writes the rows and empties the project's Redis database.
- [ ] 5.4 Register the sub-page for type 12 in `menuBuilt::assignSubMenus` and add the controller and view in the style of the neighbouring pages (setup check with fix links, the four settings with v2 wording and field errors, read-only summaries with links, notice for legacy projects); verify in the browser that the page is listed for type 12 only and works for the new project and for 1431.
- [ ] 5.5 Change territory to off and the store list to search (threshold 0) on the new page, then reopen v2 from the portal; verify Step 1 shows store search without a territory field, then restore the settings and verify Step 1 shows the territory field again.
- [ ] 5.6 Check the new page for accessibility in the browser (labels, keyboard use, focus, contrast); verify axe reports no violations for the page content.
- [x] 5.7 Offer Time Filter Settings for Sales Builder projects (type 12) in `menuBuilt::assignSubMenus`; verify the sub-page list for type 12 includes it, types 3 and 5 still do not, and the page loads project 2132's `weekYear` configuration.
- [x] 5.8 Add the "sales data" item to the setup check (week-and-year time filter, value and units columns; fix links to Time Filter Settings or Project Class Configuration), test-first; verify PHPUnit tests for ready, no time filter, a time filter without `weekYear`, and missing value or units, and that project 2132 reports it ready.
- [x] 5.9 Redesign the settings page view (2026-12-18): Bootstrap 5 classes the stylesheet actually has, the label-and-control rows of Project Class Configuration, a one-line verdict above a setup check table with names, reasons and fix links in columns, setting names as small code under each label, help text under its control, the save result beside the Save button, and the read-only summaries in the same rows; verify in a browser preview with the project's stylesheets for a ready project, a not-ready project and a read-only user, at 1280px and 1920px, and with axe. (Checked 2026-12-18 in a preview page with the project's own stylesheets: axe reports only the shared green `btn-success` contrast, which every project-manager page uses.)

## 6. Final checks

- [ ] 6.1 Switch "load latest" on for the new project in Manage Projects and open it from the portal; verify the app shows "This link is incomplete" and the v2 settings page marks the link not ready, then switch it off again.
- [ ] 6.2 Run `pnpm test`, `pnpm build`, the `tabappv2` PHPUnit suite and the project-manager PHPUnit suite; verify all pass with no warnings, and `openspec validate sales-builder-v2-project-setup --strict` reports the change valid.

## 9. Build in git for deployment (2026-12-17)

- [x] 9.1 Commit `project/` instead of ignoring it, so the staging server deploys by pulling the repo into `public_html/sales-builder-v2`; update the setup guide's build and server steps; verify `pnpm build` leaves a clean `git status` after committing and `project/` holds `app.html`, `index.php` and `config.xml`.

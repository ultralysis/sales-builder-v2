## Why

Sales Builder v2 and its `tabappv2` backend exist, but no project opens them: every Sales Builder project points at a legacy build (`sales-builder/projectv5` and similar), so v2 can only be tried against a mock backend.
This change makes v2 a real, configurable project type for Ultralysis staff.
A v2 project opens from the portal like any other project, is configured in project-manager, and is set up from data without a comphp code change per project.
The first project copies the data setup of "Ferrero Sales Builder V5" (project 1431), so v2 can be checked against the same stores the legacy app shows.

## What Changes

- Build the Angular app into a fixed folder, `sales-builder-v2/project/`, so a master project URL `sales-builder-v2/project` works the same locally and on a server.
  Add a watch build for local work against the local comphp, and a local setup guide.
- v2 projects stay under the existing project type 12 "Sales Builder".
  A project is a v2 project when its master project URL starts with `sales-builder-v2/`.
- `tabappv2` works for projects that run on the generic, config-driven settings class `BaseLclAdvance` (the class comphp uses when `settingsGateway` has no hard-coded `case` for the project).
  `tabappv2` derives the territory field and the store name field from existing project-manager settings when the settings class does not set them, and reports a clear configuration error when a required setting is missing.
  Projects on hard-coded legacy classes keep working as they do now.
- Add a "Sales Builder V2 Settings" page to project-manager for type 12, available only for v2 projects.
  It shows whether the project is set up to open v2, edits the settings v2 reads (territory on or off, territory level, store list or store search, search threshold, store name field), and links to the existing pages for the rest (class configuration, levels to chart, customer colours, cache).
  The existing class configuration page, General Settings and helper pages stay available for v2 projects unchanged.
- Add an idempotent SQL file that creates the first local v2 project: a master project, a project "Ferrero Sales Builder V2", access for named users only, a copy of project 1431's `pm_config`, and the class configuration the generic settings class needs.
  The user reviews and runs it; nothing writes to a database automatically.

## Capabilities

### New Capabilities

- `story-builder/project-setup`: How a v2 project is defined (type 12 plus a `sales-builder-v2/` master URL), where the app is built and served, how it opens from the portal, and how the first project is created from project 1431.
- `story-builder/project-data-source`: How `tabappv2` reads a project's store, territory and customer setup from either kind of settings class, and the errors it reports when the setup is incomplete.
- `project-manager/sales-builder-v2-settings`: The project-manager page for v2 projects: who sees it, what it shows, what it edits and how it validates.

### Modified Capabilities

None.
The capabilities from `story-builder-store-selection` are not archived yet; this change adds new capabilities next to them and does not change their requirements.

## Impact

- **sales-builder-v2** (this repo): `angular.json` output path, `package.json` scripts, `.gitignore`, a setup guide under `docs/`, the SQL file under `setup/`.
- **comphp** (branch `montasir_development-16738`): `classes/tabappv2/` only, with new domain classes and PHPUnit tests.
  No change to `settingsGateway.php` or to the settings classes.
- **project-manager** (new branch `montasir_development-16738` from `master-v1`): `php/projectsettings/menuBuilt.php` (one sub-page for type 12), a new PHP page class, controller and view.
  The uncommitted `settingsGateway.php` change on `montasir_development_16687` must be committed or stashed by the user before the branch is created.
- **Databases** (local only, by the user running the SQL file): `logindb.master_projects`, `logindb.projects`, `logindb.userprojectpermission`, `project_manager.pm_config`.
- **Data**: store queries for v2 projects run on the ClickHouse database configured for comphp; this change gives `tabappv2` its first run against real data.
- **Not affected**: the portal (`secure`), legacy Sales Builder builds, legacy settings classes, and other project types.

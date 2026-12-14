## Why

Sales Builder v2 stops after Step 1: choosing a store leads to a "This step is coming soon" placeholder, so no one can find an uplift or build a story yet.
Step 2 "Find uplift" is the next step of the Store Story Builder prototype, and Step 3 "Build story" depends on the activity week and product scope it produces.

## What Changes

- Replace the Step 2 placeholder with the prototype's "Find a sales story" screen (`docs/prototype/story-builder-prototype.html`, `renderStep2`):
  - a Value / Units switch, with the project's currency sign for value;
  - a scope switch: the whole store, or one of the project's configured chart levels (2 to 5, labelled from the client configuration), with a searchable list of that level's items for the store and multi-select that combines the ticked items into one line;
  - a line chart of the latest 52 weeks, where tapping a week inspects it, dragging zooms in, and "Reset to 52 weeks" zooms out;
  - a "Largest rise" insight: the week with the biggest increase over the average of the 3 weeks before it;
  - a week detail with the week's sales, the before and after averages, a 3, 4 or 5-week chart window, previous and next week, and "Use this week";
  - "Use this week" stores the activity week, scope and metric for the story and moves to Step 3, which stays a placeholder until the next change; "Change store" returns to Step 1.
- Uplift figures follow the prototype's averages: uplift % = (average after - average before) / average before, and added value = (average after - average before) x weeks after, computed in one place.
- Keyboard and screen-reader users can do everything the pointer can: move through the weeks, pick a window, and read the figures as text.
- New `tabappv2` resources, built by `tabappv2` itself without the legacy `timeFilter` or `Common_Data_Fetching_Functions` helpers:
  - `StoreWeeks`: the store's latest 52 weeks of weekly sales value and units, for the whole store or for chosen items at one chart level;
  - `LevelItems`: the items of one chart level sold in the store in those weeks, by sales value.
- A `SalesSource` domain check, like Step 1's `DataSource`, resolves the main, time and product tables and the week, year, value, units and product-link fields for both hand-written settings classes (`BaseLcl`) and the generic `BaseLclAdvance`, and answers `CONFIG_INVALID` naming the setting when one is missing or unsafe.

## Capabilities

### New Capabilities
- `story-builder/find-uplift`: Step 2 of the Store Story Builder: exploring the chosen store's weekly sales, choosing a scope and metric, inspecting weeks, and choosing the activity week with its before and after figures.
- `story-builder/store-sales`: the `tabappv2` resources that answer a store's 52 weekly sales and the items of a chart level, with their validation and configuration errors.

### Modified Capabilities
None in `openspec/specs/`: no change has been archived yet.
The Step 2 placeholder is specified in the unarchived change `story-builder-store-selection` (`app-shell`, "Steps not yet built show a placeholder"); this change replaces it for Step 2, and the placeholder stays for Step 3.

## Impact

- `sales-builder-v2`: new `features/find-uplift/` (page, scope switch, item picker, chart, week detail), pure uplift and week-window functions, `TabappV2Client` methods and types for the two resources, `StoryFlow` keeps the activity week, scope and metric, and the Step 2 route uses the new page.
- `comphp/classes/tabappv2`: `StoreWeeks.php`, `LevelItems.php`, `domain/SalesSource.php` and its PHPUnit tests; `ProjectConfig` is unchanged.
- No database changes and no new dependencies; the chart is an SVG drawn by the app, as in the prototype.
- Archive order: `story-builder-store-selection` should be archived (or its placeholder requirement updated) before this change is archived, so the main `app-shell` spec keeps the placeholder for Step 3 only.
- Out of scope, for the Step 3 change: the story slide, PNG and PowerPoint output, and saving feedback to the database; also legacy-only features (ranked uplift grid, compare store, daily data, average price and stock).

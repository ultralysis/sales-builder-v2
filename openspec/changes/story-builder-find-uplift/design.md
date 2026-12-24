## Context

Step 1 is built (`story-builder-store-selection`) and the first v2 project exists locally (`sales-builder-v2-project-setup`, project 2132, copied from 1431).
Choosing a store leads to `StepPlaceholder` on `#/uplift`; `StoryFlow` keeps only the chosen store and marks Steps 2 and 3 as never complete.

The prototype's Step 2 (`renderStep2` and its helpers in `docs/prototype/story-builder-prototype.html`) works on demo data: 100 SKUs x 52 weeks in the browser, a fixed `Store | Brand | SKU` scope, and an SVG chart drawn by hand.
Real projects keep sales in ClickHouse, in a main table joined to a time table (weeks), a store table and a product table, with the shape described by the client settings class:

| Item | Hand-written classes (`BaseLcl`, for example 1431) | Generic `BaseLclAdvance` (v2 projects, 2132) |
|---|---|---|
| Main / time / product table | `maintable`, `timetable` (`period_list`), `skutable` (`product`) | from `main_table`, `time_table`, `product_table` |
| Main-to-time join | `maintable.mydate = timetable.mydate` and GID | `time_table_join_field` (default `mydate`) and GID |
| Week and year fields | `timeSelectionConfigurator['weekYear']` fields (`Base`), else `accountweek` / `accountyear` | the same `timeSelectionConfigurator['weekYear']` fields |
| Value / units | `ProjectValue` `VALUE`, `ProjectVolume` `QTY` | `project_value` (default `value`), `project_volume` (default `QTY`) |
| Product link | `maintable.PIN = skutable.PIN`, GID, `hide <> 1`, `clientID` | `maintable.<mainTblPinField> = skutable.PIN`, same filters |

Values read through the local comphp on 2026-12-14 (task 1.2), after `initiate()`:

| Field | 1431 (`FerreroSalesBuilderV5`) | 2132 (`BaseLclAdvance`) |
|---|---|---|
| `weekperiod` / `yearperiod` | `period_list.week` / `period_list.year` (set by the class) | `period_list.week` / `period_list.year` (from `timeSelectionConfigurator['weekYear']`) |
| Week-ending date | `period_list.mydate` (`timetable` + `dateperiod`) | `period_list.mydate` (`weekYear` `dateField`) |
| Main-table date | `ferrero_mults.mydate` (`dateField`) | `ferrero_mults.mydate` (`mainTblMydateField`) |
| Value / units | `VALUE` / `QTY` | `ferrero_mults.VALUE` / `ferrero_mults.QTY` |
| GID field / client | `ferrero_mults.GID` / `FERRERO` | `ferrero_mults.GID` / `FERRERO` |

2132 first had no week fields and a lowercase `value`: the seed copied 1431's settings, which have no time-filter or value settings because 1431's class sets them in code.
The seed now adds `has_time_filter_selection`, `time_filter_selection_configuration`, `weekYear_join_link`, `time_table_join_field`, `project_value` and `project_volume`, as project 1202 (also on `ferrero_mults`) configures them.

Chart levels come from `level_to_chart_settings` through `domain/LevelSettings`; each key is a product-table column (`PNAME_ROLLUP2`, `BRAND`, `agg8`).
The legacy chart (`SalesBuilder5Page::prepareChartData`) goes through `timeFilter` and `Common_Data_Fetching_Functions`, whose static state and request rewriting the legacy analysis lists as hazards.

## Goals / Non-Goals

**Goals:**
- Step 2 as in the prototype, on real data, for every Sales Builder project whose settings class exposes the fields above.
- One place for the uplift maths (averages), reused by Step 3.
- Backend queries that `tabappv2` builds and validates itself, with every table and field checked before use, as Step 1 does.

**Non-Goals:**
- Step 3 (story slide, PNG and PowerPoint, feedback storage): the next change.
- Legacy-only features: the ranked uplift grid, compare store, daily data, average price and stock.
- Changing `ProjectConfig` or any settings class.

## Decisions

### 1. Two resources: `StoreWeeks` and `LevelItems`
`destination=tabappv2\StoreWeeks` takes `customer`, `store`, and optionally `level` with `items[]` (up to 200); it answers `{ weeks: [{ year, week, endDate, value, units }] }`, oldest first, always one entry per week.
`destination=tabappv2\LevelItems` takes `customer`, `store` and `level`; it answers `{ items: [{ name, value, units, weekly: { value: [...], units: [...] } }] }`, highest value first, then name.
The weekly figures line up with the weeks of `StoreWeeks`, so the browser sums the shown weeks at once, without a request per zoom.
Both extend `StoryBuilderBase`, so they share the envelope, `ProjectNotFound`, `ConfigInvalid`, `ValidationFailed`, the per-project static Redis cache and the GET-only URL with sorted parameters.
Alternative: one resource returning every item's weekly series, combined in the browser (rejected: a store can sell thousands of SKUs, and the prototype only ever needs one combined line).

### 2. The 52 weeks are the project's, not the store's
The week list is the latest 52 distinct `(year, week)` pairs of the time table for the project's customers that have rows in the main table, with `endDate = MAX(<date field>)` per week.
It is computed once per project (cached under its own static key); the store's weekly sums are matched to it in PHP, so every store of a project shows the same 52 weeks and missing weeks become 0.
A week's end date is the store's own latest date in that week when it sold, because customers record weeks on different days (Asda on Fridays) and the legacy chart shows that date; otherwise it is the project's latest date in the week.
`GROUP BY` and `ORDER BY` use the full expressions: with the product table joined, ClickHouse resolved a bare `year` alias to a product column (found in task 3.1).
Alternative: the store's own latest weeks (rejected: a store that stopped selling would show an old period labelled as current).

### 3. `domain/SalesSource` resolves and checks the fields
A pure class, like `domain/DataSource`, takes the settings-class values and `pm_config` and returns the main, time and product tables, the main-to-time join field, the week and year fields, the date field, the value and units fields, the product link field, the GID field and the client ID.
Each name must match the plain-identifier pattern of `DataSource`; a missing or unsafe one raises `ConfigInvalid` naming the setting (`main_table`, `time_table`, `product_table`, `time_table_join_field`, `project_value`, `project_volume`, `hidden_sku_field`, or `time_filter_selection_configuration` for the week fields).
The level key is checked against `LevelSettings` (the configured levels) and then against the identifier pattern before it is used as `<product table>.<key>`.
Item values and the store number are never placed in SQL unescaped: items are bound as escaped string literals, and the store is checked by `InputGuard` against the customer's stores first.

### 4. Uplift maths in one pure TypeScript module
`features/find-uplift/uplift.ts` holds `periods(weeksShown, index, window)`, `averages(series, periods)`, `uplift(averages)` (percentage and added value from averages, `null` when the before average is 0 or a period is empty) and `largestRise(series)` (from index 3, over the average of the 3 weeks before).
Step 3 will import the same functions, so the slide and Step 2 cannot disagree.
The backend returns raw weekly sums only.

### 5. Chart: an SVG component drawn by the app
`UpliftChart` draws the line, grid, axis labels, the inspected-week marker and the colour split in SVG from the series, the shown range and the inspected week, as the prototype does, with no chart library.
Pointer input (tap to inspect, horizontal drag over 18 px to zoom) and keyboard input (Left, Right, Home, End on the focusable chart) both call the page's `inspect` and `zoom` methods.
Text equivalents sit beside the chart: the insight, the week detail in a polite live region, and the 3/4/5-week window buttons as the non-drag way to zoom (WCAG 2.5.7).
Alternative: a chart library (rejected: one simple line, the prototype's exact look, and full control of keyboard and screen-reader behaviour outweigh a dependency).

### 6. State lives in `StoryFlow` and a Step 2 state service
`FindUpliftState` keeps the scope, ticked items, metric, inspected week, window and zoom while the app is open, so returning from Step 3 restores Step 2 (as `StoreStepState` does for Step 1); choosing another store resets it.
"Use this week" stores an `Activity` in `StoryFlow` (week, scope, items, metric, window, before and after figures); `StoryFlow` marks Step 2 complete when an activity exists and clears it when the store changes.
Data loads through `rxResource` over new `TabappV2Client` methods keyed by store, level and items, so a newer request supersedes an older one; the item list is searched in the browser.

### 7. Scope switch for 2 to 5 levels
The scope switch is a segmented control: "Store" plus one button per configured level, labelled with `formatLevelLabel`; on narrow screens it wraps to two rows.
Choosing a level shows the item picker for that level with the prototype's "1 item" / "Multiple items" switch (kept on every level, as the user chose on 2026-12-14): "1 item" is a radio list with the level's best-selling item chosen, "Multiple items" a checklist that always keeps one item ticked.

### 8. Testing
Seams confirmed by the user on 2026-12-14:
- PHPUnit for `domain/SalesSource` (both class kinds, every invalid setting) and for the week-list and series SQL builders as pure functions over `SalesSource`.
- Vitest unit tests for `uplift.ts` (periods, averages, uplift, largest rise) with worked examples from the spec.
- Page DOM tests for Step 2 through the fake `TabappV2Client`: metric switch, scope and item ticking, search, inspect by click and by keyboard, window, previous and next, zoom by drag and reset, "Use this week" and returning, errors with "Try again", no sales, and the axe check.
- Requests to the local comphp for projects 1431 and 2132, comparing a store's 52 weekly values with the legacy line chart for the same store and weeks.

## Risks / Trade-offs

- [Week fields differ between projects; some may lack a `weekYear` time selection] → `SalesSource` falls back to the class's `weekperiod` / `yearperiod` and otherwise answers `CONFIG_INVALID`, so a project fails visibly instead of showing wrong weeks.
- [ClickHouse queries over 52 weeks for a big store may be slow on first load] → One grouped query per request, cached per project and request; the week list is cached per project; the item list is fetched only when a level is chosen.
- [Locally, v2 projects read `canadalcl_dev` while 1431 reads `canadalcl`] → The comparison with legacy uses the same project's legacy chart, or records the difference as `docs/local-setup.md` already does.
- [comphp loads a generic project's `pm_config` from the database only on the first request (`VeryFirstRequest`) and from Redis afterwards; after a Flush Cache, or a save on the V2 settings page, later requests of an open app see no settings and answer `CONFIG_INVALID` (seen with the probe on 2132)] → Step 2 shows the configuration error with "Try again"; reopening the app (which sends `VeryFirstRequest`) recovers. Changing comphp's shared loading is out of scope, as for Step 1.
- [200-item limit] → Ticking more than 200 items is prevented in the picker with a message; the whole store covers the rest.
- [The main `app-shell` spec still says Step 2 is a placeholder until `story-builder-store-selection` is archived] → Archive that change first, as the proposal notes.

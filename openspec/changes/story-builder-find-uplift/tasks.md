## 1. Preparation

- [x] 1.1 Confirm the test seams in `design.md` Decision 8 with the user, as the TDD skill requires; verify by the user's recorded confirmation in `design.md`.
- [x] 1.2 Read the week, year, date, value, units and product-link values that `settingsGateway` gives projects 1431 and 2132 (a CLI request through the local comphp, printing the settings-class fields only); verify the values are recorded in `design.md` Context and match the table there, or update it.

## 2. Sales source (comphp, test-first)

- [x] 2.1 Implement `domain/SalesSource` (tables, join field, week, year and date fields, value and units fields, product link, GID field, client ID; `ConfigInvalid` naming the setting; the `weekYear` fields with the `weekperiod` / `yearperiod` fallback); verify PHPUnit tests for a hand-written class, a `BaseLclAdvance` class, and each missing or unsafe setting.
- [x] 2.2 Implement the week-list and weekly-series SQL builders as pure functions over `SalesSource` (latest 52 weeks for the project's customers, left join of the store's sums, optional level column and escaped items); verify PHPUnit tests on the generated SQL for both class kinds, with and without a level.

## 3. Sales resources (comphp)

- [x] 3.1 Implement `StoreWeeks` (customer and store checked with `InputGuard`, level checked against the configured levels, at most 200 items, 52 entries with zeros, cached per project and request); verify PHPUnit tests for the input checks and a smoke run of the stub harness for each error code.
- [x] 3.2 Implement `LevelItems` (items of the level for the store over the 52 weeks, value and units, highest value first, names trimmed and decoded); verify PHPUnit tests and the stub harness.
- [x] 3.3 Run both resources for projects 1431 and 2132 through the local comphp for one store and the brand level; verify 52 weeks, sensible totals, and that the whole-store values for 1431 match the legacy line chart for the same store and weeks (or record each difference in `docs/local-setup.md`). (2026-12-14: store 4740, Asda: 52 weeks for both projects; the 49 weeks both local databases share are identical between 1431 and 2132; Nutella at 1431 matches the legacy `getLineChartData` in value, units and week-ending date for all 52 weeks; brand items sum to the whole-store total.)

## 4. Angular data and maths (test-first)

- [x] 4.1 Add `storeWeeks()` and `levelItems()` to `TabappV2Client`, their types, and the fake client's sample data; verify Vitest tests for the URLs (sorted parameters, `items[]`) and envelope handling.
- [x] 4.2 Implement `features/find-uplift/uplift.ts` (periods with and without a window, averages, uplift percentage and added value from averages with `null` cases, largest rise); verify Vitest tests with the spec's worked examples, including uneven periods and the start of the data.
- [x] 4.3 Extend `StoryFlow` with the activity (week, scope, items, metric, window, figures): Step 2 complete when it exists, cleared when the store changes; verify Vitest tests for the step guard reaching `#/story` only after "Use this week".

## 5. Step 2 screen (test-first through the DOM)

- [x] 5.1 Build `FindUpliftPage` with the store summary, metric switch, scope switch and item picker (search, "1 item" / "Multiple items" switch with the first item chosen and the last ticked item kept, 200-item limit), loading and error states with "Try again", and the no-sales message; verify page DOM tests for each spec scenario of "chooses value or units", "narrows the chart" and "Loading and errors".
- [x] 5.2 Build `UpliftChart` (SVG line, axis, inspected-week marker and colour split, largest-rise marker, zoom by drag, keyboard Left / Right / Home / End) and the week detail (figures, window 3 / 4 / 5 and Clear, previous and next, live region); verify page DOM tests for inspecting by click and keyboard, the window, zoom and reset, and the insight.
- [x] 5.3 Wire "Use this week" and "Change store", the `#/uplift` route to the new page, and restoring Step 2 when returning from Step 3; verify page DOM tests for both actions and the return, and that Step 3 still shows its placeholder.
- [x] 5.4 Run the axe check of Step 2 with an item ticked and a week inspected; verify no violations.

## 6. End-to-end check

- [ ] 6.1 Open project 2132 from the local portal on a tablet-sized viewport, choose a store, explore brands, inspect and use a week; verify the screen against the prototype, fix visual issues, and check colour contrast of the chart and controls.
- [x] 6.2 Run `pnpm test`, `pnpm build`, the `tabappv2` PHPUnit suite, and `openspec validate story-builder-find-uplift --strict`; verify all pass with no warnings.

## 7. Prototype look (screenshots of 2026-12-14)

- [x] 7.1 Change the item picker to the prototype's (checklist with "All <level>" for every level but the last, the "1 item / Multiple items" switch on the last), test-first; verify page DOM tests for each spec scenario of "narrows the chart".
- [x] 7.2 Restyle Step 2 as the prototype: toolbar with store and "52 weeks" pills and the measure switch on the right, the filter pane with scope buttons in rows of three and the selection summary, the chart with a point per week, axis labels, the zoom row, the yellow insight, the "Earlier weeks / Latest" guide, the green week detail, and the footer with "Change store" and its hint; verify the page tests and the axe check.


## 8. Item sales follow the chart (client feedback of 2026-12-24)

- [x] 8.1 Return each item's weekly value and units from `LevelItems`, test-first in `LevelItemWeeksTest` and `SalesQueriesTest`; verify through the local comphp that the weeks add up to the totals.
- [x] 8.2 Show each item's sales, the list order and the dates above the chart for the shown weeks (zoom, window or all 52), test-first through the DOM.

## 9. Order by units, keep the time selection (client feedback of 2026-12-24)

- [x] 9.1 Order the items by the chosen metric, and open the last level on the first listed item; test-first through the DOM.
- [x] 9.2 Keep the zoom, the chart window and the inspected week when the items, the mode, the level or the metric change; test-first through the DOM; verify in Chrome.

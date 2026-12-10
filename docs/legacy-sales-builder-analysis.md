# Legacy Sales Builder analysis

Findings from reading the legacy Sales Builder backend and frontend, to inform the v2 rebuild.
Explored on 2026-12-10.

## Decisions so far

- v2 gets a real backend: a new `classes/tabappv2/` namespace inside `comphp`, reusing its framework (auth, `settingsGateway`, client settings, Redis, DB connections).
- `tabappv2` serves all current Sales Builder clients from day one and reads each client's shape from its settings: product levels, time unit, and whether territory exists.
- v2 is a new product built from the prototype (`docs/prototype/story-builder-prototype.html`).
- Legacy features listed in section 7 are added only when asked for; they are not parity targets.
- Product scope levels are data: `tabappv2` returns each project's configured chart levels (2 to 5), labelled from `client_config.csv_column`.
  The prototype's fixed `Store | Brand | SKU` becomes `Store | <level 1> | ... | <level N>` (see section 6).

## Sources read

- `comphp/classes/tabapp/`: `SalesBuilderPage`, `SalesBuilder1Page`, `SalesBuilder2Page`, `SalesBuilder4Page`, `SalesBuilder5Page`, `SalesBuilder6Page`, `SalesBuilder7Page`, `SalesBuilderSlideGenerator`, `SummaryPage`, `TabApps`, `UploadHandler`.
- `comphp/classes/tabappv1/`: all files.
- Base chain: `comphp/classes/SummaryPage.php` extends `comphp/config/UlConfig.php`.
- `comphp/projectstructure/MEASURE_AS_DIFF_COLUMN_AND_TYLY_AS_ROW.php`.
- `comphp/filters/timeFilter.php` (`getSlice`, `TSM` handling).
- `comphp/datahelper/Common_Data_Fetching_Functions.php` (`LineChartAllData`).
- `comphp/index.php`, `comphp/apiIndex.php`, `comphp/projectsettings/settingsGateway.php`.
- All 21 `comphp/projectsettings/*SalesBuilder*.php` client settings.
- Legacy frontends `sales-builder/project*`, mainly `projectv5` and `projectv6` (`js/controllers/appConfigController.js`, `views/appConfig.html`).
- Project-manager database exports (2026-12-10): `pm_config` rows for every Sales Builder project, and `client_config` labels for their accounts.

## 1. Request routing in comphp

Every request goes through `comphp/index.php`, which instantiates `classes\<destination>` and calls `go($settingVars)`.

```
GET /comphp/index.php?destination=tabapp\SalesBuilder5Page&action=...&projectType=sales-builder&projectID=...
        |
        v
 index.php controller (shared)
   AccessebilityChecker  -> auth / session via config.xml
   settingsGateway       -> projectID -> client settings class (tables, fields, GID, aid)
   RedisCache            -> whole-response cache keyed by request
   PreventInjection      -> escapes every $_GET / $_POST value
        |
        v
 new $class()->go($settingVars)  -> returns array, printed as JSON
```

A new `classes/tabappv2/` folder plugs into this without framework changes.
Because `destination` selects the class, `tabappv2` can use one small class per resource instead of one class with an `action` switch.
`bringSafety()` only cleans `$_GET` and `$_POST`, which favours form-encoded requests over JSON bodies.

## 2. Version lineage

| Frontend | Backend class | What it added |
|---|---|---|
| `project/` | `tabapp\SalesBuilderPage` | Base: territory, group, store, product tabs, weekly line chart, image upload. |
| `projectv1`, `projectv2` | `tabapp\SalesBuilder1Page` | Store search (`getFilteredMarketList`), lazy product tabs (`getTabDatalist`). |
| `projectv3` | `tabappv1\SalesBuilder1Page` | Daily (`date`) time unit, as a branch. |
| `projectv4` | `tabapp\SalesBuilder4Page` | `storeChange` step that loads the time list per store. |
| `projectv5` | `tabapp\SalesBuilder5Page` + `SalesBuilderSlideGenerator` | Compare-store grid, saved HTML reports, server PPT (PhpPresentation), average price, stock, many config flags. |
| `projectv6` | `tabapp\SalesBuilder6Page` | Fork of v5: removes PPT, adds "Sales Insights" (SKU last N days vs previous N days). |
| `projectv7` | `tabapp\SalesBuilder7Page` | Older copy of v5 from before the PHP 8 fixes. |

v5 and v6 are the real references.
Client settings names agree: `FerreroSalesBuilderV5`, `FoxsSalesBuilderV5`, `PandgMultsDailySalesBuilderV6`.

`SalesBuilder7Page.php` declares `class SalesBuilder5Page`, while the v7 frontend calls `destination=tabapp\SalesBuilder7Page`.
That class name never exists, so v7 likely fails with "Class not found" unless production differs from this checkout.

Most of `tabappv1/` is copies that still declare `namespace classes\tabapp`.
Only `tabappv1/SalesBuilder1Page.php` really lives in `classes\tabappv1`.

The legacy frontend gets `projectID` (encrypted) from the URL.
Without it, the frontend shows a PIN page (`pinAuthenticateController.js`).
The mapping from client to frontend version is not in code.

## 3. Legacy flow, end to end (v5)

```
 [default action]  init
   -> showTerritory ? territoryList : groupList
   -> template images, currencySign, project name, customer logo path,
      timeSelectionUnitOptions, territoryMultySelect,
      compare-store / avg price / stock flags
   -> savedReports (also deletes this user's reports older than 14 days)
      |
 [territoryChange] -> groupList (customers = GIDs present in the chosen territories)
      |
 [groupChange]     -> store list (storeDataHelper)
      |               if count > salesbuilder_store_dd_max_count: list cached in Redis,
      |               frontend searches it via getFilteredMarketList after 3 characters
      |
 [storeChange]     -> weekYear list (each week has a numdata index) or min/max date for daily
      |               + MEASURE_SELECTION_LIST (Value / Volume)
      |
 [getProductFilterData] -> filter tabs from productDataHelper (first tab loaded, rest lazy
      |                    via getTabDatalist) + chart-level tabs from productLevelToChart
      |                    + store banner / region for compare-store matching
      |
 user picks ACTION WEEK and N (weeksPrePost)
      |
 [getProductData]  the uplift finder
      |   rows grouped by the chosen product level, filtered to the store and FSP filters
      |   "TY" = post window, "LY" = pre window (see section 4)
      |   per measure: PRE avg, POST avg, UPLIFT, UPLIFT %
      |   top 50 by post value (LIMIT 51 to detect overflow), sorted by uplift desc
      |
 user ticks product(s) in the ranked grid
      |
 [getLineChartData] series over [pre start .. post end] for the selected product(s)
      |              generateType=ppt -> preparePPT() instead (v5, feature-flagged)
      |
 [getUpdatedStoreGrid]     optional compare store: other stores whose pre value is within
 [getComparisonChartData]  +/- scale% of this store, optionally same banner / region /
      |                    territory; returns a SecondaryLineChart
      |
 slides
   1     chart + pods: avg pre / post, % uplift, uplift value, weekly pre and post tables,
         "Vs. X% (comparison store)" when comparing
   2..n  photo slides (cropped uploads), one per extra slide
   3     product selection table (SIN, NAME)
   background template images per project, style settings (title, grid, pod sizes and colours)
      |
 output: PNG per slide (client canvas) | PPT (server) | "Save all slides as HTML" report
```

v6 adds `skuSalesInsights` and `fetchSalesInsightsChart`.
They compare the last N days with the previous N days per SKU, showing sales, average price and zero-sale days, plus a daily chart.

## 4. Business logic

### Pre and post windows

The frontend computes the windows from the action week and N (`appConfigController.js` `getTimeSelection`, around line 2462).

- Post window: the action week through action week + N - 1.
- Pre window: the N weeks before the action week.
- Both windows are clamped to the available weeks, so the pre and post counts can differ.
- For daily clients the same logic runs in days, clamped to the data's min and max date.

For the uplift grid the frontend sends:

| Param | Meaning |
|---|---|
| `FromWeek`, `ToWeek` | Post window. |
| `FromWeekPrv`, `ToWeekPrv` | Pre window. |
| `weekPre`, `weekPost` | Number of weeks in each window after clamping. |
| `TSM=2` | Tells `timeFilter` to use the previous-period range as "LY". |

For the line chart it sends `FromWeek` = pre start and `ToWeek` = post end, with no `TSM`.

With `TSM=2`, `timeFilter` replaces `lyWeekRange` with the previous-period range.
The backend then reuses the framework's this-year / last-year SQL to mean post / pre.
Any reused SQL inherits this, so `tabappv2` should expose it as `pre` and `post`.

### Uplift definitions disagree

| Where | Definition |
|---|---|
| Backend `getProductData` | PRE = sum(pre) / weekPre, POST = sum(post) / weekPost, UPLIFT = sum(post) - sum(pre), UPLIFT % = (sum(post) - sum(pre)) / sum(pre). |
| Backend PPT (`setWeeklySalesBoxValues`) | avgPre, avgPost as above, uplift = sumPost - sumPre, % = (sumPost - sumPre) / sumPre. |
| Legacy frontend (`setWeeklySalesBoxValues`, around line 1288) | Computes the same sums and averages on the client from the chart series. |
| Prototype (`getMetrics`) | uplift % = (avgPost - avgPre) / avgPre, added value = (avgPost - avgPre) x postWeeks. |

All definitions agree when the pre and post windows have the same length.
They diverge when clamping makes the windows uneven, for example an action week near either end of the data.
v2 needs one definition, computed in one place.

### Prototype logic with no legacy equivalent

- "Largest rise": the week with the biggest increase over the average of the previous 3 weeks.
- Chart window: 3, 4 or 5 weeks each side, or the full range when cleared.
- Brand / SKU scopes combine selected items into one series.

## 5. Client configuration surface

All 21 Sales Builder clients use `projectStructureType = MEASURE_AS_DIFF_COLUMN_AND_TYLY_AS_ROW`, via `BaseLcl` or `BaseMults` (which extends `BaseLcl`).
The variation between clients is configuration:

| Setting | Source | Effect |
|---|---|---|
| `has_territory`, `territory_selection` (`MULTY_SELECT`) | project configuration | Whether territory exists, single or multi select. |
| `territorytable`, `territoryField` | client settings | Territory lookup. |
| `grouptable`, `GID` | client settings | Customers (groups). |
| `storeDataHelper`, `salesbuilder_store_dd_max_count` | client settings, project configuration | Store field; full list vs server-side search. |
| `productDataHelper` (`A-B-C`, `#` joins combined labels) | client settings | Product filter levels. |
| `productLevelToChart`, `has_leveltochart`, `level_to_chart_settings` | client settings, project configuration | Levels the chart and uplift grid group by. |
| `timeSelectionUnitOptions` (`weekYear`, `date`) | client settings | Weekly, daily, or both. |
| `MEASURE_SELECTION_LIST` | client settings | Measures and their names (overridden to "Units" for aid 173). |
| `currencySign` | client settings | Formatting. |
| `PRIVATE_LABEL`, `privateLabelFilterField` | client settings | Private label filtering. |
| `salesbuilder_show_avg_price`, `salesbuilder_show_stock` | project configuration | Extra series. |
| `salesbuilder_enable_compare_store_grid`, `salesbuilder_banner_field`, `salesbuilder_region_field`, `salesbuilder_default_compare_scale`, `salesbuilder_max_day_count` | project configuration | Compare store. |
| `salesbuilder_enable_ppt_download`, `salesbuilder_max_ppt_slide_count` | project configuration | PPT export (v5). |
| `uploadDir`, `templateImageCustomList`, `defaultSlideBackgroundImgName`, `isShowCustomerLogo`, `clickHereToAddText` | client settings | Slide branding. |
| `salesBuilderSavedReportsTable`, `rdetrackertable` | client settings | Saved reports, usage tracking (tracking call is commented out). |

Daily-capable clients: `DuracellMultsDailySalesBuilderV3`, `DuracellMultsDailySalesBuilderV4`, and the `PandgMultsDailySalesBuilder*` variants.
Weekly-only examples: `FerreroSalesBuilderV5`, `FoxsSalesBuilderV5`, `FerreroBestwaySalesBuilder`, `FerreroTescoIrelandSalesBuilder`.

## 6. Per-project configuration

These findings come from the project-manager MySQL database, the connection `settingsGateway::getAllConfiguration()` reads (cached in Redis as `pm_config_settings`).
Project flags live in `pm_config` (`projectID`, `accountID`, `setting_name`, `setting_value`).
Column labels live in `client_config` (`cid`, `projectID`, `database_name`, `db_table`, `db_column`, `csv_column`).

### Projects and client settings classes

From the `projectID` switch in `settingsGateway.php`.

| projectID | Account (cid) | Client settings class |
|---|---|---|
| 462 | 27 AG Barr | `AgbarrSalesBuilder` |
| 497 | 3 Ferrero | `FerreroSalesBuilderV5` when `v=v4`, otherwise `FerreroSalesBuilder` |
| 1431 | 3 Ferrero | `FerreroSalesBuilderV5` |
| 1179 | 3 Ferrero (Tesco Ireland) | `FerreroSalesBuilderV5` |
| 649 | 3 Ferrero (Bestway) | `FerreroBestwaySalesBuilder` |
| 650 | 3 Ferrero (Booker) | `FerreroBookerSalesBuilder` |
| 754, 804 | 3 Ferrero (Blakemore) | `FerreroBlakemoreSalesBuilder` |
| 827 | 3 Ferrero (Ireland mults) | `FerreroIrelandMultsSalesBuilder` |
| 839 | 62 UB | `UbTescoSalesBuilder` |
| 580 | 69 Gaylea | `GayleaLclSalesBuilder` |
| 1458 | 164 Fox's | `FoxsSalesBuilderV5` |
| 1642, 1926 | 173 FBCUK | `FbcukSalesBuilderV5` (class file missing from this checkout) |
| 781 | 126 P&G | `PandgMultsDailySalesBuilderV4` when `v=v4`, otherwise `PandgMultsDailySalesBuilder` |
| 1414 | 126 P&G | `PandgMultsDailySalesBuilderV4` |
| 920, 962, 1116 | 126 P&G (1116 Gillette) | `PandgMultsDailySalesBuilderV1` |
| 1109 | 126 P&G | `PandgMultsDailySalesBuilderV3` |
| 1630, 1745 | 126 P&G | `PandgMultsDailySalesBuilderV6` |
| 1138 | 153 Duracell | `DuracellMultsDailySalesBuilderV3` |
| 1492 | 153 Duracell | `DuracellMultsDailySalesBuilderV4` |

`FbcukSalesBuilderV5` is referenced by projects 1642 and 1926 but has no class file here, so this checkout is behind production.
`HeinekenSalesBuilder`, `PandgSalesBuilder` and `FerreroSalesBuilderV2` are not wired to any project.
The `v=v4` switch for 497 and 781 means the client settings class depends on a request parameter; `tabappv2` should resolve one class per project.

### Chart levels and their labels

`level_to_chart_settings` lists the levels in order, separated by `|`.
`NAME#ID` shows the item name with its ID next to it, for example `PNAME#PIN`.
Labels are each column's `csv_column` in `client_config` for the account.
Every `client_config` row returned is account-wide (`projectID` is NULL), and the `product` labels sit in database `canadalcl`.

| Project(s) | Client | `level_to_chart_settings` | Labels, first is the default tab |
|---|---|---|---|
| 462 | AG Barr | `PNAME_ROLLUP2#PIN\|agg1\|agg2` | PRODUCT (+PIN), BRAND, BRAND RANGE |
| 497 | Ferrero | `PNAME_ROLLUP2\|agg1\|agg2` | MASTER SKU, BRAND, BRAND RANGE |
| 827 | Ferrero Ireland mults | `PNAME_ROLLUP2#PIN\|agg1\|agg2` | MASTER SKU (+PIN), BRAND, BRAND RANGE |
| 650 | Ferrero Booker | `PNAME#PIN\|agg1\|agg2` | BASE SKU (+PIN), BRAND, BRAND RANGE |
| 649 | Ferrero Bestway | `PNAME_ROLLUP\|PNAME#PIN\|agg1\|agg2` | SKU, BASE SKU (+PIN), BRAND, BRAND RANGE |
| 754, 804 | Ferrero Blakemore | `PNAME#PIN\|BRANDGROUP\|BRAND` | BASE SKU (+PIN), MY BRAND GROUP, MY BRAND |
| 1179 | Ferrero Tesco Ireland | `PNAME_ROLLUP#PIN\|BRANDGROUP\|BRAND\|MERCH_CAT` | SKU (+PIN), MY BRAND GROUP, MY BRAND, CATEGORY |
| 1431 | Ferrero | `PNAME_ROLLUP2\|PNAME_FIELD\|BRANDGROUP\|BRAND\|agg8` | MASTER SKU, SKU NAME, MY BRAND GROUP, MY BRAND, FIELD_SEASONALITY |
| 580 | Gaylea | `PNAME#PIN\|agg1\|agg2` | BASE SKU (+PIN), BRAND, CATEGORY |
| 839 | UB Tesco | `PNAME#PIN\|agg4\|agg1\|agg2` | BASE SKU (+PIN), SEASONAL AYR, SUB CATEGORY, CATEGORY |
| 1458 | Fox's | `PNAME_ROLLUP2\|BRAND` | MASTER SKU, MY BRAND |
| 1642 | FBCUK | `PNAME_FIELD\|PNAME_ROLLUP2\|BRAND` | SKU NAME, MASTER SKU, SUB BRAND |
| 1926 | FBCUK | `PNAME_ROLLUP2\|BRAND` | MASTER SKU, SUB BRAND |
| 781, 920, 962, 1109, 1116, 1414, 1630, 1745 | P&G | `PNAME_ROLLUP#PIN_ROLLUP\|MERCH_SUBCAT\|BRAND\|MERCH_CAT` | SKU (+PIN), FORMAT, BRAND, CATEGORY |
| 1138, 1492 | Duracell | `PNAME_ROLLUP\|agg1\|MERCH_SUBCAT` | SKU, FAMILY, SUB CATEGORY |

Every project has `has_leveltochart = 1`.
The first level is always an item level, named BASE SKU, SKU, MASTER SKU, PRODUCT or SKU NAME depending on the client.
A brand-like level is not universal.
UB Tesco has none, and Duracell has FAMILY and SUB CATEGORY instead.
The same column means different things per account, for example `agg1` is BRAND for Ferrero, AG Barr and Gaylea, SUB CATEGORY for UB, FAMILY for Duracell, and PACK FORMAT for FBCUK.
Labels are stored in upper case and named inconsistently (`FIELD_SEASONALITY`, `SEASONAL AYR`), so v2 needs a display form.

Consequences for `tabappv2`:

- Return the project's levels as a list of `{ key, label, showsId }`, in configured order.
- Resolve each label from `client_config`, preferring a row with the project's `projectID` over the account-wide row, and matching `database_name` and `db_table`.
- Treat level 1 as the item level, the one the prototype calls SKU.

### Territory and store selection

| Projects | `has_territory` | Store list |
|---|---|---|
| 462, 497, 649, 650, 754, 804, 827, 839, 1179, 1431, 1458, 1642, 1926 | 1 or not set (defaults to on) | Full list |
| 781 | 1, `territory_selection = MULTY_SELECT` | Full list |
| 580, 920, 962, 1109, 1116, 1138 | 0 | Full list after picking a customer |
| 1414, 1492, 1630, 1745 | 0 | Server-side search (`salesbuilder_store_dd_max_count = 50`) |

`salesbuilder_store_dd_max_count` defaults to -1 in `SalesBuilder5Page`, which means always return the full list.
The prototype's step 1 starts from a territory, so v2 needs a different entry for the 10 projects without one.
The four projects with a store cap need search over the server, since their full store list is too large to send.

### Legacy features in use

| Flag | Projects with it on |
|---|---|
| `salesbuilder_enable_compare_store_grid` | 1179, 1414, 1431, 1492, 1630, 1642, 1745, 1926 (1458 sets it to 0) |
| `salesbuilder_enable_ppt_download` | 1179, 1414 |
| `salesbuilder_show_avg_price` | 1179, 1414, 1431, 1642, 1745 |
| `salesbuilder_show_stock` | 1179, 1431 |

No project sets `database_name` in `pm_config`.
These features stay out of scope until asked for, but this table shows who would ask.

## 7. Legacy features compared with the prototype

| Legacy feature | Prototype |
|---|---|
| Territory, optional, single or multi select | Single territory, remembered on the tablet. |
| Customer step, then store | Flattened: territory, then all its stores, customer as a filter. |
| Ranked uplift grid (top 50 products) | Not present: chart exploration and "largest rise" insight. |
| Multiple products, one slide each | Not present: one story; multiple SKUs combine into one line. |
| Compare store (+/- scale%, banner / region / territory match) | Not present. |
| Weekly and daily data | Weekly only, 52 weeks. |
| Average price and stock series | Not present (stock exists in the fake data, unused). |
| Background templates and style settings | Three fixed layouts. |
| Photo slides with crop | One photo on the slide with crop, tune and caption. |
| Server PPT export | PNG export from canvas on the client. |
| Saved HTML reports with 14-day expiry | Not present. |
| Sales Insights (v6) | Not present. |
| Not present | Presets, private feedback and ratings, stickers, second "after" photo. |

Per the decisions above, the legacy-only rows are out of scope until requested.

## 8. Hazards not to carry into tabappv2

- SQL is built by concatenating request values: `SELECTED_SNO`, `reportID`, `storeBanner`, `storeRegion`, `filtered_territory` and others go in unquoted or only escaped.
- Static mutable state: `timeFilter::$tyWeekRange` and `$lyWeekRange` are globals, and actions rewrite `$_REQUEST` mid-request (`prepareComparisonChartData`, `preparePPT`).
- Two SQL dialects for the same update: v5 uses `ALTER TABLE ... UPDATE` (ClickHouse style) and v6 uses `UPDATE ... SET`.
  `db\QueryHandler` lives outside `comphp`, so the engine per client is unconfirmed.
- Reading the saved report list deletes reports older than 14 days as a side effect.
- Saved slides are written as HTML files under the frontend folder (`projectDIR/savedSlides`) with `chmod 0777`.
- `getProductData` and `getProductSellingStoresData` reference an undefined `$extraWhereClause`.
- The v7 class name mismatch described in section 2.

## 9. Open questions

- Which database engine each Sales Builder client runs on (MySQL, ClickHouse, or both).
- Which client projects use which frontend version in production, and whether v7 is deployed anywhere.
- Where the prototype's presets, feedback, ratings and second photo should be stored, and who reads them.
- One uplift definition for v2 when pre and post windows differ in length.
- Whether v2 needs daily granularity at all.
  Every daily-capable client also lists `weekYear` in `timeSelectionUnitOptions`, so a weekly-only v2 can still serve them.
- How the scope control shows 2 to 5 configured levels with long labels on a tablet, for example a segmented control with a "More" menu, or a level dropdown.
- What step 1 looks like for projects without territory: customer first, or store search straight away.
- Whether production `comphp` matches this checkout, given the missing `FbcukSalesBuilderV5`.
- How v2 authenticates: the legacy PIN page and encrypted `projectID`, or something new.

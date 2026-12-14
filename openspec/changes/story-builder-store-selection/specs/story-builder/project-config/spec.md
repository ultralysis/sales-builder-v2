## Purpose

Describes the per-project shape the v2 backend derives from each Sales Builder project's existing configuration, so one frontend can serve every project without hard-coded client logic.

## ADDED Requirements

### Requirement: Project configuration is served per project
The backend SHALL return one configuration document for the requested project.
The document SHALL contain the project name, the currency sign, the territory mode, the store list mode, the chart levels, and the available time units.
The backend SHALL derive every value from the project's existing configuration (`pm_config`, `client_config` and the client settings class) and SHALL NOT require new per-project configuration.

#### Scenario: Weekly project with territory
- **WHEN** the configuration is requested for project 497 (Ferrero)
- **THEN** the response has territory mode "single", store list mode "full", currency sign "£", time units containing "week", and three chart levels

#### Scenario: Unknown project
- **WHEN** the configuration is requested for a project that is not a Sales Builder project
- **THEN** the backend responds with an error the frontend can recognise as "project not found", and no configuration

### Requirement: Territory mode follows has_territory
The territory mode SHALL be "none" when `has_territory` is `0`, and "single" otherwise, including when `has_territory` is not set.
A project configured with `territory_selection = MULTY_SELECT` SHALL still use territory mode "single".

#### Scenario: Project without territory
- **WHEN** the configuration is requested for project 1630 (`has_territory = 0`)
- **THEN** the territory mode is "none"

#### Scenario: Territory setting missing
- **WHEN** the configuration is requested for project 462, which has no `has_territory` row
- **THEN** the territory mode is "single"

#### Scenario: Multi-select project
- **WHEN** the configuration is requested for project 781 (`territory_selection = MULTY_SELECT`)
- **THEN** the territory mode is "single"

### Requirement: Store list mode follows the store cap
The store list mode SHALL be "search" when `salesbuilder_store_dd_max_count` is set to a value of 0 or more, and "full" otherwise.
The configuration SHALL include the search threshold as the minimum number of characters a search needs, which is 3.

#### Scenario: Capped project
- **WHEN** the configuration is requested for project 1414 (`salesbuilder_store_dd_max_count = 50`)
- **THEN** the store list mode is "search" and the minimum search length is 3

#### Scenario: Uncapped project
- **WHEN** the configuration is requested for project 580, which has no store cap
- **THEN** the store list mode is "full"

### Requirement: Chart levels come from level_to_chart_settings
The chart levels SHALL be the entries of the project's `level_to_chart_settings`, in configured order.
Each level SHALL have a stable key, a label, and a flag that says whether its items carry an ID shown next to the name (an entry written as `NAME#ID`).
The label SHALL be the column's `csv_column` from `client_config`.
A `client_config` row for the project SHALL take precedence over the account-wide row for the same column.
The first level SHALL be treated as the item level.

#### Scenario: Levels with an ID column
- **WHEN** the configuration is requested for project 1179 (`PNAME_ROLLUP#PIN|BRANDGROUP|BRAND|MERCH_CAT`)
- **THEN** the levels are, in order, "SKU" with an ID, "MY BRAND GROUP", "MY BRAND" and "CATEGORY", each without an ID

#### Scenario: Same column, different label per account
- **WHEN** the configurations are requested for project 497 (Ferrero) and project 1492 (Duracell)
- **THEN** the level on column `agg1` is labelled "BRAND" for 497 and "FAMILY" for 1492

#### Scenario: Project-specific label override
- **WHEN** `client_config` has an account-wide label and a project-specific label for the same column
- **THEN** the configuration for that project uses the project-specific label

#### Scenario: Chart levels missing
- **WHEN** a project has `has_leveltochart` not equal to `1` or an empty `level_to_chart_settings`
- **THEN** the backend responds with a configuration error that names the missing setting, and no configuration

### Requirement: Level labels are shown in a readable form
The frontend SHALL show each level label in title case, with underscores shown as spaces.
The words "SKU", "PIN" and "AYR" SHALL stay in upper case.

#### Scenario: Upper-case label
- **WHEN** a level label is "MY BRAND GROUP"
- **THEN** it is shown as "My Brand Group"

#### Scenario: Label with an underscore
- **WHEN** a level label is "FIELD_SEASONALITY"
- **THEN** it is shown as "Field Seasonality"

#### Scenario: Label with a kept acronym
- **WHEN** a level label is "MASTER SKU"
- **THEN** it is shown as "Master SKU"

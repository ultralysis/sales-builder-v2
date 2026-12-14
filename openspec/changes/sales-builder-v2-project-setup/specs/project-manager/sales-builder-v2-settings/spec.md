## Purpose

Defines the project-manager page where administrators check and edit the setup of Sales Builder v2 projects: who can use it, what it shows, which settings it changes, and how it validates them.

## ADDED Requirements

### Requirement: The page exists for Sales Builder projects and acts only on v2 projects
Project-manager SHALL offer a "Sales Builder V2 Settings" page among the Project Configuration pages when the selected project type is Sales Builder (type 12), with the same view and edit permissions as the other Project Configuration pages.
For a selected project that is not a v2 project, the page SHALL say that it applies to Sales Builder v2 projects only and SHALL show no settings form.
The server SHALL refuse to read or save v2 settings for a project that is not a v2 project.
The existing Project Class Configuration, General Settings, Select Level To Chart, Data Colour Configuration and Flush Cache pages SHALL stay available for v2 projects, unchanged.
The Time Filter Settings page SHALL be offered for Sales Builder projects too, because v2 projects using the generic settings class take their weeks from it.

#### Scenario: v2 project selected
- **WHEN** an administrator selects a v2 project and opens "Sales Builder V2 Settings"
- **THEN** the page shows the project's setup check and its v2 settings

#### Scenario: Legacy project selected
- **WHEN** an administrator selects project 1431 and opens "Sales Builder V2 Settings"
- **THEN** the page says it applies to v2 projects only and shows no form

#### Scenario: Save request for a legacy project
- **WHEN** a save request names a project that is not a v2 project
- **THEN** the server refuses it and changes nothing

#### Scenario: Other project types
- **WHEN** the selected project type is not Sales Builder
- **THEN** the page is not offered

### Requirement: The page shows whether the project is ready to open v2
The page SHALL show a setup check that lists, each as ready or not ready with a short reason:
- the master project URL starts with `sales-builder-v2/`,
- "load latest" is switched off for the project,
- the data source is complete: database, client ID, main table, time table and at least one customer ID,
- when territory is on, the territory table is set or defaults to `territory`,
- the sales data Step 2 "Find uplift" reads is configured: a week-and-year time filter (`has_time_filter_selection` on and a `weekYear` entry in `time_filter_selection_configuration`), and the sales value and units columns (`project_value`, `project_volume`).
Each item that is not ready SHALL say where to fix it.

#### Scenario: Load latest switched on
- **WHEN** the selected v2 project has "load latest" switched on
- **THEN** the setup check marks it not ready and says to switch it off in Manage Projects

#### Scenario: No weekly time filter
- **WHEN** the selected v2 project has no `weekYear` time filter configured
- **THEN** the setup check marks the sales data not ready and points to Time Filter Settings

#### Scenario: Missing main table
- **WHEN** the selected v2 project has no main table configured
- **THEN** the setup check marks the data source not ready and points to Project Class Configuration

### Requirement: The page edits the settings v2 reads
The page SHALL let an administrator view and change these settings of the selected v2 project:
- territory on or off (`has_territory`),
- the territory level, a whole number from 1 to 10 (`has_territory_level`),
- how stores are found: the full store list, or search with a store count threshold, a whole number from 0 to 100000 (`salesbuilder_store_dd_max_count`, cleared for the full list),
- the store name field, chosen from the store table columns listed in the project's client configuration (the field of the last entry of `market_settings`, keeping the other entries and the `#` ID part).
The page SHALL describe each setting in terms of what v2 users see.
The page SHALL show the levels to chart, the customer colours and the currency as read-only summaries with links to the pages that edit them.

#### Scenario: Switch to store search
- **WHEN** an administrator chooses store search with threshold 500 and saves
- **THEN** `salesbuilder_store_dd_max_count` is 500 and the next opening of v2 for that project asks the user to type to search stores

#### Scenario: Back to the full list
- **WHEN** an administrator chooses the full store list and saves
- **THEN** `salesbuilder_store_dd_max_count` is cleared and v2 lists the stores

#### Scenario: Store name field keeps other entries
- **WHEN** `market_settings` is `BANNER|SNAME#SNO` and an administrator chooses store name field `STORE_NAME`
- **THEN** `market_settings` becomes `BANNER|STORE_NAME#SNO`

### Requirement: Saving validates input and takes effect without a manual flush
The server SHALL validate every value against the rules above and the client configuration, and SHALL save nothing when any value is invalid, answering with a message per invalid field.
After a successful save the server SHALL clear the project's cached data, so the next opening of v2 uses the saved settings.
Each save SHALL record the administrator as the action user, as other project-manager pages do.

#### Scenario: Invalid threshold
- **WHEN** an administrator enters threshold `-5` and saves
- **THEN** nothing is saved and the page shows that the threshold must be a whole number from 0 to 100000

#### Scenario: Unknown column
- **WHEN** a save request names a store name field that the client configuration does not list for the store table
- **THEN** nothing is saved and the request is answered with a field error

#### Scenario: Successful save
- **WHEN** an administrator saves valid changes
- **THEN** the page confirms the save, the project's cache is cleared, and reopening the page shows the saved values

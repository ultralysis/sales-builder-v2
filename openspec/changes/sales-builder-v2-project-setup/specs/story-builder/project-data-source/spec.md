## Purpose

Defines how the v2 backend reads a project's store, territory and customer setup, both for projects whose settings class is written by hand and for projects configured entirely in project-manager, and what it reports when that setup is incomplete.

## ADDED Requirements

### Requirement: Projects on hand-written settings classes keep their setup
For a project whose settings class defines the territory field, the backend SHALL use that definition, and the territory, customer and store results SHALL be the same as before this change.

#### Scenario: Legacy class project
- **WHEN** Step 1 data is requested for a project whose settings class sets its territory field to `territory.Level1`
- **THEN** territory codes and stores are read through `territory.Level1`, as before

### Requirement: Config-driven projects take their setup from project settings
For a project whose settings class does not define a territory field, the backend SHALL use column `Level<N>` of the project's territory table, where `<N>` is the `has_territory_level` setting, or 1 when that setting is empty.
For every project, the customer IDs SHALL come from the project's settings class (the `gids` setting for config-driven projects), and territory codes, customers and stores SHALL be limited to those customer IDs and the signed-in account.

#### Scenario: Default territory level
- **WHEN** a config-driven project has territory on and an empty `has_territory_level`
- **THEN** territory codes are read from column `Level1` of the territory table

#### Scenario: Configured territory level
- **WHEN** a config-driven project has `has_territory_level` set to 2
- **THEN** territory codes and the store filter use column `Level2` of the territory table

#### Scenario: Customer IDs from settings
- **WHEN** a config-driven project has `gids` set to `1|2|3`
- **THEN** only stores and customers with customer ID 1, 2 or 3 are returned

### Requirement: Store names follow the market settings
For every project, each store's name SHALL be read from the store table column named by the last entry of the `market_settings` setting (entries separated by `|`, the part before `#`), when the project's client configuration lists that column for the store table, as the legacy store list does.
Otherwise the store name SHALL be read from the store table's `SNAME` column.

#### Scenario: Single entry
- **WHEN** a project has `market_settings` set to `SNAME#SNO` and its client configuration lists `store.SNAME`
- **THEN** each store's name is read from `store.SNAME`

#### Scenario: Several entries
- **WHEN** a project has `market_settings` set to `BANNER|STORE_NAME#SNO` and its client configuration lists both columns
- **THEN** each store's name is read from `store.STORE_NAME`

### Requirement: Incomplete or unsafe project setup is reported, never queried
Before any data query, the backend SHALL check the settings it needs and answer with a configuration error naming the setting when one is missing or invalid:
- the main table and at least one customer ID SHALL be present,
- the territory level SHALL be a whole number from 1 to 10,
- every table or column name taken from a setting SHALL consist only of letters, digits and underscores, optionally prefixed by a table name and a dot.
A configuration error SHALL be answered without running any data query, and the app SHALL show its "not set up for Sales Builder" message.

#### Scenario: No customer IDs
- **WHEN** a config-driven project has an empty `gids` setting
- **THEN** the backend answers a configuration error naming `gids`, and the app shows that the project is not set up for Sales Builder

#### Scenario: Unsafe table name
- **WHEN** a project's `territory_table` is `territory WHERE 1=1 --`
- **THEN** the backend answers a configuration error naming `territory_table` and runs no query

#### Scenario: Territory level out of range
- **WHEN** a project's `has_territory_level` is `0` or `abc`
- **THEN** the backend answers a configuration error naming `has_territory_level`

### Requirement: The app reads current project settings where caching allows
Every time the app is opened, its project configuration request SHALL make the backend read the project settings from the settings store instead of from its settings cache, as the legacy Sales Builder does on its first request.
Later requests in the same visit SHALL reuse the cached settings.
For a project with response caching on (`has_redis_caching` = 1), the backend replays cached answers until the project's cache is cleared, so settings changed on a page that does not clear the cache SHALL apply after a cache flush, as for the legacy Sales Builder.

#### Scenario: Setting changed on a project without response caching
- **WHEN** a project with `has_redis_caching` = 0 had its settings cached by an earlier visit, and an administrator then changes `has_territory` on the General Settings page
- **THEN** the next opening of the app shows Step 1 according to the changed setting

#### Scenario: Setting changed on a project with response caching
- **WHEN** a project with `has_redis_caching` = 1 has cached answers, and an administrator changes `has_territory` on the General Settings page and then flushes the project's cache
- **THEN** the next opening of the app shows Step 1 according to the changed setting

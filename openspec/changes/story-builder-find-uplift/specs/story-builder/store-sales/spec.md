## Purpose

Describes the backend resources that give Step 2 a store's weekly sales and the items of a chart level, for every Sales Builder project, with the same validation and error handling as the Step 1 resources.

## ADDED Requirements

### Requirement: A store's latest 52 weeks of sales
The backend SHALL return, for a project, a customer ID and a store number, the latest 52 weeks of the project's weekly data, oldest first.
Each week SHALL carry its year, its week number, the date it ends, and the store's sales value and units for that week.
A week in which the store sold nothing in scope SHALL be returned with value 0 and units 0, so the response always has one entry per week.
The latest week SHALL be the latest week with data for the project's customers, the same for every store of the project.
When the project has fewer than 52 weeks of data, the backend SHALL return the weeks it has.

#### Scenario: Whole store
- **WHEN** the weeks are requested for project 2132, customer 1 and a store of that customer, with no chart level
- **THEN** the response has 52 weeks, oldest first, each with year, week, end date, value and units summed over every product the store sold

#### Scenario: Week without sales
- **WHEN** the store sold nothing in scope in one of the 52 weeks
- **THEN** that week is in the response with value 0 and units 0

### Requirement: Sales for chosen items at one chart level
The backend SHALL accept one chart level of the project and up to 200 items of that level, and SHALL then sum only the products whose value at that level is one of the items, into one weekly series.
A chart level that is not one of the project's configured chart levels SHALL be refused as a validation error naming the level parameter.
More than 200 items, or an item list without a chart level, SHALL be refused as a validation error.
Items are compared as given; an item the store did not sell SHALL contribute nothing and SHALL NOT be an error.

#### Scenario: Two brands combined
- **WHEN** the weeks are requested with level "BRAND" and items "KINDER" and "NUTELLA"
- **THEN** each week's value and units are the sums over the store's products of brand KINDER or NUTELLA

#### Scenario: Unknown level
- **WHEN** the weeks are requested with a level that is not configured for the project
- **THEN** the response is a validation error naming the level parameter, and no data

### Requirement: Items of a chart level for a store
The backend SHALL return the items of one configured chart level that the store sold in its latest 52 weeks, each with its sales value and units over those weeks, sorted by sales value, highest first, then by name.
Each item SHALL also carry its value and units for each of those weeks, in the order of the store's weeks and with 0 for a week without sales, so the screen can sum any range of weeks.
Item names SHALL be returned as stored, trimmed, with HTML entities decoded.

#### Scenario: Brands of a store
- **WHEN** the items are requested for level "BRAND" and a store
- **THEN** the response lists each brand the store sold in the 52 weeks once, with its value and units in total and per week, highest value first

### Requirement: Store and customer are checked against the project
The backend SHALL refuse a customer ID that is not one of the project's customers, and a store number that is not a store of that customer, as validation errors naming the parameter, before querying sales.
The store number SHALL be refused when it is empty or longer than 50 characters.

#### Scenario: Store of another customer
- **WHEN** the weeks are requested with customer 1 and the number of a store that belongs only to customer 3
- **THEN** the response is a validation error naming the store parameter, and no data

### Requirement: Incomplete sales configuration is reported, not guessed
When the project's configuration lacks a setting the sales resources need, or holds a value that is not a plain table or column name, both resources SHALL answer a configuration error that names the setting to fix, and SHALL NOT run a query.
The settings checked SHALL include the main table, the time table, the product table, the week and year fields, the value and units fields, and the product link field.

#### Scenario: Missing value field
- **WHEN** a project using the generic settings class has a `project_value` that is not a plain column name
- **THEN** both resources answer a configuration error naming `project_value`

### Requirement: Sales responses are cached like the Step 1 responses
Successful sales responses SHALL be cached per project and request, and SHALL be refreshed by the project's Flush Cache, as the Step 1 responses are.
Validation and configuration errors SHALL depend only on the request and the configuration.

#### Scenario: Same request twice
- **WHEN** the same weeks request is made twice for a project with caching on
- **THEN** the second response equals the first and is served from the cache

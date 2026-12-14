## Purpose

Defines Step 1 of the Store Story Builder, where a field user finds the store in which they spotted a sales uplift, across projects with and without territories and with small or very large store lists.

## ADDED Requirements

### Requirement: Stores are identified by customer and store number
A store SHALL be identified by its customer (group) ID together with its store number, because store numbers repeat across customers.
Every store in a list SHALL carry its customer ID, customer name, store number and store name.

#### Scenario: Same store number at two customers
- **WHEN** a territory contains store number 1065 at two different customers
- **THEN** the list shows two separate store cards, and choosing one does not select the other

### Requirement: Store cards show the customer colour
Each store card SHALL show the customer name with the customer's colour from the project's customer colour configuration, using the project setting over the client setting over the global setting.
When no colour is configured for a customer, the card SHALL use a neutral colour.
Text on a card SHALL meet WCAG AA contrast whatever the customer colour.

#### Scenario: Configured colour
- **WHEN** the colour configuration has "#00539F" for "TESCO" and a store belongs to customer "Tesco"
- **THEN** that store card shows its customer badge in "#00539F"

#### Scenario: No colour configured
- **WHEN** a store's customer has no colour configured
- **THEN** its card shows the customer badge in the neutral colour

### Requirement: Territory entry for projects with territory
For a project whose territory mode is "single", Step 1 SHALL ask for one territory code before showing stores.
The territory field SHALL be a searchable dropdown: clicking it, typing in it, or pressing the down arrow in it SHALL open a list of the project's territory codes directly below the field, showing every code until the user types.
As the user types, the list SHALL show the codes that contain the typed text, without regard to case, with codes that start with the text listed first.
The user SHALL be able to choose a code from the list by clicking it, or with the arrow keys and Enter, and SHALL be able to close the list with Escape.
Stores SHALL be listed only for a code that exactly matches one of the project's territory codes, without regard to case, whether chosen from the list or typed in full.

#### Scenario: List on click
- **WHEN** the user clicks the empty territory field
- **THEN** a list of every project territory code opens below the field

#### Scenario: Suggestions while typing
- **WHEN** the user types "rdm" in the territory field
- **THEN** the list shows every project territory code containing "RDM", with codes starting with "RDM" first

#### Scenario: Match inside a code
- **WHEN** the user types "23010" in the territory field
- **THEN** the list includes "RDM23010"

#### Scenario: Choosing from the list
- **WHEN** the user moves to a code with the arrow keys and presses Enter, or clicks a code
- **THEN** the field shows that code, the list closes, and the stores of that territory appear

#### Scenario: Exact code entered
- **WHEN** the user enters a code that matches a project territory code
- **THEN** the stores of that territory appear, across all customers, sorted by customer name then store name

#### Scenario: No code yet
- **WHEN** the territory field is empty
- **THEN** the store area asks the user to enter a territory code, and lists no stores

#### Scenario: Partial code
- **WHEN** the territory field holds text that is not a project territory code but is contained in at least one
- **THEN** the store area asks the user to choose their territory from the list, and lists no stores

#### Scenario: Unknown code
- **WHEN** the territory field holds text contained in no project territory code
- **THEN** the store area says no territory matches that code, and lists no stores

### Requirement: Territory is remembered on the tablet
Step 1 SHALL offer a "Remember this territory on this tablet" option, off by default, so the territory field starts empty.
While the option is on, the last matched territory code SHALL be stored in the browser for that project only, and pre-filled the next time Step 1 opens for that project, with the option shown on.
Turning the option off SHALL remove the stored code for that project.
The stored code SHALL never leave the browser.

#### Scenario: First visit
- **WHEN** Step 1 opens for a project with no remembered code
- **THEN** the territory field is empty and the option is off

#### Scenario: Code not remembered by default
- **WHEN** the user enters a matching territory code without turning the option on, then opens Step 1 again later for the same project
- **THEN** the territory field is empty

#### Scenario: Code remembered
- **WHEN** the user turns the option on and enters a matching territory code, then opens Step 1 again later for the same project
- **THEN** the territory field is pre-filled with that code, the option is on, and its stores are listed

#### Scenario: Different project
- **WHEN** a code is remembered for project A and the user opens Step 1 for project B
- **THEN** the territory field for project B is not pre-filled from project A

#### Scenario: Option turned off
- **WHEN** the user turns the option off
- **THEN** the stored code for the project is removed, and the next visit starts with an empty territory field

#### Scenario: Remembered code no longer valid
- **WHEN** the remembered code is not among the project's territory codes any more
- **THEN** the field is pre-filled, the store area says no territory matches that code, and the remembered code is removed

### Requirement: Projects without territory list stores directly
For a project whose territory mode is "none", Step 1 SHALL hide the territory field and the remember option, and list the project's stores across all customers straight away.

#### Scenario: No-territory project opens
- **WHEN** Step 1 opens for project 580 (Gaylea)
- **THEN** no territory field is shown and the store cards are listed

### Requirement: Store list filtering in full mode
In store list mode "full", Step 1 SHALL filter the listed stores in the browser as the user types in the store search field, matching the text anywhere in the customer name, store name or store number, without regard to case.
Step 1 SHALL offer a customer filter listing the customers present in the current store list, with "All customers" as the default.
Both filters SHALL apply together.

#### Scenario: Search by store name
- **WHEN** the user types "swan" in the store search field
- **THEN** only stores whose customer name, store name or number contains "swan" are shown

#### Scenario: Customer filter
- **WHEN** the user picks "Tesco" in the customer filter
- **THEN** only Tesco stores are shown, and the search text still applies

#### Scenario: Nothing matches
- **WHEN** the filters leave no stores
- **THEN** the store area says no stores match and suggests clearing the search

### Requirement: Store search in search mode
In store list mode "search", Step 1 SHALL NOT load the full store list.
It SHALL ask the backend for matching stores once the search text reaches the minimum search length, after the user pauses typing for 300 ms.
The backend SHALL match the text anywhere in the customer name, store name or store number, without regard to case, within the current territory when there is one, and return at most 50 stores.
When more stores match than are returned, Step 1 SHALL say so and ask for a more specific search.
The customer filter SHALL list all customers of the project (or of the territory), and SHALL be sent with the search.

#### Scenario: Search text too short
- **WHEN** the user has typed 2 characters in a search-mode project
- **THEN** no backend search is made and the store area asks for at least 3 characters

#### Scenario: Search returns stores
- **WHEN** the user types "leeds" and pauses
- **THEN** the stores matching "leeds" are listed

#### Scenario: Too many matches
- **WHEN** a search matches more than 50 stores
- **THEN** 50 stores are listed with a note asking for a more specific search

#### Scenario: Superseded search
- **WHEN** the user types more characters while an earlier search is still running
- **THEN** only the results of the latest search text are shown

### Requirement: Choosing a store
Selecting a store card SHALL mark it as selected, show its customer, name and number in the summary bar, and enable "Continue".
Only one store SHALL be selected at a time.
Changing the territory code SHALL clear the selected store.
The store cards SHALL be operable with a keyboard and announce their selected state.

#### Scenario: Select a store
- **WHEN** the user selects the "Swansea City" card
- **THEN** that card shows as selected, the summary bar names "Sainsbury's - Swansea City" and store number 3289, and "Continue" is enabled

#### Scenario: Territory changes after selection
- **WHEN** a store is selected and the user enters a different territory code
- **THEN** no store is selected and "Continue" is disabled

#### Scenario: Selected store filtered out
- **WHEN** a store is selected and the search text no longer matches it
- **THEN** the store stays selected in the summary bar and "Continue" stays enabled

### Requirement: Backend validates Step 1 inputs
The backend SHALL accept a territory code only if it is one of the project's territory codes, and a customer ID only if it is one of the project's customers.
The backend SHALL reject a search text shorter than the minimum search length or longer than 100 characters.
A rejected value SHALL produce a validation error that names the parameter, and SHALL NOT reach a database query.

#### Scenario: Territory code not in project
- **WHEN** a store request carries a territory code the project does not have
- **THEN** the backend responds with a validation error for the territory parameter

#### Scenario: Injection attempt
- **WHEN** a store request carries the territory code `X' OR '1'='1`
- **THEN** the backend responds with a validation error and runs no store query

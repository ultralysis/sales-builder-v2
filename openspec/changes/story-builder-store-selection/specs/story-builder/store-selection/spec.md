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

### Requirement: Store cards show the customer logo
Each store card SHALL show its customer's logo image from the shared customer logo folder (`/assets/img/apk-group-logo/`), named by the customer's GID, as legacy Sales Builder does.
The backend SHALL look for the file the way the portal looks for a company logo: `<gid>.png`, then `<gid>.jpg`, then `<gid>.jpeg`, and SHALL send the logo's path only when a file exists, with a version taken from the file's change time so a replaced logo is not served stale from the browser cache.
When the customer has no logo file, or the image fails to load, the card SHALL show the customer name badge in the customer's colour instead.
The logo image SHALL be decorative, since the card already names the customer in text.

#### Scenario: Customer with a logo
- **WHEN** a store's customer has GID 5 and `/assets/img/apk-group-logo/5.png` exists
- **THEN** its card shows that image in place of the name badge

#### Scenario: Customer without a logo
- **WHEN** no `png`, `jpg` or `jpeg` file exists for the store's customer GID
- **THEN** its card shows the customer name badge in the customer's colour

#### Scenario: Logo fails to load
- **WHEN** the logo image cannot be loaded in the browser
- **THEN** the card shows the customer name badge instead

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
Step 1 SHALL offer a "Remember this territory" option (noting it is only saved in this browser), off by default, and the territory field SHALL always start empty.
While the option is on, the last matched territory code SHALL be stored in the browser for that project only.
When a code is stored for the project, Step 1 SHALL show it under the field as a "Recent on this tablet: <code>" chip, with the option shown on; choosing the chip SHALL put the code in the field and list its stores.
Turning the option off SHALL remove the stored code for that project and its chip.
The stored code SHALL never leave the browser.

#### Scenario: First visit
- **WHEN** Step 1 opens for a project with no remembered code
- **THEN** the territory field is empty, no recent chip is shown, and the option is off

#### Scenario: Code not remembered by default
- **WHEN** the user enters a matching territory code without turning the option on, then opens Step 1 again later for the same project
- **THEN** the territory field is empty and no recent chip is shown

#### Scenario: Code remembered
- **WHEN** the user turns the option on and enters a matching territory code, then opens Step 1 again later for the same project
- **THEN** the territory field is empty, the option is on, and the chip "Recent on this tablet" shows that code

#### Scenario: Using the recent code
- **WHEN** the user chooses the recent chip
- **THEN** the code is in the territory field and its stores are listed

#### Scenario: Different project
- **WHEN** a code is remembered for project A and the user opens Step 1 for project B
- **THEN** no recent chip from project A is shown for project B

#### Scenario: Option turned off
- **WHEN** the user turns the option off
- **THEN** the stored code for the project is removed and its chip disappears

#### Scenario: Remembered code no longer valid
- **WHEN** the remembered code is not among the project's territory codes any more
- **THEN** no chip is shown and the remembered code is removed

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

### Requirement: Long store lists are shown in pages of 5 rows
Step 1 SHALL show the store cards in pages of 5 grid rows, counted in the number of cards per row at the current width (20 cards at 4 per row, 10 at 2 per row).
When the stores do not fit on one page, Step 1 SHALL show a pager under the grid with "Previous", the page numbers and "Next", mark the current page, and disable "Previous" on the first page and "Next" on the last.
With more than 7 pages, the pager SHALL show the first page, the last page and the pages next to the current one, with a gap mark in between.
Step 1 SHALL say which stores are shown, for example "Showing 21-40 of 120 stores", and announce it when the page changes.
Changing the page SHALL bring the top of the store grid into view.
The list SHALL go back to its first page when the territory, the search text or the customer filter changes.
When the cards per row change, the page SHALL be the one holding the first store shown before.
When Step 1 opens with a store selected, it SHALL show the page holding that store.

#### Scenario: More than 5 rows of stores
- **WHEN** the territory has 120 stores and the grid shows 4 cards per row
- **THEN** stores 1 to 20 are shown, with "Showing 1-20 of 120 stores", pages 1 to 6 with page 1 current, and "Previous" disabled

#### Scenario: Next page
- **WHEN** the user presses "Next"
- **THEN** stores 21 to 40 are shown, the count says "Showing 21-40 of 120 stores", and page 2 is current

#### Scenario: Choosing a page number
- **WHEN** the territory has 110 stores and the user presses page 6
- **THEN** stores 101 to 110 are shown and "Next" is disabled

#### Scenario: Stores fit on one page
- **WHEN** the stores fit in 5 rows
- **THEN** no pager is shown

#### Scenario: Many pages
- **WHEN** there are 10 pages and page 5 is current
- **THEN** the pager shows pages 1, 4, 5, 6 and 10, with a gap mark between 1 and 4 and between 6 and 10

#### Scenario: Narrow screen
- **WHEN** the grid shows 2 cards per row
- **THEN** each page holds 10 store cards

#### Scenario: Filters change
- **WHEN** the user is on a later page and changes the search text, the customer filter or the territory
- **THEN** the list shows the first page of the new result

#### Scenario: Returning with a store on a later page
- **WHEN** the user comes back to Step 1 with a store selected that is on page 3
- **THEN** page 3 is shown with that store card selected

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

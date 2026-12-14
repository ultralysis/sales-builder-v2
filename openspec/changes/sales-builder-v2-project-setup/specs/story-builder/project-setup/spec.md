## Purpose

Defines what makes a project a Sales Builder v2 project, where the v2 app is built and served, how a v2 project opens from the portal, and how the first v2 project is created from an existing legacy project.

## ADDED Requirements

### Requirement: A v2 project is a Sales Builder project with a v2 master URL
A project SHALL count as a Sales Builder v2 project when its master project has project type 12 ("Sales Builder") and its master project URL starts with `sales-builder-v2/`.
Every tool that treats v2 projects differently from legacy Sales Builder projects SHALL use this rule and no other marker.
Legacy Sales Builder projects SHALL keep their current master projects, URLs and behavior.

#### Scenario: Project on the v2 master project
- **WHEN** a project's master project has type 12 and URL `sales-builder-v2/project`
- **THEN** the project counts as a v2 project

#### Scenario: Legacy project
- **WHEN** a project's master project has type 12 and URL `sales-builder/projectv5`
- **THEN** the project counts as a legacy Sales Builder project and nothing about it changes

### Requirement: The app is served from one fixed folder
A production build of the app SHALL write its complete output, the sign-in entry page included, to the folder `sales-builder-v2/project/` of the web root.
The build output SHALL NOT be committed to the repository.
A watch build SHALL rebuild into the same folder on every source change, so the locally served app always matches the source.

#### Scenario: Production build
- **WHEN** a developer runs the production build
- **THEN** `sales-builder-v2/project/` contains the entry page, its assets and the sign-in check, and the master project URL `sales-builder-v2/project` serves the app

#### Scenario: Watch build
- **WHEN** a developer runs the watch build and changes a source file
- **THEN** the folder is rebuilt and reloading the browser shows the change

### Requirement: A v2 project opens from the portal
Choosing a v2 project in the portal SHALL open the v2 app for that project, signed in, through the same sign-in hop as every other project.
The v2 app SHALL load that project's configuration and show Step 1 for it.

#### Scenario: Open from the portal
- **WHEN** a signed-in user with access to a v2 project chooses it in the portal's report list
- **THEN** the browser opens `sales-builder-v2/project/` with that project's `projectID` and Step 1 shows the project name and its stores or territory field

#### Scenario: Project uses the latest-version link format
- **WHEN** a v2 project has "load latest" switched on, so the portal puts the identifier after `#` instead of in the query string
- **THEN** the app shows its "link is incomplete" message and makes no backend request

### Requirement: Settings saved on the v2 page apply the next time the app is opened
When a project's settings are saved on the Sales Builder V2 Settings page, the next opening of the v2 app for that project SHALL use the saved settings, without a manual cache flush.

#### Scenario: Territory switched off
- **WHEN** an administrator switches territory off for a v2 project on the Sales Builder V2 Settings page and a user then opens the project from the portal
- **THEN** Step 1 shows the store list without a territory field

### Requirement: The first v2 project is created from project 1431
A reviewed SQL file SHALL create the first v2 project locally: one master project of type 12 with URL `sales-builder-v2/project`, and one project named "Ferrero Sales Builder V2" on it.
The file SHALL copy every project setting of project 1431 ("Ferrero Sales Builder V5") to the new project, and add the data source settings the generic settings class needs, with the values project 1431's hard-coded class uses.
The file SHALL give access only to the users it names, and SHALL leave project 1431 and every other project unchanged.
Running the file again SHALL change nothing.

#### Scenario: First run
- **WHEN** the user runs the SQL file on a database without the v2 project
- **THEN** the master project, the project, the named users' access and the copied and added settings exist, and project 1431's rows are unchanged

#### Scenario: Second run
- **WHEN** the user runs the SQL file again
- **THEN** no row is added, changed or removed

#### Scenario: Access
- **WHEN** a user not named in the file signs in to the portal
- **THEN** the v2 project is not in that user's report list

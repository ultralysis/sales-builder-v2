## Purpose

Defines how a user opens Sales Builder v2 for a project, how the 3-step progress is shown, and how the app behaves while loading and when the project or session is unavailable.

## ADDED Requirements

### Requirement: The app opens for one project from the URL
The app SHALL read the project identifier from the `projectID` query parameter of the URL, in the same encrypted form the legacy Sales Builder links use.
The app SHALL send that identifier unchanged with every backend request.
The app SHALL load the project configuration before showing Step 1.

#### Scenario: Valid project link
- **WHEN** a user opens the app with a valid `projectID` and an active session
- **THEN** the app shows a loading state, then Step 1 for that project with the project name in the top bar

#### Scenario: Missing project identifier
- **WHEN** a user opens the app without a `projectID` query parameter
- **THEN** the app shows a message that the link is incomplete and asks the user to open Sales Builder from their portal, and makes no backend request

#### Scenario: Project not found
- **WHEN** the backend answers "project not found" for the configuration request
- **THEN** the app shows a message that the project is unavailable, with no step content

### Requirement: Expired or missing session is reported
When the backend rejects a request because the user is not signed in, the app SHALL stop the current step and show a message asking the user to sign in again from their portal.
The app SHALL NOT retry the rejected request automatically.

#### Scenario: Session expired on load
- **WHEN** the configuration request is rejected as unauthenticated
- **THEN** the app shows the sign-in message and no step content

#### Scenario: Session expired during Step 1
- **WHEN** a store list request is rejected as unauthenticated
- **THEN** the app replaces Step 1 with the sign-in message

#### Scenario: Sign-in page instead of data
- **WHEN** a request is answered with a whole HTML page, such as the portal's sign-in page reached through a proxy
- **THEN** the request is treated as unauthenticated and the app shows the sign-in message

### Requirement: Backend failures are recoverable
When a backend request fails for a reason other than authentication or an unknown project, the app SHALL show an error message in the affected area with a "Try again" action that repeats the request.

#### Scenario: Store list fails
- **WHEN** the store list request fails with a server error
- **THEN** the store area shows an error with "Try again", and the territory field stays usable

#### Scenario: Server answers with plain text
- **WHEN** the configuration request is answered with plain text that is not JSON or an HTML page, such as comphp's "Class not found"
- **THEN** the app shows the "could not load this project" message with "Try again", and not the sign-in message

#### Scenario: Retry succeeds
- **WHEN** the user presses "Try again" and the repeated request succeeds
- **THEN** the store list appears and the error is gone

### Requirement: Three-step progress is always visible
The top bar SHALL show the three steps "Choose store", "Find uplift" and "Build story", with the current step marked as current for assistive technology.
A step SHALL be reachable from the progress bar only when every earlier step is complete.

#### Scenario: Starting state
- **WHEN** Step 1 is shown and no store is chosen
- **THEN** "Choose store" is marked current and "Find uplift" and "Build story" cannot be activated

#### Scenario: After choosing a store
- **WHEN** a store is chosen and the user continues
- **THEN** "Find uplift" is marked current and "Choose store" can be activated to return to Step 1

### Requirement: The top bar names the app and offers Start again
The top bar SHALL show the Ultralysis logo, the title "Build your store story" with the project name underneath, the three-step progress, and a "Start again" button, as in the prototype.
"Start again" SHALL forget the chosen store, the Step 2 choices and the Step 3 story for this visit, keep any territory code remembered on the tablet, and return to Step 1.

#### Scenario: Start again from Step 3
- **WHEN** the user is on Step 3 and chooses "Start again"
- **THEN** Step 1 is shown with no store chosen, and "Find uplift" and "Build story" cannot be activated

### Requirement: The page uses the width of wide screens
The page content SHALL be 1460 px wide at most on ordinary screens, and on wider windows, including a zoomed-out browser, SHALL grow to 92% of the window, up to 2400 px.
Step 1 SHALL fit as many store cards per row as the width allows, each at least 280 px wide.
Step 3 SHALL give the extra width to the slide, keeping the editor at most 560 px wide.
The Step 2 chart SHALL use the extra width for drawing room, with its text at most 1.1 times its designed size.

#### Scenario: Zoomed out on a large screen
- **WHEN** the window is 2560 px wide in CSS pixels
- **THEN** the content is about 2355 px wide and Step 1 shows 7 store cards per row

#### Scenario: Tablet
- **WHEN** the window is 1024 px wide
- **THEN** Step 1 shows 3 store cards per row, as before

### Requirement: The shell meets accessibility minimums
The app shell and every step SHALL pass automated axe checks and meet WCAG 2.2 AA, including visible focus, colour contrast, and keyboard operation of every control.
When the step changes, focus SHALL move to the new step's main heading.

#### Scenario: Step change moves focus
- **WHEN** the user continues from Step 1 to Step 2
- **THEN** keyboard focus is on the Step 2 heading

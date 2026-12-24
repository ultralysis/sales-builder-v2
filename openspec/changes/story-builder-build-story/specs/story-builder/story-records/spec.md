## Purpose

Describes how each finished success story and its optional feedback are kept, so a later report can show what field users shared, while photos and slide images stay on the tablet.

## ADDED Requirements

### Requirement: A downloaded story is saved
When the user downloads a story as PNG or PowerPoint, the app SHALL save it with: the project, the signed-in user, the customer and store, the activity week (year, week, end date), the metric, the chart level and items, the chart window, the first and last week-ending date the slide's chart shows, the first and last week-ending date the averages cover, the before and after averages, the uplift percentage and added value, the preset, the layout, the slide title, the action text, the headline, the extra answer, the caption, the number of stickers, which downloads were made, the private answers, and the three ratings.
The backend SHALL take the project and user from the session, never from the request body.

#### Scenario: First download
- **WHEN** the user downloads the PNG of a story
- **THEN** one story record exists with its details, its feedback, and "png" as the download made

#### Scenario: Zoomed chart
- **WHEN** the user drags the chart to weeks 20 to 34, uses week 30 without a chart window, and downloads the story
- **THEN** the record holds the dates of weeks 20 and 34 for the chart, and the dates of the first and last of the 52 weeks for the averages

#### Scenario: Save from a page opened before the dates existed
- **WHEN** a save arrives without the chart and averages dates
- **THEN** the story is stored with those dates empty

### Requirement: Saving the same story again updates it
Each story SHALL have an ID made on the tablet when Step 3 opens for an activity week, and a revision that increases with every save.
A save of a revision SHALL replace the stored details when it is newer than the stored revision, and SHALL change nothing when it is not newer.
Repeating the same save SHALL answer the same result.

#### Scenario: PNG then PowerPoint
- **WHEN** the user downloads the PNG, edits the headline, then downloads the PowerPoint
- **THEN** one record exists, with the edited headline and both downloads listed

#### Scenario: Older revision
- **WHEN** a save of revision 2 arrives after revision 3 was stored
- **THEN** the stored record still holds revision 3

### Requirement: Images are never saved
The save request SHALL NOT contain the photo, the after photo, or the slide image, and the backend SHALL refuse a body larger than 64 KB.

#### Scenario: Body too large
- **WHEN** a save body of more than 64 KB arrives
- **THEN** the backend refuses it as a validation error and stores nothing

### Requirement: Saved values are checked
The backend SHALL refuse a save, as a validation error naming the field and storing nothing, when the story ID is not a UUID, the revision is not a positive whole number, the customer or store is not the project's, a rating is not 0 to 5, a text is longer than its limit, a date range is not two valid dates in order, or the preset, layout or metric is not one of the offered values.
Texts SHALL be stored as typed, trimmed, and SHALL never be placed in SQL unescaped.

#### Scenario: Rating out of range
- **WHEN** a save has the ease rating 7
- **THEN** the response is a validation error naming that rating, and nothing is stored

### Requirement: A failed save never blocks the download
The download SHALL happen whether or not the save succeeds.
When the save fails, Step 3 SHALL say that the story was downloaded but not saved, and SHALL offer "Try again", which repeats the same revision.

#### Scenario: Backend unavailable
- **WHEN** the user downloads the PNG while the save request fails
- **THEN** the PNG is downloaded, the page says the story was not saved, and "Try again" saves it once the backend answers

### Requirement: Stories are stored per project for a later report
Stories SHALL be stored in one table in the project-manager database, keyed by story ID, with the project, account and user, and the times of the first and the latest save.

#### Scenario: Two users, one project
- **WHEN** two users of project 2132 each download a story
- **THEN** two records exist for project 2132, each with its own user

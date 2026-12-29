## Purpose

Describes which stickers Step 3 of the Store Story Builder offers for a project, and the backend resource that delivers them.

## ADDED Requirements

### Requirement: The backend returns a project's stickers
The backend SHALL return, for a project, whether the built-in stickers are offered, and the project's uploaded stickers ordered by name, each with its ID, name, width, height and PNG image.
The built-in stickers SHALL be offered unless the project setting `salesbuilder_builtin_stickers` is `0`.
Only the stickers of the requested project and the signed-in user's company SHALL be returned.

#### Scenario: Project with uploads
- **WHEN** the stickers are requested for a project with "Summer sale" and "Easter egg" uploaded and no built-in setting
- **THEN** the response says the built-in stickers are offered, and lists "Easter egg" then "Summer sale" with their images

#### Scenario: Built-in stickers switched off
- **WHEN** the project setting `salesbuilder_builtin_stickers` is `0`
- **THEN** the response says the built-in stickers are not offered

### Requirement: Step 3 offers the project's stickers
Step 3 SHALL offer the built-in stickers, when the project offers them, followed by the project's uploaded stickers in name order, each as a picture button with its name.
An uploaded sticker SHALL be added, moved, resized, listed and removed as the built-in ones are, and SHALL count towards the limit of 6 stickers on a slide.
When a project offers no sticker at all, Step 3 SHALL leave the sticker controls out.

#### Scenario: Adding an uploaded sticker
- **WHEN** the user adds the project's "Summer sale" sticker
- **THEN** it appears on the slide and is listed as "Summer sale 1", with its own move, size and remove controls

#### Scenario: No stickers for the project
- **WHEN** the built-in stickers are switched off and nothing is uploaded
- **THEN** Step 3 shows no sticker controls

### Requirement: Uploaded stickers keep their shape and sharpness
An uploaded sticker SHALL be drawn whole and unstretched inside a square of the chosen size, with its transparency kept, in the preview, the PNG and the PowerPoint.

#### Scenario: Wide sticker
- **WHEN** a sticker image of 500 x 250 px is on the slide at size 200
- **THEN** it is drawn 200 wide and 100 high, centred on its position

### Requirement: Stickers never block the story
While the stickers load, Step 3 SHALL say so in the sticker controls and keep everything else usable.
When they cannot be loaded, Step 3 SHALL offer the built-in stickers, say that the project's stickers could not be loaded, and offer "Try again".

#### Scenario: Stickers request fails
- **WHEN** the stickers request fails and the user chooses "Try again", which succeeds
- **THEN** the built-in stickers were usable meanwhile, and the project's stickers appear

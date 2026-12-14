## Purpose

Defines Step 3 of the Store Story Builder, where a field user turns the activity week found in Step 2 into a one-page success-story slide, adds the human detail, and downloads it to share.

## ADDED Requirements

### Requirement: Step 3 builds a slide from the activity week
Step 3 SHALL open only after an activity week was chosen in Step 2, and SHALL otherwise return to the furthest reachable step.
It SHALL show a live 16:9 slide preview containing the customer, store and scope, the activity period, the sales change and added value from the Step 2 figures, and, in the Photo and Sales layouts, the weekly sales chart with the activity week marked (the Simple layout has no chart, as in the prototype).
The sales change and added value SHALL be the same numbers Step 2 showed for that week.
"Change week" SHALL return to Step 2 with its choices kept, and "Change store" SHALL return to Step 1.

#### Scenario: Opening Step 3
- **WHEN** the user chooses "Use this week" on week ending 3 Jul 2026 with a 4-week window
- **THEN** Step 3 shows the slide with the period of the 4 weeks each side, the sales change and added value Step 2 showed, and the chart with that week marked

#### Scenario: No activity week
- **WHEN** the user opens Step 3 directly without an activity week
- **THEN** the furthest reachable step is shown instead

### Requirement: The user chooses a layout and a preset
Step 3 SHALL offer the layouts Photo, Sales and Simple, with Photo chosen first, and SHALL redraw the preview when the layout changes.
Step 3 SHALL offer the presets No preset, Display Unit, Shelf Tidy, Golden Bay and Shelf Reset, with No preset chosen first.
Each preset SHALL set the photo label and help, the "what did you do" question and its example, the caption example, and an extra question, as in the prototype; No preset SHALL have no extra question.
Shelf Reset SHALL require the before photo before downloading, and SHALL offer an optional "after" photo that is not on the slide but becomes a second "After shelf reset" slide in the PowerPoint.

#### Scenario: Display Unit preset
- **WHEN** the user chooses the Display Unit preset
- **THEN** the photo is labelled "Display unit photo", the action question is "How did you set up the display unit?", and the extra question is "Which products did the display feature?"

#### Scenario: Shelf Reset without a photo
- **WHEN** the Shelf Reset preset is chosen without a before photo and the user downloads
- **THEN** nothing is downloaded, the page says the before photo is required, and focus moves to the photo field

### Requirement: The user adds and adjusts a photo
Step 3 SHALL accept one store photo chosen from the tablet, shown on the slide in the layout's photo frame, cropped to fill it.
The user SHALL be able to zoom from 1x to 3x, pan the photo within the frame by dragging or with the arrow keys, and reset the framing.
The user SHALL be able to adjust brightness, contrast and colour, use "Auto improve", and reset the adjustments.
"Done with photo" SHALL lock the framing until the user edits it again.
A file that is not an image, or larger than 15 MB, SHALL be refused with a message, and the slide SHALL keep its previous photo.
The photo SHALL stay on the tablet and SHALL NOT be sent to the server.

#### Scenario: Zoom and pan
- **WHEN** the user zooms to 2x and pans right
- **THEN** the slide shows the zoomed photo moved accordingly, still filling the frame

#### Scenario: Not an image
- **WHEN** the user chooses a PDF as the photo
- **THEN** the page says to choose an image, and the slide is unchanged

### Requirement: The user writes the story
Step 3 SHALL offer the slide title (default "WHAT HAPPENED IN STORE", editable and resettable to the preset's default), what the user did, a headline, the preset's extra answer, and a photo caption.
The caption SHALL be placeable at the top or bottom on the photo, or above or below it, with a background colour and transparency.
Each text except the extra answer SHALL appear on the slide as the user types; the extra answer is saved with the story but not shown on the slide, as in the prototype. Long text SHALL wrap within its box and be cut with an ellipsis rather than overflow the slide.
Each text SHALL be limited in length (title 60, headline 90, action 280, extra answer 280, caption 120 characters), with the remaining characters shown.

#### Scenario: Caption above the photo
- **WHEN** the user types a caption and places it above the photo
- **THEN** the slide shows the caption above the photo frame on the chosen background

### Requirement: The user places stickers
Step 3 SHALL offer a smiley and a Christmas tree sticker; adding one SHALL place it on the slide, where it can be moved by dragging or with the arrow keys and resized, and SHALL list it with a "Remove" action.
At most 6 stickers SHALL be on a slide.

#### Scenario: Adding and removing a sticker
- **WHEN** the user adds a smiley and then removes it from the list
- **THEN** the smiley appears on the slide, and then no sticker is on the slide

### Requirement: Optional feedback stays private
An "Optional feedback" tab SHALL ask "Tell us more about how you landed this activation", "What were your main challenges?", and three 1-to-5 star ratings: "Would you recommend this type of unit?", "How easy was it to set up?", and "How confident are you that the activity helped drive the uplift?".
Feedback SHALL never appear on the slide or in the downloads, and SHALL be optional.

#### Scenario: Rating
- **WHEN** the user gives 4 stars to "How easy was it to set up?"
- **THEN** four stars show as chosen, and the slide does not change

### Requirement: The user downloads the slide as PNG and PowerPoint
"Download slide PNG" SHALL download a 1600 x 900 image of the slide exactly as previewed.
"Download PowerPoint" SHALL download a 16:9 .pptx whose first slide has the same content, the texts as editable text boxes, the photo as an image, and the weekly sales as a native line chart; with Shelf Reset and an after photo, a second slide "After shelf reset" SHALL show that photo.
File names SHALL be built from the customer, store and week ending, using only letters, digits and hyphens.
Both downloads SHALL work on tablet browsers, starting from the user's tap.

#### Scenario: PNG download
- **WHEN** the user taps "Download slide PNG"
- **THEN** a 1600 x 900 PNG named like "asda-wolverhampton-asda-2026-07-03.png" is downloaded

#### Scenario: PowerPoint download
- **WHEN** the user taps "Download PowerPoint"
- **THEN** a .pptx with one 16:9 slide is downloaded, whose title text can be edited in PowerPoint and whose chart is a line chart of the 52 weeks

### Requirement: Step 3 is usable without a pointer
Every Step 3 action SHALL be possible with the keyboard, including photo pan, sticker moves and star ratings.
The slide preview SHALL have a text description, and the form SHALL label every field.
Step 3 SHALL pass the automated accessibility checks.

#### Scenario: Keyboard rating
- **WHEN** the user focuses the stars of a rating and presses the Right arrow key twice
- **THEN** the rating is 2 stars, and it is announced

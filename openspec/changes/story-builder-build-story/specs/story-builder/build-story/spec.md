## Purpose

Defines Step 3 of the Store Story Builder, where a field user turns the activity week found in Step 2 into a one-page success-story slide, adds the human detail, and downloads it to share.

## ADDED Requirements

### Requirement: Step 3 builds a slide from the activity week
Step 3 SHALL open only after an activity week was chosen in Step 2, and SHALL otherwise return to the furthest reachable step.
It SHALL show a live 16:9 slide preview containing the customer, store and scope, the activity period, the sales uplift and incremental value from the Step 2 figures, and, in the Photo and Sales layouts, the weekly sales chart with the activity week marked (the Simple layout has no chart, as in the prototype).
The sales uplift and incremental value SHALL be the same numbers Step 2 showed for that week.
"Back to chart" SHALL return to Step 2 with its choices kept; Step 1 stays reachable from the progress bar and "Start again".
The slide SHALL have an off-white page, the store title in navy, and a photo frame that shows "STORE PHOTO" and "Choose a photo from your tablet" until a photo is chosen.

#### Scenario: Opening Step 3
- **WHEN** the user chooses "Use this week" on week ending 3 Jul 2026 with a 4-week window
- **THEN** Step 3 shows the slide with the period of the 4 weeks each side, the sales uplift and incremental value Step 2 showed, and the chart of those 8 weeks with that week marked

#### Scenario: No activity week
- **WHEN** the user opens Step 3 directly without an activity week
- **THEN** the furthest reachable step is shown instead

### Requirement: The slide chart shows the weeks Step 2 showed
The slide chart SHALL show the same weeks as the Step 2 chart when "Use this week" was chosen: the 3, 4 or 5 weeks each side, the weeks zoomed in to by dragging, or all 52 weeks.
It SHALL have a value axis from zero in round steps, without a currency sign, and the week endings below it, and a point on every week.
It SHALL draw the line up to the last week before the activity in blue, and from there on in green.
The PNG and the PowerPoint SHALL show the same weeks.

#### Scenario: Three weeks each side
- **WHEN** the user chooses 3 weeks for week ending 25 Sept 2026 and then "Use this week"
- **THEN** the slide chart shows the 6 weeks ending 4 Sept to 9 Oct 2026

#### Scenario: Zoomed by dragging
- **WHEN** the user drags across 10 weeks on the Step 2 chart, inspects one of them and chooses "Use this week"
- **THEN** the slide chart shows those 10 weeks

### Requirement: The Photo-led slide follows the client's original slide
The Photo-led layout SHALL place the photo on the left side, directly on the page, and beside it what was done, the "SALES UPLIFT" and "INCREMENTAL VALUE" cards ("INCREMENTAL UNITS" for units), the chart under "SALES MOVEMENT" with "Before Activity" and "During Activity" below it, and a bar with the average weekly sales before and after.
Its positions, sizes, colours and wording SHALL match the client's original slide, including the page number and the customer logo at the bottom left without its empty margins.
The activity week SHALL be marked on the Photo-led chart by the change of colour and the two labels, without a dashed line.
Store and item names written fully in capitals SHALL appear with initial capitals, and the uplift SHALL appear without a plus sign.
The averages SHALL be the ones Step 2 showed.
The headline SHALL appear on the Photo-led layout only when the user wrote one.

#### Scenario: Average weekly sales
- **WHEN** Step 2 showed an average of £56 before and £422 after
- **THEN** the Photo-led slide shows "Average weekly sales", "£56 pre" and "£422 post"

### Requirement: The user chooses a layout and a preset
Step 3 SHALL offer the layouts "Photo-led", "Sales-led" and "Simple win" as small pictures of each layout, with Photo-led chosen first, and SHALL redraw the preview when the layout changes.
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
Step 3 SHALL accept one store photo chosen from the tablet, shown on the slide in the layout's photo frame.
Step 3 SHALL offer the photo shapes Portrait (3:4), Square (1:1) and Landscape (4:3), which set the shape of the photo frame on every layout, as large as the layout's photo area allows.
Choosing a photo SHALL select the shape nearest to the photo's own, and the user SHALL be able to change it.
At 1x the whole photo SHALL show, centred in the frame with nothing but the page around it; zooming in SHALL enlarge it until it fills the frame and then crop its edges.
A caption SHALL be placed against the edges of the photo as shown, also where the photo is smaller than its frame.
Once a photo is chosen, Step 3 SHALL show an "Adjust your photo" panel, as in the prototype, holding the zoom with its value (for example "1×"), the framing preview, and the photo caption.
The user SHALL be able to zoom from 1x to 3x and pan the photo by dragging or with the arrow keys, along each side where it is larger than the frame; where it is smaller, it stays centred.
A button in the panel's header SHALL open an "Improve the photo" pop-up where the user adjusts brightness, contrast and colour and uses "Auto improve".
A "Reset photo" button in the header SHALL reset the framing and the adjustments together.
"Done with photo" SHALL lock the framing and the adjustments until the user chooses "Edit photo", and the panel SHALL then say "Photo ready ✓".
A file that is not an image, or larger than 15 MB, SHALL be refused with a message, and the slide SHALL keep its previous photo.
The photo SHALL stay on the tablet and SHALL NOT be sent to the server.

#### Scenario: A portrait photo
- **WHEN** the user chooses a portrait photo
- **THEN** the Portrait shape is selected, and the slide shows the whole photo in a tall frame

#### Scenario: Another shape
- **WHEN** the user then chooses Landscape
- **THEN** the frame becomes landscape, with the whole photo still showing, centred in it

#### Scenario: Zoom and pan
- **WHEN** the user zooms to 2x and pans right
- **THEN** the slide shows the zoomed photo moved accordingly, still filling the frame

#### Scenario: Reset photo
- **WHEN** the user has zoomed, panned and raised the brightness, and presses "Reset photo"
- **THEN** the photo is centred at 1x and every adjustment is back to 100%, with "Auto improve" off

#### Scenario: Not an image
- **WHEN** the user chooses a PDF as the photo
- **THEN** the page says to choose an image, and the slide is unchanged

### Requirement: The user can add a product photo
Step 3 SHALL offer an optional "Product photo", separate from the store photo, for a product picture or logo.
The product photo SHALL show at the bottom right of the slide on every layout, whole and unstretched, without its white or transparent margins, in the preview, the PNG and the PowerPoint.
Without one, that place on the slide SHALL stay empty.
The user SHALL be able to replace or remove it.
It SHALL follow the file rules of the store photo, and SHALL stay on the tablet.

#### Scenario: Adding a product photo
- **WHEN** the user chooses a product photo
- **THEN** it shows at the bottom right of the slide, and the store photo is unchanged

#### Scenario: Removing it
- **WHEN** the user presses "Remove product photo"
- **THEN** the slide shows no product photo, and focus moves to the product photo field

#### Scenario: Not an image
- **WHEN** the user chooses a PDF as the product photo
- **THEN** the page says to choose an image, and the slide keeps its previous product photo

### Requirement: The user writes the story
Step 3 SHALL offer the slide title (default "ACTION TAKEN", as on the client's original slide, editable and resettable to the preset's default), what the user did, a headline, the preset's extra answer, and a photo caption.
The photo caption SHALL be offered in the photo panel, once a photo is chosen, as in the prototype.
The caption SHALL be placeable at the bottom or top on the photo, or above or below it, with one placement button that moves through those four in turn and names the current placement, and with a background colour and transparency set in a pop-up opened from a colour swatch button.
The caption text SHALL be centred in its box.
A caption below the photo, the default, SHALL overlap the photo's lower edge by about a third of its height, as on the client's original slide, and one above SHALL overlap the upper edge in the same way.
It SHALL stay inside the layout's photo area, with the photo made smaller where needed.
Each text except the extra answer SHALL appear on the slide as the user types; the extra answer is saved with the story but not shown on the slide, as in the prototype. Long text SHALL wrap within its box and be cut with an ellipsis rather than overflow the slide.
Each text SHALL be limited in length (title 60, headline 90, action 280, extra answer 280, caption 120 characters), with the remaining characters shown.

#### Scenario: Caption above the photo
- **WHEN** the user types a caption and presses the placement button three times, from below photo through bottom and top on photo to above photo
- **THEN** the slide shows the caption over the photo's upper edge on the chosen background

### Requirement: The user places stickers
Step 3 SHALL offer the built-in smiley and Christmas tree stickers as picture buttons named "Smiley" and "Christmas tree", unless the project switched them off (see `story-builder/project-stickers`), with the help "Add one, then drag it anywhere on the slide."; adding one SHALL place it on the slide, where it can be moved by dragging or with the arrow keys and resized, and SHALL list it with a "Remove" action.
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

### Requirement: The user chooses slide options
Step 3 SHALL offer the prototype's slide options: "Show customer logo", on by default, which shows the customer's logo at the bottom left of the slide, and "Show stock", which is unavailable with a note that the project has no stock data.
The logo SHALL be the image Step 1 shows for the customer, and the customer's name in its colour when there is no image, in the preview, the PNG and the PowerPoint.
The footer SHALL name the store, its number and the scope the sales data is for.

#### Scenario: Customer with a logo image
- **WHEN** the store's customer has a logo image
- **THEN** the slide shows that image at the bottom left

#### Scenario: Customer logo off
- **WHEN** the user turns "Show customer logo" off
- **THEN** the slide shows no customer logo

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
- **THEN** a .pptx with one 16:9 slide is downloaded, whose title text can be edited in PowerPoint and whose chart is a line chart of the weeks the slide shows

### Requirement: Step 3 is usable without a pointer
Every Step 3 action SHALL be possible with the keyboard, including photo pan, sticker moves and star ratings.
The slide preview SHALL have a text description, and the form SHALL label every field.
Step 3 SHALL pass the automated accessibility checks.

#### Scenario: Keyboard rating
- **WHEN** the user focuses the stars of a rating and presses the Right arrow key twice
- **THEN** the rating is 2 stars, and it is announced

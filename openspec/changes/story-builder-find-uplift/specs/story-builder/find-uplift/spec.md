## Purpose

Defines Step 2 of the Store Story Builder, where a field user explores the chosen store's weekly sales, narrows them to the products of interest, and picks the activity week whose uplift the story will tell.

## ADDED Requirements

### Requirement: Step 2 shows the chosen store's latest 52 weeks
Step 2 SHALL show a line chart of the chosen store's sales over the latest 52 weeks, oldest on the left, with week-ending dates on the horizontal axis.
Step 2 SHALL show the chosen store's customer, name and number, and SHALL offer "Change store", which returns to Step 1 with the store still selected.
Opening Step 2 without a chosen store SHALL return to Step 1.

#### Scenario: Opening Step 2
- **WHEN** the user continues from Step 1 with a store chosen
- **THEN** Step 2 shows the store, and a chart of its sales value for the 52 weeks, for the whole store

#### Scenario: No store chosen
- **WHEN** the user opens Step 2 directly without choosing a store
- **THEN** Step 1 is shown

### Requirement: The user chooses value or units
Step 2 SHALL offer "Sales value" (with the project's currency sign) and "Units", with sales value chosen first.
Switching SHALL redraw the chart, the insight and the week detail in the chosen metric, order the items by it, and SHALL keep the zoom, the chart window and the inspected week.

#### Scenario: Switching to units
- **WHEN** the user chooses "Units"
- **THEN** the chart and figures show units for the same weeks, and the items are listed with the most units first

### Requirement: The user narrows the chart to items of a chart level
Step 2 SHALL offer the whole store and one choice per configured chart level, labelled with the level's label, as buttons in rows of three.
Choosing a level SHALL show that level's items sold by the store, with a search that matches any part of the item name without regard to case.
Every level except the last SHALL be a checklist that starts with "All <level>" ticked, showing all of the level's items combined; ticking items SHALL show only those items combined, and unticking the last one SHALL go back to "All <level>".
Each item SHALL show its sales in the chosen metric over the weeks the chart shows (all 52, the zoomed weeks or the chart window), and the list SHALL be ordered by those sales, highest first.
The last level (the most detailed, such as SKU) SHALL offer the prototype's "1 item" and "Multiple items" switch: "1 item" chooses exactly one item, starting with the level's first item; "Multiple items" combines the ticked items and keeps the last ticked item ticked.
The chart SHALL be titled "All <level> · combined", the item name, the names joined with " + " for up to three items, or "<N> items · combined" for more, and a summary under the list SHALL say what is shown.
Changing the scope, the mode or the chosen items SHALL keep the zoom, the chart window and the inspected week, so products can be compared over the same weeks; only choosing another store SHALL start again from all 52 weeks.

#### Scenario: Opening a checklist level
- **WHEN** the user chooses the brand level
- **THEN** "All brands" is ticked, and the chart shows all brands combined, titled "All brands · combined"

#### Scenario: Two brands combined
- **WHEN** the user ticks two brands
- **THEN** "All brands" is unticked and the chart shows one line of the two brands' combined sales, titled with both names joined by " + "

#### Scenario: Back to all
- **WHEN** the user unticks the only ticked brand
- **THEN** "All brands" is ticked again

#### Scenario: The last level
- **WHEN** the user chooses the last configured level
- **THEN** "1 item" is selected, its first item is chosen, and the chart shows that item

#### Scenario: Item sales follow the chart
- **WHEN** the user drags across weeks 10 to 20 at the brand level
- **THEN** each brand shows its sales of weeks 10 to 20 only, and "Reset to 52 weeks" shows the 52-week sales again

#### Scenario: Another item over the same weeks
- **WHEN** the user drags across weeks 10 to 20 and then ticks another brand
- **THEN** the chart still shows weeks 10 to 20, now for the ticked brand, until "Reset to 52 weeks"

#### Scenario: Searching items
- **WHEN** the user types "kind" in the item search at the brand level
- **THEN** only brands whose name contains "KIND" in any case are listed

### Requirement: The largest rise is pointed out
Step 2 SHALL name the "largest rise": the week, from the fourth week on, with the biggest increase over the average of the 3 weeks before it, with that increase in the chosen metric and as a percentage of that average.
Until the user inspects a week, the chart SHALL mark the largest-rise week.

#### Scenario: Insight for the current line
- **WHEN** the chart shows a line whose week 30 rose most over its previous 3-week average
- **THEN** the insight names the week ending of week 30, the increase, and the percentage

### Requirement: The user inspects a week and its before and after figures
Tapping or clicking the chart SHALL inspect the nearest week; the week SHALL be marked, and the line SHALL change colour from that week on.
The week detail SHALL show the week's ending date and sales, the average of the weeks before it, and the average of the inspected week and the weeks after it.
By default the before period SHALL be every week before the inspected week and the after period the inspected week and every week after it.
The user SHALL be able to choose a chart window of 3, 4 or 5 weeks each side; the before and after periods SHALL then be at most that many weeks each, and the chart SHALL show only those weeks; "Clear" SHALL return to the default periods and the full chart.
"Previous week" and "Next week" SHALL move the inspected week by one, within the 52 weeks.

#### Scenario: Inspecting with a 4-week window
- **WHEN** the user inspects week 30 and chooses a 4-week window
- **THEN** the before average is over weeks 26 to 29, the after average over weeks 30 to 33, and the chart shows weeks 26 to 33

#### Scenario: Window near the start
- **WHEN** the user inspects week 2 with a 5-week window
- **THEN** the before average is over weeks 0 and 1 only, and the detail says 2 weeks before

### Requirement: Uplift is computed from averages
For the inspected week, the uplift percentage SHALL be (after average - before average) / before average, and the added value SHALL be (after average - before average) x the number of after weeks.
When the before average is 0, or a period has no weeks, the uplift percentage SHALL be shown as not available instead of a number.

#### Scenario: Uneven periods
- **WHEN** the before period has 2 weeks averaging 100 and the after period 5 weeks averaging 130
- **THEN** the uplift is 30% and the added value is 150

### Requirement: The user zooms the chart
Dragging across the chart SHALL zoom it to the weeks dragged over, when they span at least 3 weeks; an inspected week outside them SHALL be cleared.
"Reset to 52 weeks" SHALL show all 52 weeks again.
The week-ending dates above the chart SHALL be those of the first and last shown week.
Zooming SHALL also be possible without dragging, through the chart window choices.

#### Scenario: Drag to zoom
- **WHEN** the user drags across weeks 10 to 20
- **THEN** the chart shows weeks 10 to 20 only, until "Reset to 52 weeks"

### Requirement: The user chooses the activity week
"Use this week" SHALL be available once a week is inspected, and SHALL keep the inspected week as the activity week together with the scope, ticked items, metric, chart window and the before and after figures, then move to Step 3.
Returning to Step 2 from Step 3 SHALL show the same scope, items, metric and inspected week.

#### Scenario: Using a week
- **WHEN** the user inspects week 30 and chooses "Use this week"
- **THEN** Step 3 opens, and returning to Step 2 shows week 30 inspected with the same scope and metric

### Requirement: Step 2 is usable without a pointer
Every Step 2 action SHALL be possible with the keyboard alone: the chart SHALL be focusable, the Left and Right arrow keys SHALL move the inspected week, and Home and End SHALL inspect the first and last shown week.
The inspected week, its figures and the insight SHALL be available as text, announced to screen readers when they change.
Step 2 SHALL pass the automated accessibility checks.

#### Scenario: Keyboard inspection
- **WHEN** the user focuses the chart and presses the Right arrow key three times
- **THEN** the fourth shown week is inspected, and its date and figures are announced

### Requirement: Loading and errors are shown in place
While the weeks or items load, Step 2 SHALL say so in place.
When a request fails, Step 2 SHALL show an error with "Try again" in the area that failed, and SHALL keep the rest of the step usable.
When the store has no sales in the 52 weeks, the chart area SHALL say so instead of drawing a flat line.

#### Scenario: Weeks request fails
- **WHEN** the weeks request fails and the user chooses "Try again", which succeeds
- **THEN** the chart appears

#### Scenario: Store without sales
- **WHEN** every week of the store's whole-store series is 0
- **THEN** the chart area says the store has no sales in the latest 52 weeks

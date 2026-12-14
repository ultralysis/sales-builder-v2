## Why

Steps 1 and 2 of Sales Builder v2 find the store and the activity week, but Step 3 "Build story" is still a placeholder, so a field user cannot yet turn an uplift into the one-page success story the product exists for.
The Store Story Builder prototype defines Step 3, and the user decided on 2026-12-14 how its open points work: PNG and PowerPoint output built on the tablet, the finished story's details and feedback saved to the database without images, all of the prototype in staged tasks, and a report of saved stories later.

## What Changes

- Replace the Step 3 placeholder with the prototype's "Make it a story worth sharing" screen (`docs/prototype/story-builder-prototype.html`, `renderStep3`):
  - a live 16:9 slide preview built from the Step 2 activity: store and scope line, activity period, "SALES CHANGE" and "ADDED VALUE" cards from the shared uplift maths, and the weekly sales chart;
  - three layouts (Photo, Sales, Simple) and five preset templates (No preset, Display Unit, Shelf Tidy, Golden Bay, Shelf Reset), each preset changing the photo label, help text, action question, an extra question and the caption example, and Shelf Reset requiring the before photo and offering an "after" photo, which becomes a second PowerPoint slide (decided on 2026-12-14);
  - a store photo from the tablet, with crop by zoom and pan, "Auto improve", brightness, contrast and colour, reset, and "Done with photo";
  - a photo caption with placement (top or bottom on the photo, above or below it), background colour and transparency;
  - an editable slide title ("WHAT HAPPENED IN STORE" by default), "What did you do?", a headline, and the preset's extra answer;
  - stickers (a smiley and a Christmas tree, drawn for this app) placed on the slide and removable;
  - an "Optional feedback" tab with two private questions and three 1-to-5 star ratings, never shown on the slide;
  - "Download slide PNG" and "Download PowerPoint", both built on the tablet from one slide model, the PowerPoint with editable text boxes, the photo and a native line chart;
  - "Change week" back to Step 2 and "Change store" back to Step 1.
- Finishing a download saves the story: project, user, store, activity week, scope, uplift figures, preset, layout, the slide texts, and the feedback; photos and the slide image stay on the tablet.
- New `tabappv2\SaveStory` resource (POST with a JSON body, the story ID and revision in the URL so comphp's URL-keyed response cache cannot replay one save for another) and a new `project_manager.sales_builder_v2_stories` table, created by a SQL file.
- A save that fails does not block the download; the user sees that the story was downloaded but not saved, with "Try again".

## Capabilities

### New Capabilities
- `story-builder/build-story`: Step 3 of the Store Story Builder: composing the success-story slide from the activity week, the photo, texts, presets, layouts and stickers, collecting optional private feedback, and downloading it as PNG and PowerPoint.
- `story-builder/story-records`: saving each finished story and its feedback, with what is kept, what is never kept, and how saving fails safely.

### Modified Capabilities
None in `openspec/specs/`: no change has been archived yet.
The Step 3 placeholder is specified in the unarchived change `story-builder-store-selection` (`app-shell`, "Steps not yet built show a placeholder"); this change replaces it, so no step remains a placeholder.

## Impact

- `sales-builder-v2`: new `features/build-story/` (page, slide model, canvas and PowerPoint renderers, photo editor, caption, stickers, presets, feedback), `TabappV2Client.saveStory`, the `#/story` route, and `StoryFlow` marking Step 3 complete once a story is downloaded.
- New dependency `pptxgenjs` (MIT, browser PowerPoint writer), loaded only when "Download PowerPoint" is used.
- `comphp/classes/tabappv2`: `SaveStory.php`, `domain/StoryRecord.php` (validation and the insert) and PHPUnit tests.
- Database: `setup/sales-builder-v2-stories.sql` creates `project_manager.sales_builder_v2_stories` (run locally and on each server before the release).
- Out of scope: a project-manager page to read saved stories (a later change), uploading photos or slide images, server-built PowerPoint, and stock figures on the slide (v2 has no stock data).
- Archive order: archive `story-builder-store-selection` and `story-builder-find-uplift` before this change.

## Context

Step 2 (`story-builder-find-uplift`) ends with "Use this week", which stores an `Activity` in `StoryFlow`: the week, the 52-week series for the chosen scope, the metric, level and items, the window, the chart title, and the `Figures` from `features/find-uplift/uplift.ts`.
`#/story` still loads `StepPlaceholder`, and `StoryFlow` never marks Step 3 complete.

The prototype's Step 3 (`renderStep3`, `renderSlideCanvas`, `applyPresetUI`, the photo and sticker helpers) draws a 1600 x 900 canvas in the browser: a header with customer, store and scope and the activity period, then per layout a photo frame, the action title and text, the headline, "SALES CHANGE" and "ADDED VALUE" cards, a small sales chart, stickers from a bitmap sprite, and a footer with the customer name.
It exports a PNG synchronously inside the tap, because tablet browsers drop downloads started after an asynchronous callback.
Its stock line uses demo data that v2 does not have.

Decisions taken with the user on 2026-12-14: PowerPoint built in the browser; stories saved with details and feedback but no images; a report page later; all of the prototype in staged tasks; the Shelf Reset after photo as a second PowerPoint slide.

comphp caches whole responses in Redis by `md5(REQUEST_URI)` for projects with `has_redis_caching = 1`, whatever the HTTP method, and runs `PreventInjection` over `$_REQUEST` values before any class.

## Goals / Non-Goals

**Goals:**
- The prototype's Step 3 on real Step 2 data, with one slide model feeding the preview, the PNG and the PowerPoint, so they never disagree.
- Downloads that work on tablets, and a save that never blocks them.
- A stored story per download that a later report can read, with feedback kept off the slide.

**Non-Goals:**
- Uploading photos or slide images, or a server-built PowerPoint.
- A page to read the saved stories (a later change).
- Stock figures (v2 has none).
- A product or brand logo at the bottom right, as on the client's original slide: v2 has no brand logo files.

## Decisions

### 1. One slide model, two renderers
`features/build-story/slide.ts` turns the activity and the story inputs into a `SlideSpec`: boxes in slide units (inches on a 13.333 x 7.5 slide) for every text, the photo frame and crop, the metric cards, the chart (series, split index, labels), the caption and the stickers, per layout.
Text fitting is decided in the model with an injected text measurer: each text box has a font size and a line limit, and text beyond it ends with an ellipsis, so the canvas and the PowerPoint show the same lines.
`slide-canvas.ts` draws a `SlideSpec` on a canvas at 120 px per inch (1600 x 900), for the live preview and the PNG.
`slide-pptx.ts` turns the same `SlideSpec` into pptxgenjs calls: text boxes, the cropped photo as an image, a native line chart with two series (before the activity week, and from it) for the colour split, cards as shapes with text, stickers as images.
Alternative: put the canvas PNG into the PowerPoint as one picture (rejected: nothing would be editable, which is the reason to want a .pptx).

### 2. Photo editing in canvas, kept on the tablet
`photo.ts` decodes the chosen file, downsizes it to at most 1600 px on its long side, and applies brightness, contrast and colour (saturation) per pixel, with "Auto improve" as the prototype's tone curve.
Framing is pure maths (`placeIn(frame, imageSize, zoom 1 to 3, pan -1 to 1)`) shared by both renderers: at 1x the whole photo fits, centred on the page colour, and zooming in fills and crops; the PowerPoint gets the framed, adjusted image as a data URL.
Files that are not images or exceed 15 MB are refused before decoding.
Object URLs are revoked when the photo is replaced or Step 3 is left for another activity.

### 3. Presets, stickers and texts as data
`presets.ts` holds the five presets' texts from the prototype (photo label and help, action question and example, extra question, caption example, title default, required before photo).
Stickers are two original SVG drawings (smiley, Christmas tree) made for the app, kept as data URLs, so canvas and PowerPoint draw the same picture; at most 6, each with position and size in slide units.
Text limits (title 60, headline 90, action 280, extra answer 280, caption 120 characters) and the 15 MB and 6-sticker limits are ours, as the prototype has none; the user confirmed them on 2026-12-14.

### 4. Downloads that tablets accept
PNG: the canvas is drawn and `toDataURL` is taken synchronously in the tap handler, then an anchor with `download` is clicked, as the prototype does.
PowerPoint: pptxgenjs is loaded with a dynamic `import()` when Step 3 opens (so it is ready by the tap), the file is written to a Blob in the tap, and downloaded through an anchor; if the browser blocks it, Step 3 shows a "Your PowerPoint is ready" link the user taps.
File names: `<customer>-<store>-<week end>` lower-cased, every run of other characters replaced by one hyphen.

### 5. Saving: `tabappv2\SaveStory`, POST with a JSON body
The app sends `POST index.php?destination=tabappv2\SaveStory&projectType=sales-builder&v=v4&projectID=...&storyId=<uuid>&revision=<n>` with a JSON body.
The story ID and revision in the URL make every save URL unique, so comphp's URL-keyed response cache can only replay a save for the same story and revision, which is the same result (idempotent).
The texts travel in the JSON body read from `php://input`, which `PreventInjection` and `$_REQUEST` escaping never see, so ordinary words in what users write are not refused.
`domain/StoryRecord` validates the decoded body (types, limits, ratings 0 to 5, preset, layout and metric from fixed lists, customer and store through `InputGuard`) and builds the statement; project, account and user come from the session.
In one transaction, `SELECT revision ... FOR UPDATE` then `INSERT` or `UPDATE` only when the revision is newer.
The browser sends the request only from the same origin with `Content-Type: application/json`, which cross-site forms cannot send without a CORS preflight that comphp does not grant.

### 6. Table `project_manager.sales_builder_v2_stories`
Created by `setup/sales-builder-v2-stories.sql` (`CREATE TABLE IF NOT EXISTS`, then the four date columns when an older table lacks them), in the project-manager database that tabappv2 already reaches through `projectManagerLinkid`.
Columns: `id` (auto), `story_id` (CHAR(36), unique), `revision`, `project_id`, `account_id`, `user_id`, `gid`, `store_number`, `store_name`, `customer_name`, `week_year`, `week_number`, `week_end`, `metric`, `level_key`, `items` (JSON text), `window_weeks`, `chart_from`, `chart_to`, `averages_from`, `averages_to` (dates, empty for stories saved before 2026-12-24), `before_average`, `after_average`, `uplift_percent`, `added_value`, `preset`, `layout`, `slide_title`, `action_text`, `headline`, `extra_answer`, `caption`, `sticker_count`, `downloads` (comma list of `png`, `pptx`), `activation_source`, `challenges`, `rating_recommend`, `rating_ease`, `rating_uplift`, `created_at`, `updated_at`; indexed by project and creation time for the later report.
The chart dates and the averages dates are kept apart because a drag zoom changes the chart only, while the 3, 4 or 5 week window changes both.
The columns must exist before the new `comphp` runs, since it writes them on every save.

### 7. Step 3 state and flow
`BuildStoryState` keeps the inputs while the app is open (as Steps 1 and 2 do), including the story ID (a new `crypto.randomUUID()` per activity) and the revision; a different activity starts a new story.
`StoryFlow` marks Step 3 complete after the first download; nothing comes after it.
The page is split into small components: `SlidePreview`, `PhotoEditor`, `CaptionEditor`, `StickerEditor`, `StarRating`, `FeedbackForm`, and the page itself for layout, preset, texts and downloads.

### 8. Testing
Seams confirmed by the user on 2026-12-14:
- PHPUnit for `domain/StoryRecord` (validation and the upsert statements) and a CLI run of `SaveStory` against the local database for insert, newer, older and invalid revisions.
- Vitest unit tests for `slide.ts` (each layout's boxes, text fitting with a fixed measurer, file names), the crop maths and the presets.
- A recorder in place of pptxgenjs for `slide-pptx.ts` (calls and arguments), plus one test that writes a real .pptx and checks its slide XML.
- Step 3 page DOM tests through the fake client and a fake download sink: opening and guarding, layouts, presets and Shelf Reset, photo refusal, texts and limits, caption placement, stickers, ratings by keyboard, PNG and PowerPoint downloads, save success, failure and "Try again", and the axe check.

## Risks / Trade-offs

- [Canvas and PowerPoint render text differently, so wrapping can differ slightly] → The model decides lines and ellipsis with canvas metrics; the PowerPoint gets those exact lines with auto-fit off.
- [Tablet browsers may still block a download started after asynchronous work] → pptxgenjs is preloaded; a blocked download falls back to a "ready" link the user taps.
- [Large photos use memory on older tablets] → Decode once, downsize to 1600 px, and reuse the processed canvas for both renderers.
- [The save table must exist on each server before release] → The SQL file is part of the release steps in `docs/local-setup.md`; until it runs, saves fail visibly and downloads still work.
- [Secure-context features (such as `crypto.randomUUID`) are missing when the app is served over plain HTTP, as on `http://ult.loc`; found in the browser on 2026-12-14, where Step 3 stayed empty] → IDs come from `shared/ids/uuid.ts` on `crypto.getRandomValues`, and the test setup removes `crypto.randomUUID` so tests run like the plain-HTTP portal.
- [pptxgenjs adds about 2.6 MB unpacked] → Loaded only by Step 3 through a dynamic import, so Steps 1 and 2 do not download it.

### 9. Client feedback of 2026-12-22
- **Weeks shown:** `Activity.shown` carries the range the Step 2 chart showed, and `slideFacts` cuts the series, labels and split to it, so every renderer gets only those weeks.
  It is not part of the activity key, so a different zoom keeps the story.
- **Photo shapes:** each layout has a photo area; `placePhoto` fits the chosen shape (3:4, 1:1 or 4:3) in it, leaving room for a caption above or below.
  The shape starts as the one nearest to the photo's own, so most users never need to choose.
- **Customer logo:** `LogoLoader` loads the image of Step 1 from the same site and checks that it can be exported; if it cannot be loaded, the slide shows the customer's name in its colour.
- **Client's original slide:** the Photo-led layout follows it, including its wording, blue and green line and averages bar.
  The section title is "ACTION TAKEN" by default, as on that slide, and is editable.
- **Match with the original (second round):** positions, sizes and colours were measured on the client's slide and scaled to 1600 x 900.
  The two green texts use a slightly darker green than the original, so they keep the WCAG AA contrast.
  The PowerPoint uses Aptos, the original's typeface; the canvas uses Aptos where the device has it and Lato elsewhere, because Aptos may not be served as a web font.
  There is no source of product logos, so the slide can carry a product photo in the place of the original's product logo.
  It is trimmed like the customer logo and kept at 600 pixels at most, because it is small on the slide.
- **Product photo hidden (2026-12-29):** the client does not need it for now, so its section is commented out in `build-story-page.html`.
  The editor and the drawing code stay, with the page tests skipped, so it can come back by restoring that block, its import and those tests.
- Tests use the seams confirmed on 2026-12-14: the slide model, the canvas and PowerPoint recorders, and the page through the DOM.

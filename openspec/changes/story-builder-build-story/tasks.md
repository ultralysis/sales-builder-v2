## 1. Preparation

- [x] 1.1 Confirm the test seams in `design.md` Decision 8 and the assumed limits in Decision 3 with the user; verify by the user's recorded answer in `design.md`.
- [x] 1.2 Write `setup/sales-builder-v2-stories.sql` (the table of Decision 6, `CREATE TABLE IF NOT EXISTS`) and run it on the local database with the user's approval; verify with `DESCRIBE project_manager.sales_builder_v2_stories` and a second run changing nothing.

## 2. Saving stories (comphp, test-first)

- [x] 2.1 Implement `domain/StoryRecord` (decode and validate the body, limits, ratings, fixed lists, session project and user, insert or newer-revision update statements); verify PHPUnit tests for each validation rule and for the statements of a new story, a newer and an older revision.
- [x] 2.2 Implement `SaveStory` (POST only, `storyId` and `revision` from the URL, body from `php://input` up to 64 KB, customer and store through `InputGuard`, one transaction with `SELECT ... FOR UPDATE`); verify with CLI requests for project 2132: insert, newer revision, older revision unchanged, invalid rating refused, oversized body refused.

## 3. Slide model and outputs (Angular, test-first)

- [x] 3.1 Add `TabappV2Client.saveStory` (POST, JSON body, `storyId` and `revision` in the URL) and the fake client's recorder; verify Vitest tests for the URL, method, headers and body.
- [x] 3.2 Implement `presets.ts` and `slide.ts` (the three layouts' boxes, header, period, cards from the activity figures, chart split, caption placements, stickers, text fitting with an injected measurer, file names); verify Vitest tests per layout and for fitting and file names.
- [x] 3.3 Implement `slide-canvas.ts` (draw a `SlideSpec` at 1600 x 900) and the PNG export; verify a test that the export is 1600 x 900 and named from customer, store and week end.
- [x] 3.4 Add `pptxgenjs` and implement `slide-pptx.ts` (text boxes, photo, native two-series line chart, cards, stickers, the Shelf Reset after slide), loaded by dynamic import; verify recorder tests and one real .pptx whose slide XML holds the title text and a line chart.

## 4. Step 3 screen, core (test-first through the DOM)

- [x] 4.1 Build `BuildStoryPage` with `BuildStoryState`, the route and guard, the live `SlidePreview` with its text description, layout choice, slide title (edit and reset), action text and headline with limits, "Change week" and "Change store"; verify page DOM tests for opening, the guard, layouts, texts and limits, and both navigation actions.
- [x] 4.2 Build `PhotoEditor` core (choose a photo, refuse non-images and files over 15 MB, zoom, pan by drag and arrow keys, reset, "Done with photo") on `photo.ts` crop maths; verify unit tests for the crop maths and page tests for choosing, refusing, zoom and keyboard pan.
- [x] 4.3 Wire "Download slide PNG" and "Download PowerPoint" (preloaded module, ready-link fallback) with the save of a new revision on each download, the "not saved" message and "Try again", and `StoryFlow` completing Step 3; verify page tests with a fake download sink for both downloads, a successful save, a failed save and its retry.

## 5. Step 3 screen, the rest of the prototype

- [x] 5.1 Add photo adjustments (brightness, contrast, colour, "Auto improve", reset) to `photo.ts` and `PhotoEditor`; verify unit tests of the pixel functions on a small image and page tests for the controls.
- [x] 5.2 Add `CaptionEditor` (text with limit, four placements, background colour and transparency); verify page tests for each placement on the slide model and the colour controls.
- [x] 5.3 Add `StickerEditor` (smiley and Christmas tree SVGs, add up to 6, move by drag and arrow keys, resize, remove); verify page tests for add, keyboard move, remove and the limit.
- [x] 5.4 Add the presets (choice, texts, extra question and answer, Shelf Reset required before photo and the after photo for the second PowerPoint slide); verify page tests for Display Unit's texts, the Shelf Reset download refusal and focus, and the after slide in the PowerPoint recorder.
- [x] 5.5 Add the "Optional feedback" tab (two private questions, three `StarRating`s operable by keyboard) and include it in the save only; verify page tests for ratings by keyboard, that the slide does not change, and that the save body carries the feedback.

## 6. Checks

- [x] 6.1 Run the axe check of Step 3 with a photo, caption, sticker and feedback; verify no violations.
- [ ] 6.2 Open project 2132 from the local portal on a tablet-sized viewport, build a story with each layout, download the PNG and the PowerPoint, open the PowerPoint, and check a saved row in the table; verify the result against the prototype, fix visual issues, and check colour contrast.
- [x] 6.3 Update `docs/local-setup.md` with the stories table step, then run `pnpm test`, `pnpm build`, the `tabappv2` PHPUnit suite and `openspec validate story-builder-build-story --strict`; verify all pass with no warnings.

## 7. Prototype look (screenshots of 2026-12-14)

- [x] 7.1 Add the slide options ("Show customer logo" on by default, naming the customer in the footer; "Show stock" unavailable with its note), test-first; verify page DOM tests.
- [x] 7.2 Restyle Step 3 as the prototype: the slide in its grey shell beside the "Tell the story" panel, tabs, bordered blocks for preset (with its hint), layout pictures "Photo-led / Sales-led / Simple win", "WHAT HAPPENED IN STORE" with edit and reset icons, "Edit headline (optional)" that opens, slide options, then "Back to chart" and "Download slide PNG" with "Download PowerPoint"; verify the page tests and the axe check.
- [x] 7.3 Finish the prototype look of Step 3 (screenshot of 2026-12-15): the "Adjust your photo" panel (Improve the photo pop-up, Reset photo, Done with photo and "Photo ready ✓", zoom value, the caption inside with the placement button and the colour pop-up), sticker picture buttons, and the slide drawn on the off-white page with the green title, the "STORE PHOTO" frame and the bright green change card, in the PNG and the PowerPoint; verify page tests, slide and PowerPoint tests, and the axe check.

## 8. Whole photo at 1x (2026-12-17)

- [x] 8.1 Fit the whole photo in its frame at 1x on the frame colour, as the prototype, with zoom enlarging it to fill and crop and pan working only where it overflows, in the slide, PNG and PowerPoint; test-first in `photo.spec.ts`; verify in Chrome with a portrait photo.

## 9. Client feedback (2026-12-22)

- [x] 9.1 Show on the slide chart the weeks the Step 2 chart showed (window, zoom or all 52), with a value axis and week labels, in the preview, PNG and PowerPoint; test-first in the use-week, slide and PowerPoint specs.
- [x] 9.2 Offer Portrait, Square and Landscape photo shapes, starting with the one nearest to the photo's own, on every layout; test-first in the slide and photo specs.
- [x] 9.3 Show the customer's Step 1 logo with "Show customer logo", falling back to the customer's name, in the preview, PNG and PowerPoint; test-first in the options, canvas and PowerPoint specs.
- [x] 9.4 Centre the caption text, and keep a caption above or below the photo inside the photo area; test-first in the slide, canvas and PowerPoint specs.
- [x] 9.5 Lay out the Photo-led slide as the client's original: white photo card, "SALES UPLIFT" and "INCREMENTAL VALUE", "SALES MOVEMENT" with the before and during labels, and the averages bar; test-first in the slide spec.
- [x] 9.6 Check each layout and photo shape in Chrome, then run `pnpm test`, `pnpm build` and `openspec validate story-builder-build-story`.
- [x] 9.7 Match the Photo-led slide with the client's original in detail (positions, sizes, colours, wording, chart axis and colours, hanging caption, trimmed logo, page number); test-first in the slide, facts, logo, canvas and PowerPoint specs; compare in Chrome.
- [x] 9.8 Overlap the photo's edge with a caption above or below it, with below as the default, centre the caption text in its height, and draw a point on every week of the chart; test-first in the slide, caption, canvas and PowerPoint specs; verify in Chrome.
- [x] 9.9 Offer an optional product photo at the bottom right of the slide, with replace and remove, in the preview, PNG and PowerPoint; test-first in the product photo, canvas and PowerPoint specs and the axe check; verify in Chrome.

## 10. No white box behind the photo (client feedback of 2026-12-24)

- [x] 10.1 Remove the white card and the white around the photo in the preview, PNG and PowerPoint, and keep the caption against the photo's shown edges; test-first in the slide and photo specs; verify in Chrome.

## 11. Time range on the saved story (2026-12-24)

- [x] 11.1 Add `chart_from`, `chart_to`, `averages_from` and `averages_to` to `setup/sales-builder-v2-stories.sql`, for new and existing tables; verify by running it twice on the local database.
- [x] 11.2 Check and store the two date ranges in `StoryRecord`, empty when absent; test-first in `StoryRecordTest`.
- [x] 11.3 Send both ranges with each save; test-first in the download spec; verify a save through the local comphp.

## 12. No product photo for now (client feedback of 2026-12-29)

- [x] 12.1 Comment out the "Product photo (optional)" section of Step 3 and keep its code for later; test-first in the product photo spec, with its old tests skipped; run `pnpm test`, `pnpm build` and `openspec validate story-builder-build-story`.

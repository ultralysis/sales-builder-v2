## 1. Database and setup

- [x] 1.1 Write `setup/sales-builder-v2-stickers.sql` (`CREATE TABLE IF NOT EXISTS`) and add it to `docs/local-setup.md`; verify by running it twice on the local database.

## 2. comphp (test-first)

- [x] 2.1 Add the `Stickers` resource and its pure domain class (built-in switch, rows to answer, data URLs); verify PHPUnit tests for the switch, the order given, decoding and line breaks in `TO_BASE64`.
- [x] 2.2 Request the resource through the local comphp for a project with and without stickers; verify the image equals the stored bytes.

## 3. project-manager (test-first)

- [x] 3.1 Add the pure file rules (name, PNG by content, size, dimensions) and the sticker store; verify PHPUnit tests for each refusal and for the name.
- [x] 3.2 Add the four page actions with permissions, v2 check, company and project scope and cache flush; verify with real requests against the local stack, including another project's sticker and a renamed JPEG.
- [x] 3.3 Add the "Stickers" section to the page with the ideal size, limits, list, upload, remove and switch; verify in a browser at 1280 and 1920 px and with axe.

## 4. Step 3 (test-first)

- [x] 4.1 Add `stickers()` to the API client, its types, the fake client and sample data; verify the client test.
- [x] 4.2 Let the slide model, canvas, PowerPoint and preview take any sticker with a name and aspect; verify slide, canvas and PowerPoint tests with a wide sticker.
- [x] 4.3 Offer the project's stickers in the editor with loading, failure with "Try again", and no controls when there is none; verify page tests and the axe check.

## 5. Final checks

- [x] 5.1 Upload a sticker in project-manager and use it in Step 3 through the local stack; verify the preview and PNG in Chrome.
- [x] 5.2 Run `pnpm test`, `pnpm build`, both PHPUnit suites and `openspec validate`; verify all pass.

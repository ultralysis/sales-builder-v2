## Context

Step 3's two stickers are SVG drawings inside the app (`features/build-story/stickers.ts`); the slide model knows them by the fixed kinds `smiley` and `tree`.
The "Sales Builder V2 Settings" page of project-manager (`php/classes/SalesBuilderV2SettingsPage.php`, `js/controllers/salesBuilderV2SettingsController.js`, `views/salesBuilderV2SettingsPage.html`) already knows which projects are v2, checks permissions and empties the project's cache.
`pm_config.setting_value` holds at most 1000 characters, so it can hold a switch but no image.
Staging and live appear to share one database while each has its own files and its own Redis.

## Decisions

### 1. Images in a table
`project_manager.sales_builder_v2_stickers`, created by `setup/sales-builder-v2-stickers.sql`: `id`, `account_id`, `project_id`, `name`, `width`, `height`, `bytes`, `image` (MEDIUMBLOB), `created_by`, `created_at`, `updated_at`; unique by project, company and name.
Names are compared without case and accents (`utf8mb4_unicode_520_ci`, which unlike `utf8mb4_unicode_ci` tells one emoji from another), and travel as base64 where a connection uses MySQL's three-byte `utf8`.
Files under `/assets/img` were rejected: that folder is part of another git repository, must be writable by PHP, and is not shared between servers.
Binary values go into SQL as hex (`x'...'`) and come out through `TO_BASE64`, so no connection character set can change them.

### 2. The switch is a project setting
`salesbuilder_builtin_stickers` in `pm_config`: `1` or absent offers the built-in stickers, `0` hides them.
comphp already loads every project setting, so it needs no query of its own.

### 3. Contract of the resource
`GET destination=tabappv2\Stickers` answers `{ builtIn: boolean, stickers: [{ id, name, width, height, image }] }`, with `image` as `data:image/png;base64,...`, ordered by name.
A data URL can be drawn on the canvas without tainting it and goes into the PowerPoint as it is, so the app needs no second request per image.
It is a resource of its own, requested when Step 3 opens, because Steps 1 and 2 do not need the images.
Rows are not cached separately: comphp's response cache already keeps the whole answer, and project-manager empties it after a change.
On servers that share the database but not Redis, a change made on one server shows on the other after its Flush Cache.

### 4. Contract of the page
Four actions on `SalesBuilderV2SettingsPage`, beside `getSettings` and `saveSettings`: `getStickers`, `saveBuiltInStickers` (`builtIn` = `1` or `0`), `uploadSticker` (one file, field `stickerFile`) and `removeSticker` (`stickerId`).
Each answers `isV2`, `stickersReady`, `stickers: { builtIn, uploaded: [{ id, name, width, height, bytes, image }], limits }`, and for a change `saved` with `message`; an upload also says `outcome`: `added`, `replaced` or `refused`.
Several files are sent one request at a time, so one refused file does not affect the others and no request exceeds PHP's post size.
The section applies changes at once and says so, apart from the "Save" button of the Step 1 settings.

### 5. Limits and the ideal size
The largest sticker is 240 of the slide's 1600 px, so at twice that density an image needs 480 px; 500 x 500 px is the round number stated on the page.
500 KB and 20 stickers bound the answer Step 3 downloads; an image of the ideal size is usually well under 150 KB.
The longer side must be 100 to 2000 px, so a sticker is neither a blur nor a memory problem on a tablet.

### 6. Stickers in the slide model
A placed sticker carries its key, name and aspect (width / height), so the slide, the list and the description need no lookup.
Its box is the largest of that aspect inside the square of its size: `w = size * min(1, aspect)`, `h = size * min(1, 1 / aspect)`; the smiley (10:9) and the tree (1:1) keep their boxes.
A catalogue service joins the built-in and the project's stickers and loads their images; the page redraws as each image is ready.

## Test seams

The seams the user confirmed on 2026-12-14 for the earlier changes: PHPUnit for pure domain and utility classes, Vitest page tests through the fake API client, recorder tests for canvas and PowerPoint, and the axe check of Step 3.
Database and upload handling are checked with real requests against the local stack.

## Risks

- [The table is missing on a server] → Step 3 falls back to the built-in stickers with a quiet note, and the settings page names the script to run.
- [A large set of stickers on a slow connection] → Only Step 3 waits, only in the sticker controls, and the limits bound the size.

## Migration Plan

Run `setup/sales-builder-v2-stickers.sql` on each database, then deploy comphp, project-manager and sales-builder-v2 in any order.

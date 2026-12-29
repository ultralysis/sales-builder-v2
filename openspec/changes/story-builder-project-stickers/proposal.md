## Why

Step 3 offers two fixed stickers, a smiley and a Christmas tree, so a client cannot use its own campaign artwork, and the tree stays all year.
The client asked on 2026-12-29 for a place in project-manager to upload PNG images that show up as stickers, named after their files, with the ideal image size stated on that page.

## What Changes

- Project-manager's "Sales Builder V2 Settings" page gets a "Stickers" section: upload PNG images, see them with their name and size, remove them, and switch the two built-in stickers on or off for the project.
- The section states the ideal image: 500 x 500 px, square, transparent background.
- A new table, `project_manager.sales_builder_v2_stickers`, holds the images, so every server on that database offers the same stickers.
- A new `tabappv2\Stickers` resource gives Step 3 the project's stickers.
- Step 3 offers the project's stickers next to the built-in ones, in the preview, the PNG and the PowerPoint.

Decisions taken with the user on 2026-12-29: the built-in stickers can be switched off per project; the images are stored in the database.

## Capabilities

### New Capabilities

- `story-builder/project-stickers`: what Step 3 offers from a project's stickers, and the resource that delivers them.
- `project-manager/sales-builder-v2-stickers`: how administrators manage a project's stickers.

### Modified Capabilities

None archived yet. The sticker requirement of the open change `story-builder-build-story` is reworded to point here.

## Impact

- sales-builder-v2: sticker editor, sticker images, slide model, API client, `setup/sales-builder-v2-stickers.sql`, `docs/local-setup.md`.
- comphp: `classes/tabappv2/Stickers.php` and its domain class.
- project-manager: the settings page class, controller and view, and new utility classes.
- Database: one new table, created by the setup script on each database before the release.

## Non-goals

- Stickers shared by several projects, or copied by "Copy Configuration".
- Formats other than PNG, and editing or resizing an image on the page.
- Recording which stickers a saved story used; the story keeps its sticker count.

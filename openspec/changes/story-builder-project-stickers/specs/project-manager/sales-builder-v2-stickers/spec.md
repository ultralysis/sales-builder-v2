## Purpose

Defines how administrators manage the stickers a Sales Builder v2 project offers in Step 3, on the "Sales Builder V2 Settings" page of project-manager.

## ADDED Requirements

### Requirement: The page lists and explains a project's stickers
The "Sales Builder V2 Settings" page SHALL show, for a v2 project, a "Stickers" section with each uploaded sticker's picture on a neutral background, name, dimensions and file size.
The section SHALL state the ideal image: PNG, 500 x 500 px, square, with a transparent background; the limits of 500 KB per image and 20 stickers per project; and that the file name without ".png" is the name users see.

#### Scenario: Opening the section
- **WHEN** an administrator opens the page for a v2 project with one sticker
- **THEN** the sticker is listed with its picture, name, dimensions and size, and the ideal image is stated

### Requirement: Administrators upload PNG stickers
An administrator with add or edit permission SHALL be able to choose one or more PNG files; each accepted file SHALL be stored for the project at once, named by its file name without ".png".
A file with the name of an existing sticker of the project SHALL replace that sticker's image.
The page SHALL say for each file whether it was added, replaced or refused.

#### Scenario: Name from the file
- **WHEN** the administrator uploads "Summer sale.png"
- **THEN** a sticker named "Summer sale" is listed

#### Scenario: Same name again
- **WHEN** the administrator uploads another "Summer sale.png"
- **THEN** the project still has one "Summer sale" sticker, with the new image

### Requirement: Unsuitable files are refused with the reason
The server SHALL refuse, naming the file and the reason and storing nothing of it, a file that is not a PNG by its content, that is larger than 500 KB, whose longer side is under 100 px or over 2000 px, whose name is empty or longer than 40 characters, or that would be the project's 21st sticker.

#### Scenario: JPEG renamed to PNG
- **WHEN** the administrator uploads a JPEG photo renamed to "photo.png"
- **THEN** the page says that photo.png is not a PNG image, and nothing is stored

#### Scenario: One bad file among several
- **WHEN** the administrator chooses three files and one is too large
- **THEN** the other two are stored, and the page says which one was refused and why

### Requirement: Administrators remove stickers and switch the built-in ones
An administrator with delete permission SHALL be able to remove an uploaded sticker after confirming.
An administrator with add or edit permission SHALL be able to switch the built-in stickers, Smiley and Christmas tree, on or off for the project; they are on until switched off.
Slides already downloaded SHALL not change.

#### Scenario: Christmas is over
- **WHEN** the administrator switches the built-in stickers off
- **THEN** Step 3 no longer offers Smiley and Christmas tree the next time the project is opened

### Requirement: Sticker changes apply only to v2 projects and take effect at once
Every sticker change SHALL be refused for a project that is not a v2 project, and SHALL only reach stickers of the selected company and project.
After a change the project's cache SHALL be emptied, so the next opening of v2 uses it.
When the stickers table does not exist yet, the section SHALL say which setup script creates it, and the rest of the page SHALL keep working.

#### Scenario: Sticker of another project
- **WHEN** a remove request names a sticker that belongs to another project
- **THEN** the server refuses it and removes nothing

-- Creates the table that holds the stickers uploaded for Sales Builder v2 projects
-- (project-manager > Project Configuration > Sales Builder V2 Settings > Stickers).
-- See openspec change story-builder-project-stickers, design Decision 1.
-- Safe to run again: it only creates the table when it does not exist, and changes nothing else.
-- Run it on every database before releasing the stickers:
--   mysql -h <host> -u <user> -p < setup/sales-builder-v2-stickers.sql
-- Names are compared without case and accents; the 520 collation also tells one emoji from another.

CREATE TABLE IF NOT EXISTS project_manager.sales_builder_v2_stickers (
    id          INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    account_id  INT UNSIGNED      NOT NULL COMMENT 'Company (logindb accountID)',
    project_id  INT UNSIGNED      NOT NULL,
    name        VARCHAR(40)       NOT NULL COMMENT 'File name without .png, shown to users',
    width       SMALLINT UNSIGNED NOT NULL COMMENT 'Pixels',
    height      SMALLINT UNSIGNED NOT NULL COMMENT 'Pixels',
    bytes       INT UNSIGNED      NOT NULL COMMENT 'Size of the PNG file',
    image       MEDIUMBLOB        NOT NULL COMMENT 'The PNG file as uploaded',
    created_by  VARCHAR(255)      NOT NULL DEFAULT '' COMMENT 'Administrator who last uploaded it',
    created_at  DATETIME          NOT NULL,
    updated_at  DATETIME          NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_project_name (project_id, account_id, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_520_ci;

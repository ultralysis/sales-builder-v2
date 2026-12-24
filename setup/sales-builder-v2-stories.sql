-- Creates or updates the table Sales Builder v2 saves finished success stories into (Step 3 "Build story").
-- See openspec change story-builder-build-story, design Decision 6.
-- Safe to run again: it creates the table when it does not exist, adds the date columns when they are
-- missing, and keeps every saved story.
-- Run it on every server before releasing the comphp version that writes to it:
--   mysql -h <host> -u <user> -p < setup/sales-builder-v2-stories.sql

CREATE TABLE IF NOT EXISTS project_manager.sales_builder_v2_stories (
    id                 INT UNSIGNED     NOT NULL AUTO_INCREMENT,
    story_id           CHAR(36)         NOT NULL COMMENT 'UUID made on the tablet when Step 3 opens for an activity week',
    revision           INT UNSIGNED     NOT NULL COMMENT 'Increases with every save; only a newer revision replaces the row',
    project_id         INT UNSIGNED     NOT NULL,
    account_id         INT UNSIGNED     NOT NULL COMMENT 'Company (logindb accountID) from the session',
    user_id            INT UNSIGNED     NOT NULL COMMENT 'Signed-in user from the session',
    gid                INT UNSIGNED     NOT NULL COMMENT 'Customer',
    store_number       VARCHAR(50)      NOT NULL,
    store_name         VARCHAR(200)     NOT NULL,
    customer_name      VARCHAR(200)     NOT NULL,
    week_year          SMALLINT         NOT NULL,
    week_number        TINYINT UNSIGNED NOT NULL,
    week_end           DATE             NOT NULL,
    metric             VARCHAR(10)      NOT NULL COMMENT 'value or units',
    level_key          VARCHAR(100)     NULL     COMMENT 'Chart level, or NULL for the whole store',
    items              TEXT             NULL     COMMENT 'JSON list of the chosen items',
    window_weeks       TINYINT UNSIGNED NULL,
    chart_from         DATE             NULL     COMMENT 'First week-ending date on the slide chart',
    chart_to           DATE             NULL     COMMENT 'Last week-ending date on the slide chart',
    averages_from      DATE             NULL     COMMENT 'First week-ending date the averages cover',
    averages_to        DATE             NULL     COMMENT 'Last week-ending date the averages cover',
    before_average     DECIMAL(16,2)    NOT NULL,
    after_average      DECIMAL(16,2)    NOT NULL,
    uplift_percent     DECIMAL(10,2)    NULL,
    added_value        DECIMAL(16,2)    NULL,
    preset             VARCHAR(20)      NOT NULL,
    layout             VARCHAR(10)      NOT NULL,
    slide_title        VARCHAR(60)      NOT NULL,
    action_text        VARCHAR(280)     NOT NULL DEFAULT '',
    headline           VARCHAR(90)      NOT NULL DEFAULT '',
    extra_answer       VARCHAR(280)     NOT NULL DEFAULT '',
    caption            VARCHAR(120)     NOT NULL DEFAULT '',
    sticker_count      TINYINT UNSIGNED NOT NULL DEFAULT 0,
    downloads          VARCHAR(20)      NOT NULL DEFAULT '' COMMENT 'Comma list of png, pptx',
    activation_source  VARCHAR(1000)    NOT NULL DEFAULT '' COMMENT 'Private feedback, never on the slide',
    challenges         VARCHAR(1000)    NOT NULL DEFAULT '' COMMENT 'Private feedback, never on the slide',
    rating_recommend   TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0 = not answered, 1 to 5',
    rating_ease        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    rating_uplift      TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at         DATETIME         NOT NULL,
    updated_at         DATETIME         NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_story (story_id),
    KEY ix_project_created (project_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tables created before 2026-12-24 lack the date columns; stories already saved keep them empty.
SET @add_dates = IF(
    EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = 'project_manager' AND TABLE_NAME = 'sales_builder_v2_stories' AND COLUMN_NAME = 'chart_from'
    ),
    'DO 0',
    'ALTER TABLE project_manager.sales_builder_v2_stories
        ADD COLUMN chart_from DATE NULL COMMENT ''First week-ending date on the slide chart'' AFTER window_weeks,
        ADD COLUMN chart_to DATE NULL COMMENT ''Last week-ending date on the slide chart'' AFTER chart_from,
        ADD COLUMN averages_from DATE NULL COMMENT ''First week-ending date the averages cover'' AFTER chart_to,
        ADD COLUMN averages_to DATE NULL COMMENT ''Last week-ending date the averages cover'' AFTER averages_from'
);
PREPARE add_dates FROM @add_dates;
EXECUTE add_dates;
DEALLOCATE PREPARE add_dates;

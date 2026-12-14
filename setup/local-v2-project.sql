-- Creates the first Sales Builder v2 project on a LOCAL database server, from project 1431
-- ("Ferrero Sales Builder V5"). See openspec change sales-builder-v2-project-setup, design Decision 6.
--
-- Run it with the mysql client against the local server that holds logindb and project_manager:
--   mysql -h 127.0.0.1 -u <user> -p < setup/local-v2-project.sql
--
-- It only inserts rows that are missing, in one transaction, so a second run inserts nothing
-- and settings edited later in project-manager survive a re-run. It never updates or deletes,
-- and it never touches project 1431 or any other project.
--
-- Access: a developer (adminlogin) account sees every project that at least one active end
-- user of the company may open, so it needs no row of its own. @grant_user_ids names the end
-- users (logindb.user.aid, company @account_id only) who get access. Leave it empty to create
-- the project without access; run the file again later with IDs to add access.

-- ---------------------------------------------------------------- settings
SET @source_pid     = 1431;
SET @account_id     = 3;                               -- Ferrero UK
SET @project_name   = 'Ferrero Sales Builder V2';      -- at most 50 characters
SET @master_url     = 'sales-builder-v2/project';      -- where the Angular build is served
SET @grant_user_ids = '2881';                          -- Ferrero UK's Developer-type user; add more IDs comma-separated
SET @action_user    = 'setup/local-v2-project.sql';

-- Data source of the generic settings class (BaseLclAdvance), with the values the
-- hand-written FerreroSalesBuilderV5 class of project 1431 uses.
SET @database_name          = 'canadalcl';
SET @client_id              = 'FERRERO';
SET @main_table             = 'ferrero_mults';
SET @time_table             = 'period_list';
SET @territory_table        = 'territory';
SET @gids                   = '1|2|3|4|6|7';
SET @has_territory_level    = '1';
SET @project_structure_type = 'MEASURE_AS_DIFF_COLUMN_AND_TYLY_AS_ROW';
-- Weeks, sales value and units as FerreroSalesBuilderV5 reads them (period_list.week / .year, VALUE, QTY),
-- written the way other generic ferrero_mults projects (for example 1202) configure them.
SET @has_time_filter_selection = '1';
SET @time_filter_selection_configuration = 'weekYear@@period_list.CALENDAR WEEK|period_list.YEAR|period_list.WEEK ENDING@@1';
SET @time_table_join_field  = 'period_list.mydate';
SET @weekYear_join_link    = 'ferrero_mults.mydate|JOIN|period_list.WEEK ENDING##ferrero_mults.GID|JOIN|period_list.gid##period_list.gid|IN|{GID_LIST}';
SET @project_value          = 'ferrero_mults.VALUE';
SET @project_volume         = 'ferrero_mults.QTY';

-- ---------------------------------------------------------------- run
START TRANSACTION;

SET @source_mid = (
    SELECT p.mid FROM logindb.projects p
    WHERE p.pid = @source_pid AND p.deleted = 0
);
SET @server_id = (
    SELECT m.serverID FROM logindb.master_projects m WHERE m.masterID = @source_mid
);

-- 1. The master project: type 12 (Sales Builder) with the v2 URL.
INSERT INTO logindb.master_projects (serverID, url, projectTypeID, active, createdAt, deleted)
SELECT @server_id, @master_url, 12, 1, CURDATE(), 0
FROM DUAL
WHERE @server_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM logindb.master_projects m WHERE m.url = @master_url AND m.deleted = 0
  );

SET @mid = (
    SELECT MIN(m.masterID) FROM logindb.master_projects m
    WHERE m.url = @master_url AND m.deleted = 0
);

-- 2. The project, under development and without "load latest" (v2 does not support it).
INSERT INTO logindb.projects (pname, mid, active, isUnderDevelopment, actionuser, createdAt, deleted, loadLatest)
SELECT @project_name, @mid, 1, 1, @action_user, CURDATE(), 0, 0
FROM DUAL
WHERE @mid IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM logindb.projects p WHERE p.pname = @project_name AND p.mid = @mid AND p.deleted = 0
  );

SET @pid = (
    SELECT MIN(p.pid) FROM logindb.projects p
    WHERE p.pname = @project_name AND p.mid = @mid AND p.deleted = 0
);

-- 3. Access for the named end users of the company who do not have it yet.
INSERT INTO logindb.userprojectpermission (pid, userID, active, position, receivemail, actionuser, createdAt, deleted)
SELECT @pid, u.aid, 1, NULL, 0, @action_user, CURDATE(), 0
FROM logindb.user u
WHERE @pid IS NOT NULL
  AND FIND_IN_SET(u.aid, REPLACE(@grant_user_ids, ' ', '')) > 0
  AND u.cid = @account_id
  AND u.active = 1
  AND u.deleted = 0
  AND NOT EXISTS (
      SELECT 1 FROM logindb.userprojectpermission x WHERE x.pid = @pid AND x.userID = u.aid
  );

-- 4. Every project setting of 1431 the new project does not have yet.
--    pm_config.id is not auto-increment: like the project-manager pages, new rows get MAX(id) + 1 onwards,
--    because some pages update a setting by its id.
SET @max_id = (SELECT COALESCE(MAX(id), 0) FROM project_manager.pm_config);
INSERT INTO project_manager.pm_config
    (id, accountID, projectID, setting_name, setting_value, setting_value_ref, reference_used_list, actionuser, createdAt, updatedAt)
SELECT @max_id + ROW_NUMBER() OVER (ORDER BY s.setting_name), @account_id, @pid, s.setting_name, s.setting_value, s.setting_value_ref, s.reference_used_list, @action_user, NOW(), NOW()
FROM project_manager.pm_config s
WHERE @pid IS NOT NULL
  AND s.accountID = @account_id
  AND s.projectID = @source_pid
  AND NOT EXISTS (
      SELECT 1 FROM project_manager.pm_config t
      WHERE t.accountID = @account_id AND t.projectID = @pid AND t.setting_name = s.setting_name
  );

-- 5. The data source settings the generic settings class reads, if missing.
SET @max_id = (SELECT COALESCE(MAX(id), 0) FROM project_manager.pm_config);
INSERT INTO project_manager.pm_config
    (id, accountID, projectID, setting_name, setting_value, setting_value_ref, reference_used_list, actionuser, createdAt, updatedAt)
SELECT @max_id + ROW_NUMBER() OVER (ORDER BY c.setting_name), @account_id, @pid, c.setting_name, c.setting_value, '', '', @action_user, NOW(), NOW()
FROM (
              SELECT 'database_name'          AS setting_name, @database_name          AS setting_value
    UNION ALL SELECT 'client_id',                              @client_id
    UNION ALL SELECT 'main_table',                             @main_table
    UNION ALL SELECT 'time_table',                             @time_table
    UNION ALL SELECT 'territory_table',                        @territory_table
    UNION ALL SELECT 'gids',                                   @gids
    UNION ALL SELECT 'has_territory_level',                    @has_territory_level
    UNION ALL SELECT 'project_structure_type',                 @project_structure_type
    UNION ALL SELECT 'has_time_filter_selection',              @has_time_filter_selection
    UNION ALL SELECT 'time_filter_selection_configuration',    @time_filter_selection_configuration
    UNION ALL SELECT 'time_table_join_field',                  @time_table_join_field
    UNION ALL SELECT 'weekYear_join_link',                     @weekYear_join_link
    UNION ALL SELECT 'project_value',                          @project_value
    UNION ALL SELECT 'project_volume',                         @project_volume
) c
WHERE @pid IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM project_manager.pm_config t
      WHERE t.accountID = @account_id AND t.projectID = @pid AND t.setting_name = c.setting_name
  );

COMMIT;

-- ---------------------------------------------------------------- summary
SELECT
    @mid AS master_id,
    @pid AS project_id,
    CASE
        WHEN @source_mid IS NULL THEN 'source project not found: nothing created'
        WHEN @pid IS NULL THEN 'project not created'
        ELSE 'ok'
    END AS status,
    (SELECT COUNT(*) FROM logindb.userprojectpermission x
        WHERE x.pid = @pid AND x.active = 1 AND x.deleted = 0) AS users_with_access,
    (SELECT COUNT(*) FROM project_manager.pm_config t
        WHERE t.accountID = @account_id AND t.projectID = @pid) AS project_settings,
    (SELECT COUNT(*) FROM project_manager.pm_config s
        WHERE s.accountID = @account_id AND s.projectID = @source_pid) AS source_project_settings;

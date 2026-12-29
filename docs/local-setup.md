# Running Sales Builder v2 locally

This guide opens Sales Builder v2 from the local portal, against the local comphp (`classes/tabappv2`) and the local project-manager.
It assumes the usual local stack: nginx serving `/Users/montasir/Documents/Ultralysis` as `http://ult.loc`, PHP-FPM, MySQL and Redis on `127.0.0.1`.

```
  browser
     |
     v
  http://ult.loc/secure/            portal: sign in, pick the company, open the project
     |  checkPoint reads logindb (master URL, project type, load latest)
     v
  http://ult.loc/sales-builder-v2/project/?projectID=...   the Angular build (app.html via index.php)
     |  /comphp/index.php?destination=tabappv2\...
     v
  comphp tabappv2  --->  MySQL 127.0.0.1 (logindb, project_manager)
                   --->  Redis 127.0.0.1 (cache)
                   --->  ClickHouse cloud (store, territory, sales data)
```

## 1. Build v2 where the portal opens it

The master project URL is `sales-builder-v2/project`, so the build goes into `sales-builder-v2/project/`.

```
pnpm build
```

For work in progress, rebuild on every change instead:

```
pnpm watch
```

`project/` is committed: after changing the app, run `pnpm build` and commit `project/` with the change, because the server serves exactly what is committed.
The folder holds `app.html` and an `index.php` that serves it; `index.php` sends visitors without a project ID back to the portal.

## 2. Create the first v2 project

`setup/local-v2-project.sql` creates master project "sales-builder-v2/project" (type 12, Sales Builder) and project "Ferrero Sales Builder V2" for Ferrero UK, copied from project 1431 ("Ferrero Sales Builder V5").
It copies all of 1431's project settings, adds the data source settings of the generic settings class, and gives access to the users in `@grant_user_ids`.

```
mysql -h 127.0.0.1 -u <user> -p < setup/local-v2-project.sql
```

It only inserts missing rows, so running it again changes nothing.
It ends with one summary row: the master ID, the project ID, the status, the number of users with access and the number of settings.
The IDs depend on the database; on the first machine it ran on they were master 380 and project 2132.

A developer account (Admin Manager login) sees every project that at least one active user of the company may open.
That is why `@grant_user_ids` names a Ferrero UK end user (2881) and not the developer account itself.

### The stories table

Step 3 saves each downloaded story to `project_manager.sales_builder_v2_stories`, created by `setup/sales-builder-v2-stories.sql`:

```
mysql -h 127.0.0.1 -u <user> -p < setup/sales-builder-v2-stories.sql
```

It creates the table when it is missing and adds the date columns of 2026-12-24 to an older table; running it again changes nothing.
Stories keep their details and private feedback; photos and slide images stay on the tablet.
Until the table exists, downloads still work and Step 3 says the story was not saved.

### The stickers table

Administrators upload a project's stickers in project-manager, under Sales Builder V2 Settings > Stickers.
The images are stored in `project_manager.sales_builder_v2_stickers`, created by `setup/sales-builder-v2-stickers.sql`:

```
mysql -h 127.0.0.1 -u <user> -p < setup/sales-builder-v2-stickers.sql
```

It only creates the table when it is missing, so running it again changes nothing.
Until the table exists, the Stickers section names this script and Step 3 offers its built-in stickers.
Servers that share a database show the same stickers; a server with its own Redis shows a change made elsewhere after its Flush Cache.

## 3. Open the project from the portal

Sign in at `http://ult.loc/secure/`, choose Ferrero UK, and open "Ferrero Sales Builder V2".
The portal sends the browser to `http://ult.loc/sales-builder-v2/project/?projectID=...`.
If "Load latest" is switched on for the project, v2 shows "This link is incomplete"; switch it off in Admin Manager > Manage Projects.

## 4. Change the v2 settings

Sign in to the admin tools at `http://ult.loc/secure/adminlogin.php` and open project-manager from there, as usual; opening `http://ult.loc/project-manager/` without that session sends you away.
In project-manager, open Project Configuration, pick Ferrero UK and the project, and choose "Sales Builder V2 Settings".
The page shows a setup check and edits territory on or off, the territory level, the store list or store search, and the store name field.
Saving clears the project's cache, so the next opening of v2 uses the new settings.
For legacy Sales Builder projects the page only shows a notice.

## 5. Caching

The seeded project copies `has_redis_caching = 1` from 1431, so comphp caches whole responses in Redis by request URL.
Settings changed on other project-manager pages take effect after Project Configuration > Flush Cache.

Local Redis has 16 databases, while comphp and project-manager keep each project's cache in the database numbered like the project.
Selecting database 1431 or 2132 fails locally, so every project's cache lands in database 0, and cached settings of one project can be read by another.
Flush the cache when switching between projects, or raise the limit in `/opt/homebrew/etc/redis.conf` (for example `databases 4096`) and restart Redis with `brew services restart redis`.
Flushing locally empties database 0, which holds only cache entries.

## 6. Which data each project reads

| Settings class | Example | ClickHouse database locally |
|---|---|---|
| Hand-written class (`case <pid>` in comphp `settingsGateway`) | 1431 | `canadalcl` (`Connect(9)`) |
| Generic `BaseLclAdvance` (v2 projects) | 2132 | `canadalcl_dev` (`database_name = canadalcl`, redirected by `db/I4_Connection_NEW.php`) |

On a server both read `canadalcl`; the redirect is local only.
Because of it, 1431 and the v2 project can differ locally:

- Territories: 1431 lists 347 codes and the v2 project 346; only 1431 has `SDM88000`.
- Stores: territories RDM23010 (10 stores) and RDM11001 (15 stores) match exactly; "NOT CALLED" has 3330 stores in 1431 and 3322 in the v2 project (11 only in 1431, 3 only in the v2 project).

The store difference may also come from the store join, which the two kinds of settings class build differently; comparing both projects against the same database settles it.

## 7. UI work without the local backend

`pnpm start` serves v2 on `http://localhost:4200` and proxies `/comphp` and `/sales-builder` to staging (`SB2_API_TARGET`, default `https://staging.ultralysis.com`).
Sign in by opening a staging portal link with its host replaced by `http://localhost:4200`.
The proxy refuses live hosts.
`pnpm test` runs the unit tests against a fake API client, with no backend at all.

## 8. Creating a v2 project on a server

1. Clone this repo into the server's web root as `sales-builder-v2` (or `git pull` there to update); the committed `project/` folder is the app.
2. In Admin Manager > Manage Master Projects, add a master project of type Sales Builder with URL `sales-builder-v2/project`.
3. In Admin Manager > Manage Projects, add the project on that master, keep "Load latest" off, and give users access.
4. In project-manager > Project Configuration, set the data source in Project Class Configuration (database, client ID, main table, time table, GIDs, and the sales value and units columns) and the store and territory tables in Filter Settings.
5. In Time Filter Settings, add a "Week Year" time filter (week, year and week-ending columns) and its join to the main table; Find uplift reads its weeks from it.
6. Open "Sales Builder V2 Settings" and check that every setup item is ready, then set territory, store search and the store name.
7. Run `setup/sales-builder-v2-stories.sql` on the server's database, so Step 3 can save stories.
   Run it again on a server that already has the table before deploying a `comphp` that writes new columns.
8. Run `setup/sales-builder-v2-stickers.sql` on the server's database, so stickers can be uploaded.

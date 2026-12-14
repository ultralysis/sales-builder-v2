## 1. Discovery on the staging host

- [x] 1.1 Record the response `AccessebilityChecker` returns for a request without a session (status, headers, body) from the staging host, and add it to `design.md` Decision 2; verify by the recorded sample in the design.
- [x] 1.2 Confirm whether `settingVars->clientConfiguration` keeps the `client_config.projectID` column, and where it is loaded; record the answer in `design.md` Decision 5; verify by the recorded file and line.
- [ ] 1.3 Record each settings-class family's store name field (`market_settings`), `storetable`, `territorytable`, `territoryField` and `grouptable` for projects 497, 781, 580, 1414, 1138 and 1642; verify by a table added to `docs/legacy-sales-builder-analysis.md` section 6.
- [x] 1.4 Confirm the test seams in `design.md` Decision 8 with the user, as the TDD skill requires; verify by the user's recorded confirmation.

## 2. tabappv2 domain logic (PHP, test-first)

- [x] 2.1 Add `classes/tabappv2/tests/phpunit.xml` and a bootstrap that autoloads `classes/tabappv2/domain/`; verify `php phpunit.phar -c classes/tabappv2/tests/phpunit.xml` runs with zero tests.
- [x] 2.2 Implement `ProjectShape` (territory mode, store list mode, minimum search length) from `pm_config` values; verify PHPUnit tests cover has_territory 0, 1 and missing, MULTY_SELECT, store cap set, unset and -1.
- [x] 2.3 Implement `LevelSettings` (parse `level_to_chart_settings`, `NAME#ID`, label lookup with project row over account-wide row, missing-setting error); verify PHPUnit tests cover the 1179, 497 and 1492 examples from the spec and the override and missing cases.
- [x] 2.4 Implement `InputGuard` (territory code whitelist with case-insensitive match, customer ID whitelist, search text length 3 to 100); verify PHPUnit tests cover valid values, unknown values and the injection example from the spec.
- [x] 2.5 Implement `StoreMatcher` (match anywhere in customer, name or number, case-insensitive, customer filter, sort by customer then name, 50-row cap with `truncated`); verify PHPUnit tests cover each rule and the repeated store number case.
- [x] 2.6 Implement `CustomerColours` (rank project over client over global, match customer name trimmed and case-insensitive, `null` when missing); verify PHPUnit tests cover each rank and the missing case.

## 3. tabappv2 resources (PHP)

- [ ] 3.1 Implement `StoryBuilderBase` (initiate, envelope, error codes with HTTP status, `SERVER` errors ended before caching); verify a scripted request to a resource with a forced failure returns the `SERVER` envelope and a repeat is not served from cache.
- [ ] 3.2 Implement `ProjectConfig`; verify scripted requests for projects 497, 781, 580, 1414, 1138 and 1642 return the shapes in the spec and the label table in the analysis doc.
- [ ] 3.3 Implement `Territories` (territory codes, and customers for search mode); verify scripted requests for 497 (codes listed), 580 (no codes, customers listed) and 1414 (customers listed).
- [ ] 3.4 Implement `Stores` (cached scope list, full mode, search mode, validation errors); verify scripted requests cover a 497 territory list, a 580 full list, a 1414 search with 2, 3 and many-match texts, an unknown territory, and the injection example.
- [ ] 3.5 Commit the scripted request list under `classes/tabappv2/tests/http/` with the expected result per request; verify it runs cleanly against the staging host.

## 4. Angular foundation

- [x] 4.1 Add `provideHttpClient(withFetch())`, the `API_BASE_URL` token, `proxy.conf.mjs` reading `SB2_API_TARGET` (default staging), and the `/store`, `/uplift`, `/story` lazy routes; verify `pnpm build` passes and `pnpm start` proxies a request to staging.
- [ ] 4.2 Add `public/index.php` (serving the built `app.html`) and `public/config.xml` as in `design.md` Decision 2a, and the `/sales-builder` proxy route; verify that opening a staging portal link through `localhost:4200` sets `PHPSESSID` and a proxied `tabappv2\ProjectConfig` call then succeeds.
- [x] 4.3 Add `axe-core` as a dev dependency and a test helper that runs it on a rendered fixture; verify a sample test fails on a button without an accessible name.
- [x] 4.4 Implement `TabappV2Client` (GET URL building in a fixed order, `redirect: 'manual'`, envelope unwrapping, `ApiError` mapping with `opaqueredirect` and non-JSON bodies as `unauthenticated`); verify `HttpTestingController` tests cover every error kind.
- [x] 4.5 Implement `formatLevelLabel`; verify unit tests cover the three spec scenarios and the kept acronyms.
- [x] 4.6 Implement `ProjectContext` (projectID from the query string, config resource) and `StoryFlow` (chosen store, step completion, guards); verify tests cover a missing projectID, a loaded config, and the guard sending `/uplift` back to `/store` with no store.
- [x] 4.7 Port the prototype's colour, type and spacing tokens to CSS custom properties in `src/styles.scss`; verify the shell renders with them in the browser.

## 5. App shell

- [x] 5.1 Implement `AppShell` with the top bar, project name and `StepProgress` (current step marked, later steps disabled until reachable); verify component tests for the starting state and the after-store state, plus an axe check.
- [x] 5.2 Implement `AppMessage` states for missing link, project not found and sign-in required, wired to `ApiError`; verify component tests for each app-shell spec scenario.
- [x] 5.3 Implement focus moving to the new step heading on step change; verify a test that continuing from Step 1 focuses the Step 2 heading.

## 6. Step 1 - Choose store

- [x] 6.1 Implement `TerritoryMemory` (per-project key, removal, storage errors ignored); verify unit tests for save, load, other project, removal and a throwing storage.
- [x] 6.2 Implement territory matching and suggestions (prefix suggestions, exact case-insensitive match); verify unit tests for the spec scenarios.
- [x] 6.3 Implement store filtering for full mode (text anywhere in customer, name or number, customer filter, combined); verify unit tests for the spec scenarios.
- [x] 6.4 Implement `TerritoryField` with suggestions and the remember option, and its states (empty, unknown code, remembered but invalid); verify component tests through the DOM with the fake client.
- [x] 6.5 Implement `StoreCard`, the store grid and `SelectedStoreBar` (customer colour badge with neutral fallback, single selection, keyboard operation, selected state announced, Continue enabled); verify component tests and an axe check.
- [x] 6.6 Implement `StoreStepPage` for full mode with territory, including clearing the selection on territory change and keeping a filtered-out selection; verify page tests with the fake client.
- [x] 6.7 Add the no-territory variant (no territory field, stores listed on load); verify a page test with a "none" territory mode config.
- [x] 6.8 Add search mode (3-character minimum, 300 ms debounce, latest search wins, truncated note, customer filter sent); verify page tests with fake timers and the fake client.
- [x] 6.9 Add per-area errors with "Try again"; verify page tests for a failing then succeeding store request.

## 7. Placeholder and end-to-end check

- [x] 7.1 Implement `StepPlaceholder` for Steps 2 and 3 with the chosen store and "Change store"; verify a test that "Change store" returns to Step 1 with the store still selected.
- [ ] 7.2 Run the app against the staging host for projects 497, 580 and 1414 on a tablet-sized viewport, fix visual issues against the prototype, and check colour contrast in the browser; verify by screenshots attached to the change.
- [ ] 7.3 Run `pnpm test`, `pnpm build` and the PHPUnit suite; verify all pass with no warnings.

## 8. Searchable territory dropdown

- [x] 8.1 Add `@angular/aria` and `@angular/cdk` (same version range as the framework); verify `pnpm build` passes.
- [x] 8.2 Change `suggestTerritories` to contains-matching with starts-with first, test-first; verify unit tests for "rdm" and "23010".
- [x] 8.3 Rebuild `TerritoryField` as an Aria combobox under the input, test-first; verify page DOM tests for the list on click with every code, filtering while typing, arrow keys with Enter and a click choosing a code and loading its stores, Escape closing the list, and "Partial code" against "Unknown code".
- [ ] 8.4 Check Step 1 in the browser at tablet width and run axe with the list open; verify no violations, and that the list sits under the field and scrolls.
- [x] 8.5 Run `pnpm test` and `pnpm build`; verify all pass with no warnings.
- [x] 8.6 Make "Remember this territory on this tablet" off by default (shown on when a code is remembered for the project), test-first; verify page tests for the first visit, a code not remembered by default, and a remembered code with the option on.

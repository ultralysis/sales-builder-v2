# AGENTS.md

## Project
- Sales Builder v2 is the Angular rebuild of the Ultralysis Sales Builder frontend.
- The target experience is the Store Story Builder prototype at `docs/prototype/story-builder-prototype.html`.
- The legacy app lives in the sibling repo `../sales-builder` (AngularJS 1.x), and its backend is `../comphp` (PHP, `comphp/classes/tabapp/SalesBuilder*Page.php`).
- Stack: Angular 22 (standalone, zoneless), TypeScript strict mode, SCSS, Vitest, pnpm.
- Commands: `pnpm start` (dev server), `pnpm test` (Vitest), `pnpm build` (production build).
- The `angular-cli` MCP server is configured in `.mcp.json` (Claude Code) and `opencode.json` (OpenCode).
  Use it for Angular docs lookups, best practices, and examples before guessing at APIs.

## General Guidelines
- Never use the em dash. Use plain dash "-" instead.
- When writing commit messages, never auto-add your agent name as co-author.
- Avoid contrastive sentence patterns like "This is not X, this is Y". Prefer direct positive phrasing that states the intended point without that setup.
- Never manually modify CHANGELOG.md files or any files marked as auto-generated.
- Ask clarifying questions to better understand the intent in the planning phase. Do not prematurely complete your assignment.
- When writing or substantially editing long Markdown files, put each full sentence on its own line. Preserve normal Markdown structure, but avoid wrapping multiple sentences onto one physical line.
- When making technical decisions, prefer quality, simplicity, robustness, scalability, and long-term maintainability. Do not give much weight to development cost.
- When doing bug fixes, start by reproducing the bug in an end-to-end setting as closely aligned with real user behavior as possible. This helps ensure the actual problem is fixed.
- When end-to-end testing a product, be picky about the UI and fix obvious visual issues discovered along the way.
- Apply the same high standard to engineering hygiene: lint, test failures, and test flakiness should be addressed when encountered, even if they are not the main task.

## Spec-Driven Development (OpenSpec)
- For product/feature work, bug fixes that change behavior, and other non-trivial changes, follow the OpenSpec SDD workflow.
- Do not jump straight to implementation code.
- Use the matching OpenSpec skill (or `/opsx:*` command) for each step rather than inventing a parallel process.
- Default step order:
  1. **Explore** (optional) - clarify intent and investigate the codebase (`openspec-explore` / `/opsx:explore`)
  2. **Propose** - create the change and artifacts: proposal, specs, design, tasks (`openspec-propose` / `/opsx:propose`)
  3. **Apply** - implement only from the approved change tasks (`openspec-apply-change` / `/opsx:apply`), using TDD as below
  4. **Update** - revise planning artifacts when requirements or design shift (`openspec-update-change` / `/opsx:update`)
  5. **Sync / Archive** - sync delta specs if needed, then archive the completed change (`openspec-sync-specs` / `/opsx:sync`, `openspec-archive-change` / `/opsx:archive`)
- Do not implement until apply-required artifacts are complete (per `openspec status`).
- Keep exploring/updating planning artifacts when decisions change mid-flight; do not silently drift from the change docs.
- Exceptions: pure docs/typos, trivial one-line fixes, or when the user explicitly asks to skip OpenSpec.

## Test-Driven Development
- During Apply (and any implementation work), follow TDD by reading and applying the `/tdd` skill at `.claude/skills/tdd/SKILL.md` (including its linked `tests.md` and `mocking.md` as needed).
- Do not invent a parallel TDD process.
- Confirm seams with the user before writing tests, as required by that skill.
- Derive the behaviors under test from the OpenSpec change artifacts (specs and tasks).
- Exceptions: pure docs/typos, or when the user explicitly asks to skip TDD.

## Angular and TypeScript

You are an expert in TypeScript, Angular, and scalable web application development.
You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

### TypeScript Best Practices
- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

### Angular Best Practices
- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

### Accessibility Requirements
- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components
- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

### State Management
- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

### Templates
- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

### Services
- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

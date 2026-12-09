# Project plan: ts-obsidian-log

> **Status:** Milestones M1-M7 are done. Version 2.2.0 was released on
> 2026-12-09 (GitHub release `2.2.0`, published to npm). No issues are
> open.

## Goal

Bring the published library `ts-obsidian-log` (npm, currently 1.0.2) up to the
current project conventions, fix the issues found in the analysis
(`docs/analyse.md`), and release version 2.0.0.

Reached with 2.0.0 on 2026-12-07. Milestones M6 and M7 followed from the
reviews of 2026-12-08 and were released as 2.1.0 and 2.2.0.

## Terms

| Term | Meaning |
| --- | --- |
| `Log` | The public logger class; a singleton exported from `src/lib/index.ts` |
| Log level | One of `none`, `error`, `warn`, `info`, `log`, `debug` (`LogLevel` in `src/lib/types.ts`), from least to most verbose; decides which console output appears |
| Notice level | Level passed to `Log.notice()`; additionally includes `success` (`NoticeLevel`) |
| Notice | A user-facing Obsidian `Notice`, optionally colored through the CSS classes `notice-error`, `notice-warn`, `notice-info` and `notice-success` |
| Debug warning | A one-time console warning that debug output is active |
| Consuming plugin | An Obsidian plugin that imports this library; its Rollup build bundles the library into its `main.js` |
| Analysis point *n* | Numbered finding *n* in `docs/analyse.md` |
| Milestone | A distinct result of this plan; corresponds to one GitHub issue with the label `feature` |

## Decisions

Decided by the developer on 2026-12-07:

- Issues live in the GitHub repository (remote `github`, accessed with `gh`).
  There are no simulated issues and no `docs/agents/issues/` folder.
- All documentation is written in English.
- The project root is an Obsidian vault: `.obsidian/` is committed, workspace
  files are ignored.
- `env.ps1` moved to `.config/`.
- `AGENTS.md` describes the current tooling state; a `typecheck` and a `lint`
  script are goals of this plan.
- Coverage reports move to `build/coverage` (GitHub issue #1).
- Commit and branch rules are suspended until the project has been updated
  and work on the code begins.
  Lifted on 2026-12-08 after release 2.0.0: new work follows issue, branch
  and pull request again (`AGENTS.md` section 7).
- `docs/analyse.md` is a temporary reminder. It is never committed and is
  dissolved into this plan and into issues.
- The fixed, staged test order is intentional and stays (knowledge base,
  note `2. strict software development conventions`, section "Fixed, staged
  test order"). Analysis point 10 is rejected.
- The next release is 2.0.0 (major version), because dependencies and
  project structures will be updated.
- The ROADMAP items "Support for temporarily elevating log level" and
  "Helper for integrating with Obsidian plugin settings UI" are implemented
  by the mutable `LogSettings` object passed to `Log.init()` (README
  section "Changing the log level at runtime"). They stay ticked.
- This project does not use Grunt. Every command it needs runs directly
  and platform-independently as an npm script (`package.json`) or as a
  short command in `.config/env.ps1`.
- The published `index.js` keeps its inline sourcemap, also in production
  builds. The consuming plugin's Rollup build drops it anyway.
- Within 2.0.0, `info` and `debug` swap places in the level order, so it
  becomes the usual `none < error < warn < info < log < debug` (analysis
  point 3). This is a breaking change: the default level `info` no longer
  shows `log` and `debug` output.
- The debug warning bug (analysis point 1) is fixed in `showDebugWarning`,
  not at its call site: its parameter and return value mean "already
  shown", like the `Log.debugWarningShown` field that starts with `false`.
  Field, parameter and return value then share one meaning.
- `NoticeLevel` and `LogLevels` are exported from `src/lib/index.ts`;
  `notice()` loses its `@internal` tag (analysis point 4).
- `peerDependencies.obsidian` becomes `>=1.8.7`, the version that provides
  `Notice.messageEl` (analysis point 8).
- `error()` accepts `unknown` and logs the error right after the plugin
  name. `notice()` also accepts a caught `unknown` value and shows it as an
  error notice; how values that are not a notice level are told apart is
  settled in the story's plan (analysis point 5).
- Error notices stay as they are: the console output contains message and
  stack, the notice shows only the message. Only the README sentence is
  clarified (analysis point 6).
- This package does not ship CSS for the `notice-*` classes. Neither
  Obsidian (as far as known) nor the checked plugins
  (`obsidian-smart-link-decorator`, `obsidian-daily-note-structure`,
  `ts-obsidian-plugin`) define them. The README explains that the consuming
  plugin must define them in its `styles.css` and gives an example
  (analysis point 7).
- A new method `setSettings(settings)` replaces the settings object, with
  the same validation as `init()`. There is no public method to reset the
  singleton (analysis point 2).
- The published `package.json` has no `engines` field. The library needs no
  Node.js at runtime; Node 24 is required only for development, and
  `.config/env.ps1` and the workflows pin it.

Decided by the developer on 2026-12-08, after a code review:

- Console functions captured at module load, the singleton and the mapping
  of `success` to the `debug` level stay. The library is bundled into
  exactly one plugin, and it exists to encapsulate the console calls.
  `success` confirms what is normal and matters only when someone watches
  for it on purpose, so it is debug output. These decisions, the inline
  sourcemap and the behavior for an invalid `loglevel` set after validation
  are recorded in `docs/design-decisions.md` (not in the README).
- `invalid<T>()` is the cross-project answer to passing `null`,
  `undefined` and invalid values in tests without `any`.
- npm security recommendations for publishing are not evaluated by this
  project; it follows them. This belongs to the knowledge base, not to the
  project documentation. Token handling is not published.
- The `engines` decision above stands; no Node.js version matrix and no
  automated dependency updates (dependency versions follow Obsidian).
- #36: `debug`, `log`, `info`, `warn` and `error` become getters that
  return the console function bound to the plugin name (or a function that
  does nothing), so the developer tools show the caller's location. The
  console functions are still captured at module load. Released as 2.1.0,
  not 3.0.0: calls stay the same, and no plugin uses the library yet; the
  CHANGELOG explains the changed types. Console output of `notice()` keeps
  showing the library's line.

Decided by the developer on 2026-12-08, after a senior developer review
(milestone M7):

- Hardening of the release workflow is not a project issue. It is an open
  topic in the knowledge-base note `10.6.02 release.yml`, following the
  decision above that publishing practices are decided there.
- #58: the API documentation is generated in source order (methods before
  getters) with HTML anchors; `NoticeLevel` is written with literals so its
  type is readable in the documentation.
- #65: no child loggers, namespaces, structured logging or log files; the
  library wraps the console functions and is not a logging framework
  (`docs/design-decisions.md`, README section "What This Package Is Not").
- #61: ESLint checks the code style, Prettier is not used; no
  `no-multi-spaces`, because the code is aligned like a table on purpose.
  Issue #80 aligns import blocks with the local rule
  `local/align-imports` (`docs/design-decisions.md`).
- #60: rejected as against the design (won't fix): no reset of the `Log`
  singleton for tests (README sections "Initialization" and "Testing
  plugins that use ts-obsidian-log").

Decided by the developer on 2026-12-09:

- #62: versioning policy in the README (section "Versioning"); method ↔
  getter and raising the `obsidian` minimum are major, in doubt a change is
  major. The getters of 2.1.0 stay a justified exception
  (`docs/design-decisions.md`).
- #79: VS Code applies the ESLint fixes on save (`.vscode/settings.json`);
  temporary files go to `src/tmp/`, which git and ESLint ignore, because
  type-aware rules fail for files outside the tsconfig
  (`docs/design-decisions.md`).

## Architecture

- TypeScript library, not an Obsidian plugin. Consuming plugins import it from
  npm, and their Rollup build bundles it into their `main.js`.
- Build: Rollup (`.config/rollup/rollup.config.mjs`) produces
  `build/lib/index.js` (ES module); `rollup-plugin-dts` produces
  `build/lib/index.d.ts`, using `.config/tsc/tsconfig.build.json`
  (`stripInternal` is enabled). No build results live in the project root.
  `index.js` starts with a banner (name, version, license, repository; kept
  by terser) and keeps an inline sourcemap with the sources, whose paths
  `.config/rollup/sourcemap.mjs` keeps inside the package (#58, #69).
- Distribution: `npm run dist` extracts the package from `build/` into
  `dist/` (`.config/dist/extract.mjs`, driven by `files` in `package.json`):
  `lib/`, `docs/` (HTML, shipped but not part of the interface), the
  documentation files and a `package.json` without `devDependencies`,
  `scripts` and `private`. `npm run package` packs `dist/` into a `.tgz` in
  `dist/`; the root `package.json` is `private`.
- Package test: `npm run test:package` (`.config/package-test/`, #56) runs
  publint on `dist/`, installs the `.tgz` in a temporary consumer project,
  checks its types with `moduleResolution` `bundler` and `node16` and runs
  the library with an `obsidian` stub.
- Lint: ESLint (`.config/eslint/eslint.config.mjs`) checks `src/` and
  `.config/`, including the code style and the local rule
  `local/align-imports` (`.config/eslint/align-imports.mjs`, #80).
  `.vscode/settings.json` applies the fixes on save; `src/tmp/` holds
  temporary files and is ignored by git and ESLint (#79).
- API documentation: TypeDoc (`.config/typedoc/typedoc.json`, `npm run
  docs:api`) writes Markdown to `docs/API/API.md` (committed) and HTML to
  `build/docs/`; the plugin `.config/typedoc/navigation.mjs` adds the
  navigation lines. `.config/tsc/tsdoc.json` declares the custom tag
  `@issues`, which TypeDoc leaves out (#71).
- TypeScript: `.config/tsc/tsconfig.json` is the base configuration;
  `src/tsconfig.json` extends it (with `noEmit`), so editors pick up the
  settings for all files in `src/`.
- `obsidian` is a peer dependency (`>=1.8.7`) and is never bundled.
- Sources in `src/lib/`:
  - `index.ts`: public exports (`Log`, `LogLevels`, and the types
    `LogLevel`, `LogSettings`, `NoticeLevel`)
  - `log.ts`: the `Log` singleton and its public methods
  - `log.internal.ts`: internal pure helpers (plugin name, level checks
    and validation, error description, notice duration, settings
    validation, debug warning)
  - `types.ts`: level constants and types
- Tests: Vitest (`.config/vitest/vitest.config.ts`) in `src/test/`, with an Obsidian
  mock in `src/test/__mocks__/obsidian.ts` (`Plugin`, and `Notice`, which
  records its instances with their constructor arguments in
  `Notice.instances`). The Vitest alias maps `obsidian` to this mock, so
  tests use no `vi.mock("obsidian")`. The tests run in an intentional,
  staged order: preconditions, module loading, imports, exports, `null` /
  `undefined` parameter checks, then functional tests.
  `src/test/00.00.sequence.of.test.ts` is the only file Vitest discovers and
  imports the numbered test files in this order (knowledge base, note
  `2. strict software development conventions`, section "Fixed, staged test
  order").
- Workflows follow the knowledge-base note `10.6 github actions (ci and
  release)`:
  - `.github/workflows/ci.yml` runs lint, type check, tests with coverage
    and build, then `npm run test:package`, on every push and pull request,
    and uploads the coverage to Codecov.
  - `.github/workflows/release.yml` publishes to npm when a GitHub release
    is published. It first checks that the release tag matches the version
    in `package.json` and that this version is not on npm yet, then repeats
    lint, type check and tests, runs `npm run dist` and
    `npm run test:package`, and publishes with `npm publish ./dist`. It
    has no `workflow_dispatch`.

## Milestones

- [x] **M1 Project structure and documentation** (analysis points 13-15)
  - Feature issue: #2
  - #5 Add agent documentation: `AGENTS.md`, `AI.md`, `docs/agents/`
    (project plan, lessons learned)
  - #6 Update README: remove the placeholder `<your-package-name>`, update
    the outdated project structure section, align the navigation lines with
    the other projects
  - #7 Correct ROADMAP: the ticked items are implemented by the mutable
    `LogSettings` object; document this in the README and link it from
    the ROADMAP
  - #8 Update `.config/env.ps1`: `push` targets `gitlab` although the only
    remote is `github`; `outdated` calls `grunt`, which is not installed;
    check the Node version
- [x] **M2 Tooling** (analysis points 9, 12)
  - Feature issue: #3
  - #13 Update devDependencies to the versions used in
    `ts-notes-tracking-diagram`; add the missing `jsdom` (used as the Vitest
    environment, but not declared); decide whether `prettier` and
    `prettier-plugin-align` stay; move the files in `.config/` into one
    subfolder per tool (`tsc/`, `vitest/`, `rollup/`) and align their
    contents
  - #9 Add typecheck script and fix type errors: add a `typecheck` script,
    set `moduleResolution` to `"bundler"` in the tsconfig (fits Vitest 4),
    fix the type errors in the tests
  - #10 Add linting (ESLint and markdownlint) like in
    `ts-notes-tracking-diagram`
  - #1 Move coverage reports to `build/coverage`
  - #11 Update CI and release workflows: Node 20 to the current LTS,
    `actions/checkout` v3 to a current version, add a lint step, guard
    against repeated publishing through `workflow_dispatch`; align the CI
    steps with `ts-notes-tracking-diagram` (lint, type check, coverage,
    build)
- [x] **M3 Complete the Obsidian mock** (analysis point 11)
  - Feature issue: #4
  - #12 Export `Notice` from the Obsidian mock, so tests no longer mock it
    individually
- [x] **M4 Bug: debug warning never shown** (analysis point 1)
  - Feature issue: #16
  - #17 Bug: `showDebugWarning` reads its flag as "still to show", but `Log`
    passes "already shown"; change the function to "already shown" (see
    decisions) and add tests that go through `Log.debug` and `Log.notice`
- [x] **M5 API cleanup and release** (analysis points 2, 3, 4, 5, 6, 7, 8)
  - Feature issue: #14
  - #15 Swap `info` and `debug` in the level order (point 3, see decisions)
  - #18 Export `NoticeLevel` and `LogLevels`; remove `@internal` from the
    public `notice()` (point 4)
  - #19 Raise `peerDependencies.obsidian` to `>=1.8.7`, the version that
    provides `Notice.messageEl` (point 8)
  - #20 Accept `unknown` in `error()` and `notice()`; log the error object
    right after the plugin name (point 5)
  - #21 Clarify the README: error output (console with stack, notice with
    message only) and the `notice-*` CSS classes the consuming plugin must
    define (points 6, 7)
  - #22 Add `setSettings(settings)` to replace the settings object (point 2)
  - Update CHANGELOG and README, then release through the GitHub release
    workflow, after the release checks referenced in `AGENTS.md` section 3
- [x] **M6 Follow-ups from the code review of 2026-12-08** (see decisions)
  - Feature issue: #35
  - #36 Preserve the caller's location in console output (possibly 3.0.0)
  - #37 Record the design decisions in `docs/design-decisions.md`
  - #38 Declare the `Log` singleton field as possibly undefined
  - #39 Bug: put the `types` condition first in `exports`
  - #40 Clean up the console spies and private access in the init tests
  - #41 Install dependencies with `npm ci` in the workflows
  - #44 Enable the additional strict compiler options from the knowledge base
- [x] **M7 Quality improvements** (senior developer review of 2026-12-08)
  - Feature issue: #55
  - #56 Test the packed package as a consumer
  - #57 Lint the scripts in `.config/`
  - #58 Clean up outdated and repetitive code comments
  - #59 Document esbuild and testing of consuming plugins in the README
  - #60 Testability of the `Log` singleton for consuming plugins
  - #61 Enforce a consistent code style
  - #62 Define a semantic versioning policy
  - #63 Remove unneeded devDependencies
  - #64 Notice options from the ROADMAP
  - #65 Child loggers or namespaces
  - #69 Bug: the inline sourcemap points to sources outside the package
  - #70 Add the Obsidian badge to the README
  - #71 Add file and function documentation headers as defined in the knowledge base

## Open questions

- None at the moment. (Analysis point 7, the `notice-*` CSS classes, was
  resolved on 2026-12-07; see decisions.)

## Progress log

- 2026-12-07 – M1 – done – `env.ps1` moved to `.config/`
- 2026-12-07 – M1 – done – Project root set up as Obsidian vault (commit 713b0ad)
- 2026-12-07 – M2 – created – GitHub issue #1 (coverage reports to `build/coverage`)
- 2026-12-07 – M1 – done – `AGENTS.md` created
- 2026-12-07 – M1 – draft – `AI.md`, `docs/agents/lessons-learned.md` and `docs/agents/project-plan.md` created
- 2026-12-07 – M1–M3 – agreed – feature issues #2, #3, #4 with stories #5–#12 created; #1 moved under M2
- 2026-12-07 – Analysis point 10 – rejected – staged test order is intentional, documented in the knowledge base
- 2026-12-07 – #6 – done – README updated (commit 71889f2)
- 2026-12-07 – #7 – done – runtime log level changes documented in the README, ROADMAP links to them
- 2026-12-07 – #8 – done – `.config/env.ps1`: `push` targets `github`, `outdated` runs `npm outdated`, Node 24 (file is not tracked)
- 2026-12-07 – M1 – done – feature issue #2 closed
- 2026-12-07 – M2 – created – GitHub issue #13 (update devDependencies, add `jsdom`)
- 2026-12-07 – M2 – updated – #13 extended by the `.config/` layout (subfolder per tool)
- 2026-12-07 – #13 – done – devDependencies updated, `jsdom` added, Prettier removed, `.config/` split into `tsc/`, `vitest/`, `rollup/`, `src/tsconfig.json` added
- 2026-12-07 – #11 – partly done – workflows run on Node 24 (needed by `jsdom` 31 from #13); action versions, lint step and publish guard are still open
- 2026-12-07 – #9 – done – `typecheck` script added, `moduleResolution` set to `bundler`, type errors in the tests fixed
- 2026-12-07 – Knowledge base – done – notes `10.6 github actions (ci and release)` (with `10.6.01 ci.yml`, `10.6.02 release.yml`) created; `5. strict project structure conventions` requires both workflows
- 2026-12-07 – #10 – done – ESLint added like in `ts-notes-tracking-diagram` (`lint` and `lint:fix` scripts); markdownlint stays an external tool; `04.01` uses a typed, top-level `Notice` mock; `invalid<T>()` test helper replaces `as any`
- 2026-12-07 – #1 – done – coverage reports go to `build/coverage`; `.gitignore` ignores `build/`; Codecov upload path in `ci.yml` updated
- 2026-12-07 – #11 – done – workflows follow the knowledge-base templates: actions v7, lint and type check steps, release checks tag and npm version, `workflow_dispatch` removed from the release workflow
- 2026-12-07 – M2 – done – feature issue #3 closed
- 2026-12-07 – #12 – done – `Notice` exported from the Obsidian mock; all `vi.mock("obsidian")` calls removed from the tests
- 2026-12-07 – M3 – done – feature issue #4 closed
- 2026-12-07 – Analysis point 3 – decided – `info` and `debug` swap places in the level order (breaking change in 2.0.0)
- 2026-12-07 – M5 – created – feature issue #14 with story #15 (level order)
- 2026-12-07 – #15 – done – level order is `none < error < warn < info < log < debug` (commit e49e3ea); README, CHANGELOG and `docs/design.loglevels.md` updated
- 2026-12-07 – M4 – created – feature issue #16 with bug #17 (debug warning)
- 2026-12-07 – #17 – done – `showDebugWarning` takes and returns "already shown"; new tests through `Log.debug` and `Log.notice` (commit 633d56a)
- 2026-12-07 – M4 – done – feature issue #16 closed
- 2026-12-07 – Analysis points 2, 4-8 – decided – see decisions; `notice-*` classes checked in three consuming projects, none defines them
- 2026-12-07 – M5 – created – stories #18-#22 under feature issue #14
- 2026-12-07 – #18 – done – `LogLevels` and `NoticeLevel` exported, `@internal` removed from `notice()` and `NoticeLevel`, outdated `LogLevel` doc comment corrected (commit 14113d1)
- 2026-12-07 – #19 – done – peer dependency `obsidian` raised to `>=1.8.7` in `package.json` and `package-lock.json` (commit 38ca1d7)
- 2026-12-07 – #20 – done – `error()` takes `unknown` and logs the error first; `notice()` overload for caught values, non-level values become error notices, `null` counts as no level (commit 9e222e4)
- 2026-12-07 – #21 – done – README: error output (console with stack, notice with message) clarified; new section "Styling notices" with class table and `styles.css` example (commit b819dfc)
- 2026-12-07 – #22 – done – `setSettings(settings)` replaces the settings object, validated like `init()`; `null` and `undefined` give default settings (commit 18f28fe)
- 2026-12-07 – M5 – done – release commit e7e7922 (version 2.0.0, `engines` removed, CHANGELOG dated); GitHub release `2.0.0` published, release workflow published `ts-obsidian-log@2.0.0` to npm (`latest`); feature issue #14 closed
- 2026-12-08 – Decisions – lifted – commit and branch rules apply again; work goes through issue, branch and pull request
- 2026-12-08 – #23 – created – mark API stabilization as done in the ROADMAP
- 2026-12-08 – #23 – done – two API stabilization items ticked in the ROADMAP (Pull Request #24)
- 2026-12-08 – #25 – done – TypeDoc generates `docs/API/API.md` and `build/docs/` (`npm run docs:api`); navigation plugin in `.config/typedoc/`, tests in `src/test/@config/typedoc/` (Pull Request #26)
- 2026-12-08 – #27 – done – build results moved to `dist/lib/` and `dist/`; `package.json` entry points and `files` updated
- 2026-12-08 – #29 – done – build into `build/`, extract the package into `dist/` (`npm run dist`, `.config/dist/`, tests in `src/test/@config/dist/`); release workflow publishes `./dist`; root `package.json` is `private`
- 2026-12-08 – #31 – prepared – release 2.0.1: version raised, `repository`, `homepage` and `bugs` added, CHANGELOG dated
- 2026-12-08 – #31 – done – release 2.0.1 published through the release workflow (`npm publish ./dist`), npm `latest` = 2.0.1
- 2026-12-08 – #33 – done – CHANGELOG.md restructured as defined in the knowledge base: heading, navigation line, introduction, `[Unreleased]` section, releases, navigation line, MD024 comment
- 2026-12-08 – M6 – created – code review; decisions recorded; feature issue #35 with #36–#41 created
- 2026-12-08 – #42 – done – security-relevant strategies removed from `AGENTS.md` and this plan; documented in the knowledge base
- 2026-12-08 – #44 – created – strict compiler options as defined in the knowledge base (note `3. strict coding conventions`), same as `notes-tracking-diagram` #27
- 2026-12-08 – #40 – done – init tests clear the shared console spies instead of restoring them and raise the log level through the settings object instead of the private field (also in `03.02`); German comments translated
- 2026-12-08 – #38 – done – `Log.singleton` declared as `Log | undefined`; `Log.init()` declares its return type `Log`
- 2026-12-08 – #44 – done – strict compiler options from the knowledge base enabled in `.config/tsc/tsconfig.json`; `src/lib/` needed no change; test helper `defined<T>()` added for values typed as possibly `undefined`
- 2026-12-08 – #36 – done – logging methods are getters returning bound console functions; the caller's location is preserved; README and CHANGELOG (`[Unreleased]`, for 2.1.0) updated
- 2026-12-08 – #37 – done – `docs/design-decisions.md` created: the decisions of 2026-12-08, the getters from #36, and that the file is not part of the npm package; sourcemap behavior checked with Rollup
- 2026-12-08 – #39 – done – `"types"` is the first condition in `exports`; checked by `src/test/00.50.package.exports.test.ts`; M6 open: #41
- 2026-12-08 – #41 – done – both workflows install with `npm ci`; knowledge-base notes 10.6, 10.6.01 and 10.6.02 updated
- 2026-12-08 – M6 – done – all stories merged (#36–#41, #44)
- 2026-12-08 – #52 – prepared – release 2.1.0: version raised, CHANGELOG dated, new `[Unreleased]` section
- 2026-12-08 – #52 – done – release 2.1.0 published through the release workflow (first run with `npm ci`), npm `latest` = 2.1.0; package checked: 23 files, `"types"` first in `exports`
- 2026-12-08 – M7 – created – senior developer review (rating 11 of 15); feature issue #55 with stories #56–#65; release hardening moved to the knowledge base
- 2026-12-08 – #58 – done – TSDoc comments of `src/lib/` revised file by file and after a review of the API documentation by a subagent (rating 11 of 15); TypeDoc: source order, `groupOrder`, HTML anchors, parameter types, version; Rollup banner kept by terser
- 2026-12-08 – #57 – done – ESLint also lints `.config/`: `.mjs` scripts with the Node.js globals (new devDependency `globals`), `.ts` and `.d.mts` files with `tseslint.configs.recommended` (no type information); no findings beyond the missing globals
- 2026-12-08 – #59 – done – README: esbuild examples (bundling, `__PLUGIN_NAME__`), section on testing consuming plugins (verified in a consumer project in the scratchpad: without `server.deps.inline` Vitest fails with `Cannot find package 'obsidian'`), corrections from the API review (A13), logger called `logger`; finding: the shipped inline sourcemap points to `../../src/lib/*.ts` outside the package, which Vite reports as a warning in consuming tests
- 2026-12-08 – M7 – updated – #69 (sourcemap bug), #70 (Obsidian badge) and #71 (documentation headers) added; knowledge base: badge 3 may be jsdoc or TypeDoc, badge 8 only with `obsidian` in `package.json`; Vitest inline libraries, consumer instructions, API doc comments, linting `.config/` recorded; new note `10.7 typedoc (api documentation)`
- 2026-12-08 – #70 – done – Obsidian badge (`>=1.8.7`) added to the README
- 2026-12-08 – #69 – done – the inline sourcemap contains the sources and paths inside the package (`.config/rollup/sourcemap.mjs`, test `00.03`); Vite warns no more in the consumer project; design decision 6 updated; `index.js` about 53 KB
- 2026-12-08 – #56 – done – `npm run test:package` (`.config/package-test/`, test `00.04`): publint on `dist/`, then a temporary consumer project installs the `.tgz`, checks the types with `moduleResolution` `bundler` and `node16` and runs the library with an `obsidian` stub (banner, inline sourcemap); runs in CI and before publishing; negative proof with a missing banner and `types` second in `exports`
- 2026-12-08 – #71 – done – documentation headers after the pattern of `grunt-call-npm`: path, description and `@module` in the doc comment; issues, copyright, license and contributors after `*//*` in a plain comment, so they stay out of the API documentation; the custom tag `@issues` at the end of each doc comment (`.config/tsc/tsdoc.json`, `excludeTags`; design decision in `docs/design-decisions.md`); test names end with `(#nn)` or `(initial implementation)` for code from before issues were tracked
- 2026-12-08 – #65 – done – rejected: no child loggers or namespaces, no structured logging, no log files; the library wraps the console functions and is not a logging framework; README section "What This Package Is Not", ROADMAP non-goals, design decision in `docs/design-decisions.md`
- 2026-12-08 – #63 – done – removed `@rollup/plugin-commonjs` and `@rollup/plugin-node-resolve` (build output byte-identical), `@vitest/ui` with the script `test:ui`, and `jsdom` (tests run in the `node` environment, 161 tests, coverage 100 %); `tslib` stays as a peer dependency of `@rollup/plugin-typescript`, `eslint-config-prettier` belongs to #61
- 2026-12-08 – #61 – done – ESLint checks the code style: `import-x/order` (platform, third-party, project) and `@stylistic` (semi, double quotes, trailing spaces, space-unary-ops); `eslint-config-prettier` removed; no `no-multi-spaces` because the code is aligned like a table on purpose; all import blocks aligned; build output identical; merged with Pull Request #78
- 2026-12-08 – #80 – done – local ESLint rule `local/align-imports` (`.config/eslint/align-imports.mjs`, test `00.05`): aligns import blocks like a table, autofix via `lint:fix`, check via `lint`; unsupported forms (namespace, default plus named, alias, inline `type`, attributes, comments, missing semicolon, code on the same line) leave their block unchanged; no diff on the existing code; 200 tests, coverage 100 %; merged with Pull Request #81
- 2026-12-08 – #60 – rejected – against the design (won't fix): a plugin never re-initializes its own `Log` singleton, a second `Log.init()` is a silent no-op, and a plugin's tests do not test this library; README explains this in "Initialization" and "Testing plugins that use ts-obsidian-log"
- 2026-12-09 – #64 – done – `LogSettings.noticeduration` (validated at every Notice by `resolveNoticeDuration()`, invalid values ignored, `number | undefined` because of `exactOptionalPropertyTypes`); source line of `notice()`: checked in the test vault `development` (Obsidian 1.15.1), Obsidian strips inline sourcemaps unless `main.js` ends with `/* nosourcemap */`, then the ignore list of the developer tools shows the caller's line (Rollup and esbuild); README section and design decision; 213 tests, coverage 100 %; merged with Pull Request #83
- 2026-12-09 – #62 – done – versioning policy in the README (section `Versioning`: public interface, major/minor/patch, method ↔ getter and raising the `obsidian` minimum are major, in doubt major); ROADMAP item 1 done; design decision on 2.1.0 amended; the general rule for choosing a release version is in the knowledge-base note `2. strict software development conventions` (section `Versioning of releases`); next release: 2.2.0 (`noticeduration`); merged with Pull Request #84
- 2026-12-09 – M7 – done – all sub-issues of feature issue #55 closed, #55 closed; #79 (fix on save) is a separate story outside M7; next: release 2.2.0
- 2026-12-09 – #79 – done – `.vscode/settings.json` (fix on save with `source.fixAll.eslint`, `eslint.options.overrideConfigFile`, `formatOnSave` off; no `workingDirectories` needed, no workspace file entry because the settings are resource-scoped); `/src/tmp/` in `.gitignore` and ESLint `ignores`; checked by the user with the project opened on its own and in the multi-root workspace (all fixes incl. import alignment, `git diff` empty); design decision, AGENTS.md, knowledge-base note 10.11 updated; merged with Pull Request #85
- 2026-12-09 – #86 – prepared – release 2.2.0 (minor by the README policy: new optional field `noticeduration`; exports, `exports` and the `obsidian` peer range unchanged): version raised, CHANGELOG dated, new `[Unreleased]` section, `docs/API/API.md` regenerated; `test:package` passed
- 2026-12-09 – #86 – done – release 2.2.0 published through the release workflow (merged with Pull Request #87, GitHub release `2.2.0`), npm `latest` = 2.2.0; package checked: 23 files, banner and `noticeduration` in `index.d.ts`; tarball available after about 30 s
- 2026-12-09 – #88 – done – project plan brought up to date: status, goal reached, M7 ticked, architecture (package test, ESLint and local rule, banner, sourcemap plugin, `tsdoc.json`, fix on save, `src/tmp/`, `log.internal.ts`, Notice mock, workflows), decisions of 2026-12-08 and 2026-12-09 (#60, #61, #62, #65, #79)

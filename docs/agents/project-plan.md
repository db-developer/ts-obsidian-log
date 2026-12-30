# Project plan: ts-obsidian-log

> **Status:** Milestones M1-M8 are done. Version 2.3.0 was released on
> 2026-12-09 (GitHub release `2.3.0`, published to npm).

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
- The published `index.js` keeps its inline sourcemap
  (`docs/design-decisions.md`, "The published `index.js` keeps its inline
  sourcemap").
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
- #36: the logging methods become getters, released as 2.1.0
  (`docs/design-decisions.md`, "Logging functions are getters that return
  bound console functions").

Decided by the developer on 2026-12-08, after a senior developer review
(milestone M7):

- Hardening of the release workflow is not a project issue. It is an open
  topic in the knowledge-base note `10.6.02 release.yml`, following the
  decision above that publishing practices are decided there.
- #58: the API documentation is generated in source order (methods before
  getters) with HTML anchors; `NoticeLevel` is written with literals so its
  type is readable in the documentation.
- #65: `docs/design-decisions.md`, "No child loggers, namespaces,
  structured logging or log files".
- #61, #80: `docs/design-decisions.md`, "Code style is checked by ESLint,
  not formatted by Prettier" and "Import blocks are aligned by a local
  ESLint rule".
- #60: rejected as against the design (won't fix): no reset of the `Log`
  singleton for tests (README sections "Initialization" and "Testing
  plugins that use ts-obsidian-log").

Decided by the developer on 2026-12-09:

- #62: versioning policy in the README (section "Versioning"); method ↔
  getter and raising the `obsidian` minimum are major, in doubt a change is
  major. The getters of 2.1.0 stay a justified exception
  (`docs/design-decisions.md`).
- #79: `docs/design-decisions.md`, "ESLint fixes are applied on save in
  VS Code".
- Issue #101: `docs/design-decisions.md`, "`notice()` has no separate
  method for caught values" (the constant `NoticeLevels` and a convention
  in the README instead; next release 2.3.0).
- M9 (feature issue #120): no release for documentation alone; the
  troubleshooting notes go into their own file `docs/troubleshooting.md`;
  the verified Rollup configuration also becomes a template in the
  knowledge base.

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
    lint, type check and tests and runs `npm run test:package`, which
    builds, packs and tests the package. A second job installs no
    dependencies and publishes exactly the tested file. It has no
    `workflow_dispatch`.

## Milestones

The stories of each milestone are the sub-issues of its feature issue on
GitHub.

- [x] **M1 Project structure and documentation** (analysis points 13-15) –
  feature issue #2
- [x] **M2 Tooling** (analysis points 9, 12) – feature issue #3
- [x] **M3 Complete the Obsidian mock** (analysis point 11) – feature issue #4
- [x] **M4 Bug: debug warning never shown** (analysis point 1) – feature issue #16
- [x] **M5 API cleanup and release 2.0.0** (analysis points 2-8) – feature
  issue #14
- [x] **M6 Follow-ups from the code review of 2026-12-08** – feature
  issue #35
- [x] **M7 Quality improvements** (senior developer review of 2026-12-08) –
  feature issue #55
- [x] **M8 Follow-ups from the senior developer review of 2026-12-09** –
  feature issue #94
- [ ] **M9 Bundling documentation** (ROADMAP item 2: Rollup configuration,
  troubleshooting) – feature issue #120

## Open questions

- None at the moment. (Analysis point 7, the `notice-*` CSS classes, was
  resolved on 2026-12-07; see decisions.)

## Progress log

- 2026-12-07 – M1 – done – `env.ps1` moved to `.config/`
- 2026-12-07 – M1 – done – Project root set up as Obsidian vault (commit 713b0ad)
- 2026-12-07 – M1 – done – `AGENTS.md` created
- 2026-12-07 – M1 – draft – `AI.md`, `docs/agents/lessons-learned.md` and `docs/agents/project-plan.md` created
- 2026-12-07 – Analysis point 10 – rejected – staged test order is intentional, documented in the knowledge base
- 2026-12-07 – Knowledge base – done – notes `10.6 github actions (ci and release)` (with `10.6.01 ci.yml`, `10.6.02 release.yml`) created; `5. strict project structure conventions` requires both workflows
- 2026-12-07 – Analysis point 3 – decided – `info` and `debug` swap places in the level order (breaking change in 2.0.0)
- 2026-12-07 – Analysis points 2, 4-8 – decided – see decisions; `notice-*` classes checked in three consuming projects, none defines them
- 2026-12-08 – Decisions – lifted – commit and branch rules apply again; work goes through issue, branch and pull request
- 2026-12-08 – M6 – created – code review; decisions recorded; feature issue #35 with #36–#41 created
- 2026-12-08 – M7 – created – senior developer review (rating 11 of 15); feature issue #55 with stories #56–#65; release hardening moved to the knowledge base
- 2026-12-08 – #59 – done – README: esbuild examples (bundling, `__PLUGIN_NAME__`), section on testing consuming plugins (verified in a consumer project in the scratchpad: without `server.deps.inline` Vitest fails with `Cannot find package 'obsidian'`), corrections from the API review (A13), logger called `logger`; finding: the shipped inline sourcemap points to `../../src/lib/*.ts` outside the package, which Vite reports as a warning in consuming tests
- 2026-12-08 – M7 – updated – #69 (sourcemap bug), #70 (Obsidian badge) and #71 (documentation headers) added; knowledge base: badge 3 may be jsdoc or TypeDoc, badge 8 only with `obsidian` in `package.json`; Vitest inline libraries, consumer instructions, API doc comments, linting `.config/` recorded; new note `10.7 typedoc (api documentation)`
- 2026-12-08 – #65 – done – rejected: no child loggers or namespaces, no structured logging, no log files; the library wraps the console functions and is not a logging framework; README section "What This Package Is Not", ROADMAP non-goals, design decision in `docs/design-decisions.md`
- 2026-12-08 – #60 – rejected – against the design (won't fix): a plugin never re-initializes its own `Log` singleton, a second `Log.init()` is a silent no-op, and a plugin's tests do not test this library; README explains this in "Initialization" and "Testing plugins that use ts-obsidian-log"
- 2026-12-09 – #62 – done – versioning policy in the README (section `Versioning`: public interface, major/minor/patch, method ↔ getter and raising the `obsidian` minimum are major, in doubt major); ROADMAP item 1 done; design decision on 2.1.0 amended; the general rule for choosing a release version is in the knowledge-base note `2. strict software development conventions` (section `Versioning of releases`); next release: 2.2.0 (`noticeduration`); merged with Pull Request #84
- 2026-12-09 – Knowledge base – done – note `2. strict software development conventions`: new section `Issues at a provider or simulated` (with issues at a provider, the plan lists milestones without stories and logs only what the provider does not record; decisions in `docs/design-decisions.md` appear only as references); note `5. strict project structure conventions` updated
- 2026-12-09 – Plan – trimmed – one-time exception to "append only", approved by the developer (#90): entries that only recorded a status removed, milestone story lists removed, decisions recorded in `docs/design-decisions.md` shortened to references; the removed text stays in the git history
- 2026-12-09 – Knowledge base – done – lessons learned of all projects live in `99. project specific/<project name>/lessons-learned.md` (note `5. strict project structure conventions`, section `Project folder in the knowledge base`; folder note with `aliases`, `organisation`, `systempath`, `gitremote`, `version`, `tags`); agents may write only in the folder of their project; `AGENTS.md` template and the session start hook updated; this project's note moved there (#92)
- 2026-12-09 – M8 – created – senior developer review (rating 13 of 15); breakdown approved by the developer in the session, feature issue #94 with sub-issues #95–#101; finding "separate error method for `notice()`" rejected (#101); knowledge base: `99. project specific/ts-obsidian-log/tools.md` lists the project's tools as candidates for a shared npm library
- 2026-12-09 – M8 – decided – release 2.3.0 only after all stories of M8 are merged (developer's decision after #95)
- 2026-12-09 – Knowledge base – done – rule for scripted edits (local shell first, then existing tools, never perl; a missing tool in the project's language in `.config/<tool>/` with tests): note `3. strict coding conventions`, section `Scripted edits`, and the template `File Templates/AGENTS.md`, approved by the developer; `tools.md` lists the new bulk edit tool (#107)
- 2026-12-09 – Knowledge base – done – note `3. strict coding conventions` translated to English without loss of content and made markdownlint-clean, requested by the developer
- 2026-12-09 – Documentation – done – lessons-learned entry format in `AGENTS.md` with a blank line below the heading (MD022), as in the template `File Templates/AGENTS.md`; note `4. strict documentation conventions`, section `Markdown Linting`: examples in fenced code blocks are not linted and must be written lint-clean, approved by the developer (#102)
- 2026-12-09 – #98 – done – `resolvePluginName()` treats an empty injected `__PLUGIN_NAME__` as not provided and falls back to `"unknown-plugin"`; three new tests in `01.01`; doc comments of `resolvePluginName()` and `Log.init()`, README resolution order and `CHANGELOG.md` updated
- 2026-12-09 – #111 – done – issue list in the header of `01.01.log.internal.test.ts` sorted again: #98 had been inserted after #64 instead of between #96 and #100
- 2026-12-09 – #99 – done – private method `logger()` of `Log` renamed to `logAtLevel()` (name chosen by the developer), so it no longer reads like the instance `logger` of the README examples; no behavior change, no new tests (the `notice()` tests cover both calls), no changelog entry (private members are not part of the public interface)
- 2026-12-09 – #97 – done – peer type check `npm run typecheck:peer` (`.config/peer-typecheck/`, tests in `src/test/@config/peer-typecheck/`): reads the minimum version from `peerDependencies.obsidian`, installs it into a temporary folder and type-checks `src/lib/` against it; passes against 1.8.7, fails with TS2305 for an API newer than 1.8.7 (checked with a temporary probe file); new step in `ci.yml` and `release.yml`, changes to `.config/`, `.github/` and `package.json` approved by the developer
- 2026-12-09 – #97 – knowledge base – new note `10.200.06 Minimum Obsidian version check` (Obsidian libraries and plugins type-check against the declared minimum version in CI and release; our convention), linked from `10.200 Creating Obsidian Plugins` and `10.6.01 ci.yml`; `tools.md` section `Peer type check`; approved by the developer
- 2026-12-09 – M8 – done – all stories of feature issue #94 merged (#95–#101, #107); #94 closed; next: release 2.3.0 after the release checks and the developer's confirmation
- 2026-12-09 – Release 2.3.0 – prepared – release checks passed (lint, type check, peer type check against 1.8.7, 275 tests, package test, 2.3.0 not on npm, CI on master green); version 2.3.0 (minor: new export `NoticeLevels`) and the npm token confirmed by the developer; `package.json`, `package-lock.json`, `CHANGELOG.md` `[2.3.0] - 2026-12-09`, `docs/API/API.md`; ROADMAP item "usage examples" ticked, Rollup and troubleshooting items stay open (#116)
- 2026-12-09 – Release 2.3.0 – done – GitHub release `2.3.0` published (approved by the developer), release workflow green including the peer type check and the package test, `ts-obsidian-log@2.3.0` published to npm with the tag `latest`; `version` in the knowledge-base folder note set to 2.3.0 (#118)
- 2026-12-09 – M9 – planned – breakdown of the two open ROADMAP items approved by the developer; feature issue #120 with three stories; decisions: no release for documentation alone, `docs/troubleshooting.md` as its own file, Rollup template in the knowledge base

# Changelog

[BOTTOM](#100---2026-01-01) [API](docs/API/API.md) [LICENSE](LICENSE) [ROADMAP](ROADMAP.md) [README](README.md)

All notable changes to this project will be documented in this file.

## [Unreleased] - \<date\>

### Added

- No additions yet

### Changed

- `README.md`, `ROADMAP.md`, `AI.md` and the API documentation no longer link
  to `AGENTS.md`, which is no longer part of the repository (#136).
- README: the badge shows Obsidian 1.14.4, the version the library is
  developed with (#138).

### Fixed

- No fixes yet

## [2.3.0] - 2026-12-09

### Added

- `NoticeLevels`: all levels of `notice()` as constants (`ERROR`, `WARN`,
  `INFO`, `LOG`, `DEBUG`, `SUCCESS`), like `LogLevels`. A mistyped member
  does not compile, unlike a mistyped free string (#101).
- README: new section "Choosing the level of a notice": always pass a
  level as a member of `NoticeLevels`, never as a free string; a separate
  method for caught values was rejected (`docs/design-decisions.md`) (#101).

### Changed

- README and API documentation: the examples of `notice()` pass levels as
  members of `NoticeLevels` (#101).
- ROADMAP: usage examples for common Obsidian plugin patterns are done
  (README, 2.2.0 and 2.3.0) (#116).

### Fixed

- The one-time debug warning uses the `console.warn` captured when the
  library loads, like every other output; before, it used the live
  `console.warn`, so a later replacement of the console received it (#95).
- An empty plugin name injected at build time (`__PLUGIN_NAME__`) falls
  back to `"unknown-plugin"`, like an empty argument of `Log.init()`;
  before, every console output had an empty prefix (#98).

## [2.2.0] - 2026-12-09

### Added

- `LogSettings.noticeduration`: how long a Notice of `notice()` stays
  visible, in milliseconds; `0` keeps it until the user dismisses it.
  Optional; without it, or with an invalid value, Obsidian's default
  duration applies. Read at every Notice, like `loglevel` (#64).
- README: how the developer tools show the plugin's line for `notice()`:
  Obsidian keeps a plugin's inline sourcemap only if `main.js` ends with
  `/* nosourcemap */`; then the ignore list skips the library (#64).
- README: new section "Versioning": the public interface of the package
  and which changes are major, minor or patch releases (#62).
- VS Code applies the ESLint fixes when a file is saved
  (`.vscode/settings.json`); temporary files in `src/tmp/` are ignored by
  git and ESLint. The package is unchanged (#79).

### Changed

- README: new section "What This Package Is Not"; child loggers,
  namespaces, structured logging and logging to files are ROADMAP
  non-goals (#65).
- ROADMAP: the per-call opt-out for notices is rejected; a call without a
  notice is a logging call (#65).
- Removed unneeded devDependencies `@rollup/plugin-commonjs`,
  `@rollup/plugin-node-resolve`, `@vitest/ui` (with the script `test:ui`)
  and `jsdom`; the tests run in the `node` environment. The package is
  unchanged (#63).
- ESLint checks the code style: the order of imports (platform, third-party
  libraries, project), semicolons, double quotes, trailing whitespace and
  spaces after unary operators. `eslint-config-prettier` is replaced by
  `eslint-plugin-import-x` and `@stylistic/eslint-plugin`; the code is
  reformatted without content changes. The package is unchanged (#61).
- The local ESLint rule `local/align-imports` checks that import blocks are
  aligned like a table, and `npm run lint:fix` aligns them. The package is
  unchanged (#80).
- README: explains why the `Log` singleton is never initialized again and
  why a plugin's tests do not test this library. A reset method for tests
  is rejected as against the design (#60).
- `index.js` starts with a banner: package name, version, license and
  repository URL (#58).
- Revised TSDoc comments and API documentation (#58):
  - outdated and repeated text removed, missing facts added (one `Log`
    instance per plugin, console functions captured at load, format
    specifiers, behavior after an invalid `loglevel`, mistyped notice
    levels), `@returns` and `@since` on every public member;
  - `docs/API/API.md` shows the package version and an index of the
    exports, lists members in source order with methods before getters,
    shows parameter types in signatures and uses HTML anchors, so its
    in-page links work on GitHub.
- README (#59):
  - esbuild examples for bundling and for `__PLUGIN_NAME__`;
  - new section "Testing plugins that use ts-obsidian-log" (mock
    `obsidian` and inline the library in Vitest, console spies before
    loading, `vi.resetModules()` for a fresh singleton), checked in a
    consumer project;
  - corrections: when the log level is read, the complete `notice()` level
    table, notices without plugin name, the project structure, the API
    badge; the logger is called `logger` throughout.
- README: Obsidian badge with the minimum Obsidian version (#70).

### Fixed

- The inline sourcemap of `index.js` contains the sources, and its source
  paths stay inside the package (`../src/lib/*.ts`). Before, they pointed
  to `../../src/lib/*.ts`, outside the installed package, and tools that
  read the sourcemap (e.g. Vite in a plugin's tests) warned about missing
  or outside sources. `index.js` is larger as a result, about 50 KB instead
  of 10 KB; the bundle of a plugin does not grow (#69).
- README: the `loadSettings()` example no longer shares
  `DEFAULT_SETTINGS.log` through a shallow merge (#58).

## [2.1.0] - 2026-12-08

### Changed

- The developer tools show the caller's file and line for console output,
  not a line of this library. `debug`, `log`, `info`, `warn` and `error`
  are now getters that return the console function bound to the plugin
  name, or a function that does nothing if the level is disabled (#36).
  - Calls stay the same: `log.info("message")`.
  - The level is checked when the getter is read: a stored reference
    (`const info = log.info`) does not follow later changes of the log
    level. A detached reference now works; before, it lost `this`.
  - The one-time debug warning appears at the first read of an enabled
    `log.debug`, before the output.
  - In the type definitions, these members are accessors instead of
    methods. `vi.spyOn(log, "info")` no longer works; spy on the console
    functions instead, created before the library is loaded.
  - Console output of `notice()` still shows a line of this library.

### Fixed

- `"types"` is the first condition in `exports`, as TypeScript requires.
  Before, type resolution worked only because `index.d.ts` lies next to
  `index.js` (#39).

## [2.0.1] - 2026-12-08

### Added

- The package ships the HTML API documentation in `docs/`. It is not part
  of the package's interface; its paths may change in any release (#29).
- The repository contains the API documentation as Markdown in
  `docs/API/API.md`, generated from the code comments with TypeDoc
  (`npm run docs:api`) (#25).
- `repository`, `homepage` and `bugs` in `package.json`, so npm links the
  repository (#31).

### Changed

- Build results moved out of the project root. The package is built in
  `build/` and extracted into `dist/`, which is published: it contains
  `lib/index.js`, `lib/index.d.ts`, the HTML API documentation in `docs/`
  (shipped, but not part of the package's interface) and a `package.json`
  without `devDependencies` and `scripts`. Imports of `ts-obsidian-log` are
  unchanged (#27, #29).
- Revised TSDoc comments in the type declarations (#25).

## [2.0.0] - 2026-12-07

### Added

- `LogLevels` (all log levels, from least to most verbose) and the type
  `NoticeLevel` (the level argument of `notice()`) are exported (#18).
- `setSettings(settings)` replaces the settings object the logger reads its
  log level from, e.g. after a plugin's `loadSettings()` created a new one.
  It validates the object like `Log.init()` (#22).
- `notice()` is no longer marked `@internal`, so it stays in the type
  declarations (#18).

### Changed

- **Breaking:** `error()` logs the error right after the plugin name:
  `console.error(plugin, error, ...data)` instead of
  `console.error(plugin, ...data, error)`. It accepts any value (`unknown`),
  so values caught in a `catch` block need no cast (#20).
- **Breaking:** `notice()` accepts a caught error value of any type. Every
  value that is not a notice level, `undefined` or `null` is shown as an
  error notice; before, such values fell back to an info notice (#20).
- **Breaking:** The peer dependency `obsidian` now requires `>=1.8.7`
  (was `>=1.5.0`), because notices use `Notice.messageEl`, which Obsidian
  provides since 1.8.7 (#19).
- **Breaking:** `info` and `debug` swapped places in the log level order. It
  is now `none < error < warn < info < log < debug`, so `debug` is the most
  verbose level, and the default level `info` no longer shows `log` and
  `debug` output (#15).
- Development tooling (ESLint, type check, Vitest 4, CI and release
  workflows) and the documentation were updated; this does not affect the
  published code (#2, #3, #4).

### Fixed

- README: the console output of an error includes its stack, the notice
  shows only the message; the README no longer suggests otherwise (#21).
- README: the `notice-*` CSS classes only color a notice if the consuming
  plugin defines them in its `styles.css`; the README now says so and gives
  an example (#21).
- The one-time debug warning was never shown. It now appears before the
  first debug output (#17).

## [1.0.2] - 2026-01-02

### Added

- `__PLUGIN_NAME__` - allows rollup to inject a plugin name at build time.
- debugwarning for chromes devtools

### Changed

- Log is a singleton now.

## [1.0.1] - 2026-01-02

### Fixed

- type exports

### Changed

- refactoring of modules
- code test coverage 100% now

## [1.0.0] - 2026-01-01

- Initial version

### Features

- Centralized Log class for Obsidian plugins
- Configurable log levels (none, error, warn, info, log, debug)
- Automatic plugin name prefix for all console output
- Unified handling of console logging and Obsidian Notice messages
- Consistent mapping between notice levels and log levels
- Error-aware logging with automatic error formatting
- Typed public API with exported log-related types
- Zero runtime dependencies, fully bundle-friendly
- Designed for Rollup-based integration into Obsidian plugins
- Comprehensive unit test coverage for all public behavior

[TOP](#changelog) [API](docs/API/API.md) [LICENSE](LICENSE) [ROADMAP](ROADMAP.md) [README](README.md)

<!-- markdownlint-configure-file { "MD024": { "siblings_only": true } } -->

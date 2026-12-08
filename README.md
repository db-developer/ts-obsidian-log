# Obsidian Log Utility

**A small, self-contained logging utility designed for use inside Obsidian plugins.**

[![npm version](https://img.shields.io/npm/v/ts-obsidian-log?color=blue)](https://www.npmjs.com/package/ts-obsidian-log)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![jsdoc](https://img.shields.io/static/v1?label=jsdoc&message=%20api%20&color=blue)](https://jsdoc.app/)
![Build & Test](https://github.com/db-developer/ts-obsidian-log/actions/workflows/ci.yml/badge.svg)
[![codecov](https://codecov.io/gh/db-developer/ts-obsidian-log/branch/master/graph/badge.svg)](https://codecov.io/gh/db-developer/ts-obsidian-log)
[![dependencies](https://img.shields.io/librariesio/release/npm/ts-obsidian-log)](https://libraries.io/npm/ts-obsidian-log)

[\[BOTTOM\]](#project-structure) • [\[AGENTS\]](AGENTS.md) • [\[AI\]](AI.md) • [\[API\]](docs/API/API.md) • [\[CHANGELOG\]](CHANGELOG.md) • [\[LICENSE\]](LICENSE) • [\[ROADMAP\]](ROADMAP.md)

[Motivation](#motivation) • [Features](#features) • [Installation](#installation) • [Usage](#usage) • [Logging](#logging-methods) • [Notices](#notices) • [Log Levels](#log-level-resolution) • [Bundling](#bundling-required) • [Structure](#project-structure) • [Changelog](CHANGELOG.md)

---

This module provides a structured `Log` class and related types to unify console logging
and user-facing notices, while respecting configurable log levels.

The primary design goal is **safe integration into Obsidian plugins via bundling**.
The module is **not intended to be loaded dynamically at runtime**.

---

## Motivation

Obsidian plugins run in a constrained environment:

- External runtime dependencies are discouraged
- `node_modules` are typically not shipped with plugins
- All code should be bundled into the final plugin file

This module is therefore designed to:

- Have **no external runtime dependencies**
- Integrate cleanly with Obsidian’s `Notice` API
- Be **bundled (e.g. via Rollup)** directly into the plugin output
- Provide consistent logging and notice behavior across multiple plugins

---

## Features

- Unified logging interface (`debug`, `info`, `warn`, `error`, `log`)
- Configurable log levels
- Automatic plugin name prefix for console output
- User-facing notices via Obsidian’s `Notice`
- Clear separation between logging severity and notice display
- Fully type-safe (TypeScript)

---

## Installation

This package is intended to be used as a **build-time dependency**.

```bash
pnpm add ts-obsidian-log --save-dev
# or
npm install ts-obsidian-log --save-dev
```

> Important:
> This module must be bundled into your plugin.
> It must not be shipped as an external runtime dependency.

---

## Usage

### Importing

```ts
import { Log, LogLevels } from "ts-obsidian-log";
import type { LogLevel, LogSettings, NoticeLevel } from "ts-obsidian-log";
```

- `LogLevels` holds all log levels, from least to most verbose (`none`,
  `error`, `warn`, `info`, `log`, `debug`).
- `LogLevel` is the type of one of these levels.
- `NoticeLevel` is the type of the level argument of `notice()`: every log
  level except `none`, plus `success`.

### Initialization

```ts
const log = Log.init("my-plugin", {
  loglevel: "info",
});
```

The plugin name is automatically prepended to all console output.

### Changing the log level at runtime

`Log` keeps a reference to the `LogSettings` object passed to `Log.init()`
and reads its `loglevel` on every call. Store this object in your plugin
settings: when the user changes the log level in the settings tab, the new
level takes effect immediately, e.g. for a temporary debug session.

```ts
interface MyPluginSettings {
  log: LogSettings;
}

// onload(), after loadSettings()
this.log = Log.init("my-plugin", this.settings.log);

// settings tab
new Setting(containerEl)
  .setName("Log level")
  .addDropdown((dropdown) => dropdown
    .addOptions(Object.fromEntries(Object.values(LogLevels).map((level) => [level, level])))
    .setValue(this.plugin.settings.log.loglevel)
    .onChange(async (value) => {
      this.plugin.settings.log.loglevel = value as LogLevel;
      await this.plugin.saveSettings();
    }));
```

### Replacing the settings object

`Log` keeps the object it received in `Log.init()`. If your plugin replaces
its settings object later, e.g. in `loadSettings()`, pass the new object to
`setSettings()`; otherwise `Log` keeps reading the old one:

```ts
async loadSettings() {
  const data = await this.loadData();
  // merge log separately: a shallow merge would share DEFAULT_SETTINGS.log
  this.settings = { ...DEFAULT_SETTINGS, ...data,
                    log: { ...DEFAULT_SETTINGS.log, ...data?.log } };
  this.log.setSettings(this.settings.log);
}
```

`setSettings()` validates the object like `Log.init()`: an invalid
`loglevel` is set to `info`, and without settings (`null` or `undefined`)
the default `{ loglevel: "info" }` is used. The plugin name stays the one
from `Log.init()`.

---

## Logging Methods

```ts
log.debug("Debug message");
log.info("Information");
log.warn("Warning");
log.error(new Error("Something went wrong"));
log.log("Neutral log message");
```

Output depends on the configured log level.

The developer tools show the line of your plugin that called `log.info(...)`
as the source of the message, not a line of this library: `debug`, `log`,
`info`, `warn` and `error` are getters that return the console function
bound to the plugin name, or a function that does nothing if the level is
disabled. The level is checked when you read `log.info`, so a stored
reference (`const info = log.info`) does not follow later changes of the
log level; call `log.info(...)` directly.

In tests, spy on the console functions (`vi.spyOn(console, "info")`), and
create the spies before this library is loaded: it captures the console
functions when it is loaded. `vi.spyOn(log, "info")` does not work, because
`info` is a getter.

`error()` accepts any value, so a value caught in a `catch` block can be
passed without a cast. The error comes right after the plugin name, followed
by any additional data:

```ts
try {
  await this.loadSettings();
} catch (e) {
  log.error(e, "Failed to load settings"); // console.error("my-plugin", e, "Failed to load settings")
}
```

⚠️ Note for Debug Output:

Before the **first debug output** (the first read of `log.debug`, or a
`log.notice()` with level `"debug"` or `"success"`, while the log level is
`debug`), you see a console warning like:

```text
Debug output may not be visible unless Chrome DevTools are set to 'Verbose'.
```

This message appears only once per session and is intended to alert developers
that debug messages may not appear in Chrome unless the console's verbosity is
set appropriately.
Chrome's console verbosity is outside the control of this module and cannot be
changed programmatically.

---

## Notices

The `notice()` method combines logging with Obsidian UI notices.

```ts
log.notice("Saved successfully", "success");
log.notice("Something looks odd", "warn");
log.notice("Operation failed", new Error("Failure"));
```

The second argument is a `NoticeLevel` or a caught error value; without it
(or with `null`), the notice uses `info`. Every value that is not a notice
level counts as an error, so a value caught in a `catch` block can be passed
directly:

```ts
try {
  await this.loadSettings();
} catch (e) {
  log.notice("Failed to load settings", e);
}
```

The error notice shows the message and a description of the value:
`error.toString()` for an `Error` (e.g. `Error: Missing file`), the string
itself for a thrown string, and `String(value)` otherwise. A thrown string
that happens to equal a notice level (e.g. `"warn"`) is read as that level.

Behavior:

- Messages are logged according to the resolved log level
- Notices are always shown (except for `debug`)
- For errors, the console output includes the error itself, so the console
  shows its message and stack; the notice shows only the message and a short
  description of the error (see above)

### Styling notices

`notice()` adds one of the following CSS classes to the notice's message
element (`Notice.messageEl`):

| Level | CSS class |
| --- | --- |
| `error`, or a caught error value | `notice-error` |
| `warn` | `notice-warn` |
| `info`, `undefined` or `null` | `notice-info` |
| `success` | `notice-success` |
| `log` | none (default notice) |

This package ships no CSS for these classes. Unless your plugin (or a theme)
defines rules for them, all notices look the same. To color them, add rules
to your plugin's `styles.css`, for example with Obsidian's color variables:

```css
.notice-error   { color: var(--color-red); }
.notice-warn    { color: var(--color-yellow); }
.notice-info    { color: var(--color-blue); }
.notice-success { color: var(--color-green); }
```

---

## Log Level Resolution

Log levels are ordered from least to most verbose:

`none` < `error` < `warn` < `info` < `log` < `debug`

A message appears when its level is at or below the configured level. With
`info` (the default), `log` and `debug` messages are hidden; `debug` shows
everything, and `none` shows nothing.

> Since 2.0.0. Before, `info` and `debug` had swapped places, so `info` was
> the most verbose level.

`Log.notice()` resolves its level argument as follows:

| Input                  | Resolved Log Level |
|------------------------|--------------------|
| Error                  | error              |
| "error"                | error              |
| "warn"                 | warn               |
| "success"              | debug              |
| "debug"                | debug              |
| "log"                  | log                |
| "info" / undefined     | info               |

---

## Bundling (Required)

Obsidian does not support loading external npm modules at runtime.
All dependencies must be bundled.

### Rollup Example

```js
import resolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";

export default {
  input: "src/main.ts",
  output: {
    file: "dist/main.js",
    format: "cjs",
  },
  plugins: [
    resolve(),
    typescript(),
  ],
  external: ["obsidian"],
};
```

---

## Build-time Injection of `__PLUGIN_NAME__`

This module supports an optional **build-time injected plugin name**
via the global constant `__PLUGIN_NAME__`.

When present, this value is used as a fallback plugin identifier
if no explicit name is provided to `Log.init()`.

### Rollup Configuration

```js
import replace from "@rollup/plugin-replace";

replace({
  preventAssignment: true,
  values: {
    __PLUGIN_NAME__: JSON.stringify("my-plugin"),
  },
});
```

Resolution order:

1. Explicit argument passed to Log.init(...)
2. Build-time injected `__PLUGIN_NAME__`
3. Fallback literal "unknown-plugin"

---

## Project Structure

```text
.config/                 build, test and TypeScript configuration
build/                   build results: lib/, docs/ (HTML), coverage/ (not committed)
dist/                    the package, extracted from build/ (not committed)
├── lib/                 index.js and index.d.ts, the published code
├── docs/                HTML API documentation (shipped, not part of the interface)
├── package.json         without devDependencies and scripts
└── *.tgz                packages from npm run package
docs/                    design notes and agent documentation
└── API/API.md           API documentation, generated from the code comments
src/
├── lib/
│   ├── index.ts         public API (re-exports only)
│   ├── log.ts           the Log singleton and its public methods
│   ├── log.internal.ts  internal helpers (level comparison, notices)
│   └── types.ts         log level constants and types
└── test/                unit tests (Vitest) with Obsidian mocks
```

`npm run build` writes `build/lib/index.js` and `build/lib/index.d.ts`, the
code of the package. `npm run dist` extracts the package into `dist/`, and
`npm run package` packs it into a `.tgz` in `dist/`.

`npm run docs:api` generates the API documentation from the code comments with
TypeDoc: Markdown to `docs/API/` (committed) and HTML to `build/docs/`.

[\[TOP\]](#obsidian-log-utility) • [\[AGENTS\]](AGENTS.md) • [\[AI\]](AI.md) • [\[API\]](docs/API/API.md) • [\[CHANGELOG\]](CHANGELOG.md) • [\[LICENSE\]](LICENSE) • [\[ROADMAP\]](ROADMAP.md)

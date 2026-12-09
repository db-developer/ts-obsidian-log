# Obsidian Log Utility

**A small, self-contained logging utility designed for use inside Obsidian plugins.**

[![npm version](https://img.shields.io/npm/v/ts-obsidian-log?color=blue)](https://www.npmjs.com/package/ts-obsidian-log)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![API](https://img.shields.io/static/v1?label=TypeDoc&message=%20api%20&color=blue)](docs/API/API.md)
![Build & Test](https://github.com/db-developer/ts-obsidian-log/actions/workflows/ci.yml/badge.svg)
[![codecov](https://codecov.io/gh/db-developer/ts-obsidian-log/branch/master/graph/badge.svg)](https://codecov.io/gh/db-developer/ts-obsidian-log)
[![dependencies](https://img.shields.io/librariesio/release/npm/ts-obsidian-log)](https://libraries.io/npm/ts-obsidian-log)
[![Obsidian](https://img.shields.io/badge/Obsidian-%3E%3D1.8.7-7C4DFF)](https://obsidian.md)

[\[BOTTOM\]](#project-structure) • [\[AGENTS\]](AGENTS.md) • [\[AI\]](AI.md) • [\[API\]](docs/API/API.md) • [\[CHANGELOG\]](CHANGELOG.md) • [\[LICENSE\]](LICENSE) • [\[ROADMAP\]](ROADMAP.md)

[Motivation](#motivation) • [Features](#features) • [Not a Framework](#what-this-package-is-not) • [Installation](#installation) • [Usage](#usage) • [Logging](#logging-methods) • [Notices](#notices) • [Log Levels](#log-level-resolution) • [Bundling](#bundling-required) • [Testing](#testing-plugins-that-use-ts-obsidian-log) • [Versioning](#versioning) • [Structure](#project-structure) • [Changelog](CHANGELOG.md)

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
- Be **bundled (e.g. with Rollup or esbuild)** directly into the plugin output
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

## What This Package Is Not

`ts-obsidian-log` is a thin wrapper around `console.debug`, `log`, `info`,
`warn` and `error` that a plugin's settings can switch on and off, plus
Obsidian notices. It is not a logging framework like log4j or winston:

- no child loggers, categories or namespaces: every message carries the
  plugin name only
- no appenders: no log files, no network logging, no telemetry
- no formatters or structured (key/value) logging: the arguments go to the
  console unchanged
- no configuration besides the log level in the plugin settings

If your plugin needs any of this, use a logging framework instead. The
ROADMAP lists these items as [non-goals](ROADMAP.md#non-goals).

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
import { Log, LogLevels, NoticeLevels } from "ts-obsidian-log";
import type { LogLevel, LogSettings, NoticeLevel } from "ts-obsidian-log";
```

- `LogLevels` holds all log levels, from least to most verbose (`none`,
  `error`, `warn`, `info`, `log`, `debug`).
- `LogLevel` is the type of one of these levels.
- `NoticeLevels` holds all levels of `notice()`: every log level except
  `none`, plus `success`. Always pass a level of `notice()` as one of its
  members (see [Choosing the level of a notice](#choosing-the-level-of-a-notice)).
- `NoticeLevel` is the type of the level argument of `notice()`.

### Initialization

```ts
const logger = Log.init("my-plugin", {
  loglevel: "info",
});
```

The plugin name is automatically prepended to all console output.

`Log` is a singleton: every plugin bundles its own copy of the library, so
there is one instance per plugin. Later calls of `Log.init()` return the
same instance and ignore their arguments; other modules of your plugin get
it with `Log.init()` without arguments.

This behavior is by design:

- The plugin name is fixed for the lifetime of the plugin. A plugin does not
  change its name, so there is no reason to initialize the logger again.
- A second call of `Log.init()` is a silent no-op: it neither fails nor
  changes anything. To change the log level at runtime, change the settings
  object (see below).
- There is no method to reset the singleton.

### Changing the log level at runtime

`Log` keeps a reference to the `LogSettings` object passed to `Log.init()`
and reads its `loglevel` whenever a logging getter such as `logger.info` is
read. Store this object in your plugin settings: when the user changes the
log level in the settings tab, the new level takes effect immediately, e.g.
for a temporary debug session.

```ts
interface MyPluginSettings {
  log: LogSettings;
}

// onload(), after loadSettings()
this.logger = Log.init("my-plugin", this.settings.log);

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
  this.logger.setSettings(this.settings.log);
}
```

`setSettings()` validates the object like `Log.init()`: an invalid
`loglevel` is set to `info`, and without settings (`null` or `undefined`)
the default `{ loglevel: "info" }` is used. The plugin name stays the one
from `Log.init()`.

---

## Logging Methods

```ts
logger.debug("Debug message");
logger.info("Information");
logger.warn("Warning");
logger.error(new Error("Something went wrong"));
logger.log("Neutral log message");
```

Output depends on the configured log level.

The developer tools show the line of your plugin that called
`logger.info(...)` as the source of the message, not a line of this
library: `debug`, `log`, `info`, `warn` and `error` are getters that return
the console function bound to the plugin name, or a function that does
nothing if the level is disabled. The level is checked when you read
`logger.info`, so a stored reference (`const info = logger.info`) does not
follow later changes of the log level; call `logger.info(...)` directly.

`error()` accepts any value, so a value caught in a `catch` block can be
passed without a cast. The error comes right after the plugin name, followed
by any additional data:

```ts
try {
  await this.loadSettings();
} catch (e) {
  logger.error(e, "Failed to load settings"); // console.error("my-plugin", e, "Failed to load settings")
}
```

⚠️ Note for Debug Output:

Before the **first debug output** (the first read of `logger.debug`, or a
`logger.notice()` with level `"debug"` or `"success"`, while the log level
is `debug`), you see a console warning like:

```text
Debug output may not be visible unless Chrome DevTools are set to 'Verbose'.
```

This message appears only once per session and is intended to alert
developers that debug messages may not appear in the developer tools of
Obsidian (Electron, based on Chromium) unless the console's verbosity is
set to "Verbose". The console's verbosity is outside the control of this
module and cannot be changed programmatically.

---

## Notices

The `notice()` method combines logging with Obsidian UI notices.

```ts
logger.notice("Saved successfully", NoticeLevels.SUCCESS);
logger.notice("Something looks odd", NoticeLevels.WARN);
logger.notice("Operation failed", new Error("Failure"));
```

The second argument is a member of `NoticeLevels` or a caught error value;
without it (or with `null`), the notice uses `info`. Every value that is not
a notice level counts as an error, so a value caught in a `catch` block can
be passed directly:

```ts
try {
  await this.loadSettings();
} catch (e) {
  logger.notice("Failed to load settings", e);
}
```

The error notice shows the message and a description of the value:
`error.toString()` for an `Error` (e.g. `Error: Missing file`), the string
itself for a thrown string, and `String(value)` otherwise.

Behavior:

- Messages are logged according to the resolved log level
- Notices are always shown (except for `debug`), regardless of the log level
- A notice shows the message as given, without the plugin name
- For errors, the console output includes the error itself, so the console
  shows its message and stack; the notice shows only the message and a short
  description of the error (see above)
- Unlike the logging getters, the console output of `notice()` shows a line
  of this library as its source, not the line of your plugin, unless your
  development build keeps its sourcemap (see below)

### Choosing the level of a notice

Because `notice()` accepts any caught value as its second argument, the
compiler cannot tell a level from an error value. A level written as a free
string is therefore never checked. Follow this convention.

Do:

- Pass a level always as a member of `NoticeLevels`, e.g.
  `logger.notice("Saved", NoticeLevels.SUCCESS)`. A mistyped member such as
  `NoticeLevels.SUCESS` does not compile.
- Type a variable that holds a level as `NoticeLevel`, e.g. a level stored
  in your settings; the compiler then checks every value assigned to it.
- Pass a caught value only inside its `catch` block, e.g.
  `logger.notice("Failed to load settings", e)`.

Do not:

- Do not pass a level as a free string, e.g.
  `logger.notice("Saved", "success")`, even though it works.
- Do not pass a computed or untyped string as a level, e.g. a value read
  from settings or built at runtime without the type `NoticeLevel`.
- Do not pass a string that may equal a level as an error value: a caught
  string such as `"warn"` is read as that level, not as an error.

⚠️ A mistyped free string compiles: `logger.notice("Saved", "sucess")` shows
an **error** notice instead of a success notice. This is why levels are
passed as members of `NoticeLevels`.

The library has no separate method for caught values on purpose; see the
[design decisions](https://github.com/db-developer/ts-obsidian-log/blob/master/docs/design-decisions.md#notice-has-no-separate-method-for-caught-values).

### Source line of `notice()` in the developer tools

`notice()` calls the console function inside this library. The developer
tools can still show the line of your plugin: their ignore list skips the
library, as long as your plugin's `main.js` has an inline sourcemap. By
default, Obsidian removes inline sourcemaps when it loads a plugin; it
keeps them only if `main.js` ends with the line `/* nosourcemap */`.

The `footer` option of esbuild and Rollup writes before the sourcemap
comment, so append the line after the file is written, in development
builds only:

```js
// esbuild.config.mjs
import fs from "node:fs";

const keepSourcemap = {
  name: "keep-sourcemap",
  setup(build) {
    build.onEnd(() => fs.appendFileSync(build.initialOptions.outfile, "\n/* nosourcemap */"));
  },
};

// in the build options of the development build
// sourcemap: "inline", plugins: [keepSourcemap],
```

```js
// rollup.config.mjs, development build with output.sourcemap: "inline"
import fs from "node:fs";

const keepSourcemap = {
  name: "keep-sourcemap",
  writeBundle(options) {
    fs.appendFileSync(options.file, "\n/* nosourcemap */");
  },
};
```

With the default settings of the developer tools, this works with both
bundlers: Rollup marks the library in the sourcemap's ignore list, and
esbuild keeps its `node_modules` path, which the developer tools ignore by
default. A production build without a sourcemap shows the line in
`main.js`.

### Notice duration

By default, a notice stays visible for Obsidian's default duration. To
change it, set `noticeduration` in the `LogSettings` object, in
milliseconds; `0` keeps a notice visible until the user dismisses it:

```ts
const logger = Log.init("my-plugin", { loglevel: "info", noticeduration: 8000 });
```

Like `loglevel`, the value is read at every notice, so a change in your
settings tab takes effect at the next notice. An invalid value (negative,
`NaN`, `Infinity`, `null` or not a number) is ignored, and the default
duration applies; the value in your settings object stays unchanged.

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

| Input | Resolved Log Level |
| --- | --- |
| `"error"` | error |
| `"warn"` | warn |
| `"success"` | debug |
| `"debug"` | debug |
| `"log"` | log |
| `"info"`, `undefined` or `null` | info |
| any other value (an `Error`, a string that is no level, ...) | error |

---

## Bundling (Required)

Obsidian does not support loading external npm modules at runtime.
All dependencies must be bundled. Keep `obsidian` external: Obsidian
provides it at runtime.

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

### esbuild Example

The official Obsidian sample plugin builds with esbuild. Its
`esbuild.config.mjs` bundles `ts-obsidian-log` without further settings,
because `bundle: true` includes every imported package that is not
external:

```js
import esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["main.ts"],
  bundle: true,
  external: ["obsidian", "electron"],
  format: "cjs",
  target: "es2018",
  outfile: "main.js",
});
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

### esbuild Configuration

```js
await esbuild.build({
  // ...
  define: {
    __PLUGIN_NAME__: JSON.stringify("my-plugin"),
  },
});
```

Resolution order:

1. A non-empty name passed to `Log.init(...)`
2. A non-empty build-time injected `__PLUGIN_NAME__`
3. Fallback literal `"unknown-plugin"`

---

## Testing plugins that use ts-obsidian-log

Your plugin's tests test your plugin's code, not this library:
ts-obsidian-log is tested before every release. Mocking the library, or
spying on the console, is usually enough. The steps below are needed only
when your tests run the real library.

The following applies to Vitest; other test runners need the same three
steps in their own form.

1. **Mock `obsidian`.** The npm package `obsidian` contains only type
   definitions, and this library imports `Notice` from it. Map `obsidian`
   to a mock with an alias, and let Vitest process `ts-obsidian-log` itself
   (`server.deps.inline`). Otherwise Vitest loads the library directly from
   `node_modules`, the alias does not apply, and the test fails with
   `Cannot find package 'obsidian'`.
2. **Create console spies before the library is loaded.** The library
   captures the console functions when it is loaded, so spies created
   later are not used. `vi.spyOn(logger, "info")` does not work either,
   because `info` is a getter.
3. **Reload the library for a fresh singleton.** `Log` cannot be reset.
   `vi.resetModules()` followed by a new `import()` loads a new copy, with a
   new instance and the current console spies.

```ts
// vitest.config.ts
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { obsidian: path.resolve(import.meta.dirname, "test/__mocks__/obsidian.ts") },
  },
  test: {
    server: { deps: { inline: ["ts-obsidian-log"] } },
  },
});
```

```ts
// test/__mocks__/obsidian.ts: what ts-obsidian-log uses; add what your plugin uses
export class Notice {
  messageEl = { addClass: (_cls: string) => {} };
  constructor(public message: string) {}
}
```

```ts
// test/logging.test.ts
import { beforeEach, expect, test, vi } from "vitest";
import type { MockInstance } from "vitest";

let infoSpy: MockInstance<typeof console.info>;
let Log: typeof import("ts-obsidian-log").Log;

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.resetModules();                            // fresh library: new singleton
  infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
  ({ Log } = await import("ts-obsidian-log")); // load it after the spy
});

test("logs with the plugin name", () => {
  const logger = Log.init("my-plugin", { loglevel: "info" });
  logger.info("hello");
  expect(infoSpy).toHaveBeenCalledWith("my-plugin", "hello");
});
```

In your plugin's code under test, import `ts-obsidian-log` as usual; after
`vi.resetModules()`, also import the plugin's modules again, so they use the
same fresh copy of the library.

---

## Versioning

This package follows [Semantic Versioning](https://semver.org/). Its public
interface is:

- the exports of `index.d.ts`: `Log`, `LogLevels`, `LogLevel`,
  `NoticeLevel` and `LogSettings`, and their documented runtime behavior;
- the entry point of the package (`exports` in `package.json`);
- the range of the peer dependency `obsidian`;
- the way of testing plugins described in
  [Testing plugins that use ts-obsidian-log](#testing-plugins-that-use-ts-obsidian-log).

The HTML API documentation in the package's `docs/` folder, internal
helpers and undocumented details are not part of it.

| Release | Changes |
| --- | --- |
| Major | Removing or renaming an export, a member or a parameter; narrowing the accepted parameter types; incompatible return types; changing the kind of a member (method ↔ getter); changing documented behavior that a correct call relies on, e.g. the order of the console arguments, the order of the log levels, or whether and with which CSS class a notice appears; breaking the documented way of testing; raising the minimum version of `obsidian` |
| Minor | New exports, new optional members or fields (e.g. `noticeduration`), additional accepted values, new overloads; marking a member `@deprecated` without removing it |
| Patch | Bug fixes that restore the documented behavior; documentation; internal and build changes that leave the public interface unchanged; updates of `devDependencies` |

In doubt, a change is a major release.

Version 2.1.0 turned the logging methods into getters as a minor release,
before any plugin used the package; under this policy, such a change is a
major release.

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
│   ├── log.ts           the Log singleton, its public methods and notices
│   ├── log.internal.ts  internal helpers (level comparison, settings, debug warning)
│   └── types.ts         log level constants and types
└── test/                unit tests (Vitest) with Obsidian mocks
```

`npm run build` writes `build/lib/index.js` and `build/lib/index.d.ts`, the
code of the package. `npm run dist` extracts the package into `dist/`, and
`npm run package` packs it into a `.tgz` in `dist/`. `npm run test:package`
packs it and tests the `.tgz` as a consumer would use it: it lints the package
with [publint](https://publint.dev), installs the `.tgz` into a temporary
project, checks its types with `moduleResolution` `bundler` and `node16`, and
runs the library in Node with a stub of `obsidian`.

`npm run docs:api` generates the API documentation from the code comments with
TypeDoc: Markdown to `docs/API/` (committed) and HTML to `build/docs/`.

[\[TOP\]](#obsidian-log-utility) • [\[AGENTS\]](AGENTS.md) • [\[AI\]](AI.md) • [\[API\]](docs/API/API.md) • [\[CHANGELOG\]](CHANGELOG.md) • [\[LICENSE\]](LICENSE) • [\[ROADMAP\]](ROADMAP.md)

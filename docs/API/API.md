<!-- markdownlint-disable MD024 MD033 -->

# ts-obsidian-log v2.2.0

[\[BOTTOM\]](#since-15) • [\[AGENTS\]](../../AGENTS.md) • [\[AI\]](../../AI.md) • [\[CHANGELOG\]](../../CHANGELOG.md) • [\[LICENSE\]](../../LICENSE) • [\[README\]](../../README.md) • [\[ROADMAP\]](../../ROADMAP.md)

Console logging and Obsidian notices for Obsidian plugins.

Exports:

- [Log](#log): the logger (singleton, created with [Log.init](#init))
- [LogLevels](#loglevels): all log levels as constants, from least to most verbose
- [LogLevel](#loglevel): the type of a log level
- [NoticeLevels](#noticelevels): all notice levels as constants, for [Log.notice](#notice)
- [NoticeLevel](#noticelevel): the type of the level argument of [Log.notice](#notice)
- [LogSettings](#logsettings): the settings object the logger reads its log level from

<a id="log"></a>

## Log

Level-based console logging and Obsidian notices for a plugin.

`Log` is a singleton: [Log.init](#init) creates the instance on its first
call and returns it on every later call. Every plugin bundles its own
copy of the library, so there is one instance per plugin. It cannot be
reset, and its plugin name cannot be changed later. Other modules of the
plugin get the instance with `Log.init()` without arguments.

Every console output is prefixed with the plugin name; a Notice shows
the message as given.

**Logging getters:** `debug`, `log`, `info`, `warn` and `error` are
getters. Each returns the matching console function, bound to `console`
and the plugin name, so the developer tools show the caller's file and
line. If the level of the getter is disabled by
[LogSettings.loglevel](#loglevel-1), it returns a function that does nothing.

The level is checked when the getter is read, not when the returned
function is called. Calls such as `logger.info("message")` therefore
always follow the current log level; a stored reference
(`const info = logger.info`) does not follow later changes.

[Log.notice](#notice) logs a message and also shows an Obsidian `Notice`.

### Example

```ts
const logger = Log.init("MyPlugin", { loglevel: "debug" });
logger.info("Plugin initialized");
logger.error(new Error("Something went wrong"));
```

### Remarks

- The console functions are captured when the library is loaded. If the
  console is replaced later (e.g. by test spies or another plugin), the
  logger keeps using the original functions.
- The plugin name is the first argument of every console call, so format
  specifiers such as `%c`, `%o` or `%s` in a message have no effect.

### Since

1.0.0

### Methods

<a id="init"></a>

#### init()

> `static` **init**(`pluginname?`: `string`, `settings?`: [`LogSettings`](#logsettings)): [`Log`](#log)

Creates or returns the singleton [Log](#log) instance.

- The **first call** creates the instance with the given `pluginname`
  and `settings`.
- **Later calls** return the same instance and ignore their arguments.
  To replace the settings object, call [Log.setSettings](#setsettings).

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `pluginname?` | `string` | A short identifier for the plugin, prefixed to all console output. If it is missing or empty, the non-empty name injected at build time (`__PLUGIN_NAME__`) is used, otherwise `"unknown-plugin"`. |
| `settings?` | [`LogSettings`](#logsettings) | The settings object the logger reads its log level from (see [LogSettings](#logsettings)). Without settings (also `null` at runtime, e.g. from stored plugin data), `{ loglevel: "info" }` is used; an invalid `loglevel` is set to `"info"` in the given object. |

##### Returns

[`Log`](#log)

The singleton [Log](#log) instance. Always returns the same object.

##### Example

```ts
// main.ts
const logger = Log.init("MyPlugin", { loglevel: "debug" });

// another module of the same plugin: the same instance
const sameLogger = Log.init();
console.assert(logger === sameLogger); // true
```

##### Since

1.0.0

<a id="setsettings"></a>

#### setSettings()

> **setSettings**(`settings`: [`LogSettings`](#logsettings)): `void`

Replaces the settings object the logger reads its log level from.

Use this when the plugin replaces its settings object, e.g. when
`loadSettings()` creates a new one: `Log` keeps a reference to the object
it received, so without this call it would keep reading the old one.
After the call, mutations of the new object take effect at the next
read of a logging getter; mutations of the old one no longer do.

The new object is validated like in [Log.init](#init) and used as
provided, not cloned or frozen:

- An invalid `loglevel` is set to the default `"info"` in the given
  object.
- If the settings are missing at runtime (`null` or `undefined`, e.g.
  when the plugin's stored data has no `log` entry), a new default
  settings object `{ loglevel: "info" }` is used. The plugin cannot
  reach that object, so give `setSettings()` an object of its own
  settings, as in the example.

The plugin name from [Log.init](#init) stays unchanged.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `settings` | [`LogSettings`](#logsettings) | The new settings object. |

##### Returns

`void`

##### Example

```ts
async loadSettings() {
  const data = await this.loadData();
  // merge log separately: a shallow merge would share DEFAULT_SETTINGS.log
  this.settings = { ...DEFAULT_SETTINGS, ...data,
                    log: { ...DEFAULT_SETTINGS.log, ...data?.log } };
  this.logger.setSettings(this.settings.log);
}
```

##### Since

2.0.0

<a id="notice"></a>

#### notice()

##### Call Signature

> **notice**(`message`: `string`, `level?`: [`NoticeLevel`](#noticelevel)): `void`

Shows an Obsidian Notice and logs the message to the console.

The level sets the log level of the console output and the kind of
Notice. The console output follows the current
[LogSettings.loglevel](#loglevel-1); the Notice is shown regardless of it.

- `"error"` → logged as `"error"`, Notice with class `notice-error`
- `"warn"` → logged as `"warn"`, Notice with class `notice-warn`
- `"success"` → logged as `"debug"`, Notice with class `notice-success`
- `"debug"` → logged as `"debug"`, no Notice
- `"log"` → logged as `"log"`, Notice without class
- `"info"` or no level → logged as `"info"`, Notice with class
  `notice-info` (also for `null` at runtime)

For a value caught in a `catch` block, see the other overload.

The classes only color a Notice if the consuming plugin defines them
(see [NoticeLevel](#noticelevel)). How long a Notice stays visible is set by
[LogSettings.noticeduration](#noticeduration).

Pass the level always as a member of [NoticeLevels](#noticelevels), never as a
free string: the other overload accepts any value, so the compiler
cannot reject a mistyped string (see the README,
[Choosing the level of a notice](https://github.com/db-developer/ts-obsidian-log#choosing-the-level-of-a-notice)).

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `message` | `string` | The message to log and/or display in a Notice. |
| `level?` | [`NoticeLevel`](#noticelevel) | Optional member of [NoticeLevels](#noticelevels); without it, `"info"`. |

###### Returns

`void`

###### Example

```ts
// Log an informational notice
logger.notice("Plugin initialized successfully");

// Log a warning notice
logger.notice("Configuration value is deprecated", NoticeLevels.WARN);

// Log an error with popup
try {
  loadConfiguration();
} catch (e) {
  logger.notice("Failed to load configuration", e);
}
```

###### Remarks

- `"debug"` and `"success"` are debug output: they can trigger the
  one-time debug warning (see [Log.debug](#debug)).
- Unlike the logging getters, the console output of `notice()` shows a
  line of this library as its source, not the caller's line, unless
  the plugin's development build keeps its sourcemap (see the README,
  [Source line of notice() in the developer tools](https://github.com/db-developer/ts-obsidian-log#source-line-of-notice-in-the-developer-tools)).

###### Since

1.0.0

##### Call Signature

> **notice**(`message`: `string`, `error`: `unknown`): `void`

Shows an error Notice for a value caught in a `catch` block and logs it
to the console.

The value is logged as `"error"` together with the message:
`console.error(pluginname, message, value)`. The Notice has the class
`notice-error` and shows the message and a description of the value:
`error.toString()` for an `Error`, the string itself for a string,
`String(value)` otherwise. The value may be of any type, so a caught
value (type `unknown`) needs no cast.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `message` | `string` | The message to log and display in the Notice. |
| `error` | `unknown` | The caught error value (any value that is not a [NoticeLevel](#noticelevel), `undefined` or `null`). |

###### Returns

`void`

###### Remarks

- A caught string that happens to equal a notice level (e.g. `"warn"`)
  is read as that level.
- A mistyped free string such as `notice("Saved", "sucess")` compiles,
  because this overload accepts any value. It is treated as an error
  value: logged as `"error"`, shown as an error Notice. Pass levels as
  members of [NoticeLevels](#noticelevels); a mistyped member does not compile.

###### Since

2.0.0

### Accessors

<a id="debug"></a>

#### debug

##### Get Signature

> **get** **debug**(): (...`data`: `unknown`[]) => `void`

Logs a debug message: `logger.debug(...data)`.

Outputs only at the level `"debug"`, the most verbose setting. A
one-time warning says that the console of the developer tools must be
set to "Verbose" to show debug output. It appears at the first read of
an enabled `debug` getter, even if the returned function is not called,
or at the first debug-level [Log.notice](#notice), whichever comes first.

A getter since 2.1.0; see "Logging getters" at [Log](#log).

###### Example

```ts
logger.debug("Current state:", stateObject);
```

###### Since

1.0.0

###### Returns

`console.debug`, bound to the plugin name, or a function that does
  nothing.

(...`data`: `unknown`[]) => `void`

<a id="log-1"></a>

#### log

##### Get Signature

> **get** **log**(): (...`data`: `unknown`[]) => `void`

Logs a general message: `logger.log(...data)`.

Outputs at the levels `"log"` and `"debug"`.

A getter since 2.1.0; see "Logging getters" at [Log](#log).

###### Example

```ts
logger.log("Plugin loaded successfully");
```

###### Since

1.0.0

###### Returns

`console.log`, bound to the plugin name, or a function that does
  nothing.

(...`data`: `unknown`[]) => `void`

<a id="info"></a>

#### info

##### Get Signature

> **get** **info**(): (...`data`: `unknown`[]) => `void`

Logs an informational message: `logger.info(...data)`.

Outputs at the levels `"info"`, `"log"` and `"debug"`.

A getter since 2.1.0; see "Logging getters" at [Log](#log).

###### Example

```ts
logger.info("Initialization complete");
```

###### Since

1.0.0

###### Returns

`console.info`, bound to the plugin name, or a function that does
  nothing.

(...`data`: `unknown`[]) => `void`

<a id="warn"></a>

#### warn

##### Get Signature

> **get** **warn**(): (...`data`: `unknown`[]) => `void`

Logs a warning: `logger.warn(...data)`.

Outputs at the levels `"warn"`, `"info"`, `"log"` and `"debug"`.

A getter since 2.1.0; see "Logging getters" at [Log](#log).

###### Example

```ts
logger.warn("Configuration value is deprecated:", deprecatedValue);
```

###### Since

1.0.0

###### Returns

`console.warn`, bound to the plugin name, or a function that does
  nothing.

(...`data`: `unknown`[]) => `void`

<a id="error"></a>

#### error

##### Get Signature

> **get** **error**(): (`error`: `unknown`, ...`data`: `unknown`[]) => `void`

Logs an error: `logger.error(error, ...data)`.

Outputs at every level except `"none"`. The error comes right after
the plugin name, followed by the additional data:
`console.error(pluginname, error, ...data)`. The error may be any
value, so a value caught in a `catch` block (type `unknown`) needs no
cast; it is passed to the console unchanged, including `null` and
`undefined`.

A getter since 2.1.0; see "Logging getters" at [Log](#log).

###### Example

```ts
try {
  someFunction();
} catch (e) {
  logger.error(e, "Failed to execute someFunction");
}
```

###### Since

1.0.0

###### Returns

`console.error`, bound to the plugin name, or a function that does
  nothing.

(`error`: `unknown`, ...`data`: `unknown`[]) => `void`

***

<a id="loglevels"></a>

## LogLevels

> `const` **LogLevels**: `object`

All log levels, from least to most verbose.

You can use these constants instead of string literals, e.g. for the
default settings of a plugin. The order of the keys is meaningful: each level
outputs the messages of its own level and of all levels before it.
`Object.values(LogLevels)` therefore lists the levels in this order,
e.g. for a dropdown in the plugin's settings tab.

### Type Declaration

<a id="none"></a>

#### NONE

> **NONE**: `"none"`

`"none"`: disables all logging.

<a id="error-1"></a>

#### ERROR

> **ERROR**: `"error"`

`"error"`: logs errors only.

<a id="warn-1"></a>

#### WARN

> **WARN**: `"warn"`

`"warn"`: logs warnings and errors.

<a id="info-1"></a>

#### INFO

> **INFO**: `"info"`

`"info"`: logs informational messages, warnings and errors. The default level.

<a id="log-2"></a>

#### LOG

> **LOG**: `"log"`

`"log"`: logs general messages and everything `"info"` logs.

<a id="debug-1"></a>

#### DEBUG

> **DEBUG**: `"debug"`

`"debug"`: logs everything, including debug messages.

### Example

```ts
const DEFAULT_SETTINGS = { log: { loglevel: LogLevels.INFO } };

new Setting(containerEl)
  .setName("Log level")
  .addDropdown((dropdown) => {
    for (const level of Object.values(LogLevels)) dropdown.addOption(level, level);
    dropdown.setValue(this.plugin.settings.log.loglevel)
            .onChange(async (value) => {
              this.plugin.settings.log.loglevel = value as LogLevel;
              await this.plugin.saveSettings();
            });
  });
```

### Since

2.0.0

***

<a id="noticelevels"></a>

## NoticeLevels

> `const` **NoticeLevels**: `object`

All notice levels: the values for the `level` argument of
[Log.notice](#notice).

Pass a level always as a member of `NoticeLevels`, never as a free
string. `notice()` also accepts a caught error value as its second
argument, so the compiler cannot reject a mistyped string: `"sucess"`
compiles and is shown as an error notice. A mistyped member such as
`NoticeLevels.SUCESS` does not compile. See
[Choosing the level of a notice](https://github.com/db-developer/ts-obsidian-log#choosing-the-level-of-a-notice)
in the README.

### Type Declaration

<a id="error-2"></a>

#### ERROR

> **ERROR**: `"error"`

`"error"`: logged as `"error"`, Notice with class `notice-error`.

<a id="warn-2"></a>

#### WARN

> **WARN**: `"warn"`

`"warn"`: logged as `"warn"`, Notice with class `notice-warn`.

<a id="info-2"></a>

#### INFO

> **INFO**: `"info"`

`"info"`: logged as `"info"`, Notice with class `notice-info`. The default.

<a id="log-3"></a>

#### LOG

> **LOG**: `"log"`

`"log"`: logged as `"log"`, Notice without class.

<a id="debug-2"></a>

#### DEBUG

> **DEBUG**: `"debug"`

`"debug"`: logged as `"debug"`, no Notice.

<a id="success"></a>

#### SUCCESS

> **SUCCESS**: `"success"`

`"success"`: logged as `"debug"`, Notice with class `notice-success`.

### Example

```ts
logger.notice("Settings saved", NoticeLevels.SUCCESS);
logger.notice("Configuration value is deprecated", NoticeLevels.WARN);
```

### Since

2.3.0

***

<a id="loglevel"></a>

## LogLevel

> **LogLevel** = *typeof* [`LogLevels`](#loglevels)\[keyof *typeof* [`LogLevels`](#loglevels)\]

A log level: one of the values of [LogLevels](#loglevels), where each value is
described.

The values, from least to most verbose:
`"none" | "error" | "warn" | "info" | "log" | "debug"`.

### Example

```ts
let level: LogLevel = "debug";          // valid
let invalidLevel: LogLevel = "verbose"; // TypeScript error
```

### Since

1.0.0

***

<a id="noticelevel"></a>

## NoticeLevel

> **NoticeLevel** = `Exclude`\<[`LogLevel`](#loglevel), `"none"`\> \| `"success"`

Defines the allowed values for the `level` parameter of the [Log.notice](#notice) method.

The values: `"error" | "warn" | "info" | "log" | "debug" | "success"`,
i.e. every [LogLevel](#loglevel) except `"none"`, plus `"success"`. Pass them
as members of [NoticeLevels](#noticelevels). Type a variable that holds a level
as `NoticeLevel`, so the compiler checks its value.

The level controls the console output and the Notice, including its CSS
class (`notice-error`, `notice-warn`, ...); see [Log.notice](#notice) for
the effect of each value. The classes only color a Notice if the
consuming plugin defines them, see
[Styling notices](https://github.com/db-developer/ts-obsidian-log#styling-notices)
in the README.

### Since

2.0.0

***

<a id="logsettings"></a>

## LogSettings

Configuration interface for the logger.

Contains the settings that control the behavior of the logger: the log
level and the duration of Notices.

IMPORTANT:
This object is treated as a **live, mutable configuration**.
The logger keeps a reference to it until [Log.setSettings](#setsettings)
replaces it.

Mutating `loglevel` at runtime (e.g. via Obsidian settings) takes effect
without reinitialization, at the next read of a logging getter such as
`logger.info` (see "Logging getters" at [Log](#log)). Mutating
`noticeduration` takes effect at the next Notice.

### Example

```ts
const settings: LogSettings = { loglevel: "info" };
const withDuration: LogSettings = { loglevel: "info", noticeduration: 8000 };
```

### Since

1.0.0

### Properties

<a id="loglevel-1"></a>

#### loglevel

> **loglevel**: [`LogLevel`](#loglevel)

The verbosity of the logger: a message is output if its level is this
level or less verbose (see the order of [LogLevels](#loglevels)). `"none"`
outputs nothing.

Without settings, the logger uses `"info"`. [Log.init](#init) and
[Log.setSettings](#setsettings) set an invalid value to `"info"` in the given
object. A value made invalid later is not checked again: all console
output is then suppressed, Notices are still shown.

<a id="noticeduration"></a>

#### noticeduration?

> `optional` **noticeduration?**: `number`

How long a Notice of [Log.notice](#notice) stays visible, in milliseconds.
`0` keeps it visible until the user dismisses it.

Optional: without it (or with `undefined`), Obsidian's default duration
applies. The value is read at every Notice, so a change takes effect at
the next Notice. An invalid value (negative, `NaN`, `Infinity`, `null`,
not a number) is ignored and not changed in the object: the default
duration applies.

##### Since

2.2.0

[\[TOP\]](#ts-obsidian-log-v220) • [\[AGENTS\]](../../AGENTS.md) • [\[AI\]](../../AI.md) • [\[CHANGELOG\]](../../CHANGELOG.md) • [\[LICENSE\]](../../LICENSE) • [\[README\]](../../README.md) • [\[ROADMAP\]](../../ROADMAP.md)

<!-- markdownlint-disable MD024 -->

# ts-obsidian-log

[\[BOTTOM\]](#warn-1) • [\[AGENTS\]](../../AGENTS.md) • [\[AI\]](../../AI.md) • [\[CHANGELOG\]](../../CHANGELOG.md) • [\[LICENSE\]](../../LICENSE) • [\[README\]](../../README.md) • [\[ROADMAP\]](../../ROADMAP.md)

## Log

Logger class providing structured, level-based logging for plugins or applications.

Supports multiple log levels, runtime validation of settings, and
safe console output. Each logger instance is tied to a specific
plugin or module name, which is prefixed to all log messages.

Features:

- Log levels: "none", "error", "warn", "info", "log", "debug"
- Runtime validation of log level settings
- Conditional logging based on configured level
- Convenience methods for all standard console methods
- Optional integration with UI notices (e.g., Obsidian)

### Remarks

This class may be extended in the future to support logging to files,
allowing log persistence beyond console output.

### Example

```ts
const logger = Log.init("MyPlugin", { loglevel: "debug" });
logger.info("Plugin initialized");
logger.error(new Error("Something went wrong"));
```

### Methods

#### debug()

> **debug**(...`data`): `void`

Logs a debug-level message to the console.

The message will only be output if the current logger level is
"debug", the most verbose setting.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| ...`data` | `unknown`[] | One or more values to log. These are forwarded directly to the console.debug method, prefixed with the plugin name. |

##### Returns

`void`

##### Example

```ts
logger.debug("Current state:", stateObject);
```

#### error()

> **error**(`error`, ...`data`): `void`

Logs an error message to the console at the "error" level.

The message will be output if the current logger level is "error" or more verbose
("warn", "info", "log", or "debug"). The error is logged right after the
plugin name, followed by the additional data:
`console.error(pluginname, error, ...data)`.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `error` | `unknown` | The error to log. Accepts any value, so a value caught in a `catch` block (type `unknown`) can be passed without a cast. It is passed to the console unchanged, including `null` and `undefined`. |
| ...`data` | `unknown`[] | Optional additional values to include in the log output. |

##### Returns

`void`

##### Example

```ts
try {
  someFunction();
} catch (e) {
  logger.error(e, "Failed to execute someFunction");
}
```

#### info()

> **info**(...`data`): `void`

Logs an informational message to the console at the "info" level.

The message will be output if the current logger level is "info" or
more verbose ("log" or "debug").

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| ...`data` | `unknown`[] | One or more values to log. These are forwarded directly to the console.info method, prefixed with the plugin name. |

##### Returns

`void`

##### Example

```ts
logger.info("Initialization complete");
```

#### log()

> **log**(...`data`): `void`

Logs a general message to the console at the "log" level.

The message will be output only if the current logger level
includes "log" or a more verbose setting ("debug").

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| ...`data` | `unknown`[] | One or more values to log. These are forwarded directly to the console.log method, prefixed with the plugin name. |

##### Returns

`void`

##### Example

```ts
logger.log("Plugin loaded successfully");
```

#### notice()

##### Call Signature

> **notice**(`message`, `level?`): `void`

Displays a notice in Obsidian and optionally logs it to the console.

This method performs two actions:

1. Logs the message via the internal logger, respecting the current
   `LogSettings.loglevel`. The severity follows from the second argument, as mapped below.
2. Shows a visual Notice popup depending on the specified level.

The mapping of the second argument to behavior is:

- `"error"` → logged as `"error"`, displayed as an error Notice (red)
- `"warn"` → logged as `"warn"`, displayed as a warning Notice (yellow)
- `"success"` → logged as `"debug"`, displayed as a success Notice (green)
- `"debug"` → logged as `"debug"`, no Notice popup
- `"log"` → logged as `"log"`, displayed as a standard Notice
- `"info"`, `undefined` or `null` → logged as `"info"`, displayed as an
  info Notice (blue)
- any other value, e.g. an `Error` or another value caught in a `catch`
  block → logged as `"error"` together with the value
  (`console.error(pluginname, message, value)`), displayed as an error
  Notice (red) that shows the message and a description of the value
  (`error.toString()` for an `Error`, the string itself for a string,
  `String(value)` otherwise)

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `message` | `string` | The message to log and/or display in a Notice. |
| `level?` | [`NoticeLevel`](#noticelevel) | Optional level determining the log severity and Notice styling: a [NoticeLevel](#noticelevel), or a caught error value. |

###### Returns

`void`

###### Example

```ts
// Log an informational notice
logger.notice("Plugin initialized successfully");

// Log a warning notice
logger.notice("Configuration value is deprecated", "warn");

// Log an error with popup
try {
  loadConfiguration();
} catch (e) {
  logger.notice("Failed to load configuration", e);
}
```

###### Remarks

- `NoticeLevel "debug"` will never trigger a Notice popup, allowing
  debug information to be logged silently.
- `NoticeLevel "success"` triggers a Notice and logs to console.debug.
- A caught string that happens to equal a notice level (e.g. `"warn"`)
  is read as that level.

##### Call Signature

> **notice**(`message`, `error`): `void`

Displays an error notice for a value caught in a `catch` block and logs
it to the console. See the other overload for the full behavior.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `message` | `string` | The message to log and display in the Notice. |
| `error` | `unknown` | The caught error value (any value that is not a [NoticeLevel](#noticelevel), `undefined` or `null`). |

###### Returns

`void`

#### setSettings()

> **setSettings**(`settings`): `void`

Replaces the settings object the logger reads its log level from.

Use this when the plugin replaces its settings object, e.g. when
`loadSettings()` creates a new one: `Log` keeps a reference to the object
it received, so without this call it would keep reading the old one.
After the call, mutations of the new object take effect immediately,
mutations of the old one no longer do.

The new object is validated like in [Log.init](#init):

- An invalid `loglevel` is set to the default `"info"` in the given
  object (the object is mutated, not copied).
- Without settings (`null` or `undefined`), a new default settings
  object `{ loglevel: "info" }` is used.

The plugin name from [Log.init](#init) stays unchanged.

DO NOT clone or freeze settings! They are used as provided.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `settings` | [`LogSettings`](#logsettings) | The new settings object. |

##### Returns

`void`

##### Example

```ts
async loadSettings() {
  this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  this.log.setSettings(this.settings.log);
}
```

#### warn()

> **warn**(...`data`): `void`

Logs a warning message to the console at the "warn" level.

The message will be output if the current logger level is "warn" or more verbose
("info", "log", or "debug").

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| ...`data` | `unknown`[] | One or more values to log. These are forwarded directly to the console.warn method, prefixed with the plugin name. |

##### Returns

`void`

##### Example

```ts
logger.warn("Configuration value is deprecated:", deprecatedValue);
```

#### init()

> `static` **init**(`pluginname?`, `settings?`): [`Log`](#log)

Creates or returns the singleton [Log](#log) instance.

This method implements the singleton pattern:

- The **first call** to `init()` creates a new `Log` instance using
  the provided `pluginname` and `settings`.
- **Subsequent calls** return the existing instance; new values for
  `pluginname` or `settings` are ignored, though the internal
  `loglevel` of the `settings` object may still change at runtime.

NOTE:

- The `settings` object serves as a vehicle for the desired initial
  log level. Its `loglevel` property may be mutated during runtime via
  Obsidian plugin settings. To replace the object itself (e.g. after
  `loadSettings()` created a new one), call [Log.setSettings](#setsettings).
- The `pluginname` is only applied once and prefixed to all log messages.

##### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `pluginname?` | `string` | A short identifier for the plugin or module using the logger. Only the first value provided is applied. |
| `settings?` | [`LogSettings`](#logsettings) | Optional configuration object controlling the logger behavior. If omitted or invalid, defaults to `{ loglevel: "info" }`. |

##### Returns

[`Log`](#log)

The singleton [Log](#log) instance. Always returns the same object.

##### Example

```ts
const logger1 = Log.init("MyPlugin", { loglevel: "debug" });
const logger2 = Log.init("OtherPlugin", { loglevel: "error" });
console.assert(logger1 === logger2); // ✅ true
```

***

## LogSettings

Configuration interface for the logger.

Contains the settings that control the behavior of the logger,
currently only the log level.

IMPORTANT:
This object is treated as a **live, mutable configuration**.
The logger keeps a reference to it and reacts to runtime changes.

Mutating `loglevel` at runtime (e.g. via Obsidian settings)
immediately affects logging behavior without reinitialization.

### Example

```ts
const settings: LogSettings = { loglevel: "info" };
```

### Properties

#### loglevel

> **loglevel**: [`LogLevel`](#loglevel-1)

Specifies the verbosity of the logger. Must be a valid [LogLevel](#loglevel-1).
  Messages with a level less than or equal to this value will be output.

***

## LogLevel

> **LogLevel** = *typeof* [`LogLevels`](#loglevels)\[keyof *typeof* [`LogLevels`](#loglevels)\]

Represents all valid log levels for the logger.

This type is derived from [LogLevels](#loglevels) and ensures that
only one of the predefined strings can be used as a log level.

Valid values, from least to most verbose:

- "none"  – disables all logging
- "error" – only logs errors
- "warn"  – logs warnings and errors
- "info"  – logs informational messages, warnings, and errors
- "log"   – logs general messages, informational messages, warnings, and errors
- "debug" – logs everything: debug messages, general messages,
            informational messages, warnings, and errors

Using this type enforces compile-time safety when specifying a log level.

### Example

```ts
let level: LogLevel = "debug"; // ✅ valid
let invalidLevel: LogLevel = "verbose"; // ❌ TypeScript error
```

***

## NoticeLevel

> **NoticeLevel** = `ExclusiveLogLevel` \| *typeof* `SUCCESS`

Defines the allowed values for the `level` parameter of the [Log.notice](#notice) method.

This type controls both the logging behavior and the visual appearance
of the Notice popup in Obsidian.

Allowed values and their effects:

- `"error"` → logs as error level, Notice styled as error (red)
- `"warn"`  → logs as warn level, Notice styled as warning (yellow)
- `"debug"` → logs as debug level, but **no Notice will popup**
- `"log"`   → logs as general message, Notice styled as neutral/default
- `"info"`  → logs as informational message, Notice styled as info (blue)
- `"success"` → logs as debug level, Notice styled as success (green)

### Remarks

Exporting this type ensures TypeScript enforces correct values
when calling `Log.notice` from other modules.

***

## LogLevels

> `const` **LogLevels**: `object`

An object containing all valid log level strings for the logger.

This serves as the single source of truth for log level values
across the codebase. Using these constants ensures type safety
and prevents repeated string literals.

Each key maps to its string value:

- `NONE`  – disables all logging
- `ERROR` – logs errors only
- `WARN`  – logs warnings and errors
- `INFO`  – logs informational messages, warnings, and errors
- `LOG`   – logs general messages, informational messages, warnings, and errors
- `DEBUG` – logs debug messages, general messages, informational messages,
            warnings, and errors

Example usage:

```ts
if (level === LogLevels.ERROR) {
  logger.error("Something went wrong");
}
```

### Type Declaration

#### DEBUG

> **DEBUG**: `"debug"`

#### ERROR

> **ERROR**: `"error"`

#### INFO

> **INFO**: `"info"`

#### LOG

> **LOG**: `"log"`

#### NONE

> **NONE**: `"none"`

#### WARN

> **WARN**: `"warn"`

[\[TOP\]](#ts-obsidian-log) • [\[AGENTS\]](../../AGENTS.md) • [\[AI\]](../../AI.md) • [\[CHANGELOG\]](../../CHANGELOG.md) • [\[LICENSE\]](../../LICENSE) • [\[README\]](../../README.md) • [\[ROADMAP\]](../../ROADMAP.md)

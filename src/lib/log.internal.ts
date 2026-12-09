/**
 * src/lib/log.internal.ts: ts-obsidian-log
 *
 * Internal helpers of {@link Log}. They are not part of the public API:
 * `index.ts` does not export them.
 *
 * @module ts-obsidian-log/log.internal
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #10 Add linting
 *  - #15 Swap info and debug in the level order
 *  - #17 Debug warning is never shown
 *  - #20 Accept unknown errors in error() and notice()
 *  - #58 Clean up outdated and repetitive code comments
 *  - #64 Configurable notice duration
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #95 Bug: the debug warning bypasses the captured console functions
 *  - #98 An empty injected __PLUGIN_NAME__ falls back to "unknown-plugin"
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import { DEBUG,
         ERROR,
         INFO,
         NONE,
         SUCCESS,
         ExclusiveLogLevel,
         LogLevel,
         LogLevels,
         LogSettings,
         NoticeLevel } from "./types";

/**
 * Plugin name injected at build time.
 *
 * The bundler of the consuming plugin replaces this constant with a string
 * literal; it is not resolved at runtime. If the plugin does not inject
 * it, it is undefined. The configuration is described in the README,
 * section "Build-time Injection of `__PLUGIN_NAME__`".
 */
declare const __PLUGIN_NAME__: string | undefined;

/**
 * Resolves the effective plugin name used for logging and diagnostics.
 *
 * Resolution order:
 * 1. A non-empty `pluginname` argument
 * 2. A non-empty build-time injected {@link __PLUGIN_NAME__}
 * 3. Fallback literal `"unknown-plugin"`
 *
 * An empty string counts as not provided, both as argument and as
 * injected name.
 *
 * @param pluginname
 *   Optional explicit plugin name. A non-empty value always takes
 *   precedence; an empty string counts as not provided.
 *
 * @returns
 *   The resolved plugin name.
 *
 * @issues initial implementation, #98
 */
export function resolvePluginName(pluginname?: string): string {
  if (pluginname) return pluginname;

  if (typeof __PLUGIN_NAME__ === "string" && __PLUGIN_NAME__ !== "") {
    return __PLUGIN_NAME__;
  }

  return "unknown-plugin";
}

/** All valid log level strings, for {@link isLogLevel}. */
const LOG_LEVEL_SET: ReadonlySet<string> = new Set(Object.values(LogLevels));

/**
 * The verbosity of each log level as a number, for {@link isEnabled}: the
 * higher the number, the more verbose the level.
 *
 * The values follow the order of the keys of {@link LogLevels}, in steps
 * of 10. Keep both in sync; the compiler checks only that every level has
 * a value.
 */
const LOG_LEVEL_ORDER: Readonly<Record<LogLevel, number>> = {
  [LogLevels.NONE]:  0,
  [LogLevels.ERROR]: 10,
  [LogLevels.WARN]:  20,
  [LogLevels.INFO]:  30,
  [LogLevels.LOG]:   40,
  [LogLevels.DEBUG]: 50,
};

/**
 * Determines whether a message with a given log level should be logged
 * based on the currently configured logger level.
 *
 * A message is considered enabled if its level is less than or equal
 * to the configured level in terms of verbosity.
 *
 * @param msglvl
 *   The log level of the message being considered.
 * @param setlvl
 *   The currently configured log level of the logger.
 * @returns
 *   `true` if the message should be logged, `false` otherwise.
 *
 * @example
 * isEnabled("info", "debug"); // true
 * isEnabled("debug", "info"); // false
 *
 * @issues initial implementation, #15
 */
export function isEnabled( msglvl: ExclusiveLogLevel, setlvl: LogLevel): boolean {
  if (setlvl === NONE) return false;
  else return LOG_LEVEL_ORDER[msglvl] <= LOG_LEVEL_ORDER[setlvl];
}

/**
 * Runtime type guard to check whether a value is a valid {@link LogLevel}.
 *
 * This function is useful for validating user-provided or persisted
 * settings at runtime, ensuring that only recognized log levels are used.
 *
 * Exported for tests; inside the library it is used by
 * {@link resolveSettings}.
 *
 * @param value
 *   The value to check.
 * @returns
 *   `true` if the value is one of the predefined log levels, `false` otherwise.
 *
 * @example
 * isLogLevel("debug"); // true
 * isLogLevel("verbose"); // false
 *
 * @issues none (initial implementation)
 */
export function isLogLevel(value: unknown): value is LogLevel {
  return typeof value === "string" && LOG_LEVEL_SET.has(value);
}

/**
 * A `Set` containing all valid {@link NoticeLevel} strings: every log level
 * in {@link LogLevels} except `"none"`, plus `"success"`.
 *
 * Used by {@link isNoticeLevel} for fast membership checks.
 */
const NOTICE_LEVEL_SET: ReadonlySet<string> = new Set<string>([
  ...Object.values(LogLevels).filter((level) => level !== NONE),
  SUCCESS,
]);

/**
 * Runtime type guard to check whether a value is a valid {@link NoticeLevel}.
 *
 * @param value
 *   The value to check.
 * @returns
 *   `true` if the value is one of the notice level strings, `false` otherwise.
 *
 * @issues #20
 */
function isNoticeLevel(value: unknown): value is NoticeLevel {
  return typeof value === "string" && NOTICE_LEVEL_SET.has(value);
}

/**
 * Maps the second argument of {@link Log.notice} to the log level of its
 * console output. Whether a Notice is shown is decided by `notice()`.
 *
 * Mapping rules:
 * - `"error"` → `"error"`
 * - `"warn"` → `"warn"`
 * - `"success"` or `"debug"` → `"debug"`
 * - `"log"` → `"log"`
 * - `undefined`, `null` or `"info"` → `"info"`
 * - any other value (an `Error`, a string that is not a notice level, an
 *   object, a number, ...) → `"error"`
 *
 * A caught string that happens to equal a notice level (e.g. `"warn"`) is
 * read as that level; this ambiguity is accepted.
 *
 * @param level - The second argument of `notice()`: a notice level, no
 *   level, or a caught error value.
 * @returns The log level of the console output.
 * @issues initial implementation, #20
 */
export function getLogLevel(level?: unknown): ExclusiveLogLevel {
  if (level === undefined || level === null) {
    return INFO;
  } else if (!isNoticeLevel(level)) {
    // anything else is a caught error value
    return ERROR;
  } else if (level === SUCCESS || level === DEBUG) {
    // Treat debug AND success, both as debug-level logging
    return DEBUG;
  }
  else return level; // error, warn, info or log
}

/**
 * Describes a caught error value as text for a Notice.
 *
 * - An `Error` (or a subclass) is described by its `toString()`, e.g.
 *   `"Error: boom"`.
 * - A string is returned unchanged.
 * - Any other value is converted with `String(value)`, e.g. `"42"`,
 *   `"[object Object]"`, `"null"` or `"undefined"`.
 *
 * @param value
 *   The caught error value.
 * @returns
 *   A text describing the value.
 *
 * @issues #20
 */
export function describeError(value: unknown): string {
  if (value instanceof Error) return value.toString();
  if (typeof value === "string") return value;
  return String(value);
}

/**
 * Returns the duration for a Notice from {@link LogSettings.noticeduration}.
 *
 * - A finite number from `0` on is returned unchanged: the time in
 *   milliseconds; `0` keeps the Notice visible until the user dismisses it.
 * - Any other value (missing, `null`, negative, `NaN`, `Infinity`, a string
 *   or another type) gives `undefined`: Obsidian's default duration.
 *
 * The value is checked at every Notice and never changed in the settings.
 *
 * @param value
 *   The `noticeduration` of the current settings.
 * @returns
 *   The duration in milliseconds, or `undefined` for the default duration.
 *
 * @issues #64
 */
export function resolveNoticeDuration(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

/**
 * Resolves and normalizes logger settings.
 *
 * Behavior:
 * - Without settings (`undefined` or `null`), a new settings object
 *   `{ loglevel: "info" }` is created.
 * - Otherwise the given object is returned, not a copy. An invalid
 *   `loglevel` is set to `"info"` in it.
 *
 * The object stays mutable on purpose, see {@link LogSettings}.
 *
 * @param settings
 *   Optional logger settings provided by the caller.
 * @returns
 *   A valid {@link LogSettings} object: the given one or a new default.
 *
 * @issues none (initial implementation)
 */
export function resolveSettings(settings?: LogSettings): LogSettings {
  if (!settings) {
    return { loglevel: INFO };
  }

  if (!isLogLevel(settings.loglevel)) {
    settings.loglevel = INFO;
  }

  return settings;
}

/**
 * Warning shown once, before the first debug output: at the first read of
 * an enabled `log.debug`, or at the first notice logged at the debug level
 * (`"debug"` or `"success"`) while debug output is enabled.
 *
 * The developer tools of Obsidian (Electron, Chromium) only show
 * `console.debug` output if the console is set to "Verbose".
 */
const DEBUGWARNING = "Debug output may not be visible unless Chrome DevTools are set to 'Verbose'." as const;

/**
 * Names the type of a value for error messages.
 *
 * @param value
 *   The value to name.
 * @returns
 *   `"null"` for `null`, otherwise the result of `typeof`.
 *
 * @issues #95
 */
function typeName(value: unknown): string {
  return value === null ? "null" : typeof value;
}

/**
 * Conditionally displays a one-time debug warning to the console.
 *
 * It alerts the developer that debug messages may not appear unless the
 * console of the developer tools is set to "Verbose". `Log` calls it
 * before it hands out an enabled debug function, so the warning appears
 * once, before the first debug output.
 *
 * The warning is written with the given `warn` function, never with the
 * live `console.warn`: `Log` passes its `console.warn` captured at load and
 * bound to the plugin name, like every other output of the library (see
 * `docs/design-decisions.md`, "Console functions are captured when the
 * module loads").
 *
 * @param shown
 *   Whether the debug warning has already been shown. The warning is
 *   displayed only if this is `false` and `msglvl` is {@link DEBUG}.
 * @param msglvl
 *   The log level of the current message. The warning is only shown
 *   when this equals {@link DEBUG}; any other value, also `null` or
 *   `undefined`, shows no warning and returns `shown`.
 * @param warn
 *   The function that writes the warning, called with the warning text
 *   only; `Log` passes its bound `console.warn`, which adds the plugin name.
 *
 * @returns
 *   Whether the debug warning has been shown after this call: `true` if it
 *   was shown now, otherwise the original `shown` value.
 *
 * @throws TypeError
 *   If `shown` is no boolean or `warn` is no function (also for `null` and
 *   `undefined`), whether or not a warning is due.
 *
 * @example
 * let debugWarningShown = false;
 * debugWarningShown = showDebugWarning(debugWarningShown, DEBUG, console.warn.bind(console, "MyPlugin"));
 * // warning printed, debugWarningShown is now true
 *
 * @issues initial implementation, #17, #95
 */
export function showDebugWarning(shown: boolean, msglvl: LogLevel, warn: (...data: unknown[]) => void): boolean {
  if (typeof shown !== "boolean") {
    throw new TypeError(`showDebugWarning: shown must be a boolean, got ${typeName(shown)}`);
  }
  if (typeof warn !== "function") {
    throw new TypeError(`showDebugWarning: warn must be a function, got ${typeName(warn)}`);
  }
  if (shown) return shown;
  if (msglvl !== DEBUG) return shown;

  warn(DEBUGWARNING);

  return true;
}
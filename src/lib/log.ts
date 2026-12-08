import { Notice             } from "obsidian";
import { DEBUG, 
         ERROR, 
         INFO,
         LOG,
         SUCCESS,
         WARN,
         ExclusiveLogLevel,
         LogSettings,
         NoticeLevel        } from "./types"
import { describeError,
         isEnabled,
         getLogLevel,
         resolvePluginName,
         resolveSettings,
         showDebugWarning   } from "./log.internal"

/**
 * Maps each enabled {@link LogLevel} (excluding "none") to the corresponding
 * console method used to output messages.
 *
 * This mapping allows the logger to call the correct console function
 * dynamically based on the message's log level.
 *
 * The "none" level is excluded because it disables all logging.
 *
 * @example
 * CONSOLE_FN["error"]("This is an error message");
 * CONSOLE_FN["info"]("This is an informational message");
 */
const CONSOLE_FN: Record<ExclusiveLogLevel, (...args: unknown[]) => void> = {
  error: console.error,
  warn: console.warn,
  debug: console.debug,
  log: console.log,
  info: console.info,
};

/**
 * The function the logging getters return for a disabled level: it accepts
 * any arguments and does nothing.
 */
const NOOP: (...data: unknown[]) => void = () => {};

/**
 * Logger class providing structured, level-based logging for plugins or applications.
 *
 * Supports multiple log levels, runtime validation of settings, and
 * safe console output. Each logger instance is tied to a specific
 * plugin or module name, which is prefixed to all log messages.
 *
 * Features:
 *
 * - Log levels: "none", "error", "warn", "info", "log", "debug"
 * - Runtime validation of log level settings
 * - Conditional logging based on configured level
 * - Convenience methods for all standard console methods
 * - Optional integration with UI notices (e.g., Obsidian)
 *
 * @remarks
 * This class may be extended in the future to support logging to files,
 * allowing log persistence beyond console output.
 *
 * @example
 * ```ts
 * const logger = Log.init("MyPlugin", { loglevel: "debug" });
 * logger.info("Plugin initialized");
 * logger.error(new Error("Something went wrong"));
 * ```
 */
export class Log {
  /**
   * Holds the single instance of the {@link Log} class.
   *
   * This implements the singleton pattern: only the first call to {@link Log.init}
   * creates the instance. Subsequent calls return this same object.
   *
   * ⚠️ Important:
   *
   * - The `pluginname` is set **only once**.
   * - Mutations to `settings` during runtime (e.g., via Obsidian plugin settings)
   *   are still reflected in the singleton instance; the settings object
   *   itself can be replaced with {@link Log.setSettings}.
   * - This field is private and should **never be accessed directly**.
   * - The field is `undefined` until the first call to {@link Log.init}.
   */
  private static singleton: Log | undefined;

  /**
   * Tracks whether the initial debug warning has been displayed.
   *
   * This flag ensures that the warning about Chrome DevTools verbosity
   * is logged only once, before the first debug-level message is emitted.
   *
   * @internal
   */
  private static debugWarningShown = false;
  
  /**
   * Creates or returns the singleton {@link Log} instance.
   *
   * This method implements the singleton pattern:
   *
   * - The **first call** to `init()` creates a new `Log` instance using
   *   the provided `pluginname` and `settings`.
   * - **Subsequent calls** return the existing instance; new values for
   *   `pluginname` or `settings` are ignored, though the internal
   *   `loglevel` of the `settings` object may still change at runtime.
   *
   * NOTE:
   *
   * - The `settings` object serves as a vehicle for the desired initial
   *   log level. Its `loglevel` property may be mutated during runtime via
   *   Obsidian plugin settings. To replace the object itself (e.g. after
   *   `loadSettings()` created a new one), call {@link Log.setSettings}.
   * - The `pluginname` is only applied once and prefixed to all log messages.
   *
   * @param pluginname
   *   A short identifier for the plugin or module using the logger.
   *   Only the first value provided is applied.
   * @param settings
   *   Optional configuration object controlling the logger behavior.
   *   If omitted or invalid, defaults to `{ loglevel: "info" }`.
   * @returns
   *   The singleton {@link Log} instance. Always returns the same object.
   *
   * @example
   * const logger1 = Log.init("MyPlugin", { loglevel: "debug" });
   * const logger2 = Log.init("OtherPlugin", { loglevel: "error" });
   * console.assert(logger1 === logger2); // ✅ true
   */
  public static init(pluginname?: string, settings?: LogSettings): Log {
    if (! Log.singleton) {
      Log.singleton = new Log(resolvePluginName(pluginname), 
                              resolveSettings(settings));
    }
    return Log.singleton;
  }

  /**
   * Private constructor for the {@link Log} class.
   *
   * Instances should be created via {@link Log.init} to ensure proper
   * runtime validation of settings.
   * 
   * NOTE:
   * The provided `settings` object is a vehicle for the desired
   * type of logging. The internal value of loglevel may be changed by
   * Obsidian/Plugin settings; the object itself is replaced only through
   * {@link Log.setSettings}.
   * DO NOT clone or freeze settings! Use them as provided.
   *
   * @param pluginname
   *   The name of the plugin or module, used as a prefix for all log messages.
   * @param settings
   *   The validated {@link LogSettings} object controlling log behavior.
   *
   * @remarks
   * The constructor is private to enforce the use of the static `init`
   * method for proper initialization and validation.
   */
  private constructor(private readonly pluginname: string, private settings: LogSettings) {
    this.bound = {
      error: CONSOLE_FN.error.bind(console, pluginname),
      warn:  CONSOLE_FN.warn.bind(console, pluginname),
      debug: CONSOLE_FN.debug.bind(console, pluginname),
      log:   CONSOLE_FN.log.bind(console, pluginname),
      info:  CONSOLE_FN.info.bind(console, pluginname),
    };
  }

  /**
   * The console functions of {@link CONSOLE_FN}, bound once to `console` and
   * the plugin name. The logging getters return them, so the caller itself
   * calls the console function and the developer tools show the caller's
   * file and line.
   */
  private readonly bound: Record<ExclusiveLogLevel, (...args: unknown[]) => void>;

  /**
   * Returns the bound console function for a level, or {@link NOOP} if the
   * level is disabled by the current {@link LogSettings.loglevel}.
   *
   * Before the first enabled debug function is returned, the one-time debug
   * warning is shown.
   *
   * @param msglvl
   *   The log level of the requested function.
   * @returns
   *   The bound console function, or a function that does nothing.
   */
  private consoleFor(msglvl: ExclusiveLogLevel): (...args: unknown[]) => void {
    if (!isEnabled(msglvl, this.settings.loglevel)) {
      return NOOP;
    }

    // One-time warning before the very first debug output
    Log.debugWarningShown = showDebugWarning(Log.debugWarningShown, msglvl, this.pluginname);

    return this.bound[msglvl];
  }

  /**
   * Replaces the settings object the logger reads its log level from.
   *
   * Use this when the plugin replaces its settings object, e.g. when
   * `loadSettings()` creates a new one: `Log` keeps a reference to the object
   * it received, so without this call it would keep reading the old one.
   * After the call, mutations of the new object take effect immediately,
   * mutations of the old one no longer do.
   *
   * The new object is validated like in {@link Log.init}:
   *
   * - An invalid `loglevel` is set to the default `"info"` in the given
   *   object (the object is mutated, not copied).
   * - Without settings (`null` or `undefined`), a new default settings
   *   object `{ loglevel: "info" }` is used.
   *
   * The plugin name from {@link Log.init} stays unchanged.
   *
   * DO NOT clone or freeze settings! They are used as provided.
   *
   * @param settings
   *   The new settings object.
   *
   * @example
   * async loadSettings() {
   *   this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
   *   this.log.setSettings(this.settings.log);
   * }
   */
  public setSettings(settings: LogSettings): void {
    this.settings = resolveSettings(settings);
  }

  /**
   * Internal helper method that logs a message to the console if its level
   * is enabled according to the current {@link LogSettings.loglevel}.
   *
   * This method handles the core logic for level-based logging and
   * automatically prefixes messages with the plugin name.
   *
   * @param msglvl
   *   The log level of the message. "none" is excluded since it disables logging.
   * @param args
   *   The message arguments to pass to the console method.
   *
   * @remarks
   * This method is used by {@link Log.notice}. Its console output shows this
   * line of the library as its source, not the caller's line; the logging
   * getters (`debug`, `log`, `info`, `warn`, `error`) avoid that.
   *
   * @example
   * this.logger("debug", "Debugging value:", someVariable);
   */
  private logger(
    msglvl: ExclusiveLogLevel,
    ...args: unknown[]
  ) {
    this.consoleFor(msglvl)(...args);
  }

  /**
   * Private helper to show a Notice in Obsidian.
   *
   * @param message - The message text to display.
   * @param level - Determines the CSS class applied for coloring:
   *   - "error" → red
   *   - "warn" → yellow
   *   - "info" → blue
   *   - "log" → neutral / default
   *   - "success" → green
   */
  private note(message: string, level: ExclusiveLogLevel | "success") {
    const n = new Notice(message);

    const cssClass = (() => {
      switch (level) {
        case ERROR:   return "notice-error";
        case WARN:    return "notice-warn";
        case INFO:    return "notice-info";
        case SUCCESS: return "notice-success";
        case LOG:     return ""; // neutral / default
        /* c8 ignore next -- defensive default, unreachable via public notice() API */
        default:      return "";
      }
    })();
    // was: noticeEl (deprecated since 0.9.7) => messageEl
    if (cssClass) n.messageEl.addClass(cssClass);
  }  

  /**
   * Logs a debug-level message to the console: `logger.debug(...data)`.
   *
   * The message will only be output if the current logger level is
   * "debug", the most verbose setting.
   *
   * This is a getter. It returns `console.debug`, bound to the plugin name,
   * so the developer tools show the caller's file and line. If the level is
   * disabled, it returns a function that does nothing. The level is checked
   * when `logger.debug` is read, not when the returned function is called:
   * a stored reference does not follow later changes of the log level.
   * The one-time debug warning is shown at the first read while debug
   * output is enabled.
   *
   * The returned function takes one or more values to log. They are
   * forwarded directly to `console.debug`, prefixed with the plugin name.
   *
   * @example
   * logger.debug("Current state:", stateObject);
   */
  public get debug(): (...data: unknown[]) => void {
    return this.consoleFor(DEBUG);
  }

  /**
   * Logs a general message to the console at the "log" level:
   * `logger.log(...data)`.
   *
   * The message will be output only if the current logger level
   * includes "log" or a more verbose setting ("debug").
   *
   * This is a getter. It returns `console.log`, bound to the plugin name,
   * so the developer tools show the caller's file and line. If the level is
   * disabled, it returns a function that does nothing. The level is checked
   * when `logger.log` is read, not when the returned function is called:
   * a stored reference does not follow later changes of the log level.
   *
   * The returned function takes one or more values to log. They are
   * forwarded directly to `console.log`, prefixed with the plugin name.
   *
   * @example
   * logger.log("Plugin loaded successfully");
   */
  public get log(): (...data: unknown[]) => void {
    return this.consoleFor(LOG);
  }

  /**
   * Logs an informational message to the console at the "info" level:
   * `logger.info(...data)`.
   *
   * The message will be output if the current logger level is "info" or
   * more verbose ("log" or "debug").
   *
   * This is a getter. It returns `console.info`, bound to the plugin name,
   * so the developer tools show the caller's file and line. If the level is
   * disabled, it returns a function that does nothing. The level is checked
   * when `logger.info` is read, not when the returned function is called:
   * a stored reference does not follow later changes of the log level.
   *
   * The returned function takes one or more values to log. They are
   * forwarded directly to `console.info`, prefixed with the plugin name.
   *
   * @example
   * logger.info("Initialization complete");
   */
  public get info(): (...data: unknown[]) => void {
    return this.consoleFor(INFO);
  }

  /**
   * Logs a warning message to the console at the "warn" level:
   * `logger.warn(...data)`.
   *
   * The message will be output if the current logger level is "warn" or more verbose
   * ("info", "log", or "debug").
   *
   * This is a getter. It returns `console.warn`, bound to the plugin name,
   * so the developer tools show the caller's file and line. If the level is
   * disabled, it returns a function that does nothing. The level is checked
   * when `logger.warn` is read, not when the returned function is called:
   * a stored reference does not follow later changes of the log level.
   *
   * The returned function takes one or more values to log. They are
   * forwarded directly to `console.warn`, prefixed with the plugin name.
   *
   * @example
   * logger.warn("Configuration value is deprecated:", deprecatedValue);
   */
  public get warn(): (...data: unknown[]) => void {
    return this.consoleFor(WARN);
  }

  /**
   * Logs an error message to the console at the "error" level:
   * `logger.error(error, ...data)`.
   *
   * The message will be output if the current logger level is "error" or more verbose
   * ("warn", "info", "log", or "debug"). The error is logged right after the
   * plugin name, followed by the additional data:
   * `console.error(pluginname, error, ...data)`.
   *
   * This is a getter. It returns `console.error`, bound to the plugin name,
   * so the developer tools show the caller's file and line. If the level is
   * disabled, it returns a function that does nothing. The level is checked
   * when `logger.error` is read, not when the returned function is called:
   * a stored reference does not follow later changes of the log level.
   *
   * The returned function takes the error to log first. It accepts any
   * value, so a value caught in a `catch` block (type `unknown`) can be
   * passed without a cast, and passes it to the console unchanged, including
   * `null` and `undefined`. Optional additional values follow.
   *
   * @example
   * try {
   *   someFunction();
   * } catch (e) {
   *   logger.error(e, "Failed to execute someFunction");
   * }
   */
  public get error(): (error: unknown, ...data: unknown[]) => void {
    return this.consoleFor(ERROR);
  }

  /**
   * Displays a notice in Obsidian and optionally logs it to the console.
   *
   * This method performs two actions:
   *
   * 1. Logs the message via the internal logger, respecting the current
   *    `LogSettings.loglevel`. The severity follows from the second argument, as mapped below.
   * 2. Shows a visual Notice popup depending on the specified level.
   *
   * The mapping of the second argument to behavior is:
   *
   * - `"error"` → logged as `"error"`, displayed as an error Notice (red)
   * - `"warn"` → logged as `"warn"`, displayed as a warning Notice (yellow)
   * - `"success"` → logged as `"debug"`, displayed as a success Notice (green)
   * - `"debug"` → logged as `"debug"`, no Notice popup
   * - `"log"` → logged as `"log"`, displayed as a standard Notice
   * - `"info"`, `undefined` or `null` → logged as `"info"`, displayed as an
   *   info Notice (blue)
   * - any other value, e.g. an `Error` or another value caught in a `catch`
   *   block → logged as `"error"` together with the value
   *   (`console.error(pluginname, message, value)`), displayed as an error
   *   Notice (red) that shows the message and a description of the value
   *   (`error.toString()` for an `Error`, the string itself for a string,
   *   `String(value)` otherwise)
   *
   * @param message - The message to log and/or display in a Notice.
   * @param level - Optional level determining the log severity and Notice styling:
   *                a {@link NoticeLevel}, or a caught error value.
   *
   * @example
   * // Log an informational notice
   * logger.notice("Plugin initialized successfully");
   *
   * // Log a warning notice
   * logger.notice("Configuration value is deprecated", "warn");
   *
   * // Log an error with popup
   * try {
   *   loadConfiguration();
   * } catch (e) {
   *   logger.notice("Failed to load configuration", e);
   * }
   *
   * @remarks
   * - `NoticeLevel "debug"` will never trigger a Notice popup, allowing
   *   debug information to be logged silently.
   * - `NoticeLevel "success"` triggers a Notice and logs to console.debug.
   * - A caught string that happens to equal a notice level (e.g. `"warn"`)
   *   is read as that level.
   */
  public notice(message: string, level?: NoticeLevel): void;
  /**
   * Displays an error notice for a value caught in a `catch` block and logs
   * it to the console. See the other overload for the full behavior.
   *
   * @param message - The message to log and display in the Notice.
   * @param error - The caught error value (any value that is not a
   *                {@link NoticeLevel}, `undefined` or `null`).
   */
  public notice(message: string, error: unknown): void;
  public notice(message: string, level?: unknown): void {
    // 1. check for loglevel
    const logLevel = getLogLevel(level);

    // 2. a caught error value: log it with the message, show an error notice
    if (logLevel === ERROR && level !== ERROR) {
      this.logger(ERROR, message, level);
      this.note(`${message}\r\n${describeError(level)}`, ERROR);
      return;
    }

    // 3. a notice level: log via logger (only prints if settings allow)
    this.logger(logLevel, message);

    // 4. show the notice; debug does not trigger one
    if (level === SUCCESS) {
      this.note(message, SUCCESS);
    } else if (logLevel !== DEBUG) {
      this.note(message, logLevel);
    }
  }
}
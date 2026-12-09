/**
 * src/lib/log.ts: ts-obsidian-log
 *
 * The logger class {@link Log}: level-based console logging and Obsidian
 * notices for a plugin.
 *
 * @module ts-obsidian-log/log
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #10 Add linting
 *  - #15 Swap info and debug in the level order
 *  - #18 Export NoticeLevel and LogLevels, make notice() public
 *  - #20 Accept unknown errors in error() and notice()
 *  - #22 Add setSettings() to replace the logger settings
 *  - #25 Generate the API documentation with TypeDoc
 *  - #36 Preserve the caller's location in console output
 *  - #38 Declare the Log singleton field as possibly undefined
 *  - #58 Clean up outdated and repetitive code comments
 *  - #64 Configurable notice duration
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #95 Bug: the debug warning bypasses the captured console functions
 *  - #98 An empty injected __PLUGIN_NAME__ falls back to "unknown-plugin"
 *  - #99 Rename the private method logger() of Log
 *  - #101 Add NoticeLevels and document the convention for notice() levels
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import { Notice           } from "obsidian";
import { DEBUG,
         ERROR,
         INFO,
         LOG,
         SUCCESS,
         WARN,
         ExclusiveLogLevel,
         LogSettings,
         NoticeLevel      } from "./types";
import { describeError,
         isEnabled,
         getLogLevel,
         resolveNoticeDuration,
         resolvePluginName,
         resolveSettings,
         showDebugWarning } from "./log.internal";

/**
 * The console functions per level, captured when this module loads (see
 * `docs/design-decisions.md`). The constructor of {@link Log} binds them
 * once to `console` and the plugin name.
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
 * Level-based console logging and Obsidian notices for a plugin.
 *
 * `Log` is a singleton: {@link Log.init} creates the instance on its first
 * call and returns it on every later call. Every plugin bundles its own
 * copy of the library, so there is one instance per plugin. It cannot be
 * reset, and its plugin name cannot be changed later. Other modules of the
 * plugin get the instance with `Log.init()` without arguments.
 *
 * Every console output is prefixed with the plugin name; a Notice shows
 * the message as given.
 *
 * **Logging getters:** `debug`, `log`, `info`, `warn` and `error` are
 * getters. Each returns the matching console function, bound to `console`
 * and the plugin name, so the developer tools show the caller's file and
 * line. If the level of the getter is disabled by
 * {@link LogSettings.loglevel}, it returns a function that does nothing.
 *
 * The level is checked when the getter is read, not when the returned
 * function is called. Calls such as `logger.info("message")` therefore
 * always follow the current log level; a stored reference
 * (`const info = logger.info`) does not follow later changes.
 *
 * {@link Log.notice} logs a message and also shows an Obsidian `Notice`.
 *
 * @example
 * ```ts
 * const logger = Log.init("MyPlugin", { loglevel: "debug" });
 * logger.info("Plugin initialized");
 * logger.error(new Error("Something went wrong"));
 * ```
 *
 * @remarks
 * - The console functions are captured when the library is loaded. If the
 *   console is replaced later (e.g. by test spies or another plugin), the
 *   logger keeps using the original functions.
 * - The plugin name is the first argument of every console call, so format
 *   specifiers such as `%c`, `%o` or `%s` in a message have no effect.
 *
 * @since 1.0.0
 */
export class Log {
  /** The single instance; `undefined` until the first {@link Log.init}. */
  private static singleton: Log | undefined;

  /**
   * Whether the one-time debug warning has been shown (see
   * `showDebugWarning` in `log.internal.ts`).
   */
  private static debugWarningShown = false;

  /**
   * Creates or returns the singleton {@link Log} instance.
   *
   * - The **first call** creates the instance with the given `pluginname`
   *   and `settings`.
   * - **Later calls** return the same instance and ignore their arguments.
   *   To replace the settings object, call {@link Log.setSettings}.
   *
   * @param pluginname
   *   A short identifier for the plugin, prefixed to all console output. If
   *   it is missing or empty, the non-empty name injected at build time
   *   (`__PLUGIN_NAME__`) is used, otherwise `"unknown-plugin"`.
   * @param settings
   *   The settings object the logger reads its log level from (see
   *   {@link LogSettings}). Without settings (also `null` at runtime, e.g.
   *   from stored plugin data), `{ loglevel: "info" }` is used; an invalid
   *   `loglevel` is set to `"info"` in the given object.
   * @returns
   *   The singleton {@link Log} instance. Always returns the same object.
   *
   * @example
   * // main.ts
   * const logger = Log.init("MyPlugin", { loglevel: "debug" });
   *
   * // another module of the same plugin: the same instance
   * const sameLogger = Log.init();
   * console.assert(logger === sameLogger); // true
   *
   * @since 1.0.0
   * @issues initial implementation, #38
   */
  public static init(pluginname?: string, settings?: LogSettings): Log {
    if (!Log.singleton) {
      Log.singleton = new Log(resolvePluginName(pluginname),
                              resolveSettings(settings));
    }
    return Log.singleton;
  }

  /**
   * Creates the instance; called only by {@link Log.init}, which resolves
   * and validates the arguments. Binds the console functions once to the
   * plugin name.
   *
   * The settings object is used as provided, not cloned or frozen, so
   * changes of its `loglevel` take effect.
   *
   * @param pluginname
   *   The plugin name, prefixed to all output.
   * @param settings
   *   The validated settings object.
   *
   * @issues initial implementation, #36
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
   *
   * @issues #36, #95
   */
  private consoleFor(msglvl: ExclusiveLogLevel): (...args: unknown[]) => void {
    if (!isEnabled(msglvl, this.settings.loglevel)) {
      return NOOP;
    }

    // One-time warning before the very first debug output, through the
    // captured console.warn bound to the plugin name (#95)
    Log.debugWarningShown = showDebugWarning(Log.debugWarningShown, msglvl, this.bound.warn);

    return this.bound[msglvl];
  }

  /**
   * Replaces the settings object the logger reads its log level from.
   *
   * Use this when the plugin replaces its settings object, e.g. when
   * `loadSettings()` creates a new one: `Log` keeps a reference to the object
   * it received, so without this call it would keep reading the old one.
   * After the call, mutations of the new object take effect at the next
   * read of a logging getter; mutations of the old one no longer do.
   *
   * The new object is validated like in {@link Log.init} and used as
   * provided, not cloned or frozen:
   *
   * - An invalid `loglevel` is set to the default `"info"` in the given
   *   object.
   * - If the settings are missing at runtime (`null` or `undefined`, e.g.
   *   when the plugin's stored data has no `log` entry), a new default
   *   settings object `{ loglevel: "info" }` is used. The plugin cannot
   *   reach that object, so give `setSettings()` an object of its own
   *   settings, as in the example.
   *
   * The plugin name from {@link Log.init} stays unchanged.
   *
   * @param settings
   *   The new settings object.
   *
   * @issues #22
   *
   * @example
   * async loadSettings() {
   *   const data = await this.loadData();
   *   // merge log separately: a shallow merge would share DEFAULT_SETTINGS.log
   *   this.settings = { ...DEFAULT_SETTINGS, ...data,
   *                     log: { ...DEFAULT_SETTINGS.log, ...data?.log } };
   *   this.logger.setSettings(this.settings.log);
   * }
   *
   * @since 2.0.0
   */
  public setSettings(settings: LogSettings): void {
    this.settings = resolveSettings(settings);
  }

  /**
   * Logs a message at the given level, if the level is enabled. Used by
   * {@link Log.notice}.
   *
   * @param msglvl
   *   The log level of the message.
   * @param args
   *   The values to log after the plugin name.
   *
   * @remarks
   * Its console output shows this line of the library as its source, not
   * the caller's line; the logging getters (`debug`, `log`, `info`, `warn`,
   * `error`) avoid that.
   *
   * @issues initial implementation, #36, #99
   */
  private logAtLevel(
    msglvl: ExclusiveLogLevel,
    ...args: unknown[]
  ) {
    this.consoleFor(msglvl)(...args);
  }

  /**
   * Shows a Notice with the CSS class of the level: `notice-error`,
   * `notice-warn`, `notice-info` or `notice-success`; `"log"` adds no
   * class. The classes only color the Notice if the consuming plugin
   * defines them.
   *
   * The duration comes from {@link LogSettings.noticeduration}; without a
   * valid one, the Notice gets only the message and Obsidian's default
   * duration applies.
   *
   * @param message - The message text to display.
   * @param level - The level that selects the CSS class.
   * @issues none (initial implementation), #64
   */
  private note(message: string, level: ExclusiveLogLevel | "success") {
    const duration = resolveNoticeDuration(this.settings.noticeduration);
    const n        = duration === undefined
                   ? new Notice(message)
                   : new Notice(message, duration);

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
    // messageEl needs Obsidian 1.8.7 (see peerDependencies)
    if (cssClass) n.messageEl.addClass(cssClass);
  }

  /**
   * Logs a debug message: `logger.debug(...data)`.
   *
   * Outputs only at the level `"debug"`, the most verbose setting. A
   * one-time warning says that the console of the developer tools must be
   * set to "Verbose" to show debug output. It appears at the first read of
   * an enabled `debug` getter, even if the returned function is not called,
   * or at the first debug-level {@link Log.notice}, whichever comes first.
   *
   * A getter since 2.1.0; see "Logging getters" at {@link Log}.
   *
   * @returns
   *   `console.debug`, bound to the plugin name, or a function that does
   *   nothing.
   *
   * @example
   * logger.debug("Current state:", stateObject);
   *
   * @since 1.0.0
   * @issues initial implementation, #36 (getter)
   */
  public get debug(): (...data: unknown[]) => void {
    return this.consoleFor(DEBUG);
  }

  /**
   * Logs a general message: `logger.log(...data)`.
   *
   * Outputs at the levels `"log"` and `"debug"`.
   *
   * A getter since 2.1.0; see "Logging getters" at {@link Log}.
   *
   * @returns
   *   `console.log`, bound to the plugin name, or a function that does
   *   nothing.
   *
   * @example
   * logger.log("Plugin loaded successfully");
   *
   * @since 1.0.0
   * @issues initial implementation, #36 (getter)
   */
  public get log(): (...data: unknown[]) => void {
    return this.consoleFor(LOG);
  }

  /**
   * Logs an informational message: `logger.info(...data)`.
   *
   * Outputs at the levels `"info"`, `"log"` and `"debug"`.
   *
   * A getter since 2.1.0; see "Logging getters" at {@link Log}.
   *
   * @returns
   *   `console.info`, bound to the plugin name, or a function that does
   *   nothing.
   *
   * @example
   * logger.info("Initialization complete");
   *
   * @since 1.0.0
   * @issues initial implementation, #36 (getter)
   */
  public get info(): (...data: unknown[]) => void {
    return this.consoleFor(INFO);
  }

  /**
   * Logs a warning: `logger.warn(...data)`.
   *
   * Outputs at the levels `"warn"`, `"info"`, `"log"` and `"debug"`.
   *
   * A getter since 2.1.0; see "Logging getters" at {@link Log}.
   *
   * @returns
   *   `console.warn`, bound to the plugin name, or a function that does
   *   nothing.
   *
   * @example
   * logger.warn("Configuration value is deprecated:", deprecatedValue);
   *
   * @since 1.0.0
   * @issues initial implementation, #36 (getter)
   */
  public get warn(): (...data: unknown[]) => void {
    return this.consoleFor(WARN);
  }

  /**
   * Logs an error: `logger.error(error, ...data)`.
   *
   * Outputs at every level except `"none"`. The error comes right after
   * the plugin name, followed by the additional data:
   * `console.error(pluginname, error, ...data)`. The error may be any
   * value, so a value caught in a `catch` block (type `unknown`) needs no
   * cast; it is passed to the console unchanged, including `null` and
   * `undefined`.
   *
   * A getter since 2.1.0; see "Logging getters" at {@link Log}.
   *
   * @returns
   *   `console.error`, bound to the plugin name, or a function that does
   *   nothing.
   *
   * @example
   * try {
   *   someFunction();
   * } catch (e) {
   *   logger.error(e, "Failed to execute someFunction");
   * }
   *
   * @since 1.0.0
   * @issues initial implementation, #20, #36 (getter)
   */
  public get error(): (error: unknown, ...data: unknown[]) => void {
    return this.consoleFor(ERROR);
  }

  /**
   * Shows an Obsidian Notice and logs the message to the console.
   *
   * The level sets the log level of the console output and the kind of
   * Notice. The console output follows the current
   * {@link LogSettings.loglevel}; the Notice is shown regardless of it.
   *
   * - `"error"` → logged as `"error"`, Notice with class `notice-error`
   * - `"warn"` → logged as `"warn"`, Notice with class `notice-warn`
   * - `"success"` → logged as `"debug"`, Notice with class `notice-success`
   * - `"debug"` → logged as `"debug"`, no Notice
   * - `"log"` → logged as `"log"`, Notice without class
   * - `"info"` or no level → logged as `"info"`, Notice with class
   *   `notice-info` (also for `null` at runtime)
   *
   * For a value caught in a `catch` block, see the other overload.
   *
   * The classes only color a Notice if the consuming plugin defines them
   * (see {@link NoticeLevel}). How long a Notice stays visible is set by
   * {@link LogSettings.noticeduration}.
   *
   * Pass the level always as a member of {@link NoticeLevels}, never as a
   * free string: the other overload accepts any value, so the compiler
   * cannot reject a mistyped string (see the README,
   * [Choosing the level of a notice](https://github.com/db-developer/ts-obsidian-log#choosing-the-level-of-a-notice)).
   *
   * @param message - The message to log and/or display in a Notice.
   * @param level - Optional member of {@link NoticeLevels}; without it, `"info"`.
   *
   * @example
   * // Log an informational notice
   * logger.notice("Plugin initialized successfully");
   *
   * // Log a warning notice
   * logger.notice("Configuration value is deprecated", NoticeLevels.WARN);
   *
   * // Log an error with popup
   * try {
   *   loadConfiguration();
   * } catch (e) {
   *   logger.notice("Failed to load configuration", e);
   * }
   *
   * @remarks
   * - `"debug"` and `"success"` are debug output: they can trigger the
   *   one-time debug warning (see {@link Log.debug}).
   * - Unlike the logging getters, the console output of `notice()` shows a
   *   line of this library as its source, not the caller's line, unless
   *   the plugin's development build keeps its sourcemap (see the README,
   *   [Source line of notice() in the developer tools](https://github.com/db-developer/ts-obsidian-log#source-line-of-notice-in-the-developer-tools)).
   *
   * @since 1.0.0
   * @issues initial implementation, #18, #20, #64, #101
   */
  public notice(message: string, level?: NoticeLevel): void;
  /**
   * Shows an error Notice for a value caught in a `catch` block and logs it
   * to the console.
   *
   * The value is logged as `"error"` together with the message:
   * `console.error(pluginname, message, value)`. The Notice has the class
   * `notice-error` and shows the message and a description of the value:
   * `error.toString()` for an `Error`, the string itself for a string,
   * `String(value)` otherwise. The value may be of any type, so a caught
   * value (type `unknown`) needs no cast.
   *
   * @param message - The message to log and display in the Notice.
   * @param error - The caught error value (any value that is not a
   *                {@link NoticeLevel}, `undefined` or `null`).
   *
   * @remarks
   * - A caught string that happens to equal a notice level (e.g. `"warn"`)
   *   is read as that level.
   * - A mistyped free string such as `notice("Saved", "sucess")` compiles,
   *   because this overload accepts any value. It is treated as an error
   *   value: logged as `"error"`, shown as an error Notice. Pass levels as
   *   members of {@link NoticeLevels}; a mistyped member does not compile.
   *
   * @since 2.0.0
   * @issues #20, #101
   */
  public notice(message: string, error: unknown): void;
  public notice(message: string, level?: unknown): void {
    // 1. log level of the console output, from the second argument
    const logLevel = getLogLevel(level);

    // 2. a caught error value: log it with the message, show an error notice
    if (logLevel === ERROR && level !== ERROR) {
      this.logAtLevel(ERROR, message, level);
      this.note(`${message}\r\n${describeError(level)}`, ERROR);
      return;
    }

    // 3. a notice level: log via logAtLevel() (only prints if settings allow)
    this.logAtLevel(logLevel, message);

    // 4. show the notice; debug does not trigger one
    if (level === SUCCESS) {
      this.note(message, SUCCESS);
    } else if (logLevel !== DEBUG) {
      this.note(message, logLevel);
    }
  }
}
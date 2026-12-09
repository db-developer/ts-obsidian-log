/**
 * src/lib/types.ts: ts-obsidian-log
 *
 * The log levels and the types of the public API: {@link LogLevels},
 * {@link LogLevel}, {@link NoticeLevels}, {@link NoticeLevel} and
 * {@link LogSettings}.
 *
 * @module ts-obsidian-log/types
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #15 Swap info and debug in the level order
 *  - #18 Export NoticeLevel and LogLevels, make notice() public
 *  - #25 Generate the API documentation with TypeDoc
 *  - #58 Clean up outdated and repetitive code comments
 *  - #64 Configurable notice duration
 *  - #71 Add file and function documentation headers as defined in the knowledge base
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
// String constants of the levels, for use inside the library. Code outside
// the library uses `LogLevels`.
export const NONE = "none" as const;
export const ERROR = "error" as const;
export const WARN = "warn" as const;
export const DEBUG = "debug" as const;
export const LOG = "log" as const;
export const INFO = "info" as const;
export const SUCCESS = "success" as const;

// Maintenance: the order of the keys is meaningful. The verbosity values in
// LOG_LEVEL_ORDER (log.internal.ts) must follow the same order.
/**
 * All log levels, from least to most verbose.
 *
 * You can use these constants instead of string literals, e.g. for the
 * default settings of a plugin. The order of the keys is meaningful: each level
 * outputs the messages of its own level and of all levels before it.
 * `Object.values(LogLevels)` therefore lists the levels in this order,
 * e.g. for a dropdown in the plugin's settings tab.
 *
 * @example
 * ```ts
 * const DEFAULT_SETTINGS = { log: { loglevel: LogLevels.INFO } };
 *
 * new Setting(containerEl)
 *   .setName("Log level")
 *   .addDropdown((dropdown) => {
 *     for (const level of Object.values(LogLevels)) dropdown.addOption(level, level);
 *     dropdown.setValue(this.plugin.settings.log.loglevel)
 *             .onChange(async (value) => {
 *               this.plugin.settings.log.loglevel = value as LogLevel;
 *               await this.plugin.saveSettings();
 *             });
 *   });
 * ```
 *
 * @since 2.0.0
 */
export const LogLevels = {
  /** `"none"`: disables all logging. */
  NONE,
  /** `"error"`: logs errors only. */
  ERROR,
  /** `"warn"`: logs warnings and errors. */
  WARN,
  /** `"info"`: logs informational messages, warnings and errors. The default level. */
  INFO,
  /** `"log"`: logs general messages and everything `"info"` logs. */
  LOG,
  /** `"debug"`: logs everything, including debug messages. */
  DEBUG,
} as const;

/**
 * A log level: one of the values of {@link LogLevels}, where each value is
 * described.
 *
 * The values, from least to most verbose:
 * `"none" | "error" | "warn" | "info" | "log" | "debug"`.
 *
 * @example
 * ```ts
 * let level: LogLevel = "debug";          // valid
 * let invalidLevel: LogLevel = "verbose"; // TypeScript error
 * ```
 *
 * @since 1.0.0
 */
export type LogLevel = typeof LogLevels[keyof typeof LogLevels];

/**
 * A log level a message can have: every {@link LogLevel} except `"none"`,
 * which is only a setting.
 */
export type ExclusiveLogLevel = Exclude<LogLevel, typeof LogLevels.NONE>;

/**
 * All notice levels: the values for the `level` argument of
 * {@link Log.notice}.
 *
 * Pass a level always as a member of `NoticeLevels`, never as a free
 * string. `notice()` also accepts a caught error value as its second
 * argument, so the compiler cannot reject a mistyped string: `"sucess"`
 * compiles and is shown as an error notice. A mistyped member such as
 * `NoticeLevels.SUCESS` does not compile. See
 * [Choosing the level of a notice](https://github.com/db-developer/ts-obsidian-log#choosing-the-level-of-a-notice)
 * in the README.
 *
 * @example
 * ```ts
 * logger.notice("Settings saved", NoticeLevels.SUCCESS);
 * logger.notice("Configuration value is deprecated", NoticeLevels.WARN);
 * ```
 *
 * @since 2.3.0
 */
export const NoticeLevels = {
  /** `"error"`: logged as `"error"`, Notice with class `notice-error`. */
  ERROR,
  /** `"warn"`: logged as `"warn"`, Notice with class `notice-warn`. */
  WARN,
  /** `"info"`: logged as `"info"`, Notice with class `notice-info`. The default. */
  INFO,
  /** `"log"`: logged as `"log"`, Notice without class. */
  LOG,
  /** `"debug"`: logged as `"debug"`, no Notice. */
  DEBUG,
  /** `"success"`: logged as `"debug"`, Notice with class `notice-success`. */
  SUCCESS,
} as const;

// Written with literals, so the API documentation shows resolvable types;
// the same type as ExclusiveLogLevel | typeof SUCCESS and as the values of
// NoticeLevels (both checked in 99.00).
/**
 * Defines the allowed values for the `level` parameter of the {@link Log.notice} method.
 *
 * The values: `"error" | "warn" | "info" | "log" | "debug" | "success"`,
 * i.e. every {@link LogLevel} except `"none"`, plus `"success"`. Pass them
 * as members of {@link NoticeLevels}. Type a variable that holds a level
 * as `NoticeLevel`, so the compiler checks its value.
 *
 * The level controls the console output and the Notice, including its CSS
 * class (`notice-error`, `notice-warn`, ...); see {@link Log.notice} for
 * the effect of each value. The classes only color a Notice if the
 * consuming plugin defines them, see
 * [Styling notices](https://github.com/db-developer/ts-obsidian-log#styling-notices)
 * in the README.
 *
 * @since 2.0.0
 */
export type NoticeLevel = Exclude<LogLevel, "none"> | "success";

/**
 * Configuration interface for the logger.
 *
 * Contains the settings that control the behavior of the logger: the log
 * level and the duration of Notices.
 *
 * IMPORTANT:
 * This object is treated as a **live, mutable configuration**.
 * The logger keeps a reference to it until {@link Log.setSettings}
 * replaces it.
 *
 * Mutating `loglevel` at runtime (e.g. via Obsidian settings) takes effect
 * without reinitialization, at the next read of a logging getter such as
 * `logger.info` (see "Logging getters" at {@link Log}). Mutating
 * `noticeduration` takes effect at the next Notice.
 *
 * @example
 * ```ts
 * const settings: LogSettings = { loglevel: "info" };
 * const withDuration: LogSettings = { loglevel: "info", noticeduration: 8000 };
 * ```
 *
 * @since 1.0.0
 */
export interface LogSettings {
  /**
   * The verbosity of the logger: a message is output if its level is this
   * level or less verbose (see the order of {@link LogLevels}). `"none"`
   * outputs nothing.
   *
   * Without settings, the logger uses `"info"`. {@link Log.init} and
   * {@link Log.setSettings} set an invalid value to `"info"` in the given
   * object. A value made invalid later is not checked again: all console
   * output is then suppressed, Notices are still shown.
   */
  loglevel: LogLevel

  /**
   * How long a Notice of {@link Log.notice} stays visible, in milliseconds.
   * `0` keeps it visible until the user dismisses it.
   *
   * Optional: without it (or with `undefined`), Obsidian's default duration
   * applies. The value is read at every Notice, so a change takes effect at
   * the next Notice. An invalid value (negative, `NaN`, `Infinity`, `null`,
   * not a number) is ignored and not changed in the object: the default
   * duration applies.
   *
   * @since 2.2.0
   */
  noticeduration?: number | undefined
}

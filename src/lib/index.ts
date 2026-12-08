/**
 * Console logging and Obsidian notices for Obsidian plugins.
 *
 * Exports:
 *
 * - {@link Log}: the logger (singleton, created with {@link Log.init})
 * - {@link LogLevels}: all log levels as constants, from least to most verbose
 * - {@link LogLevel}: the type of a log level
 * - {@link NoticeLevel}: the type of the level argument of {@link Log.notice}
 * - {@link LogSettings}: the settings object the logger reads its log level from
 *
 * @packageDocumentation
 */
export type { LogLevel, LogSettings, NoticeLevel } from "./types";
export { LogLevels } from "./types";
export { Log } from "./log";

/**
 * Console logging and Obsidian notices for Obsidian plugins.
 *
 * Exports:
 *
 * - {@link Log}: the logger (singleton, created with {@link Log.init})
 * - {@link LogLevels}: all log levels as constants, from least to most verbose
 * - {@link LogLevel}: the type of a log level
 * - {@link NoticeLevels}: all notice levels as constants, for {@link Log.notice}
 * - {@link NoticeLevel}: the type of the level argument of {@link Log.notice}
 * - {@link LogSettings}: the settings object the logger reads its log level from
 *
 * @packageDocumentation
 *
 *//*
 *  src/lib/index.ts: ts-obsidian-log
 *
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #18 Export NoticeLevel and LogLevels, make notice() public
 *  - #58 Clean up outdated and repetitive code comments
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
export type { LogLevel, LogSettings, NoticeLevel } from "./types";
export { LogLevels, NoticeLevels } from "./types";
export { Log } from "./log";

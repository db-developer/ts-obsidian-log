/**
 * .config/edit/edit.d.mts: ts-obsidian-log
 *
 * Types of the bulk edit tool (`edit.mjs`), so the tests in
 * `src/test/@config/edit/` can import them with type checking.
 *
 *//*
 *  Issues:
 *  - #107 Tool for scripted bulk edits that keep line endings
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/** One exact text replacement. */
export interface Edit {
  /** The exact text to find; line breaks in it match both CRLF and LF. */
  search:  string;
  /** The text to put in its place; empty deletes `search`. */
  replace: string;
  /** How often `search` must occur in each file; default 1. */
  count?:  number;
}

/** The arguments of the command line entry `run.mjs`. */
export interface EditArgs {
  /** The file with the edits (`.json`, or `.mjs` with a default export). */
  editsFile: string;
  /** The files to edit. */
  files:     string[];
}

/** Returns the line ending of `text`: `"\r\n"` if it contains one, otherwise `"\n"`. */
export declare function detectEol(text: string): "\r\n" | "\n";

/**
 * Applies `edits` in order to `text` and returns the result with the line
 * ending of `text`. Throws if a search text does not occur exactly once (or
 * `count` times).
 */
export declare function applyEdits(text: string, edits: readonly Edit[]): string;

/**
 * Applies `edits` to every file in `files` and writes the changed files.
 * Writes nothing if an edit fails in any file. Returns the changed files.
 */
export declare function editFiles(files: readonly string[], edits: readonly Edit[]): string[];

/** Splits the command line arguments into the edits file and the files to edit. */
export declare function parseArgs(argv: readonly string[]): EditArgs;

/** Loads and checks the edits from a `.json` file or the default export of an `.mjs` file. */
export declare function loadEdits(editsFile: string): Promise<Edit[]>;

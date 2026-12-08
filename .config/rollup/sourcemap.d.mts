/**
 * .config/rollup/sourcemap.d.mts: ts-obsidian-log
 *
 * Types of the sourcemap helpers (`sourcemap.mjs`), so the tests in
 * `src/test/@config/rollup/` can import them with type checking.
 *
 *//*
 *  Issues:
 *  - #69 Bug: the inline sourcemap points to sources outside the package
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/**
 * Turns a source path of the sourcemap of `build/lib/index.js` (relative to
 * `build/lib/`, e.g. `../../src/lib/log.ts`) into a path relative to
 * `lib/` in the package (e.g. `../src/lib/log.ts`), so it stays inside the
 * package. Throws if the path would still leave the package.
 */
export declare function packageSourcePath(relativeSourcePath: string): string;

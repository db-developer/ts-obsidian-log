/**
 * .config/dist/extract.d.mts: ts-obsidian-log
 *
 * Types of the extraction script (`extract.mjs`), so the tests in
 * `src/test/@config/dist/` can import it with type checking.
 *
 *//*
 *  Issues:
 *  - #29 Build into build/ and extract the package into dist/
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

/** A copy job: source relative to the project root, target relative to `dist/`. */
export interface Copy {
  from: string;
  to: string;
}

/** Removes a leading `build/` (or `./build/`) from a path; other paths stay unchanged. */
export declare function stripBuild(path: string): string;

/** Returns the `package.json` for `dist/`: without devDependencies, scripts and private, paths relative to `dist/`. */
export declare function distManifest(pkg: Record<string, unknown>): Record<string, unknown>;

/** Turns the `files` entries of the project's `package.json` into copy jobs. */
export declare function distCopies(files: string[]): Copy[];

/** Returns the folders below `dist/` that are emptied before copying. */
export declare function cleanTargets(copies: Copy[]): string[];

/** Extracts the package from `build/` and the project root into `dist/`. */
export declare function extract(root: string): void;

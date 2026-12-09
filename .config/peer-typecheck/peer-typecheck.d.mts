/**
 * .config/peer-typecheck/peer-typecheck.d.mts: ts-obsidian-log
 *
 * Types of the peer type check (`peer-typecheck.mjs`), so the tests in
 * `src/test/@config/peer-typecheck/` can import them with type checking.
 *
 *//*
 *  Issues:
 *  - #97 Check the minimum Obsidian version of the peer dependency
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/** The input of {@link tsconfigFor}. */
export interface TsconfigOptions {
  /** The path of the project's tsconfig to extend. */
  base:    string;
  /** The glob of the sources to check, e.g. `<root>/src/lib/**\/*.ts`. */
  include: string;
  /** The name of the peer dependency. */
  name:    string;
  /** The folder of the installed minimum version of the peer dependency. */
  dir:     string;
}

/** The tsconfig built by {@link tsconfigFor}. */
export interface Tsconfig {
  extends:         string;
  compilerOptions: { types: string[]; paths: Record<string, string[]> };
  include:         string[];
}

/** Returns the minimum version of a range: `>=x.y.z`, `^x.y.z`, `~x.y.z` or `x.y.z`. */
export declare function minimumVersion(range: string): string;

/** Returns the range of the peer dependency `name` from the parsed package.json. */
export declare function peerRange(pkg: unknown, name: string): string;

/** Builds the tsconfig that checks `include` against the peer dependency in `dir`. */
export declare function tsconfigFor(options: TsconfigOptions): Tsconfig;

/** Reads the name of the peer dependency from the command line arguments. */
export declare function parseArgs(argv: readonly string[]): string;

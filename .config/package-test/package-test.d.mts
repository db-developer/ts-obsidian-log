/**
 * .config/package-test/package-test.d.mts: ts-obsidian-log
 *
 * Types of the package test helpers (`package-test.mjs`), so the tests in
 * `src/test/@config/package-test/` can import them with type checking.
 *
 *//*
 *  Issues:
 *  - #56 Test the packed package as a consumer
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

/** A step of the package test: a command run in the consumer project. */
export interface Step {
  name: string;
  command: string;
  args: string[];
}

/** Returns the file name `npm pack` gives the package, e.g. `ts-obsidian-log-2.1.0.tgz`. */
export declare function tarballName(name: string, version: string): string;

/** Returns the files of the consumer project (file name → content) that installs the given `.tgz`. */
export declare function consumerFiles(tarball: string): Record<string, string>;

/**
 * Returns the steps of the package test, run in the consumer project. Every
 * step runs `node` with the given npm CLI (`npm-cli.js`) or `tsc` script, so
 * no shell is needed.
 */
export declare function consumerSteps(node: string, npmCli: string, tsc: string): Step[];

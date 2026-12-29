/**
 * src/test/templates/readme/keep-sourcemap.esbuild.d.mts: ts-obsidian-log
 *
 * Types of keep-sourcemap.esbuild.mjs: the part of an esbuild plugin that it uses.
 *
 *//*
 *  Issues:
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *
 *  © 2026, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
/** The part of the build object of esbuild that the plugin uses. */
export interface Build {
  initialOptions: { outfile: string };
  onEnd(callback: () => void): void;
}

/** The plugin of the example. */
export const keepSourcemap: { name: string; setup(build: Build): void };

/**
 * src/test/templates/readme/rollup.config.mjs: ts-obsidian-log
 *
 * Tested copy of the example in README.md, section "Rollup Example".
 *
 *//*
 *  Issues:
 *  - #134 Run the bundler examples of the README
 *
 *  © 2026, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import   resolve      from "@rollup/plugin-node-resolve";
import   typescript   from "@rollup/plugin-typescript";

export default {
  input: "src/main.ts",
  output: {
    file: "dist/main.js",
    format: "cjs",
  },
  plugins: [
    resolve(),
    typescript(),
  ],
  external: ["obsidian"],
};

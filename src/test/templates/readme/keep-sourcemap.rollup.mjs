/**
 * src/test/templates/readme/keep-sourcemap.rollup.mjs: ts-obsidian-log
 *
 * Tested copy of the Rollup plugin in README.md, section "Source line of
 * notice() in the developer tools".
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
// rollup.config.mjs, development build with output.sourcemap: "inline"
import   fs   from "node:fs";

const keepSourcemap = {
  name: "keep-sourcemap",
  writeBundle(options) {
    fs.appendFileSync(options.file, "\n/* nosourcemap */");
  },
};

export { keepSourcemap };

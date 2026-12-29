/**
 * src/test/templates/readme/keep-sourcemap.esbuild.mjs: ts-obsidian-log
 *
 * Tested copy of the esbuild plugin in README.md, section "Source line of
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
// esbuild.config.mjs
import   fs   from "node:fs";

const keepSourcemap = {
  name: "keep-sourcemap",
  setup(build) {
    build.onEnd(() => fs.appendFileSync(build.initialOptions.outfile, "\n/* nosourcemap */"));
  },
};

// in the build options of the development build
// sourcemap: "inline", plugins: [keepSourcemap],

export { keepSourcemap };

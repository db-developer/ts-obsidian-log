/**
 * src/test/templates/readme/esbuild.plugin-name.mjs: ts-obsidian-log
 *
 * Tested copy of the example in README.md, section "esbuild Configuration"
 * of "Build-time Injection of __PLUGIN_NAME__". The options in front of
 * "define" stand for the line "// ..." of the example.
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
import   esbuild   from "esbuild";

await esbuild.build({
  entryPoints: ["main.ts"],
  bundle: true,
  external: ["obsidian"],
  format: "cjs",
  outfile: "main.js",
  define: {
    __PLUGIN_NAME__: JSON.stringify("my-plugin"),
  },
});

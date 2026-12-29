/**
 * src/test/templates/readme/rollup.plugin-name.mjs: ts-obsidian-log
 *
 * Tested copy of the example in README.md, section "Rollup Configuration"
 * of "Build-time Injection of __PLUGIN_NAME__". The example shows only the
 * plugin; the rest is the configuration of rollup.config.mjs.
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
import   replace   from "@rollup/plugin-replace";
import   config    from "./rollup.config.mjs";

const injectPluginName =
replace({
  preventAssignment: true,
  values: {
    __PLUGIN_NAME__: JSON.stringify("my-plugin"),
  },
});

export default { ...config, plugins: [ injectPluginName, ...config.plugins ] };

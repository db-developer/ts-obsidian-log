/**
 * src/test/templates/readme/vitest.config.ts: ts-obsidian-log
 *
 * Tested copy of the Vitest configuration in README.md, section "Testing
 * plugins that use ts-obsidian-log". This project does not use it.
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
// vitest.config.ts
import   path           from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { obsidian: path.resolve(import.meta.dirname, "test/__mocks__/obsidian.ts") },
  },
  test: {
    server: { deps: { inline: ["ts-obsidian-log"] } },
  },
});

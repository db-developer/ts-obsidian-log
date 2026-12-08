/**
 * src/test/02.00.log.import.test.ts: ts-obsidian-log
 *
 * Import and existence checks of `src/lib/log.ts`; the kinds of test cases
 * are listed in the block before the test suite.
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #10 Add linting
 *  - #12 Export Notice from the Obsidian mock
 *  - #36 Preserve the caller's location in console output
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
// imports
import { fileURLToPath } from "node:url";
import   path            from "node:path";
import { Log           } from "../lib/log";

/**
 * Purpose of this test suite:
 * - The module can be imported without runtime errors
 * - The default export class `Log` is present
 * - The class exposes the expected public API
 * - Type exports are considered indirectly (not verifiable at runtime)
 * - The exported functions are present
 * - No logic tests; import and existence checks only
 */
describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  test("module can be imported without throwing (initial implementation)", () => {
    expect(Log).toBeDefined();
  });

  test("default export is a class (function) (initial implementation)", () => {
    expect(typeof Log).toBe("function");
  });

  test("Log exposes static init method (initial implementation)", () => {
    expect(typeof Log.init).toBe("function");
  });

  test("Log prototype exposes the logging functions as getters (#36)", () => {
    for (const name of [ "debug", "log", "info", "warn", "error" ]) {
      const descriptor = Object.getOwnPropertyDescriptor(Log.prototype, name);
      expect(typeof descriptor?.get, name).toBe("function");
    }
  });

  test("Log prototype exposes notice as a method (#36)", () => {
    expect(typeof Log.prototype.notice).toBe("function");
  });
});

// imports
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Log } from "../lib/log";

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

  test("module can be imported without throwing", () => {
    expect(Log).toBeDefined();
  });

  test("default export is a class (function)", () => {
    expect(typeof Log).toBe("function");
  });

  test("Log exposes static init method", () => {
    expect(typeof Log.init).toBe("function");
  });

  test("Log prototype exposes the logging functions as getters (#36)", () => {
    for (const name of [ "debug", "log", "info", "warn", "error" ]) {
      const descriptor = Object.getOwnPropertyDescriptor(Log.prototype, name);
      expect(typeof descriptor?.get, name).toBe("function");
    }
  });

  test("Log prototype exposes notice as a method", () => {
    expect(typeof Log.prototype.notice).toBe("function");
  });
});

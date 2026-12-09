/**
 * src/test/00.06.helpers.test.ts: ts-obsidian-log
 *
 * Tests of the test helper `testFileTitle()` in `src/test/helpers.ts`.
 *
 * Covers: the export, the parameter checks (`null`, `undefined`, no string,
 * no `file:` URL), the title of files directly in and below `src/test/`
 * (always with `/`), and the full path as fallback for files outside
 * `src/test/`.
 *
 *//*
 *  Issues:
 *  - #100 Helper for the describe title of the test files
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import { fileURLToPath,
         pathToFileURL } from "node:url";
import   path            from "node:path";
import { invalid,
         testFileTitle } from "./helpers";

// the folder src/test/, which contains this file and helpers.ts
const testDir = path.dirname(fileURLToPath(import.meta.url));

describe(testFileTitle(import.meta.url), () => {

  test("testFileTitle is exported and callable (#100)", () => {
    expect(typeof testFileTitle).toBe("function");
  });

  describe("parameter checks", () => {

    test("testFileTitle() throws a TypeError for null and undefined (#100)", () => {
      expect(() => testFileTitle(invalid<string>(null))).toThrow(new TypeError("testFileTitle: url must be a string, got null"));
      expect(() => testFileTitle(invalid<string>(undefined))).toThrow(new TypeError("testFileTitle: url must be a string, got undefined"));
    });

    test("testFileTitle() throws a TypeError for a value that is not a string (#100)", () => {
      expect(() => testFileTitle(invalid<string>(42))).toThrow(new TypeError("testFileTitle: url must be a string, got number"));
    });

    test("testFileTitle() throws a TypeError for a URL that is not a file: URL (#100)", () => {
      expect(() => testFileTitle("https://example.com/src/test/a.test.ts")).toThrow(TypeError);
    });
  });

  describe("titles", () => {

    test("a file directly in src/test/ gets its file name (#100)", () => {
      const url = pathToFileURL(path.join(testDir, "01.01.log.internal.test.ts")).href;
      expect(testFileTitle(url)).toBe("Running 01.01.log.internal.test.ts");
    });

    test("a file below src/test/ gets its relative path with / (#100)", () => {
      const url = pathToFileURL(path.join(testDir, "@config", "dist", "00.02.extract.test.ts")).href;
      expect(testFileTitle(url)).toBe("Running @config/dist/00.02.extract.test.ts");
    });

    test("a file outside src/test/ gets its full path (#100)", () => {
      const file = path.join(testDir, "..", "lib", "log.ts");
      expect(testFileTitle(pathToFileURL(file).href)).toBe(`Running ${file}`);
    });

    test("this file gets its own name (#100)", () => {
      expect(testFileTitle(import.meta.url)).toBe("Running 00.06.helpers.test.ts");
    });
  });

});

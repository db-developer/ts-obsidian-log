/**
 * src/test/00.50.package.exports.test.ts: ts-obsidian-log
 *
 * Tests of the project's `package.json` (outside the project code, so it
 * runs with the `00.<nn>` prefix; `00.50` leaves room for tests of further
 * tools before it).
 *
 * Covers: `"types"` is the first condition in every conditional `exports`
 * entry. Conditions are matched in order, and TypeScript requires `"types"`
 * to come first. `distManifest()` keeps the key order (tested in
 * `@config/dist/00.02.extract.test.ts`), so `dist/package.json` follows.
 *
 *//*
 *  Issues:
 *  - #39 Put the types condition first in exports
 *  - #71 Add file and function documentation headers as defined in the knowledge base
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
import { fileURLToPath } from "node:url";
import   path            from "node:path";
import   fs              from "node:fs";
import { testFileTitle } from "./helpers";

/** Path of the project's package.json, two levels above this file. */
const PACKAGE_JSON = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../package.json");

/**
 * Returns true for a plain object (not null, not an array).
 *
 * @param value - The value to check.
 * @returns `true` if `value` is a plain object.
 * @issues #39
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Collects every condition object in an `exports` value, with its path.
 * An object whose keys start with "." maps subpaths; any other object maps
 * conditions.
 *
 * @param value - An `exports` value or a part of it.
 * @param where - The path of `value` inside `package.json`, for messages.
 * @returns Every condition object with its path.
 * @issues #39
 */
function conditionObjects(value: unknown, where: string): { where: string; conditions: Record<string, unknown> }[] {
  if (!isObject(value)) return [];
  const isSubpathMap = Object.keys(value).some((key) => key.startsWith("."));
  const nested = Object.entries(value).flatMap(([ key, child ]) => conditionObjects(child, `${where}["${key}"]`));
  return isSubpathMap ? nested : [ { where, conditions: value }, ...nested ];
}

describe(testFileTitle(import.meta.url), () => {

  const manifest: unknown = JSON.parse(fs.readFileSync(PACKAGE_JSON, "utf8"));

  test("package.json has conditional exports (#39)", () => {
    expect(isObject(manifest) && isObject(manifest.exports)).toBe(true);
  });

  test("\"types\" is the first condition in every conditional exports entry (#39)", () => {
    const exportsValue = isObject(manifest) ? manifest.exports : undefined;
    const found = conditionObjects(exportsValue, "exports");

    expect(found.length).toBeGreaterThan(0);
    for (const { where, conditions } of found) {
      expect(Object.keys(conditions)[0], where).toBe("types");
    }
  });
});

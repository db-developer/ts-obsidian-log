/**
 * src/test/helpers.ts: ts-obsidian-log
 *
 * Helpers for the tests: pass deliberately invalid arguments to typed
 * parameters, use possibly undefined values without casts, and build the
 * title of the top-level `describe` of a test file.
 *
 *//*
 *  Issues:
 *  - #10 Add linting
 *  - #44 Enable the additional strict compiler options from the knowledge base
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

// the folder src/test/, which contains this file
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
/**
 * Returns `value` typed as `T`, so a test can pass a deliberately invalid
 * value (wrong type, unknown level, `null`, ...) to a typed parameter
 * (AGENTS.md section 6). Use it in tests only.
 *
 * @param value - The invalid value to pass on.
 * @returns The same value, typed as the parameter type `T` expected at the call site.
 * @issues #10
 */
export function invalid<T>(value: unknown): T {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- tests pass invalid input on purpose
  return value as T;
}

/**
 * Returns `value` if it is defined and throws otherwise, so a test can use a
 * value that the compiler types as possibly `undefined` (for example an
 * array element under `noUncheckedIndexedAccess`) without a non-null
 * assertion or a cast. A missing value fails the test with a clear message
 * instead of a `TypeError`. Use it in tests only.
 *
 * @param value - The value to check.
 * @param what - Describes the value for the error message, e.g. "the first listener".
 * @returns The same value, typed without `undefined`.
 * @throws Error if `value` is `undefined`.
 * @issues #44
 */
export function defined<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`expected ${what} to be defined`);
  return value;
}

/**
 * Returns the title of the top-level `describe` of a test file: `"Running "`
 * plus the path of the file relative to `src/test/`, with `/` on every
 * platform (e.g. `"Running @config/dist/00.02.extract.test.ts"`). For a file
 * outside `src/test/`, the full path is used. Use it in tests only:
 * `describe(testFileTitle(import.meta.url), () => { ... })`.
 *
 * @param url - The `file:` URL of the test file, i.e. `import.meta.url`.
 * @returns The title of the test file.
 * @throws TypeError if `url` is not a string or not a `file:` URL.
 * @issues #100
 */
export function testFileTitle(url: string): string {
  if (typeof url !== "string") {
    throw new TypeError(`testFileTitle: url must be a string, got ${url === null ? "null" : typeof url}`);
  }
  const file     = fileURLToPath(url);
  const relative = path.relative(TEST_DIR, file);
  const inside   = relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
  return `Running ${inside ? relative.split(path.sep).join("/") : file}`;
}

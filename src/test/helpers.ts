/**
 * src/test/helpers.ts: ts-obsidian-log
 *
 * Helpers for the tests: pass deliberately invalid arguments to typed
 * parameters, and use possibly undefined values without casts.
 *
 *//*
 *  Issues:
 *  - #10 Add linting
 *  - #44 Enable the additional strict compiler options from the knowledge base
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

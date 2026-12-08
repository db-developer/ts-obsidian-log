/**
 * Returns `value` typed as `T`, so a test can pass a deliberately invalid
 * value (wrong type, unknown level, `null`, ...) to a typed parameter
 * (AGENTS.md section 6). Use it in tests only.
 *
 * Issue: #10 (linting without unsafe `any` casts in tests)
 *
 * @param value - The invalid value to pass on.
 * @returns The same value, typed as the parameter type `T` expected at the call site.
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
 * Issue: #44 (strict compiler options from the knowledge base)
 *
 * @param value - The value to check.
 * @param what - Describes the value for the error message, e.g. "the first listener".
 * @returns The same value, typed without `undefined`.
 * @throws Error if `value` is `undefined`.
 */
export function defined<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`expected ${what} to be defined`);
  return value;
}

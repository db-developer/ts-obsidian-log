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

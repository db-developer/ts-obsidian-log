/**
 * Types of the sourcemap helpers (`sourcemap.mjs`), so the tests in
 * `src/test/@config/rollup/` can import them with type checking.
 *
 * Issue: #69 (the inline sourcemap points to sources outside the package)
 */

/**
 * Turns a source path of the sourcemap of `build/lib/index.js` (relative to
 * `build/lib/`, e.g. `../../src/lib/log.ts`) into a path relative to
 * `lib/` in the package (e.g. `../src/lib/log.ts`), so it stays inside the
 * package. Throws if the path would still leave the package.
 */
export declare function packageSourcePath(relativeSourcePath: string): string;

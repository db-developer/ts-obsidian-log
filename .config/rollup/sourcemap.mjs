/**
 *  .config/rollup/sourcemap.mjs: ts-obsidian-log
 *
 *  Helpers for the inline sourcemap of build/lib/index.js. The package in
 *  dist/ mirrors build/ (dist/lib/ = build/lib/), but its root is dist/,
 *  not the repository root: a source path that leads from build/lib/ to the
 *  repository root ("../../src/lib/log.ts") would leave the installed
 *  package. Rollup's output.sourcemapPathTransform uses packageSourcePath()
 *  to rewrite such paths relative to the package root ("../src/lib/log.ts").
 *  The sources themselves are included in the sourcemap (sourcesContent),
 *  so the paths need not exist.
 *
 *//*
 *  Issues:
 *  - #69 Bug: the inline sourcemap points to sources outside the package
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

/** From build/lib/ to the repository root. */
const REPOSITORY_ROOT = "../../";

/** From lib/ in the package to the package root. */
const PACKAGE_ROOT = "../";

/**
 * Turns a source path of the sourcemap of build/lib/index.js into a path
 * that stays inside the package.
 *
 * Issue: #69
 *
 * @param   {string} relativeSourcePath  path relative to build/lib/, as Rollup passes it
 * @returns {string}    the path relative to lib/ in the package, with forward slashes
 * @throws  {TypeError} if relativeSourcePath is no string
 * @throws  {Error}     if the path would leave the package
 */
export function packageSourcePath( relativeSourcePath ) {
  if ( typeof relativeSourcePath !== "string" ) {
    throw new TypeError( `packageSourcePath: relativeSourcePath must be a string, got ${ relativeSourcePath === null ? "null" : typeof relativeSourcePath }` );
  }
  const posix  = relativeSourcePath.replace( /\\/g, "/" );
  const result = posix.startsWith( REPOSITORY_ROOT ) ? PACKAGE_ROOT + posix.slice( REPOSITORY_ROOT.length ) : posix;
  if ( result.startsWith( REPOSITORY_ROOT )) {
    throw new Error( `packageSourcePath: "${ relativeSourcePath }" points outside the package` );
  }
  return result;
}

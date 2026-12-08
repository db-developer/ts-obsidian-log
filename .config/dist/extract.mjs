/**
 *  .config/dist/extract.mjs: ts-obsidian-log
 *
 *  Extracts the package from build/ into dist/ (knowledge base, note
 *  "5. strict project structure conventions", section "Build and
 *  distribution (TypeScript)"). Every tool builds into build/; this step
 *  copies only what is distributed into dist/, the package root for
 *  "npm pack" and "npm publish".
 *
 *  The "files" field of the project's package.json is the single source:
 *  entries below build/ are copied to the same path below dist/, other
 *  entries (README.md, ...) to dist/. dist/package.json is the project's
 *  package.json without devDependencies, scripts and private, with all
 *  paths relative to dist/.
 *
 *  stripBuild(), distManifest(), distCopies() and cleanTargets() are pure;
 *  extract() only adds the file system access.
 *
 *//*
 *  Issues:
 *  - #29 Build into build/ and extract the package into dist/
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
import fs   from "node:fs";
import path from "node:path";

/** Fields of the project's package.json that are not distributed. */
const REMOVED_FIELDS = [ "devDependencies", "scripts", "private" ];

/** Fields that contain paths to built files. */
const PATH_FIELDS = [ "main", "module", "types", "exports", "files" ];

const BUILD_PREFIX = /^(\.\/)?build\//;

/**
 * Names the type of a value for error messages.
 *
 * Issue: #29
 *
 * @param   {unknown} value
 * @returns {string}  type name for error messages
 */
function typeName( value ) {
  return value === null ? "null" : Array.isArray( value ) ? "array" : typeof value;
}

/**
 * Removes a leading "build/" (or "./build/") from a path.
 *
 * Issue: #29
 *
 * @param   {string} file
 * @returns {string}    the path relative to dist/; other paths unchanged
 * @throws  {TypeError} if file is no string
 */
export function stripBuild( file ) {
  if ( typeof file !== "string" ) {
    throw new TypeError( `stripBuild: file must be a string, got ${ typeName( file ) }` );
  }
  return file.replace( BUILD_PREFIX, "$1" );
}

/**
 * Makes every path in a value relative to dist/.
 *
 * Issue: #29
 *
 * @param   {unknown} value  a path, a list of paths or an object of paths (exports)
 * @returns {unknown}        the same structure with paths relative to dist/
 */
function stripPaths( value ) {
  if ( typeof value === "string" ) { return stripBuild( value ); }
  if ( Array.isArray( value ))     { return value.map( stripPaths ); }
  if ( value !== null && typeof value === "object" ) {
    return Object.fromEntries( Object.entries( value ).map(([ key, entry ]) => [ key, stripPaths( entry ) ]));
  }
  return value;
}

/**
 * Returns the package.json for dist/. The given object is not changed.
 *
 * Issue: #29
 *
 * @param   {Record<string, unknown>} pkg  the project's package.json
 * @returns {Record<string, unknown>}      without devDependencies, scripts and private, paths relative to dist/
 * @throws  {TypeError}                    if pkg is no object
 */
export function distManifest( pkg ) {
  if ( pkg === null || typeof pkg !== "object" || Array.isArray( pkg )) {
    throw new TypeError( `distManifest: pkg must be an object, got ${ typeName( pkg ) }` );
  }
  /** @type {Record<string, unknown>} */
  const manifest = {};
  for ( const [ key, value ] of Object.entries( pkg )) {
    if ( REMOVED_FIELDS.includes( key )) { continue; }
    manifest[ key ] = PATH_FIELDS.includes( key ) ? stripPaths( value ) : structuredClone( value );
  }
  return manifest;
}

/**
 * Turns the "files" entries of the project's package.json into copy jobs.
 *
 * Issue: #29
 *
 * @param   {string[]} files
 * @returns {import("./extract.d.mts").Copy[]} source relative to the project root, target relative to dist/
 * @throws  {TypeError} if files is no array of strings
 * @throws  {Error}     if an entry leaves the project root
 */
export function distCopies( files ) {
  if ( !Array.isArray( files )) {
    throw new TypeError( `distCopies: files must be an array, got ${ typeName( files ) }` );
  }
  return files.map(( from ) => {
    if ( typeof from !== "string" ) {
      throw new TypeError( `distCopies: every entry of files must be a string, got ${ typeName( from ) }` );
    }
    if ( path.posix.isAbsolute( from ) || path.posix.normalize( from ).startsWith( ".." )) {
      throw new Error( `distCopies: "${ from }" is outside the project root` );
    }
    return { from, to: stripBuild( from ) };
  });
}

/**
 * Returns the folders below dist/ that are emptied before copying: the first
 * path segment of every target in a folder. Files directly in dist/ (and
 * packages built there) are kept.
 *
 * Issue: #29
 *
 * @param   {import("./extract.d.mts").Copy[]} copies
 * @returns {string[]} each folder once, in order of appearance
 * @throws  {TypeError} if copies is no array
 */
export function cleanTargets( copies ) {
  if ( !Array.isArray( copies )) {
    throw new TypeError( `cleanTargets: copies must be an array, got ${ typeName( copies ) }` );
  }
  const folders = copies.map(( copy ) => copy.to.split( "/" )).filter(( parts ) => parts.length > 1).map(( parts ) => parts[ 0 ]);
  return [ ...new Set( folders ) ];
}

/**
 * Extracts the package into <root>/dist/.
 *
 * Issue: #29
 *
 * @param   {string} root  the project root
 * @throws  {TypeError}    if root is no string
 * @throws  {Error}        if a file listed in "files" does not exist
 */
export function extract( root ) {
  if ( typeof root !== "string" ) {
    throw new TypeError( `extract: root must be a string, got ${ typeName( root ) }` );
  }
  /** @type {Record<string, unknown>} */
  const pkg    = JSON.parse( fs.readFileSync( path.join( root, "package.json" ), "utf8" ));
  const copies = distCopies( /** @type {string[]} */ ( pkg.files ));
  const dist   = path.join( root, "dist" );

  for ( const folder of cleanTargets( copies )) {
    fs.rmSync( path.join( dist, folder ), { recursive: true, force: true });
  }
  for ( const { from, to } of copies ) {
    const source = path.join( root, from );
    if ( !fs.existsSync( source )) {
      throw new Error( `extract: ${ from } does not exist; run the build first` );
    }
    const target = path.join( dist, to );
    fs.mkdirSync( path.dirname( target ), { recursive: true });
    fs.cpSync( source, target, { recursive: true });
  }
  fs.writeFileSync( path.join( dist, "package.json" ), JSON.stringify( distManifest( pkg ), null, 2 ) + "\n" );
}

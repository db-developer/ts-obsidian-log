/**
 *  .config/peer-typecheck/peer-typecheck.mjs: ts-obsidian-log
 *
 *  Type check against the minimum version of a peer dependency: reads the
 *  minimum version from peerDependencies in package.json and builds the
 *  tsconfig that checks the library sources (src/lib/) against that
 *  version instead of the one in devDependencies. run.mjs is the command
 *  line entry; it installs the minimum version into a temporary folder.
 *
 *//*
 *  Issues:
 *  - #97 Check the minimum Obsidian version of the peer dependency
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/** The usage of the command line entry. */
const USAGE = "usage: node .config/peer-typecheck/run.mjs <peer dependency>";

/** A range with one lower bound: >=x.y.z, ^x.y.z, ~x.y.z or x.y.z. */
const LOWER_BOUND = /^\s*(?:>=|\^|~)?\s*v?(\d+\.\d+\.\d+)\s*$/;

/**
 * Describes the type of a value for an error message.
 *
 * @param   {unknown} value  the value
 * @returns {string}  "null" for null, otherwise the result of typeof
 * @issues #97
 */
function typeName( value ) {
  return value === null ? "null" : typeof value;
}

/**
 * Checks that a value is a non-empty string.
 *
 * @param   {string}  fn     the name of the calling function, for messages
 * @param   {string}  name   the name of the parameter, for messages
 * @param   {unknown} value  the value to check
 * @throws  {TypeError} if value is not a non-empty string
 * @issues #97
 */
function checkString( fn, name, value ) {
  if ( typeof value !== "string" || value === "" ) {
    throw new TypeError( `${ fn }: ${ name } must be a non-empty string, got ${ typeName( value ) }` );
  }
}

/**
 * Returns the minimum version of a version range.
 *
 * @param   {string} range  the range, e.g. ">=1.8.7"
 * @returns {string} the minimum version, e.g. "1.8.7"
 * @throws  {TypeError} if range is not a non-empty string
 * @throws  {Error}     if range is not >=x.y.z, ^x.y.z, ~x.y.z or x.y.z
 * @issues #97
 */
export function minimumVersion( range ) {
  checkString( "minimumVersion", "range", range );
  const match = LOWER_BOUND.exec( range );
  if ( !match?.[ 1 ]) {
    throw new Error( `minimumVersion: cannot read a minimum version from "${ range }"; use >=x.y.z, ^x.y.z, ~x.y.z or x.y.z` );
  }
  return match[ 1 ];
}

/**
 * Returns the range of a peer dependency from the contents of package.json.
 *
 * @param   {unknown} pkg   the parsed package.json
 * @param   {string}  name  the name of the peer dependency
 * @returns {string}  the range, e.g. ">=1.8.7"
 * @throws  {TypeError} if pkg is not an object or name is not a non-empty string
 * @throws  {Error}     if package.json has no such peer dependency
 * @issues #97
 */
export function peerRange( pkg, name ) {
  if ( typeof pkg !== "object" || pkg === null ) {
    throw new TypeError( `peerRange: pkg must be an object, got ${ typeName( pkg ) }` );
  }
  checkString( "peerRange", "name", name );
  const peers = /** @type {{ peerDependencies?: Record<string, unknown> }} */ ( pkg ).peerDependencies;
  const range = peers?.[ name ];
  if ( typeof range !== "string" ) {
    throw new Error( `peerRange: package.json has no peer dependency "${ name }"` );
  }
  return range;
}

/**
 * Builds the tsconfig of the check: it extends the project's tsconfig,
 * checks only the given sources, loads no global types and resolves the
 * peer dependency from the folder of its minimum version.
 *
 * @param   {import("./peer-typecheck.d.mts").TsconfigOptions} options
 * @returns {import("./peer-typecheck.d.mts").Tsconfig} the tsconfig
 * @throws  {TypeError} if options or one of its fields is invalid
 * @issues #97
 */
export function tsconfigFor( options ) {
  if ( typeof options !== "object" || options === null ) {
    throw new TypeError( `tsconfigFor: options must be an object, got ${ typeName( options ) }` );
  }
  const { base, include, name, dir } = options;
  checkString( "tsconfigFor", "base", base );
  checkString( "tsconfigFor", "include", include );
  checkString( "tsconfigFor", "name", name );
  checkString( "tsconfigFor", "dir", dir );
  return {
    extends:         base,
    compilerOptions: { types: [], paths: { [ name ]: [ dir ]}},
    include:         [ include ]
  };
}

/**
 * Reads the name of the peer dependency from the command line arguments.
 *
 * @param   {readonly string[]} argv  the arguments after the script name
 * @returns {string} the name of the peer dependency
 * @throws  {TypeError} if argv is not an array of strings
 * @throws  {Error}     with the usage if argv does not hold exactly one name
 * @issues #97
 */
export function parseArgs( argv ) {
  if ( !Array.isArray( argv ) || argv.some(( arg ) => typeof arg !== "string" )) {
    throw new TypeError( `parseArgs: argv must be an array of strings, got ${ typeName( argv ) }` );
  }
  const [ name ] = argv;
  if ( argv.length !== 1 || !name ) {
    throw new Error( USAGE );
  }
  return name;
}

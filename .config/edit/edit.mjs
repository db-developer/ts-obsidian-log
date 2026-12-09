/**
 *  .config/edit/edit.mjs: ts-obsidian-log
 *
 *  Bulk edit tool: exact text replacements in many files, keeping each
 *  file's line endings (CRLF or LF). Search and replacement texts are
 *  compared and inserted with LF, so a multi-line search text matches in
 *  CRLF files too. A search text must occur exactly once in each file, or
 *  as often as the edit's count says; otherwise no file is written.
 *  run.mjs is the command line entry.
 *
 *//*
 *  Issues:
 *  - #107 Tool for scripted bulk edits that keep line endings
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import   fs              from "node:fs";
import   path            from "node:path";
import { pathToFileURL } from "node:url";

/** The usage of the command line entry. */
const USAGE = "usage: node .config/edit/run.mjs <edits.json|edits.mjs> <file> ...";

/** Search texts longer than this are shortened in error messages. */
const MAX_SHOWN = 60;

/**
 * Describes the type of a value for an error message.
 *
 * @param   {unknown} value  the value
 * @returns {string}  "null" for null, otherwise the result of typeof
 * @issues #107
 */
function typeName( value ) {
  return value === null ? "null" : typeof value;
}

/**
 * Turns every CRLF into LF.
 *
 * @param   {string} text  the text
 * @returns {string} the text with LF line endings only
 * @issues #107
 */
function toLf( text ) {
  return text.replace( /\r\n/g, "\n" );
}

/**
 * Checks a list of edits.
 *
 * @param   {string}  fn     the name of the calling function, for messages
 * @param   {unknown} edits  the edits to check
 * @throws  {TypeError} if edits is not a non-empty array of valid edits
 * @issues #107
 */
function checkEdits( fn, edits ) {
  if ( !Array.isArray( edits ) || edits.length === 0 ) {
    throw new TypeError( `${ fn }: edits must be a non-empty array, got ${ Array.isArray( edits ) ? "an empty array" : typeName( edits ) }` );
  }
  edits.forEach(( edit, i ) => {
    const at = `${ fn }: edit ${ i + 1 }`;
    if ( typeof edit !== "object" || edit === null ) {
      throw new TypeError( `${ at } must be an object, got ${ typeName( edit ) }` );
    }
    if ( typeof edit.search !== "string" || edit.search === "" ) {
      throw new TypeError( `${ at }: search must be a non-empty string, got ${ typeName( edit.search ) }` );
    }
    if ( typeof edit.replace !== "string" ) {
      throw new TypeError( `${ at }: replace must be a string, got ${ typeName( edit.replace ) }` );
    }
    if ( "count" in edit && !( Number.isInteger( edit.count ) && edit.count > 0 )) {
      throw new TypeError( `${ at }: count must be a positive integer, got ${ String( edit.count ) }` );
    }
  });
}

/**
 * Returns the line ending of a text.
 *
 * @param   {string} text  the text
 * @returns {"\r\n" | "\n"} CRLF if the text contains one, otherwise LF
 * @throws  {TypeError} if text is no string
 * @issues #107
 */
export function detectEol( text ) {
  if ( typeof text !== "string" ) {
    throw new TypeError( `detectEol: text must be a string, got ${ typeName( text ) }` );
  }
  return text.includes( "\r\n" ) ? "\r\n" : "\n";
}

/**
 * Applies edits in order to a text and returns the result with the line
 * ending of the text.
 *
 * @param   {string} text   the text to edit
 * @param   {ReadonlyArray<{ search: string, replace: string, count?: number }>} edits  the edits
 * @returns {string}    the edited text
 * @throws  {TypeError} if a parameter is invalid
 * @throws  {Error}     if a search text does not occur exactly once (or count times)
 * @issues #107
 */
export function applyEdits( text, edits ) {
  if ( typeof text !== "string" ) {
    throw new TypeError( `applyEdits: text must be a string, got ${ typeName( text ) }` );
  }
  checkEdits( "applyEdits", edits );

  const eol    = detectEol( text );
  let   result = toLf( text );
  edits.forEach(( edit, i ) => {
    const search   = toLf( edit.search );
    const parts    = result.split( search );
    const found    = parts.length - 1;
    const expected = edit.count ?? 1;
    if ( found !== expected ) {
      const shown = search.length > MAX_SHOWN ? `${ search.slice( 0, MAX_SHOWN ) }...` : search;
      throw new Error( `applyEdits: edit ${ i + 1 }: expected ${ expected } occurrence(s) of "${ shown }", found ${ found }` );
    }
    result = parts.join( toLf( edit.replace ));
  });
  return eol === "\n" ? result : result.replace( /\n/g, eol );
}

/**
 * Applies edits to every file and writes the changed files. Reads and
 * edits all files first, so no file is written if an edit fails in one of
 * them.
 *
 * @param   {ReadonlyArray<string>} files  the files to edit
 * @param   {ReadonlyArray<{ search: string, replace: string, count?: number }>} edits  the edits
 * @returns {string[]}  the files whose text changed
 * @throws  {TypeError} if a parameter is invalid
 * @throws  {Error}     naming the file, if an edit fails in a file
 * @issues #107
 */
export function editFiles( files, edits ) {
  if ( !Array.isArray( files ) || !files.every(( file ) => typeof file === "string" )) {
    throw new TypeError( `editFiles: files must be an array of strings, got ${ Array.isArray( files ) ? "an array with other values" : typeName( files ) }` );
  }
  checkEdits( "editFiles", edits );

  const results = files.map(( file ) => {
    const before = fs.readFileSync( file, "utf8" );
    try {
      return { file, before, after: applyEdits( before, edits ) };
    } catch ( error ) {
      throw new Error( `${ file }: ${ error instanceof Error ? error.message : String( error ) }`, { cause: error });
    }
  });

  const changed = results.filter(( result ) => result.after !== result.before );
  for ( const { file, after } of changed ) {
    fs.writeFileSync( file, after, "utf8" );
  }
  return changed.map(( result ) => result.file );
}

/**
 * Splits the command line arguments into the edits file and the files to edit.
 *
 * @param   {ReadonlyArray<string>} argv  the arguments after the script name
 * @returns {{ editsFile: string, files: string[] }} the edits file and the files
 * @throws  {TypeError} if argv is not an array of strings
 * @throws  {Error}     with the usage, if fewer than two arguments are given
 * @issues #107
 */
export function parseArgs( argv ) {
  if ( !Array.isArray( argv ) || !argv.every(( arg ) => typeof arg === "string" )) {
    throw new TypeError( `parseArgs: argv must be an array of strings, got ${ Array.isArray( argv ) ? "an array with other values" : typeName( argv ) }` );
  }
  const [ editsFile, ...files ] = argv;
  if ( editsFile === undefined || files.length === 0 ) {
    throw new Error( USAGE );
  }
  return { editsFile, files };
}

/**
 * Loads the edits from a .json file or from the default export of an .mjs
 * file (where template literals make multi-line texts easy), and checks them.
 *
 * @param   {string} editsFile  the file with the edits
 * @returns {Promise<Array<{ search: string, replace: string, count?: number }>>} the edits
 * @throws  {TypeError} if editsFile is no string or the edits are invalid
 * @issues #107
 */
export async function loadEdits( editsFile ) {
  if ( typeof editsFile !== "string" ) {
    throw new TypeError( `loadEdits: editsFile must be a string, got ${ typeName( editsFile ) }` );
  }
  const edits = editsFile.endsWith( ".json" )
    ? JSON.parse( fs.readFileSync( editsFile, "utf8" ))
    : ( await import( pathToFileURL( path.resolve( editsFile )).href )).default;
  checkEdits( "loadEdits", edits );
  return edits;
}

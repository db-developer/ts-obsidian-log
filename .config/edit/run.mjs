/**
 *  .config/edit/run.mjs: ts-obsidian-log
 *
 *  Command line entry of the bulk edit tool:
 *  node .config/edit/run.mjs <edits.json|edits.mjs> <file> ...
 *  Prints every changed file; on an error, prints it and exits with code 1
 *  without writing any file. All logic lives in edit.mjs, which is tested.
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
import { editFiles,
         loadEdits,
         parseArgs } from "./edit.mjs";

try {
  const { editsFile, files } = parseArgs( process.argv.slice( 2 ));
  const changed              = editFiles( files, await loadEdits( editsFile ));
  for ( const file of changed ) console.log( `edited ${ file }` );
  console.log( `${ changed.length } of ${ files.length } file(s) changed` );
} catch ( error ) {
  console.error( `edit: ${ error instanceof Error ? error.message : String( error ) }` );
  process.exitCode = 1;
}

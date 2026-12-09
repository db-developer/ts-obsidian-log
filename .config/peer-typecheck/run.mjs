/**
 *  .config/peer-typecheck/run.mjs: ts-obsidian-log
 *
 *  Command line entry of the peer type check ("npm run typecheck:peer"):
 *  reads the minimum version of the named peer dependency from
 *  package.json, installs it into a temporary folder and type-checks
 *  src/lib/ against it. The temporary folder is removed afterwards. Exits
 *  with code 1 if a step fails. The version and the tsconfig come from
 *  peer-typecheck.mjs, which is tested. Needs network access.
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
import   fs            from "node:fs";
import   os            from "node:os";
import   path          from "node:path";
import { spawnSync   } from "node:child_process";
import { minimumVersion,
         parseArgs,
         peerRange,
         tsconfigFor } from "./peer-typecheck.mjs";

/**
 * Runs a command and throws if it fails.
 *
 * @param {string}   name     the name of the step, for messages
 * @param {string[]} args     the arguments for node
 * @param {string}   cwd      the directory to run the command in
 * @issues #97
 */
function run( name, args, cwd ) {
  console.log( `\n> peer type check: ${ name }` );
  const result = spawnSync( process.execPath, args, { cwd, stdio: "inherit" });
  if ( result.error ) {
    throw new Error( `peer type check: "${ name }" could not start: ${ result.error.message }` );
  }
  if ( result.status !== 0 ) {
    throw new Error( `peer type check: "${ name }" failed with exit code ${ result.status }` );
  }
}

/**
 * Turns a path into one with forward slashes, as tsconfig globs expect.
 *
 * @param   {string} file  the path
 * @returns {string} the path with forward slashes
 * @issues #97
 */
function slashed( file ) {
  return file.split( path.sep ).join( "/" );
}

const root   = process.cwd();
const npmCli = process.env.npm_execpath;
const tsc    = path.join( root, "node_modules", "typescript", "bin", "tsc" );

try {
  if ( !npmCli ) {
    throw new Error( "peer type check: npm_execpath is not set; start it with \"npm run typecheck:peer\"" );
  }
  const name    = parseArgs( process.argv.slice( 2 ));
  const pkg     = /** @type {unknown} */ ( JSON.parse( fs.readFileSync( path.join( root, "package.json" ), "utf8" )));
  const version = minimumVersion( peerRange( pkg, name ));

  const temp = fs.mkdtempSync( path.join( os.tmpdir(), "ts-obsidian-log-peer-typecheck-" ));
  try {
    run( `install ${ name }@${ version }`,
         [ npmCli, "install", "--no-save", "--no-package-lock", "--ignore-scripts", "--no-audit", "--no-fund",
           "--prefix", temp, `${ name }@${ version }` ], temp );

    const tsconfig = tsconfigFor({
      base:    slashed( path.join( root, ".config", "tsc", "tsconfig.json" )),
      include: slashed( path.join( root, "src", "lib" )) + "/**/*.ts",
      name,
      dir:     slashed( path.join( temp, "node_modules", name ))
    });
    const project = path.join( temp, "tsconfig.json" );
    fs.writeFileSync( project, JSON.stringify( tsconfig, null, 2 ));

    run( `type-check src/lib/ against ${ name }@${ version }`, [ tsc, "--project", project, "--noEmit" ], root );
  } finally {
    fs.rmSync( temp, { recursive: true, force: true });
  }
  console.log( `\npeer type check passed: src/lib/ against ${ name }@${ version }` );
} catch ( error ) {
  console.error( error instanceof Error ? error.message : error );
  process.exitCode = 1;
}

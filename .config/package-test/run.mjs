/**
 *  .config/package-test/run.mjs: ts-obsidian-log
 *
 *  Command line entry of the package test ("npm run test:package", after
 *  "npm run package"): lints dist/ with publint, then installs the .tgz
 *  from dist/ into a temporary consumer project and runs the steps there.
 *  The temporary project is removed afterwards. Exits with code 1 if a
 *  step fails. The files and steps come from package-test.mjs, which is
 *  tested.
 *
 *//*
 *  Issues:
 *  - #56 Test the packed package as a consumer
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
import   fs            from "node:fs";
import   os            from "node:os";
import   path          from "node:path";
import { spawnSync   } from "node:child_process";
import { consumerFiles,
         consumerSteps,
         tarballName } from "./package-test.mjs";

/**
 * Runs a step and throws if it fails.
 *
 * @param {import("./package-test.d.mts").Step} step
 * @param {string} cwd  the directory to run the step in
 * @issues #56
 */
function run( step, cwd ) {
  console.log( `\n> package test: ${ step.name }` );
  const result = spawnSync( step.command, step.args, { cwd, stdio: "inherit" });
  if ( result.error ) {
    throw new Error( `package test: "${ step.name }" could not start: ${ result.error.message }` );
  }
  if ( result.status !== 0 ) {
    throw new Error( `package test: "${ step.name }" failed with exit code ${ result.status }` );
  }
}

const root    = process.cwd();
/** @type {{ name: string, version: string }} */
const pkg     = JSON.parse( fs.readFileSync( path.join( root, "package.json" ), "utf8" ));
const tarball = path.join( root, "dist", tarballName( pkg.name, pkg.version ));
const npmCli  = process.env.npm_execpath;
const tsc     = path.join( root, "node_modules", "typescript", "bin", "tsc" );
const publint = path.join( root, "node_modules", "publint", "src", "cli.js" );

try {
  if ( !npmCli ) {
    throw new Error( "package test: npm_execpath is not set; start it with \"npm run test:package\"" );
  }
  if ( !fs.existsSync( tarball )) {
    throw new Error( `package test: ${ tarball } does not exist; run "npm run package" first` );
  }
  run({ name: "lint the package (publint)", command: process.execPath, args: [ publint, "--strict", "dist" ] }, root );

  const consumer = fs.mkdtempSync( path.join( os.tmpdir(), "ts-obsidian-log-package-test-" ));
  try {
    for ( const [ file, content ] of Object.entries( consumerFiles( tarball ))) {
      fs.writeFileSync( path.join( consumer, file ), content );
    }
    for ( const step of consumerSteps( process.execPath, npmCli, tsc )) {
      run( step, consumer );
    }
  } finally {
    fs.rmSync( consumer, { recursive: true, force: true });
  }
  console.log( "\npackage test passed" );
} catch ( error ) {
  console.error( error instanceof Error ? error.message : error );
  process.exitCode = 1;
}

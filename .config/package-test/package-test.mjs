/**
 *  .config/package-test/package-test.mjs: ts-obsidian-log
 *
 *  Tests the packed package as a consumer would use it ("npm run
 *  test:package"): a temporary consumer project installs the .tgz from
 *  dist/, checks its types with moduleResolution "bundler" and "node16",
 *  and runs the library in Node with a stub of "obsidian". The runtime
 *  check also verifies the banner and the inline sourcemap of index.js.
 *
 *  tarballName(), consumerFiles() and consumerSteps() are pure; run.mjs
 *  only adds the file system access and runs the steps.
 *
 *//*
 *  Issues:
 *  - #56 Test the packed package as a consumer
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #101 Add NoticeLevels and document the convention for notice() levels
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/**
 * Names the type of a value for error messages.
 *
 * @param   {unknown} value
 * @returns {string}  type name for error messages
 * @issues #56
 */
function typeName( value ) {
  return value === null ? "null" : typeof value;
}

/**
 * Checks that a parameter is a string.
 *
 * @param  {string}  fn     name of the checking function
 * @param  {string}  name   name of the parameter
 * @param  {unknown} value
 * @throws {TypeError}      if value is no string
 * @issues #56
 */
function requireString( fn, name, value ) {
  if ( typeof value !== "string" ) {
    throw new TypeError( `${ fn }: ${ name } must be a string, got ${ typeName( value ) }` );
  }
}

/**
 * Returns the file name "npm pack" gives the package.
 *
 * @param   {string} name     the package name, e.g. "ts-obsidian-log" or "@scope/example"
 * @param   {string} version  the package version
 * @returns {string}          e.g. "ts-obsidian-log-2.1.0.tgz", "scope-example-1.0.0.tgz"
 * @throws  {TypeError}       if name or version is no string
 * @issues #56
 */
export function tarballName( name, version ) {
  requireString( "tarballName", "name", name );
  requireString( "tarballName", "version", version );
  return `${ name.replace( /^@/, "" ).replace( "/", "-" ) }-${ version }.tgz`;
}

/** consumer.ts: uses every public export, so the type check covers them all. */
const CONSUMER_TS = [
  "import { Log, LogLevels, NoticeLevels } from \"ts-obsidian-log\";",
  "import type { LogLevel, LogSettings, NoticeLevel } from \"ts-obsidian-log\";",
  "",
  "const level: LogLevel = LogLevels.DEBUG;",
  "const settings: LogSettings = { loglevel: level };",
  "const logger: Log = Log.init(\"consumer\", settings);",
  "logger.setSettings({ loglevel: LogLevels.INFO });",
  "logger.info(\"info\", 1);",
  "logger.error(new Error(\"error\"), \"context\");",
  "const noticeLevel: NoticeLevel = \"success\";",
  "logger.notice(\"notice\", noticeLevel);",
  "logger.notice(\"saved\", NoticeLevels.SUCCESS);",
  "logger.notice(\"failed\", new Error(\"error\"));",
  "",
  "// @ts-expect-error -- not a log level: fails only if the types are checked, not any",
  "export const invalid: LogSettings = { loglevel: \"verbose\" };",
  "// @ts-expect-error -- not a member of NoticeLevels: a mistyped level does not compile",
  "export const mistyped = NoticeLevels.SUCESS;",
  ""
].join( "\n" );

/** register.mjs: registers the resolve hook (node --import ./register.mjs). */
const REGISTER_MJS = [
  "import { register } from \"node:module\";",
  "",
  "register(\"./hooks.mjs\", import.meta.url);",
  ""
].join( "\n" );

/** hooks.mjs: resolves "obsidian" to the stub; Obsidian provides it only inside the app. */
const HOOKS_MJS = [
  "export async function resolve(specifier, context, nextResolve) {",
  "  if (specifier === \"obsidian\") {",
  "    return { url: new URL(\"./obsidian-stub.mjs\", import.meta.url).href, shortCircuit: true };",
  "  }",
  "  return nextResolve(specifier, context);",
  "}",
  ""
].join( "\n" );

/** obsidian-stub.mjs: the part of the Obsidian API the library uses, recording each Notice. */
const OBSIDIAN_STUB_MJS = [
  "export const notices = [];",
  "",
  "export class Notice {",
  "  constructor(message) {",
  "    const classes = [];",
  "    this.message   = message;",
  "    this.classes   = classes;",
  "    this.messageEl = { addClass: (cls) => { classes.push(cls); } };",
  "    notices.push(this);",
  "  }",
  "}",
  ""
].join( "\n" );

/**
 * smoke.mjs: the console functions are replaced before the library loads,
 * because the library captures them at load.
 */
const SMOKE_MJS = [
  "import assert from \"node:assert/strict\";",
  "import fs from \"node:fs\";",
  "import path from \"node:path\";",
  "import { fileURLToPath } from \"node:url\";",
  "",
  "const original = { info: console.info, warn: console.warn, error: console.error };",
  "const calls = [];",
  "console.info = (...data) => { calls.push([ \"info\", ...data ]); };",
  "console.warn = (...data) => { calls.push([ \"warn\", ...data ]); };",
  "console.error = (...data) => { calls.push([ \"error\", ...data ]); };",
  "const { Log, LogLevels, NoticeLevels } = await import(\"ts-obsidian-log\");",
  "const { notices } = await import(\"obsidian\");",
  "Object.assign(console, original);",
  "",
  "// logging",
  "const logger = Log.init(\"smoke\", { loglevel: LogLevels.INFO });",
  "logger.info(\"hello\", 1);",
  "assert.deepEqual(calls.at(-1), [ \"info\", \"smoke\", \"hello\", 1 ], \"logger.info() prefixes the plugin name\");",
  "const error = new Error(\"failed\");",
  "logger.error(error, \"context\");",
  "assert.deepEqual(calls.at(-1), [ \"error\", \"smoke\", error, \"context\" ], \"logger.error() logs the error after the plugin name\");",
  "",
  "// notices",
  "logger.notice(\"saved\", NoticeLevels.SUCCESS);",
  "assert.equal(notices.length, 1, \"notice() shows a Notice\");",
  "assert.equal(notices[0].message, \"saved\", \"the Notice shows the message\");",
  "assert.deepEqual(notices[0].classes, [ \"notice-success\" ], \"the Notice has the class of its level\");",
  "",
  "// banner and inline sourcemap of index.js",
  "const entry = fileURLToPath(import.meta.resolve(\"ts-obsidian-log\"));",
  "const root = path.resolve(path.dirname(entry), \"..\");",
  "const pkg = JSON.parse(fs.readFileSync(path.join(root, \"package.json\"), \"utf8\"));",
  "const code = fs.readFileSync(entry, \"utf8\");",
  "const banner = `/*! ${ pkg.name } ${ pkg.version } | ${ pkg.license } | ${ pkg.homepage.replace(/#.*$/, \"\") } */`;",
  "assert.ok(code.startsWith(banner), `index.js starts with the banner ${ banner }`);",
  "const inline = /\\/\\/# sourceMappingURL=data:application\\/json;charset=utf-8;base64,(\\S+)\\s*$/.exec(code);",
  "assert.ok(inline, \"index.js ends with an inline sourcemap\");",
  "const map = JSON.parse(Buffer.from(inline[1], \"base64\").toString(\"utf8\"));",
  "assert.ok(map.sources.length > 0, \"the sourcemap lists sources\");",
  "for (const source of map.sources) {",
  "  const file = path.resolve(path.dirname(entry), source);",
  "  assert.ok(file.startsWith(root + path.sep), `the source ${ source } stays inside the package`);",
  "}",
  "assert.equal(map.sourcesContent?.length, map.sources.length, \"the sourcemap contains sourcesContent for every source\");",
  "assert.ok(map.sourcesContent.every((content) => typeof content === \"string\" && content.length > 0), \"no sourcesContent entry is empty\");",
  "",
  "console.log(\"smoke test passed\");",
  ""
].join( "\n" );

/**
 * Returns the tsconfig of the consumer project for one moduleResolution.
 *
 * @param   {"bundler" | "node16"} resolution  the moduleResolution to check with
 * @returns {string}                           tsconfig.<resolution>.json
 * @issues #56
 */
function tsconfig( resolution ) {
  return JSON.stringify({
    compilerOptions: {
      strict:           true,
      noEmit:           true,
      target:           "ES2022",
      module:           resolution === "bundler" ? "ESNext" : "node16",
      moduleResolution: resolution,
      types:            []
    },
    files: [ "consumer.ts" ]
  }, null, 2 ) + "\n";
}

/**
 * Returns the files of the consumer project.
 *
 * @param   {string} tarball  path of the .tgz to install
 * @returns {Record<string, string>} file name (relative to the consumer project) → content
 * @throws  {TypeError}       if tarball is no string
 * @issues #56
 */
export function consumerFiles( tarball ) {
  requireString( "consumerFiles", "tarball", tarball );
  const manifest = {
    name:         "consumer",
    private:      true,
    type:         "module",
    dependencies: { "ts-obsidian-log": `file:${ tarball.replace( /\\/g, "/" ) }` }
  };
  return {
    "package.json":          JSON.stringify( manifest, null, 2 ) + "\n",
    "tsconfig.bundler.json": tsconfig( "bundler" ),
    "tsconfig.node16.json":  tsconfig( "node16" ),
    "consumer.ts":           CONSUMER_TS,
    "register.mjs":          REGISTER_MJS,
    "hooks.mjs":             HOOKS_MJS,
    "obsidian-stub.mjs":     OBSIDIAN_STUB_MJS,
    "smoke.mjs":             SMOKE_MJS
  };
}

/**
 * Returns the steps of the package test, run in the consumer project. Every
 * step runs node, so no shell is needed.
 *
 * @param   {string} node    path of the node executable
 * @param   {string} npmCli  path of the npm CLI script (npm-cli.js)
 * @param   {string} tsc     path of the TypeScript compiler script (typescript/bin/tsc)
 * @returns {import("./package-test.d.mts").Step[]}
 * @throws  {TypeError}      if a parameter is no string
 * @issues #56
 */
export function consumerSteps( node, npmCli, tsc ) {
  requireString( "consumerSteps", "node", node );
  requireString( "consumerSteps", "npmCli", npmCli );
  requireString( "consumerSteps", "tsc", tsc );
  return [
    { name:    "install the package", command: node,
      args:    [ npmCli, "install", "--offline", "--legacy-peer-deps", "--ignore-scripts", "--no-audit", "--no-fund" ] },
    { name:    "check the types (moduleResolution bundler)", command: node,
      args:    [ tsc, "-p", "tsconfig.bundler.json" ] },
    { name:    "check the types (moduleResolution node16)", command: node,
      args:    [ tsc, "-p", "tsconfig.node16.json" ] },
    { name:    "run the library", command: node,
      args:    [ "--import", "./register.mjs", "smoke.mjs" ] }
  ];
}

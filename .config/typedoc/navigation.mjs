/**
 *  .config/typedoc/navigation.mjs: ts-obsidian-log
 *
 *  TypeDoc plugin for the generated Markdown API documentation (docs/API/).
 *  It adds the navigation line of the root files (README.md, ROADMAP.md, ...)
 *  to the top and the bottom of every Markdown page, and a markdownlint
 *  directive: generated pages repeat headings such as "Parameters" and
 *  "Returns" once per method, and contain HTML anchors.
 *
 *  All functions except load() are pure; load() only binds decorate() to
 *  TypeDoc's page event, so the plugin can be tested without TypeDoc.
 *
 *//*
 *  Issues:
 *  - #25 Generate the API documentation with TypeDoc
 *  - #58 Clean up outdated and repetitive code comments
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #136 Remove the links to AGENTS.md
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/** Root files linked by the navigation line, in the order of the other root files. */
const ROOT_FILES = [ "AI.md", "CHANGELOG.md", "LICENSE", "README.md", "ROADMAP.md" ];

/** Path from docs/API/ back to the project root. */
const ROOT_PATH = "../../";

/** Event fired after a page is rendered, just before it is written (MarkdownPageEvent.END, PageEvent.END). */
const END_PAGE = "endPage";

/**
 * Switches off two markdownlint rules: generated pages repeat headings by
 * design (MD024, e.g. overloads), and they contain HTML anchors (MD033,
 * option useHTMLAnchors).
 */
export const LINT_DIRECTIVE = "<!-- markdownlint-disable MD024 MD033 -->";

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE   = /^\s*(```|~~~)/;

/**
 * Checks that a parameter is a string.
 *
 * @param   {unknown} value
 * @param   {string}  name   parameter name for the error message
 * @returns {asserts value is string}
 * @throws  {TypeError}      if value is no string
 * @issues #25
 */
function assertString( value, name ) {
  if ( typeof value !== "string" ) {
    throw new TypeError( `${ name } must be a string, got ${ value === null ? "null" : typeof value }` );
  }
}

/**
 * Returns the headings of a Markdown page.
 *
 * @param   {string} markdown
 * @returns {{ level: number, text: string, line: number }[]} headings outside fenced code blocks
 * @issues #25
 */
function headings( markdown ) {
  /** @type {{ level: number, text: string, line: number }[]} */
  const found   = [];
  let   inFence = false;
  markdown.split( "\n" ).forEach(( line, index ) => {
    if ( FENCE.test( line )) { inFence = !inFence; return; }
    const match = inFence ? null : HEADING.exec( line );
    if ( match ) { found.push({ level: match[ 1 ].length, text: match[ 2 ], line: index }); }
  });
  return found;
}

/**
 * Turns a heading text into its GitHub anchor.
 *
 * @param   {string} text  heading text
 * @returns {string}       GitHub anchor without duplicate suffix
 * @issues #25
 */
function slug( text ) {
  return text.toLowerCase().replace( /[^\p{L}\p{N}\s_-]/gu, "" ).trim().replace( /\s/g, "-" );
}

/**
 * Returns the GitHub anchors of all headings outside fenced code blocks, in
 * order. Repeated headings get the suffixes "-1", "-2", ... like on GitHub.
 *
 * @param   {string}   markdown
 * @returns {string[]}
 * @throws  {TypeError} if markdown is no string
 * @issues #25
 */
export function headingAnchors( markdown ) {
  assertString( markdown, "markdown" );
  /** @type {Map<string, number>} */
  const seen = new Map();
  return headings( markdown ).map(( heading ) => {
    const base  = slug( heading.text );
    const count = seen.get( base ) ?? 0;
    seen.set( base, count + 1 );
    return count === 0 ? base : `${ base }-${ count }`;
  });
}

/**
 * Returns a navigation line: the jump link, then the links to the root files.
 *
 * @param   {string} jump  the "[\[TOP\]](...)" or "[\[BOTTOM\]](...)" link
 * @returns {string}       jump link, then links to the root files
 * @throws  {TypeError}    if jump is no string
 * @issues #25
 */
export function navigationLine( jump ) {
  assertString( jump, "jump" );
  const links = ROOT_FILES.map(( file ) => `[\\[${ file.replace( /\.md$/, "" ) }\\]](${ ROOT_PATH }${ file })` );
  return [ jump, ...links ].join( " • " );
}

/**
 * Adds the navigation line with "[BOTTOM]" below the first level 1 heading
 * and the one with "[TOP]" at the end of the page.
 *
 * @param   {string} markdown
 * @returns {string}
 * @throws  {TypeError} if markdown is no string
 * @throws  {Error}     if the page has no level 1 heading
 * @issues #25
 */
export function addNavigation( markdown ) {
  assertString( markdown, "markdown" );
  const found   = headings( markdown );
  const anchors = headingAnchors( markdown );
  const titleIndex = found.findIndex(( heading ) => heading.level === 1 );
  if ( titleIndex === -1 ) {
    throw new Error( "addNavigation: the page has no level 1 heading to place the navigation below" );
  }
  const lines  = markdown.split( "\n" );
  const top    = navigationLine( `[\\[BOTTOM\\]](#${ anchors[ anchors.length - 1 ] })` );
  const bottom = navigationLine( `[\\[TOP\\]](#${ anchors[ titleIndex ] })` );
  const at     = found[ titleIndex ].line + 1;
  const head   = lines.slice( 0, at ).join( "\n" );
  const body   = lines.slice( at ).join( "\n" ).trim();
  return `${ head }\n\n${ top }\n\n${ body ? `${ body }\n\n` : "" }${ bottom }\n`;
}

/**
 * Decorates a generated Markdown page: the markdownlint directive first,
 * then the page with its navigation lines.
 *
 * @param   {string} markdown
 * @returns {string}    the page with markdownlint directive and navigation lines
 * @throws  {TypeError} if markdown is no string
 * @throws  {Error}     if the page has no level 1 heading
 * @issues #25
 */
export function decorate( markdown ) {
  return `${ LINT_DIRECTIVE }\n\n${ addNavigation( markdown ) }`;
}

/**
 * Tells whether a generated page is a Markdown page.
 *
 * @param   {unknown} filename
 * @returns {boolean} true for a Markdown page, false otherwise (also for no string)
 * @issues #25
 */
export function isMarkdownPage( filename ) {
  return typeof filename === "string" && filename.endsWith( ".md" );
}

/**
 * Registers the plugin with TypeDoc.
 *
 * @param   {import("./navigation.d.mts").ApplicationLike} app  the TypeDoc application
 * @throws  {TypeError} if app is no object
 * @issues #25
 */
export function load( app ) {
  if ( app === null || typeof app !== "object" ) {
    throw new TypeError( `load: app must be the TypeDoc application, got ${ app === null ? "null" : typeof app }` );
  }
  app.renderer.on( END_PAGE, ( page ) => {
    if ( isMarkdownPage( page.filename )) { page.contents = decorate( page.contents ); }
  });
}

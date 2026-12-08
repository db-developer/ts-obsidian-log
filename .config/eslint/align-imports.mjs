/**
 *  .config/eslint/align-imports.mjs: ts-obsidian-log
 *
 *  ESLint rule `align-imports`: aligns blocks of import statements like a
 *  table, so they can be read at a glance. A block is a run of top-level
 *  import statements on consecutive lines. Within a block, the `from`
 *  column is aligned after the longest line; default imports are padded by
 *  two spaces, so their names line up with named imports; several names
 *  get one line each, indented under the first name. Side-effect imports
 *  (`import "./x"`) end a block. A block that contains a form the rule does
 *  not support (namespace import, default and named import, alias, inline
 *  `type`, empty braces, import attributes, comments, a missing semicolon,
 *  other code on the same line) is left unchanged and not reported.
 *  The convention is described in the knowledge base, note "3. strict
 *  coding conventions", section "Imports".
 *
 *//*
 *  Issues:
 *  - #80 Tool that aligns import blocks like a table
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

/** Line endings the aligned text may use. */
const LINE_ENDINGS = [ "\n", "\r\n" ];

/**
 * Returns the lines of a statement without the closing part (the padding,
 * `}` or two spaces, and the `from` clause).
 *
 * @param   {import("./align-imports.d.mts").ImportSpec} spec  the statement
 * @returns {string[]}  the lines of the statement
 * @issues #80
 */
function statementLines( spec ) {
  const head = `import ${ spec.typeOnly ? "type " : "" }`;
  if ( spec.kind === "default" ) return [ `${ head }  ${ spec.names[ 0 ] }` ];
  const indent = " ".repeat( head.length + 2 );
  return spec.names.map(( name, i ) =>
    ( i === 0 ? `${ head }{ ` : indent ) + name + ( i < spec.names.length - 1 ? "," : "" ));
}

/**
 * Returns the aligned text of a block of import statements.
 *
 * @param   {import("./align-imports.d.mts").ImportSpec[]} specs  the statements of the block
 * @param   {"\n" | "\r\n"} eol  the line ending
 * @returns {string}    the aligned text, without a line ending after the last statement
 * @throws  {TypeError} if specs is no array or eol is no supported line ending
 * @throws  {Error}     if specs is empty
 * @issues #80
 */
export function alignBlock( specs, eol ) {
  if ( !Array.isArray( specs )) {
    throw new TypeError( `alignBlock: specs must be an array, got ${ specs === null ? "null" : typeof specs }` );
  }
  if ( !LINE_ENDINGS.includes( eol )) {
    throw new TypeError( `alignBlock: eol must be "\\n" or "\\r\\n", got ${ JSON.stringify( eol ) ?? "undefined" }` );
  }
  if ( specs.length === 0 ) throw new Error( "alignBlock: a block needs at least one import" );
  const bodies = specs.map( statementLines );
  const column = Math.max( ...bodies.map( body => body[ body.length - 1 ].length ));
  return bodies.map(( body, i ) => {
    const closing = specs[ i ].kind === "default" ? "  " : " }";
    const last    = body[ body.length - 1 ].padEnd( column ) + closing + " from " + specs[ i ].source + ";";
    return [ ...body.slice( 0, -1 ), last ].join( eol );
  }).join( eol );
}

/**
 * Splits statements into blocks of statements on consecutive lines.
 *
 * @template {import("./align-imports.d.mts").Statement} T
 * @param   {T[]} statements  the statements, in source order
 * @returns {T[][]}     the blocks
 * @throws  {TypeError} if statements is no array
 * @issues #80
 */
export function splitBlocks( statements ) {
  if ( !Array.isArray( statements )) {
    throw new TypeError( `splitBlocks: statements must be an array, got ${ statements === null ? "null" : typeof statements }` );
  }
  const blocks = [];
  for ( const statement of statements ) {
    const block = blocks[ blocks.length - 1 ];
    if ( block && block[ block.length - 1 ].endLine + 1 === statement.startLine ) block.push( statement );
    else blocks.push([ statement ]);
  }
  return blocks;
}

/**
 * Returns the spec of an import declaration, or null if the rule does not
 * support its form.
 *
 * @param   {import("eslint").SourceCode} sourceCode  the source code
 * @param   {any} node  the ImportDeclaration
 * @returns {import("./align-imports.d.mts").ImportSpec | null}  the spec, or null
 * @issues #80
 */
function importSpec( sourceCode, node ) {
  const text       = sourceCode.getText( node );
  const before     = sourceCode.getTokenBefore( node, { includeComments: true });
  const after      = sourceCode.getTokenAfter( node, { includeComments: true });
  const alone      = ( !before || before.loc.end.line < node.loc.start.line ) &&
                     ( !after  || after.loc.start.line > node.loc.end.line );
  const specifiers = node.specifiers;
  if ( !alone || !text.endsWith( ";" ) || sourceCode.getCommentsInside( node ).length > 0 ||
       node.attributes.length > 0 || specifiers.length === 0 ) return null;
  const source   = sourceCode.getText( node.source );
  const typeOnly = node.importKind === "type";
  if ( specifiers.length === 1 && specifiers[ 0 ].type === "ImportDefaultSpecifier" ) {
    return { kind: "default", names: [ specifiers[ 0 ].local.name ], source, typeOnly };
  }
  const named = specifiers.every( s => s.type === "ImportSpecifier" && s.importKind !== "type" &&
                                       s.imported.type === "Identifier" && s.imported.name === s.local.name );
  return named ? { kind: "named", names: specifiers.map( s => s.local.name ), source, typeOnly } : null;
}

/** @type {import("eslint").Rule.RuleModule} */
export const alignImportsRule = {
  meta: {
    type: "layout",
    docs: { description: "Align blocks of import statements like a table" },
    fixable: "whitespace",
    schema: [],
    messages: { notAligned: "Import block is not aligned like a table." },
  },
  create( context ) {
    const sourceCode = context.sourceCode;
    return {
      Program( program ) {
        const eol        = sourceCode.text.includes( "\r\n" ) ? "\r\n" : "\n";
        // side-effect imports are no part of a block: they end it
        const statements = program.body
          .filter( node => node.type === "ImportDeclaration" && !/^import\s*["']/.test( sourceCode.getText( node )))
          .map( node => ({ node, spec: importSpec( sourceCode, node ), startLine: node.loc.start.line, endLine: node.loc.end.line }));
        for ( const block of splitBlocks( statements )) {
          if ( block.some( statement => statement.spec === null )) continue;
          const range    = [ block[ 0 ].node.range[ 0 ], block[ block.length - 1 ].node.range[ 1 ] ];
          const expected = alignBlock( block.map( statement => statement.spec ), eol );
          if ( sourceCode.text.slice( range[ 0 ], range[ 1 ] ) === expected ) continue;
          context.report({
            node: block[ 0 ].node,
            messageId: "notAligned",
            fix: fixer => fixer.replaceTextRange( range, expected ),
          });
        }
      },
    };
  },
};

/** The plugin with the rule `align-imports`. */
export default { rules: { "align-imports": alignImportsRule } };

/**
 * .config/eslint/align-imports.d.mts: ts-obsidian-log
 *
 * Types of the ESLint rule that aligns import blocks like a table
 * (`align-imports.mjs`), so the tests in `src/test/@config/eslint/` can
 * import it with type checking.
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
import type { ESLint,
              Rule } from "eslint";

/** An import statement that can be aligned. */
export interface ImportSpec {
  /** `default`: `import name from ...`; `named`: `import { a, b } from ...` */
  kind: "default" | "named";
  /** the imported name (`default`) or names (`named`), at least one */
  names: string[];
  /** the source with its quotes, e.g. `"node:path"` */
  source: string;
  /** `import type { ... }` */
  typeOnly: boolean;
}

/** The lines a statement spans, 1-based. */
export interface Statement {
  startLine: number;
  endLine: number;
}

/**
 * Returns the aligned text of a block of import statements: the `from`
 * column is aligned after the longest line, several names get one line
 * each.
 */
export declare function alignBlock(specs: ImportSpec[], eol: "\n" | "\r\n"): string;

/** Splits statements into blocks of statements on consecutive lines. */
export declare function splitBlocks<T extends Statement>(statements: T[]): T[][];

/** The rule `align-imports`. */
export declare const alignImportsRule: Rule.RuleModule;

/** The plugin with the rule `align-imports`. */
declare const plugin: ESLint.Plugin;
export default plugin;

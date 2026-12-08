/**
 * .config/typedoc/navigation.d.mts: ts-obsidian-log
 *
 * Types of the TypeDoc navigation plugin (`navigation.mjs`), so the tests in
 * `src/test/@config/typedoc/` can import it with type checking.
 *
 *//*
 *  Issues:
 *  - #25 Generate the API documentation with TypeDoc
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

/** The markdownlint directive placed at the top of every generated page. */
export declare const LINT_DIRECTIVE: string;

/** Returns the GitHub anchors of all headings outside code blocks, in order. */
export declare function headingAnchors(markdown: string): string[];

/** Returns the navigation line: the jump link, then links to the root files. */
export declare function navigationLine(jump: string): string;

/** Adds the navigation line below the first level 1 heading and at the end. */
export declare function addNavigation(markdown: string): string;

/** Adds the markdownlint directive and the navigation lines to a page. */
export declare function decorate(markdown: string): string;

/** Tells whether a page is a Markdown page (and not an HTML page). */
export declare function isMarkdownPage(filename: string): boolean;

/** The part of a TypeDoc page event the plugin uses. */
export interface PageLike {
  filename: string;
  contents: string;
}

/** The part of the TypeDoc application the plugin uses. */
export interface ApplicationLike {
  renderer: {
    on(event: string, callback: (page: PageLike) => void): void;
  };
}

/** Registers the plugin with TypeDoc. */
export declare function load(app: ApplicationLike): void;

/**
 * src/test/00.00.sequence.of.test.ts: ts-obsidian-log
 *
 * The only test file Vitest discovers. It imports the numbered test files
 * in the fixed, staged order: preconditions (tools and configuration),
 * module loading, imports, exports, `null` / `undefined` parameter checks,
 * and only then functional tests (AGENTS.md section 6).
 *
 * Covers: no test cases of its own; it sets the order of all test suites.
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #17 Debug warning is never shown
 *  - #22 Add setSettings() to replace the logger settings
 *  - #25 Generate the API documentation with TypeDoc
 *  - #29 Build into build/ and extract the package into dist/
 *  - #36 Preserve the caller's location in console output
 *  - #39 Put the types condition first in exports
 *  - #56 Test the packed package as a consumer
 *  - #69 Bug: the inline sourcemap points to sources outside the package
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #97 Check the minimum Obsidian version of the peer dependency
 *  - #100 Helper for the describe title of the test files
 *  - #107 Tool for scripted bulk edits that keep line endings
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
// ensure tests will be run in the right order
import "./@config/typedoc/00.01.navigation.test";
import "./@config/dist/00.02.extract.test";
import "./@config/rollup/00.03.sourcemap.test";
import "./@config/package-test/00.04.package-test.test";
import "./@config/eslint/00.05.align-imports.test";
import "./00.06.helpers.test";
import "./@config/edit/00.07.edit.test";
import "./@config/peer-typecheck/00.08.peer-typecheck.test";
import "./00.50.package.exports.test";
import "./01.01.log.internal.test";
import "./02.00.log.import.test";
import "./02.02.log.init.test";
import "./03.01.log.public-methods.test";
import "./03.02.log.debug-warning.test";
import "./03.03.log.set-settings.test";
import "./03.04.log.console-binding.test";
import "./04.01.log.notice.test";
import "./99.00.index.test";
import "./99.01.readme.examples.test";
import "./99.02.readme.test";
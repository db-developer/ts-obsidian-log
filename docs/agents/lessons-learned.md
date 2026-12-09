# Lessons learned

## Entries

### 2026-12-07 – Dependency updates can need a newer Node in CI

**Context:** #13 raised the devDependencies (among them `jsdom` 31). Build and tests passed locally on Node 24, but CI on Node 20 failed while loading the tests (`undici`: `Cannot read properties of undefined (reading 'bind')`).
**Insight:** Local checks do not cover the Node version of the GitHub workflows.
**For future sessions:** When updating dependencies, compare their `engines` requirements with the Node version in `.github/workflows/` and watch the CI run after the push (`gh run watch`).

### 2026-12-07 – Source files use CRLF line endings

**Context:** Lint fixes for #10 were applied with a PowerShell script that replaced multi-line anchors containing `\n`; the anchors were not found.
**Insight:** The files in `src/` are checked out with CRLF (`core.autocrlf`), while new files written by tools have LF. Multi-line anchors must match the actual line endings.
**For future sessions:** In scripted replacements, normalize the content to LF, replace, and write it back with CRLF; check line endings first with a count of `\r\n`.

### 2026-12-07 – Red phase: leftover spy calls and caught values in tests

**Context:** Story #20 (`error()` and `notice()` accept `unknown`), red phase in `03.01` and `04.01`.
**Insight:** When an assertion fails before `spy.mockRestore()`, the spy stays installed, and the next `vi.spyOn(console, ...)` returns the same spy with the old calls. Later tests in the red phase then show calls from earlier tests. ESLint (`@typescript-eslint/only-throw-error`) also forbids `throw "text"` in tests.
**For future sessions:** Read red-phase failures with leftover calls as a side effect, not as a second defect (or restore spies in `afterEach`). To test a value caught in a `catch` block, declare it as `const caught: unknown = ...` instead of throwing a non-`Error`.

### 2026-12-07 – npm needs minutes before a new version is visible

**Context:** Release 2.0.0 through the GitHub release workflow.
**Insight:** The workflow's `npm publish` succeeded (`+ ts-obsidian-log@2.0.0`, "Your package is being processed and may take a few minutes to become available"), but `npm view` showed only the old version for about two to three minutes, even with `--prefer-online`.
**For future sessions:** Check the publish step's log first. If it ends with `+ <name>@<version>`, the release worked; poll `npm view <name>@<version> version --prefer-online` for a few minutes before suspecting a failure.

### 2026-12-08 – TypeDoc Markdown output: heading depth and shared page event

**Context:** Generating `docs/API/API.md` with TypeDoc 0.28 and `typedoc-plugin-markdown` 4 (#25), with a local plugin that adds the navigation lines.
**Insight:** Markdown headings end at level 6. With group headings ("Classes", "Methods"), overloads put "Call Signature", "Parameters" and "Returns" on the same level, so markdownlint MD024 fails even with `siblings_only`; `hideGroupHeadings` reduces it, overload signatures still repeat. Tables for interface properties and type declarations add `<a id>` anchors (MD033). TypeDoc's HTML output and the Markdown output fire the same `endPage` event, so a Markdown plugin must check the file name. Unknown block tags such as `@future` and links to unexported symbols cause warnings.
**For future sessions:** Use `hideGroupHeadings`, `parametersFormat: "table"`, list format for properties, and `<!-- markdownlint-disable MD024 -->` on generated pages. In page event listeners, handle only `.md` files. Fix comment warnings in the source comments, not by suppressing them.

### 2026-12-08 – An unanchored `dist/` in .gitignore hides tool folders

**Context:** Moving the package extraction to `.config/dist/` with tests in `src/test/@config/dist/` (#29).
**Insight:** The `.gitignore` entry `dist/` matches every folder named `dist` at any depth, so the new script and its tests did not show up in `git status` at all; only a missing `??` line revealed it. ESLint's flat config pattern `dist/**` matches the root folder only, so lint did not notice.
**For future sessions:** Anchor ignore entries for root folders (`/dist/`, `/build/`), and check `git status` for every new file before committing; `git check-ignore -v <file>` shows which rule hides a file.

### 2026-12-08 – Release: `--target` and npm tarball delay

**Context:** Release 2.0.1 (#31) through the GitHub release workflow, first run of `npm publish ./dist`.
**Insight:** `gh release create <tag> --target <short SHA>` fails with HTTP 422 ("Release.target_commitish is invalid"); `--target` needs a branch name or the full commit SHA. After publishing, `npm view` showed the new version within a minute, but `npm pack <name>@<version>` returned 404 for about four minutes.
**For future sessions:** Use `--target master` (or the full SHA). To inspect a published tarball, poll `npm pack` for several minutes before suspecting a failed release.

### 2026-12-08 – Read the decisions before a review

**Context:** A code review proposed an `engines` field and keeping the inline sourcemap out of production; both had already been decided against in the project plan.
**Insight:** Review findings must be checked against the section "Decisions" of `docs/agents/project-plan.md`; otherwise they reopen settled questions.
**For future sessions:** Before reviewing or rating the project, read the decisions in the project plan and mark findings that touch a decision as such.

### 2026-12-08 – Vitest cannot spy on getters that return functions

**Context:** #36 turned the logging methods into getters. The README first advised `vi.spyOn(log, "info", "get")` without checking it.
**Insight:** `vi.spyOn(log, "info")` reads the getter without an instance and crashes. `vi.spyOn(log, "info", "get")` works at runtime, but Vitest's types reject it for function-valued properties. Tests spy on `console` before the library is loaded, since it captures the console functions at load time.
**For future sessions:** Verify every testing advice in the documentation with a test that type-checks before writing it down.

### 2026-12-08 – Release: npm view can also lag behind

**Context:** Release 2.1.0 (#52). The release workflow had published the package.
**Insight:** Unlike for 2.0.1, `npm view ts-obsidian-log@2.1.0` also returned 404 right after the workflow finished, and `dist-tags` still showed the old version; `npm pack` succeeded after about two and a half minutes, then `npm view` showed 2.1.0 as `latest`.
**For future sessions:** After a release, poll `npm pack` (and `npm view`) for several minutes; a 404 or an old `latest` right after a green release workflow is not yet a failure. The log line `+ <name>@<version>` of the step "Publish to npm" confirms the upload.

### 2026-12-08 – TypeDoc: relative links and duplicate heading anchors

**Context:** #58, revising the TSDoc comments and the generated `docs/API/API.md`.
**Insight:** (1) A relative link in a TSDoc comment (e.g. `../../README.md#...`) makes TypeDoc copy the target into `docs/API/_media/` and link the copy; in the HTML output it is a raw `.md` file. (2) Headings that differ only in case (`#### loglevel` property, `## LogLevel` type) get anchors from typedoc-plugin-markdown that do not match GitHub's numbering, so in-page links land on the wrong section. `useHTMLAnchors: true` writes explicit anchors (needs markdownlint MD033 off in the generated page).
**For future sessions:** Link to the README with its absolute GitHub URL. After changing the TypeDoc output, check in-page links whose targets share a slug, and keep `useHTMLAnchors` on.

### 2026-12-08 – Vitest loads packages from node_modules without aliases

**Context:** #59, writing the README section on testing plugins that use ts-obsidian-log; checked in a consumer project.
**Insight:** Vitest externalizes packages in `node_modules` and loads them with Node.js directly. A `resolve.alias` (e.g. for `obsidian`) then does not apply inside the package, and `vi.resetModules()` does not reload it: the test fails with `Cannot find package 'obsidian'`. `test.server.deps.inline: ["ts-obsidian-log"]` makes Vitest process the package, so the alias and module reset work.
**For future sessions:** Check testing instructions for consumers in a small consumer project (install the `.tgz` from `npm run package`), with and without the suggested option, before documenting them.

### 2026-12-08 – Run npm from a Node script without a shell

**Context:** `.config/package-test/run.mjs` (#56) runs `npm install` in a temporary consumer project with `spawnSync`.
**Insight:** On Windows, `npm` is `npm.cmd`; `spawnSync("npm", ...)` fails without `shell: true`. Inside an npm script, `process.env.npm_execpath` is the path of `npm-cli.js`, so `spawnSync(process.execPath, [ npm_execpath, ... ])` works on every platform without a shell. To run `run.mjs` directly (e.g. for a negative proof on a modified `dist/`), set `npm_execpath` by hand.
**For future sessions:** Start npm, tsc and other Node CLIs from scripts as `node <script>`, not through a shell.

### 2026-12-08 – sed -i in Git Bash drops CRLF line endings

**Context:** #71 changed many CRLF source files with shell scripts.
**Insight:** `sed -i` in Git Bash rewrites a CRLF file with LF line endings; perl with `-i` and `:raw` I/O keeps them. A pattern such as `^ \*/` for the end of a doc comment also matches the `*//*` line of the file headers.
**For future sessions:** Edit CRLF files with the Edit tool or perl, not `sed -i`; check line endings with `file` after bulk edits.


### 2026-12-08 – Issue numbers at the start of a wrapped Markdown line

**Context:** #65, a new entry in `docs/design-decisions.md`.
**Insight:** A wrapped paragraph line that starts with `#65` is read as a heading without a space (markdownlint MD018).
**For future sessions:** When wrapping Markdown, never start a line with an issue number; write `Issue #65` or move the break.

### 2026-12-08 – gh: pass multi-line bodies as a file

**Context:** #63, editing the issue text with `gh issue edit --body $b` in PowerShell.
**Insight:** The output of `gh issue view ... -q .body` is an array of lines in PowerShell; passed to `--body`, every line becomes an argument, and a line starting with `- ` is read as a flag. The issue stays unchanged.
**For future sessions:** Write issue and Pull Request texts to a file in the scratchpad (`Set-Content -Encoding utf8NoBOM`) and pass them with `--body-file`.

### 2026-12-08 – Code style: alignment is intended, config commit after formatting
**Context:** #61 added ESLint style rules (import-x, @stylistic).
**Insight:** The code is aligned like a table on purpose, not only in import blocks (declarations, case branches, arguments); @stylistic/no-multi-spaces reports all of it, so the rule is not used. A configuration commit that adds lint rules fails lint until the code is formatted.
**For future sessions:** Never enable rules or formatters that remove alignment (no-multi-spaces, Prettier). Commit the formatting before the rule change, so every commit passes lint.

### 2026-12-08 – ESLint rules are tested with RuleTester inside Vitest
**Context:** #80 added the local ESLint rule `local/align-imports` in `.config/eslint/`.
**Insight:** ESLint's `RuleTester` runs inside Vitest without setup, because `globals: true` provides `describe` and `it`; pass `languageOptions: { parser: tseslint.parser }` for TypeScript syntax. Both parsers always provide `node.attributes` on an ImportDeclaration, so a fallback for it is an uncovered branch. Hand-aligned import blocks are easy to get wrong: the `from` column follows the last line of each statement.
**For future sessions:** Test custom ESLint rules with `RuleTester` in the staged test sequence. Do not align import blocks by hand: run `npm run lint:fix`.

### 2026-12-09 – Agents can check the developer tools in the test vault
**Context:** #64, checking whether the developer tools show the caller's line for `notice()` in a plugin.
**Insight:** The test vault `development` can be driven completely through the Obsidian CLI: `eval` writes plugin files with the vault adapter, `app.plugins.enablePlugin()` enables them for the session, and `require("electron").remote` opens the developer tools, takes screenshots (`devToolsWebContents.capturePage()`) and reads the console (`executeJavaScript`). Obsidian strips inline sourcemaps from plugins unless `main.js` ends with `/* nosourcemap */`; bundler `footer` options write before the sourcemap comment. In PowerShell strings, `\s` in a JavaScript regular expression lost its backslash.
**For future sessions:** Check behavior in Obsidian yourself in the test vault (knowledge-base note 10.200.05) instead of asking the user; pass JavaScript with regular expressions to the CLI in single-quoted here-strings or base64.

### 2026-12-09 – Checking editor diagnostics and files outside the tsconfig
**Context:** #79, fix on save with the ESLint extension in VS Code.
**Insight:** `code --reuse-window <file>` opens a file in the running VS Code, and the IDE diagnostics tool then shows the ESLint extension's findings; the extension checks open files only. Type-aware ESLint rules (`projectService`) fail with `was not found by the project service` for a file outside the tsconfig, in the editor and in `npm run lint`. The Edit tool removes trailing whitespace from the text it writes. Saving in the editor cannot be triggered by an agent.
**For future sessions:** Check editor integration with `code --reuse-window` plus diagnostics; let the user save, then compare with `git diff`. Keep scratch files in `src/tmp/` (ignored by git and ESLint). Write deliberate trailing spaces with PowerShell, not the Edit tool.

### 2026-12-09 – PowerShell aliases shadow short helper functions
**Context:** #88, updating the project plan with a helper function named `R` around `Invoke-VaultReplace`.
**Insight:** `R` is a built-in alias of `Invoke-History`; aliases take precedence over functions, so every call failed with "no positional parameter" and nothing changed. The same applies to `rd`, `rm`, `del`, `sc` and other short names.
**For future sessions:** Name helper functions with an unused Verb-Noun name (e.g. `Set-PlanText`), never with one or two letters.
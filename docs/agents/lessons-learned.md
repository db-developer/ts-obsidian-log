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

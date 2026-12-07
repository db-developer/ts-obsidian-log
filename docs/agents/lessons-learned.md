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

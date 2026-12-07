# Lessons learned

## Entries

### 2026-12-07 – Dependency updates can need a newer Node in CI

**Context:** #13 raised the devDependencies (among them `jsdom` 31). Build and tests passed locally on Node 24, but CI on Node 20 failed while loading the tests (`undici`: `Cannot read properties of undefined (reading 'bind')`).
**Insight:** Local checks do not cover the Node version of the GitHub workflows.
**For future sessions:** When updating dependencies, compare their `engines` requirements with the Node version in `.github/workflows/` and watch the CI run after the push (`gh run watch`).

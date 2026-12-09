# AGENTS.md

## Environment

- You run inside GitHub Copilot in VS Code. The tools and skills available here
  likely differ from the ones you learned during training.
- Use only tools and skills that appear in your current tool list. Before every
  tool call or skill invocation, check that it exists. Never guess tool names.
- Read source files with the `view` tool. There is no `read_file` tool.
- Notes in Obsidian vaults are accessed only with the `obsidian-vault` skill
  (see section 2).
- If a tool or skill you need is missing, say so and ask instead of trying a
  substitute.

---

## 1. Project

`ts-obsidian-log` is a TypeScript library, not an Obsidian plugin. It provides
unified console logging, and user-facing notices, for Obsidian plugins.

- It is published to npm as `ts-obsidian-log`. Obsidian plugins import it, and
  their Rollup build bundles it directly into the plugin's `main.js`.
- Every tool builds into `build/`: Rollup writes `build/lib/index.js` (ES
  module) and `build/lib/index.d.ts`, the only code files of the package.
  `npm run dist` then extracts the package into `dist/` (`.config/dist/`):
  `dist/lib/`, `dist/docs/` (HTML API documentation, shipped but not part of
  the package's interface), the documentation files of the root and a
  `dist/package.json` without `devDependencies` and `scripts`. `dist/` is the
  package root. No build results belong in the project root.
- `obsidian` is a peer dependency only. It is never bundled into `index.js`;
  the consuming plugin provides it.
- Sources live in `src/lib/`, tests in `src/test/`.

---

## 2. Vaults

Two Obsidian vaults are relevant. Access notes in both only with the
`obsidian-vault` skill, never with `view` or direct file edits.

| Vault | Contains | Access |
| --- | --- | --- |
| `vscode-persistent-development-knowledge-base` | General knowledge that applies to all projects: `strict project structure`, patterns, best practices; the project folder `99. project specific/ts-obsidian-log/` | **Read only**, except the project folder (see section 8). |
| Project vault (named like the root folder of this repository) | Project-specific specialization of the general knowledge: project structure additions, architecture and design decisions, specifications (`docs/`), your own notes (`docs/agents/`) | Read; write only in `docs/agents/`, unless a task says otherwise. |

- The project vault refines the knowledge-base vault. Where the two differ,
  the project vault wins.
- Do not guess where files or directories belong. Before creating or moving
  files or directories, read the note `strict project structure` in the
  knowledge-base vault, then the project structure and architecture notes in
  the project vault.
- Only create files and directories that do not exist yet.

---

## 3. Commands

Node.js is not on the PATH by default. Every command below must be prefixed
with the environment setup, in the same line, from the project root:

`. .\.config\env.ps1; <command>`

- Build: `npm run build` (Rollup; writes `build/lib/index.js` and `build/lib/index.d.ts`)
- Distribution: `npm run dist` (build, `docs:api`, then extracts the package
  into `dist/`; the paths come from `files` in `package.json`)
- Tests (run once): `npm test -- --run`
- Single test files are not run on their own. All tests run in the staged
  order through `src/test/00.00.sequence.of.test.ts` (see section 6).
- Coverage: `npm run coverage` (reports in `build/coverage`)
- Package: `npm run package` (`dist` plus `npm pack ./dist`; produces the `.tgz` in `dist/`
  locally for inspection or local installation; it is not a release)
- Package test: `npm run test:package` (`package`, then
  `.config/package-test/run.mjs`: publint on `dist/`, then a temporary
  consumer project installs the `.tgz`, checks its types with
  `moduleResolution` `bundler` and `node16` and runs the library with an
  `obsidian` stub). Run it whenever the build, `package.json` or the
  public API changes; CI and the release workflow run it as well.
- Never run `npm test` without `--run`, and never run `test:watch`: they
  do not terminate.
- Type check: `npm run typecheck` (`tsc` with `.config/tsc/tsconfig.json`,
  no output files)
- Peer type check: `npm run typecheck:peer` (`.config/peer-typecheck/`:
  installs the minimum version of `peerDependencies.obsidian` into a
  temporary folder and type-checks `src/lib/` against it; needs network
  access). CI and the release workflow run it as well.
- Lint: `npm run lint` (ESLint with `.config/eslint/eslint.config.mjs`,
  no warnings allowed); `npm run lint:fix` fixes what ESLint can fix
  itself. VS Code applies the same fixes on save (`.vscode/settings.json`).
  Temporary files go to `src/tmp/`; git and ESLint ignore it.
- Markdown is linted with markdownlint, which runs outside the project (it
  is not an npm script).
- Scripted edits (the same change in many files) follow this order:
  1. Prefer what the local shell (PowerShell) provides, without a script.
  2. Use existing tools, e.g. `node .config/edit/run.mjs <edits.json|edits.mjs> <file> ...`
     for exact replacements: it keeps each file's line endings and writes
     no file if an edit fails. Never use perl.
  3. A tool that does not exist yet is written in JavaScript, the project's
     language, and kept in `.config/<tool>/` with tests in
     `src/test/@config/<tool>/`, so it is linted, tested and run like the
     other tools.

  The source files use CRLF; check `git ls-files --eol` after every
  scripted edit.
- API documentation: `npm run docs:api` (TypeDoc with
  `.config/typedoc/typedoc.json`; Markdown to `docs/API/API.md`, HTML to
  `build/docs/`). Run it whenever code comments in `src/lib/` change, and
  commit `docs/API/` together with the code change.
- A `deploy` script does not apply to this library.
- Publishing to npm happens only through the GitHub release workflow
  (`.github/workflows/release.yml`, `npm publish ./dist`), never manually.
  Never run `npm publish`. The root `package.json` is `private`, so npm
  refuses to publish the project root.
- Before every release (publishing a GitHub release; the workflow cannot
  be started manually), run the release checks described in the
  knowledge-base note `10.6.02 release.yml` (variant B). Do not start a
  release until I have confirmed them.
- Do not introduce Grunt or other task runners. Every command runs
  platform-independently as an npm script.
- If a script does not exist, check the `"scripts"` section of
  `package.json` and tell me; do not invent a replacement.
- A task is done only when lint, type check, build and tests pass.

---

## 4. File & Directory Modification Rules

- Change only files that the current task requires. No unrelated edits,
  refactoring or reformatting.
- Read a file before editing it. Keep edits minimal and precise, and check
  afterwards that nothing else changed.
- Do not delete files. If a file looks obsolete, tell me instead.
- Create new files only where the project structure prescribes (see section 2).
- Exception: in `docs/agents/` you may create and edit notes freely (with the
  `obsidian-vault` skill).

---

## 5. Coding Standards & Conventions

- Write identifiers, comments and commit messages in English.
- Keep functions small and single-purpose. Put logic that does not need
  the Obsidian API into plain functions, so it can be unit-tested without mocks.
- Code is aligned like a table on purpose (imports, declarations, `case`
  branches, arguments); keep the alignment. Imports come in the order
  platform modules, third-party libraries, project. ESLint checks the order
  (`import-x/order`) and the alignment of import blocks
  (`local/align-imports`); `npm run lint:fix` corrects both.
- ESLint (`.config/eslint/eslint.config.mjs`, `npm run lint`) enforces the
  rules below. Prettier is not used. In tests, pass deliberately invalid
  arguments through `invalid<T>()` from `src/test/helpers.ts` instead of
  `as any`, so the type-aware lint rules stay active:

  | Rule | Production code (`src/lib/`) | Tests (`src/test/`) |
  | --- | --- | --- |
  | `any` | Forbidden; use `unknown` with type narrowing | Allowed (e.g. for mocks and stubs) |
  | `null` / `undefined` as argument | Only where the parameter type includes them; declare `\| null` / `\| undefined` explicitly | Allowed for every parameter, with a cast where the type forbids it (see section 6) |
  | `async` without `await` | Forbidden | Allowed |

  Everything else applies to tests as well.
- Catch errors explicitly and log them with context (what failed, with which
  input). Never leave a `catch` block empty.
- Do not use `// @ts-ignore` or `// @ts-expect-error` in `src/lib/`. In
  `src/test/`, use them only where unavoidable, with a reason.
- Markdown files are linted (markdownlint). Write them lint-clean on the
  first attempt, e.g. tables with spaced separators (`| --- | --- |`),
  blank lines around headings, lists and code blocks, and a language on
  every fenced code block. This also applies to notes in the vaults.

---

## 6. Testing Guidelines

- Work test-first. For every new feature or bug fix:
  1. Derive test cases from the description or the bug report: normal
     cases, edge cases and error cases. Write them before the implementation.
  2. Run the new tests and confirm that they fail for the expected reason.
  3. Implement the minimum code that makes them pass.
  4. Run build and the full test suite (see section 3).
- For a bug fix, first write a test that reproduces the bug.
- If the description is too vague to derive tests from, ask before writing code.
- Test every function parameter with `null` and `undefined`, even where
  TypeScript's types forbid it (allowed in `src/test/` only, see section 5).
  - The tsconfig (`.config/tsc/tsconfig.json`) sets `"strict": true`, so
    `strictNullChecks` is enabled. Passing `null` or `undefined` to a
    non-nullable parameter is a type error and needs a cast in tests, e.g.
    `readVersion(null as unknown as string)` or `readVersion(null as any)`.
  - In production code, the compiler enforces null safety: declare
    `| null` / `| undefined` where a value may be missing, and narrow before
    use. Do not silence it with non-null assertions (`!`) unless the value
    is provably present.
- The expected behavior must be defined: throw a descriptive error or return
  a documented fallback. A silent crash or a wrong result is a failed test.
  If the description does not say which one applies, ask.
- Never change a test only to make it pass. Change a test only if the
  description changed or the test itself is wrong, and say so.
- Tests live in `src/test/`.
- Tests must be deterministic. Do not depend on the current time, random
  values or the file system without controlling them.
- Tests run in a fixed, staged order by design: preconditions, module
  loading, imports, exports, `null` / `undefined` parameter checks, and only
  then functional tests. `src/test/00.00.sequence.of.test.ts` is the only
  file Vitest discovers; it imports the numbered test files in this order.
  Register every new test file there at the stage it belongs to; a file that
  is not imported never runs. Never propose making the tests
  order-independent. See the note `2. strict software development
  conventions` (section "Fixed, staged test order") in the knowledge-base
  vault.
- Avoid mocks. Test pure logic directly. Use mocks or stubs only at system
  boundaries: the Obsidian API, external services, file I/O, time.

---

## 7. Git & Workflow Rules

- Planning, issues, sprints, branching and git hygiene (moving, renaming and
  deleting tracked files) follow the note
  `2. strict software development conventions` in the knowledge-base vault.
  Read it before any planning, issue, branch, commit or move work.
- Issues live in the GitHub repository (remote `github`); use `gh` for them.
  There are no simulated issues and no `docs/agents/issues/` folder.
- Never commit to `main` or `master`.
- Write commit messages in English, following Conventional Commits
  (`feat: ...`, `fix: ...`, `chore: ...`).
- One commit per logical change. Do not commit while lint, type check,
  build or tests are failing.
- Never run `git push --force`, `git reset --hard` or `git clean`.

---

## 8. Knowledge Expansion & Persistent Memory

- When implementing framework-specific features, never guess. Look up Obsidian
  API names, signatures and return values in `node_modules/obsidian/obsidian.d.ts`
  (the type definitions of the installed API version). If you have a tool that
  can fetch web pages, also consult the official documentation at
  `https://docs.obsidian.md`.
- The minimum version in `peerDependencies.obsidian` (`package.json`) must
  match the Obsidian API this library actually uses. When you use an API,
  check in `node_modules/obsidian/obsidian.d.ts` since which version it is
  available, and tell me if the peer dependency range must be raised.
  `npm run typecheck:peer` fails when `src/lib/` uses an API that the
  minimum version does not provide.
- For TypeScript questions, consult the official handbook at
  `https://www.typescriptlang.org/docs/` instead of relying on memory.
- For recurring patterns and best practices, consult the knowledge-base vault
  (read only, see section 2).
- Files in `docs/agents/` (project plan, one note per multi-step task) are
  placed and maintained as described in the note
  `5. strict project structure conventions` in the knowledge-base vault.
- The lessons learned live in the knowledge-base vault:
  `99. project specific/ts-obsidian-log/lessons-learned.md` (alias
  `org.slashlib ts-obsidian-log lessons learned`), next to the folder note
  `ts-obsidian-log.md`. The note `5. strict project structure conventions`,
  section "Project folder in the knowledge base", defines both and the
  exception to read only: you may append to the lessons-learned note,
  update `version` in the folder note after a release and maintain its
  `tags`.
- At the start of every session, read the lessons-learned note before doing
  anything else. Before work on a topic, also search the lessons learned of
  projects whose folder notes share a tag.
- After completing a task, decide whether you learned something that a future
  session would otherwise get wrong. If yes, append an entry to the
  lessons-learned note. If no, say explicitly in your response that no
  relevant lessons were identified.
- Entry format (get the date with `Get-Date -Format yyyy-MM-dd`, do not guess it):

  ```markdown
  ### YYYY-MM-DD – <short summary>

  **Context:** What was done?
  **Insight:** What is the key takeaway?
  **For future sessions:** What should be done differently next time?
  ```

- Worth recording: an error and how it was fixed, a project convention or tool
  behavior you did not know, a pattern that worked, a justified deviation from
  these rules.
- Only append. Never rewrite or delete existing entries.
- Write everything in `docs/agents/` and the lessons-learned note in
  English. Use folders, tags and `[[links]]` to keep notes searchable.

---

## 9. Security & Guardrails

- Never hardcode, print or log secrets (credentials, API keys, tokens,
  `.env` contents). Do not open `.env` files unless the task requires it.
  If you find a secret in the code, tell me; do not copy it anywhere.
- Do not describe how security-relevant matters are handled (credentials,
  tokens, their checks, renewal and scope) in public project files, issues,
  pull requests or commit messages. This is documented only in the
  knowledge-base vault (note `4. strict documentation conventions`,
  "General Principles"); refer to it instead.
- Never run destructive commands: recursive or forced deletes
  (`Remove-Item -Recurse`, `Remove-Item -Force`, `rm -r`, `rmdir /s`),
  formatting or disk commands. Destructive git commands: see section 7.
- Do not read or write outside this repository. The only exception is the
  knowledge-base vault, read only except the project folder (see section 2).
- Do not add, remove or upgrade dependencies (`npm install <package>`,
  `npm uninstall`, edits to `dependencies` or `devDependencies`) without my
  approval. Prefer existing dependencies and native APIs.
- Dependency versions follow what Obsidian supports: the `obsidian` package
  (its type definitions and bundled libraries such as `moment`) sets the
  limits. Do not upgrade to a new major version of a toolchain dependency
  (e.g. TypeScript 6) before Obsidian supports it; propose such upgrades
  only when Obsidian has moved.
- VS Code uses the project's TypeScript version (`js/ts.tsdk.path`), not its
  bundled one. The setting is window-scoped: it works in
  `.vscode/settings.json` only when the project is opened on its own; in a
  multi-root workspace it must be set in the `.code-workspace` file. Editor
  diagnostics and the compiler output must agree; if they differ, check the
  TypeScript version first.
- Do not modify the following unless I explicitly ask:
  - everything in `.config/` (Rollup, Vitest, tsc, `env.ps1`)
  - `.github/`, especially `workflows/release.yml`
  - `package.json`, especially `version`, `files`, `exports` and
    `peerDependencies`

---

## 10. Agent Execution & Communication Protocol

1. **Plan before acting.** For every task that touches more than one file or
   adds or changes behavior, first write a short plan: affected files, the
   test cases you will write (see section 6) and open questions. Then wait
   for my confirmation. Skip the plan only for trivial edits (typos,
   comments, renames within one file).
2. **Clarify ambiguities.** If requirements are ambiguous or need an
   architectural decision, ask targeted questions and stop. Do not continue
   on silent assumptions.
3. **Verify with commands, not by re-reading.** Before finishing, run the
   checks from section 3 and read their output. Never state that something
   passes unless you ran it in this session. If a command cannot be run,
   say so.
4. **Final report.** End every task with: files changed, result of each
   check (pass or fail), open questions, and the lessons-learned statement
   (see section 8).

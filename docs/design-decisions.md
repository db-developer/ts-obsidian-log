# Design decisions

Why `ts-obsidian-log` is built the way it is. Each entry states the
context, the decision and its consequences. The decisions themselves are
recorded in the project plan (`docs/agents/project-plan.md`, section
"Decisions"); this file explains them for reviewers. The choice between an
`enum` and `const` with a derived type for the log levels is compared in
[design.loglevels.md](design.loglevels.md).

## Console functions are captured when the module loads

**Context:** The library is bundled into exactly one plugin, and its
purpose is to encapsulate the console calls of that plugin. Obsidian's
plugin guidelines ask plugins to avoid unnecessary console output: "In it's
default configuration, the developer console should only show error
messages, debug messages should not be shown." (Plugin guidelines, section
"Avoid unnecessary logging to console"; see also the self-critique
checklist at <https://docs.obsidian.md/oo/plugin>).

**Decision:** `console.error`, `console.warn`, `console.info`,
`console.log` and `console.debug` are captured once, when the module is
loaded (`CONSOLE_FN` in `src/lib/log.ts`). All console output of the
plugin goes through this one place, controlled by the log level.

**Consequences:**

- Later patches of `console` are not followed. There are none to follow:
  the library is the plugin's only way to the console.
- Tests that spy on `console` create their spies before the library is
  loaded.

## Logging functions are getters that return bound console functions

**Context:** If the library called `console.info(...)` itself, the
developer tools would show the library's line as the source of every
message, not the line in the plugin that logged it (#36).

**Decision:** `debug`, `log`, `info`, `warn` and `error` are getters. They
return the captured console function, bound once to `console` and the
plugin name, or a function that does nothing if the level is disabled.
The plugin calls the console function itself, so the developer tools show
the plugin's file and line.

**Consequences:**

- Calls look like method calls: `log.info("message")`.
- The level is checked when the getter is read. A stored reference
  (`const info = log.info`) does not follow later changes of the log level.
- The one-time debug warning appears at the first read of an enabled
  `log.debug`.
- `notice()` does more than logging, so its console output still shows
  the library's line (see the next entry).
- `vi.spyOn(log, "info")` does not work on a getter; tests spy on
  `console` instead.
- Changing methods to getters changed the type definitions. It was
  released as a minor version (2.1.0): calls stay the same, and no plugin
  used the library yet. Under the versioning policy in the README
  (Issue #62), changing the kind of a member is a major release; 2.1.0
  stays a justified exception.

## `notice()` shows the caller's line only through the ignore list

**Context:** `notice()` logs a message and shows a Notice. The trick of the
logging getters does not work for it: a getter does not know the message,
so the library itself calls the console function, and the developer tools
show the library's line as the source (Issue #64).

**Decision:** `notice()` stays a method; the library does not try to fix
the source line in its own code. The developer tools solve it with their
ignore list: they show the first stack frame outside ignore-listed
scripts. The README describes what a plugin needs for that.

**Consequences:** Checked in Obsidian 1.15.1 (test vault, 2026-12-09) with a
plugin bundled once with Rollup 4.70 and once with esbuild 0.28:

- Obsidian removes inline sourcemaps from a plugin's `main.js` when it
  loads the plugin, unless the file ends with a line `/* nosourcemap */`.
  Without that line, the developer tools show the line in `main.js`, for
  `notice()` a line of the bundled library.
- With that line and an inline sourcemap, the developer tools show the
  plugin's source line for `notice()` with both bundlers, in their default
  settings. Rollup marks the library in `x_google_ignoreList`; esbuild
  writes no ignore list, but the library's source paths contain
  `node_modules`, which the default ignore rule of the developer tools
  covers.
- The bundlers' `footer` option writes before the sourcemap comment, so
  the line must be appended after the file is written.
- Production builds without a sourcemap still show the line in `main.js`.

## `notice()` has no separate method for caught values

**Context:** `notice(message, error: unknown)` accepts any value as its
second argument (Issue #20), so a value caught in a `catch` block needs no
cast. As a consequence, the compiler cannot tell a level from an error
value: a mistyped free string such as `"sucess"` compiles and is shown as an
error notice. The senior developer review of 2026-12-09 suggested a separate
method for caught values, e.g. `noticeError()` (Issue #101).

**Decision:** No separate method. The library keeps its deliberately simple
interface: one method for notices. Instead, it exports the constant
`NoticeLevels`, like `LogLevels`, and the README sets a convention
(section "Choosing the level of a notice"): pass a level always as a member
of `NoticeLevels`, never as a free string, and pass a caught value only in
its `catch` block.

**Consequences:**

- A mistyped member (`NoticeLevels.SUCESS`) does not compile.
- Free strings still compile, because the second overload accepts any
  value. The convention is not enforced; a mistyped free string shows up as
  an error notice when the code runs.
- Levels in variables are checked when the variable is typed as
  `NoticeLevel`.
- The interface grows by one constant, not by a method; adding it is a
  minor release (2.3.0).

## `Log` is a singleton

**Context:** One plugin needs one logger, with one plugin name in front of
every message.

**Decision:** `Log.init()` creates the instance on its first call and
returns the same instance on every later call. The plugin name is set
once; the settings object can be replaced with `setSettings()`. There is
no public method to reset the singleton.

**Consequences:** Every part of the plugin gets the same logger from
`Log.init()` without passing it around. Tests that need a fresh logger
load a fresh module (`vi.resetModules()`).

## `success` is logged at the `debug` level

**Context:** `notice(message, "success")` confirms that something worked.

**Decision:** Success is the normal case and needs no console output.
Someone who wants to see it is in a special situation and watches for it
on purpose, which is what the debug level is for. The notice is still
shown.

**Consequences:** With the default level `info`, a success notice appears
in Obsidian but not in the console.

## An invalid `loglevel` set after validation is not handled

Values written into the settings object from outside after `Log.init()` or
`setSettings()` (for example an edited `data.json`) are outside the
responsibility of this library, like a deleted `data.json`.

## The published `index.js` keeps its inline sourcemap

**Context:** The library is a development tool: it helps while a plugin is
developed.

**Decision:** `build/lib/index.js`, and with it the published package,
keeps its inline sourcemap. The sourcemap contains the sources
(`sourcesContent`), and its source paths lead from `lib/` to `src/` inside
the package (`../src/lib/log.ts`), not to the repository root (#69).
`.config/rollup/sourcemap.mjs` rewrites the paths.

**Consequences:** The consuming plugin's Rollup build removes the
library's sourcemap comment when it bundles the library. Without a
sourcemap of its own, the plugin's bundle contains no sourcemap; with an
inline sourcemap of its own, it contains only that one (checked with
Rollup on 2026-12-08). The sourcemap does not end up in the plugin's
production code.

Tools that process the library itself, e.g. Vitest with
`server.deps.inline` in a plugin's tests, read the sourcemap. Without the
sources and with paths outside the package, Vite warned for every source;
with the sources included, it does not (checked in a consumer project on
2026-12-08). The sources make `index.js` about 50 KB instead of 10 KB.

## Issue references are a doc comment tag `@issues`

**Context:** The knowledge base requires every function to name the issue
that created it and the issues that changed its behavior, and every file
to list all issues implemented in it. A second comment per function only
for the issue would double the comments, and issue numbers in the
generated API documentation are of no use to its readers.

**Decision:**

- Each file lists its issues in its header, after `*//*` in a plain
  comment, which TypeDoc does not read. Copyright, license and
  contributors stand there too.
- Each function and method names its issues with the custom tag
  `@issues` as the last tag of its doc comment, e.g.
  `@issues initial implementation, #36`. `initial implementation` marks
  code from before issues were tracked.
- `.config/tsc/tsdoc.json` defines the tag, so TypeDoc knows it, and
  `excludeTags` in `.config/typedoc/typedoc.json` keeps it out of the API
  documentation. `excludeTags` replaces TypeDoc's default list, so the
  default tags are listed with it.

**Consequences:**

- One doc comment per function, and the API documentation shows neither
  issues nor copyright.
- `@issues` is not a TSDoc or JSDoc standard tag. A tool that does not
  know it warns (TypeDoc without `tsdoc.json`) or shows it.
- The type definitions (`build/lib/index.d.ts`) keep the doc comments, so
  an editor shows `@issues` in the tooltip of a member. The issue numbers
  are public on GitHub; this is accepted.
- Test names end with the issue they verify, e.g. `(#36)` or
  `(initial implementation)`, so the test output shows it.

## No child loggers, namespaces, structured logging or log files

**Context:** The ROADMAP listed child loggers or namespaces (e.g.
`log.child("sync").info(...)`), structured logging and logging to files.
Issue #65 evaluated child loggers.

**Decision:** None of them is implemented. The library was never meant
as a logging framework like log4j: it wraps the console functions, makes
them switchable through the plugin settings and shows notices. A child
logger would need its own bound getters per namespace to keep the
caller's location in the developer tools (#36), and a plugin can already
put a prefix into its messages.

**Consequences:** Every message carries the plugin name only, and the
arguments go to the console unchanged. The README section "What This
Package Is Not" and the ROADMAP's non-goals say so; plugins that need more
use a logging framework.

## Code style is checked by ESLint, not formatted by Prettier

**Context:** The code style was inconsistent and not checked (#61). The
code is aligned like a table on purpose: import blocks, declarations,
`case` branches and arguments, so it can be read at a glance. Imports
follow a fixed order: platform modules, then third-party libraries, then
the project.

**Decision:** No formatter is used: Prettier removes the alignment.
ESLint checks the style instead: `import-x/order` the order of imports,
`@stylistic` rules semicolons, double quotes, trailing whitespace and
spaces after unary operators. No rule forbids multiple spaces, because they
align the code. The alignment of import blocks is checked by the local rule
`local/align-imports` (see below); other alignment is kept by hand.

**Consequences:** `npm run lint` reports style errors, and
`npm run lint:fix` fixes them; VS Code fixes them on save (see "ESLint
fixes are applied on save in VS Code"). The conventions apply to all
projects and are described in the knowledge-base vault.

## Import blocks are aligned by a local ESLint rule

**Context:** No tool aligned import blocks or checked their alignment;
after #61 they were kept by hand (#80).

**Decision:** The rule `local/align-imports`
(`.config/eslint/align-imports.mjs`) aligns them. It is an ESLint rule with
an autofix, not a script, so `npm run lint` checks the alignment, in CI as
well, and `npm run lint:fix` and a fix on save in the editor apply it. It
lives in this repository as a local plugin; it moves to a shared package
once a second project needs it. A block that contains a form the rule does
not support (namespace import, default and named import, alias, inline
`type`, import attributes, comments, a missing semicolon, other code on the
same line) is left unchanged and not reported: a report that cannot be
fixed would only be noise.

**Consequences:** No new dependency. The rule is tested like the other
tools in `.config/` (`src/test/@config/eslint/`). Unsupported forms are
aligned by hand.

## ESLint fixes are applied on save in VS Code

**Context:** Style errors showed up only in `npm run lint` or in CI, and
`npm run lint:fix` had to be run by hand (Issue #79).

**Decision:** `.vscode/settings.json` is committed. It turns on
`source.fixAll.eslint` on save, points the ESLint extension to the flat
config with `eslint.options.overrideConfigFile`, and turns off
`editor.formatOnSave` for this folder, so a formatter from the user
settings cannot remove the alignment. These settings are resource-scoped,
so the file also applies in a multi-root workspace; the `.code-workspace`
file needs no entry. Temporary files in `src/tmp/` (ignored by git) are in
the ESLint `ignores`: the type-aware rules need every file in the
tsconfig, and a left-over temporary file must not break `lint` or CI.

**Consequences:** Saving a file applies every fix, including the alignment
of import blocks; checked with the project opened on its own and in the
multi-root workspace. The ESLint extension for VS Code is needed. The
extension checks open files only, so `npm run lint` stays the check before
every commit.

## This file is not part of the npm package

**Context:** These decisions explain the code to reviewers of the
repository. Users of the package need the README, the CHANGELOG and the
API documentation.

**Decision:** `docs/design-decisions.md` is not listed in `files` in
`package.json`, so it is not part of the package.

**Consequences:** The file is read on GitHub or in the project vault. Its
content can change without a release.

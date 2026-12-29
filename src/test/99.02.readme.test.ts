/**
 * src/test/99.02.readme.test.ts: ts-obsidian-log
 *
 * Compares the code examples in README.md with their tested copies, so
 * that a change of only one side fails.
 *
 * Covers: every code block of the README has a tested copy, is checked
 * against the library here (debug warning, CSS classes) or is an exception
 * with a reason; and the other direction: a changed example, an unknown
 * block and an outdated exception are reported.
 *
 *//*
 *  Issues:
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *
 *  © 2026, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import   fs              from "node:fs";
import   path            from "node:path";
import { NoticeLevels  } from "../lib";
import type { Notice   } from "./__mocks__/obsidian";
import { defined,
         testFileTitle } from "./helpers";

interface CodeBlock {
  language: string;
  code:     string;
  line:     number;
}

interface KnownBlock {
  language: string;
  contains: string;
  reason:   string;
}

const TEMPLATES = path.join(import.meta.dirname, "templates/readme");
const README    = fs.readFileSync(path.join(import.meta.dirname, "../../README.md"), "utf8");

// blocks without a tested copy; each entry matches exactly one block
const WITHOUT_COPY: readonly KnownBlock[] = [
  { language: "text", contains: "Debug output may not be visible", reason: "compared with the real output below"       },
  { language: "css",  contains: ".notice-error",                   reason: "compared with the real classes below"      },
  { language: "bash", contains: "npm install ts-obsidian-log",     reason: "installation"                              },
  { language: "text", contains: ".config/",                        reason: "directory tree"                            },
  { language: "js",   contains: "@rollup/plugin-node-resolve",     reason: "needs a package that is no devDependency" },
  { language: "js",   contains: "import esbuild from",             reason: "needs a package that is no devDependency" },
  { language: "js",   contains: "@rollup/plugin-replace",          reason: "needs a package that is no devDependency" },
  { language: "js",   contains: "define: {",                       reason: "needs a package that is no devDependency" },
];

/**
 * Returns the fenced code blocks of a Markdown text.
 *
 * @param markdown - The Markdown text.
 * @returns The blocks with their language, their code and the line of the opening fence.
 * @issues #132
 */
function getCodeBlocks(markdown: string): CodeBlock[] {
  return [ ...markdown.matchAll(/^```(\w*)\r?\n([\s\S]*?)^```/gm) ].map((match) => ({
    language: match[1] ?? "",
    code:     match[2] ?? "",
    line:     markdown.slice(0, match.index).split("\n").length,
  }));
}

/**
 * Returns code without comments and white space, with the import path of the
 * library as consumers write it, to compare an example with its copy.
 *
 * @param code - The code of an example or of a copy.
 * @returns The normalized code.
 * @issues #132
 */
function normalize(code: string): string {
  return code.replace(/\/\/.*$/gm, "").replace(/\s+/g, "").replaceAll("\"../../../lib\"", "\"ts-obsidian-log\"");
}

/**
 * Checks that every code block is accounted for.
 *
 * @param markdown    - The Markdown text with the code blocks.
 * @param copies      - The normalized code of the tested copies.
 * @param withoutCopy - The blocks that have no tested copy.
 * @returns One message for each block without a copy and for each entry that does not match exactly one block.
 * @issues #132
 */
function findProblems(markdown: string, copies: readonly string[], withoutCopy: readonly KnownBlock[]): string[] {
  const blocks  = getCodeBlocks(markdown);
  const matches = (known: KnownBlock, block: CodeBlock) =>
    known.language === block.language && block.code.includes(known.contains);

  return [
    ...blocks.filter((block) => !withoutCopy.some((known) => matches(known, block)))
             .filter((block) => !copies.some((copy) => copy.includes(normalize(block.code))))
             .map((block) => `README.md:${block.line} (${block.language}) differs from its tested copy`),
    ...withoutCopy.filter((known) => blocks.filter((block) => matches(known, block)).length !== 1)
                  .map((known) => `the entry "${known.contains}" does not match exactly one block`),
  ];
}

/**
 * Returns the code of the only block of the README that contains a text.
 *
 * @param contains - The text.
 * @returns The code of the block.
 * @throws Error if there is no such block.
 * @issues #132
 */
function blockWith(contains: string): string {
  return defined(getCodeBlocks(README).find((block) => block.code.includes(contains)), `a block with ${contains}`).code;
}

const COPIES = fs.readdirSync(TEMPLATES).map((file) => normalize(fs.readFileSync(path.join(TEMPLATES, file), "utf8")));

describe(testFileTitle(import.meta.url), () => {

  test("every code block of the README is accounted for (#132)", () => {
    expect(getCodeBlocks(README).length).toBeGreaterThan(WITHOUT_COPY.length);
    expect(findProblems(README, COPIES, WITHOUT_COPY)).toEqual([]);
  });

  describe("examples with a tested copy: a change of the README is reported (#132)", () => {
    const examples = getCodeBlocks(README).filter((block) =>
      !WITHOUT_COPY.some((known) => known.language === block.language && block.code.includes(known.contains)));

    test.each(examples)("line $line ($language) (#132)", ({ code, language, line }) => {
      const changed = README.replace(code, () => code.replace(/[({]/, "$&changed"));

      expect(changed).not.toBe(README);
      expect(findProblems(changed, COPIES, WITHOUT_COPY))
        .toEqual([ `README.md:${line} (${language}) differs from its tested copy` ]);
    });
  });

  test("a missing copy is reported (#132)", () => {
    expect(findProblems("```ts\nlogger.info(1);\n```\n", [], []))
      .toEqual([ "README.md:1 (ts) differs from its tested copy" ]);
  });

  test("an unknown block is reported, also without a language (#132)", () => {
    expect(findProblems("text\n\n```\nunknown\n```\n", COPIES, []))
      .toEqual([ "README.md:3 () differs from its tested copy" ]);
  });

  test("an entry without a block, or with several blocks, is reported (#132)", () => {
    const known = { language: "text", contains: "tree", reason: "test" };
    const block = "```text\ntree\n```\n";

    expect(findProblems(block,              [], [ known ])).toEqual([]);
    expect(findProblems("",                 [], [ known ])).toEqual([ "the entry \"tree\" does not match exactly one block" ]);
    expect(findProblems(`${block}${block}`, [], [ known ])).toEqual([ "the entry \"tree\" does not match exactly one block" ]);
  });

  test("comments, white space, line endings and the import path do not matter (#132)", () => {
    expect(normalize("import { Log } from \"ts-obsidian-log\"; // why\r\n"))
      .toBe(normalize("import   { Log\n  } from \"../../../lib\";\n"));
  });

  describe("blocks that are compared with the library (#132)", () => {
    beforeEach(() => {
      vi.resetModules();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    test("the README shows the text of the debug warning (#132)", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.spyOn(console, "debug").mockImplementation(() => {});
      const { Log } = await import("../lib");

      Log.init("my-plugin", { loglevel: "debug" }).debug("hello");

      expect(warnSpy.mock.calls).toEqual([[ "my-plugin", blockWith("Debug output may not be visible").trim() ]]);
    });

    test("the README styles exactly the CSS classes that notice() sets (#132)", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { Log }    = await import("../lib");
      const { Notice } = await import("./__mocks__/obsidian");
      const instances: readonly Notice[] = Notice.instances;
      const logger     = Log.init("my-plugin", { loglevel: "none" });

      Object.values(NoticeLevels).forEach((level) => { logger.notice("hello", level); });

      const classes = instances.flatMap((notice) => notice.messageEl.addClass.mock.calls.map(([ cls ]) => cls));
      const styled  = [ ...blockWith(".notice-error").matchAll(/^\.([\w-]+)/gm) ].map((match) => match[1]);
      expect(styled.sort()).toEqual(classes.sort());
    });
  });
});

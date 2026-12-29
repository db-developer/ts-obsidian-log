/**
 * src/test/99.02.readme.test.ts: ts-obsidian-log
 *
 * Compares the code examples in README.md with their tested copies, so
 * that a change of only one side fails.
 *
 * Covers: every code block of the README has a tested copy or is compared
 * here with the library or the repository (debug warning, CSS classes,
 * installation, project structure); and the other direction: a changed
 * example, an unknown block and an outdated entry are reported.
 *
 *//*
 *  Issues:
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *  - #134 Run the bundler examples of the README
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
import   pkg             from "../../package.json";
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

const ROOT      = path.join(import.meta.dirname, "../..");
const TEMPLATES = path.join(import.meta.dirname, "templates/readme");
const README    = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

// blocks without a tested copy; each entry matches exactly one block
const WITHOUT_COPY: readonly KnownBlock[] = [
  { language: "text", contains: "Debug output may not be visible", reason: "compared with the real output below"         },
  { language: "css",  contains: ".notice-error",                   reason: "compared with the real classes below"        },
  { language: "bash", contains: "npm install",                     reason: "compared with the name of the package below" },
  { language: "text", contains: ".config/",                        reason: "compared with the files below"               },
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
 * Returns the parts of an example, normalized. Its import lines are one part,
 * because a copy can have more imports; a line `// ...` says that the example
 * leaves out code there, which the copy adds.
 *
 * @param code - The code of the example.
 * @returns The parts, in their order, without empty ones.
 * @issues #134
 */
function getParts(code: string): string[] {
  return code.split(/^[ \t]*\/\/ \.\.\.[ \t]*\r?$|(?<=^import [^\n]*\n)(?!import )/m)
             .map(normalize)
             .filter((part) => part !== "");
}

/**
 * Checks whether a copy contains all parts of an example, in their order.
 *
 * @param copy - The normalized code of the copy.
 * @param code - The code of the example.
 * @returns `false` also for an example without code.
 * @issues #134
 */
function hasExample(copy: string, code: string): boolean {
  const parts = getParts(code);
  let   from  = 0;
  return parts.length > 0 && parts.every((part) => {
    const index = copy.indexOf(part, from);
    from = index + part.length;
    return index >= 0;
  });
}

/**
 * Returns the paths that a directory tree shows.
 *
 * @param tree - The tree: one entry per line, four characters for each level, then the description.
 * @returns The paths, a directory with a `/` at the end.
 * @issues #134
 */
function getTreePaths(tree: string): string[] {
  const parents: string[] = [];
  return [ ...tree.matchAll(/^([│├└─ ]*)(\S+)/gm) ].map(([ , indent = "", name = "" ]) => {
    parents.splice(indent.length / 4, Infinity, name);
    return parents.join("");
  });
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
             .filter((block) => !copies.some((copy) => hasExample(copy, block.code)))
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

  test("a block without code is reported (#134)", () => {
    expect(findProblems("```ts\n// ...\n```\n", COPIES, []))
      .toEqual([ "README.md:1 (ts) differs from its tested copy" ]);
  });

  test("a copy may add code only at a line '// ...', and more imports (#134)", () => {
    const report  = [ "README.md:1 (js) differs from its tested copy" ];
    const compare = (code: string, copy: string) => findProblems(`\`\`\`js\n${code}\`\`\`\n`, [ normalize(copy) ], []);

    expect(compare("run({\n  // ...\n  b: 2,\n});\n",      "run({ a: 1, b: 2, });")).toEqual([]);
    expect(compare("run({\n  b: 2,\n});\n",                "run({ a: 1, b: 2, });")).toEqual(report);
    expect(compare("run({\n  // ...\n  b: 2,\n});\n",      "b: 2, }); run({ a: 1,")).toEqual(report);
    expect(compare("import a from \"a\";\n\na({ b: 2 });\n", "import a from \"a\"; import c from \"c\"; c(a({ b: 2 }));"))
      .toEqual(report);
    expect(compare("import a from \"a\";\n\na({ b: 2 });\n", "import a from \"a\"; import c from \"c\"; const d = a({ b: 2 });"))
      .toEqual([]);
    expect(compare("import a from \"a\";\n\na({ b: 2 });\n", "import c from \"c\"; const d = a({ b: 2 });")).toEqual(report);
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

  describe("blocks that are compared with the repository (#134)", () => {
    test("the installation commands name this package (#134)", () => {
      const commands = blockWith("npm install").split(/\r?\n/).filter((line) => line !== "" && !line.startsWith("#"));

      expect(commands).toEqual([ `pnpm add ${pkg.name} --save-dev`, `npm install ${pkg.name} --save-dev` ]);
    });

    test("the project structure shows existing files, and all modules of the library (#134)", () => {
      const paths = getTreePaths(blockWith(".config/"));
      // build/ and dist/ are created by the scripts and not committed
      const committed = paths.filter((file) => !/^(build|dist)\//.test(file));
      const modules   = committed.filter((file) => /^src\/lib\/./.test(file)).map((file) => path.basename(file));

      expect(committed).toContain("docs/API/API.md");
      expect(committed.filter((file) => !fs.existsSync(path.join(ROOT, file)))).toEqual([]);
      expect(modules.sort()).toEqual(fs.readdirSync(path.join(ROOT, "src/lib")).sort());
    });

    test("the paths of a tree are read level by level (#134)", () => {
      expect(getTreePaths("a/     text\n├── b/\n│   └── c.ts  text\n└── d.ts\ne/\n"))
        .toEqual([ "a/", "a/b/", "a/b/c.ts", "a/d.ts", "e/" ]);
    });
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

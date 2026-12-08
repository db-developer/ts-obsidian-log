/**
 * src/test/@config/typedoc/00.01.navigation.test.ts: ts-obsidian-log
 *
 * Tests of the TypeDoc navigation plugin `.config/typedoc/navigation.mjs`.
 *
 * Covers: `null` / `undefined` parameter checks, GitHub heading anchors
 * (formatting, duplicates, code blocks), the navigation line, placing the
 * navigation lines on a page, the markdownlint directive, and the
 * registration with TypeDoc through a minimal stand-in for the application.
 *
 *//*
 *  Issues:
 *  - #25 Generate the API documentation with TypeDoc
 *  - #44 Enable the additional strict compiler options from the knowledge base
 *  - #58 Clean up outdated and repetitive code comments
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
import { fileURLToPath  } from "node:url";
import   path             from "node:path";
import { LINT_DIRECTIVE,
         addNavigation,
         decorate,
         headingAnchors,
         isMarkdownPage,
         load,
         navigationLine } from "../../../../.config/typedoc/navigation.mjs";
import type { ApplicationLike,
              PageLike  } from "../../../../.config/typedoc/navigation.mjs";
import { defined,
         invalid        } from "../../helpers";

const LINKS = " • [\\[AGENTS\\]](../../AGENTS.md) • [\\[AI\\]](../../AI.md) • [\\[CHANGELOG\\]](../../CHANGELOG.md)"
            + " • [\\[LICENSE\\]](../../LICENSE) • [\\[README\\]](../../README.md) • [\\[ROADMAP\\]](../../ROADMAP.md)";

/**
 * Records the listeners the plugin registers (stand-in for the TypeDoc application).
 *
 * @returns The stand-in application and the list of registered listeners.
 * @issues #25
 */
function fakeApp() {
  const listeners: { event: string; callback: (page: PageLike) => void }[] = [];
  const app: ApplicationLike = { renderer: { on: (event, callback) => { listeners.push({ event, callback }); } } };
  return { app, listeners };
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  describe("parameter checks", () => {
    test("headingAnchors() throws a TypeError for null and undefined (#25)", () => {
      expect(() => headingAnchors(invalid<string>(null))).toThrow(TypeError);
      expect(() => headingAnchors(invalid<string>(undefined))).toThrow(TypeError);
    });

    test("navigationLine() throws a TypeError for null and undefined (#25)", () => {
      expect(() => navigationLine(invalid<string>(null))).toThrow(TypeError);
      expect(() => navigationLine(invalid<string>(undefined))).toThrow(TypeError);
    });

    test("addNavigation() throws a TypeError for null and undefined (#25)", () => {
      expect(() => addNavigation(invalid<string>(null))).toThrow(TypeError);
      expect(() => addNavigation(invalid<string>(undefined))).toThrow(TypeError);
    });

    test("decorate() throws a TypeError for null and undefined (#25)", () => {
      expect(() => decorate(invalid<string>(null))).toThrow(TypeError);
      expect(() => decorate(invalid<string>(undefined))).toThrow(TypeError);
    });

    test("isMarkdownPage() returns false for null and undefined (#25)", () => {
      expect(isMarkdownPage(invalid<string>(null))).toBe(false);
      expect(isMarkdownPage(invalid<string>(undefined))).toBe(false);
    });

    test("load() throws a TypeError for null and undefined (#25)", () => {
      expect(() => load(invalid<ApplicationLike>(null))).toThrow(TypeError);
      expect(() => load(invalid<ApplicationLike>(undefined))).toThrow(TypeError);
    });
  });

  describe("headingAnchors()", () => {
    test("builds anchors like GitHub: lower case, hyphens, formatting removed (#25)", () => {
      expect(headingAnchors("# Title\n\n## Two Words\n\n#### `debug()`\n")).toEqual(["title", "two-words", "debug"]);
    });

    test("numbers repeated headings like GitHub (#25)", () => {
      expect(headingAnchors("## Returns\n\n## Returns\n\n## Returns\n")).toEqual(["returns", "returns-1", "returns-2"]);
    });

    test("ignores lines in fenced code blocks and lines without a space after '#' (#25)", () => {
      expect(headingAnchors("# Title\n\n```ts\n# not a heading\n```\n\n#tag\n")).toEqual(["title"]);
    });

    test("returns an empty list for text without headings (#25)", () => {
      expect(headingAnchors("plain text\n")).toEqual([]);
    });
  });

  describe("navigationLine()", () => {
    test("puts the jump link first, then links to the root files two levels up (#25)", () => {
      expect(navigationLine("[\\[TOP\\]](#title)")).toBe("[\\[TOP\\]](#title)" + LINKS);
    });
  });

  describe("addNavigation()", () => {
    test("adds the line with [BOTTOM] below the level 1 heading and the line with [TOP] at the end (#25)", () => {
      expect(addNavigation("# Title\n\n## Part\n\nText\n")).toBe(
        "# Title\n\n"
        + "[\\[BOTTOM\\]](#part)" + LINKS + "\n\n"
        + "## Part\n\nText\n\n"
        + "[\\[TOP\\]](#title)" + LINKS + "\n");
    });

    test("links [TOP] and [BOTTOM] to the same heading when there is only one (#25)", () => {
      expect(addNavigation("# Title\n\nText\n")).toBe(
        "# Title\n\n"
        + "[\\[BOTTOM\\]](#title)" + LINKS + "\n\n"
        + "Text\n\n"
        + "[\\[TOP\\]](#title)" + LINKS + "\n");
    });

    test("puts the two lines directly one after the other on a page with only a title (#25)", () => {
      expect(addNavigation("# Title\n")).toBe(
        "# Title\n\n"
        + "[\\[BOTTOM\\]](#title)" + LINKS + "\n\n"
        + "[\\[TOP\\]](#title)" + LINKS + "\n");
    });

    test("links [BOTTOM] to the numbered anchor of a repeated last heading (#25)", () => {
      expect(addNavigation("# Title\n\n## Returns\n\n## Returns\n")).toContain("[\\[BOTTOM\\]](#returns-1)");
    });

    test("throws when the page has no level 1 heading (#25)", () => {
      expect(() => addNavigation("## Part\n\nText\n")).toThrow(/no level 1 heading/);
      expect(() => addNavigation("")).toThrow(/no level 1 heading/);
    });
  });

  describe("decorate()", () => {
    test("puts the markdownlint directive first, followed by the page with navigation (#25)", () => {
      const page = "# Title\n\nText\n";
      expect(decorate(page)).toBe(LINT_DIRECTIVE + "\n\n" + addNavigation(page));
    });

    test("the directive switches off the markdownlint rules for repeated headings (#25) and the HTML anchors (#58)", () => {
      expect(LINT_DIRECTIVE).toBe("<!-- markdownlint-disable MD024 MD033 -->");
    });
  });

  describe("isMarkdownPage()", () => {
    test("is true for Markdown files and false for HTML files (#25)", () => {
      expect(isMarkdownPage("API.md")).toBe(true);
      expect(isMarkdownPage("index.html")).toBe(false);
    });
  });

  describe("load()", () => {
    test("registers one listener for the end of a page (#25)", () => {
      const { app, listeners } = fakeApp();
      load(app);
      expect(listeners.map((listener) => listener.event)).toEqual(["endPage"]);
    });

    test("the listener decorates Markdown pages (#25)", () => {
      const { app, listeners } = fakeApp();
      load(app);
      const page: PageLike = { filename: "docs/API/API.md", contents: "# Title\n\nText\n" };
      defined(listeners[0], "the endPage listener").callback(page);
      expect(page.contents).toBe(decorate("# Title\n\nText\n"));
    });

    test("the listener leaves HTML pages unchanged (#25)", () => {
      const { app, listeners } = fakeApp();
      load(app);
      const page: PageLike = { filename: "build/docs/index.html", contents: "<h1>Title</h1>" };
      defined(listeners[0], "the endPage listener").callback(page);
      expect(page.contents).toBe("<h1>Title</h1>");
    });
  });
});

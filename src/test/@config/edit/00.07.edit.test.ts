/**
 * src/test/@config/edit/00.07.edit.test.ts: ts-obsidian-log
 *
 * Tests of the bulk edit tool `.config/edit/edit.mjs`.
 *
 * Covers: `null` / `undefined` and other invalid parameters, the detection
 * of the line ending, exact replacements that keep CRLF and LF (also with
 * multi-line search texts), the required number of occurrences, edits
 * applied in order, deletion, editing files all or nothing, the command line
 * arguments, and loading the edits from `.json` and `.mjs` files.
 *
 *//*
 *  Issues:
 *  - #107 Tool for scripted bulk edits that keep line endings
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import   path            from "node:path";
import   fs              from "node:fs";
import   os              from "node:os";
import { applyEdits,
         detectEol,
         editFiles,
         loadEdits,
         parseArgs     } from "../../../../.config/edit/edit.mjs";
import type { Edit     } from "../../../../.config/edit/edit.mjs";
import { invalid,
         testFileTitle } from "../../helpers";

describe(testFileTitle(import.meta.url), () => {

  describe("parameter checks", () => {

    test("detectEol() throws a TypeError for null and undefined (#107)", () => {
      expect(() => detectEol(invalid<string>(null))).toThrow(new TypeError("detectEol: text must be a string, got null"));
      expect(() => detectEol(invalid<string>(undefined))).toThrow(new TypeError("detectEol: text must be a string, got undefined"));
    });

    test("applyEdits() throws a TypeError for null and undefined (#107)", () => {
      const edits: Edit[] = [ { search: "a", replace: "b" } ];
      expect(() => applyEdits(invalid<string>(null), edits)).toThrow(new TypeError("applyEdits: text must be a string, got null"));
      expect(() => applyEdits(invalid<string>(undefined), edits)).toThrow(new TypeError("applyEdits: text must be a string, got undefined"));
      expect(() => applyEdits("a", invalid<Edit[]>(null))).toThrow(new TypeError("applyEdits: edits must be a non-empty array, got null"));
      expect(() => applyEdits("a", invalid<Edit[]>(undefined))).toThrow(new TypeError("applyEdits: edits must be a non-empty array, got undefined"));
    });

    test("applyEdits() throws a TypeError for invalid edits (#107)", () => {
      expect(() => applyEdits("a", [])).toThrow(/applyEdits: edits must be a non-empty array/);
      expect(() => applyEdits("a", [ invalid<Edit>(null) ])).toThrow(new TypeError("applyEdits: edit 1 must be an object, got null"));
      expect(() => applyEdits("a", [ invalid<Edit>({ replace: "b" }) ])).toThrow(new TypeError("applyEdits: edit 1: search must be a non-empty string, got undefined"));
      expect(() => applyEdits("a", [ { search: "", replace: "b" } ])).toThrow(new TypeError("applyEdits: edit 1: search must be a non-empty string, got string"));
      expect(() => applyEdits("a", [ invalid<Edit>({ search: "a" }) ])).toThrow(new TypeError("applyEdits: edit 1: replace must be a string, got undefined"));
      for (const count of [ 0, -1, 1.5, invalid<number>("2"), invalid<number>(null) ]) {
        expect(() => applyEdits("a", [ { search: "a", replace: "b", count } ]), String(count)).toThrow(/applyEdits: edit 1: count must be a positive integer/);
      }
    });

    test("editFiles() throws a TypeError for null and undefined (#107)", () => {
      const edits: Edit[] = [ { search: "a", replace: "b" } ];
      expect(() => editFiles(invalid<string[]>(null), edits)).toThrow(new TypeError("editFiles: files must be an array of strings, got null"));
      expect(() => editFiles(invalid<string[]>(undefined), edits)).toThrow(new TypeError("editFiles: files must be an array of strings, got undefined"));
      expect(() => editFiles([ invalid<string>(null) ], edits)).toThrow(/editFiles: files must be an array of strings/);
      expect(() => editFiles([ "x.txt" ], invalid<Edit[]>(null))).toThrow(new TypeError("editFiles: edits must be a non-empty array, got null"));
      expect(() => editFiles([ "x.txt" ], invalid<Edit[]>(undefined))).toThrow(new TypeError("editFiles: edits must be a non-empty array, got undefined"));
    });

    test("parseArgs() throws a TypeError for null and undefined (#107)", () => {
      expect(() => parseArgs(invalid<string[]>(null))).toThrow(new TypeError("parseArgs: argv must be an array of strings, got null"));
      expect(() => parseArgs(invalid<string[]>(undefined))).toThrow(new TypeError("parseArgs: argv must be an array of strings, got undefined"));
    });

    test("loadEdits() rejects null and undefined with a TypeError (#107)", async () => {
      await expect(loadEdits(invalid<string>(null))).rejects.toThrow(new TypeError("loadEdits: editsFile must be a string, got null"));
      await expect(loadEdits(invalid<string>(undefined))).rejects.toThrow(new TypeError("loadEdits: editsFile must be a string, got undefined"));
    });
  });

  describe("detectEol()", () => {

    test("returns CRLF for text with CRLF and LF otherwise (#107)", () => {
      expect(detectEol("a\r\nb\r\n")).toBe("\r\n");
      expect(detectEol("a\nb\n")).toBe("\n");
      expect(detectEol("no line break")).toBe("\n");
    });
  });

  describe("applyEdits()", () => {

    test("replaces a search text that occurs once (#107)", () => {
      expect(applyEdits("one two three\n", [ { search: "two", replace: "2" } ])).toBe("one 2 three\n");
    });

    test("keeps CRLF and matches multi-line search texts written with \\n (#107)", () => {
      const text = "a\r\nb\r\nc\r\n";
      expect(applyEdits(text, [ { search: "a\nb\n", replace: "x\ny\nz\n" } ])).toBe("x\r\ny\r\nz\r\nc\r\n");
    });

    test("matches search texts written with \\r\\n in an LF text and keeps LF (#107)", () => {
      expect(applyEdits("a\nb\n", [ { search: "a\r\nb", replace: "c\r\nd" } ])).toBe("c\nd\n");
    });

    test("throws if a search text does not occur (#107)", () => {
      expect(() => applyEdits("abc", [ { search: "x", replace: "y" } ])).toThrow('applyEdits: edit 1: expected 1 occurrence(s) of "x", found 0');
    });

    test("throws if a search text occurs more often than expected (#107)", () => {
      expect(() => applyEdits("a a", [ { search: "a", replace: "b" } ])).toThrow('applyEdits: edit 1: expected 1 occurrence(s) of "a", found 2');
    });

    test("replaces every occurrence when count matches (#107)", () => {
      expect(applyEdits("a a", [ { search: "a", replace: "b", count: 2 } ])).toBe("b b");
      expect(() => applyEdits("a a", [ { search: "a", replace: "b", count: 3 } ])).toThrow(/expected 3 occurrence\(s\) of "a", found 2/);
    });

    test("applies edits in order; a later edit sees the result of an earlier one (#107)", () => {
      const edits: Edit[] = [ { search: "a", replace: "b" }, { search: "bb", replace: "c" } ];
      expect(applyEdits("ab", edits)).toBe("c");
    });

    test("deletes the search text when replace is empty (#107)", () => {
      expect(applyEdits("keep\ndrop\nkeep too\n", [ { search: "drop\n", replace: "" } ])).toBe("keep\nkeep too\n");
    });

    test("shortens long search texts in the error message (#107)", () => {
      const search = "x".repeat(100);
      expect(() => applyEdits("abc", [ { search, replace: "" } ])).toThrow(`"${"x".repeat(60)}..."`);
    });
  });

  describe("editFiles()", () => {
    let root: string;

    beforeEach(() => {
      root = fs.mkdtempSync(path.join(os.tmpdir(), "edit-"));
      fs.writeFileSync(path.join(root, "crlf.txt"), "first\r\nsecond\r\n");
      fs.writeFileSync(path.join(root, "lf.txt"), "first\nsecond\n");
      fs.writeFileSync(path.join(root, "other.txt"), "nothing to see\n");
    });

    afterEach(() => {
      fs.rmSync(root, { recursive: true, force: true });
    });

    test("edits every file, keeps its line endings and returns the changed files (#107)", () => {
      const files   = [ path.join(root, "crlf.txt"), path.join(root, "lf.txt") ];
      const changed = editFiles(files, [ { search: "first\nsecond", replace: "1\n2" } ]);

      expect(changed).toEqual(files);
      expect(fs.readFileSync(files[0] ?? "", "utf8")).toBe("1\r\n2\r\n");
      expect(fs.readFileSync(files[1] ?? "", "utf8")).toBe("1\n2\n");
    });

    test("writes no file if an edit fails in one of them (#107)", () => {
      const files = [ path.join(root, "crlf.txt"), path.join(root, "other.txt") ];

      expect(() => editFiles(files, [ { search: "first", replace: "1" } ])).toThrow(/other\.txt: applyEdits: edit 1: expected 1 occurrence\(s\) of "first", found 0/);
      expect(fs.readFileSync(path.join(root, "crlf.txt"), "utf8")).toBe("first\r\nsecond\r\n");
    });

    test("does not return a file whose text stays the same (#107)", () => {
      const file = path.join(root, "lf.txt");
      expect(editFiles([ file ], [ { search: "first", replace: "first" } ])).toEqual([]);
    });
  });

  describe("parseArgs()", () => {

    test("returns the edits file and the files to edit (#107)", () => {
      expect(parseArgs([ "edits.json", "a.ts", "b.ts" ])).toEqual({ editsFile: "edits.json", files: [ "a.ts", "b.ts" ] });
    });

    test("throws with the usage if fewer than two arguments are given (#107)", () => {
      expect(() => parseArgs([])).toThrow(/usage: node \.config\/edit\/run\.mjs <edits\.json\|edits\.mjs> <file> \.\.\./);
      expect(() => parseArgs([ "edits.json" ])).toThrow(/usage:/);
    });
  });

  describe("loadEdits()", () => {
    let root: string;

    beforeEach(() => {
      root = fs.mkdtempSync(path.join(os.tmpdir(), "edit-"));
    });

    afterEach(() => {
      fs.rmSync(root, { recursive: true, force: true });
    });

    test("loads the edits from a .json file (#107)", async () => {
      const file = path.join(root, "edits.json");
      fs.writeFileSync(file, JSON.stringify([ { search: "a", replace: "b" } ]));
      await expect(loadEdits(file)).resolves.toEqual([ { search: "a", replace: "b" } ]);
    });

    test("loads the edits from the default export of an .mjs file (#107)", async () => {
      const file = path.join(root, "edits.mjs");
      fs.writeFileSync(file, "export default [ { search: `a\nb`, replace: \"c\", count: 2 } ];\n");
      await expect(loadEdits(file)).resolves.toEqual([ { search: "a\nb", replace: "c", count: 2 } ]);
    });

    test("rejects edits that are not valid (#107)", async () => {
      const file = path.join(root, "edits.json");
      fs.writeFileSync(file, JSON.stringify({ search: "a", replace: "b" }));
      await expect(loadEdits(file)).rejects.toThrow(/loadEdits: edits must be a non-empty array, got object/);
    });
  });
});

/**
 * src/test/@config/dist/00.02.extract.test.ts: ts-obsidian-log
 *
 * Tests of the extraction script `.config/dist/extract.mjs`.
 *
 * Covers: `null` / `undefined` parameter checks, the `package.json` for
 * `dist/` (removed fields, paths relative to `dist/`, no mutation), copy jobs
 * from the `files` entries (including rejected paths), the folders emptied
 * before copying, and the extraction itself in a temporary directory that
 * each test creates and removes (file system boundary).
 *
 *//*
 *  Issues:
 *  - #29 Build into build/ and extract the package into dist/
 *  - #39 Put the types condition first in exports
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
import { fileURLToPath } from "node:url";
import   path            from "node:path";
import   fs              from "node:fs";
import   os              from "node:os";
import { cleanTargets,
         distCopies,
         distManifest,
         extract,
         stripBuild    } from "../../../../.config/dist/extract.mjs";
import { invalid       } from "../../helpers";

/**
 * Returns a package.json as in the project root: paths point to build/.
 *
 * @returns A new manifest object on every call.
 * @issues #29
 */
function projectManifest(): Record<string, unknown> {
  return {
    name:    "example",
    version: "1.2.3",
    private: true,
    type:    "module",
    main:    "build/lib/index.js",
    module:  "build/lib/index.js",
    types:   "build/lib/index.d.ts",
    exports: { ".": { import: "./build/lib/index.js", types: "./build/lib/index.d.ts" } },
    files:   [ "build/lib/index.js", "build/docs/", "README.md" ],
    scripts: { build: "rollup" },
    peerDependencies: { obsidian: ">=1.8.7" },
    devDependencies:  { vitest: "^4.0.0" },
  };
}

/**
 * Writes a file below root, creating its folders.
 *
 * @param root - The root folder.
 * @param file - The path of the file, relative to `root`.
 * @param contents - The text to write.
 * @issues #29
 */
function write(root: string, file: string, contents: string): void {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), contents);
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  describe("parameter checks", () => {
    test("stripBuild() throws a TypeError for null and undefined (#29)", () => {
      expect(() => stripBuild(invalid<string>(null))).toThrow(TypeError);
      expect(() => stripBuild(invalid<string>(undefined))).toThrow(TypeError);
    });

    test("distManifest() throws a TypeError for null, undefined and arrays (#29)", () => {
      expect(() => distManifest(invalid<Record<string, unknown>>(null))).toThrow(TypeError);
      expect(() => distManifest(invalid<Record<string, unknown>>(undefined))).toThrow(TypeError);
      expect(() => distManifest(invalid<Record<string, unknown>>([]))).toThrow(TypeError);
    });

    test("distCopies() throws a TypeError for null, undefined and entries that are no strings (#29)", () => {
      expect(() => distCopies(invalid<string[]>(null))).toThrow(TypeError);
      expect(() => distCopies(invalid<string[]>(undefined))).toThrow(TypeError);
      expect(() => distCopies(invalid<string[]>([ 42 ]))).toThrow(TypeError);
    });

    test("cleanTargets() throws a TypeError for null and undefined (#29)", () => {
      expect(() => cleanTargets(invalid<[]>(null))).toThrow(TypeError);
      expect(() => cleanTargets(invalid<[]>(undefined))).toThrow(TypeError);
    });

    test("extract() throws a TypeError for null and undefined (#29)", () => {
      expect(() => extract(invalid<string>(null))).toThrow(TypeError);
      expect(() => extract(invalid<string>(undefined))).toThrow(TypeError);
    });
  });

  describe("stripBuild()", () => {
    test("removes a leading 'build/' or './build/' (#29)", () => {
      expect(stripBuild("build/lib/index.js")).toBe("lib/index.js");
      expect(stripBuild("./build/lib/index.js")).toBe("./lib/index.js");
    });

    test("leaves other paths unchanged (#29)", () => {
      expect(stripBuild("README.md")).toBe("README.md");
      expect(stripBuild("src/build/x.js")).toBe("src/build/x.js");
    });
  });

  describe("distManifest()", () => {
    test("removes devDependencies, scripts and private (#29)", () => {
      const manifest = distManifest(projectManifest());
      expect(manifest).not.toHaveProperty("devDependencies");
      expect(manifest).not.toHaveProperty("scripts");
      expect(manifest).not.toHaveProperty("private");
    });

    test("makes main, module, types, nested exports and files relative to dist/ (#29)", () => {
      const manifest = distManifest(projectManifest());
      expect(manifest.main).toBe("lib/index.js");
      expect(manifest.module).toBe("lib/index.js");
      expect(manifest.types).toBe("lib/index.d.ts");
      expect(manifest.exports).toEqual({ ".": { import: "./lib/index.js", types: "./lib/index.d.ts" } });
      expect(manifest.files).toEqual([ "lib/index.js", "docs/", "README.md" ]);
    });

    test("keeps all other fields unchanged (#29)", () => {
      const manifest = distManifest(projectManifest());
      expect(manifest.name).toBe("example");
      expect(manifest.version).toBe("1.2.3");
      expect(manifest.type).toBe("module");
      expect(manifest.peerDependencies).toEqual({ obsidian: ">=1.8.7" });
    });

    test("does not change the given object (#29)", () => {
      const pkg = projectManifest();
      distManifest(pkg);
      expect(pkg).toEqual(projectManifest());
    });

    test("keeps values in exports that are no paths, such as null to block a subpath (#29)", () => {
      const manifest = distManifest({ exports: { ".": "./build/lib/index.js", "./internal": null } });
      expect(manifest.exports).toEqual({ ".": "./lib/index.js", "./internal": null });
    });

    test("keeps the key order of the conditions in exports (#39)", () => {
      const manifest = distManifest({ exports: { ".": { types: "./build/lib/index.d.ts", import: "./build/lib/index.js" } } });
      // JSON.stringify keeps the key order, toEqual() would ignore it
      expect(JSON.stringify(manifest.exports)).toBe(JSON.stringify({ ".": { types: "./lib/index.d.ts", import: "./lib/index.js" } }));
    });

    test("works without optional path fields (#29)", () => {
      expect(distManifest({ name: "example" })).toEqual({ name: "example" });
    });
  });

  describe("distCopies()", () => {
    test("copies paths below build/ to the same path below dist/ and root files to dist/ (#29)", () => {
      expect(distCopies([ "build/lib/index.js", "build/docs/", "README.md" ])).toEqual([
        { from: "build/lib/index.js", to: "lib/index.js" },
        { from: "build/docs/",        to: "docs/" },
        { from: "README.md",          to: "README.md" },
      ]);
    });

    test("rejects paths that leave the project root (#29)", () => {
      expect(() => distCopies([ "../secret.txt" ])).toThrow(/outside the project root/);
      expect(() => distCopies([ "build/../../x" ])).toThrow(/outside the project root/);
      expect(() => distCopies([ "/etc/passwd" ])).toThrow(/outside the project root/);
    });
  });

  describe("cleanTargets()", () => {
    test("returns each top level folder below dist/ once, but no files of dist/ itself (#29)", () => {
      expect(cleanTargets(distCopies([ "build/lib/index.js", "build/lib/index.d.ts", "build/docs/", "README.md" ])))
        .toEqual([ "lib", "docs" ]);
    });
  });

  describe("extract()", () => {
    let root: string;

    beforeEach(() => {
      root = fs.mkdtempSync(path.join(os.tmpdir(), "extract-"));
      write(root, "package.json", JSON.stringify(projectManifest()));
      write(root, "build/lib/index.js", "export {};");
      write(root, "build/docs/index.html", "<h1>API</h1>");
      write(root, "build/docs/assets/style.css", "body {}");
      write(root, "README.md", "# Example");
    });

    afterEach(() => {
      fs.rmSync(root, { recursive: true, force: true });
    });

    test("copies the files and folders listed in files to dist/ (#29)", () => {
      extract(root);
      expect(fs.readFileSync(path.join(root, "dist/lib/index.js"), "utf8")).toBe("export {};");
      expect(fs.readFileSync(path.join(root, "dist/docs/index.html"), "utf8")).toBe("<h1>API</h1>");
      expect(fs.readFileSync(path.join(root, "dist/docs/assets/style.css"), "utf8")).toBe("body {}");
      expect(fs.readFileSync(path.join(root, "dist/README.md"), "utf8")).toBe("# Example");
    });

    test("writes dist/package.json as returned by distManifest() (#29)", () => {
      extract(root);
      const written: unknown = JSON.parse(fs.readFileSync(path.join(root, "dist/package.json"), "utf8"));
      expect(written).toEqual(distManifest(projectManifest()));
    });

    test("removes outdated files in the emptied folders and keeps packages in dist/ (#29)", () => {
      write(root, "dist/lib/outdated.js", "old");
      write(root, "dist/docs/outdated.html", "old");
      write(root, "dist/example-1.2.2.tgz", "package");
      extract(root);
      expect(fs.existsSync(path.join(root, "dist/lib/outdated.js"))).toBe(false);
      expect(fs.existsSync(path.join(root, "dist/docs/outdated.html"))).toBe(false);
      expect(fs.existsSync(path.join(root, "dist/example-1.2.2.tgz"))).toBe(true);
    });

    test("throws with the path when a listed file is missing (#29)", () => {
      fs.rmSync(path.join(root, "build/lib/index.js"));
      expect(() => extract(root)).toThrow(/build\/lib\/index\.js/);
    });
  });
});

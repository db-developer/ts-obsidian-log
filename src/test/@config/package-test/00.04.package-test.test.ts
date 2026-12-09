/**
 * src/test/@config/package-test/00.04.package-test.test.ts: ts-obsidian-log
 *
 * Tests of the package test helpers `.config/package-test/package-test.mjs`.
 *
 * Covers: `null` / `undefined` parameter checks, the file name of the
 * packed package, the files of the consumer project (manifest, both
 * tsconfigs, the consumer code that uses every public export, the
 * `obsidian` stub and its registration, the runtime checks), and the steps
 * of the package test. The steps themselves run in `npm run test:package`
 * (`.config/package-test/run.mjs`), not here.
 *
 *//*
 *  Issues:
 *  - #56 Test the packed package as a consumer
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #101 Add NoticeLevels and document the convention for notice() levels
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
import { consumerFiles,
         consumerSteps,
         tarballName   } from "../../../../.config/package-test/package-test.mjs";
import { defined,
         invalid       } from "../../helpers";

/** The public entry point of the library, three levels above this folder. */
const INDEX_TS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../lib/index.ts");

/**
 * Returns the names exported by `src/lib/index.ts`.
 *
 * @returns The exported names, types included.
 * @issues #56
 */
function publicExports(): string[] {
  const source = fs.readFileSync(INDEX_TS, "utf8");
  return [ ...source.matchAll(/^export (?:type )?\{([^}]*)\}/gm) ]
    .flatMap((match) => defined(match[1], "the export list").split(","))
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
}

/**
 * Parses a JSON file of the consumer project.
 *
 * @param files - The files of the consumer project (name → content).
 * @param name - The name of the JSON file.
 * @returns The parsed content.
 * @throws Error if the file is missing.
 * @issues #56
 */
function json(files: Record<string, string>, name: string): unknown {
  return JSON.parse(defined(files[name], name));
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  describe("parameter checks", () => {
    test("tarballName() throws a TypeError for null and undefined (#56)", () => {
      expect(() => tarballName(invalid<string>(null), "1.0.0")).toThrow(TypeError);
      expect(() => tarballName(invalid<string>(undefined), "1.0.0")).toThrow(TypeError);
      expect(() => tarballName("example", invalid<string>(null))).toThrow(TypeError);
      expect(() => tarballName("example", invalid<string>(undefined))).toThrow(TypeError);
    });

    test("consumerFiles() throws a TypeError for null and undefined (#56)", () => {
      expect(() => consumerFiles(invalid<string>(null))).toThrow(TypeError);
      expect(() => consumerFiles(invalid<string>(undefined))).toThrow(TypeError);
    });

    test("consumerSteps() throws a TypeError for null and undefined (#56)", () => {
      expect(() => consumerSteps(invalid<string>(null), "npm-cli.js", "tsc")).toThrow(TypeError);
      expect(() => consumerSteps(invalid<string>(undefined), "npm-cli.js", "tsc")).toThrow(TypeError);
      expect(() => consumerSteps("node", invalid<string>(null), "tsc")).toThrow(TypeError);
      expect(() => consumerSteps("node", invalid<string>(undefined), "tsc")).toThrow(TypeError);
      expect(() => consumerSteps("node", "npm-cli.js", invalid<string>(null))).toThrow(TypeError);
      expect(() => consumerSteps("node", "npm-cli.js", invalid<string>(undefined))).toThrow(TypeError);
    });
  });

  describe("tarballName()", () => {
    test("names the package like npm pack: <name>-<version>.tgz (#56)", () => {
      expect(tarballName("ts-obsidian-log", "2.1.0")).toBe("ts-obsidian-log-2.1.0.tgz");
    });

    test("turns a scoped name into <scope>-<name> (#56)", () => {
      expect(tarballName("@scope/example", "1.0.0")).toBe("scope-example-1.0.0.tgz");
    });
  });

  describe("consumerFiles()", () => {
    const files = consumerFiles("C:\\temp\\dist\\ts-obsidian-log-2.1.0.tgz");

    test("creates the files of the consumer project (#56)", () => {
      expect(Object.keys(files).sort()).toEqual([
        "consumer.ts", "hooks.mjs", "obsidian-stub.mjs", "package.json", "register.mjs",
        "smoke.mjs", "tsconfig.bundler.json", "tsconfig.node16.json",
      ]);
    });

    test("package.json is an ES module project that installs the .tgz with forward slashes (#56)", () => {
      expect(json(files, "package.json")).toEqual({
        name: "consumer",
        private: true,
        type: "module",
        dependencies: { "ts-obsidian-log": "file:C:/temp/dist/ts-obsidian-log-2.1.0.tgz" },
      });
    });

    test("the tsconfigs check consumer.ts strictly with bundler and node16 resolution (#56)", () => {
      expect(json(files, "tsconfig.bundler.json")).toEqual({
        compilerOptions: { strict: true, noEmit: true, target: "ES2022", module: "ESNext", moduleResolution: "bundler", types: [] },
        files: [ "consumer.ts" ],
      });
      expect(json(files, "tsconfig.node16.json")).toEqual({
        compilerOptions: { strict: true, noEmit: true, target: "ES2022", module: "node16", moduleResolution: "node16", types: [] },
        files: [ "consumer.ts" ],
      });
    });

    test("consumer.ts uses every public export of src/lib/index.ts (#56)", () => {
      const consumer = defined(files["consumer.ts"], "consumer.ts");
      const names = publicExports();
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        expect(consumer, name).toMatch(new RegExp(`\\b${name}\\b`));
      }
      expect(consumer).toContain('from "ts-obsidian-log"');
    });

    test("consumer.ts expects a type error for an invalid log level, so the types are not any (#56)", () => {
      expect(files["consumer.ts"]).toMatch(/@ts-expect-error[^\n]*\n[^\n]*"verbose"/);
    });

    test("consumer.ts expects a type error for a mistyped member of NoticeLevels (#101)", () => {
      expect(files["consumer.ts"]).toMatch(/@ts-expect-error[^\n]*\n[^\n]*NoticeLevels\.SUCESS/);
    });

    test("register.mjs registers hooks.mjs, which resolves obsidian to the stub (#56)", () => {
      expect(files["register.mjs"]).toContain('register("./hooks.mjs", import.meta.url)');
      expect(files["hooks.mjs"]).toContain('specifier === "obsidian"');
      expect(files["hooks.mjs"]).toContain("./obsidian-stub.mjs");
      expect(files["obsidian-stub.mjs"]).toContain("export class Notice");
    });

    test("smoke.mjs replaces the console before it loads the library, and checks banner and sourcemap (#56)", () => {
      const smoke = defined(files["smoke.mjs"], "smoke.mjs");
      expect(smoke.indexOf("console.info =")).toBeGreaterThan(-1);
      expect(smoke.indexOf("console.info =")).toBeLessThan(smoke.indexOf('import("ts-obsidian-log")'));
      expect(smoke).toContain("banner");
      expect(smoke).toContain("sourcesContent");
    });
  });

  describe("consumerSteps()", () => {
    test("installs offline, checks the types twice, then runs the smoke test with the obsidian stub (#56)", () => {
      expect(consumerSteps("/usr/bin/node", "/npm/bin/npm-cli.js", "/repo/node_modules/typescript/bin/tsc")).toEqual([
        { name: "install the package", command: "/usr/bin/node",
          args: [ "/npm/bin/npm-cli.js", "install", "--offline", "--legacy-peer-deps", "--ignore-scripts", "--no-audit", "--no-fund" ] },
        { name: "check the types (moduleResolution bundler)", command: "/usr/bin/node",
          args: [ "/repo/node_modules/typescript/bin/tsc", "-p", "tsconfig.bundler.json" ] },
        { name: "check the types (moduleResolution node16)", command: "/usr/bin/node",
          args: [ "/repo/node_modules/typescript/bin/tsc", "-p", "tsconfig.node16.json" ] },
        { name: "run the library", command: "/usr/bin/node",
          args: [ "--import", "./register.mjs", "smoke.mjs" ] },
      ]);
    });
  });
});

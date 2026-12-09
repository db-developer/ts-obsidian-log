/**
 * src/test/@config/peer-typecheck/00.08.peer-typecheck.test.ts: ts-obsidian-log
 *
 * Tests of the peer type check `.config/peer-typecheck/peer-typecheck.mjs`.
 *
 * Covers: the exports, `null` / `undefined` and other invalid parameters,
 * reading the minimum version from a range, reading the range of a peer
 * dependency from package.json, the tsconfig of the check, and the command
 * line arguments. Installing the minimum version needs network access and
 * runs only in "npm run typecheck:peer".
 *
 *//*
 *  Issues:
 *  - #97 Check the minimum Obsidian version of the peer dependency
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import   fs                  from "node:fs";
import   path                from "node:path";
import * as peer             from "../../../../.config/peer-typecheck/peer-typecheck.mjs";
import { minimumVersion,
         parseArgs,
         peerRange,
         tsconfigFor       } from "../../../../.config/peer-typecheck/peer-typecheck.mjs";
import type { TsconfigOptions } from "../../../../.config/peer-typecheck/peer-typecheck.mjs";
import { invalid,
         testFileTitle     } from "../../helpers";

const OPTIONS: TsconfigOptions = {
  base:    "/project/.config/tsc/tsconfig.json",
  include: "/project/src/lib/**/*.ts",
  name:    "obsidian",
  dir:     "/temp/node_modules/obsidian"
};

describe(testFileTitle(import.meta.url), () => {

  test("exports minimumVersion, peerRange, tsconfigFor and parseArgs (#97)", () => {
    expect(Object.keys(peer).sort()).toEqual([ "minimumVersion", "parseArgs", "peerRange", "tsconfigFor" ]);
  });

  describe("parameter checks", () => {

    test("minimumVersion() throws a TypeError for null, undefined, a number and an empty string (#97)", () => {
      expect(() => minimumVersion(invalid<string>(null))).toThrow(new TypeError("minimumVersion: range must be a non-empty string, got null"));
      expect(() => minimumVersion(invalid<string>(undefined))).toThrow(new TypeError("minimumVersion: range must be a non-empty string, got undefined"));
      expect(() => minimumVersion(invalid<string>(1))).toThrow(new TypeError("minimumVersion: range must be a non-empty string, got number"));
      expect(() => minimumVersion("")).toThrow(new TypeError("minimumVersion: range must be a non-empty string, got string"));
    });

    test("peerRange() throws a TypeError for null and undefined (#97)", () => {
      expect(() => peerRange(null, "obsidian")).toThrow(new TypeError("peerRange: pkg must be an object, got null"));
      expect(() => peerRange(undefined, "obsidian")).toThrow(new TypeError("peerRange: pkg must be an object, got undefined"));
      expect(() => peerRange({}, invalid<string>(null))).toThrow(new TypeError("peerRange: name must be a non-empty string, got null"));
      expect(() => peerRange({}, invalid<string>(undefined))).toThrow(new TypeError("peerRange: name must be a non-empty string, got undefined"));
    });

    test("tsconfigFor() throws a TypeError for null, undefined and invalid fields (#97)", () => {
      expect(() => tsconfigFor(invalid<TsconfigOptions>(null))).toThrow(new TypeError("tsconfigFor: options must be an object, got null"));
      expect(() => tsconfigFor(invalid<TsconfigOptions>(undefined))).toThrow(new TypeError("tsconfigFor: options must be an object, got undefined"));
      for (const field of [ "base", "include", "name", "dir" ] as const) {
        expect(() => tsconfigFor({ ...OPTIONS, [field]: invalid<string>(null) })).toThrow(new TypeError(`tsconfigFor: ${field} must be a non-empty string, got null`));
        expect(() => tsconfigFor({ ...OPTIONS, [field]: invalid<string>(undefined) })).toThrow(new TypeError(`tsconfigFor: ${field} must be a non-empty string, got undefined`));
        expect(() => tsconfigFor({ ...OPTIONS, [field]: "" })).toThrow(new TypeError(`tsconfigFor: ${field} must be a non-empty string, got string`));
      }
    });

    test("parseArgs() throws a TypeError for null, undefined and non-string arguments (#97)", () => {
      expect(() => parseArgs(invalid<string[]>(null))).toThrow(new TypeError("parseArgs: argv must be an array of strings, got null"));
      expect(() => parseArgs(invalid<string[]>(undefined))).toThrow(new TypeError("parseArgs: argv must be an array of strings, got undefined"));
      expect(() => parseArgs([ invalid<string>(1) ])).toThrow(new TypeError("parseArgs: argv must be an array of strings, got object"));
    });
  });

  describe("minimumVersion()", () => {

    test("reads the version of >=x.y.z, ^x.y.z, ~x.y.z and x.y.z (#97)", () => {
      for (const range of [ ">=1.8.7", "^1.8.7", "~1.8.7", "1.8.7", ">= 1.8.7", " >=1.8.7 ", "v1.8.7" ]) {
        expect(minimumVersion(range), range).toBe("1.8.7");
      }
    });

    test("throws for ranges without exactly one full lower bound (#97)", () => {
      for (const range of [ "*", "latest", "1.x", ">=1.8", "<2.0.0", ">1.8.7", ">=1.8.7 <2.0.0", "1.8.7 || 2.0.0", "1.8.7-beta.1" ]) {
        expect(() => minimumVersion(range), range).toThrow(`minimumVersion: cannot read a minimum version from "${range}"; use >=x.y.z, ^x.y.z, ~x.y.z or x.y.z`);
      }
    });
  });

  describe("peerRange()", () => {

    test("returns the range of the peer dependency (#97)", () => {
      expect(peerRange({ peerDependencies: { obsidian: ">=1.8.7" } }, "obsidian")).toBe(">=1.8.7");
    });

    test("throws if package.json has no such peer dependency (#97)", () => {
      const message = "peerRange: package.json has no peer dependency \"obsidian\"";
      expect(() => peerRange({}, "obsidian")).toThrow(message);
      expect(() => peerRange({ peerDependencies: {} }, "obsidian")).toThrow(message);
      expect(() => peerRange({ peerDependencies: { obsidian: 1 } }, "obsidian")).toThrow(message);
      expect(() => peerRange({ devDependencies: { obsidian: "^1.14.4" } }, "obsidian")).toThrow(message);
    });

    test("reads a minimum version from the project's own package.json (#97)", () => {
      const pkg: unknown = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8"));
      expect(minimumVersion(peerRange(pkg, "obsidian"))).toMatch(/^\d+\.\d+\.\d+$/);
    });
  });

  describe("tsconfigFor()", () => {

    test("extends the base, checks only the sources, loads no global types and maps the peer dependency (#97)", () => {
      expect(tsconfigFor(OPTIONS)).toEqual({
        extends:         "/project/.config/tsc/tsconfig.json",
        compilerOptions: { types: [], paths: { obsidian: [ "/temp/node_modules/obsidian" ] } },
        include:         [ "/project/src/lib/**/*.ts" ]
      });
    });
  });

  describe("parseArgs()", () => {

    test("returns the name of the peer dependency (#97)", () => {
      expect(parseArgs([ "obsidian" ])).toBe("obsidian");
    });

    test("throws the usage for no, several or empty arguments (#97)", () => {
      const usage = "usage: node .config/peer-typecheck/run.mjs <peer dependency>";
      expect(() => parseArgs([])).toThrow(usage);
      expect(() => parseArgs([ "obsidian", "moment" ])).toThrow(usage);
      expect(() => parseArgs([ "" ])).toThrow(usage);
    });
  });
});

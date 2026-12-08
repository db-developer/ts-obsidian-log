/**
 * src/test/@config/rollup/00.03.sourcemap.test.ts: ts-obsidian-log
 *
 * Tests of the sourcemap helpers `.config/rollup/sourcemap.mjs`.
 *
 * Covers: `null` / `undefined` parameter checks, the conversion of source
 * paths from the repository layout (`build/lib/` → `../../src/...`) to the
 * package layout (`lib/` → `../src/...`), Windows path separators, paths
 * that stay unchanged, and paths that would leave the package.
 *
 *//*
 *  Issues:
 *  - #69 Bug: the inline sourcemap points to sources outside the package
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
import { fileURLToPath     } from "node:url";
import   path                from "node:path";
import { packageSourcePath } from "../../../../.config/rollup/sourcemap.mjs";
import { invalid           } from "../../helpers";

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  describe("parameter checks", () => {
    test("packageSourcePath() throws a TypeError for null and undefined (#69)", () => {
      expect(() => packageSourcePath(invalid<string>(null))).toThrow(TypeError);
      expect(() => packageSourcePath(invalid<string>(undefined))).toThrow(TypeError);
    });
  });

  describe("packageSourcePath()", () => {
    test("turns a path to the repository's src/ into a path to src/ in the package (#69)", () => {
      expect(packageSourcePath("../../src/lib/log.ts")).toBe("../src/lib/log.ts");
      expect(packageSourcePath("../../src/lib/types.ts")).toBe("../src/lib/types.ts");
    });

    test("accepts Windows path separators and returns forward slashes (#69)", () => {
      expect(packageSourcePath("..\\..\\src\\lib\\log.internal.ts")).toBe("../src/lib/log.internal.ts");
    });

    test("leaves paths that do not start at the repository root unchanged (#69)", () => {
      expect(packageSourcePath("log.ts")).toBe("log.ts");
      expect(packageSourcePath("../docs/x.ts")).toBe("../docs/x.ts");
    });

    test("throws for a path that would still leave the package (#69)", () => {
      expect(() => packageSourcePath("../../../outside.ts")).toThrow(/outside the package/);
    });
  });
});

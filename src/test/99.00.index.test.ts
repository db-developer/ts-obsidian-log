/**
 * src/test/99.00.index.test.ts: ts-obsidian-log
 *
 * Tests of the package entry `src/lib/index.ts`.
 *
 * Covers: the exported class `Log` and its `init()`, the constant
 * `LogLevels` in the order from least to most verbose, the constant
 * `NoticeLevels`, and the exported types `LogLevel` and `NoticeLevel`
 * (checked at compile time, see the comment below).
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #18 Export NoticeLevel and LogLevels, make notice() public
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
// The exports LogLevel, LogSettings and NoticeLevel are (compile-time) types.
// They are checked with expectTypeOf, which `npm run typecheck` evaluates;
// at runtime these checks do nothing.
import { fileURLToPath    } from "node:url";
import   path               from "node:path";
import { expectTypeOf     } from "vitest";
import { Log,
         LogLevels,
         NoticeLevels     } from "../lib";
import type { LogLevel,
              NoticeLevel } from "../lib";

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  test("export 'Log' is a class (function) (initial implementation)", () => {
    expect(Log).toBeDefined();
    expect(typeof Log).toBe("function");
  });

  test("Class Log exposes static init method (initial implementation)", () => {
    expect(typeof Log.init).toBe("function");
  });

  test("export 'LogLevels' lists the levels from least to most verbose (#18)", () => {
    expect(LogLevels).toBeDefined();
    expect(Object.values(LogLevels)).toEqual(["none", "error", "warn", "info", "log", "debug"]);
  });

  test("type export 'LogLevel' is the union of the LogLevels values (#18)", () => {
    expectTypeOf<LogLevel>().toEqualTypeOf<typeof LogLevels[keyof typeof LogLevels]>();
  });

  test("type export 'NoticeLevel' covers every level except none, plus success (#18)", () => {
    expectTypeOf<NoticeLevel>().toEqualTypeOf<"error" | "warn" | "info" | "log" | "debug" | "success">();
  });

  test("export 'NoticeLevels' names every notice level (#101)", () => {
    expect(NoticeLevels).toBeDefined();
    expect(NoticeLevels).toEqual({
      ERROR: "error", WARN: "warn", INFO: "info", LOG: "log", DEBUG: "debug", SUCCESS: "success",
    });
    expect(Object.keys(NoticeLevels)).toEqual([ "ERROR", "WARN", "INFO", "LOG", "DEBUG", "SUCCESS" ]);
  });

  test("type export 'NoticeLevel' is the union of the NoticeLevels values (#101)", () => {
    expectTypeOf<NoticeLevel>().toEqualTypeOf<typeof NoticeLevels[keyof typeof NoticeLevels]>();
  });

  // the exact set of keys: any other member, e.g. a mistyped SUCESS, is a type error
  test("type of 'NoticeLevels' has exactly the six level names as keys (#101)", () => {
    expectTypeOf<keyof typeof NoticeLevels>().toEqualTypeOf<"ERROR" | "WARN" | "INFO" | "LOG" | "DEBUG" | "SUCCESS">();
  });
});

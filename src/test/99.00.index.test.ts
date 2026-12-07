// The exports LogLevel, LogSettings and NoticeLevel are (compile-time) types.
// They are checked with expectTypeOf, which `npm run typecheck` evaluates;
// at runtime these checks do nothing.
import { fileURLToPath } from "node:url";
import path from "node:path";
import { expectTypeOf } from "vitest";
import { Log, LogLevels } from "../lib";
import type { LogLevel, NoticeLevel } from "../lib";

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  test("export 'Log' is a class (function)", () => {
    expect(Log).toBeDefined();
    expect(typeof Log).toBe("function");
  });

  test("Class Log exposes static init method", () => {
    expect(typeof Log.init).toBe("function");
  });

  test("export 'LogLevels' lists the levels from least to most verbose", () => {
    expect(LogLevels).toBeDefined();
    expect(Object.values(LogLevels)).toEqual(["none", "error", "warn", "info", "log", "debug"]);
  });

  test("type export 'LogLevel' is the union of the LogLevels values", () => {
    expectTypeOf<LogLevel>().toEqualTypeOf<typeof LogLevels[keyof typeof LogLevels]>();
  });

  test("type export 'NoticeLevel' covers every level except none, plus success", () => {
    expectTypeOf<NoticeLevel>().toEqualTypeOf<"error" | "warn" | "info" | "log" | "debug" | "success">();
  });
});

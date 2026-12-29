/**
 * src/test/templates/readme/logging.example.ts: ts-obsidian-log
 *
 * Tested copy of the example test in README.md, section "Testing plugins
 * that use ts-obsidian-log". It registers a hook and a test, so
 * 99.01.readme.examples.test.ts loads it inside a `describe`.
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
// test/logging.test.ts
import { beforeEach,
         expect,
         test,
         vi                } from "vitest";
import type { MockInstance } from "vitest";

let infoSpy: MockInstance<typeof console.info>;
let Log: typeof import("../../../lib").Log;

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.resetModules();                            // fresh library: new singleton
  infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
  ({ Log } = await import("../../../lib")); // load it after the spy
});

test("logs with the plugin name", () => {
  const logger = Log.init("my-plugin", { loglevel: "info" });
  logger.info("hello");
  expect(infoSpy).toHaveBeenCalledWith("my-plugin", "hello");
});

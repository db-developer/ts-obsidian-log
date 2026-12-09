/**
 * src/test/03.01.log.public-methods.test.ts: ts-obsidian-log
 *
 * Tests of the logging getters `debug`, `log`, `info`, `warn` and `error`.
 *
 * Covers: each level logs through its console function with the plugin name
 * as prefix, a less verbose log level suppresses the output, and `error`
 * takes caught values of any type, including `null` and `undefined`.
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #10 Add linting
 *  - #12 Export Notice from the Obsidian mock
 *  - #15 Swap info and debug in the level order
 *  - #20 Accept unknown errors in error() and notice()
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #96 Restore console spies after every test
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

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("debug() logs via console.debug when loglevel allows it (initial implementation)", async () => {
    vi.resetModules();

    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "debug" });
    log.debug("dbg");

    expect(debugSpy).toHaveBeenCalledWith("plugin", "dbg");
  });

  test("debug() does not log when loglevel is less verbose (info) (#15)", async () => {
    vi.resetModules();

    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "info" });
    log.debug("dbg");

    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("debug() does not log when loglevel is lower (warn) (initial implementation)", async () => {
    vi.resetModules();

    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "warn" });
    log.debug("dbg");

    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("info() logs via console.info (initial implementation)", async () => {
    vi.resetModules();

    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "info" });
    log.info("hello");

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");
  });

  test("warn() logs via console.warn (initial implementation)", async () => {
    vi.resetModules();

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "warn" });
    log.warn("warn");

    expect(warnSpy).toHaveBeenCalledWith("plugin", "warn");
  });

  test("log() logs via console.log (initial implementation)", async () => {
    vi.resetModules();

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "log" });
    log.log("plain");

    expect(logSpy).toHaveBeenCalledWith("plugin", "plain");
  });

  // Since 2.0.0 (#20), the error comes right after the plugin name;
  // before, it was appended after the additional data.
  test("error() logs via console.error with the Error right after the plugin name (#20)", async () => {
    vi.resetModules();

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const err = new Error("boom");
    const log = Log.init("plugin", { loglevel: "error" });

    log.error(err, "failed");

    expect(errorSpy).toHaveBeenCalledWith("plugin", err, "failed");
  });

  test("error() accepts caught values that are not an Error (#20)", async () => {
    vi.resetModules();

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "error" });
    const reason = { reason: "boom" };

    // typed like a value caught in a catch block
    const caught: unknown = "kaputt";

    log.error(caught, "failed");
    log.error(reason);

    expect(errorSpy).toHaveBeenNthCalledWith(1, "plugin", "kaputt", "failed");
    expect(errorSpy).toHaveBeenNthCalledWith(2, "plugin", reason);
  });

  test("error() passes null and undefined through unchanged (#20)", async () => {
    vi.resetModules();

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "error" });

    log.error(null, "with null");
    log.error(undefined, "with undefined");

    expect(errorSpy).toHaveBeenNthCalledWith(1, "plugin", null, "with null");
    expect(errorSpy).toHaveBeenNthCalledWith(2, "plugin", undefined, "with undefined");
  });

  test("console functions are not mocked at the start of a test (#96)", () => {
    for (const fn of [ "debug", "log", "info", "warn", "error" ] as const) {
      // Reflect.get reads the value without an unbound method reference
      expect(vi.isMockFunction(Reflect.get(console, fn)), fn).toBe(false);
    }
  });

});

import { fileURLToPath } from "node:url";
import path from "node:path";

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  test("debug() logs via console.debug when loglevel allows it", async () => {
    vi.resetModules();

    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "debug" });
    log.debug("dbg");

    expect(debugSpy).toHaveBeenCalledWith("plugin", "dbg");

    debugSpy.mockRestore();
  });

  test("debug() does not log when loglevel is less verbose (info)", async () => {
    vi.resetModules();

    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "info" });
    log.debug("dbg");

    expect(debugSpy).not.toHaveBeenCalled();

    debugSpy.mockRestore();
  });

  test("debug() does not log when loglevel is lower (warn)", async () => {
    vi.resetModules();

    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "warn" });
    log.debug("dbg");

    expect(debugSpy).not.toHaveBeenCalled();

    debugSpy.mockRestore();
  });

  test("info() logs via console.info", async () => {
    vi.resetModules();

    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "info" });
    log.info("hello");

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");

    infoSpy.mockRestore();
  });

  test("warn() logs via console.warn", async () => {
    vi.resetModules();

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "warn" });
    log.warn("warn");

    expect(warnSpy).toHaveBeenCalledWith("plugin", "warn");

    warnSpy.mockRestore();
  });

  test("log() logs via console.log", async () => {
    vi.resetModules();

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "log" });
    log.log("plain");

    expect(logSpy).toHaveBeenCalledWith("plugin", "plain");

    logSpy.mockRestore();
  });

  // Since 2.0.0 (#20), the error comes right after the plugin name;
  // before, it was appended after the additional data.
  test("error() logs via console.error with the Error right after the plugin name", async () => {
    vi.resetModules();

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const err = new Error("boom");
    const log = Log.init("plugin", { loglevel: "error" });

    log.error(err, "failed");

    expect(errorSpy).toHaveBeenCalledWith("plugin", err, "failed");

    errorSpy.mockRestore();
  });

  test("error() accepts caught values that are not an Error", async () => {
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

    errorSpy.mockRestore();
  });

  test("error() passes null and undefined through unchanged", async () => {
    vi.resetModules();

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { Log } = await import("../lib/log");

    const log = Log.init("plugin", { loglevel: "error" });

    log.error(null, "with null");
    log.error(undefined, "with undefined");

    expect(errorSpy).toHaveBeenNthCalledWith(1, "plugin", null, "with null");
    expect(errorSpy).toHaveBeenNthCalledWith(2, "plugin", undefined, "with undefined");

    errorSpy.mockRestore();
  });

});

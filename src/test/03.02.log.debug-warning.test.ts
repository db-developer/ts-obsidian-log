import { fileURLToPath } from "node:url";
import path from "node:path";
import type { MockInstance } from "vitest";
import type { LogSettings } from "../lib/types";
import { defined } from "./helpers";

const WARNING_TEXT = "Debug output may not be visible";

let warnSpy:  MockInstance<typeof console.warn>;
let debugSpy: MockInstance<typeof console.debug>;

/** Loads a fresh `Log` module, so its one-time debug warning is not shown yet. */
async function loadLog() {
  const { Log } = await import("../lib/log");
  return Log;
}

/** Returns the calls of `console.warn` that carry the debug warning. */
function debugWarnings() {
  return warnSpy.mock.calls.filter(
    (args) => typeof args[1] === "string" && args[1].includes(WARNING_TEXT)
  );
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  beforeEach(() => {
    vi.resetModules();
    warnSpy  = vi.spyOn(console, "warn" ).mockImplementation(() => {});
    debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("first debug() shows the warning once, before the debug output", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "debug" });

    log.debug("dbg");

    expect(debugWarnings()).toEqual([["plugin", expect.stringContaining(WARNING_TEXT)]]);
    expect(debugSpy).toHaveBeenCalledWith("plugin", "dbg");
    expect(warnSpy.mock.invocationCallOrder[0])
      .toBeLessThan(defined(debugSpy.mock.invocationCallOrder[0], "the call order of console.debug"));
  });

  test("second debug() does not show the warning again", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "debug" });

    log.debug("first");
    log.debug("second");

    expect(debugWarnings()).toHaveLength(1);
    expect(debugSpy).toHaveBeenCalledTimes(2);
  });

  test("no warning while debug is disabled; it follows at the first enabled debug()", async () => {
    const Log = await loadLog();
    const settings: LogSettings = { loglevel: "info" };
    const log = Log.init("plugin", settings);

    log.debug("hidden");
    expect(debugWarnings()).toHaveLength(0);
    expect(debugSpy).not.toHaveBeenCalled();

    // raise the loglevel at runtime, through the object passed to Log.init()
    settings.loglevel = "debug";
    log.debug("visible");

    expect(debugWarnings()).toHaveLength(1);
    expect(debugSpy).toHaveBeenCalledWith("plugin", "visible");
  });

  test('notice() with "success" shows the warning, as it logs at debug level', async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "debug" });

    log.notice("ok", "success");

    expect(debugWarnings()).toHaveLength(1);
    expect(debugSpy).toHaveBeenCalledWith("plugin", "ok");
  });

  test("info(), log(), warn() and error() never show the warning", async () => {
    vi.spyOn(console, "info" ).mockImplementation(() => {});
    vi.spyOn(console, "log"  ).mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "debug" });

    log.info("info");
    log.log("log");
    log.warn("warn");
    log.error(new Error("boom"), "error");

    expect(debugWarnings()).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledWith("plugin", "warn");
  });

});

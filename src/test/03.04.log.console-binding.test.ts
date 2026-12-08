/**
 * src/test/03.04.log.console-binding.test.ts: ts-obsidian-log
 *
 * Tests of the console functions that `Log` returns from its getters.
 *
 * `debug`, `log`, `info`, `warn` and `error` are getters. They return the
 * console function bound to the plugin name when the level is enabled, and
 * a function that does nothing otherwise, so the caller itself calls the
 * console function and the developer tools show the caller's location. The
 * location itself cannot be observed in Vitest; these tests cover the
 * observable behavior: binding, prefix, arguments, level check at access
 * time, `setSettings()` and the one-time debug warning.
 *
 *//*
 *  Issues:
 *  - #36 Preserve the caller's location in console output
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
import type { MockInstance } from "vitest";
import type { LogSettings  } from "../lib/types";

const WARNING_TEXT = "Debug output may not be visible";

let warnSpy:  MockInstance<typeof console.warn>;
let debugSpy: MockInstance<typeof console.debug>;
let infoSpy:  MockInstance<typeof console.info>;
let errorSpy: MockInstance<typeof console.error>;

/**
 * Loads a fresh `Log` module; it captures the console spies created before.
 *
 * @returns The class `Log` of the freshly loaded module.
 * @issues #36
 */
async function loadLog() {
  const { Log } = await import("../lib/log");
  return Log;
}

/**
 * Returns the calls of `console.warn` that carry the debug warning.
 *
 * @returns The arguments of each such call.
 * @issues #36
 */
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
    infoSpy  = vi.spyOn(console, "info" ).mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("an enabled level returns the same bound function on every access (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    expect(log.info).toBe(log.info);
    expect(log.error).toBe(log.error);
  });

  test("the returned function logs with the plugin name as prefix, also without arguments (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    log.info("a", 1, { b: 2 });
    log.info();

    expect(infoSpy).toHaveBeenNthCalledWith(1, "plugin", "a", 1, { b: 2 });
    expect(infoSpy).toHaveBeenNthCalledWith(2, "plugin");
  });

  test("a detached reference keeps working (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    const { info } = log;
    info("detached");

    expect(infoSpy).toHaveBeenCalledWith("plugin", "detached");
  });

  test("a disabled level returns a function that logs nothing (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "warn" });

    log.info("hidden");
    log.debug("hidden");

    expect(infoSpy).not.toHaveBeenCalled();
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("the level is checked at access: a reference taken while disabled stays silent (#36)", async () => {
    const Log = await loadLog();
    const settings: LogSettings = { loglevel: "warn" };
    const log = Log.init("plugin", settings);

    const info = log.info;
    settings.loglevel = "info";

    info("still hidden");
    expect(infoSpy).not.toHaveBeenCalled();

    log.info("visible");
    expect(infoSpy).toHaveBeenCalledWith("plugin", "visible");
  });

  test("after setSettings() the new level applies at the next access (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    log.setSettings({ loglevel: "error" });
    log.info("hidden");
    expect(infoSpy).not.toHaveBeenCalled();

    log.setSettings({ loglevel: "info" });
    log.info("visible");
    expect(infoSpy).toHaveBeenCalledWith("plugin", "visible");
  });

  test("error passes the error right after the prefix, also null and undefined (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "error" });
    const error = new Error("boom");

    log.error(error, "context");
    log.error(null);
    log.error(undefined, "context");

    expect(errorSpy).toHaveBeenNthCalledWith(1, "plugin", error, "context");
    expect(errorSpy).toHaveBeenNthCalledWith(2, "plugin", null);
    expect(errorSpy).toHaveBeenNthCalledWith(3, "plugin", undefined, "context");
  });

  test("the debug warning is shown at the first access of an enabled debug, before any call (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "debug" });

    const debug = log.debug;
    expect(debugWarnings()).toHaveLength(1);
    expect(debugSpy).not.toHaveBeenCalled();

    debug("dbg");
    void log.debug;
    expect(debugWarnings()).toHaveLength(1);
    expect(debugSpy).toHaveBeenCalledWith("plugin", "dbg");
  });

  test("accessing a disabled debug shows no warning (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    void log.debug;

    expect(debugWarnings()).toHaveLength(0);
  });

  test("the getters have the types of the console functions they return (#36)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    expectTypeOf(log.debug).toEqualTypeOf<(...data: unknown[]) => void>();
    expectTypeOf(log.log  ).toEqualTypeOf<(...data: unknown[]) => void>();
    expectTypeOf(log.info ).toEqualTypeOf<(...data: unknown[]) => void>();
    expectTypeOf(log.warn ).toEqualTypeOf<(...data: unknown[]) => void>();
    expectTypeOf(log.error).toEqualTypeOf<(error: unknown, ...data: unknown[]) => void>();
  });
});

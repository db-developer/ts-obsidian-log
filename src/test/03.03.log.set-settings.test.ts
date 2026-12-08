/**
 * src/test/03.03.log.set-settings.test.ts: ts-obsidian-log
 *
 * Tests of `Log.setSettings()`.
 *
 * Covers: the method exists, the new settings object replaces the old one
 * (new log level, mutations of the new object apply, those of the old one
 * do not), an invalid log level falls back to `"info"`, the plugin name
 * stays, and `null` / `undefined` use the default settings.
 *
 *//*
 *  Issues:
 *  - #22 Add setSettings() to replace the logger settings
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
import { invalid           } from "./helpers";

let debugSpy: MockInstance<typeof console.debug>;
let infoSpy:  MockInstance<typeof console.info>;

/**
 * Loads a fresh `Log` module, so `init()` creates a new singleton.
 *
 * @returns The class `Log` of the freshly loaded module.
 * @issues #22
 */
async function loadLog() {
  const { Log } = await import("../lib/log");
  return Log;
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "warn").mockImplementation(() => {}); // one-time debug warning
    debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    infoSpy  = vi.spyOn(console, "info" ).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("Log instance exposes setSettings method (#22)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    expect(typeof log.setSettings).toBe("function");
  });

  test("setSettings() replaces the settings: the new loglevel takes effect (#22)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    log.debug("hidden");
    expect(debugSpy).not.toHaveBeenCalled();

    log.setSettings({ loglevel: "debug" });
    log.debug("visible");

    expect(debugSpy).toHaveBeenCalledWith("plugin", "visible");
  });

  test("after setSettings(), mutations of the new object apply, those of the old one do not (#22)", async () => {
    const Log = await loadLog();
    const oldSettings: LogSettings = { loglevel: "info" };
    const newSettings: LogSettings = { loglevel: "info" };
    const log = Log.init("plugin", oldSettings);

    log.setSettings(newSettings);

    oldSettings.loglevel = "debug";
    log.debug("old object changed");
    expect(debugSpy).not.toHaveBeenCalled();

    newSettings.loglevel = "debug";
    log.debug("new object changed");
    expect(debugSpy).toHaveBeenCalledWith("plugin", "new object changed");
    expect(debugSpy).toHaveBeenCalledTimes(1);
  });

  test("setSettings() with an invalid loglevel falls back to info and corrects the object (#22)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "debug" });
    const settings = { loglevel: invalid<LogSettings["loglevel"]>("INVALID") };

    log.setSettings(settings);

    expect(settings.loglevel).toBe("info");

    log.info("info shown");
    log.debug("debug hidden");
    expect(infoSpy).toHaveBeenCalledWith("plugin", "info shown");
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("setSettings() keeps the plugin name from init() (#22)", async () => {
    const Log = await loadLog();
    const log = Log.init("plugin", { loglevel: "info" });

    log.setSettings({ loglevel: "info" });
    log.info("hello");

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");
  });

  test("setSettings(null) uses default settings (info), like init() without settings (#22)", async () => {
    const Log = await loadLog();
    const oldSettings: LogSettings = { loglevel: "debug" };
    const log = Log.init("plugin", oldSettings);

    log.setSettings(invalid<LogSettings>(null));

    log.info("info shown");
    log.debug("debug hidden");
    expect(infoSpy).toHaveBeenCalledWith("plugin", "info shown");
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("setSettings(undefined) uses default settings (info), like init() without settings (#22)", async () => {
    const Log = await loadLog();
    const oldSettings: LogSettings = { loglevel: "debug" };
    const log = Log.init("plugin", oldSettings);

    log.setSettings(invalid<LogSettings>(undefined));

    // the old object (debug) is no longer used
    log.debug("debug hidden");
    log.info("info shown");
    expect(debugSpy).not.toHaveBeenCalled();
    expect(infoSpy).toHaveBeenCalledWith("plugin", "info shown");
  });

});

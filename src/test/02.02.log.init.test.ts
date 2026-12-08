import { fileURLToPath } from "node:url";
import path from "node:path";

vi.resetModules()

const infoSpy  = vi.spyOn(console, "info" ).mockImplementation(() => {});
const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

// dynamic import after vi.resetModules(), so the Log singleton is fresh
const { Log } = await import("../lib/log");
import type { LogSettings } from "../lib/types";
import { invalid } from "./helpers";

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {
  beforeEach(() => {
    infoSpy.mockClear();
    debugSpy.mockClear();
  });

  afterAll(() => {
    infoSpy.mockRestore();
    debugSpy.mockRestore();
  });

  // initial singleton instance (used by all tests)
  const settings: LogSettings = { loglevel: "log" };
  const initialLog = Log.init("plugin-A", settings);

  test("Log.init returns the same singleton instance", () => {
    const secondLog = Log.init("plugin-B", { loglevel: "debug" });
    expect(secondLog).toBe(initialLog);
  });

  test("pluginname is taken from first init", () => {
    const log = Log.init("ignored-pluginname", { loglevel: "debug" });
    log.info("hello");

    // pluginname comes from the initial instance
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "hello");
  });

  test("loglevel controls which messages are emitted", () => {
    const log = Log.init("level-test", { loglevel: "debug" }); // ignored, singleton already initialized

    // singleton exists → loglevel stays 'log' from the first init
    log.info("info-msg");   // info is below log → allowed
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "info-msg");

    log.debug("debug-msg"); // debug is above log → not allowed
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("invalid loglevel on subsequent init does not change singleton", () => {
    const log = Log.init("fallback-test", { loglevel: invalid<LogSettings["loglevel"]>("INVALID") });

    // singleton exists → loglevel stays 'log' from the first init
    log.info("other-info-msg");   // info is below log → allowed
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "other-info-msg");

    log.debug("other-debug-msg"); // debug is above log → not allowed
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("settings.loglevel can be mutated at runtime (increased)", () => {
    const log = initialLog;

    // info is below log → logged
    log.info("yet-an-info");
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "yet-an-info");

    // debug is above log → not logged
    log.debug("yet-a-debug");
    expect(debugSpy).not.toHaveBeenCalled();

    infoSpy.mockClear();
    debugSpy.mockClear();

    // raise the loglevel to debug at runtime, through the object passed to Log.init()
    settings.loglevel = "debug";

    // info is below debug → logged
    log.info("yet-a-second-info");
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "yet-a-second-info");

    // debug equals debug → now logged
    log.debug("yet-a-second-debug");
    expect(debugSpy).toHaveBeenCalledWith("plugin-A", "yet-a-second-debug");
  });
});

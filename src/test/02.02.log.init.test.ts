/**
 * src/test/02.02.log.init.test.ts: ts-obsidian-log
 *
 * Tests of `Log.init()` and the singleton.
 *
 * Covers: later calls return the first instance and keep its plugin name,
 * the log level of the settings controls the output, an invalid log level
 * in a later call changes nothing, and a change of `loglevel` at runtime
 * takes effect.
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #10 Add linting
 *  - #12 Export Notice from the Obsidian mock
 *  - #15 Swap info and debug in the level order
 *  - #40 Clean up the console spies and private access in the init tests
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
import { fileURLToPath    } from "node:url";
import   path               from "node:path";
import type { MockInstance } from "vitest";
import type { Log as LogClass } from "../lib/log";
import type { LogSettings } from "../lib/types";
import { invalid          } from "./helpers";

let infoSpy:  MockInstance<typeof console.info>;
let debugSpy: MockInstance<typeof console.debug>;
let Log:      typeof LogClass;

// initial singleton instance (used by all tests)
const settings: LogSettings = { loglevel: "log" };
let initialLog: LogClass;

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {
  // in beforeAll, not at module level: 00.00 imports every test file before
  // the first test runs, so module-level spies would be active in the tests
  // of all earlier files (#96)
  beforeAll(async () => {
    vi.resetModules();

    infoSpy  = vi.spyOn(console, "info" ).mockImplementation(() => {});
    debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    // dynamic import after vi.resetModules(), so the Log singleton is fresh
    ({ Log } = await import("../lib/log"));
    initialLog = Log.init("plugin-A", settings);
  });

  beforeEach(() => {
    infoSpy.mockClear();
    debugSpy.mockClear();
  });

  afterAll(() => {
    infoSpy.mockRestore();
    debugSpy.mockRestore();
  });

  test("Log.init returns the same singleton instance (initial implementation)", () => {
    const secondLog = Log.init("plugin-B", { loglevel: "debug" });
    expect(secondLog).toBe(initialLog);
  });

  test("pluginname is taken from first init (initial implementation)", () => {
    const log = Log.init("ignored-pluginname", { loglevel: "debug" });
    log.info("hello");

    // pluginname comes from the initial instance
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "hello");
  });

  test("loglevel controls which messages are emitted (initial implementation)", () => {
    const log = Log.init("level-test", { loglevel: "debug" }); // ignored, singleton already initialized

    // singleton exists → loglevel stays 'log' from the first init
    log.info("info-msg");   // info is below log → allowed
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "info-msg");

    log.debug("debug-msg"); // debug is above log → not allowed
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("invalid loglevel on subsequent init does not change singleton (initial implementation)", () => {
    const log = Log.init("fallback-test", { loglevel: invalid<LogSettings["loglevel"]>("INVALID") });

    // singleton exists → loglevel stays 'log' from the first init
    log.info("other-info-msg");   // info is below log → allowed
    expect(infoSpy).toHaveBeenCalledWith("plugin-A", "other-info-msg");

    log.debug("other-debug-msg"); // debug is above log → not allowed
    expect(debugSpy).not.toHaveBeenCalled();
  });

  test("settings.loglevel can be mutated at runtime (increased) (initial implementation)", () => {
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

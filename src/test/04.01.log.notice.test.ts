import { fileURLToPath } from "node:url";
import path from "node:path";
import type { NoticeLevel } from "../lib/types";
import type { Notice } from "./__mocks__/obsidian";
import { invalid } from "./helpers";

// notices created by the Log instance loaded in the current test
let notices: readonly Notice[] = [];

/**
 * Loads a fresh `Log` together with the Obsidian mock it uses, and points
 * `notices` to the notices this `Log` creates.
 */
async function loadLog() {
  const { Log }    = await import("../lib/log");
  const { Notice } = await import("./__mocks__/obsidian");
  notices = Notice.instances;
  return Log;
}

/** Returns the most recently created notice; fails the test if there is none. */
function lastNotice(): Notice {
  const notice = notices.at(-1);
  if (!notice) throw new Error("expected a Notice to be created, but none was");
  return notice;
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  beforeEach(() => {
    vi.resetModules();
  });

  test("notice() with undefined level logs info and shows info notice", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "info" });
    log.notice("hello");

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-info");

    infoSpy.mockRestore();
  });

  test("notice() with Error logs error and shows error notice with stack", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const Log = await loadLog();

    const err = new Error("boom");
    const log = Log.init("plugin", { loglevel: "error" });

    log.notice("failed", err);

    expect(errorSpy).toHaveBeenCalledWith("plugin", "failed", err);
    expect(lastNotice().message).toBe("failed\r\nError: boom");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-error");

    errorSpy.mockRestore();
  });

  test("notice() with a caught string shows an error notice", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "error" });

    // typed like a value caught in a catch block
    const caught: unknown = "kaputt";

    log.notice("failed", caught);

    expect(errorSpy).toHaveBeenCalledWith("plugin", "failed", "kaputt");
    expect(lastNotice().message).toBe("failed\r\nkaputt");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-error");

    errorSpy.mockRestore();
  });

  test("notice() with a caught object shows an error notice", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "error" });
    const reason = { reason: "boom" };

    log.notice("failed", reason);

    expect(errorSpy).toHaveBeenCalledWith("plugin", "failed", reason);
    expect(lastNotice().message).toBe("failed\r\n[object Object]");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-error");

    errorSpy.mockRestore();
  });

  test("notice() with null level behaves like undefined (info notice)", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "info" });
    log.notice("hello", null);

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");
    expect(lastNotice().message).toBe("hello");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-info");

    infoSpy.mockRestore();
  });

  test('notice() with "success" shows success notice and logs as debug', async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "debug" });
    log.notice("ok", "success");

    expect(debugSpy).toHaveBeenCalledWith("plugin", "ok");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-success");

    debugSpy.mockRestore();
  });

  test("notice() with debug does log but does not show a notice", async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "debug" });
    log.notice("dbg", "debug");

    expect(debugSpy).toHaveBeenCalledWith("plugin", "dbg");

    // check that no notice added a class
    for (const notice of notices) {
      expect(notice.messageEl.addClass).not.toHaveBeenCalled();
    }

    debugSpy.mockRestore();
  });

  test("notice() with log level shows neutral notice", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "log" });
    log.notice("plain", "log");

    expect(logSpy).toHaveBeenCalledWith("plugin", "plain");
    expect(lastNotice().messageEl.addClass).not.toHaveBeenCalled();

    logSpy.mockRestore();
  });

  test("notice() with warn level shows warning notice", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "info" });
    log.notice("be careful", "warn");

    expect(warnSpy).toHaveBeenCalledWith("plugin", "be careful");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-warn");

    warnSpy.mockRestore();
  });

  // Since 2.0.0 (#20), a value that is not a notice level is a caught error
  // value; before, it fell back to an info notice.
  test("notice() with a string that is not a level shows an error notice", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "info" });
    // level is invalid on purpose
    log.notice("default case test", invalid<NoticeLevel>("unknown"));

    expect(errorSpy).toHaveBeenCalledWith("plugin", "default case test", "unknown");
    expect(lastNotice().message).toBe("default case test\r\nunknown");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-error");

    errorSpy.mockRestore();
  });

});

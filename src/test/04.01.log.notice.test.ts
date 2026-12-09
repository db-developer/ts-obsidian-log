/**
 * src/test/04.01.log.notice.test.ts: ts-obsidian-log
 *
 * Tests of `Log.notice()` with the Obsidian mock of `Notice`.
 *
 * Covers: each notice level (console output, Notice and its CSS class; no
 * Notice for `"debug"`), no level and `null`, and caught error values
 * (`Error`, strings that are no level, objects), which are logged as errors
 * and shown as error notices, and the notice duration from the settings
 * (`noticeduration`).
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #9 Add typecheck script and fix type errors
 *  - #10 Add linting
 *  - #12 Export Notice from the Obsidian mock
 *  - #20 Accept unknown errors in error() and notice()
 *  - #64 Configurable notice duration
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #101 Add NoticeLevels and document the convention for notice() levels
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
import type { LogSettings,
              NoticeLevel } from "../lib/types";
import type { Notice      } from "./__mocks__/obsidian";
import { invalid          } from "./helpers";

// notices created by the Log instance loaded in the current test
let notices: readonly Notice[] = [];

/**
 * Loads a fresh `Log` together with the Obsidian mock it uses, and points
 * `notices` to the notices this `Log` creates.
 *
 * @returns The class `Log` of the freshly loaded module.
 * @issues #12
 */
async function loadLog() {
  const { Log }    = await import("../lib/log");
  const { Notice } = await import("./__mocks__/obsidian");
  notices = Notice.instances;
  return Log;
}

/**
 * Returns the most recently created notice; fails the test if there is none.
 *
 * @returns The last created notice.
 * @throws Error if no notice was created.
 * @issues #10
 */
function lastNotice(): Notice {
  const notice = notices.at(-1);
  if (!notice) throw new Error("expected a Notice to be created, but none was");
  return notice;
}

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  beforeEach(() => {
    vi.resetModules();
  });

  test("notice() with undefined level logs info and shows info notice (initial implementation)", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "info" });
    log.notice("hello");

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-info");

    infoSpy.mockRestore();
  });

  test("notice() with Error logs error and shows error notice with stack (initial implementation)", async () => {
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

  test("notice() with a caught string shows an error notice (#20)", async () => {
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

  test("notice() with a caught object shows an error notice (#20)", async () => {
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

  test("notice() with null level behaves like undefined (info notice) (#20)", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "info" });
    log.notice("hello", null);

    expect(infoSpy).toHaveBeenCalledWith("plugin", "hello");
    expect(lastNotice().message).toBe("hello");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-info");

    infoSpy.mockRestore();
  });

  test('notice() with "success" shows success notice and logs as debug (initial implementation)', async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "debug" });
    log.notice("ok", "success");

    expect(debugSpy).toHaveBeenCalledWith("plugin", "ok");
    expect(lastNotice().messageEl.addClass).toHaveBeenCalledWith("notice-success");

    debugSpy.mockRestore();
  });

  test("notice() with debug does log but does not show a notice (initial implementation)", async () => {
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

  test("notice() with log level shows neutral notice (initial implementation)", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    const Log = await loadLog();

    const log = Log.init("plugin", { loglevel: "log" });
    log.notice("plain", "log");

    expect(logSpy).toHaveBeenCalledWith("plugin", "plain");
    expect(lastNotice().messageEl.addClass).not.toHaveBeenCalled();

    logSpy.mockRestore();
  });

  test("notice() with warn level shows warning notice (initial implementation)", async () => {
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
  test("notice() with a string that is not a level shows an error notice (#20)", async () => {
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

  test("notice() with every member of NoticeLevels logs and shows the notice of that level (#101)", async () => {
    const spies = {
      error: vi.spyOn(console, "error").mockImplementation(() => {}),
      warn:  vi.spyOn(console, "warn").mockImplementation(() => {}),
      info:  vi.spyOn(console, "info").mockImplementation(() => {}),
      log:   vi.spyOn(console, "log").mockImplementation(() => {}),
      debug: vi.spyOn(console, "debug").mockImplementation(() => {}),
    };

    const Log              = await loadLog();
    const { NoticeLevels } = await import("../lib/types");

    const log = Log.init("plugin", { loglevel: "debug" });

    // member, console function, CSS class of the notice (null: no class, undefined: no notice)
    const cases = [
      [ NoticeLevels.ERROR,   spies.error, "notice-error"   ],
      [ NoticeLevels.WARN,    spies.warn,  "notice-warn"    ],
      [ NoticeLevels.INFO,    spies.info,  "notice-info"    ],
      [ NoticeLevels.LOG,     spies.log,   null             ],
      [ NoticeLevels.DEBUG,   spies.debug, undefined        ],
      [ NoticeLevels.SUCCESS, spies.debug, "notice-success" ],
    ] as const;

    for (const [ level, spy, cssClass ] of cases) {
      const before = notices.length;
      log.notice(`message ${level}`, level);

      expect(spy, level).toHaveBeenCalledWith("plugin", `message ${level}`);
      if (cssClass === undefined) {
        expect(notices.length, level).toBe(before);
      } else if (cssClass === null) {
        expect(lastNotice().messageEl.addClass, level).not.toHaveBeenCalled();
      } else {
        expect(lastNotice().messageEl.addClass, level).toHaveBeenCalledWith(cssClass);
      }
    }

    vi.restoreAllMocks();
  });

  describe("noticeduration (#64)", () => {

    test("without noticeduration, the Notice gets only the message (#64)", async () => {
      vi.spyOn(console, "info").mockImplementation(() => {});

      const Log = await loadLog();

      const log = Log.init("plugin", { loglevel: "info" });
      log.notice("hello");

      expect(lastNotice().args).toEqual([ "hello" ]);

      vi.restoreAllMocks();
    });

    test("a valid noticeduration is passed to the Notice (#64)", async () => {
      vi.spyOn(console, "info").mockImplementation(() => {});

      const Log = await loadLog();

      const log = Log.init("plugin", { loglevel: "info", noticeduration: 3000 });
      log.notice("hello");

      expect(lastNotice().args).toEqual([ "hello", 3000 ]);

      vi.restoreAllMocks();
    });

    test("noticeduration 0 is passed to the Notice (stays until dismissed) (#64)", async () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});

      const Log = await loadLog();

      const log = Log.init("plugin", { loglevel: "info", noticeduration: 0 });
      log.notice("be careful", "warn");

      expect(lastNotice().args).toEqual([ "be careful", 0 ]);

      vi.restoreAllMocks();
    });

    test("an invalid noticeduration is ignored and not changed in the settings (#64)", async () => {
      vi.spyOn(console, "info").mockImplementation(() => {});

      const Log = await loadLog();

      const settings: LogSettings = { loglevel: "info", noticeduration: invalid<number>("5000") };
      const log = Log.init("plugin", settings);

      for (const value of [ invalid<number>("5000"), -1, NaN, Infinity, invalid<number>(null), undefined ]) {
        settings.noticeduration = value;
        log.notice("hello");
        expect(lastNotice().args).toEqual([ "hello" ]);
        expect(settings.noticeduration).toBe(value);
      }

      vi.restoreAllMocks();
    });

    test("a changed noticeduration takes effect at the next notice (#64)", async () => {
      vi.spyOn(console, "info").mockImplementation(() => {});

      const Log = await loadLog();

      const settings: LogSettings = { loglevel: "info", noticeduration: 1000 };
      const log = Log.init("plugin", settings);

      log.notice("first");
      settings.noticeduration = 8000;
      log.notice("second");

      expect(notices.at(-2)?.args).toEqual([ "first", 1000 ]);
      expect(lastNotice().args).toEqual([ "second", 8000 ]);

      vi.restoreAllMocks();
    });

    test("after setSettings(), the noticeduration of the new object is used (#64)", async () => {
      vi.spyOn(console, "info").mockImplementation(() => {});

      const Log = await loadLog();

      const log = Log.init("plugin", { loglevel: "info", noticeduration: 1000 });
      log.setSettings({ loglevel: "info", noticeduration: 2000 });
      log.notice("hello");

      expect(lastNotice().args).toEqual([ "hello", 2000 ]);

      vi.restoreAllMocks();
    });

    test("an error notice and a success notice use the noticeduration (#64)", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "debug").mockImplementation(() => {});
      vi.spyOn(console, "warn").mockImplementation(() => {});

      const Log = await loadLog();

      const log = Log.init("plugin", { loglevel: "debug", noticeduration: 4000 });

      log.notice("failed", new Error("boom"));
      expect(lastNotice().args).toEqual([ "failed\r\nError: boom", 4000 ]);

      log.notice("ok", "success");
      expect(lastNotice().args).toEqual([ "ok", 4000 ]);

      vi.restoreAllMocks();
    });
  });

});

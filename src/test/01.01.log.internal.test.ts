/**
 * src/test/01.01.log.internal.test.ts: ts-obsidian-log
 *
 * Tests of the internal helpers `src/lib/log.internal.ts`.
 *
 * Covers: the exports of the module, the verbosity order of the levels
 * (`isEnabled()`), the log level type guard (`isLogLevel()`), the mapping
 * of the second argument of `notice()` to a log level (`getLogLevel()`),
 * the description of caught error values (`describeError()`), the plugin
 * name (`resolvePluginName()`), the validation of the settings
 * (`resolveSettings()`), the validation of the notice duration
 * (`resolveNoticeDuration()`) and the one-time debug warning
 * (`showDebugWarning()`).
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #9 Add typecheck script and fix type errors
 *  - #10 Add linting
 *  - #12 Export Notice from the Obsidian mock
 *  - #15 Swap info and debug in the level order
 *  - #17 Debug warning is never shown
 *  - #20 Accept unknown errors in error() and notice()
 *  - #40 Clean up the console spies and private access in the init tests
 *  - #64 Configurable notice duration
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #95 Bug: the debug warning bypasses the captured console functions
 *  - #96 Restore console spies after every test
 *  - #98 An empty injected __PLUGIN_NAME__ falls back to "unknown-plugin"
 *  - #100 Helper for the describe title of the test files
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
// imports
import { DEBUG            } from "../lib/types";
import type { LogLevel,
              LogSettings } from "../lib/types";
import { invalid,
         testFileTitle    } from "./helpers";
import { describeError,
         isEnabled,
         isLogLevel,
         getLogLevel,
         resolveNoticeDuration,
         resolvePluginName,
         resolveSettings,
         showDebugWarning } from "../lib/log.internal";

describe(testFileTitle(import.meta.url), () => {

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("isEnabled is exported and callable (initial implementation)", () => {
    expect(typeof isEnabled).toBe("function");
  });

  test("isLogLevel is exported and callable (initial implementation)", () => {
    expect(typeof isLogLevel).toBe("function");
  });

  test("getLogLevel is exported and callable (initial implementation)", () => {
    expect(typeof getLogLevel).toBe("function");
  });

  test("resolvePluginName is exported and callable (initial implementation)", () => {
    expect(typeof resolvePluginName).toBe("function");
  });

  test("resolveNoticeDuration is exported and callable (#64)", () => {
    expect(typeof resolveNoticeDuration).toBe("function");
  });

  test("describeError is exported and callable (#20)", () => {
    expect(typeof describeError).toBe("function");
  });

  test("showDebugWarning is exported and callable (#95)", () => {
    expect(typeof showDebugWarning).toBe("function");
  });

  describe("isEnabled()", () => {

    test("returns true when message level is equal to setting level (initial implementation)", () => {
      expect(isEnabled("info", "info")).toBe(true);
    });

    test("returns true when message level is more severe than setting level (initial implementation)", () => {
      expect(isEnabled("error", "warn")).toBe(true);
      expect(isEnabled("warn", "info")).toBe(true);
    });

    test("returns false when message level is less severe than setting level (initial implementation)", () => {
      expect(isEnabled("debug", "warn")).toBe(false);
      expect(isEnabled("info", "error")).toBe(false);
    });

    test("info setting hides log and debug messages (#15)", () => {
      expect(isEnabled("log",   "info")).toBe(false);
      expect(isEnabled("debug", "info")).toBe(false);
    });

    test("debug setting is the most verbose and shows every level (#15)", () => {
      expect(isEnabled("debug", "debug")).toBe(true);
      expect(isEnabled("log",   "debug")).toBe(true);
      expect(isEnabled("info",  "debug")).toBe(true);
      expect(isEnabled("error", "debug")).toBe(true);
    });

    test("log setting shows info but hides debug messages (#15)", () => {
      expect(isEnabled("info",  "log")).toBe(true);
      expect(isEnabled("debug", "log")).toBe(false);
    });

    test("none must allow nothing (initial implementation)", () => {
      expect(isEnabled(invalid("none"), "none")).toBe(false);
      expect(isEnabled("error", "none")).toBe(false);
    });

  });

  describe("isLogLevel()", () => {

    test("returns true for all valid log levels (initial implementation)", () => {
      expect(isLogLevel("none")).toBe(true);
      expect(isLogLevel("error")).toBe(true);
      expect(isLogLevel("warn")).toBe(true);
      expect(isLogLevel("debug")).toBe(true);
      expect(isLogLevel("log")).toBe(true);
      expect(isLogLevel("info")).toBe(true);
    });

    test("returns false for invalid strings (initial implementation)", () => {
      expect(isLogLevel("INVALID")).toBe(false);
      expect(isLogLevel("Error")).toBe(false);
      expect(isLogLevel("")).toBe(false);
    });

    test("returns false for non-string values (initial implementation)", () => {
      expect(isLogLevel(undefined)).toBe(false);
      expect(isLogLevel(null)).toBe(false);
      expect(isLogLevel(123)).toBe(false);
      expect(isLogLevel({})).toBe(false);
      expect(isLogLevel([])).toBe(false);
    });

  });

  describe("getLogLevel()", () => {
    test("returns 'error' for an Error instance (initial implementation)", () => {
      const err = new Error("boom");
      expect(getLogLevel(err)).toBe("error");
    });

    test("returns 'error' for LogLevels.error string (initial implementation)", () => {
      expect(getLogLevel("error")).toBe("error");
    });

    test("returns 'warn' for LogLevels.warn string (initial implementation)", () => {
      expect(getLogLevel("warn")).toBe("warn");
    });

    test("returns 'debug' for 'success' string (initial implementation)", () => {
      expect(getLogLevel("success")).toBe("debug");
    });

    test("returns 'debug' for LogLevels.debug string (initial implementation)", () => {
      expect(getLogLevel("debug")).toBe("debug");
    });

    test("returns 'log' for LogLevels.log string (initial implementation)", () => {
      expect(getLogLevel("log")).toBe("log");
    });

    test("returns 'info' for LogLevels.info string (initial implementation)", () => {
      expect(getLogLevel("info")).toBe("info");
    });

    test("returns 'info' for undefined input (initial implementation)", () => {
      expect(getLogLevel(undefined)).toBe("info");
    });

    test("returns 'info' for null input (no level, like undefined) (#20)", () => {
      expect(getLogLevel(null)).toBe("info");
    });

    // Since 2.0.0 (#20), every value that is not a notice level is a caught
    // error value; before, such values fell back to 'info'.
    test("returns 'error' for a string that is not a notice level (#20)", () => {
      expect(getLogLevel("verbose")).toBe("error");
    });

    test("returns 'error' for empty string input (#20)", () => {
      expect(getLogLevel("")).toBe("error");
    });

    test("returns 'error' for objects, arrays and numbers (#20)", () => {
      expect(getLogLevel({ reason: "boom" })).toBe("error");
      expect(getLogLevel([])).toBe("error");
      expect(getLogLevel(42)).toBe("error");
    });
  });

  describe("describeError()", () => {
    test("returns toString() of an Error (#20)", () => {
      expect(describeError(new Error("boom"))).toBe("Error: boom");
    });

    test("returns toString() of an Error subclass (#20)", () => {
      expect(describeError(new TypeError("bad type"))).toBe("TypeError: bad type");
    });

    test("returns a string unchanged (#20)", () => {
      expect(describeError("kaputt")).toBe("kaputt");
    });

    test("returns String(value) for other values (#20)", () => {
      expect(describeError(42)).toBe("42");
      expect(describeError({ reason: "boom" })).toBe("[object Object]");
    });

    test("returns 'null' for null and 'undefined' for undefined (#20)", () => {
      expect(describeError(null)).toBe("null");
      expect(describeError(undefined)).toBe("undefined");
    });
  });

  describe("resolvePluginName()", () => {
    test("returns explicit plugin name if provided (initial implementation)", () => {
      // selbst wenn __PLUGIN_NAME__ existiert, muss das Argument gewinnen
      Reflect.set(globalThis, "__PLUGIN_NAME__", "injected-plugin");

      const result = resolvePluginName("explicit-plugin");

      expect(result).toBe("explicit-plugin");
    });

    test("falls back to __PLUGIN_NAME__ if no argument is provided (initial implementation)", () => {
      Reflect.set(globalThis, "__PLUGIN_NAME__", "injected-plugin");

      const result = resolvePluginName();

      expect(result).toBe("injected-plugin");
    });

    test("an empty injected __PLUGIN_NAME__ falls back to 'unknown-plugin' (#98)", () => {
      Reflect.set(globalThis, "__PLUGIN_NAME__", "");

      const result = resolvePluginName();
      Reflect.deleteProperty(globalThis, "__PLUGIN_NAME__");

      expect(result).toBe("unknown-plugin");
    });

    test("an empty injected __PLUGIN_NAME__ and an empty argument fall back to 'unknown-plugin' (#98)", () => {
      Reflect.set(globalThis, "__PLUGIN_NAME__", "");

      const result = resolvePluginName("");
      Reflect.deleteProperty(globalThis, "__PLUGIN_NAME__");

      expect(result).toBe("unknown-plugin");
    });

    test("an empty injected __PLUGIN_NAME__ and a null or undefined argument fall back to 'unknown-plugin' (#98)", () => {
      Reflect.set(globalThis, "__PLUGIN_NAME__", "");

      const withNull      = resolvePluginName(invalid<string>(null));
      const withUndefined = resolvePluginName(undefined);
      Reflect.deleteProperty(globalThis, "__PLUGIN_NAME__");

      expect(withNull).toBe("unknown-plugin");
      expect(withUndefined).toBe("unknown-plugin");
    });

    test("falls back to 'unknown-plugin' if neither argument nor __PLUGIN_NAME__ exist (initial implementation)", () => {
      Reflect.deleteProperty(globalThis, "__PLUGIN_NAME__");

      const result = resolvePluginName();

      expect(result).toBe("unknown-plugin");
    });
  });

  describe("resolveSettings()", () => {
    test("creates default settings if none are provided (initial implementation)", () => {
      const settings = resolveSettings();

      expect(settings).toEqual({ loglevel: "info" });
    });

    test("returns provided settings unchanged if loglevel is valid (initial implementation)", () => {
      const input: LogSettings = { loglevel: "debug" };

      const result = resolveSettings(input);

      expect(result).toBe(input);                // same reference
      expect(result.loglevel).toBe("debug");     // unchanged
    });

    test("mutates provided settings if loglevel is invalid (initial implementation)", () => {
      const input = { loglevel: invalid<LogSettings["loglevel"]>("INVALID") };

      const result = resolveSettings(input);

      expect(result).toBe(input);                // Mutation, kein neues Objekt
      expect(result.loglevel).toBe("info");      // Fallback greift
    });

    test("does not create a new object when mutating invalid settings (initial implementation)", () => {
      const input = { loglevel: invalid<LogSettings["loglevel"]>("INVALID") };

      const result = resolveSettings(input);

      expect(result).toBe(input);
    });
  });

  describe("resolveNoticeDuration()", () => {
    test("returns a positive duration unchanged (#64)", () => {
      expect(resolveNoticeDuration(3000)).toBe(3000);
      expect(resolveNoticeDuration(1.5)).toBe(1.5);
    });

    test("returns 0 (notice stays until dismissed) unchanged (#64)", () => {
      expect(resolveNoticeDuration(0)).toBe(0);
    });

    test("returns undefined for undefined and null (#64)", () => {
      expect(resolveNoticeDuration(undefined)).toBeUndefined();
      expect(resolveNoticeDuration(null)).toBeUndefined();
    });

    test("returns undefined for negative and non-finite numbers (#64)", () => {
      expect(resolveNoticeDuration(-1)).toBeUndefined();
      expect(resolveNoticeDuration(NaN)).toBeUndefined();
      expect(resolveNoticeDuration(Infinity)).toBeUndefined();
      expect(resolveNoticeDuration(-Infinity)).toBeUndefined();
    });

    test("returns undefined for values that are no numbers (#64)", () => {
      expect(resolveNoticeDuration("5000")).toBeUndefined();
      expect(resolveNoticeDuration(true)).toBeUndefined();
      expect(resolveNoticeDuration({})).toBeUndefined();
      expect(resolveNoticeDuration([ 5000 ])).toBeUndefined();
    });
  });

  describe("showDebugWarning()", () => {

    test("throws a TypeError if warn is null or undefined (#95)", () => {
      for (const warn of [ null, undefined ]) {
        expect(() => showDebugWarning(false, DEBUG, invalid<(...data: unknown[]) => void>(warn)))
          .toThrow(new TypeError(`showDebugWarning: warn must be a function, got ${String(warn)}`));
      }
    });

    test("throws a TypeError if warn is no function, even when no warning is due (#95)", () => {
      expect(() => showDebugWarning(true, "info", invalid<(...data: unknown[]) => void>("console.warn")))
        .toThrow(new TypeError("showDebugWarning: warn must be a function, got string"));
    });

    test("throws a TypeError if shown is null, undefined or no boolean (#95)", () => {
      const warn = vi.fn();
      for (const [ shown, got ] of [ [ null, "null" ], [ undefined, "undefined" ], [ "false", "string" ] ] as const) {
        expect(() => showDebugWarning(invalid<boolean>(shown), DEBUG, warn))
          .toThrow(new TypeError(`showDebugWarning: shown must be a boolean, got ${got}`));
      }
      expect(warn).not.toHaveBeenCalled();
    });

    test("shows no warning and returns shown if msglvl is null or undefined (#95)", () => {
      const warn = vi.fn();
      for (const msglvl of [ null, undefined ]) {
        expect(showDebugWarning(false, invalid<LogLevel>(msglvl), warn)).toBe(false);
        expect(showDebugWarning(true,  invalid<LogLevel>(msglvl), warn)).toBe(true);
      }
      expect(warn).not.toHaveBeenCalled();
    });

    test("does not show warning if already shown (initial implementation, #95)", () => {
      const warn = vi.fn();

      const result = showDebugWarning(true, DEBUG, warn);

      expect(result).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    });

    test("does not show warning for non-debug levels (initial implementation, #95)", () => {
      const warn = vi.fn();

      const result = showDebugWarning(false, "info", warn);

      expect(result).toBe(false);
      expect(warn).not.toHaveBeenCalled();
    });

    test("shows warning for first debug message through the given function (initial implementation, #95)", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const warn    = vi.fn();

      const result = showDebugWarning(false, DEBUG, warn);

      expect(result).toBe(true);
      expect(warn).toHaveBeenCalledOnce();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("Debug output may not be visible"));
      // the warning goes only to the given function, never to console.warn itself
      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  test("console functions are not mocked at the start of a test (#96)", () => {
    for (const fn of [ "debug", "log", "info", "warn", "error" ] as const) {
      // Reflect.get reads the value without an unbound method reference
      expect(vi.isMockFunction(Reflect.get(console, fn)), fn).toBe(false);
    }
  });
});

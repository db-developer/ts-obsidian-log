// imports
import { fileURLToPath      } from "node:url";
import   path                 from "node:path";
import { DEBUG              } from "../lib/types";
import type { LogSettings  } from "../lib/types";
import { invalid            } from "./helpers";
import { describeError,
         isEnabled,
         isLogLevel,
         getLogLevel,
         resolvePluginName,
         resolveSettings,
         showDebugWarning   } from "../lib/log.internal";

describe(`Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] || fileURLToPath(import.meta.url))}`, () => {

  test("isEnabled is exported and callable", () => {
    expect(typeof isEnabled).toBe("function");
  });

  test("isLogLevel is exported and callable", () => {
    expect(typeof isLogLevel).toBe("function");
  });

  test("getLogLevel is exported and callable", () => {
    expect(typeof getLogLevel).toBe("function");
  });

  test("resolvePluginName is exported and callable", () => {
    expect(typeof resolvePluginName).toBe("function");
  });

  test("describeError is exported and callable", () => {
    expect(typeof describeError).toBe("function");
  });

  describe("isEnabled()", () => {

    test("returns true when message level is equal to setting level", () => {
      expect(isEnabled("info", "info")).toBe(true);
    });

    test("returns true when message level is more severe than setting level", () => {
      expect(isEnabled("error", "warn")).toBe(true);
      expect(isEnabled("warn", "info")).toBe(true);
    });

    test("returns false when message level is less severe than setting level", () => {
      expect(isEnabled("debug", "warn")).toBe(false);
      expect(isEnabled("info", "error")).toBe(false);
    });

    test("info setting hides log and debug messages", () => {
      expect(isEnabled("log",   "info")).toBe(false);
      expect(isEnabled("debug", "info")).toBe(false);
    });

    test("debug setting is the most verbose and shows every level", () => {
      expect(isEnabled("debug", "debug")).toBe(true);
      expect(isEnabled("log",   "debug")).toBe(true);
      expect(isEnabled("info",  "debug")).toBe(true);
      expect(isEnabled("error", "debug")).toBe(true);
    });

    test("log setting shows info but hides debug messages", () => {
      expect(isEnabled("info",  "log")).toBe(true);
      expect(isEnabled("debug", "log")).toBe(false);
    });

    test("none must allow nothing", () => {
      expect(isEnabled(invalid("none"), "none")).toBe(false);
      expect(isEnabled("error", "none")).toBe(false);
    });

  });

  describe("isLogLevel()", () => {

    test("returns true for all valid log levels", () => {
      expect(isLogLevel("none")).toBe(true);
      expect(isLogLevel("error")).toBe(true);
      expect(isLogLevel("warn")).toBe(true);
      expect(isLogLevel("debug")).toBe(true);
      expect(isLogLevel("log")).toBe(true);
      expect(isLogLevel("info")).toBe(true);
    });

    test("returns false for invalid strings", () => {
      expect(isLogLevel("INVALID")).toBe(false);
      expect(isLogLevel("Error")).toBe(false);
      expect(isLogLevel("")).toBe(false);
    });

    test("returns false for non-string values", () => {
      expect(isLogLevel(undefined)).toBe(false);
      expect(isLogLevel(null)).toBe(false);
      expect(isLogLevel(123)).toBe(false);
      expect(isLogLevel({})).toBe(false);
      expect(isLogLevel([])).toBe(false);
    });

  });

  describe("getLogLevel()", () => {
    test("returns 'error' for an Error instance", () => {
      const err = new Error("boom");
      expect(getLogLevel(err)).toBe("error");
    });

    test("returns 'error' for LogLevels.error string", () => {
      expect(getLogLevel("error")).toBe("error");
    });

    test("returns 'warn' for LogLevels.warn string", () => {
      expect(getLogLevel("warn")).toBe("warn");
    });

    test("returns 'debug' for 'success' string", () => {
      expect(getLogLevel("success")).toBe("debug");
    });

    test("returns 'debug' for LogLevels.debug string", () => {
      expect(getLogLevel("debug")).toBe("debug");
    });

    test("returns 'log' for LogLevels.log string", () => {
      expect(getLogLevel("log")).toBe("log");
    });

    test("returns 'info' for LogLevels.info string", () => {
      expect(getLogLevel("info")).toBe("info");
    });

    test("returns 'info' for undefined input", () => {
      expect(getLogLevel(undefined)).toBe("info");
    });

    test("returns 'info' for null input (no level, like undefined)", () => {
      expect(getLogLevel(null)).toBe("info");
    });

    // Since 2.0.0 (#20), every value that is not a notice level is a caught
    // error value; before, such values fell back to 'info'.
    test("returns 'error' for a string that is not a notice level", () => {
      expect(getLogLevel("verbose")).toBe("error");
    });

    test("returns 'error' for empty string input", () => {
      expect(getLogLevel("")).toBe("error");
    });

    test("returns 'error' for objects, arrays and numbers", () => {
      expect(getLogLevel({ reason: "boom" })).toBe("error");
      expect(getLogLevel([])).toBe("error");
      expect(getLogLevel(42)).toBe("error");
    });
  });

  describe("describeError()", () => {
    test("returns toString() of an Error", () => {
      expect(describeError(new Error("boom"))).toBe("Error: boom");
    });

    test("returns toString() of an Error subclass", () => {
      expect(describeError(new TypeError("bad type"))).toBe("TypeError: bad type");
    });

    test("returns a string unchanged", () => {
      expect(describeError("kaputt")).toBe("kaputt");
    });

    test("returns String(value) for other values", () => {
      expect(describeError(42)).toBe("42");
      expect(describeError({ reason: "boom" })).toBe("[object Object]");
    });

    test("returns 'null' for null and 'undefined' for undefined", () => {
      expect(describeError(null)).toBe("null");
      expect(describeError(undefined)).toBe("undefined");
    });
  });

  describe("resolvePluginName()", () => {
    test("returns explicit plugin name if provided", () => {
      // selbst wenn __PLUGIN_NAME__ existiert, muss das Argument gewinnen
      Reflect.set(globalThis, "__PLUGIN_NAME__", "injected-plugin");

      const result = resolvePluginName("explicit-plugin");

      expect(result).toBe("explicit-plugin");
    });

    test("falls back to __PLUGIN_NAME__ if no argument is provided", () => {
      Reflect.set(globalThis, "__PLUGIN_NAME__", "injected-plugin");

      const result = resolvePluginName();

      expect(result).toBe("injected-plugin");
    });

    test("falls back to 'unknown-plugin' if neither argument nor __PLUGIN_NAME__ exist", () => {
      Reflect.deleteProperty(globalThis, "__PLUGIN_NAME__");

      const result = resolvePluginName();

      expect(result).toBe("unknown-plugin");
    });
  });

  describe("resolvePluginName()", () => {
    test("creates default settings if none are provided", () => {
      const settings = resolveSettings();

      expect(settings).toEqual({ loglevel: "info" });
    });

    test("returns provided settings unchanged if loglevel is valid", () => {
      const input: LogSettings = { loglevel: "debug" };

      const result = resolveSettings(input);

      expect(result).toBe(input);                // gleiche Referenz
      expect(result.loglevel).toBe("debug");     // unverändert
    });

    test("mutates provided settings if loglevel is invalid", () => {
      const input = { loglevel: invalid<LogSettings["loglevel"]>("INVALID") };

      const result = resolveSettings(input);

      expect(result).toBe(input);                // Mutation, kein neues Objekt
      expect(result.loglevel).toBe("info");      // Fallback greift
    });

    test("does not create a new object when mutating invalid settings", () => {
      const input = { loglevel: invalid<LogSettings["loglevel"]>("INVALID") };

      const result = resolveSettings(input);

      expect(result).toBe(input);
    });
  });

  describe("showDebugWarning()", () => {

    test("does not show warning if already shown", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const result = showDebugWarning(true, DEBUG, "MyPlugin");

      expect(result).toBe(true);
      expect(warnSpy).not.toHaveBeenCalled();

      warnSpy.mockRestore();
    });

    test("does not show warning for non-debug levels", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const result = showDebugWarning(false, "info", "MyPlugin");

      expect(result).toBe(false);
      expect(warnSpy).not.toHaveBeenCalled();

      warnSpy.mockRestore();
    });

    test("shows warning for first debug message", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const result = showDebugWarning(false, DEBUG, "MyPlugin");

      expect(result).toBe(true);
      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy).toHaveBeenCalledWith("MyPlugin", expect.stringContaining("Debug output may not be visible"));

      warnSpy.mockRestore();
    });
  });
});

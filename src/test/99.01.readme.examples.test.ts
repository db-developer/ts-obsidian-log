/**
 * src/test/99.01.readme.examples.test.ts: ts-obsidian-log
 *
 * Runs the tested copies of the code examples in README.md
 * (src/test/templates/readme/).
 *
 * Covers: what the README says about each example: the console output and
 * the notices, the dropdown for the log level, replaced settings, caught
 * errors, the duration of a notice, the plugins for esbuild (with a stub of
 * its build object) and Rollup, and the setup for testing plugins.
 *
 *//*
 *  Issues:
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *
 *  © 2026, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import   fs                          from "node:fs";
import   os                          from "node:os";
import   path                        from "node:path";
import { rollup                    } from "rollup";
import type { MockInstance         } from "vitest";
import type { Notice, Setting      } from "./__mocks__/obsidian";
import type { PluginContext        } from "./templates/readme/examples";
import { keepSourcemap as esbuildPlugin } from "./templates/readme/keep-sourcemap.esbuild.mjs";
import { keepSourcemap as rollupPlugin  } from "./templates/readme/keep-sourcemap.rollup.mjs";
import { defined,
         invalid,
         testFileTitle             } from "./helpers";

type ConsoleMethod = "debug" | "log" | "info" | "warn" | "error";

const METHODS: readonly ConsoleMethod[] = [ "debug", "log", "info", "warn", "error" ];

let output:   Record<ConsoleMethod, MockInstance<(...data: unknown[]) => void>>;
let notices:  readonly Notice[];
let settings: readonly Setting[];

/**
 * Loads the examples with a fresh library and the Obsidian mock it uses.
 *
 * @returns The module with the examples.
 * @issues #132
 */
async function loadExamples() {
  const examples = await import("./templates/readme/examples");
  const obsidian = await import("./__mocks__/obsidian");
  notices  = obsidian.Notice.instances;
  settings = obsidian.Setting.instances;
  return examples;
}

/**
 * Returns the CSS classes of the notices, in their order.
 *
 * @returns One class for each call of `messageEl.addClass`.
 * @issues #132
 */
function noticeClasses(): string[] {
  return notices.flatMap((notice) => notice.messageEl.addClass.mock.calls.map(([ cls ]) => cls));
}

describe(testFileTitle(import.meta.url), () => {

  describe("examples that use the library (#132)", () => {
    beforeEach(() => {
      vi.resetModules();
      const spy = (method: ConsoleMethod) => vi.spyOn(console, method).mockImplementation(() => {});
      output = { debug: spy("debug"), log: spy("log"), info: spy("info"), warn: spy("warn"), error: spy("error") };
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    test("'Initialization' puts the plugin name in front of the output (#132)", async () => {
      const { initialize } = await loadExamples();

      initialize().info("hello");

      expect(output.info.mock.calls).toEqual([[ "my-plugin", "hello" ]]);
    });

    test("'Logging Methods' writes the messages up to the configured level (#132)", async () => {
      const { initialize, logMessages } = await loadExamples();

      logMessages(initialize());

      expect(METHODS.map((method) => output[method].mock.calls)).toEqual([
        [], [], [[ "my-plugin", "Information" ]], [[ "my-plugin", "Warning" ]],
        [[ "my-plugin", new Error("Something went wrong") ]],
      ]);
    });

    test("'Changing the log level at runtime' offers all levels and applies the chosen one (#132)", async () => {
      const { addLogLevelSetting } = await loadExamples();
      const shared       = { log: { loglevel: "info" as const } };
      const saveSettings = vi.fn(() => Promise.resolve());
      const context: PluginContext = { settings: shared, plugin: { settings: shared, saveSettings } };

      expect(addLogLevelSetting.call(context, invalid<HTMLElement>(null))).toBe(shared);
      const setting  = defined(settings[0], "the setting");
      const dropdown = defined(setting.dropdowns[0], "the dropdown");
      const logger   = defined(context.logger, "the logger");

      expect(setting.name).toBe("Log level");
      expect(Object.keys(dropdown.options)).toEqual([ "none", "error", "warn", "info", "log", "debug" ]);
      expect(dropdown.value).toBe("info");

      logger.debug("hidden");
      expect(output.debug).not.toHaveBeenCalled();
      await dropdown.change("debug");
      logger.debug("visible");

      expect(output.debug.mock.calls).toEqual([[ "my-plugin", "visible" ]]);
      expect(saveSettings).toHaveBeenCalledTimes(1);
    });

    test("'Replacing the settings object' applies the loaded level and keeps the defaults (#132)", async () => {
      const { ExamplePlugin } = await loadExamples();

      const plugin = new ExamplePlugin(() => Promise.resolve({ log: { loglevel: "debug" } }));
      await plugin.loadSettings();
      plugin.logger.debug("visible");
      expect(output.debug.mock.calls).toEqual([[ "my-plugin", "visible" ]]);

      const empty = new ExamplePlugin(() => Promise.resolve(null));
      const defaults = empty.settings;
      await empty.loadSettings();
      expect(empty.settings).toEqual({ log: { loglevel: "info" } });
      expect(empty.settings.log).not.toBe(defaults.log);
    });

    test("a caught error is logged right after the plugin name (#132)", async () => {
      const { ExamplePlugin } = await loadExamples();
      const error = new Error("Missing file");

      await new ExamplePlugin(() => Promise.reject(error)).logCaughtError();

      expect(output.error.mock.calls).toEqual([[ "my-plugin", error, "Failed to load settings" ]]);
      expect(notices).toHaveLength(0);
    });

    test("a caught error is shown as an error notice (#132)", async () => {
      const { ExamplePlugin } = await loadExamples();
      const error = new Error("Missing file");

      await new ExamplePlugin(() => Promise.reject(error)).noticeCaughtError();

      expect(output.error.mock.calls).toEqual([[ "my-plugin", "Failed to load settings", error ]]);
      expect(notices.map((notice) => notice.message)).toEqual([ "Failed to load settings\r\nError: Missing file" ]);
      expect(noticeClasses()).toEqual([ "notice-error" ]);
    });

    test("'Notices' shows a success, a warning and an error notice (#132)", async () => {
      const { initialize, showNotices, STORED_LEVEL } = await loadExamples();
      const logger = initialize();

      showNotices(logger);
      logger.notice("Stored level", STORED_LEVEL);

      expect(noticeClasses()).toEqual([ "notice-success", "notice-warn", "notice-error", "notice-success" ]);
      expect(output.warn.mock.calls).toEqual([[ "my-plugin", "Something looks odd" ]]);
      expect(output.error.mock.calls).toEqual([[ "my-plugin", "Operation failed", new Error("Failure") ]]);
    });

    test("'Notice duration' passes the duration to the notice (#132)", async () => {
      const { initializeWithDuration } = await loadExamples();

      initializeWithDuration().notice("hello");

      expect(notices.map((notice) => notice.args)).toEqual([[ "hello", 8000 ]]);
    });
  });

  describe("plugins that keep the sourcemap (#132)", () => {
    let dir: string;

    beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "ts-obsidian-log-readme-")); });
    afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

    test("the esbuild plugin appends the line at the end of the build (#132)", () => {
      const outfile = path.join(dir, "main.js");
      const callbacks: (() => void)[] = [];
      fs.writeFileSync(outfile, "// code");

      // esbuild is no devDependency of this project: a stub of its build object
      esbuildPlugin.setup({ initialOptions: { outfile }, onEnd: (callback) => { callbacks.push(callback); } });
      expect(fs.readFileSync(outfile, "utf8")).toBe("// code");
      callbacks.forEach((callback) => { callback(); });

      expect(fs.readFileSync(outfile, "utf8")).toBe("// code\n/* nosourcemap */");
    });

    test("the Rollup plugin appends the line after the inline sourcemap (#132)", async () => {
      const input = path.join(dir, "input.js");
      const file  = path.join(dir, "main.js");
      fs.writeFileSync(input, "export const value = 1;\n");

      const bundle = await rollup({ input, plugins: [ rollupPlugin ] });
      await bundle.write({ file, format: "cjs", sourcemap: "inline" });
      await bundle.close();

      expect(fs.readFileSync(file, "utf8")).toMatch(/\n\/\/# sourceMappingURL=data:[^\n]+\n+\/\* nosourcemap \*\/$/);
    });
  });

  describe("testing plugins that use ts-obsidian-log (#132)", () => {
    afterEach(() => {
      vi.doUnmock("obsidian");
      vi.restoreAllMocks();
      vi.resetModules();
    });

    test("the mock of obsidian has everything the library uses (#132)", async () => {
      vi.resetModules();
      vi.spyOn(console, "info").mockImplementation(() => {});
      vi.doMock("obsidian", () => import("./templates/readme/obsidian.mock"));
      const { Log } = await import("../lib");

      expect(() => { Log.init("my-plugin", { loglevel: "info" }).notice("hello"); }).not.toThrow();
    });

    test("the Vitest configuration maps obsidian and inlines the library (#132)", async () => {
      const { default: config } = await import("./templates/readme/vitest.config");

      expect(config).toEqual({
        resolve: { alias: { obsidian: path.join(import.meta.dirname, "templates/readme/test/__mocks__/obsidian.ts") }},
        test:    { server: { deps: { inline: [ "ts-obsidian-log" ] }}},
      });
    });

    // the example registers its hook and its test in this describe
    describe("the example test (#132)", async () => {
      await import("./templates/readme/logging.example");
    });
  });
});

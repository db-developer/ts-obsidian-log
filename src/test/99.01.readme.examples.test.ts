/**
 * src/test/99.01.readme.examples.test.ts: ts-obsidian-log
 *
 * Runs the tested copies of the code examples in README.md
 * (src/test/templates/readme/).
 *
 * Covers: what the README says about each example: the console output and
 * the notices, the dropdown for the log level, replaced settings, caught
 * errors, the duration of a notice, the configurations and the plugins for
 * esbuild and Rollup, and the setup for testing plugins.
 *
 *//*
 *  Issues:
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *  - #134 Run the bundler examples of the README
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
import { spawnSync                 } from "node:child_process";
import   esbuild                     from "esbuild";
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

const TEMPLATES = path.join(import.meta.dirname, "templates/readme");
const LIBRARY   = path.join(import.meta.dirname, "../lib/index");
const ROLLUP    = path.join(import.meta.dirname, "../../node_modules/rollup/dist/bin/rollup");

// a bundler starts as a process of its own and checks types
const BUNDLER_TIMEOUT = 60_000;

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

/**
 * Runs Node.js in a directory.
 *
 * @param cwd  - The directory.
 * @param args - The script and its arguments.
 * @returns What the script wrote to the console.
 * @throws Error if the script fails, with its error output.
 * @issues #134
 */
function runNode(cwd: string, ...args: string[]): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
  if (status !== 0) throw new Error(`node ${args.join(" ")} failed (${status}): ${stderr}`);
  return stdout;
}

/**
 * Writes a plugin project that logs one message. Its node_modules/ has this
 * library, bundled from src/lib/, and a stub of obsidian for running the
 * plugin.
 *
 * @param dir        - The directory of the project.
 * @param main       - The path of the entry module in the project.
 * @param pluginname - The name the plugin passes to `Log.init()`.
 * @issues #134
 */
async function writePlugin(dir: string, main: string, pluginname: string): Promise<void> {
  const files: Record<string, string> = {
    [main]:          "import { Log } from \"ts-obsidian-log\";\n"
                   + `Log.init(${JSON.stringify(pluginname)}, { loglevel: "info" }).info("hello");\n`,
    "tsconfig.json": JSON.stringify({ compilerOptions: { module: "ESNext", moduleResolution: "bundler",
                                                         target: "ES2022", strict: true, types: [] },
                                      include: [ main ] }),
    "node_modules/obsidian/index.js":             "exports.Notice = class {};\n",
    "node_modules/ts-obsidian-log/package.json":  JSON.stringify({ name: "ts-obsidian-log", type: "module",
                                                                   exports: { types: "./index.d.ts", import: "./index.js" } }),
    "node_modules/ts-obsidian-log/index.d.ts":    `export * from ${JSON.stringify(LIBRARY.replaceAll("\\", "/"))};\n`,
  };
  for (const [ file, content ] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), content);
  }
  await esbuild.build({ entryPoints: [ `${LIBRARY}.ts` ], bundle: true, external: [ "obsidian" ], format: "esm",
                        outfile: path.join(dir, "node_modules/ts-obsidian-log/index.js") });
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

    test("the esbuild plugin appends the line after the inline sourcemap (#132, #134)", async () => {
      const input   = path.join(dir, "input.js");
      const outfile = path.join(dir, "main.js");
      fs.writeFileSync(input, "export const value = 1;\n");

      await esbuild.build({ entryPoints: [ input ], outfile, sourcemap: "inline", plugins: [ esbuildPlugin ] });

      expect(fs.readFileSync(outfile, "utf8")).toMatch(/\n\/\/# sourceMappingURL=data:[^\n]+\n+\/\* nosourcemap \*\/$/);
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

  describe("configurations of the bundlers (#134)", () => {
    const rollupArgs = (config: string) => [ ROLLUP, "--config", path.join(TEMPLATES, config) ];
    let dir: string;

    beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "ts-obsidian-log-readme-")); });
    afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

    // the entry module and the bundle of each example, as its configuration names them
    test.each([
      { title: "Rollup Example",        main: "src/main.ts", bundle: "dist/main.js", pluginname: "example",
        args: rollupArgs("rollup.config.mjs"),                     prefix: "example"   },
      { title: "esbuild Example",       main: "main.ts",     bundle: "main.js",      pluginname: "example",
        args: [ path.join(TEMPLATES, "esbuild.config.mjs") ],      prefix: "example"   },
      { title: "Rollup Configuration",  main: "src/main.ts", bundle: "dist/main.js", pluginname: "",
        args: rollupArgs("rollup.plugin-name.mjs"),                prefix: "my-plugin" },
      { title: "esbuild Configuration", main: "main.ts",     bundle: "main.js",      pluginname: "",
        args: [ path.join(TEMPLATES, "esbuild.plugin-name.mjs") ], prefix: "my-plugin" },
    ])("$title bundles the library, not obsidian, and the plugin logs as $prefix (#134)",
       async ({ main, bundle, pluginname, args, prefix }) => {
         await writePlugin(dir, main, pluginname);

         runNode(dir, ...args);

         const code = fs.readFileSync(path.join(dir, bundle), "utf8");
         expect([ ...code.matchAll(/\brequire\(["']([^"']+)["']\)/g) ].map((match) => match[1])).toEqual([ "obsidian" ]);
         expect(runNode(dir, bundle)).toBe(`${prefix} hello\n`);
       }, BUNDLER_TIMEOUT);

    test("without a name, and without an injected one, the plugin logs as unknown-plugin (#134)", async () => {
      await writePlugin(dir, "main.ts", "");

      runNode(dir, path.join(TEMPLATES, "esbuild.config.mjs"));

      expect(runNode(dir, "main.js")).toBe("unknown-plugin hello\n");
    }, BUNDLER_TIMEOUT);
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

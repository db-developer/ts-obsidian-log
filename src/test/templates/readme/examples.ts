/**
 * src/test/templates/readme/examples.ts: ts-obsidian-log
 *
 * Tested copies of the TypeScript examples in README.md that use the
 * library. The code inside the functions is the same as in the README,
 * except for comments, white space and the import path of the library
 * (99.02.readme.test.ts compares both). What an example leaves out stands
 * around its copy. The tests run them in 99.01.readme.examples.test.ts.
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
import { Setting          } from "obsidian";
import { Log,
         LogLevels,
         NoticeLevels     } from "../../../lib";
import type { LogLevel,
              LogSettings,
              NoticeLevel } from "../../../lib";

/** The settings of the plugin that the examples belong to. */
export interface PluginSettings {
  log: LogSettings;
}

/** The parts of a settings tab and its plugin that the examples use. */
export interface PluginContext {
  logger?:  Log;
  settings: PluginSettings;
  plugin:   { settings: PluginSettings; saveSettings(): Promise<void> };
}

const DEFAULT_SETTINGS: PluginSettings = { log: { loglevel: "info" } };

/** A level stored in a variable, typed as the section "Choosing the level of a notice" advises. */
export const STORED_LEVEL: NoticeLevel = NoticeLevels.SUCCESS;

/**
 * Example of "Initialization".
 *
 * @returns The logger.
 * @issues #132
 */
export function initialize(): Log {
  const logger = Log.init("my-plugin", {
    loglevel: "info",
  });
  return logger;
}

/**
 * Example of "Changing the log level at runtime".
 *
 * @param containerEl - The element of the settings tab.
 * @returns The settings, typed with the interface of the example.
 * @issues #132
 */
export function addLogLevelSetting(this: PluginContext, containerEl: HTMLElement): PluginSettings {
  interface MyPluginSettings {
    log: LogSettings;
  }

  // onload(), after loadSettings()
  this.logger = Log.init("my-plugin", this.settings.log);

  // settings tab
  new Setting(containerEl)
    .setName("Log level")
    .addDropdown((dropdown) => dropdown
      .addOptions(Object.fromEntries(Object.values(LogLevels).map((level) => [level, level])))
      .setValue(this.plugin.settings.log.loglevel)
      .onChange(async (value) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- copy of the README; the dropdown offers log levels only
        this.plugin.settings.log.loglevel = value as LogLevel;
        await this.plugin.saveSettings();
      }));

  const settings: MyPluginSettings = this.settings;
  return settings;
}

/** The plugin of the examples "Replacing the settings object" and of the caught errors. */
export class ExamplePlugin {
  logger:   Log            = initialize();
  settings: PluginSettings = DEFAULT_SETTINGS;

  /**
   * Creates the plugin.
   *
   * @param loadData - Stands in for `Plugin.loadData()` of Obsidian.
   * @issues #132
   */
  constructor(readonly loadData: () => Promise<{ log?: Partial<LogSettings> } | null>) {}

  /**
   * Example of "Replacing the settings object".
   *
   * @issues #132
   */
  async loadSettings() {
    const data = await this.loadData();
    // merge log separately: a shallow merge would share DEFAULT_SETTINGS.log
    this.settings = { ...DEFAULT_SETTINGS, ...data,
                      log: { ...DEFAULT_SETTINGS.log, ...data?.log } };
    this.logger.setSettings(this.settings.log);
  }

  /**
   * Example of "Logging Methods", a caught error.
   *
   * @issues #132
   */
  async logCaughtError(): Promise<void> {
    const logger = this.logger;
    try {
      await this.loadSettings();
    } catch (e) {
      logger.error(e, "Failed to load settings"); // console.error("my-plugin", e, "Failed to load settings")
    }
  }

  /**
   * Example of "Notices", a caught error.
   *
   * @issues #132
   */
  async noticeCaughtError(): Promise<void> {
    const logger = this.logger;
    try {
      await this.loadSettings();
    } catch (e) {
      logger.notice("Failed to load settings", e);
    }
  }
}

/**
 * Example of "Logging Methods".
 *
 * @param logger - The logger.
 * @issues #132
 */
export function logMessages(logger: Log): void {
  logger.debug("Debug message");
  logger.info("Information");
  logger.warn("Warning");
  logger.error(new Error("Something went wrong"));
  logger.log("Neutral log message");
}

/**
 * Example of "Notices".
 *
 * @param logger - The logger.
 * @issues #132
 */
export function showNotices(logger: Log): void {
  logger.notice("Saved successfully", NoticeLevels.SUCCESS);
  logger.notice("Something looks odd", NoticeLevels.WARN);
  logger.notice("Operation failed", new Error("Failure"));
}

/**
 * Example of "Notice duration".
 *
 * @returns The logger.
 * @issues #132
 */
export function initializeWithDuration(): Log {
  const logger = Log.init("my-plugin", { loglevel: "info", noticeduration: 8000 });
  return logger;
}

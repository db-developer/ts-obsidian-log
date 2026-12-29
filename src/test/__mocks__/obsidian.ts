/**
 * src/test/__mocks__/obsidian.ts: ts-obsidian-log
 *
 * Mock of the `obsidian` module for the tests: the parts of the Obsidian
 * API that the library and the examples of the README use. The Vitest alias
 * maps `obsidian` to this file.
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #12 Export Notice from the Obsidian mock
 *  - #64 Configurable notice duration
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *  - #132 Run the code examples of the README and compare them with their tested copies
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import { vi        } from "vitest";
import type { Mock } from "vitest";

/** Mock of the Obsidian `Plugin`. */
export class Plugin {
  /**
   * Stand-in for `Plugin.loadData()`: there is no stored plugin data.
   *
   * @returns A promise that resolves to `null`.
   * @issues none (initial implementation)
   */
  async loadData(): Promise<any> {
    return null;
  }
}

/**
 * Mock of the Obsidian `Notice`. Every created notice is recorded in
 * `Notice.instances` with its constructor arguments (`args`);
 * `messageEl.addClass` is a spy.
 *
 * The Vitest alias maps `obsidian` to this file, so tests need no
 * `vi.mock("obsidian")`. After `vi.resetModules()`, import this module again
 * (`await import("./__mocks__/obsidian")`) to get the fresh `instances` list
 * of the newly loaded `Log`.
 *
 * @issues #12
 */
export class Notice {
  static readonly instances: Notice[] = [];

  readonly args:      unknown[];
  readonly message:   string;
  readonly messageEl: { addClass: Mock<(cls: string) => void> } = { addClass: vi.fn() };

  /**
   * Creates the notice and records it in {@link Notice.instances}.
   *
   * @param message - The text the notice shows.
   * @param rest    - Further constructor arguments, e.g. the duration;
   *                  recorded with the message in `args`.
   * @issues #12, #64
   */
  constructor(message: string, ...rest: unknown[]) {
    this.args    = [ message, ...rest ];
    this.message = message;
    Notice.instances.push(this);
  }
}

/** Mock of the Obsidian `DropdownComponent`; `change()` stands in for the user. */
export class DropdownComponent {
  options: Record<string, string> = {};
  value    = "";
  change:  (value: string) => unknown = () => undefined;

  /**
   * Adds options.
   *
   * @param options - The labels of the options by value.
   * @returns The dropdown.
   * @issues #132
   */
  addOptions(options: Record<string, string>): this {
    Object.assign(this.options, options);
    return this;
  }

  /**
   * Sets the selected value.
   *
   * @param value - The value.
   * @returns The dropdown.
   * @issues #132
   */
  setValue(value: string): this {
    this.value = value;
    return this;
  }

  /**
   * Sets the callback for a change by the user.
   *
   * @param callback - Called with the new value.
   * @returns The dropdown.
   * @issues #132
   */
  onChange(callback: (value: string) => unknown): this {
    this.change = callback;
    return this;
  }
}

/** Mock of the Obsidian `Setting`. Every created setting is recorded in `Setting.instances`. */
export class Setting {
  static readonly instances: Setting[] = [];

  readonly dropdowns: DropdownComponent[] = [];
  name = "";

  /**
   * Creates the setting and records it in {@link Setting.instances}.
   *
   * @param containerEl - The element that would contain the setting.
   * @issues #132
   */
  constructor(readonly containerEl: unknown) {
    Setting.instances.push(this);
  }

  /**
   * Sets the name of the setting.
   *
   * @param name - The name.
   * @returns The setting.
   * @issues #132
   */
  setName(name: string): this {
    this.name = name;
    return this;
  }

  /**
   * Adds a dropdown.
   *
   * @param callback - Called with the new dropdown.
   * @returns The setting.
   * @issues #132
   */
  addDropdown(callback: (dropdown: DropdownComponent) => unknown): this {
    const dropdown = new DropdownComponent();
    this.dropdowns.push(dropdown);
    callback(dropdown);
    return this;
  }
}

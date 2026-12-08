/**
 * src/test/__mocks__/obsidian.ts: ts-obsidian-log
 *
 * Mock of the `obsidian` module for the tests: the parts of the Obsidian
 * API that the library uses. The Vitest alias maps `obsidian` to this file.
 *
 *//*
 *  Issues:
 *  - initial implementation (before issues were tracked)
 *  - #12 Export Notice from the Obsidian mock
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import { vi } from "vitest";
import type { Mock } from "vitest";

/** Mock of the Obsidian `Plugin`. */
export class Plugin {
  // Issues: none (initial implementation)
  /**
   * Stand-in for `Plugin.loadData()`: there is no stored plugin data.
   *
   * @returns A promise that resolves to `null`.
   */
  async loadData(): Promise<any> {
    return null;
  }
}

/**
 * Mock of the Obsidian `Notice`. Every created notice is recorded in
 * `Notice.instances`; `messageEl.addClass` is a spy.
 *
 * The Vitest alias maps `obsidian` to this file, so tests need no
 * `vi.mock("obsidian")`. After `vi.resetModules()`, import this module again
 * (`await import("./__mocks__/obsidian")`) to get the fresh `instances` list
 * of the newly loaded `Log`.
 *
 * Issue: #12 (export Notice from the Obsidian mock)
 */
export class Notice {
  static readonly instances: Notice[] = [];

  readonly message:   string;
  readonly messageEl: { addClass: Mock<(cls: string) => void> } = { addClass: vi.fn() };

  // Issues: #12
  /**
   * Creates the notice and records it in {@link Notice.instances}.
   *
   * @param message - The text the notice shows.
   */
  constructor(message: string) {
    this.message = message;
    Notice.instances.push(this);
  }
}

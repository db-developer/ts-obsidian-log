import { vi } from "vitest";
import type { Mock } from "vitest";

export class Plugin {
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

  /**
   * @param message - The text the notice shows.
   */
  constructor(message: string) {
    this.message = message;
    Notice.instances.push(this);
  }
}

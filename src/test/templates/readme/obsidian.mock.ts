/**
 * src/test/templates/readme/obsidian.mock.ts: ts-obsidian-log
 *
 * Tested copy of the mock of `obsidian` in README.md, section "Testing
 * plugins that use ts-obsidian-log".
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
// test/__mocks__/obsidian.ts: what ts-obsidian-log uses; add what your plugin uses
export class Notice {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- copy of the README
  messageEl = { addClass: (_cls: string) => {} };
  constructor(public message: string) {}
}

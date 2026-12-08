import   path           from "node:path";
import { defineConfig } from "vitest/config";

const projectRoot = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  test: {
    environment: "node", // no DOM needed: the Obsidian API is mocked
    globals: true,

    // project root: two levels above .config/vitest
    root: projectRoot,

    sequence: {
      shuffle: false,     // no random order
      concurrent: false,  // run tests one after another, not in parallel
    },

    // the only discovered file; it imports all tests in staged order
    include: ["src/test/00.00.sequence.of.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      reportsDirectory: path.resolve(projectRoot, "build/coverage"),
      exclude: [
        "**/test/**",
        "**/*.test.ts",
        "**/*.spec.ts"
      ]
    }
  },
  resolve: {
    alias: {
      obsidian: path.resolve(projectRoot, "src/test/__mocks__/obsidian.ts")
    },
  },
});

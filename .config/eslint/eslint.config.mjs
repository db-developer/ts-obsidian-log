// @ts-check
import   path           from "node:path";
import   js             from "@eslint/js";
import   stylistic      from "@stylistic/eslint-plugin";
import { defineConfig } from "eslint/config";
import { importX      } from "eslint-plugin-import-x";
import   globals        from "globals";
import   tseslint       from "typescript-eslint";
import   alignImports   from "./align-imports.mjs";

const repoRoot = path.resolve( import.meta.dirname, "../.." );

export default defineConfig(
  // src/tmp/: temporary files, not in the tsconfig and not checked (#79)
  { ignores: ["dist/**", "build/**", "node_modules/**", ".obsidian/**", "src/tmp/**"] },
  js.configs.recommended,
  {
    // code style for every linted file (#61); Prettier is not used, because
    // it removes the table-like alignment of import blocks
    plugins: {
      "@stylistic": stylistic,
      "import-x":   importX,
      "local":      alignImports,
    },
    rules: {
      // imports: platform, then third-party libraries, then the project
      "import-x/order": ["error", {
        groups: ["builtin", "external", ["internal", "parent", "sibling", "index"]],
        "newlines-between": "never",
      }],
      // import blocks aligned like a table (#80, .config/eslint/align-imports.mjs)
      "local/align-imports": "error",
      // no rule against multiple spaces: code is aligned like a table on
      // purpose (imports, declarations, case branches, arguments)
      "@stylistic/no-trailing-spaces": "error",
      "@stylistic/quotes":             ["error", "double", { avoidEscape: true }],
      "@stylistic/semi":               ["error", "always"],
      "@stylistic/space-unary-ops":    ["error", { words: true, nonwords: false }],
    },
  },
  {
    files: ["src/**/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: repoRoot,
      },
    },
    rules: {
      // AGENTS.md rule: no `any`, use `unknown` with type narrowing
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unsafe-type-assertion": "error",
    },
  },
  {
    // tests: explicit any and async without await allowed (AGENTS.md §5);
    // follow-up no-unsafe-* rules stay active and are disabled per line only
    files: ["src/test/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/require-await":   "off",
      // @ts-ignore only with a reason (AGENTS.md §5)
      "@typescript-eslint/ban-ts-comment":  ["error", { "ts-ignore": "allow-with-description" }],
    },
  },
  {
    // tool scripts in .config/ run in Node.js (#57)
    files: [".config/**/*.mjs"],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // TypeScript files in .config/ belong to no tsconfig project, so they
    // are linted without type information (#57)
    files: [".config/**/*.ts", ".config/**/*.d.mts"],
    extends: [tseslint.configs.recommended],
  },
);

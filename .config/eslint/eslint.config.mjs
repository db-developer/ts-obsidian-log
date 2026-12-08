// @ts-check
import   js             from '@eslint/js';
import   prettier       from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import   globals        from 'globals';
import   path           from 'node:path';
import   tseslint       from 'typescript-eslint';

const repoRoot = path.resolve( import.meta.dirname, '../..' );

export default defineConfig(
  { ignores: ['dist/**', 'build/**', 'node_modules/**', '.obsidian/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: repoRoot,
      },
    },
    rules: {
      // AGENTS.md rule: no `any`, use `unknown` with type narrowing
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
    },
  },
  {
    // tests: explicit any and async without await allowed (AGENTS.md §5);
    // follow-up no-unsafe-* rules stay active and are disabled per line only
    files: ['src/test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/require-await':   'off',
      // @ts-ignore only with a reason (AGENTS.md §5)
      '@typescript-eslint/ban-ts-comment':  ['error', { 'ts-ignore': 'allow-with-description' }],
    },
  },
  {
    // tool scripts in .config/ run in Node.js (#57)
    files: ['.config/**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // TypeScript files in .config/ belong to no tsconfig project, so they
    // are linted without type information (#57)
    files: ['.config/**/*.ts', '.config/**/*.d.mts'],
    extends: [tseslint.configs.recommended],
  },
  prettier,
);

import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'out/**',
      'node_modules/**',
      'coverage/**',
      'test-results/**',
      'playwright-report/**',
      '.vscode-test/**',
      '*.vsix',
      // Vendored from the bamr87 hub; changed there, never here.
      'tools/**',
      'public/**',
      // Evidence bundles and fixtures are data, not code.
      'test/evidence/**',
      'test/fixtures/**',
      // The documentation site lints and checks itself (astro check).
      'site/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-empty': ['error', { allowEmptyCatch: false }],
      eqeqeq: ['error', 'always'],
      curly: 'warn',
      'no-throw-literal': 'warn',
      // Carried over from the old .eslintrc.json. Object and type keys that have
      // to be quoted are external identifiers (printer command names like `^BC`,
      // VS Code command ids, file-dialog labels), and `__test` style exports are
      // the repo's convention for test-only surfaces.
      '@typescript-eslint/naming-convention': [
        'warn',
        {
          selector: 'default',
          format: ['camelCase'],
          leadingUnderscore: 'allowSingleOrDouble',
          trailingUnderscore: 'allow',
        },
        { selector: 'import', format: ['camelCase', 'PascalCase'] },
        {
          selector: 'variable',
          format: ['camelCase', 'UPPER_CASE'],
          leadingUnderscore: 'allowSingleOrDouble',
          trailingUnderscore: 'allow',
        },
        { selector: 'typeLike', format: ['PascalCase'] },
        {
          selector: ['objectLiteralProperty', 'typeProperty'],
          format: null,
          modifiers: ['requiresQuotes'],
        },
        // Environment variable names (VSCODE_ZPL_TEST) are external identifiers too.
        {
          selector: 'objectLiteralProperty',
          format: null,
          filter: { regex: '^[A-Z][A-Z0-9_]*$', match: true },
        },
      ],
    },
  },
  {
    // The verify runner passes callbacks to page.evaluate, which run in the browser.
    files: ['verify/runner.mjs'],
    languageOptions: { globals: { document: 'readonly' } },
  },
  {
    files: ['**/*.mjs', '**/*.js'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        URL: 'readonly',
        fetch: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },
);

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Unit tests and the renderer draw-call tests. The extension-host suite
    // (test/integration) runs inside VS Code under mocha, and test/e2e under
    // Playwright; neither belongs to Vitest.
    include: ['test/unit/**/*.test.ts', 'test/renderer/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      // Measured over the source the tests load, as c8 did before: the webview
      // bundle and the VS Code layer are covered by the e2e and integration
      // suites instead.
      exclude: ['test/**', 'webview/**', 'out/**', '**/*.config.*', 'scripts/**', 'verify/**'],
      reporter: ['text-summary', 'lcov'],
      // A ratchet at the measured floor. c8 over tsc's output reported 88.8% of
      // lines for these same 253 tests; Vitest maps V8 coverage back to the
      // TypeScript source and counts statements rather than every emitted line
      // (braces and blank lines no longer count as covered), so the same tests
      // read lower (docs/adr/0002). Raise these as tests are added; never lower.
      thresholds: {
        statements: 80,
        lines: 80,
        functions: 86,
        branches: 69,
      },
    },
  },
});

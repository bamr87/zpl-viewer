import * as path from 'path';
import { runTests } from '@vscode/test-electron';

/**
 * Runs the extension-host integration suite. `npm run test:integration` bundles
 * this file to out/test/runTest.js (esbuild.mjs --tests), so the repository root
 * is two directories up.
 */
async function main() {
  try {
    const extensionDevelopmentPath = path.resolve(__dirname, '..', '..');
    const extensionTestsPath = path.resolve(__dirname, 'suite', 'index');
    const fixtureWorkspace = path.resolve(extensionDevelopmentPath, 'test', 'fixtures');
    await runTests({
      extensionDevelopmentPath,
      extensionTestsPath,
      launchArgs: [fixtureWorkspace],
      // Registers the test-only labelStudio._test.* commands (src/extension.ts).
      extensionTestsEnv: { VSCODE_ZPL_TEST: '1' },
    });
  } catch (err) {
    console.error('Failed to run extension tests');
    console.error(err);
    process.exit(1);
  }
}

void main();

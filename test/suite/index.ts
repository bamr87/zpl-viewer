import * as fs from 'fs';
import * as path from 'path';
import Mocha from 'mocha';

/**
 * The extension-host entry point @vscode/test-electron loads. It adds every
 * bundled integration test (out/test/integration/*.test.js) to one mocha run.
 */
export async function run(): Promise<void> {
  const mocha = new Mocha({
    ui: 'bdd',
    color: true,
    timeout: 20000,
  });

  const integrationDir = path.resolve(__dirname, '..', 'integration');
  fs.readdirSync(integrationDir)
    .filter((file) => file.endsWith('.test.js'))
    .sort()
    .forEach((file) => mocha.addFile(path.join(integrationDir, file)));

  await new Promise<void>((resolve, reject) => {
    mocha.run((failures) => {
      if (failures > 0) {
        reject(new Error(`${failures} integration test(s) failed.`));
      } else {
        resolve();
      }
    });
  });
}

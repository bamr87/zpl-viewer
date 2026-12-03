import { execFileSync } from 'child_process';
import * as path from 'path';

/**
 * Generates the preview harness page once, before any worker starts.
 *
 * Every spec used to regenerate it on open. With several Playwright workers that
 * meant concurrent renames onto test/e2e/harness.generated.html, and Windows
 * refuses to rename onto a file another worker's Chromium has open (EPERM), so
 * an arbitrary spec failed on the Windows runner. One generation per run
 * removes the race. The page comes from `scripts/gen-verify-harness.mjs`, the
 * same script the verify kit's `app.build` runs, so the two cannot drift.
 */
export default function globalSetup(): void {
  execFileSync(process.execPath, [path.resolve(process.cwd(), 'scripts/gen-verify-harness.mjs')], {
    cwd: process.cwd(),
    stdio: 'inherit',
  });
}

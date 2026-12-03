// Builds the extension with esbuild: the extension host bundle (Node), the two
// webview bundles (browser) with their HTML pages, and, with --tests, the
// extension-host integration suite.
//
//   node esbuild.mjs                 development build: out/extension.js + out/webview/
//   node esbuild.mjs --production    minified, no source maps (what the VSIX ships)
//   node esbuild.mjs --watch         rebuild on change
//   node esbuild.mjs --tests         also bundle test/ into out/test/ for test:integration
import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import * as path from 'node:path';

const watch = process.argv.includes('--watch');
const production = process.argv.includes('--production');
const tests = process.argv.includes('--tests');

/** Extension host bundle (Node). Everything but `vscode` is bundled in. */
const hostOptions = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  // The oldest extension host for engines.vscode ^1.90.0 runs Node 20.
  target: 'node20',
  outfile: 'out/extension.js',
  external: ['vscode'],
  sourcemap: !production,
  minify: production,
  logLevel: 'info',
};

/**
 * Webview bundles (browser): the label preview and the barcode studio. They
 * import the pure layer (src/core, src/renderer, src/barcode, …) directly, which
 * is why that layer may not touch `vscode`, `fs`, `net`, `zlib` or `Buffer`.
 */
const webviewOptions = {
  entryPoints: {
    preview: 'webview/main.ts',
    studio: 'webview/studio/main.ts',
  },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  outdir: 'out/webview',
  sourcemap: !production,
  minify: production,
  logLevel: 'info',
};

/** The HTML shells the host fills in (CSP, nonce, script URI) at runtime. */
function copyWebviewHtml() {
  mkdirSync('out/webview', { recursive: true });
  copyFileSync('webview/preview.html', 'out/webview/preview.html');
  copyFileSync('webview/studio/studio.html', 'out/webview/studio.html');
}

/** Copies the HTML again whenever a watched webview build finishes. */
const copyHtmlPlugin = {
  name: 'copy-webview-html',
  setup(build) {
    build.onEnd(() => copyWebviewHtml());
  },
};

/**
 * The extension-host integration suite (test/runTest.ts, test/suite/index.ts and
 * test/integration/*.test.ts). Each file is its own bundle so mocha can load the
 * tests one by one. `vscode` is supplied by the host; mocha and the test runner
 * stay external so the suite and the test files share one mocha instance.
 */
function testOptions() {
  const integration = readdirSync('test/integration')
    .filter((name) => name.endsWith('.test.ts'))
    .map((name) => path.join('test/integration', name));
  return {
    entryPoints: ['test/runTest.ts', 'test/suite/index.ts', ...integration],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outdir: 'out/test',
    outbase: 'test',
    external: ['vscode', 'mocha', '@vscode/test-electron'],
    sourcemap: true,
    logLevel: 'info',
  };
}

if (production) {
  // A production build must not ship stale maps or test bundles from a dev build.
  rmSync('out', { recursive: true, force: true });
}

const configs = [hostOptions, { ...webviewOptions, plugins: [copyHtmlPlugin] }];
if (tests) {
  configs.push(testOptions());
}

if (watch) {
  const contexts = await Promise.all(configs.map((options) => esbuild.context(options)));
  await Promise.all(contexts.map((context) => context.watch()));
  console.log('esbuild watching…');
} else {
  await Promise.all(configs.map((options) => esbuild.build(options)));
}

# ADR 0002 — Build, lint and test with esbuild, ESLint flat config and Vitest

- **Status**: proposed
- **Date**: 2026-12-03
- **Deciders**: the maintainer, by merging the PR that carries this record
- **Related**: issues #75 (ESLint flat config) and #76 (off Node 20); [bash-365/csv-vscoode](https://github.com/bash-365/csv-vscoode), whose toolchain this adopts

## Context

The extension is moving into the bash-365 organization, beside the CSV Grid Editor extension (bash-365/csv-vscoode). The two extensions should share one way of building, linting, testing and releasing a VS Code extension, so that what someone learns in one repository holds in the other, and a fix to the shared machinery is made once.

The toolchain here had also aged. It used two webpack configurations with `ts-loader` and `copy-webpack-plugin`; mocha, chai and c8 run over a separate `tsc` emit of the tests; ESLint 8 with the legacy `.eslintrc.json` and typescript-eslint 7 (issue #75); and Node 20 in CI, which is end of life (issue #76). The CSV Grid Editor already runs on esbuild, Vitest, ESLint 10's flat config with typescript-eslint 8, TypeScript 6 and Node 22.

The extension has two test layers the CSV Grid Editor lacks: an extension-host integration suite and Playwright e2e tests of the webview bundles. The CSV Grid Editor's guide states that its webview has no automated UI test.

## Decision

Adopt the CSV Grid Editor's toolchain and layout, and keep the two extra test layers.

- **Build:** `esbuild.mjs` replaces `webpack.config.js`. It writes `out/extension.js` (Node, CommonJS, `target: 'node20'`, `vscode` external) and `out/webview/preview.js` and `out/webview/studio.js` (browser, IIFE, ES2022), copies the two HTML pages beside them, and with `--tests` bundles the integration suite into `out/test/`. `--production` minifies and drops source maps. `dist/` is gone, and the host reads the webview from `out/webview/`.
- **Layout:** the webview entry points move from `src/webview/` to a top-level `webview/`, and the tests from `src/test/` to a top-level `test/`, as in the CSV Grid Editor. The pure-layer directories stay where they are under `src/`.
- **TypeScript:** three projects, all `module: preserve` with `moduleResolution: bundler` and `noEmit`: `tsconfig.json` (the host), `webview/tsconfig.json` (DOM, and the pure layer it may import) and `test/tsconfig.json`. `customConditions` picks bwip-js's `node` or `browser` types, which replaces the old `paths` mapping. `npm run typecheck` runs all three, and `npm run build` runs it before bundling. TypeScript stays on 6.x, the newest line typescript-eslint 8 supports.
- **Lint:** `eslint.config.mjs` (flat config) with `@eslint/js` and typescript-eslint's recommended rules plus the CSV Grid Editor's (`no-explicit-any`, `eqeqeq`, no empty `catch`), keeping this repository's naming-convention rule. `npm run lint` is `eslint .`.
- **Unit tests:** Vitest runs `test/unit` and `test/renderer` directly from TypeScript, with no separate emit. Its `expect` speaks chai's assertion style, so the tests changed only their import. `npm test` runs them, as in the CSV Grid Editor; `test:unit` remains as an alias because the constitution's quality gates name it.
- **Coverage:** `@vitest/coverage-v8` replaces c8, and `npm run test:coverage` is what CI runs. The thresholds move from 85/85/82/70 (statements/lines/functions/branches) to a floor of 80/80/86/69. That reflects a change in measurement, not in coverage: c8 counted every line tsc emitted for these same 253 tests, braces and blank lines included, and reported 88.8% of lines; Vitest maps V8 coverage back to the TypeScript statements and reports 80.6%. The floor is a ratchet and only rises.
- **Integration and e2e:** kept. The integration suite stays on mocha and chai inside `@vscode/test-electron`, because VS Code loads its tests as CommonJS through a mocha-style runner. It is bundled by esbuild rather than compiled by `tsc`. `test/runTest.ts` passes `VSCODE_ZPL_TEST=1` through `extensionTestsEnv`, which retires `cross-env`, and the suite reads its directory instead of using `glob`. Playwright e2e is unchanged apart from the bundle path.
- **Node and engines:** CI and the release job run Node 22. `engines.vscode` and `@types/vscode` move to `1.90.0`, matching the CSV Grid Editor. The code typechecks against the 1.90 API, so nothing it calls is newer than the new floor.
- **Packaging:** `npm run package:vsix` is `vsce package --no-dependencies`; vsce runs `vscode:prepublish`, which is `npm run build`. The release job names the `.vsix` from `package.json`.

What does not change: release-please stays the release mechanism, because it is the fleet standard and this repository declares no deviation from it. The 3-OS CI matrix stays, because it runs the integration and e2e layers the hub's thin `standard-ci.yml` caller would drop.

## Consequences

**Positive**

- One way to build, lint and test across the bash-365 extensions, with a single build script.
- A build in about 100 ms instead of webpack's several seconds, and unit tests that run without a compile step.
- Closes #75 and #76.
- Running the integration files in a fixed order exposed a test-isolation bug: the formatter tests rewrote the shared `hello.zpl` fixture in memory, and the hover and dry-run deploy tests passed only while they happened to run first. Those tests now use their own untitled document.

**Negative**

- The coverage thresholds have new numbers, and comparing them with historical c8 reports means accounting for the different measurement.
- Moving the webview and tests to the top level touches every import in them, so open pull requests that edit `src/test/` or `src/webview/` must rebase.
- VS Code 1.85 to 1.89 can no longer install the extension.

## Alternatives considered

- **Keep webpack and mocha, and fix #75 and #76 alone.** That leaves the two bash-365 extensions on different toolchains, which is the problem this record exists to solve.
- **Drop the integration and e2e layers to match the CSV Grid Editor exactly.** They catch what unit tests cannot: menu wiring, the CSP the webview runs under, export round trips. Sharing a toolchain does not require sharing its gaps.
- **Move every pure-layer directory under `src/core/`, as the CSV Grid Editor has one `src/core/`.** That would be a large rename with no behavioural gain. The layering rule, not the directory name, is what keeps the pure layer pure.
- **TypeScript 7.** typescript-eslint 8 supports only TypeScript below 6.1.

## Supersedes / Superseded by

- Supersedes: none
- Superseded by: none

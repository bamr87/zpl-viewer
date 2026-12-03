<!-- kit: sdlc v0.1.0 · AGENTS.md is the CANONICAL agent instructions file (decision D4, UPS-AGENT-07/08). -->

# label-studio

> Label Studio's direction is to become the ultimate open home for all things thermal labels: data, tools, resources and transparency, with offline ZPL II and EPL2 preview, authoring, analysis, merge and deploy for everyone ([constitution](docs/constitution.md) §1).

## What this repo is

**Label Studio** (extension id `bash-365.label-studio`; the repository was `bamr87/zpl-viewer` until 2026-12-03) is a VS Code extension for everything that happens to a thermal label before it reaches the printer: read, create, modify, analyze, import, merge and deploy, in ZPL II (`.zpl`, `.zpl2`, `.prn`, `.lbl`) and EPL2 (`.epl`, `.epl2`). Everything except deployment runs offline and in-process: each language parses into the shared drawing-op IR (`src/renderer/ir.ts`), `src/renderer/draw.ts` renders it to Canvas 2D, and pure-JS libraries (`bwip-js` for barcodes, `pdf-lib` for PDF) do the rest. The only socket in the codebase is `src/deploy/transports.ts`, used when a user explicitly deploys. It serves developers and warehouse/IT staff who write or troubleshoot labels. User documentation is published at <https://bash-365.github.io/label-studio/>, built from `docs/` by `site/`.

"Done" means ESLint is clean, `npm run build` passes (it typechecks the host, the webview and the tests, then writes the esbuild bundles `out/extension.js` and `out/webview/`), and the test pipeline is green — Vitest unit plus renderer draw-call geometry above its coverage floor (which also checks the generated reference docs), VS Code extension-host integration, and Playwright e2e — as run by the 3-OS CI matrix (`.github/workflows/ci.yml`, Node 22).

## Stack & commands

TypeScript bundled by esbuild (`esbuild.mjs`: the extension host, and the `preview` + `studio` webview bundles), linted by ESLint's flat config with typescript-eslint — the toolchain the bash-365 org's CSV Grid Editor uses ([ADR 0002](docs/adr/0002-esbuild-vitest-toolchain.md)). Tests are Vitest with V8 coverage (unit and renderer), mocha + chai inside `@vscode/test-electron` (integration), and Playwright (e2e). CI and the release run on Node 22; the bundle targets the Node 20 extension host of `engines.vscode` `^1.90.0`.

```bash
npm ci                       # install dependencies (Node 22)
npm run watch                # esbuild watch for every bundle; then F5 to launch the Extension Development Host
npm run compile              # development build → out/extension.js + out/webview/
npm run build                # typecheck (host, webview, tests) + production bundles; what CI and vsce run
npm run lint                 # eslint . (flat config: eslint.config.mjs)
npm test                     # Vitest: unit + renderer draw-call tests (test:unit is an alias)
npm run test:coverage        # the same, failing below the coverage floor in vitest.config.mts
npm run test:integration     # VS Code extension-host suite (@vscode/test-electron)
npm run test:e2e             # Playwright webview tests (first: npx playwright install chromium)
npm run test:all             # full pipeline: coverage + integration + e2e
npm run package:vsix         # build and package label-studio-<version>.vsix
npm run publish:check        # verify publishing tokens in .env without publishing (docs/RELEASING.md)
npm run docs:install && npm run docs:dev  # the documentation site in site/ (Astro + Starlight)
npm run docs:reference       # regenerate docs/reference/*.md from package.json contributes
```

Docs gates: `python3 tools/unwrap-prose.py --check` (one paragraph per line) and `python3 tools/docs_index.py --check` (the `docs/README.md` index).

## Layout

| Path | What lives there |
| --- | --- |
| `src/` | Extension source; [`src/README.md`](src/README.md) is the module guide |
| `webview/` | The two webview bundles' entry points and HTML: the label preview (`main.ts`, `preview.html`) and the barcode studio (`studio/`). DOM only; `webview/tsconfig.json` lists the pure-layer directories it may import |
| `test/` | Vitest unit and renderer tests (`test/unit`, `test/renderer`), the extension-host suite (`test/integration`, run by `test/runTest.ts` and `test/suite/`), Playwright e2e (`test/e2e`), shared helpers, fixtures (`test/fixtures/`) and verify evidence (`test/evidence/`) |
| `esbuild.mjs`, `eslint.config.mjs`, `vitest.config.mts`, `tsconfig.json` | Build, lint, test and typecheck configuration (`webview/tsconfig.json` and `test/tsconfig.json` cover the other two TypeScript projects) |
| `syntaxes/`, `snippets/`, `language-configuration*.json` | TextMate grammars, snippets and editor behaviour for ZPL and EPL |
| `samples/` | Example labels and a sample data source (opened by the Run Extension launch config) |
| `site/` | The documentation site (Astro + Starlight, its own `package.json`); `site/scripts/sync-docs.mjs` generates its guide and reference pages from `docs/`, `CHANGELOG.md` and `CONTRIBUTING.md`, and its live demo imports the parser and renderer from `src/` ([site/README.md](site/README.md)) |
| `docs/` | The user guides (the source of the site's guide pages), the testing guide, `RELEASING.md`, ADRs (`docs/adr/`), the constitution and its amendments, and generated reference (`docs/reference/`); indexed in [docs/README.md](docs/README.md) |
| `scripts/` | Node maintenance scripts: `gen-reference-docs.mjs`, `gen-verify-harness.mjs` (the preview harness page for e2e and the verify kit), `smoke-test.mjs`, and `publish.mjs` + `load-env.mjs` behind the `publish:*` scripts |
| `tools/` | Vendored fleet tools (`unwrap-prose.py`, `docs_index.py`) |
| `features/`, `verify/` | Feature index (`features/v1`) and the user-scenario verification kit |
| `public/` | Vendored fleet feedback widget scripts |
| `media/` | The Marketplace icon (`icon.png`, from `icon.svg`), the activity-bar and file icons |

## Conventions

- **Backlog of record:** GitHub Issues with the fleet labels (`.github/sdlc.yml` `backlog.mode: issues`). Pick up issues labelled `agent:ready`; never touch `agent:hold` or `human-review`.
- **Definition of Done:** the fleet default PR checklist (this repo has no `.github/pull_request_template.md`), plus the "done" bar above.
- **Decisions:** ADRs in `docs/adr/NNNN-slug.md`, indexed in `docs/adr/README.md`. Add one for anything hard to reverse.
- **Commits:** Conventional Commits (`feat fix docs style refactor test chore perf ci build`). The PR title is the squash subject.
- **Branches:** `feature/`, `fix/`, `docs/`, `refactor/`, `test/` or `chore/` off `main`; open a PR, never push to `main` directly.
- **Releases:** release-please (`.github/workflows/release.yml`) opens a release PR from the Conventional Commit titles; merging it tags `label-studio-vX.Y.Z`, creates the GitHub Release, and a `package` job runs `vsce package`, attaches the `.vsix` and publishes it to the Visual Studio Marketplace and Open VSX under the `bash-365` publisher — each only when its secret (`VSCE_PAT`, `OVSX_PAT`) exists (nothing is published to npm). Version source is `package.json` (`.release-please-manifest.json`, `release-please-config.json`, whose `bootstrap-sha` bridges the `zpl-viewer-v*` tags). An optional `RELEASE_PLEASE_TOKEN` PAT lets the release PR trigger CI. The procedure is [docs/RELEASING.md](docs/RELEASING.md). Never edit `CHANGELOG.md` or a version number by hand.
- **Generated:** `docs/reference/{commands,settings,keybindings}.md` come from `package.json` `contributes` — after changing a command, setting or keybinding run `npm run docs:reference`; `test/unit/referenceDocs.test.ts` fails `npm test` while they are stale. The `docs/README.md` index span comes from each document's summary line (`python3 tools/docs_index.py --write`).
- **Vendored, never edited here:** `tools/unwrap-prose.py`, `tools/docs_index.py`, `public/fleet-feedback*.js` — change them in the hub and re-vendor.
- **README-First, README-Last:** read the nearest `README.md` before changing a directory, and update it after.
- **Markdown** is one paragraph per line (`python3 tools/unwrap-prose.py --write`); CI enforces it.
- **Secrets:** publishing tokens live in a git-ignored `.env` made from `.env.example`, and in repository secrets for CI. A new secrets file is excluded in both `.gitignore` and `.vscodeignore`, or it ships inside the VSIX.
- **Never:** suppress type errors (`as any`, `@ts-ignore`, `# type: ignore`), leave empty exception handlers, or hand-edit generated files (`docs/reference/`, the generated site pages listed in `site/.gitignore`, `out/`).

## Architecture rules

- `src/README.md` is the module guide — read it before adding code.
- **Pure layer** (`core/`, `formats/`, `renderer/`, `image/`, `barcode/`, `data/`, `emit/`, `analysis/`) must not import `vscode`, `fs`, `net` or `zlib`: it is compiled into the webview bundle and exercised directly by unit tests. Anything it needs goes in `webview/tsconfig.json`.
- **Node-only** code lives in `importers/` and `deploy/`; **VS Code** code in `extension.ts`, `config.ts`, `diagnostics.ts`, `previewPanel.ts`, `providers/` and `ui/`. Commands stay thin — logic belongs below them, where it can be unit-tested.
- Add a printer language by creating `src/formats/<id>/` and registering it in `src/core/formats.ts`; parse into the existing IR rather than inventing a second one.
- `src/barcode/symbologies.ts` is the single source of truth for symbologies (encoder id, ZPL command, EPL selector, charset, length, check digit). Never hard-code a symbology mapping elsewhere.
- Settings are read through `src/config.ts` so the legacy `zplViewer.*` keys keep working; new commands use the `labelStudio.*` namespace and keep an alias if they replace an old id.
- **Never add pixel goldens.** A rendered label depends on the host's fonts and the Skia build behind the canvas, and the goldens once hid a broken barcode encoder ([why](docs/testing.md#why-there-are-no-golden-images)). Cover rendering by recording Canvas 2D calls instead (`test/helpers/recordingContext.ts`, used by `test/unit/render.test.ts` and `test/renderer/draw.test.ts`).
- The pure layer has no `zlib` and no `Buffer`: `core/inflate.ts` and `core/base64.ts` exist so decompression and base64 work in the webview too. Reach for those, not the Node built-ins, anywhere under the pure layer.
- Graphics decoding belongs in `src/renderer/graphics.ts` and image decoding in `src/image/`; both are registries, so a new encoding or file format is one entry plus its decoder.
- The `labelStudio._test.waitForPreviewReady` hook (and its `zplViewer.*` alias) is registered only when `VSCODE_ZPL_TEST=1`, which `test/runTest.ts` sets for `npm run test:integration`; keep test-only surfaces behind that flag.

## Fleet context

Member of the bamr87 fleet, owned by the `bash-365` organization beside its sibling extension, the CSV Grid Editor ([bash-365/csv-vscoode](https://github.com/bash-365/csv-vscoode)), whose build, test, packaging and documentation framework this repository shares. Org-wide context lives in the org brain, <https://github.com/bash-365/bash-365.com/tree/main/brain>. The fleet is managed by the [bamr87/bamr87 hub](https://github.com/bamr87/bamr87) (registry `_data/projects.yml`; standards in [`specs/`](https://github.com/bamr87/bamr87/tree/main/specs), the Universal Project Standard). It is vendored there as a git submodule: commit and push changes **here** first — the hub only bumps its pointer afterwards. Shared CI, release, schema, and agent kits are seeded from the hub's `templates/`; prefer adopting those over hand-rolling equivalents. Loops that act on this repo: `@claude` mentions (`claude.yml`), the shared conformance check (`conformance.yml`, advisory), the user-scenario verify pass (`verify.yml`), the markdown one-line gate (`markdown-oneline.yml`), release-please (`release.yml`), the documentation site's build and deploy (`docs.yml`) and Dependabot.

## Standard deviations

none (`.github/sdlc.yml` declares `deviations: []`)

## Governance

Read [`docs/constitution.md`](docs/constitution.md) before changing anything: it is the highest-precedence rule set here and wins over this file when they disagree. It changes only through a numbered record in [`docs/amendments/`](docs/amendments/), ratified by the maintainer merging the PR; agents propose, never merge. Every user-facing feature has a stable id in [`features/features.yml`](features/features.yml) with `status`, location and the PRD requirement ids it serves; the PRD's "Feature catalog" block is generated from it (`python3 <bamr87/bamr87>/tools/governance_lint.py prd-sync . --write`; check with `… check .`). Never hand-edit that block or `CHANGELOG.md`.

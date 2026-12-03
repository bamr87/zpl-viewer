# Contributing

> How to build, run and test Label Studio from a clone, how the code is layered, and the conventions a pull request follows.

## Setup

```bash
git clone https://github.com/bash-365/label-studio.git
cd label-studio
npm ci
npm run compile
```

Press `F5` in VS Code (*Run Extension*) to launch an Extension Development Host with the `samples/` folder open. `npm run watch` rebuilds on change; reload the host window to pick up extension-side changes. The preview and the barcode studio reload their bundle when they are reopened.

## Commands

| Command | What it does |
| --- | --- |
| `npm run compile` | Development build: `out/extension.js` and `out/webview/` |
| `npm run watch` | Rebuild on change |
| `npm run typecheck` | `tsc --noEmit` for the extension host, the webview and the tests |
| `npm run lint` | ESLint over the whole repository |
| `npm test` | Vitest unit and renderer tests |
| `npm run test:coverage` | The same, failing below the coverage floor; what CI runs |
| `npm run test:integration` | The extension-host suite in a real VS Code |
| `npm run test:e2e` | Playwright tests of the webview bundles (first: `npx playwright install chromium`) |
| `npm run build` | Typecheck plus production bundles; what CI and `vsce` run |
| `npm run package:vsix` | Build and produce `label-studio-<version>.vsix` |
| `npm run publish:check` | Verify publishing tokens without publishing |
| `npm run docs:install && npm run docs:dev` | The documentation site in `site/` |

[docs/testing.md](docs/testing.md) explains what each test layer proves.

## Architecture

The code is in three layers, and the split is deliberate. The module guide is [src/README.md](src/README.md).

| Layer | Directories | Rules |
| --- | --- | --- |
| Pure | `src/core/`, `src/formats/`, `src/renderer/`, `src/image/`, `src/barcode/`, `src/data/`, `src/emit/`, `src/analysis/` | No `vscode`, `fs`, `net`, `zlib` or `Buffer`: it runs in the extension host, in the webview bundle and in unit tests unchanged |
| Node-only | `src/importers/`, `src/deploy/` | May use Node APIs. `src/deploy/transports.ts` is the only code that opens a socket |
| VS Code | `src/extension.ts`, `src/config.ts`, `src/diagnostics.ts`, `src/previewPanel.ts`, `src/providers/`, `src/ui/` | Thin: commands resolve a target and call into the layers below |
| Webview | `webview/` | DOM only. Imports the pure layer, which `webview/tsconfig.json` lists |

Every printer language parses into one intermediate representation (`src/renderer/ir.ts`). The preview, the SVG/PNG/PDF exports, the analysis report, conversion and deployment all work on that IR, which is why they behave identically for ZPL and EPL.

## Adding a feature

1. Put the logic in the pure layer as a function of a document or the IR, and write a Vitest test for it.
2. Add a printer language as `src/formats/<id>/`, registered in `src/core/formats.ts`. Add a symbology as one entry in `src/barcode/symbologies.ts`, the single source of truth for barcodes. Add a graphic encoding in `src/renderer/graphics.ts` and an image format in `src/image/`: both are registries.
3. Wire it into a command in `src/ui/commands.ts` and into the action catalog, so the Actions tree, the menus and the action list all offer it. `test/integration/ui.test.ts` checks that every command, menu entry and tree item connects.
4. Changing a command, setting or keybinding means running `npm run docs:reference`, which regenerates `docs/reference/`. The unit tests fail while those files are stale.
5. Update the guide in `docs/` that describes it. The guides are the source of the published site at [bash-365.github.io/label-studio](https://bash-365.github.io/label-studio/), which rebuilds itself from them ([site/README.md](site/README.md)).

## Testing

Rendering is tested by recording Canvas 2D calls (`test/helpers/recordingContext.ts`), never with pixel goldens: a rendered label depends on the machine's fonts and graphics stack, and goldens once hid a broken barcode encoder ([why](docs/testing.md#why-there-are-no-golden-images)).

A change to a webview is also worth trying by hand in the Extension Development Host: open `samples/shipping.zpl`, preview it, page and zoom, and export a PNG.

## Secrets

Publishing tokens live in a git-ignored `.env`, created from `.env.example`. Nothing else in the repository should ever contain a real token. A `.env` at the repository root would otherwise be packaged into the VSIX, so `.vscodeignore` excludes it explicitly; if you add another secrets file, exclude it in both `.gitignore` and `.vscodeignore`. [docs/RELEASING.md](docs/RELEASING.md) covers releases and publishing.

## Conventions

- Conventional Commits: `type(scope): description`, using `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci` or `build`. The pull request title becomes the squash commit and the changelog entry, so write it for a reader of the changelog.
- Branch from `main` (`feature/`, `fix/`, `docs/`, `refactor/`, `test/` or `chore/`) and open a pull request. Never push to `main`.
- `CHANGELOG.md` and the version in `package.json` are written by release-please. Never edit them by hand.
- Read the nearest `README.md` before changing a directory, and update it afterwards.
- Do not suppress type errors with `as any` or `@ts-ignore`, and do not leave empty `catch` blocks.
- Markdown is one paragraph per line. `python3 tools/unwrap-prose.py --write` fixes soft wrapping, and CI enforces it.
- The rules that win over everything here are in [docs/constitution.md](docs/constitution.md); AI agents start at [AGENTS.md](AGENTS.md).

## Dependencies

Two runtime dependencies, both bundled by esbuild: [bwip-js](https://github.com/metafloor/bwip-js) encodes every barcode, and [pdf-lib](https://pdf-lib.js.org/) writes PDF exports. Everything else, including DEFLATE, base64 and the PNG and BMP decoders, is written here so that it runs in the webview.

CI and the release run on Node 22, which Vitest 5 and `@vscode/vsce` 4 require. The extension itself runs on whatever Node the VS Code extension host provides, which is Node 20 for the oldest supported VS Code (`engines.vscode` is `^1.90.0`). That is why `esbuild.mjs` targets `node20`, why `@types/vscode` stays at `1.90.0`, and why code under `src/` must not use APIs newer than Node 20. TypeScript stays on the 6.x line because typescript-eslint does not support TypeScript 7 yet.

# Documentation site

> The public documentation for the Label Studio extension, published by GitHub Pages at [bash-365.github.io/label-studio](https://bash-365.github.io/label-studio/): how it is built, which pages are generated from what, how the live demo reuses the extension's code, and where its URL comes from.

[Astro](https://astro.build/) with [Starlight](https://starlight.astro.build/): a static build, no server, no database. [`.github/workflows/docs.yml`](../.github/workflows/docs.yml) builds and link-checks it on every pull request that touches the documentation, the samples, the brand mark or the code the demo runs, and deploys it to GitHub Pages on pushes to `main`.

## Commands

```bash
cd site
npm install          # or, from the repository root: npm run docs:install
npm run dev          # sync, then serve at http://localhost:4321/label-studio/
npm run build        # sync, then the static build into dist/
npm run check:links  # dead internal links in dist/
npm run check        # sync, then astro check (types and content schemas)
npm run preview      # serve dist/ (Astro 7 runs it in the background; `npx astro preview stop` ends it)
npm run images       # re-render public/hero-label.png and public/og.png from a served build
```

Node 22.12 or newer, because Astro 7 requires it. The extension's CI also uses Node 22, but the two toolchains are deliberately separate, with their own `package.json` and lockfile; nothing here reaches the `.vsix`.

## Most pages are generated

The repository's own Markdown is the source of truth. [`scripts/sync-docs.mjs`](scripts/sync-docs.mjs) runs before every `dev`, `build` and `check` and turns each source into a Starlight page: it adds frontmatter, takes the page description from the `>` summary line under the H1 (and keeps that line as the lead paragraph), points **Edit page** at the source on `main`, rewrites links between documents into site routes and links to other repository files into GitHub links, and turns GitHub alerts (`> [!TIP]`) into Starlight asides.

| Generated page | Source |
| --- | --- |
| `guides/getting-started`, `preview-and-export`, `barcodes`, `data-merge`, `analysis`, `import`, `deploy` | `docs/<same name>.md` |
| `reference/commands`, `settings`, `keyboard-shortcuts` | `docs/reference/commands.md`, `settings.md`, `keybindings.md` (themselves generated from `package.json` by `npm run docs:reference`; **Edit page** points at `package.json`) |
| `reference/changelog` | `CHANGELOG.md` (release-please writes it, so the page has no edit link) |
| `reference/troubleshooting` | `docs/troubleshooting.md` |
| `contribute/contributing` | `CONTRIBUTING.md`, skipped if it does not exist |
| `contribute/testing` | `docs/testing.md` |
| `contribute/releasing` | `docs/RELEASING.md`, skipped if it does not exist |

The script also copies `samples/` to `public/samples/` (the demo fetches them and the guides link to them), `media/` to `public/media/`, and `media/icon.svg` to `public/favicon.svg` and `src/assets/logo.svg`. Everything it writes is git-ignored (see [`.gitignore`](.gitignore)): **editing a generated file is work the next build throws away**; change the source instead. A new guide needs a `docs/*.md` file, an entry in `PAGES` in `sync-docs.mjs`, and a sidebar link in [`astro.config.mjs`](astro.config.mjs).

## Pages written here

| Page | File |
| --- | --- |
| Overview | `src/content/docs/index.mdx` |
| Feature tour | `src/content/docs/features.mdx` |
| Live demo | `src/content/docs/demo.mdx` |
| The documentation site | `src/content/docs/contribute/documentation.mdx` |
| Not found | `src/content/docs/404.mdx` |

## The live demo

The demo, and every label drawn in the feature tour, runs the extension's own code. [`src/scripts/label.ts`](src/scripts/label.ts) imports, from the repository:

- `parseLabel` from `src/core/pipeline.ts`, `drawPage` from `src/renderer/draw.ts` and `BwipBarcodeRenderer` from `webview/barcodeAdapter.ts`: the same path the VS Code preview (`webview/main.ts`) takes, with the same density and stock-size options;
- `validateLabelSource` from `src/core/validate.ts`, for the Problems list;
- `loadDataset` and `mergeDataset` from `src/data/`, for the merge of `product-template.zpl` with `products.csv`.

[`src/scripts/demo.ts`](src/scripts/demo.ts) is the demo's UI and [`src/components/LabelDemo.astro`](src/components/LabelDemo.astro) its markup; [`src/components/LabelPreview.astro`](src/components/LabelPreview.astro) draws one sample for the feature tour. Everything runs client-side.

Two things make that import work:

- **The pure layer imports no `vscode`, `fs`, `net` or `zlib`.** If that rule breaks, this build fails, which makes the site an early warning for a constraint otherwise enforced only by review.
- **bwip-js resolves from the site.** `webview/barcodeAdapter.ts` imports `bwip-js`, which Node would look for in the repository root, and CI installs only `site/`. `astro.config.mjs` aliases the import to `site/node_modules/bwip-js/dist/bwip-js.mjs`, the browser build the extension's webview bundle also uses, and `tsconfig.json` maps its types the same way. The site's `tsconfig.json` also turns off `verbatimModuleSyntax`, because TypeScript checks the imported extension files under the site's options and the extension does not write `import type`.

Code fenced as ` ```zpl ` or ` ```epl ` is highlighted with the extension's own TextMate grammars from `syntaxes/`, loaded in `astro.config.mjs`.

## Images

`public/hero-label.png` (the landing page's hero) and `public/og.png` (the 1200×630 social card) are drawn by the extension's renderer through the live demo, by [`scripts/render-images.mjs`](scripts/render-images.mjs). Re-run it after changing the renderer, `samples/shipping.epl` or `media/icon.svg`: `npm run build && npm run preview`, then `npm run images`. It uses the Playwright and Chromium the extension's e2e tests install in the repository root; Playwright is not a site dependency and CI never runs the script. The hero is plain HTML in `index.mdx` because Starlight sizes a `hero.image.file` to a 400×400 square, which would crop a 4 × 6 in label.

## Conventions

- Internal links in authored pages are **relative** (`guides/getting-started/`, `../../demo/`), never absolute, so the site works under any base path; a 404 page, served from arbitrary URLs, builds its links from `import.meta.env.BASE_URL` instead. `npm run check:links` verifies every internal link against the built output, and CI runs it.
- One paragraph per line, matching the rest of the repository. `python3 tools/unwrap-prose.py --check` enforces it on `.md`; `.mdx` is on you.
- British spelling, matching the extension's copy.
- The palette in [`src/styles/custom.css`](src/styles/custom.css) comes from the brand mark (`media/icon.svg`): ink `#171A33`, paper `#FBF7EE`, amber `#F5A524`, with every text and background pair at WCAG AA or better in both themes.
- Never link to a Marketplace or Open VSX listing until the extension is published there; installation is from the `.vsix` on each GitHub Release.

## Where the URL comes from

`SITE_URL` (default `https://bash-365.github.io`) and `SITE_BASE` (default `/label-studio`) in [`astro.config.mjs`](astro.config.mjs) decide where the site thinks it lives, and both are environment-overridable:

```bash
SITE_BASE=/ npm run dev                                                  # serve from the root
SITE_URL=https://example.github.io SITE_BASE=/label-studio-fork npm run build   # a fork's Pages site
```

The repository is a GitHub Pages *project* site, so Pages serves the build under `/label-studio/` as it is: no custom domain, no `CNAME`, and no re-layout of the artifact. `sync-docs.mjs` and `check-links.mjs` read the same `SITE_BASE`, so set it for all three when you change it.

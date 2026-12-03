// @ts-check
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

/** The repository root, one directory above site/. */
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/**
 * The site is published by GitHub Pages as a project site at
 * https://bash-365.github.io/label-studio/.
 *
 * Both halves of that URL are environment-overridable so the same build can be
 * previewed elsewhere: `SITE_BASE=/` for a root-served preview, or another
 * `SITE_URL` for a fork's own Pages site.
 */
const SITE_URL = process.env.SITE_URL ?? "https://bash-365.github.io";
const SITE_BASE = process.env.SITE_BASE ?? "/label-studio";

const REPO = "https://github.com/bash-365/label-studio";

/** True when a repository file exists, so optional pages drop out of the sidebar. */
const exists = (/** @type {string} */ file) => existsSync(new URL(`../${file}`, import.meta.url));

/**
 * The extension's own TextMate grammars, so ```zpl and ```epl code on this site
 * is highlighted exactly as the editor highlights it.
 */
function grammar(/** @type {string} */ file, /** @type {string} */ name, /** @type {string[]} */ aliases) {
  const json = JSON.parse(readFileSync(new URL(`../syntaxes/${file}`, import.meta.url), "utf8"));
  return { ...json, name, aliases };
}

export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  trailingSlash: "always",
  vite: {
    resolve: {
      alias: [
        {
          // The live demo imports the extension's own modules from ../src and
          // ../webview, and the barcode adapter there imports bwip-js. Node
          // would resolve that bare specifier from the repository root, which
          // has no node_modules in CI: only site/ is installed there. Pin it to
          // the site's own copy, and to the browser build, the one the VS Code
          // preview bundles (esbuild's `browser` platform picks it there).
          find: /^bwip-js$/,
          replacement: fileURLToPath(
            new URL("./node_modules/bwip-js/dist/bwip-js.mjs", import.meta.url),
          ),
        },
      ],
    },
    build: {
      // bwip-js carries the whole barcode writer (about 1 MB minified). It is
      // loaded only by the pages that draw labels, as its own chunk.
      chunkSizeWarningLimit: 1500,
    },
    server: {
      // The dev server may serve files from the whole repository, because the
      // demo imports src/ and webview/ from outside site/.
      fs: { allow: [ROOT] },
    },
  },
  integrations: [
    starlight({
      title: "Label Studio",
      description:
        "A VS Code extension for ZPL II and EPL2 thermal labels: live preview, barcodes, analysis, artwork and capture import, data merge and printer deployment, offline.",
      logo: {
        src: "./src/assets/logo.svg",
        replacesTitle: false,
      },
      favicon: "/favicon.svg",
      social: [{ icon: "github", label: "GitHub", href: REPO }],
      editLink: {
        // Guide and reference pages are generated from the repository's own
        // markdown, so `sync-docs.mjs` gives each one an `editUrl` pointing at
        // its source; this covers the pages authored inside the site.
        baseUrl: `${REPO}/edit/main/site/`,
      },
      lastUpdated: true,
      customCss: ["./src/styles/custom.css"],
      expressiveCode: {
        shiki: {
          langs: [
            grammar("zpl.tmLanguage.json", "zpl", ["zpl2"]),
            grammar("epl.tmLanguage.json", "epl", ["epl2"]),
          ],
        },
      },
      head: [
        {
          tag: "meta",
          attrs: { property: "og:image", content: `${SITE_URL}${SITE_BASE.replace(/\/+$/, "")}/og.png` },
        },
        // site/public/og.png is 1200x630, the size Open Graph and X cards expect.
        { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
        {
          tag: "meta",
          attrs: {
            property: "og:image:alt",
            content: "Label Studio: ZPL II and EPL2 thermal labels, previewed, checked, merged and deployed inside VS Code",
          },
        },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      ],
      sidebar: [
        {
          label: "Start here",
          items: [
            { label: "Overview", link: "/" },
            { label: "Getting started", link: "/guides/getting-started/" },
            { label: "Live demo", link: "/demo/" },
            { label: "Feature tour", link: "/features/" },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "Preview and export", link: "/guides/preview-and-export/" },
            { label: "Barcodes", link: "/guides/barcodes/" },
            { label: "Data merge", link: "/guides/data-merge/" },
            { label: "Analysis and validation", link: "/guides/analysis/" },
            { label: "Import artwork and captures", link: "/guides/import/" },
            { label: "Deploy to a printer", link: "/guides/deploy/" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "Commands", link: "/reference/commands/" },
            { label: "Settings", link: "/reference/settings/" },
            { label: "Keyboard shortcuts", link: "/reference/keyboard-shortcuts/" },
            { label: "Changelog", link: "/reference/changelog/" },
            { label: "Troubleshooting", link: "/reference/troubleshooting/" },
          ],
        },
        {
          label: "Contribute",
          items: [
            // CONTRIBUTING.md and docs/RELEASING.md are optional sources:
            // sync-docs.mjs skips a page whose source does not exist, so the
            // sidebar must too.
            ...(exists("CONTRIBUTING.md")
              ? [{ label: "Contributing", link: "/contribute/contributing/" }]
              : []),
            { label: "The documentation site", link: "/contribute/documentation/" },
            { label: "Testing", link: "/contribute/testing/" },
            ...(exists("docs/RELEASING.md")
              ? [{ label: "Releasing", link: "/contribute/releasing/" }]
              : []),
          ],
        },
      ],
    }),
  ],
});

#!/usr/bin/env node
/**
 * Generates the site's guide, reference and contribute pages from the
 * repository's own Markdown, so `docs/` stays the single source of truth and
 * the site can never drift from what a reader sees on GitHub.
 *
 * Everything this script writes is git-ignored. Edit the source file listed in
 * PAGES, not the generated copy.
 *
 * The command, settings and keybinding references are copied from
 * `docs/reference/*.md`, which `npm run docs:reference` in the repository root
 * generates from package.json `contributes` (and a unit test keeps fresh). They
 * are copied rather than regenerated here so the site and GitHub show the same
 * file, byte for byte below the frontmatter.
 */
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("..", import.meta.url));
const ROOT = path.resolve(SITE, "..");
const CONTENT = path.join(SITE, "src", "content", "docs");
const PUBLIC = path.join(SITE, "public");

/** Base path the site is served from; generated links need the prefix. */
const BASE = (process.env.SITE_BASE ?? "/label-studio").replace(/\/+$/, "");
const REPO = "https://github.com/bash-365/label-studio";

/**
 * source:      path relative to the repository root.
 * out:         path relative to site/src/content/docs.
 * route:       the URL the page ends up at, used to rewrite cross-document links.
 * description: used only when the source has no `>` summary line under its H1.
 * editSource:  the file a reader should edit instead, when `source` is itself
 *              generated; `false` for a page nobody edits by hand.
 * optional:    skip the page quietly when the source does not exist yet.
 */
const PAGES = [
  {
    source: "docs/getting-started.md",
    out: "guides/getting-started.md",
    route: "/guides/getting-started/",
    title: "Getting started",
    order: 1,
  },
  {
    source: "docs/preview-and-export.md",
    out: "guides/preview-and-export.md",
    route: "/guides/preview-and-export/",
    title: "Preview and export",
    order: 2,
  },
  {
    source: "docs/barcodes.md",
    out: "guides/barcodes.md",
    route: "/guides/barcodes/",
    title: "Barcodes",
    order: 3,
  },
  {
    source: "docs/data-merge.md",
    out: "guides/data-merge.md",
    route: "/guides/data-merge/",
    title: "Data merge",
    order: 4,
  },
  {
    source: "docs/analysis.md",
    out: "guides/analysis.md",
    route: "/guides/analysis/",
    title: "Analysis and validation",
    order: 5,
  },
  {
    source: "docs/import.md",
    out: "guides/import.md",
    route: "/guides/import/",
    title: "Import artwork and captures",
    order: 6,
  },
  {
    source: "docs/deploy.md",
    out: "guides/deploy.md",
    route: "/guides/deploy/",
    title: "Deploy to a printer",
    order: 7,
  },
  {
    source: "docs/reference/commands.md",
    out: "reference/commands.md",
    route: "/reference/commands/",
    title: "Commands",
    editSource: "package.json",
    order: 1,
  },
  {
    source: "docs/reference/settings.md",
    out: "reference/settings.md",
    route: "/reference/settings/",
    title: "Settings",
    editSource: "package.json",
    order: 2,
  },
  {
    source: "docs/reference/keybindings.md",
    out: "reference/keyboard-shortcuts.md",
    route: "/reference/keyboard-shortcuts/",
    title: "Keyboard shortcuts",
    editSource: "package.json",
    order: 3,
  },
  {
    source: "CHANGELOG.md",
    out: "reference/changelog.md",
    route: "/reference/changelog/",
    title: "Changelog",
    description: "Every released version of Label Studio and what changed in it, newest first.",
    // release-please writes it from merged pull request titles.
    editSource: false,
    order: 4,
  },
  {
    source: "docs/troubleshooting.md",
    out: "reference/troubleshooting.md",
    route: "/reference/troubleshooting/",
    title: "Troubleshooting",
    order: 5,
  },
  {
    source: "CONTRIBUTING.md",
    out: "contribute/contributing.md",
    route: "/contribute/contributing/",
    title: "Contributing",
    description: "Development setup, the build, the test suite, and the conventions a pull request is held to.",
    optional: true,
    order: 1,
  },
  {
    source: "docs/testing.md",
    out: "contribute/testing.md",
    route: "/contribute/testing/",
    title: "Testing",
    order: 3,
  },
  {
    source: "docs/RELEASING.md",
    out: "contribute/releasing.md",
    route: "/contribute/releasing/",
    title: "Releasing",
    description: "How a version is built, packaged and released.",
    optional: true,
    order: 4,
  },
];

/** Link targets that resolve to a page not generated from a Markdown file. */
const EXTRA_ROUTES = {
  "docs/README.md": "/",
  "README.md": "/",
};

/** GitHub alert kinds and the Starlight aside each one becomes. */
const ALERTS = {
  NOTE: "note",
  TIP: "tip",
  IMPORTANT: "note",
  WARNING: "caution",
  CAUTION: "danger",
};

const routeFor = new Map();

/** Files copied into public/, so links to them stay on the site. */
const publicFiles = new Set();

/** YAML-safe double-quoted scalar. */
function yamlString(value) {
  return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** Plain text of a Markdown summary line, for the page's meta description. */
function plainText(markdown) {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[^\w])[*_]([^*_]+)[*_](?=[^\w]|$)/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Rewrites one relative link target found in `sourcePath`.
 *
 * A Markdown page the site generates becomes its route; a file copied into
 * public/ (a sample, the icon) is served from the site; anything else that
 * only exists in the repository points at GitHub rather than at a 404.
 */
function resolveLink(target, sourcePath) {
  if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) {
    return target;
  }
  const hashIndex = target.indexOf("#");
  const pathPart = hashIndex < 0 ? target : target.slice(0, hashIndex);
  const hash = hashIndex < 0 ? "" : target.slice(hashIndex);
  const resolved = path.posix.normalize(
    path.posix.join(path.posix.dirname(sourcePath), decodeURI(pathPart)),
  );

  const route = routeFor.get(resolved);
  if (route) {
    return `${BASE}${route}${hash}`;
  }
  if (publicFiles.has(resolved)) {
    return `${BASE}/${resolved}${hash}`;
  }
  const absolute = path.join(ROOT, resolved);
  const kind = existsSync(absolute) && statSync(absolute).isDirectory() ? "tree" : "blob";
  return `${REPO}/${kind}/main/${encodeURI(resolved.replace(/\/$/, ""))}${hash}`;
}

/** Converts a GitHub alert blockquote (`> [!TIP]`) into a Starlight aside. */
function convertAlerts(lines) {
  const out = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/.exec(lines[index]);
    if (!match) {
      out.push(lines[index]);
      continue;
    }
    const body = [];
    if (match[2]) {
      body.push(match[2]);
    }
    while (index + 1 < lines.length && /^>/.test(lines[index + 1])) {
      index += 1;
      body.push(lines[index].replace(/^>\s?/, ""));
    }
    out.push(`:::${ALERTS[match[1]]}`, ...body, ":::");
  }
  return out;
}

function transform(markdown, page) {
  let text = markdown.replace(/^﻿/, "");

  // Leading HTML comments (the "generated, do not edit" banner on the
  // reference files) are notes for people editing the source, not readers.
  text = text.replace(/^(?:\s*<!--[\s\S]*?-->\s*)+/, "");

  // Starlight renders the title from frontmatter; a second H1 would duplicate it.
  text = text.replace(/^#\s+.+\n+/, "");

  // The `>` summary line under the H1 becomes the meta description and the
  // page's lead paragraph.
  let summary;
  const summaryMatch = /^>\s+(.+)\n+/.exec(text);
  if (summaryMatch && !/^\[!/.test(summaryMatch[1])) {
    summary = summaryMatch[1].trim();
    text = `${summary}\n\n${text.slice(summaryMatch[0].length)}`;
  }

  // Rewrite links outside fenced code, and turn GitHub alerts into asides.
  const lines = text.split("\n");
  let fence;
  const rewritten = lines.map((line) => {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (!fence) {
        fence = fenceMatch[1];
      } else if (fenceMatch[1].startsWith(fence[0]) && fenceMatch[1].length >= fence.length) {
        fence = undefined;
      }
      return line;
    }
    if (fence) {
      return line;
    }
    return line
      .replace(/(\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g, (_match, open, target, close) =>
        `${open}${resolveLink(target, page.source)}${close}`,
      )
      .replace(/^(\s*\[[^\]]+\]:\s+)(\S+)/, (_match, label, target) =>
        `${label}${resolveLink(target, page.source)}`,
      );
  });

  return { body: convertAlerts(rewritten).join("\n").trimStart(), summary };
}

function frontmatter(page, summary) {
  const description = summary ? plainText(summary) : page.description;
  if (!description) {
    throw new Error(
      `sync-docs: ${page.source} has no "> summary" line under its H1 and PAGES gives no description`,
    );
  }
  const editSource = page.editSource ?? page.source;
  const lines = [
    "---",
    `title: ${yamlString(page.title)}`,
    `description: ${yamlString(description)}`,
    editSource === false
      ? "editUrl: false"
      : `editUrl: ${yamlString(`${REPO}/edit/main/${editSource}`)}`,
    "sidebar:",
    `  order: ${page.order}`,
    "---",
    "",
    `<!-- Generated from ${page.source} by site/scripts/sync-docs.mjs. Do not edit. -->`,
    "",
  ];
  if (page.editSource) {
    lines.push(
      `:::note[Generated reference]`,
      `This page is generated from \`${page.editSource}\` by \`npm run docs:reference\`, so it always matches what the extension contributes. Change \`${page.editSource}\`, not this page.`,
      ":::",
      "",
    );
  }
  return lines.join("\n");
}

async function copyPublic(sourceRelative, destinationRelative = sourceRelative) {
  const source = path.join(ROOT, sourceRelative);
  const destination = path.join(PUBLIC, destinationRelative);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(source, destination);
  publicFiles.add(sourceRelative);
}

async function main() {
  const pages = PAGES.filter((page) => {
    if (existsSync(path.join(ROOT, page.source))) {
      return true;
    }
    if (page.optional) {
      console.log(`sync-docs: ${page.source} does not exist yet; skipping ${page.route}`);
      return false;
    }
    throw new Error(`sync-docs: ${page.source} does not exist`);
  });
  for (const page of pages) {
    routeFor.set(page.source, page.route);
  }
  for (const [source, route] of Object.entries(EXTRA_ROUTES)) {
    routeFor.set(source, route);
  }

  // Samples: fetched by the live demo and downloadable from the guides.
  await rm(path.join(PUBLIC, "samples"), { recursive: true, force: true });
  for (const entry of await readdir(path.join(ROOT, "samples"))) {
    if ((await stat(path.join(ROOT, "samples", entry))).isFile()) {
      await copyPublic(`samples/${entry}`);
    }
  }

  // The brand mark: the site logo, the favicon and a copy under media/.
  await rm(path.join(PUBLIC, "media"), { recursive: true, force: true });
  for (const entry of await readdir(path.join(ROOT, "media"))) {
    if ((await stat(path.join(ROOT, "media", entry))).isFile()) {
      await copyPublic(`media/${entry}`);
    }
  }
  // src/assets/ holds nothing else, so a fresh clone does not have it.
  await mkdir(path.join(SITE, "src", "assets"), { recursive: true });
  await cp(path.join(ROOT, "media", "icon.svg"), path.join(PUBLIC, "favicon.svg"));
  await cp(path.join(ROOT, "media", "icon.svg"), path.join(SITE, "src", "assets", "logo.svg"));

  // Generated directories are removed first so a renamed source file does not
  // leave an orphaned page behind. contribute/ also holds an authored page, so
  // only its generated members are removed.
  for (const directory of ["guides", "reference"]) {
    await rm(path.join(CONTENT, directory), { recursive: true, force: true });
  }
  for (const page of PAGES.filter((p) => p.out.startsWith("contribute/"))) {
    await rm(path.join(CONTENT, page.out), { force: true });
  }

  for (const page of pages) {
    const markdown = await readFile(path.join(ROOT, page.source), "utf8");
    const { body, summary } = transform(markdown, page);
    const destination = path.join(CONTENT, page.out);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, frontmatter(page, summary) + body);
  }

  console.log(
    `sync-docs: ${pages.length} pages, ${publicFiles.size} public files and the logo written (base ${BASE || "/"})`,
  );
}

await main();

<!-- kit: governance v0.1.0 -->
# 0003 — The repository is bash-365/label-studio

- **Status:** proposed
- **Date:** 2026-12-03
- **Proposed by:** Claude Code (agent), at the maintainer's request
- **Ratified by:**
- **Affects:** constitution title; no section, PRD requirement or feature id
- **Supersedes:** none
- **Related:** [ADR 0002](../adr/0002-esbuild-vitest-toolchain.md); [docs/RELEASING.md](../RELEASING.md)

## Context

On 2026-12-03 the maintainer transferred the repository from `bamr87/zpl-viewer` to the bash-365 organization as `bash-365/label-studio`, keeping the product name Label Studio. The extension's identity follows: it is now `bash-365.label-studio` (publisher `bash-365`, package `label-studio`), so it can be published under the organization's Marketplace and Open VSX publisher beside the CSV Grid Editor. The constitution's title still names the old repository.

## Amendment

Change the constitution's title from:

> # zpl-viewer — Constitution

to:

> # label-studio — Constitution

No rule changes. The missions in §1 already speak of Label Studio, and the `labelStudio.*` command and settings namespace in §2, with its `zplViewer.*` aliases, is unchanged.

## Consequences

The title matches the repository. In the same pull request, `AGENTS.md`, `CLAUDE.md`, the PRD title, the feature index's `repo:`, `SECURITY.md` and the docs indexes stop calling the repository `zpl-viewer`. Historical records keep the old name as they were written: amendments 0001 and 0002, `CHANGELOG.md`, the `zpl-viewer-v*` release tags and the evidence bundles under `test/evidence/`.

# Releasing

> How a version of Label Studio is cut, packaged and published: release-please, the `.vsix` on each GitHub Release, and the Visual Studio Marketplace and Open VSX under the `bash-365` publisher.

## How a release happens

Releases are driven by [release-please](https://github.com/googleapis/release-please) from Conventional Commit titles. Nobody edits `CHANGELOG.md` or the version in `package.json` by hand.

1. Every pull request merges to `main` as one squash commit whose subject is the PR title: `feat: …`, `fix: …`, `refactor: …` and so on.
2. `.github/workflows/release.yml` runs on each push to `main` and keeps one open release PR up to date, with the next version and the changelog entries those titles produce. A `fix` bumps the patch number and a `feat` the minor number. A breaking change, marked `feat!:` or with a `BREAKING CHANGE:` footer, bumps the major number.
3. Merging the release PR tags the commit, creates the GitHub Release, and runs the `package` job.
4. The `package` job builds, packages the extension with `vsce`, attaches `label-studio-<version>.vsix` to the release, and then publishes it to each registry that has a token (see below).

The release PR can only be opened with a `RELEASE_PLEASE_TOKEN` secret (a fine-grained token with contents and pull-requests write) or with Actions allowed to create pull requests in the repository settings. Without either, the workflow skips with a warning rather than failing.

`release-please-config.json` carries a `bootstrap-sha`. The extension was called `zpl-viewer` until 0.4.0, and release-please names its tags after the package (`zpl-viewer-v0.4.0`). The `bootstrap-sha` points at the 0.4.0 release commit, so the first `label-studio` release starts its changelog there instead of at the beginning of history. It is ignored once a `label-studio-v*` release exists, and can be deleted after that.

## Registries

The extension is published as `bash-365.label-studio`. The publisher and name together are the Marketplace identifier: publishing under a different publisher creates a separate listing rather than updating this one.

| Registry | Secret | Without the secret |
| --- | --- | --- |
| [Visual Studio Marketplace](https://marketplace.visualstudio.com/manage/publishers/bash-365) | `VSCE_PAT` | The step is skipped; the release still succeeds with the `.vsix` attached. |
| [Open VSX](https://open-vsx.org/) (VSCodium, Gitpod) | `OVSX_PAT` | The step is skipped. |

The secrets can be repository secrets (**Settings > Secrets and variables > Actions**) or bash-365 organization secrets shared with this repository; the workflow reads either the same way. It hands each token only to the one step that publishes with it.

### Creating the tokens

- **`VSCE_PAT`** is an Azure DevOps Personal Access Token. Create it at <https://dev.azure.com> under *User settings > Personal access tokens*, with *Organization: All accessible organizations* and the custom scope *Marketplace > Manage*. It must belong to a user with rights on the `bash-365` publisher.
- **`OVSX_PAT`** is an Open VSX access token, from *Settings > Access Tokens* on open-vsx.org after signing in with GitHub, for an account that is a member of the `bash-365` namespace. The namespace already exists and is verified, because the CSV Grid Editor publishes there.

## Packaging and publishing by hand

The same steps run locally, for a first publish or when the workflow cannot. Tokens go in a git-ignored `.env` made from `.env.example`. A `.env` at the repository root would be packaged into the VSIX by default, which is why `.vscodeignore` excludes it.

```bash
cp .env.example .env         # then fill in VSCE_PAT, and OVSX_PAT for Open VSX
npm run publish:check        # prints the identifier, the version and each token masked; publishes nothing
npm run package:vsix         # build and write label-studio-<version>.vsix
npx @vscode/vsce ls --no-dependencies   # what the package contains
npm run publish:extension    # Visual Studio Marketplace (packages first if the .vsix is missing)
npm run publish:openvsx      # Open VSX only
```

Values already in the environment take precedence over `.env`, so CI secrets are never shadowed by a stale local file. `scripts/publish.mjs` passes the tokens to `vsce` and `ovsx` through the environment and never on the command line. It refuses to run if `VSCE_PUBLISHER` names a publisher other than the one in `package.json`.

Publish the version the release PR produced. Never publish a version that has no GitHub Release.

## Checking a package

The package should contain `package.json`, `README.md`, `CHANGELOG.md`, `LICENSE`, `media/` (the icons), `syntaxes/`, `snippets/`, the two `language-configuration*.json` files and `out/` without source maps. Sources, tests, samples, docs and the site are excluded by `.vscodeignore`.

Install it and try it before publishing by hand:

```bash
code --install-extension label-studio-<version>.vsix
```

Open `samples/shipping.zpl`, open the preview with `Ctrl+K V`, export it as PDF, and run *Label: Deploy Label (dry run)*. The preview is the check that matters most, because it is the one surface that loads the webview bundle and its Content-Security-Policy. Uninstall with `code --uninstall-extension bash-365.label-studio`.

## After publishing

The Marketplace takes a few minutes to show a new version. Check that the listing renders: images in `README.md` must be absolute HTTPS URLs, because the Marketplace does not resolve relative paths.

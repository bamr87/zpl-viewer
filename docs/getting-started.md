# Getting started

> Install Label Studio from a release `.vsix`, open a ZPL II or EPL2 label, preview it beside its source, start a new one from a template, and find every action without knowing its name.

## Install

Label Studio is not on the Visual Studio Marketplace or Open VSX yet; a Marketplace listing is coming. Until then, every [GitHub Release](https://github.com/bash-365/label-studio/releases) carries the packaged extension as a `.vsix` file.

1. Download `label-studio-<version>.vsix` from the assets of the [latest release](https://github.com/bash-365/label-studio/releases).
2. In VS Code, run **Extensions: Install from VSIX…** from the Command Palette (or open the Extensions view, then its `⋯` menu, then **Install from VSIX…**) and pick the file.

From a terminal, the same thing is:

```bash
code --install-extension label-studio-<version>.vsix
```

It needs VS Code 1.90 or later and nothing else: the parser, renderer, barcode encoder and PDF writer all ship inside the extension, so there is no runtime, service or binary to install. To update, install the newer `.vsix` the same way; it replaces the old version. The extension's identifier is `bash-365.label-studio`.

Releases up to 0.4.0 were published as `zpl-viewer-<version>.vsix`, under the identifier `zpl-viewer.zpl-viewer`. VS Code treats the two identities as different extensions, so if you installed one of those builds, uninstall it first with `code --uninstall-extension zpl-viewer.zpl-viewer`. Your `labelStudio.*` settings carry over unchanged.

## Open a label

Label Studio activates when you open a file in one of its two printer languages:

| Language | File extensions |
| --- | --- |
| ZPL II | `.zpl`, `.zpl2`, `.prn`, `.lbl` |
| EPL2 | `.epl`, `.epl2` |

A `.prn` or `.lbl` file opens in ZPL mode. If one actually holds EPL2, click the language name at the right of the status bar (or run **Change Language Mode**) and pick **EPL**; the preview, diagnostics and every command then treat it as EPL2.

As soon as a label is open you get syntax highlighting, hover documentation for each command, completion, an outline of the label's structure, folding, a formatter, snippets, and diagnostics in the Problems panel as you type. The [samples](../samples/) folder in the repository is a good first thing to open.

## Preview it

Press `Ctrl+K V` (`Cmd+K V` on macOS), or run **Label: Open Label Preview to the Side**. The label is drawn on a canvas next to its source and redrawn as you type. Every `^XA … ^XZ` block in a ZPL file, or every EPL format ending in `P`, is one label; the preview pages through them.

The [Preview and export](preview-and-export.md) guide covers paging, zoom, and saving labels as PNG, PDF or SVG.

## Start from a template

Run **Label: New Label from Template**, or pick **New Label from Template** under **File → New File…**, or click a template in the **Templates** view. The template opens as a new, unsaved document.

| Template | Language | Stock |
| --- | --- | --- |
| Shipping label | ZPL II | 4 × 6 in |
| Product label | ZPL II | 4 × 2 in |
| Asset tag | ZPL II | 2 × 1 in |
| Shelf/retail label | ZPL II | 2 × 1 in |
| GS1 carton label | ZPL II | 4 × 6 in |
| EPL basic label | EPL2 | 4 × 2 in |
| EPL shipping label | EPL2 | 4 × 6 in |

Every template has data fields. Choose **Fill with sample data** for a label that previews straight away, or **Keep {{placeholders}}** for a template you will [merge with a data source](data-merge.md).

Snippets cover the pieces: in a ZPL file type `label`, `field`, `code128`, `qrcode`, `datamatrix`, `box`, `hline`, `textblock` or `shipping`; in an EPL file, `label`, `text`, `barcode`, `qr`, `datamatrix`, `box`, `line` or `shipping`. **Label: Insert Label Snippet** inserts a minimal label skeleton in the document's own language.

## Find every action

Nothing needs the Command Palette, though every command is there under the `Label:` prefix.

- **The Label Studio activity bar view** has five sections: **Actions** (every command, grouped), **Labels** (the workspace's label files by language), **Data sources**, **Printers** and **Templates**. Right-click an item for the actions that apply to it.
- **The status bar** shows the label's language when a label editor is active. Hover it for the stock size and density in use; click it for the full action list.
- **`Ctrl+K L`** (`Cmd+K L`) in a label editor runs **Label: Label Actions…**, the same list as a quick pick.
- **The editor title bar** has Preview and Analyze buttons and a **Label Studio** submenu; the editor's right-click menu and the Explorer's right-click menu have the same submenu.

A command acts on the label you invoked it on: the file you right-clicked, the editor you are in, or the label whose preview you are looking at.

## Match your printer

Two settings decide how a label is laid out, and both should match the printer you will print on:

- `labelStudio.renderer.density`: the print density, `6dpmm`, `8dpmm` (the default, 203 dpi), `12dpmm` or `24dpmm`. **Label: Set Print Density** picks one.
- `labelStudio.label.widthInches` and `labelStudio.label.heightInches`: the stock size, 4 × 6 in by default. **Label: Set Label Size** offers the common sizes or a custom one.

Both commands write to the workspace settings, so everyone working on the repository sees labels the same way. A label that declares its own size wins over the settings: `^PW` and `^LL` in ZPL, `q` and `Q` in EPL2. The full list is on the [settings reference](reference/settings.md).

## Coming from ZPL Viewer

Label Studio was called ZPL Viewer before it spoke more than one printer language, and nothing you set up then breaks:

- Settings moved from `zplViewer.*` to `labelStudio.*`. A `zplViewer.*` key you set explicitly is still honoured until you rename it.
- The old command identifiers (`zplViewer.preview`, `zplViewer.previewToSide`, `zplViewer.refreshPreview`, `zplViewer.exportPng`, `zplViewer.exportPdf`, `zplViewer.formatDocument`, `zplViewer.validate` and `zplViewer.insertTemplate`) still run their `labelStudio.*` replacements, so existing keybindings and tasks keep working.

## Where next

- [Preview and export](preview-and-export.md): paging, zoom, PNG, PDF and SVG.
- [Barcodes](barcodes.md): 24 symbologies, the Barcode Studio and payload checks.
- [Data merge](data-merge.md): `{{placeholder}}` templates over CSV, TSV, JSON and JSONL.
- [Analysis and validation](analysis.md): the report and the lint rules.
- [Import artwork and captures](import.md): PNG and BMP logos, raw printer captures.
- [Deploy to a printer](deploy.md): raw TCP, a device path or a spool folder.
- [Troubleshooting](troubleshooting.md), when something does not look right.

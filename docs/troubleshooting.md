# Troubleshooting

> Common problems with the preview, barcodes, label size, data merge, image import and deployment, and how to fix each one.

## The preview says "No renderable labels found"

The document has no complete label in it. A ZPL label runs from `^XA` to `^XZ`; an EPL2 label ends with a `P` command. The Problems panel shows the same thing as `label.no-pages`. If the file is EPL2 but opened as ZPL (common with `.prn` and `.lbl` files), see the next entry.

## A `.prn` or `.lbl` file is treated as the wrong language

Both extensions open in ZPL mode. For an EPL2 file, click the language name in the status bar (or run **Change Language Mode**) and choose **EPL**. A file you bring in with **Label: Import Printer Capture** has its language detected from the content instead.

## The preview never finishes loading

The preview is a webview running a bundled script. If it has not reported ready after five seconds, Label Studio writes a line saying so to the *Label Studio* output channel and opens it. The usual causes are a damaged installation, fixed by installing the `.vsix` again, or a VS Code older than 1.90.

## A barcode shows "barcode error" instead of bars

Its data cannot be encoded by that symbology. The Problems panel has the reason, under a `barcode.*` rule such as `barcode.charset` (a character the symbology does not allow) or `barcode.length`. The [barcodes guide](barcodes.md) lists what each symbology accepts.

## The label is the wrong size, or fields are cut off

Label Studio draws on the stock size and density from settings: `labelStudio.label.widthInches` × `labelStudio.label.heightInches` (4 × 6 in by default) at `labelStudio.renderer.density` (8 dpmm by default). Set them to match your printer with **Label: Set Label Size** and **Label: Set Print Density**. A label that declares its own size (`^PW` and `^LL` in ZPL, `q` and `Q` in EPL2) uses that instead, so check those commands too. Fields that leave the label are reported as `layout.clipped` or `layout.out-of-bounds`.

A design made for 203 dpi (8 dpmm) printed at 300 dpi (12 dpmm) comes out two-thirds the size, because ZPL and EPL positions are in printer dots.

## Text looks different on the real label

The built-in printer fonts (ZPL fonts A to H, EPL fonts 1 to 5) are bitmaps inside the printer. The preview draws a sans-serif at the same cell size, which is close but not identical, so leave a little room around text that has to fit exactly.

## The PNG export asks which label to export

A PNG holds one label. With the preview open, the export takes the label it is showing; without it, a file of several labels asks which one. **Label: Export Labels as PDF** and **Label: Export Label as SVG (vector)** export every label.

## Merged labels have blank fields

A placeholder did not find a column. Run **Label: Check Data Mapping** with the same data source: it lists every unresolved placeholder and every column nothing used. Matching ignores case and punctuation (`{{product name}}` and `{{PRODUCT_NAME}}` both find `Product Name`), but not spelling. An unknown filter name is listed there too; it leaves the value unchanged. See [Data merge](data-merge.md).

## Only some rows were merged

A single merge expands at most `labelStudio.merge.maxRows` rows, 500 by default; the notification says when the data had more. Raise the setting (up to 100,000) if you really need more labels in one document.

## An imported logo is solid black, or too faint

The threshold decides which pixels print. Lower `labelStudio.import.threshold` for a logo that comes out too heavy, raise it for one that is too faint, and set `labelStudio.import.invert` for light artwork meant to print on a dark field. For photographs, set `labelStudio.import.dither` to `floyd-steinberg`. Turn on `labelStudio.import.trim` to drop blank margins. See [Import artwork and captures](import.md).

## Deploy times out or fails to connect

Check the printer's `host` and `port` (raw printing is port 9100 on almost every printer) and that this machine can reach it. A printer that is slow to accept a connection may need a longer `labelStudio.deploy.timeoutMs` (10,000 ms by default). Every attempt and its error is in the *Label Studio: Deploy* output channel (**Label: Show Deployment Log**). **Label: Deploy Label (dry run)** shows the exact payload without connecting, which separates a label problem from a network one.

For a `file` printer, the account running VS Code needs permission to write to the device; on Linux, `/dev/usb/lp0` usually belongs to the `lp` group.

## Deploy asks for confirmation every time

That is deliberate when the printer comes from the workspace's settings: a printer a repository defines always asks before it sends. For a printer in your own user settings, `labelStudio.deploy.confirmBeforeSend` (in your user settings, not the workspace's) turns the confirmation off.

## The workspace's printers are missing

In Restricted Mode, `labelStudio.printers` comes only from your user settings. Trust the workspace (**Workspaces: Manage Workspace Trust**) if you mean to use the printers it defines.

## Settings named `zplViewer.*`

They are from Label Studio's earlier name, ZPL Viewer, and still work when set explicitly. Rename them to `labelStudio.*` when convenient; the [settings reference](reference/settings.md) lists both.

## Still stuck

[Open an issue](https://github.com/bash-365/label-studio/issues) with the label (or the smallest part of it that shows the problem), what you expected, and what you see. Never include a label that carries real customer data.

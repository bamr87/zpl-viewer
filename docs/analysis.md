# Analysis and validation

> The diagnostics Label Studio runs as you type, every rule they report with its id, the settings that switch each group off, and the analysis report: label geometry, ink coverage, a barcode inventory and every finding in one Markdown document.

## Diagnostics as you type

Every open label is checked continuously, and findings appear as squiggles in the editor and in the Problems panel. Two kinds of check run together:

- **Syntax**, in the document's own language: will the printer parse this?
- **Lint rules** on the parsed label, shared by both languages: will the label that comes out fit on the stock and scan?

**Label: Validate Label** re-runs both on demand and says how many findings there are. The Problems panel filters by text, so typing a rule id such as `layout.clipped` there finds every instance.

## Syntax checks

ZPL II:

- an unknown command (the label still renders without it);
- `^XA` nested inside another label, `^XZ` without a matching `^XA`, or a label never closed with `^XZ`;
- a `^FD` field not terminated with `^FS` before the label ends;
- too few or too many parameters for a command;
- a graphic too large to preview, which is skipped rather than allowed to exhaust memory.

EPL2:

| Rule | Catches |
| --- | --- |
| `epl.unknown-command` | A command EPL2 does not have. |
| `epl.missing-data` | A text or barcode command without its quoted data. |
| `epl.unterminated-string` | A quoted string that never closes. |
| `epl.parameter-count` | Fewer parameters than the command needs. |
| `epl.missing-clear` | A format that does not start with `N`, so the previous label stays in the image buffer and prints again. |
| `epl.missing-print` | A format with no `P` command, so the printer never prints it. |

## Lint rules

These run on the parsed label, so they apply to ZPL and EPL alike.

| Rule | Severity | Catches |
| --- | --- | --- |
| `label.no-pages` | Warning | Text with no complete label in it: no `^XA … ^XZ`, or no EPL format ending in `P`. |
| `layout.negative-origin` | Warning | A field placed at a negative coordinate, which the printer clips. |
| `layout.out-of-bounds` | Error | A field that starts outside the label, so none of it prints. |
| `layout.clipped` | Warning | A field that starts on the label but runs past its edge. |
| `text.empty` | Information | A text field with no data. |
| `barcode.*` | Mixed | Barcode payload and scannability problems; see the [barcodes guide](barcodes.md#what-the-editor-checks). |

The label's size for these checks is the stock size from `labelStudio.label.widthInches` and `labelStudio.label.heightInches` at `labelStudio.renderer.density`, unless the label sets its own with `^PW` and `^LL` (ZPL) or `q` and `Q` (EPL2).

## Switching checks off

| Setting | Default | Controls |
| --- | --- | --- |
| `labelStudio.validation.enable` | `true` | Every diagnostic, syntax and lint. |
| `labelStudio.validation.barcodeData` | `true` | Barcode payload rules: character set, length, check digit, GS1 syntax. |
| `labelStudio.validation.bounds` | `true` | `layout.negative-origin`, `layout.out-of-bounds` and `layout.clipped`. |
| `labelStudio.validation.scannability` | `true` | Narrow bars, short bars and quiet zones. |

Changing any of them re-checks every open label.

## The analysis report

**Label: Analyze Label (metrics + findings)** opens a Markdown report beside the label. Run it from the Command Palette, from the Analyze button in the editor title bar, or from the icon on a file in the **Labels** view. The report has:

- **A summary**: the language, print density, number of labels, drawing operations and barcodes, the source size in bytes, and the findings by severity.
- **One section per label**: its size in dots and inches; what it contains; the bounding box of its content; the estimated ink coverage, rated light (under 10 %), typical, heavy (30 % or more) or very heavy (60 % or more, where print speed drops and the print head wears faster); and the fonts it uses. A note flags fields that fall outside the printable area.
- **A barcode table** per label: each symbology, its data, its position and its validation status.
- **Findings**: every diagnostic, grouped by severity, with its rule id.
- **Interpreter warnings**: anything the parser had to approximate or skip.

The report is an ordinary Markdown document: read it in VS Code's Markdown preview, save it next to the label, or paste it into a ticket.

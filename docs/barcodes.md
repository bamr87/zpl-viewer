# Barcodes

> The 24 symbologies Label Studio renders, validates and writes, the Barcode Studio that builds a field interactively, and the payload and scannability checks that catch an unreadable code before a roll of labels is printed.

## Supported symbologies

Every symbology is drawn by [bwip-js](https://github.com/metafloor/bwip-js), checked against its own rules, and written as the matching command of the target language. The catalogue lives in one place in the source (`src/barcode/symbologies.ts`), and the parser, the emitters, the preview, the linter and the Barcode Studio all read it.

| Symbology | Family | ZPL II | EPL2 | Accepts |
| --- | --- | --- | --- | --- |
| Code 128 | Linear | `^BC` | `B` type `3` | Any ASCII; subsets chosen automatically |
| GS1-128 (UCC/EAN-128) | Linear | — | `B` type `2` | ASCII with GS1 application identifiers in parentheses |
| Code 39 | Linear | `^B3` (also `^BL`) | `B` type `0` | `0-9`, `A-Z`, space and `- . $ / + %` |
| Code 93 | Linear | `^BA` | `B` type `1` | `0-9`, `A-Z`, space and `- . $ / + %` |
| Code 11 | Linear | `^B1` | — | Digits and hyphen |
| Codabar | Linear | `^BK` | `B` type `K` | Start/stop `A-D` around digits and `- $ : / . +` |
| Interleaved 2 of 5 | Linear | `^B2` | `B` type `J` | Digits |
| Industrial / Standard 2 of 5 | Linear | `^BI` (also `^BJ`) | — | Digits |
| ITF-14 | Linear | — | — | 13 or 14 digits |
| MSI Plessey | Linear | `^BM` | `B` type `M` | Digits |
| Plessey | Linear | `^BP` | `B` type `N` | Hexadecimal digits |
| EAN-13 | Linear | `^BE` | `B` type `8` | 12 or 13 digits |
| EAN-8 | Linear | `^B8` | `B` type `9` | 7 or 8 digits |
| UPC-A | Linear | `^BU` | `B` type `UA0` | 11 or 12 digits |
| UPC-E | Linear | `^B9` | `B` type `UE0` | 6, 7 or 8 digits |
| GS1 DataBar | Linear | `^BR` | — | 13 or 14 digits |
| POSTNET | Postal | `^BZ` | `B` type `P` | 5, 6, 9, 10, 11 or 12 digits |
| PLANET | Postal | `^B5` | — | 11 to 14 digits |
| QR Code | 2-D | `^BQ` | `b` type `Q` | Any text, up to 4,296 characters |
| Data Matrix | 2-D | `^BX` | `b` type `D` | Any text, up to 2,335 characters |
| PDF417 | 2-D | `^B7` | `b` type `P` | Any text |
| MicroPDF417 | 2-D | `^BF` | — | Any text |
| Aztec Code | 2-D | `^BO` | `b` type `A` | Any text |
| MaxiCode | 2-D | `^BD` | `b` type `M` | A structured carrier message |

A dash means the language has no command for that symbology. **Label: Insert Barcode Field** only offers what the document's language can express, and [converting](preview-and-export.md#convert-between-zpl-and-epl) a label to a language that lacks one reports the dropped field instead of losing it silently.

## Check digits

For the fixed-length codes (EAN, UPC, ITF-14, GS1 DataBar, POSTNET and PLANET) the longest accepted length includes the check digit, and any shorter accepted length leaves it to the printer.

- Give the shorter form and the check digit is computed for you: the preview draws the complete code, and an information note says which digit the printer will append.
- Give the full form and the last digit is verified; a wrong one is an error that names the digit it should be.

Code 128, Code 93, QR Code and the other 2-D codes carry their own internal error checking, which the encoder computes.

## Barcode Studio

**Label: Open Barcode Studio** builds one field interactively:

1. Pick a **barcode type** and type the **data**. If a label editor is active, the studio starts in its language, and any text you had selected becomes the data.
2. Adjust the narrow bar (module) width and bar height for linear codes, or the magnification and error correction level (`L`, `M`, `Q` or `H`) for 2-D codes, and whether the human-readable text is shown.
3. Watch the preview and the issue list update as you go; the issues are the same payload checks the editor runs.
4. Choose **Insert as** ZPL or EPL2, then **Insert into label**, **Copy snippet** or **Export PNG**.

**Insert into label** puts the field at the cursor of the active text editor; when there is none, the field is copied to the clipboard instead and a notification says so.

## Insert a field from the editor

**Label: Insert Barcode Field** is the keyboard-only route: pick a symbology from a list filtered to the document's language, type the data (the input box rejects data the symbology cannot encode, and starts from a valid example), and the field is inserted at the cursor. It is placed at `50,50` with a 2-dot module, an 80-dot bar height and human-readable text; adjust the numbers afterwards.

## What the editor checks

Each barcode's data is checked as you type, and the findings appear in the Problems panel with a stable rule id you can search for:

| Rule | Catches |
| --- | --- |
| `barcode.charset` | A character the symbology cannot encode, named in the message. |
| `barcode.length`, `barcode.capacity` | Too few or too many characters, or a length the symbology does not accept. |
| `barcode.check-digit` | A wrong check digit, or (as a note) the digit the printer will append. |
| `barcode.odd-length` | An odd number of digits for an interleaved code, which the printer pads with a leading zero. |
| `barcode.gs1-syntax` | Unbalanced parentheses around GS1 application identifiers. |
| `barcode.empty-data` | A barcode field with no data. |
| `barcode.module-width` | A narrow bar under 2 dots, or a 2-D magnification of 1, which most scanners cannot resolve. |
| `barcode.bar-height` | A linear symbol whose bars are shorter than 15 % of its width. |
| `barcode.quiet-zone` | A linear symbol that starts closer to the left edge of the label than ten narrow bars. |

`labelStudio.validation.barcodeData` switches the payload rules (the first six) off, and `labelStudio.validation.scannability` the last three; both are on by default. The [analysis guide](analysis.md) covers the full rule set and the report that lists every barcode on a label with its status.

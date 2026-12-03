# Preview and export

> How the live preview draws ZPL II and EPL2 labels, how to page and zoom through a file of many labels, and how to save them as PNG, multi-page PDF or vector SVG.

## Open the preview

| Way in | What it does |
| --- | --- |
| `Ctrl+K V` (`Cmd+K V`), or **Label: Open Label Preview to the Side** | Opens the preview in the editor group beside the source. |
| **Label: Open Label Preview** | Opens it in the current editor group. |
| The preview button in the editor title bar | The same as `Ctrl+K V`. |
| The preview icon on a file in the **Labels** view | Previews that file without opening it first. |

Each label document gets its own preview panel, titled `Preview: <file name>`. Opening the preview again for the same document brings its panel forward rather than opening a second one, and closing the document closes its preview.

## What it draws

The preview parses the document offline into a list of drawing operations (text, boxes, lines, diagonals, circles, ellipses, barcodes and graphics) and paints them on a canvas. Barcodes are encoded by [bwip-js](https://github.com/metafloor/bwip-js), the same encoder the PNG, PDF and SVG exports use.

- **One label per format.** Every `^XA … ^XZ` block in a ZPL file is a label; in EPL2, a format runs from `N` to `P`.
- **Every ZPL graphic encoding**: plain ASCII hex, Zebra's compressed hex, `:B64:` and `:Z64:`. Graphics downloaded with `~DG` or `~DY` persist across the labels in a file, as they do in printer memory, and are drawn by `^XG` (with magnification) or `^IM`.
- **Fonts are approximated.** ZPL fonts A to H and EPL fonts 1 to 5 are bitmaps built into the printer, so the preview draws a sans-serif at the requested cell size: close to a real print, not pixel-identical. Scalable fonts (`^A0`, `^A@`) keep their natural proportions.
- **Problems do not blank the label.** An unknown command is reported in the Problems panel and the rest of the label still renders. A graphic whose CRC or declared length disagrees with its data renders as far as it decodes, with a warning in the preview's status line: a partial logo beats a blank label when you are reading a capture. A barcode that cannot encode is drawn as `barcode error: …` where the barcode would be, so the failure is visible on the label itself.

The status line at the top of the preview shows the number of drawing operations, the label size in dots and the zoom, or the first interpreter warning when there is one.

## Stock size and density

The label is drawn at `labelStudio.renderer.density` (default `8dpmm`, 203 dpi) on stock `labelStudio.label.widthInches` × `labelStudio.label.heightInches` (default 4 × 6 in). A label that sets its own size wins: `^PW` (print width) and `^LL` (label length) in ZPL, `q` and `Q` in EPL2. Changing any Label Studio setting re-renders every open preview.

## Live refresh

The preview follows the document as you type, waiting `labelStudio.preview.autoRefreshDelay` milliseconds (400 by default) after the last keystroke. Turn `labelStudio.preview.autoRefresh` off to redraw only on demand: press **Refresh** in the preview's toolbar, or run **Label: Refresh Preview**.

## Page and zoom

The toolbar's `◀` and `▶` move between labels, and the zoom buttons scale the drawing. With the preview focused:

| Keys | Action |
| --- | --- |
| `PageDown` or `Alt+→` | Next label |
| `PageUp` or `Alt+←` | Previous label |
| `Ctrl` + `+` / `Ctrl` + `-` (`Cmd` on macOS) | Zoom in / out |
| `Ctrl+0` (`Cmd+0`) | Reset the zoom |

The label you are on and the zoom survive edits, settings changes and the Refresh button, so fixing a field on label 37 does not throw you back to label 1. A newly opened preview starts at `labelStudio.preview.initialZoom` (2 by default: two screen pixels per dot).

## Export

| Command | Writes | Notes |
| --- | --- | --- |
| **Label: Export Label as PNG** | One label as an image, one pixel per printer dot. | The label the preview is showing. With no preview open and several labels in the file, you pick which one. |
| **Label: Export Labels as PDF** | Every label, one page each. | Each page is exactly the label's size, so it prints 1:1 on the stock. |
| **Label: Export Label as SVG (vector)** | Every label as vector SVG. | One file for a single label; for several, one file per label with `-1`, `-2`, … added to the name you chose. |

The preview's **PNG**, **PDF** and **SVG** buttons run the same commands. PNG and PDF are drawn by the preview itself, so exporting with no preview open opens one beside the editor and leaves it there. SVG needs no preview: it is generated directly from the parsed label, its barcodes come from the same encoder as the preview's, and its graphics become runs of rectangles rather than an embedded bitmap, so the file stays sharp at any size and diffs as text.

## Convert between ZPL and EPL

**Label: Convert Label to Another Printer Language** re-expresses the label in the other language and opens the result beside the original. Both languages parse into one shared representation, so conversion works on what the label draws rather than on its text.

Conversion is lossy in places: EPL2 has no circle, ellipse or diagonal line and only five bitmap font sizes, and ZPL has no fixed font ladder. Every approximation is reported; choose **Show details** on the notification for the list. The same conversion runs automatically when you [deploy](deploy.md) a label to a printer that speaks the other language.

## Format the source

**Label: Format Label Document**, or VS Code's own **Format Document** (`Shift+Alt+F`), tidies a label in place. In ZPL it puts each command on its own line (`labelStudio.format.oneCommandPerLine`) and upper-cases command names (`labelStudio.format.uppercaseCommands`), both on by default. EPL2 command letters are case-sensitive, so only the layout of an EPL label is normalised.

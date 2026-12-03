# Import artwork and captures

> Bring a PNG or BMP logo into a label as a printable graphic field, with control over threshold, dithering, size, trimming and rotation, and turn a raw printer capture into clean, editable labels.

## Artwork

**Label: Import Image as Label Graphic** converts an image into the monochrome graphic a thermal printer burns: `^GF` in ZPL, `GW` in EPL2. Run it from the Command Palette, the **Actions** view, or the right-click menu of a `.png` or `.bmp` file in the Explorer, then choose the image.

- With a label editor active, the graphic field is inserted at the cursor, in that label's language, placed at `20,20`.
- Without one, a new ZPL label containing just the graphic opens, ready to copy from.

A notification reports the result, for example *Imported a 640x480 PNG as a 600x450 dot graphic (12% ink)*, followed by anything you should know: the image was scaled down, its margins were trimmed, or it covers so much of its area in ink that inverting it or raising the threshold might print better.

Readable formats:

- **PNG** at any bit depth: greyscale, RGB, palette or with alpha, interlaced or not. Transparent pixels count as white paper.
- **BMP** at 1, 4, 8, 16, 24 or 32 bits per pixel, RLE-compressed or not, stored top-down or bottom-up.

The file's type is identified from its content, not its extension.

## Conversion settings

| Setting | Default | Effect |
| --- | --- | --- |
| `labelStudio.import.threshold` | `128` | Luminance (1 to 254) below which a pixel becomes a printed dot. Raise it to print more, lower it to print less. |
| `labelStudio.import.dither` | `none` | `none` for logos, line art and text; `floyd-steinberg` for photographs, trading crisp edges for tone. |
| `labelStudio.import.maxWidthDots` | `600` | Wider images are scaled down to this many dots, averaging pixels so hairlines survive. 600 dots is 3 in at 8 dpmm. |
| `labelStudio.import.invert` | `false` | Swap black and white, for a light logo meant to print on a dark field. |
| `labelStudio.import.trim` | `false` | Crop blank margins so the graphic starts where the ink does. |
| `labelStudio.import.rotate` | `0` | Rotate the artwork clockwise by `90`, `180` or `270` degrees. |

The ZPL field is written as ASCII hex with Zebra's run-length compression, which is routinely an order of magnitude smaller than plain hex for a logo, and matters on a serial link. The preview decodes every graphic encoding ZPL uses (plain and compressed hex, `:B64:` and `:Z64:`), so a graphic pasted from elsewhere renders too.

## Printer captures

A spool file, a port capture or a `.prn` dump from a working system is the most accurate description of a label in production, but it usually arrives as one long line with control characters, a driver preamble and dozens of labels run together. **Label: Import Printer Capture** (also on the **Labels** view's title bar) turns one into a readable document:

1. Choose the capture: a `.prn`, `.txt`, `.spl`, `.bin` or `.lbl` file.
2. Control characters a printer treats as flow control or padding are removed, and line endings are normalised.
3. The language is detected from the content.
4. The stream is split into labels: each `^XA … ^XZ` block in ZPL, or each run of lines ending in a `P` command in EPL2.
5. Each label is run through the language's formatter, and the labels open as one new document, separated by blank lines.

The notification says how many labels were found and how many control characters were removed. A capture with no complete label in it is imported as it is, with a warning, so nothing is lost. From there, the captured labels preview, analyse, merge and deploy like any other; [convert](preview-and-export.md#convert-between-zpl-and-epl) one to move it to a printer that speaks the other language.

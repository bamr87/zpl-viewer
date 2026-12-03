# Data merge

> Turn any label into a template with `{{placeholders}}`, merge it against a CSV, TSV, JSON or JSONL file to get one label per row, transform values with filters, and check the mapping before printing a thousand blanks.

## Write a template

Any ZPL or EPL label becomes a template the moment it contains a placeholder: a field name in double braces, `{{name}}`. Put placeholders wherever data belongs, inside `^FD` text and barcode fields in ZPL, or inside the quoted data of an EPL command. The repository's [`samples/product-template.zpl`](../samples/product-template.zpl) is one, written for [`samples/products.csv`](../samples/products.csv):

```zpl
^XA
^PW812
^LL406
^CF0,44
^FO20,20^FD{{name}}^FS
^CF0,24
^FO20,80^FDSKU: {{sku|upper}}^FS
^FO20,112^FDPrice: {{price}}^FS
^FO20,144^FDLocation: {{aisle}}-{{bin|pad:3}}^FS
^FO20,185^BY2,3,80
^BCN,80,Y,N,N
^FD{{sku|upper}}^FS
^FO560,180^BQN,2,5
^FDQA,{{url}}^FS
^XZ
```

The fastest start is a template: **Label: New Label from Template**, then **Keep {{placeholders}}**.

## Data sources

| Format | Extensions | How rows are read |
| --- | --- | --- |
| Delimited text | `.csv`, `.tsv`, `.psv` | The first row is the header. Comma, semicolon, tab or pipe is detected from the file (a `.tsv` is always tab-separated), and quoted fields follow RFC 4180. |
| JSON | `.json` | An array of objects, or an object wrapping one under `rows`, `data`, `records` or `items`. A single object is one row. |
| JSON Lines | `.jsonl`, `.ndjson` | One object per line; a line that is not valid JSON is skipped with a warning. |

Nested JSON objects flatten to dotted names, so `{"location": {"aisle": "C"}}` is the field `location.aisle`, referenced as `{{location.aisle}}`. Every value is treated as text.

The **Data sources** view in the Label Studio sidebar lists every data file in the workspace. Click one, or run **Label: Preview Data Source**, for a summary: each field with its inferred type, how many rows leave it empty and a sample value, followed by the first 25 rows.

## Merge

Open the template and run **Label: Merge Data Into Labels**, then pick the data file. It works from the other side too: right-click a data file in the Explorer or the **Data sources** view and choose **Merge Data Into Labels**, and the label in the active editor is the template. Before anything is written, the merge checks the template:

- A template with no placeholders would produce identical labels; you are asked whether to merge anyway.
- A placeholder with no matching column is listed, with the choice to **Merge anyway** (those fields come out empty), **Show mapping**, or cancel.

The result opens beside the template as a new, unsaved document in the same language, one label per row. It is an ordinary label document: it previews, analyses, exports to PDF and deploys like any other. At most `labelStudio.merge.maxRows` rows (500 by default) are merged in one run, and the notification says when the data had more.

## Field matching

A placeholder finds its column leniently, trying each of these in turn:

1. The exact name: `{{Product Name}}` matches `Product Name`.
2. The same name ignoring case: `{{product name}}`.
3. The name with everything but letters and digits removed, ignoring case: `{{productname}}` and `{{PRODUCT_NAME}}` both find `Product Name`.

## Filters

Follow the field name with `|` and a filter to transform the value; chain as many as you need, applied left to right. `{{sku|upper|left:10}}` is the `sku` column, upper-cased, cut to its first ten characters.

| Filter | Result |
| --- | --- |
| `upper`, `lower` | Upper or lower case. |
| `trim` | Leading and trailing whitespace removed. |
| `title` | Each word capitalised. |
| `digits` | Only the digits kept. |
| `alnum` | Only the ASCII letters and digits kept. |
| `left:n`, `right:n` | The first or last `n` characters. |
| `pad:n` | Padded on the left with zeros to `n` characters (`padleft:n` is the same). |
| `padright:n` | Padded on the right with spaces to `n` characters. |
| `default:value` | `value` when the field is empty. |

An unknown filter leaves the value unchanged rather than failing the merge, and the mapping check lists it so a typo is easy to spot.

## Escaping is automatic

Data is never mistaken for printer commands. In ZPL, a value containing `^`, `~` or `_`, or a line break, is written as `_xx` hex escapes, and `^FH` is added to exactly the fields that received one, so the printer decodes them back. In EPL2, quotes and backslashes are escaped and line breaks become spaces.

## Check the mapping first

**Label: Check Data Mapping** compares a template with a data source without merging, and opens a report beside it:

- how many rows the data has;
- each placeholder and the column it resolved to;
- placeholders with no matching column;
- filters the merge does not know;
- columns no placeholder uses.

Run it before a large merge: a misspelt placeholder otherwise shows up only as a blank field on the printed roll.

## Try it

Open `samples/product-template.zpl` and run **Label: Merge Data Into Labels** with `samples/products.csv`: four labels, one per product, with the SKU upper-cased and the bin number padded to three digits. The fourth row's SKU, `SPR-9,000`, contains a comma inside quotes, which is why the data source is parsed as RFC 4180 rather than split on commas.

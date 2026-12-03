/**
 * The extension's own rendering path, for use in a browser page.
 *
 * Nothing here re-implements the extension. `parseLabel`, `drawPage` and
 * `BwipBarcodeRenderer` are imported from the repository exactly as the VS Code
 * preview webview (`webview/main.ts`) imports them; validation, merge and the
 * format registry come from the same pure layer the extension host uses. That
 * layer (`src/core`, `src/renderer`, `src/barcode`, `src/data`, ...) has no
 * `vscode`, `fs`, `net` or `zlib` import, which is what lets it run here.
 */
import { LABEL_FORMATS, type LabelFormatId } from "../../../src/core/formats";
import { parseLabel, type ParsedLabel } from "../../../src/core/pipeline";
import { validateLabelSource } from "../../../src/core/validate";
import type { LabelDiagnostic } from "../../../src/core/diagnostics";
import { loadDataset } from "../../../src/data/dataset";
import { analyzeMapping, mergeDataset, type MappingReport } from "../../../src/data/merge";
import { templateFields } from "../../../src/data/template";
import { drawPage } from "../../../src/renderer/draw";
import type { LabelPage } from "../../../src/renderer/ir";
import { BwipBarcodeRenderer } from "../../../webview/barcodeAdapter";

export { LABEL_FORMATS, templateFields };
export type { LabelDiagnostic, LabelFormatId, LabelPage, MappingReport, ParsedLabel };

/** Mirrors the extension's render settings and their defaults. */
export interface RenderSettings {
  /** `labelStudio.defaultFormat`: `auto` sniffs the content. */
  format: LabelFormatId | "auto";
  /** `labelStudio.renderer.density`, in dots per millimetre (default 8). */
  dpmm: number;
  /** `labelStudio.label.widthInches` (default 4). */
  widthInches: number;
  /** `labelStudio.label.heightInches` (default 6). */
  heightInches: number;
}

export const DEFAULT_SETTINGS: RenderSettings = {
  format: "auto",
  dpmm: 8,
  widthInches: 4,
  heightInches: 6,
};

/** Default of `labelStudio.merge.maxRows`. */
const MERGE_MAX_ROWS = 500;

export interface MergeOutcome {
  text: string;
  labelCount: number;
  rows: number;
  mapping: MappingReport;
  warnings: string[];
}

export interface Rendered {
  parsed: ParsedLabel;
  diagnostics: LabelDiagnostic[];
  /** The text that was parsed: the source, or the merge output. */
  text: string;
  merge?: MergeOutcome;
}

/** Sample files, copied into public/samples/ by scripts/sync-docs.mjs. */
export function sampleUrl(name: string): string {
  return `${import.meta.env.BASE_URL}samples/${name}`;
}

export async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

/**
 * Expands a `{{placeholder}}` template over a CSV, as **Label: Merge Data Into
 * Labels** does: the same loader, the same mapping check and the same merge,
 * with the same row cap.
 */
export function mergeTemplate(
  template: string,
  csv: string,
  csvName: string,
  format: LabelFormatId,
): MergeOutcome {
  const dataset = loadDataset(csv, csvName);
  const mapping = analyzeMapping(template, dataset);
  const merged = mergeDataset(template, dataset, { format, maxRows: MERGE_MAX_ROWS });
  return {
    text: merged.text,
    labelCount: merged.labelCount,
    rows: dataset.rows.length,
    mapping,
    warnings: [...dataset.warnings, ...merged.warnings],
  };
}

/** Parses and validates a label exactly as the preview and the Problems panel do. */
export function renderSource(
  source: string,
  settings: RenderSettings,
  merge?: { csv: string; name: string },
): Rendered {
  const format = settings.format === "auto" ? undefined : settings.format;
  const options = {
    format,
    dpmm: settings.dpmm,
    widthInches: settings.widthInches,
    heightInches: settings.heightInches,
  };

  let text = source;
  let mergeOutcome: MergeOutcome | undefined;
  if (merge) {
    const detected = parseLabel(source, options).format;
    mergeOutcome = mergeTemplate(source, merge.csv, merge.name, detected);
    text = mergeOutcome.text;
  }

  const parsed = parseLabel(text, options);
  const diagnostics = validateLabelSource(text, { ...options, format: parsed.format });
  return { parsed, diagnostics, text, merge: mergeOutcome };
}

let barcodes: BwipBarcodeRenderer | undefined;

/**
 * Draws one label onto a canvas at `scale` CSS pixels per printer dot, sharp on
 * high-density screens.
 */
export function paintPage(canvas: HTMLCanvasElement, page: LabelPage, scale: number): void {
  barcodes ??= new BwipBarcodeRenderer();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(page.width * scale * ratio));
  canvas.height = Math.max(1, Math.round(page.height * scale * ratio));
  canvas.style.width = `${Math.round(page.width * scale)}px`;
  canvas.style.height = `${Math.round(page.height * scale)}px`;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("This browser gave the page no 2D canvas context.");
  }
  drawPage(context, page, barcodes, { scale: scale * ratio });
}

/** One-based line and column of a character offset, for the problem list. */
export function lineAndColumn(text: string, offset: number): { line: number; column: number } {
  let line = 1;
  let lineStart = 0;
  for (let index = 0; index < offset && index < text.length; index += 1) {
    if (text.charCodeAt(index) === 10) {
      line += 1;
      lineStart = index + 1;
    }
  }
  return { line, column: offset - lineStart + 1 };
}

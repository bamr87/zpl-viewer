/**
 * Renders every `<canvas data-label-sample>` on the page with the extension's
 * own parser and renderer (see ./label.ts). Used by the LabelPreview component,
 * so the labels in the feature tour are drawn live, not screenshots.
 */
import { DEFAULT_SETTINGS, fetchText, paintPage, renderSource, sampleUrl } from "./label";

const cache = new Map<string, Promise<string>>();

function load(file: string): Promise<string> {
  let text = cache.get(file);
  if (!text) {
    text = fetchText(sampleUrl(file));
    cache.set(file, text);
  }
  return text;
}

async function renderOne(canvas: HTMLCanvasElement): Promise<void> {
  const { labelSample, labelMerge, labelPage, labelWidth } = canvas.dataset;
  if (!labelSample) {
    return;
  }
  try {
    const source = await load(labelSample);
    const merge = labelMerge ? { csv: await load(labelMerge), name: labelMerge } : undefined;
    const rendered = renderSource(source, DEFAULT_SETTINGS, merge);
    const page = rendered.parsed.pages[Number(labelPage ?? 0)] ?? rendered.parsed.pages[0];
    if (!page) {
      throw new Error("no renderable label");
    }
    const width = Number(labelWidth ?? 320);
    paintPage(canvas, page, width / page.width);
  } catch (error) {
    const note = document.createElement("p");
    note.className = "label-figure-error";
    note.textContent = `Could not render ${labelSample}: ${error instanceof Error ? error.message : String(error)}`;
    canvas.replaceWith(note);
  }
}

export function renderPreviews(): void {
  document
    .querySelectorAll<HTMLCanvasElement>("canvas[data-label-sample]")
    .forEach((canvas) => void renderOne(canvas));
}

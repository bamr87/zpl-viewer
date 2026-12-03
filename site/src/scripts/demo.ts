/**
 * The live demo.
 *
 * A browser UI over the extension's own code (see ./label.ts): the label is
 * parsed by `parseLabel`, drawn by `drawPage` with bwip-js barcodes through
 * `BwipBarcodeRenderer`, checked by `validateLabelSource`, and, for a template,
 * merged by `mergeDataset`. Everything runs client-side; nothing is uploaded.
 */
import {
  DEFAULT_SETTINGS,
  LABEL_FORMATS,
  fetchText,
  lineAndColumn,
  paintPage,
  renderSource,
  sampleUrl,
  templateFields,
  type LabelDiagnostic,
  type RenderSettings,
  type Rendered,
} from "./label";

const SAMPLES = [
  { file: "shipping.zpl", label: "shipping.zpl: 4 × 6 in shipping label (ZPL II)" },
  { file: "shipping.epl", label: "shipping.epl: the same label in EPL2" },
  { file: "product.zpl", label: "product.zpl: 4 × 2 in product label" },
  { file: "product-template.zpl", label: "product-template.zpl: a merge template" },
  { file: "hello.zpl", label: "hello.zpl: the smallest label" },
];

/** The data source the merge template is written for. */
const MERGE_DATA = "products.csv";

/** How long typing pauses before the label is re-rendered, in milliseconds. */
const RENDER_DELAY = 200;

/** Zoom steps match the VS Code preview: ×1.25 per step, 0.25× to 6×. */
const ZOOM_STEP = 1.25;
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 6;

interface DemoState {
  settings: RenderSettings;
  page: number;
  /** Multiplier on the fit-to-width scale; 1 shows the whole label width. */
  zoom: number;
  merge: boolean;
  csv?: string;
  last?: Rendered;
}

const state: DemoState = {
  settings: { ...DEFAULT_SETTINGS },
  page: 0,
  zoom: 1,
  merge: false,
};

/** `document.querySelector` that throws rather than returning null. */
function need<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`demo: ${selector} is missing from the page`);
  }
  return element;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function mountDemo(): void {
  const root = need<HTMLElement>("#label-demo");
  const sample = need<HTMLSelectElement>("#demo-sample");
  const format = need<HTMLSelectElement>("#demo-format");
  const density = need<HTMLSelectElement>("#demo-density");
  const width = need<HTMLInputElement>("#demo-width");
  const height = need<HTMLInputElement>("#demo-height");
  const source = need<HTMLTextAreaElement>("#demo-source");
  const mergeBox = need<HTMLElement>("#demo-merge");
  const mergeToggle = need<HTMLInputElement>("#demo-merge-toggle");
  const mergeSummary = need<HTMLElement>("#demo-merge-summary");
  const canvas = need<HTMLCanvasElement>("#demo-canvas");
  const canvasWrap = need<HTMLElement>("#demo-canvas-wrap");
  const pageLabel = need<HTMLElement>("#demo-page");
  const status = need<HTMLElement>("#demo-status");
  const problems = need<HTMLOListElement>("#demo-problems");
  const problemCount = need<HTMLElement>("#demo-problem-count");

  for (const entry of SAMPLES) {
    sample.add(new Option(entry.label, entry.file));
  }
  sample.add(new Option("Your own edits", "custom"));

  const params = new URLSearchParams(window.location.search);
  const requested = params.get("sample");
  const initial = SAMPLES.some((s) => s.file === requested) ? (requested as string) : SAMPLES[0].file;
  sample.value = initial;
  state.merge = params.get("merge") === "1";
  mergeToggle.checked = state.merge;

  function readSettings(): void {
    const chosen = format.value;
    state.settings = {
      format: chosen === "zpl" || chosen === "epl" ? chosen : "auto",
      dpmm: Number(density.value) || DEFAULT_SETTINGS.dpmm,
      widthInches: clamp(Number(width.value), 0.25, 15, DEFAULT_SETTINGS.widthInches),
      heightInches: clamp(Number(height.value), 0.25, 30, DEFAULT_SETTINGS.heightInches),
    };
  }

  function fitScale(pageWidth: number): number {
    // The canvas sits in a padded frame; leave room for the frame and a border.
    const available = Math.max(160, canvasWrap.clientWidth - 32);
    return Math.min(1, available / pageWidth);
  }

  function paint(): void {
    const rendered = state.last;
    if (!rendered) {
      return;
    }
    const pages = rendered.parsed.pages;
    state.page = Math.min(Math.max(0, state.page), Math.max(0, pages.length - 1));
    const page = pages[state.page];
    pageLabel.textContent = `${pages.length === 0 ? 0 : state.page + 1} / ${pages.length}`;
    root.querySelectorAll<HTMLButtonElement>("[data-page]").forEach((button) => {
      const step = Number(button.dataset.page);
      const target = state.page + step;
      button.disabled = target < 0 || target >= pages.length;
    });

    if (!page) {
      canvas.hidden = true;
      status.textContent =
        "No renderable labels found. A ZPL format runs from ^XA to ^XZ; an EPL format ends with P.";
      return;
    }
    canvas.hidden = false;
    const scale = fitScale(page.width) * state.zoom;
    try {
      paintPage(canvas, page, scale);
    } catch (error) {
      status.textContent = `Draw failed: ${error instanceof Error ? error.message : String(error)}`;
      return;
    }
    const language = LABEL_FORMATS[rendered.parsed.format].label;
    canvas.setAttribute(
      "aria-label",
      `Label ${state.page + 1} of ${pages.length}, ${page.width} × ${page.height} dots, ` +
        `${plural(page.ops.length, "element")}, rendered from ${language}`,
    );
    status.textContent =
      `${language} · ${plural(page.ops.length, "op")} @ ${page.width}×${page.height} dots` +
      ` · ${rendered.parsed.dpmm} dpmm · ${Math.round(scale * 100)}%`;
  }

  function showProblems(rendered: Rendered): void {
    problems.replaceChildren();
    const merged = rendered.merge !== undefined;
    const items: { severity: string; text: string; where?: string; rule?: string; diagnostic?: LabelDiagnostic }[] = [];

    for (const diagnostic of rendered.diagnostics) {
      const { line, column } = lineAndColumn(rendered.text, diagnostic.start);
      items.push({
        severity: diagnostic.severity,
        text: diagnostic.message,
        where: `${merged ? "merged output, " : ""}line ${line}:${column}`,
        rule: diagnostic.rule,
        diagnostic: merged ? undefined : diagnostic,
      });
    }
    for (const warning of rendered.parsed.warnings) {
      items.push({ severity: "warning", text: warning, where: "interpreter" });
    }
    for (const warning of rendered.merge?.warnings ?? []) {
      items.push({ severity: "information", text: warning, where: "merge" });
    }

    const errors = items.filter((item) => item.severity === "error").length;
    const warnings = items.filter((item) => item.severity === "warning").length;
    const notes = items.length - errors - warnings;
    problemCount.textContent =
      items.length === 0
        ? "none"
        : `${plural(errors, "error")}, ${plural(warnings, "warning")}, ${plural(notes, "note")}`;

    if (items.length === 0) {
      const empty = document.createElement("li");
      empty.className = "demo-problem demo-problem-ok";
      empty.textContent = "No problems found: the label parses cleanly and every lint rule passes.";
      problems.append(empty);
      return;
    }

    for (const item of items) {
      const entry = document.createElement("li");
      entry.className = `demo-problem demo-problem-${item.severity}`;
      const badge = document.createElement("span");
      badge.className = "demo-severity";
      badge.textContent = item.severity === "information" ? "note" : item.severity;
      const message = document.createElement(item.diagnostic ? "button" : "span");
      message.className = "demo-message";
      message.append(...withCode(item.text));
      if (item.diagnostic && message instanceof HTMLButtonElement) {
        const { start, end } = item.diagnostic;
        message.type = "button";
        message.title = "Select the offending text in the editor";
        message.addEventListener("click", () => {
          source.focus();
          source.setSelectionRange(start, Math.max(start + 1, end));
        });
      }
      const meta = document.createElement("span");
      meta.className = "demo-meta";
      meta.textContent = [item.where, item.rule].filter(Boolean).join(" · ");
      entry.append(badge, message, meta);
      problems.append(entry);
    }
  }

  async function render(): Promise<void> {
    readSettings();
    const text = source.value;
    const isTemplate = templateFields(text).length > 0;
    mergeBox.hidden = !isTemplate;
    const mergeNow = isTemplate && state.merge;

    try {
      if (mergeNow && state.csv === undefined) {
        state.csv = await fetchText(sampleUrl(MERGE_DATA));
      }
      const rendered = renderSource(
        text,
        state.settings,
        mergeNow && state.csv !== undefined ? { csv: state.csv, name: MERGE_DATA } : undefined,
      );
      state.last = rendered;
      if (rendered.merge) {
        const { mapping, labelCount, rows } = rendered.merge;
        mergeSummary.textContent =
          `${plural(labelCount, "label")} from ${plural(rows, "row")}; ` +
          `${mapping.matched.length} placeholder${mapping.matched.length === 1 ? "" : "s"} resolved` +
          (mapping.unresolved.length > 0 ? `, unresolved: ${mapping.unresolved.map((f) => `{{${f}}}`).join(", ")}` : "") +
          (mapping.unusedFields.length > 0 ? `; unused columns: ${mapping.unusedFields.join(", ")}` : "");
      } else {
        mergeSummary.textContent = isTemplate
          ? `${plural(templateFields(text).length, "placeholder")}; tick the box to expand one label per row.`
          : "";
      }
      showProblems(rendered);
      paint();
    } catch (error) {
      status.textContent = `Render failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  let timer: number | undefined;
  function scheduleRender(): void {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void render(), RENDER_DELAY);
  }

  async function loadSample(file: string): Promise<void> {
    if (file === "custom") {
      return;
    }
    status.textContent = `Loading ${file}…`;
    try {
      source.value = await fetchText(sampleUrl(file));
    } catch (error) {
      status.textContent = `Could not load ${file}: ${error instanceof Error ? error.message : String(error)}`;
      return;
    }
    state.page = 0;
    await render();
  }

  sample.addEventListener("change", () => void loadSample(sample.value));
  source.addEventListener("input", () => {
    // Once edited, the text is no longer the sample; picking the sample again
    // reloads the original.
    sample.value = "custom";
    scheduleRender();
  });
  for (const control of [format, density, width, height]) {
    control.addEventListener("change", () => void render());
  }
  mergeToggle.addEventListener("change", () => {
    state.merge = mergeToggle.checked;
    state.page = 0;
    void render();
  });

  root.querySelectorAll<HTMLButtonElement>("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      state.page += Number(button.dataset.page);
      paint();
    });
  });
  root.querySelectorAll<HTMLButtonElement>("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.zoom;
      if (action === "in") {
        state.zoom = Math.min(ZOOM_MAX, state.zoom * ZOOM_STEP);
      } else if (action === "out") {
        state.zoom = Math.max(ZOOM_MIN, state.zoom / ZOOM_STEP);
      } else {
        state.zoom = 1;
      }
      paint();
    });
  });

  // Keyboard paging and zoom, as in the VS Code preview, while focus is on the
  // preview rather than in the editor.
  canvasWrap.addEventListener("keydown", (event) => {
    const mod = event.ctrlKey || event.metaKey;
    let handled = true;
    if (event.key === "PageDown" || (event.altKey && event.key === "ArrowRight")) {
      state.page += 1;
    } else if (event.key === "PageUp" || (event.altKey && event.key === "ArrowLeft")) {
      state.page -= 1;
    } else if (mod && (event.key === "+" || event.key === "=")) {
      state.zoom = Math.min(ZOOM_MAX, state.zoom * ZOOM_STEP);
    } else if (mod && (event.key === "-" || event.key === "_")) {
      state.zoom = Math.max(ZOOM_MIN, state.zoom / ZOOM_STEP);
    } else if (mod && event.key === "0") {
      state.zoom = 1;
    } else {
      handled = false;
    }
    if (handled) {
      event.preventDefault();
      paint();
    }
  });

  // Re-fit when the column changes width (a rotated phone, a resized window).
  let lastWidth = canvasWrap.clientWidth;
  new ResizeObserver(() => {
    if (Math.abs(canvasWrap.clientWidth - lastWidth) > 4) {
      lastWidth = canvasWrap.clientWidth;
      paint();
    }
  }).observe(canvasWrap);

  void loadSample(initial);
}

/** The extension's messages quote commands in backticks; show those as code. */
function withCode(text: string): Node[] {
  return text.split("`").map((part, index) => {
    if (index % 2 === 0) {
      return document.createTextNode(part);
    }
    const code = document.createElement("code");
    code.textContent = part;
    return code;
  });
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

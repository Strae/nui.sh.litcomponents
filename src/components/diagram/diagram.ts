import DiagramScss from "./diagram.scss?inline";
import { html, nothing, type PropertyValues, unsafeCSS } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { nlcElement, define, str } from "../../core/nlc-element";
import { peleThemeStyles } from "../../core/diagram-theme";
import { compactSource } from "../../core/diagram-source";

/** Renders a diagram source (Mermaid syntax) to an SVG string. */
export type NlcDiagramRenderer = (source: string) => string | Promise<string>;

let registered: NlcDiagramRenderer | undefined;
const waiting = new Set<() => void>();

/**
 * Sets the renderer every `nlc-diagram` uses when it has none of its own (the app registers Pele once, loaded on
 * demand): `registerNlcDiagramRenderer(async (src) => (await import("pele")).render(src, { links: false }).svg)`.
 * Diagrams already on the page draw as soon as it is set. The first registration wins.
 */
export function registerNlcDiagramRenderer(renderer: NlcDiagramRenderer) {
  if (registered) return;
  registered = renderer;
  for (const redraw of waiting) redraw();
  waiting.clear();
}

/** The renderer set with `registerNlcDiagramRenderer`, if any. */
export const nlcDiagramRenderer = () => registered;

/** Detail of `nlc-node-click`. */
export interface NlcDiagramNodeClick {
  /** `data-id` of the node (the id written in the source). */
  id: string;
  /** CSS classes of the node (e.g. the `:::class` of the source). */
  classes: string[];
}

const SAFE_CLASS = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const safeColor = (value: string) => value.replace(/[;{}<>]/g, "");
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.5;

/**
 * A diagram frame for Mermaid sources rendered by a registered renderer such as Pele. It uses the dark palette of the active theme (`--pele-*` from `--nlc-*`, so a theme change needs no new render),
 * the compact layout (`compactSource`: lines and boxes never touch, little air between them) and zoom controls laid on
 * the drawing (−, the scale — a click goes back to 100% —, +, fit to the frame), as on pele.run. Ctrl/⌘ + wheel zooms,
 * a double click goes back to 100%, `+` `-` `0` work when the frame has the focus; a drawing larger than the frame
 * scrolls both ways and can be dragged. The typed diagrams (`nlc-mindmap-diagram`, `nlc-tree-diagram`,
 * `nlc-railroad-diagram`, `nlc-er-diagram`) write the source from data and draw it here.
 *
 * The renderer is the page's (`renderer`) or the one registered for the app (`registerNlcDiagramRenderer`); the
 * package keeps no diagram dependency. `classColors` paints the nodes of a class (`A:::my_class` in the source) with a
 * color, typically a token (`var(--nlc-color-chart-2)`); `textClasses` adds a class to the nodes whose text starts
 * with a key (a railroad has no classes of its own: `{ "3 ·": "done" }`). With `interactive`, a click (or Enter) on a
 * node fires `nlc-node-click`.
 *
 * Properties: `source`, `renderer`, `classColors`, `textClasses`, `interactive`, `fit`, `label` (accessible name).
 *
 * @fires nlc-node-click - `{ id, classes }` a node was activated (with `interactive`)
 * @fires nlc-diagram-error - `{ error }` the renderer failed (the frame stays empty)
 * @csspart frame
 * @cssprop --nlc-diagram-max-height - Height of the frame (default 28rem); a taller drawing scrolls
 * @attr fit - The drawing is scaled down to fit the frame instead of scrolling; the controls toggle it
 */
export class nlcDiagram extends nlcElement {
  static override styles = [
    nlcElement.styles,
    peleThemeStyles,
    unsafeCSS(DiagramScss),
  ];
  static override properties = {
    source: {},
    renderer: { attribute: false },
    classColors: { attribute: false },
    textClasses: { attribute: false },
    interactive: { type: Boolean, reflect: true },
    fit: { type: Boolean, reflect: true },
    label: {},
    _zoom: { state: true },
    _svg: { state: true },
  };
  declare source: string;
  declare renderer: NlcDiagramRenderer | undefined;
  declare classColors: Record<string, string>;
  /** A class for the nodes whose text starts with the key (`"3 ·"` → `done`). */
  declare textClasses: Record<string, string>;
  declare interactive: boolean;
  /** Scales the drawing down to the frame instead of scrolling it. */
  declare fit: boolean;
  declare label: string;
  declare _zoom: number;
  declare _svg: string;

  #drawn = "";
  #renderer: NlcDiagramRenderer | undefined;
  #redraw = () => void this.#draw(true);

  constructor() {
    super();
    this.source = "";
    this.classColors = {};
    this.textClasses = {};
    this.interactive = false;
    this.fit = false;
    this.label = "";
    this._zoom = 1;
    this._svg = "";
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    waiting.delete(this.#redraw);
  }

  #setZoom(next: number | null) {
    this.fit = false;
    this._zoom =
      next === null
        ? 1
        : Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(next * 10) / 10));
  }

  #toggleFit() {
    this.fit = !this.fit;
    this._zoom = 1;
  }

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has("source") || changed.has("renderer")) void this.#draw();
  }

  protected override updated(changed: PropertyValues) {
    if (changed.has("_svg") || changed.has("textClasses")) this.#markNodes();
    if (!this.interactive) return;
    for (const node of this.renderRoot.querySelectorAll<SVGGElement>(
      ".frame .pele-node[data-id]",
    )) {
      if (node.hasAttribute("tabindex")) continue;
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      const text = node.querySelector("text")?.textContent ?? "";
      if (text) node.setAttribute("aria-label", text);
    }
  }

  /** Adds the classes of `textClasses` to the nodes by their text (and removes the ones it added before). */
  #markNodes() {
    const rules = Object.entries(this.textClasses ?? {}).filter(([, cls]) =>
      SAFE_CLASS.test(cls),
    );
    for (const node of this.renderRoot.querySelectorAll<SVGGElement>(
      ".frame .pele-node",
    )) {
      const added = node.dataset.nlcMarks?.split(" ").filter(Boolean) ?? [];
      node.classList.remove(...added);
      const text = (node.querySelector("text")?.textContent ?? "").trim();
      const marks = rules
        .filter(([key]) => text === key.trim() || text.startsWith(key))
        .map(([, cls]) => cls);
      node.classList.add(...marks);
      if (marks.length) node.dataset.nlcMarks = marks.join(" ");
      else delete node.dataset.nlcMarks;
    }
  }

  async #draw(force = false) {
    const source = this.source ?? "";
    const renderer = this.renderer ?? registered;
    if (!force && source === this.#drawn && renderer === this.#renderer) return;
    this.#drawn = source;
    this.#renderer = renderer;
    if (!renderer) {
      // drawn once the app registers its renderer
      if (source.trim()) waiting.add(this.#redraw);
      return;
    }
    if (!source.trim()) {
      this._svg = "";
      return;
    }
    try {
      const svg = await renderer(compactSource(source));
      if (source === this.#drawn) this._svg = svg;
    } catch (error) {
      if (source !== this.#drawn) return;
      this._svg = "";
      this.emit("nlc-diagram-error", { error });
    }
  }

  /** Drag panning: where the pointer went down and the scroll of the frame then; `moved` once it travelled. */
  #pan:
    | {
        id: number;
        x: number;
        y: number;
        left: number;
        top: number;
        moved: boolean;
      }
    | undefined;

  #panStart(e: PointerEvent) {
    const frame = e.currentTarget as HTMLElement;
    // only the left button, only when the drawing overflows the frame
    if (e.button !== 0 || this.fit) return;
    if (
      frame.scrollWidth <= frame.clientWidth &&
      frame.scrollHeight <= frame.clientHeight
    )
      return;
    this.#pan = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: frame.scrollLeft,
      top: frame.scrollTop,
      moved: false,
    };
  }

  #panMove(e: PointerEvent) {
    const pan = this.#pan;
    if (!pan || pan.id !== e.pointerId) return;
    const frame = e.currentTarget as HTMLElement;
    const dx = e.clientX - pan.x;
    const dy = e.clientY - pan.y;
    if (!pan.moved && Math.hypot(dx, dy) < 4) return;
    if (!pan.moved) {
      pan.moved = true;
      frame.setPointerCapture(e.pointerId);
      frame.dataset.panning = "";
    }
    frame.scrollLeft = pan.left - dx;
    frame.scrollTop = pan.top - dy;
  }

  #panEnd(e: PointerEvent) {
    const pan = this.#pan;
    if (!pan || pan.id !== e.pointerId) return;
    const frame = e.currentTarget as HTMLElement;
    delete frame.dataset.panning;
    // a drag is not a click on the node under the pointer
    if (pan.moved) this.#dragged = true;
    this.#pan = undefined;
  }

  #dragged = false;

  #wheel(e: WheelEvent) {
    // a plain wheel scrolls the page, Ctrl/⌘ + wheel (and a pinch) zooms
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    this.#setZoom(this._zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  }

  #key(e: KeyboardEvent) {
    if (e.target !== e.currentTarget) return this.#activate(e);
    if (e.key === "+" || e.key === "=") this.#setZoom(this._zoom + 0.1);
    else if (e.key === "-") this.#setZoom(this._zoom - 0.1);
    else if (e.key === "0") this.#setZoom(null);
    else return;
    e.preventDefault();
  }

  #activate(e: Event) {
    if (this.#dragged && e.type === "click") {
      this.#dragged = false;
      return;
    }
    if (!this.interactive) return;
    const node = (e.target as Element | null)?.closest?.(".pele-node[data-id]");
    if (!node) return;
    if (e instanceof KeyboardEvent) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
    }
    this.emit<NlcDiagramNodeClick>("nlc-node-click", {
      id: node.getAttribute("data-id") ?? "",
      classes: Array.from(node.classList).filter((c) => !c.startsWith("pele-")),
    });
  }

  #classRules() {
    const rules = Object.entries(this.classColors ?? {})
      .filter(([cls, color]) => SAFE_CLASS.test(cls) && !!color)
      .map(([cls, color]) => {
        const c = safeColor(color);
        return `.frame .pele-node.${cls} > :is(rect, path, polygon, ellipse) { stroke: ${c}; stroke-width: 2; fill: color-mix(in srgb, ${c} 22%, var(--pele-surface)); }`;
      })
      .join("\n");
    return rules ? unsafeHTML(`<style>${rules}</style>`) : nothing;
  }

  override render() {
    const zoom = Math.round(this._zoom * 100);
    return html`${this.#classRules()}
      <div class="canvas">
        <div
          class="frame"
          part="frame"
          style=${`--_zoom:${this._zoom}`}
          role="img"
          tabindex="0"
          aria-label=${this.label || nothing}
          @click=${(e: Event) => this.#activate(e)}
          @dblclick=${(e: Event) => {
            if (!(e.target as Element | null)?.closest?.(".controls"))
              this.#setZoom(null);
          }}
          @keydown=${(e: KeyboardEvent) => this.#key(e)}
          @wheel=${(e: WheelEvent) => this.#wheel(e)}
          @pointerdown=${(e: PointerEvent) => this.#panStart(e)}
          @pointermove=${(e: PointerEvent) => this.#panMove(e)}
          @pointerup=${(e: PointerEvent) => this.#panEnd(e)}
          @pointercancel=${(e: PointerEvent) => this.#panEnd(e)}
        >
          ${this._svg ? unsafeHTML(this._svg) : nothing}
        </div>
        ${
          this._svg
            ? html`<div
                class="controls"
                role="toolbar"
                aria-label=${str("diagramZoomControls")}
              >
                <button
                  type="button"
                  aria-label=${str("diagramZoomOut")}
                  title=${str("diagramZoomOut")}
                  ?disabled=${this.fit || this._zoom <= MIN_ZOOM}
                  @click=${() => this.#setZoom(this._zoom - 0.1)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 8h9" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="scale"
                  aria-label=${str("diagramResetZoom")}
                  title=${str("diagramResetZoom")}
                  ?disabled=${this.fit}
                  @click=${() => this.#setZoom(null)}
                >
                  ${zoom}%
                </button>
                <button
                  type="button"
                  aria-label=${str("diagramZoomIn")}
                  title=${str("diagramZoomIn")}
                  ?disabled=${this.fit || this._zoom >= MAX_ZOOM}
                  @click=${() => this.#setZoom(this._zoom + 0.1)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 8h9M8 3.5v9" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label=${str(this.fit ? "diagramFitExit" : "diagramFit")}
                  title=${str(this.fit ? "diagramFitExit" : "diagramFit")}
                  aria-pressed=${this.fit}
                  @click=${() => this.#toggleFit()}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"
                    />
                  </svg>
                </button>
              </div>`
            : nothing
        }
      </div>`;
  }
}

define("nlc-diagram", nlcDiagram);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-diagram": nlcDiagram;
  }
}

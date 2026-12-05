// Virtual list for Lit hosts (TanStack Virtual, `@tanstack/virtual-core`, loaded on demand): draws only the items in
// view of a list that scrolls inside any scrolling ancestor, also across shadow roots (e.g. the body of a column).
import type { ReactiveController, ReactiveControllerHost } from "lit";
import type { Virtualizer } from "@tanstack/virtual-core";

export interface VirtualListOptions {
  /** The list element (its items are its children with `data-index`). */
  list: () => HTMLElement | null;
  /** Number of items. */
  count: () => number;
  /** Estimated height of an item in pixels, before it is measured (default 80). */
  estimate?: number;
  /** Items drawn before the virtualizer is loaded (default 12). */
  initial?: number;
  /** Items drawn above and below the visible ones (default 4). */
  overscan?: number;
}

/** One item to draw: its `index` (set as `data-index` on its element) and its offset in the list. */
export interface VirtualListItem {
  index: number;
  key: number | string | bigint;
}

/** The nearest ancestor that scrolls vertically, crossing shadow roots; the document's scroller when none does. */
export function scrollParent(el: Element): HTMLElement {
  let node: Node | null = el.parentNode;
  while (node) {
    if (node instanceof HTMLElement) {
      const { overflowY } = getComputedStyle(node);
      if (/(auto|scroll|overlay)/.test(overflowY)) return node;
      node = node.assignedSlot ?? node.parentNode;
    } else node = node instanceof ShadowRoot ? node.host : node.parentNode;
  }
  return (
    (document.scrollingElement as HTMLElement | null) ??
    document.documentElement
  );
}

/**
 * Draws only the visible items of a long list. In the host's render: `items()` gives what to draw (each element gets
 * `data-index=${item.index}`), `padding()` the space of the items left out (`margin-top` / `margin-bottom` of the
 * list). The items are measured after every update (variable heights); the list's `row-gap` is kept between them.
 */
export class VirtualListController implements ReactiveController {
  #v: Virtualizer<HTMLElement, HTMLElement> | undefined;
  #stop: (() => void) | undefined;
  #loading = false;
  #scroller: HTMLElement | undefined;
  /** Width of the list at the last measurement: item heights depend on it (wrapped text). */
  #width = 0;
  #resize: ResizeObserver | undefined;
  #observed: HTMLElement | undefined;

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly options: VirtualListOptions,
  ) {
    host.addController(this);
  }

  get #estimate() {
    return this.options.estimate ?? 80;
  }

  /** The items to draw now. */
  items(): VirtualListItem[] {
    const count = this.options.count();
    if (!this.#v)
      return Array.from(
        { length: Math.min(count, this.options.initial ?? 12) },
        (_, index) => ({ index, key: index }),
      );
    return this.#v.getVirtualItems().filter((item) => item.index < count);
  }

  /** Space of the items before and after the drawn ones, in pixels. */
  padding(): { top: number; bottom: number } {
    const count = this.options.count();
    const v = this.#v;
    if (!v) {
      const drawn = Math.min(count, this.options.initial ?? 12);
      return { top: 0, bottom: (count - drawn) * this.#estimate };
    }
    const items = v.getVirtualItems().filter((item) => item.index < count);
    const margin = v.options.scrollMargin;
    const first = items[0];
    const last = items.at(-1);
    return {
      top: first ? first.start - margin : 0,
      // item offsets count what is above the list (scrollMargin), the total size does not
      bottom: last ? Math.max(0, v.getTotalSize() - (last.end - margin)) : 0,
    };
  }

  /** Scrolls the list to its first item (e.g. after a page change). */
  scrollToTop() {
    this.#v?.scrollToIndex(0);
  }

  hostConnected() {
    this.host.requestUpdate();
  }

  hostDisconnected() {
    this.#stop?.();
    this.#resize?.disconnect();
    this.#v =
      this.#stop =
      this.#scroller =
      this.#resize =
      this.#observed =
        undefined;
  }

  hostUpdated() {
    const list = this.options.list();
    if (!list) return;
    if (!this.#v) {
      void this.#start(list);
      return;
    }
    const v = this.#v;
    const scroller = this.#scroller!;
    // the list was drawn again (e.g. after an empty state): follow the new element
    if (list !== this.#observed) {
      this.#resize?.disconnect();
      this.#resize?.observe(list);
      this.#observed = list;
    }
    // where the list starts inside the scrolling ancestor (headers, filters above it)
    const scrollMargin = Math.round(
      list.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop +
        (parseFloat(getComputedStyle(list).paddingTop) - this.padding().top),
    );
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    const count = this.options.count();
    if (
      count !== v.options.count ||
      Math.abs(scrollMargin - v.options.scrollMargin) > 1 ||
      gap !== v.options.gap
    ) {
      v.setOptions({ ...v.options, count, scrollMargin, gap });
      this.host.requestUpdate();
    }
    v._willUpdate();
    for (const el of list.querySelectorAll<HTMLElement>(
      ":scope > [data-index]",
    ))
      v.measureElement(el);
  }

  async #start(list: HTMLElement) {
    if (this.#loading) return;
    this.#loading = true;
    try {
      const vc = await import("@tanstack/virtual-core");
      if (!this.host.isConnected || this.#v) return;
      const scroller = (this.#scroller = scrollParent(list));
      const v = new vc.Virtualizer<HTMLElement, HTMLElement>({
        count: this.options.count(),
        getScrollElement: () => scroller,
        estimateSize: () => this.#estimate,
        overscan: this.options.overscan ?? 4,
        observeElementRect: vc.observeElementRect,
        observeElementOffset: vc.observeElementOffset,
        scrollToFn: vc.elementScroll,
        measureElement: vc.measureElement,
        onChange: () => this.host.requestUpdate(),
      });
      this.#v = v;
      this.#stop = v._didMount();
      // Another width (a column resized, shown after being hidden) changes the heights: measure everything again,
      // or items measured at the old width keep a wrong size until they are drawn again.
      this.#width = list.clientWidth;
      this.#resize = new ResizeObserver(() => {
        const current = this.options.list();
        if (!current || current.clientWidth === this.#width) return;
        this.#width = current.clientWidth;
        v.measure();
        this.host.requestUpdate();
      });
      this.#resize.observe(list);
      this.#observed = list;
      this.host.requestUpdate();
    } finally {
      this.#loading = false;
    }
  }
}

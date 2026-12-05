import { css, html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconClose } from "../../core/icons";
import { runTransition } from "../../core/transitions";
import { measure, springMove } from "../../core/spring";
import { nlcToast } from "./toast";
export { nlcToast };
import styles from "./notification.scss?inline";
import { str } from "../../core/strings";

/**
 * Notification card. Use it directly, or through the `notifications` API (toasts).
 *
 * Attributes: `heading`, `color`, `loading`, `with-close-button` (default true),
 * `with-border`, `close-label`, `meta` (a short text at the top right, e.g. "now"), `timed` (a bar on the bottom
 * edge that runs down over `--nlc-notification-duration`: the time left before an auto-close).
 *
 * @slot - Message
 * @slot icon - Icon in a colored circle
 * @slot footer - Actions or tags under the message, on a hairline
 * @csspart root / icon / title / message / meta / footer / close / progress
 * @cssprop --nlc-notification-bg / --nlc-notification-radius / --nlc-notification-duration / --nlc-accent
 * @cssprop --nlc-notification-text-scale - Factor of all the notification's text (default 1)
 * @fires nlc-close - Close button clicked
 */
export class nlcNotification extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    heading: { reflect: true },
    meta: {},
    timed: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    withCloseButton: {
      attribute: "with-close-button",
      converter: (v: string | null) => v !== "false",
    },
    closeLabel: { attribute: "close-label" },
  };
  declare heading: string | undefined;
  declare meta: string | undefined;
  declare timed: boolean;
  declare loading: boolean;
  declare withCloseButton: boolean;
  declare closeLabel: string;

  constructor() {
    super();
    this.loading = false;
    this.timed = false;
    this.withCloseButton = true;
    this.closeLabel = str("close");
  }

  override willUpdate() {
    this.toggleAttribute("data-has-icon", this.hasSlot("icon"));
    this.toggleAttribute("data-has-footer", this.hasSlot("footer"));
  }

  override render() {
    const showIcon = this.loading || this.hasSlot("icon");
    return html`<div class="root" part="root">
      ${
        showIcon
          ? html`<span part="icon"
              >${
                this.loading
                  ? html`<span class="spinner" aria-hidden="true"></span>`
                  : html`<slot name="icon"></slot>`
              }</span
            >`
          : nothing
      }
      <div class="body">
        ${this.heading ? html`<div part="title">${this.heading}</div>` : nothing}
        <div part="message"><slot></slot></div>
        <div part="footer"><slot name="footer"></slot></div>
      </div>
      ${
        this.meta || this.withCloseButton
          ? html`<div class="side">
              ${this.meta ? html`<span part="meta">${this.meta}</span>` : nothing}
              ${
                this.withCloseButton
                  ? html`<button
                      part="close"
                      type="button"
                      aria-label=${this.closeLabel}
                      @click=${() => this.emit("nlc-close")}
                    >
                      ${iconClose}
                    </button>`
                  : nothing
              }
            </div>`
          : nothing
      }
      <div class="progress" part="progress" aria-hidden="true"></div>
    </div>`;
  }
}

export type NotificationPosition =
  | "top-left"
  | "top-right"
  | "top-center"
  | "bottom-left"
  | "bottom-right"
  | "bottom-center";

export interface NotificationOptions {
  id?: string;
  heading?: string;
  /** A short text at the top right (e.g. "now", "1 min ago"). */
  meta?: string;
  /** Actions or tags under the message (shown on a hairline). */
  footer?: Element;
  message: string | Node;
  color?: string;
  /** Element (e.g. an svg) shown as icon. */
  icon?: Element;
  loading?: boolean;
  /** ms before closing, or `false` to keep it. Default from `notifications.configure`. */
  autoClose?: number | false;
  withCloseButton?: boolean;
  withBorder?: boolean;
  position?: NotificationPosition;
  onClose?: () => void;
}

/**
 * Fixed-position stack of notifications (created automatically by the API, one per
 * position). Lives in the top layer, so it stays above page content.
 */
export class nlcNotifications extends nlcElement {
  static override styles = css`
    :host {
      position: fixed;
      inset: auto;
      z-index: var(--nlc-z-index-toast);
      display: flex;
      flex-direction: column;
      gap: var(--nlc-space-sm);
      width: min(
        var(--nlc-notifications-width, 380px),
        calc(100vw - 2 * var(--_o))
      );
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      overflow: visible;
      pointer-events: none;
      --_o: var(--nlc-notifications-offset, var(--nlc-space-md));
    }
    :host(:not(:popover-open)) {
      display: none;
    }
    :host([position^="top"]) {
      top: var(--_o);
    }
    :host([position^="bottom"]) {
      bottom: var(--_o);
      flex-direction: column-reverse;
    }
    :host([position$="left"]) {
      left: var(--_o);
    }
    :host([position$="right"]) {
      right: var(--_o);
    }
    :host([position$="center"]) {
      left: 50%;
      transform: translateX(-50%);
    }
    /* Ding look: each toast at its own width, aligned to the anchored side. */
    :host([look="ding"]) {
      width: max-content;
      max-width: calc(100vw - 2 * var(--_o));
      gap: 8px;
    }
    :host([look="ding"][position$="right"]) {
      align-items: flex-end;
    }
    :host([look="ding"][position$="left"]) {
      align-items: flex-start;
    }
    :host([look="ding"][position$="center"]) {
      align-items: center;
    }
  `;

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-notification", nlcNotification);
define("nlc-notifications", nlcNotifications);

// ---- Imperative API --------------------------------------------------------------------

/** A toast on screen: one message, or (with `group`) every message of a status at a position. */
interface Entry {
  el: nlcNotification | nlcToast;
  /** The group: position and color (`id:<id>` when it is not grouped). */
  key: string;
  position: NotificationPosition;
  /** Ids of its messages, oldest first: the last one is shown. */
  ids: string[];
  timer: number;
  remaining: number;
  started: number;
  leaving: boolean;
}

const config = {
  position: "top-right" as NotificationPosition,
  autoClose: 5000 as number | false,
  limit: 5,
  /** `card`: the `nlc-notification` card; `ding`: the `nlc-toast` badge that opens into a pill. */
  look: "card" as "card" | "ding",
  /** One toast per status (color) and position: a new message replaces the text and counts `×N`. */
  group: false,
};
const entries = new Set<Entry>();
/** Every message shown, by id, and the toast that holds it. */
const messages = new Map<string, NotificationOptions>();
const owner = new Map<string, Entry>();
const queue: NotificationOptions[] = [];
const containers = new Map<NotificationPosition, nlcNotifications>();
let counter = 0;

/** The (lazily created) top-layer live region for a position, re-shown above any modal. */
function container(position: NotificationPosition) {
  let c = containers.get(position);
  if (!c) {
    c = document.createElement("nlc-notifications");
    c.setAttribute("position", position);
    c.setAttribute("popover", "manual");
    c.setAttribute("role", "region");
    c.setAttribute("aria-label", str("notifications"));
    c.setAttribute("aria-live", "polite");
    document.body.append(c);
    containers.set(position, c);
  }
  c.setAttribute("look", config.look);
  // Re-show to move above any modal opened in the meantime (top-layer order).
  if (c.matches(":popover-open")) c.hidePopover();
  c.showPopover();
  return c;
}

const positionOf = (o: NotificationOptions) => o.position ?? config.position;
/** Loading messages stay alone: they change into a result later. */
const groupKey = (o: NotificationOptions) =>
  config.group && !o.loading
    ? `${positionOf(o)}|${o.color ?? ""}`
    : `id:${o.id}`;
const findEntry = (key: string) =>
  [...entries].find((e) => e.key === key && !e.leaving);

/** Writes the shown message onto the element; danger notifications get `role="alert"`, others `status`. */
function apply(entry: Entry) {
  const o = messages.get(entry.ids.at(-1)!)!;
  const count = entry.ids.length;
  const el = entry.el;
  el.heading = o.heading;
  el.loading = !!o.loading;
  if (o.color) el.setAttribute("color", o.color);
  else el.removeAttribute("color");
  el.setAttribute("role", o.color === "danger" ? "alert" : "status");
  el.replaceChildren(o.message);
  if (o.icon) {
    const icon = o.icon.cloneNode(true) as Element;
    icon.setAttribute("slot", "icon");
    el.append(icon);
  }
  if (el instanceof nlcToast) {
    el.count = count;
    el.closable = o.withCloseButton ?? true;
    el.position = entry.position;
  } else {
    el.meta = o.meta ?? (count > 1 ? `×${count}` : undefined);
    el.withCloseButton = o.withCloseButton ?? true;
    el.toggleAttribute("with-border", !!o.withBorder);
    if (o.footer) {
      o.footer.setAttribute("slot", "footer");
      el.append(o.footer);
    }
  }
}

/** Starts (or restarts) the bar of the time left, or hides it. */
function showProgress(entry: Entry, ms: number | false) {
  const el = entry.el;
  if (el instanceof nlcToast) {
    el.duration = ms === false ? 0 : ms;
    if (ms !== false) el.restartTimer();
    return;
  }
  el.timed = false;
  if (ms === false) return;
  el.style.setProperty("--nlc-notification-duration", `${ms}ms`);
  // The animation restarts when the bar is hidden and shown again.
  void el.offsetWidth;
  el.timed = true;
}

/**
 * (Re)starts the auto-close timer with the remaining time (after a pause) or the full delay. A toast with a loading
 * message or a message with `autoClose: false` never closes by itself.
 */
function schedule(entry: Entry) {
  clearTimeout(entry.timer);
  const all = entry.ids.map((id) => messages.get(id)!);
  const latest = all.at(-1)!;
  const sticky = all.some(
    (o) => o.loading || (o.autoClose ?? config.autoClose) === false,
  );
  const ms = sticky
    ? false
    : ((latest.autoClose ?? config.autoClose) as number);
  if (ms === false) {
    showProgress(entry, false);
    return;
  }
  const fresh = !(entry.remaining > 0);
  entry.remaining = fresh ? ms : entry.remaining;
  entry.started = Date.now();
  if (fresh) showProgress(entry, ms);
  entry.timer = window.setTimeout(() => void close(entry), entry.remaining);
}

/** The neighbours of a toast slide to their new place when it arrives or leaves. */
function withMove(parent: Element | null, change: () => void) {
  const siblings = parent ? ([...parent.children] as HTMLElement[]) : [];
  const first = measure(siblings);
  change();
  springMove(
    siblings.filter((el) => el.isConnected),
    first,
  );
}

/** A new toast for `ids` (the last one shown). */
function open(key: string, opts: NotificationOptions, ids: string[]) {
  const position = positionOf(opts);
  const el = document.createElement(
    config.look === "ding" ? "nlc-toast" : "nlc-notification",
  );
  const entry: Entry = {
    el,
    key,
    position,
    ids,
    timer: 0,
    remaining: 0,
    started: 0,
    leaving: false,
  };
  entries.add(entry);
  for (const id of ids) owner.set(id, entry);
  apply(entry);
  el.addEventListener("nlc-close", () => void close(entry));
  // Pause auto-close while hovered or focused.
  const pause = () => {
    clearTimeout(entry.timer);
    entry.remaining -= Date.now() - entry.started;
  };
  el.addEventListener("pointerenter", pause);
  el.addEventListener("focusin", pause);
  el.addEventListener("pointerleave", () => schedule(entry));
  el.addEventListener("focusout", () => schedule(entry));
  const parent = container(position);
  // Ding: the newest toast by the screen edge, the older ones pushed away; cards keep the arrival order.
  withMove(parent, () =>
    config.look === "ding" ? parent.prepend(el) : parent.append(el),
  );
  if (el instanceof nlcToast) void el.enter();
  else
    void runTransition(
      el,
      position.startsWith("top") ? "slide-down" : "slide-up",
      "in",
    );
  schedule(entry);
}

/** Adds message `id` to a toast already on screen (it becomes the shown one, the count grows). */
function join(entry: Entry, id: string) {
  entry.ids.push(id);
  owner.set(id, entry);
  apply(entry);
  entry.remaining = 0;
  schedule(entry);
}

/** Closes a toast with all its messages (each `onClose` runs), then shows the next queued message. */
async function close(entry: Entry) {
  if (entry.leaving) return;
  entry.leaving = true;
  clearTimeout(entry.timer);
  const closed = entry.ids
    .map((id) => messages.get(id))
    .filter(Boolean) as NotificationOptions[];
  for (const id of entry.ids) {
    owner.delete(id);
    messages.delete(id);
  }
  entries.delete(entry);
  if (entry.el instanceof nlcToast) await entry.el.leave();
  else await runTransition(entry.el, "fade", "out");
  const parent = entry.el.parentElement as nlcNotifications | null;
  withMove(parent, () => entry.el.remove());
  for (const o of closed) o.onClose?.();
  if (parent && !parent.children.length && parent.matches(":popover-open"))
    parent.hidePopover();
  const next = queue.shift();
  if (next) notifications.show(next);
}

export const notifications = {
  /** Defaults for new notifications: `position`, `autoClose`, `limit`, `look` (`card` | `ding`), `group`. */
  configure(options: Partial<typeof config>) {
    Object.assign(config, options);
  },

  /**
   * Shows a notification and returns its id. With `group`, a message of a status already on screen at that position
   * goes into that toast (newest text, `×N`, timer restarted). Beyond `limit` toasts it is queued and shown when one
   * closes. Auto-close pauses while hovered or focused.
   */
  show(options: NotificationOptions): string {
    const opts = { ...options, id: options.id ?? `nlc-n-${++counter}` };
    const key = groupKey(opts);
    const existing = findEntry(key);
    if (existing) {
      messages.set(opts.id, opts);
      join(existing, opts.id);
      return opts.id;
    }
    if (entries.size >= config.limit) {
      queue.push(opts);
      return opts.id;
    }
    messages.set(opts.id, opts);
    open(key, opts, [opts.id]);
    return opts.id;
  },

  /** Updates a message (e.g. loading → success); with `group` it moves to the toast of its new status. */
  update(id: string, options: Partial<NotificationOptions>) {
    const entry = owner.get(id);
    if (!entry) {
      const queued = queue.find((q) => q.id === id);
      if (queued) Object.assign(queued, options, { id });
      return;
    }
    const opts = { ...messages.get(id)!, ...options, id };
    messages.set(id, opts);
    const key = groupKey(opts);
    if (key === entry.key) {
      if (entry.ids.at(-1) === id) apply(entry);
      entry.remaining = 0;
      schedule(entry);
      return;
    }
    const target = findEntry(key);
    if (!target && entry.ids.length === 1) {
      // Alone in its toast: the toast itself changes status (the glyph is drawn again).
      entry.key = key;
      apply(entry);
      entry.remaining = 0;
      schedule(entry);
      return;
    }
    entry.ids = entry.ids.filter((other) => other !== id);
    owner.delete(id);
    if (entry.ids.length) {
      apply(entry);
      schedule(entry);
    } else void close(entry);
    if (target) join(target, id);
    else open(key, opts, [id]);
  },

  /** Removes a message (the whole toast when it was its last one) or drops it from the queue. */
  async hide(id: string) {
    const entry = owner.get(id);
    if (!entry) {
      const i = queue.findIndex((q) => q.id === id);
      if (i >= 0) queue.splice(i, 1);
      return;
    }
    if (entry.ids.length <= 1) return close(entry);
    const o = messages.get(id);
    entry.ids = entry.ids.filter((other) => other !== id);
    owner.delete(id);
    messages.delete(id);
    apply(entry);
    o?.onClose?.();
  },

  /** Removes every notification and empties the queue. */
  clean() {
    queue.length = 0;
    for (const entry of [...entries]) void close(entry);
  },
};

declare global {
  interface HTMLElementTagNameMap {
    "nlc-notification": nlcNotification;
    "nlc-notifications": nlcNotifications;
  }
}

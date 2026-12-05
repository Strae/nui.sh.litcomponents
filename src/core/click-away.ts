import type { ReactiveController, ReactiveControllerHost } from "lit";

/**
 * Calls `onAway` when a pointer press happens outside the host (shadow DOM aware).
 * `extra` returns more elements to treat as "inside" (e.g. a floating panel or its anchor).
 */
export class ClickAwayController implements ReactiveController {
  enabled = true;

  constructor(
    private host: ReactiveControllerHost & HTMLElement,
    private onAway: (e: PointerEvent) => void,
    private extra: () => (Element | null | undefined)[] = () => [],
  ) {
    host.addController(this);
  }

  #handler = (e: PointerEvent) => {
    if (!this.enabled) return;
    const path = e.composedPath();
    if (path.includes(this.host)) return;
    if (this.extra().some((el) => el && path.includes(el))) return;
    this.onAway(e);
  };

  hostConnected() {
    document.addEventListener("pointerdown", this.#handler, true);
  }

  hostDisconnected() {
    document.removeEventListener("pointerdown", this.#handler, true);
  }
}

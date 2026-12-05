/**
 * Spring motion: a damped spring solved step by step, turned into a CSS `linear()` easing plus its duration, so the
 * Web Animations API plays it (no animation loop of our own). Used by the toasts (`nlc-toast`) and by lists whose new
 * items should arrive with the same feel (`springList`). The solver and the easing are pure (tested in
 * `test/unit/spring.test.ts`); the DOM helpers respect `prefers-reduced-motion` (a short fade instead).
 */

export interface SpringConfig {
  /** Pull towards the target (higher: faster). */
  stiffness: number;
  /** Friction (higher: less overshoot). */
  damping: number;
  /** Default 1. */
  mass?: number;
}

/** The springs of the toasts: arrival, change of size, movement of the neighbours. */
export const SPRINGS = {
  enter: { stiffness: 320, damping: 26 },
  morph: { stiffness: 340, damping: 27 },
  stack: { stiffness: 400, damping: 36 },
  /** A short, lively kick (a repeated toast, a count that grows). */
  pop: { stiffness: 520, damping: 18 },
} satisfies Record<string, SpringConfig>;

/** The position of a spring from 0 to 1 over time: `samples[i]` at `i * step` ms, until it rests. Pure. */
export function solveSpring(
  config: SpringConfig,
  step = 1000 / 120,
  maxMs = 2000,
): number[] {
  const { stiffness: k, damping: c, mass: m = 1 } = config;
  let x = 0;
  let v = 0;
  const dt = step / 1000;
  const samples = [0];
  for (let t = step; t <= maxMs; t += step) {
    // Semi-implicit Euler: stable for the stiffness used by the UI at 120 steps per second.
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt;
    x += v * dt;
    samples.push(x);
    if (Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01) break;
  }
  samples[samples.length - 1] = 1;
  return samples;
}

/**
 * The spring as a CSS easing: `linear(…)` with at most `points` stops, and the time it takes to rest (ms). Pure.
 * Values above 1 are the overshoot.
 */
export function springEasing(
  config: SpringConfig,
  points = 40,
): { easing: string; duration: number } {
  const step = 1000 / 120;
  const samples = solveSpring(config, step);
  const duration = Math.round((samples.length - 1) * step);
  const stride = Math.max(1, (samples.length - 1) / (points - 1));
  const stops: string[] = [];
  for (let i = 0; i < points; i++) {
    const index = Math.min(samples.length - 1, Math.round(i * stride));
    stops.push(String(Math.round(samples[index]! * 1000) / 1000));
    if (index === samples.length - 1) break;
  }
  return { easing: `linear(${stops.join(", ")})`, duration };
}

const cache = new Map<string, { easing: string; duration: number }>();
/** `springEasing`, cached, with a cubic-bezier fallback for browsers without `linear()`. */
export function springTiming(config: SpringConfig): {
  easing: string;
  duration: number;
} {
  const key = `${config.stiffness}/${config.damping}/${config.mass ?? 1}`;
  let timing = cache.get(key);
  if (!timing) {
    timing = springEasing(config);
    if (
      typeof CSS !== "undefined" &&
      !CSS.supports("transition-timing-function", "linear(0, 1)")
    )
      timing = {
        easing: "cubic-bezier(0.2, 0.9, 0.3, 1.15)",
        duration: Math.min(600, timing.duration),
      };
    cache.set(key, timing);
  }
  return timing;
}

const reduced = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays `keyframes` on `el` with a spring; with reduced motion only a 150ms fade (or nothing). */
export function springAnimate(
  el: Element,
  keyframes: Keyframe[],
  config: SpringConfig = SPRINGS.enter,
  options: {
    delay?: number;
    fill?: FillMode;
    composite?: CompositeOperation;
  } = {},
): Animation | undefined {
  if (typeof el.animate !== "function") return undefined;
  if (reduced()) {
    const fades = keyframes.some((frame) => "opacity" in frame);
    return fades
      ? el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 150,
          easing: "ease-out",
        })
      : undefined;
  }
  const { easing, duration } = springTiming(config);
  return el.animate(keyframes, {
    duration,
    easing,
    delay: options.delay ?? 0,
    fill: options.fill ?? "none",
    composite: options.composite,
  });
}

export interface SpringInOptions {
  /** Where it comes from: `top` (drops in, e.g. the newest item at the top of a list) or `bottom`. Default `top`. */
  from?: "top" | "bottom";
  /** Distance in px. Default 14. */
  distance?: number;
  /** Starting scale. Default 0.96. */
  scale?: number;
  delay?: number;
  config?: SpringConfig;
}

/**
 * The arrival of a new element: it rises (or drops) into place with a spring, growing from `scale`, from transparent. Opacity follows a plain ease (a spring would overshoot it).
 */
export function springIn(
  el: Element,
  options: SpringInOptions = {},
): Animation | undefined {
  const sign = (options.from ?? "top") === "top" ? -1 : 1;
  const distance = options.distance ?? 14;
  const motion = springAnimate(
    el,
    [
      {
        translate: `0 ${sign * distance}px`,
        scale: String(options.scale ?? 0.96),
      },
      { translate: "0 0", scale: "1" },
    ],
    options.config ?? SPRINGS.enter,
    { delay: options.delay },
  );
  if (!reduced() && typeof el.animate === "function")
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 260,
      easing: "ease-out",
      delay: options.delay ?? 0,
      fill: "backwards",
    });
  return motion;
}

/**
 * Moves elements from where they were to where they are now (FLIP) with a spring: `first` is what `measure` returned
 * before the change.
 */
export function springMove(
  elements: Iterable<HTMLElement>,
  first: Map<HTMLElement, DOMRect>,
  config: SpringConfig = SPRINGS.stack,
) {
  for (const el of elements) {
    const before = first.get(el);
    if (!before) continue;
    const after = el.getBoundingClientRect();
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    springAnimate(
      el,
      [{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }],
      config,
    );
  }
}

/** Where each element is now, for `springMove`. */
export function measure(
  elements: Iterable<HTMLElement>,
): Map<HTMLElement, DOMRect> {
  const rects = new Map<HTMLElement, DOMRect>();
  for (const el of elements) rects.set(el, el.getBoundingClientRect());
  return rects;
}

/**
 * Animates a list across a render: call `before()` before the change (e.g. in `willUpdate`) and `after(fresh)` once the
 * DOM is updated (`updated`), with the keys of the items that are new. New items arrive with `springIn`, the others
 * slide to their new place. Items are the elements matching `selector` under `root`, keyed by `data-key`.
 */
export class SpringList {
  #rects = new Map<string, DOMRect>();
  readonly root: () => ParentNode | null | undefined;
  readonly selector: string;
  readonly options: SpringInOptions;
  constructor(
    root: () => ParentNode | null | undefined,
    selector: string,
    options: SpringInOptions = {},
  ) {
    this.root = root;
    this.selector = selector;
    this.options = options;
  }

  #items(): HTMLElement[] {
    return [
      ...(this.root()?.querySelectorAll<HTMLElement>(this.selector) ?? []),
    ];
  }

  before() {
    this.#rects.clear();
    for (const el of this.#items()) {
      const key = el.dataset.key;
      if (key) this.#rects.set(key, el.getBoundingClientRect());
    }
  }

  after(fresh: Iterable<string>) {
    const added = new Set(fresh);
    let delay = 0;
    for (const el of this.#items()) {
      const key = el.dataset.key ?? "";
      if (added.has(key)) {
        springIn(el, {
          ...this.options,
          delay: (this.options.delay ?? 0) + delay,
        });
        delay += 40;
        continue;
      }
      const before = this.#rects.get(key);
      if (before) springMove([el], new Map([[el, before]]));
    }
    this.#rects.clear();
  }
}

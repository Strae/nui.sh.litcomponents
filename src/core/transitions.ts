/** Named enter transitions; exit plays them in reverse. Values are WAAPI keyframes. */
export const transitions = {
  fade: [{ opacity: 0 }, { opacity: 1 }],
  scale: [
    { opacity: 0, transform: "scale(0.95)" },
    { opacity: 1, transform: "scale(1)" },
  ],
  pop: [
    { opacity: 0, transform: "scale(0.9) translateY(-4px)" },
    { opacity: 1, transform: "scale(1) translateY(0)" },
  ],
  "slide-up": [
    { opacity: 0, transform: "translateY(16px)" },
    { opacity: 1, transform: "translateY(0)" },
  ],
  "slide-down": [
    { opacity: 0, transform: "translateY(-16px)" },
    { opacity: 1, transform: "translateY(0)" },
  ],
  "slide-left": [
    { opacity: 0, transform: "translateX(16px)" },
    { opacity: 1, transform: "translateX(0)" },
  ],
  "slide-right": [
    { opacity: 0, transform: "translateX(-16px)" },
    { opacity: 1, transform: "translateX(0)" },
  ],
  "drawer-left": [{ transform: "translateX(-100%)" }, { transform: "none" }],
  "drawer-right": [{ transform: "translateX(100%)" }, { transform: "none" }],
  "drawer-top": [{ transform: "translateY(-100%)" }, { transform: "none" }],
  "drawer-bottom": [{ transform: "translateY(100%)" }, { transform: "none" }],
} satisfies Record<string, Keyframe[]>;

export type TransitionName = keyof typeof transitions;

/** Whether the browser reports that the user asked to reduce motion. */
export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reads a theme duration token like `--nlc-motion-duration` from an element, in ms
 * (accepts `ms` or `s` values; `fallback` when unset or unparsable).
 */
export function themeDuration(
  el: Element,
  token = "--nlc-motion-duration",
  fallback = 200,
) {
  const raw = getComputedStyle(el).getPropertyValue(token).trim();
  const n = parseFloat(raw);
  if (Number.isNaN(n)) return fallback;
  return raw.endsWith("ms") ? n : n * 1000;
}

/**
 * Plays a named (or custom) transition on `el` with the Web Animations API (`out` plays
 * the keyframes in reverse). Running animations on `el` are cancelled first; the final
 * keyframe is not kept, so the element's own styles apply afterwards. Resolves when
 * finished or cancelled; instant when the user prefers reduced motion.
 */
export async function runTransition(
  el: Element,
  name: TransitionName | Keyframe[],
  direction: "in" | "out",
  duration = themeDuration(el),
) {
  if (prefersReducedMotion() || duration <= 0) return;
  const frames = typeof name === "string" ? transitions[name] : name;
  el.getAnimations().forEach((a) => a.cancel());
  const anim = el.animate(frames, {
    duration,
    easing:
      getComputedStyle(el).getPropertyValue("--nlc-motion-easing") || "ease",
    direction: direction === "in" ? "normal" : "reverse",
    fill: "both",
  });
  try {
    await anim.finished;
  } catch {
    /* cancelled by a newer transition */
  } finally {
    anim.cancel();
  }
}

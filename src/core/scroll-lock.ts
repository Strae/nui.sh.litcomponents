// Reference-counted page scroll lock (nested modals/drawers).
let locks = 0;
let saved = { overflow: "", paddingRight: "" };

/**
 * Hides the page scrollbar (first lock only) and pads the root by the scrollbar width so
 * the layout does not jump. Each call must be paired with `unlockScroll()`.
 */
export function lockScroll() {
  if (locks++ > 0) return;
  const html = document.documentElement;
  const gap = window.innerWidth - html.clientWidth;
  saved = {
    overflow: html.style.overflow,
    paddingRight: html.style.paddingRight,
  };
  html.style.overflow = "hidden";
  // Keep layout stable when the scrollbar disappears.
  if (gap > 0) html.style.paddingRight = `${gap}px`;
}

/** Releases one lock; the last one restores the root's original inline styles. */
export function unlockScroll() {
  if (locks === 0 || --locks > 0) return;
  const html = document.documentElement;
  html.style.overflow = saved.overflow;
  html.style.paddingRight = saved.paddingRight;
}

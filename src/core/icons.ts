import { svg } from "lit";

// Minimal built-in icons (stroke = currentColor). Replace them through slots when needed.
const icon = (d: ReturnType<typeof svg>) =>
  svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const iconClose = /* @__PURE__ */ icon(
  svg`<path d="M18 6 6 18M6 6l12 12"/>`,
);
export const iconResize = /* @__PURE__ */ icon(
  svg`<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>`,
);
export const iconCheck = /* @__PURE__ */ icon(svg`<path d="M5 12l5 5L20 7"/>`);
export const iconMinus = /* @__PURE__ */ icon(svg`<path d="M5 12h14"/>`);
export const iconPlus = /* @__PURE__ */ icon(svg`<path d="M12 5v14M5 12h14"/>`);
export const iconChevronDown = /* @__PURE__ */ icon(
  svg`<path d="m6 9 6 6 6-6"/>`,
);
export const iconChevronUp = /* @__PURE__ */ icon(
  svg`<path d="m18 15-6-6-6 6"/>`,
);
export const iconChevronLeft = /* @__PURE__ */ icon(
  svg`<path d="m15 18-6-6 6-6"/>`,
);
export const iconChevronRight = /* @__PURE__ */ icon(
  svg`<path d="m9 18 6-6-6-6"/>`,
);
export const iconEye = /* @__PURE__ */ icon(
  svg`<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>`,
);
export const iconEyeOff = /* @__PURE__ */ icon(
  svg`<path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.8-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>`,
);
export const iconUpload = /* @__PURE__ */ icon(
  svg`<path d="M12 16V4m0 0-4 4m4-4 4 4M4 20h16"/>`,
);
export const iconInfo = /* @__PURE__ */ icon(
  svg`<circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4h.01"/>`,
);
export const iconCopy = /* @__PURE__ */ icon(
  svg`<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>`,
);
export const iconImage = /* @__PURE__ */ icon(
  svg`<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>`,
);

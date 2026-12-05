import { unsafeCSS, type CSSResult } from "lit";

const SIZES = ["xs", "sm", "md", "lg", "xl"];
const HEADINGS = [1, 2, 3, 4, 5, 6];

/**
 * The CSS of the `text-area-scale` Sass mixin, for components whose styles are written in TypeScript: the type tokens
 * captured on `:host` and redefined on its direct children multiplied by `variable` (default 1), which the children set
 * back to 1 so a nested component of the same area does not scale twice.
 */
export function textAreaScale(variable: string): CSSResult {
  const capture =
    `--_ta-k:var(${variable},1);` +
    SIZES.map((z) => `--_ta-${z}:var(--nlc-font-size-${z});`).join("") +
    HEADINGS.map((h) => `--_ta-h${h}:var(--nlc-heading-h${h});`).join("") +
    "font-size:calc(1em * var(--_ta-k));";
  const apply =
    SIZES.map(
      (z) => `--nlc-font-size-${z}:calc(var(--_ta-${z}) * var(--_ta-k));`,
    ).join("") +
    HEADINGS.map(
      (h) => `--nlc-heading-h${h}:calc(var(--_ta-h${h}) * var(--_ta-k));`,
    ).join("") +
    `${variable}:1;`;
  return unsafeCSS(`:host{${capture}}:host>*{${apply}}`);
}

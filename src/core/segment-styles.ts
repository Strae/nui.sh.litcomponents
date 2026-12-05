import { css } from "lit";

/**
 * Colors of the kinds of things a guided editor shows (a path segment, a legend entry, a block): the same outlined chips
 * everywhere (path picker, condition builder, legend, timeline blocks). The same colors as `nlc-token-field` (five fixed hues, mixed with the text color so they stay readable in light and dark); `--nlc-token-*` override them.
 *
 * - `root` / `container`: where a value lives (`input`, `context`, `fields`) or a rule or operator — orange
 * - `entity`: an entity type, a record or a named variable — blue
 * - `field`: a field or an input — violet
 * - `value`: a type or a value — teal
 * - `system`: services, outputs and pages — green
 */
export const segmentStyles = css`
  :host {
    --_seg-root: var(
      --nlc-token-root,
      color-mix(in srgb, #ea580c 78%, var(--nlc-color-text, #222))
    );
    --_seg-entity: var(
      --nlc-token-entity,
      color-mix(in srgb, #2563eb 78%, var(--nlc-color-text, #222))
    );
    --_seg-field: var(
      --nlc-token-field,
      color-mix(in srgb, #7c3aed 78%, var(--nlc-color-text, #222))
    );
    --_seg-value: var(
      --nlc-token-value,
      color-mix(in srgb, #0d9488 78%, var(--nlc-color-text, #222))
    );
    --_seg-system: var(
      --nlc-token-system,
      color-mix(in srgb, #16a34a 78%, var(--nlc-color-text, #222))
    );
  }
  .seg {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.05rem 0.45rem;
    border: 1px solid color-mix(in srgb, currentColor 55%, transparent);
    border-radius: 5px;
    background: color-mix(
      in srgb,
      currentColor 7%,
      var(--nlc-color-card, #fff)
    );
    font: 600 0.78rem var(--nlc-font-family-monospace, ui-monospace, monospace);
    white-space: nowrap;
    line-height: 1.5;
  }
  .seg.root,
  .seg.container {
    color: var(--_seg-root);
  }
  .seg.entity {
    color: var(--_seg-entity);
  }
  .seg.field {
    color: var(--_seg-field);
  }
  .seg.value {
    color: var(--_seg-value);
  }
  .seg.system {
    color: var(--_seg-system);
  }
  .seg.free {
    color: var(--nlc-color-text-muted, #666);
    border-style: dashed;
    background: var(--nlc-color-card, #fff);
  }
`;

/** CSS class of a path segment by its kind (`free`: a typed segment of an unknown shape). */
export function segmentClass(kind: string | undefined): string {
  return kind === "root" ||
    kind === "container" ||
    kind === "entity" ||
    kind === "field" ||
    kind === "value" ||
    kind === "system"
    ? kind
    : "free";
}

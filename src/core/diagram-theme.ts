import { css } from "lit";

/**
 * Dark palette for Pele diagrams, derived from the active preset's primary and chart colors. It stays dark regardless of
 * the app's light/dark scheme and updates without re-rendering the SVG. Used by `nlc-diagram` for the drawing and the zoom
 * controls laid on it.
 */
export const peleThemeStyles = css`
  .canvas,
  .frame {
    --pele-bg: color-mix(
      in srgb,
      #111 90%,
      var(--nlc-color-primary, #c4623f) 10%
    );
    --pele-fg: #f5f5f5;
    --pele-muted: #c4c4c4;
    --pele-line: #a4a4a4;
    --pele-surface: color-mix(
      in srgb,
      #191919 88%,
      var(--nlc-color-primary, #c4623f) 12%
    );
    --pele-surface-alt: color-mix(
      in srgb,
      var(--nlc-color-border, #ccc) 35%,
      transparent
    );
    --pele-border: #747474;
    --pele-series-1: color-mix(
      in srgb,
      var(--nlc-color-chart-1, #c4623f) 72%,
      white
    );
    --pele-series-2: color-mix(
      in srgb,
      var(--nlc-color-chart-2, #4f8ef7) 72%,
      white
    );
    --pele-series-3: color-mix(
      in srgb,
      var(--nlc-color-chart-3, #2fb87a) 72%,
      white
    );
    --pele-series-4: color-mix(
      in srgb,
      var(--nlc-color-chart-4, #e5b800) 72%,
      white
    );
    --pele-series-5: color-mix(
      in srgb,
      var(--nlc-color-chart-5, #9b6bf0) 72%,
      white
    );
    --pele-series-6: var(--pele-series-1);
    --pele-series-7: var(--pele-series-2);
    --pele-series-8: var(--pele-series-3);
    --pele-accent: color-mix(
      in srgb,
      var(--nlc-color-primary, #c4623f) 65%,
      white
    );
  }
  .frame svg {
    display: block;
    max-width: none !important;
    margin-inline: auto;
  }
`;

/** Colors that change between light and dark schemes. */
export interface SchemeColors {
  /** Page background. */
  bg: string;
  /** Raised/secondary surfaces (paper, hover backgrounds, code blocks). */
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  /** Backdrop of overlays and modals. */
  overlay: string;
  focusRing: string;
  /** Accent colors, usable on most components through the `color` attribute. */
  primary: string;
  neutral: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  /** Readable text on top of the matching accent color. */
  onPrimary: string;
  onNeutral: string;
  onSuccess: string;
  onWarning: string;
  onDanger: string;
  onInfo: string;
  /*
   * shadcn/tweakcn semantic pairs (`--nlc-color-card`, `--nlc-color-card-foreground`...).
   * `destructive`/`destructiveForeground` and `ring` are not separate keys: they are
   * emitted as aliases of `danger`/`onDanger` and `focusRing`.
   */
  /** Raised panels: card, paper, notification. */
  card: string;
  cardForeground: string;
  /** Floating panels: popover, menu, select dropdowns, tooltips. */
  popover: string;
  popoverForeground: string;
  /** Subdued backgrounds (shadcn `muted`; `surface` is the nlc counterpart). */
  muted: string;
  mutedForeground: string;
  /** Hover/selected backgrounds of list items and ghost controls. */
  accent: string;
  accentForeground: string;
  /** Secondary (low emphasis) buttons and chips. */
  secondary: string;
  secondaryForeground: string;
  /** Borders of form fields. */
  input: string;
  /** Data visualization series, emitted as `--nlc-color-chart-1..5`. */
  chart: [string, string, string, string, string];
  /** App shell side panels (`nlc-app-shell` navbar and aside). */
  sidebarBackground: string;
  sidebarForeground: string;
  sidebarPrimary: string;
  sidebarPrimaryForeground: string;
  sidebarAccent: string;
  sidebarAccentForeground: string;
  sidebarBorder: string;
  sidebarRing: string;
  /*
   * Scheme tokens outside the `--nlc-color-*` family: optional, derived by `createTheme` when a preset leaves them
   * out, emitted under their own names.
   */
  /**
   * Background under the app shell columns, `--nlc-shell-canvas`. Default: derived from `card` and `bg` (see
   * `shellCanvas` in `color.ts`): clearly darker than light columns, lighter than dark ones.
   */
  shellCanvas?: string;
  /**
   * Row tints of grouped tables by nesting level (outermost first), `--nlc-table-group-bg-1..3`: heading, rows and
   * subtotal of a group share the tint of its level. Sand/paper tones (the border family), never the primary.
   * Default: `card` mixed in OKLab with 20%, 40% and 60% of `border`.
   */
  tableGroupBg?: [string, string, string];
  /**
   * Vertical bars on the start edge of grouped rows, one per containing level, `--nlc-table-group-bar-1..3`
   * (outermost first). Default: `border` mixed with 35%, 18% and 0% of `text`.
   */
  tableGroupBar?: [string, string, string];
  /**
   * Overlay of the alternate rows inside a group (the stripes restart in every group), `--nlc-table-group-stripe`.
   * Default: `text` at 3%.
   */
  tableGroupStripe?: string;
}

/** The `SchemeColors` keys emitted under their own names instead of `--nlc-color-*`. */
export type SchemeTokenKey =
  "shellCanvas" | "tableGroupBg" | "tableGroupBar" | "tableGroupStripe";

export type SizeScale = {
  xs: string;
  sm: string;
  md: string;
  lg: string;
  xl: string;
};

export interface ThemePreset {
  colors: { light: SchemeColors; dark: SchemeColors };
  radius: SizeScale & { full: string };
  space: SizeScale;
  /** Heights of interactive controls (buttons, inputs...). */
  control: SizeScale & {
    /** Minimum hit area on coarse pointers (touch). */
    touch: string;
  };
  font: {
    family: string;
    familyMono: string;
    familySerif: string;
    /** Narrow face for dense chrome (top bar, subtotals); optional. */
    familyCondensed?: string;
    weightRegular: string;
    weightMedium: string;
    weightBold: string;
    lineHeight: string;
    letterSpacing: string;
  };
  /** Optional Google Fonts stylesheet requested by a converted Tweakcn theme. */
  fontSource?: "google";
  /** Shared form-field appearance; can be overridden per instance with --nlc-input-*. */
  input: {
    bg: string;
    color: string;
    borderColor: string;
    focusColor: string;
    radius: string;
    shadow: string;
    focusShadow: string;
  };
  fontSize: SizeScale;
  heading: {
    h1: string;
    h2: string;
    h3: string;
    h4: string;
    h5: string;
    h6: string;
    lineHeight: string;
    weight: string;
  };
  shadow: SizeScale;
  container: SizeScale;
  zIndex: {
    sticky: string;
    dropdown: string;
    overlay: string;
    modal: string;
    popover: string;
    toast: string;
    tooltip: string;
  };
  motion: {
    durationFast: string;
    duration: string;
    durationSlow: string;
    easing: string;
  };
  /**
   * Extra CSS added with the theme, for looks that tokens alone can't express
   * (typically `::part()` rules). Applied document-wide.
   */
  css?: string;
  /** Free-form extra tokens, emitted as `--nlc-<group>-<key>`. */
  [extra: string]: unknown;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
export type ThemeConfig = DeepPartial<ThemePreset>;
export type Scheme = "light" | "dark" | "auto";
export type Size = "xs" | "sm" | "md" | "lg" | "xl";
export type Color =
  "primary" | "neutral" | "success" | "warning" | "danger" | "info";

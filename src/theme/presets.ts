import type { SchemeColors, ThemePreset } from "./types";

const c = (name: string) => `var(--nlc-color-${name})`;

/**
 * shadcn semantic colors as references to the base tokens, so a theme that only sets
 * `bg`, `surface`, `border`... keeps cards, popovers, fields and sidebars consistent.
 * Presets (and `fromTweakcn`) override them with their own values.
 */
export const semanticColors = {
  card: c("bg"),
  cardForeground: c("text"),
  popover: c("bg"),
  popoverForeground: c("text"),
  muted: c("surface"),
  mutedForeground: c("text-muted"),
  accent: c("surface"),
  accentForeground: c("text"),
  secondary: c("surface"),
  secondaryForeground: c("text"),
  input: c("border"),
  sidebarBackground: c("bg"),
  sidebarForeground: c("text"),
  sidebarPrimary: c("primary"),
  sidebarPrimaryForeground: c("on-primary"),
  sidebarAccent: c("surface"),
  sidebarAccentForeground: c("text"),
  sidebarBorder: c("border"),
  sidebarRing: c("focus-ring"),
} satisfies Partial<SchemeColors>;

/**
 * Default theme: the shadcn/ui proportions shown by the tweakcn theme previews (radius
 * 0.625rem, 36px controls with 14px text, Tailwind shadows, semibold headings, Inter),
 * with the base palette. Tweakcn presets keep these sizes unless they set their
 * own radius, spacing or shadows.
 */
export const defaultPreset: ThemePreset = {
  colors: {
    light: {
      bg: "#ffffff",
      surface: "#f1f3f5",
      text: "#212529",
      textMuted: "#868e96",
      border: "#ced4da",
      overlay: "rgb(0 0 0 / 0.6)",
      focusRing: "#4dabf7",
      primary: "#228be6",
      neutral: "#495057",
      success: "#40c057",
      warning: "#fab005",
      danger: "#fa5252",
      info: "#15aabf",
      onPrimary: "#ffffff",
      onNeutral: "#ffffff",
      onSuccess: "#ffffff",
      onWarning: "#212529",
      onDanger: "#ffffff",
      onInfo: "#ffffff",
      ...semanticColors,
      chart: ["#228be6", "#12b886", "#fab005", "#7950f2", "#fa5252"],
    },
    dark: {
      bg: "#1a1b1e",
      surface: "#2c2e33",
      text: "#c9c9c9",
      textMuted: "#909296",
      border: "#424242",
      overlay: "rgb(0 0 0 / 0.75)",
      focusRing: "#1c7ed6",
      primary: "#339af0",
      neutral: "#868e96",
      success: "#51cf66",
      warning: "#fcc419",
      danger: "#ff6b6b",
      info: "#22b8cf",
      onPrimary: "#ffffff",
      onNeutral: "#ffffff",
      onSuccess: "#1a1b1e",
      onWarning: "#1a1b1e",
      onDanger: "#ffffff",
      onInfo: "#1a1b1e",
      ...semanticColors,
      chart: ["#4dabf7", "#38d9a9", "#ffd43b", "#9775fa", "#ff8787"],
    },
  },
  // shadcn's `--radius: 0.625rem`: sm = radius - 4px, md = - 2px, lg = radius, xl = + 4px.
  radius: {
    xs: "4px",
    sm: "6px",
    md: "8px",
    lg: "10px",
    xl: "14px",
    full: "9999px",
  },
  space: { xs: "4px", sm: "8px", md: "16px", lg: "20px", xl: "32px" },
  // shadcn buttons and inputs: h-8 (sm), h-9 (default), h-10 (lg).
  control: {
    xs: "28px",
    sm: "32px",
    md: "36px",
    lg: "40px",
    xl: "44px",
    touch: "44px",
  },
  font: {
    family:
      'Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    familyMono:
      'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
    familySerif: 'Georgia, "Times New Roman", serif',
    weightRegular: "400",
    weightMedium: "500",
    weightBold: "700",
    lineHeight: "1.5",
    letterSpacing: "normal",
  },
  input: {
    bg: "var(--nlc-color-bg)",
    color: "var(--nlc-color-text)",
    borderColor: "var(--nlc-color-input)",
    focusColor: "var(--nlc-color-focus-ring)",
    radius: "var(--nlc-radius-md)",
    shadow: "var(--nlc-shadow-xs)",
    focusShadow:
      "0 0 0 3px color-mix(in srgb, var(--nlc-color-focus-ring) 50%, transparent)",
  },
  fontSize: {
    xs: "0.75rem",
    sm: "0.875rem",
    md: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
  },
  // shadcn typography: text-4xl, 3xl, 2xl, xl, lg, base; semibold.
  heading: {
    h1: "2.25rem",
    h2: "1.875rem",
    h3: "1.5rem",
    h4: "1.25rem",
    h5: "1.125rem",
    h6: "1rem",
    lineHeight: "1.2",
    weight: "600",
  },
  // Tailwind's shadow-xs … shadow-xl (the shadcn defaults).
  shadow: {
    xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  },
  container: {
    xs: "540px",
    sm: "720px",
    md: "960px",
    lg: "1140px",
    xl: "1320px",
  },
  zIndex: {
    sticky: "100",
    dropdown: "300",
    overlay: "400",
    modal: "500",
    popover: "600",
    toast: "700",
    tooltip: "800",
  },
  motion: {
    durationFast: "100ms",
    duration: "200ms",
    durationSlow: "300ms",
    easing: "cubic-bezier(0.2, 0, 0, 1)",
  },
};

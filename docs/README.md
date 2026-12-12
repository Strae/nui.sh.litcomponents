# SharedLitComponents (`nui.sh.litcomponents`, `nlc`)

Last updated: 2026-12-05

Nice Web Components are mobile-first, themeable web components built with
[Lit](https://lit.dev) and Sass. Use them with plain HTML, React, Vue, Angular,
Svelte, or any other framework that supports custom elements.

- **Light**: every component can be imported alone; the runtime dependency
  is `lit`. The exceptions: the code editor of
  [json-input](components/json-input.md), CodeMirror 6 (`@codemirror/*`,
  `@lezer/highlight`), loaded on demand by that entry only; the engine of
  [data-table](components/data-table.md), TanStack Table (`@tanstack/table-core`,
  about 16 kB gzip, in the data-table entry only); and TanStack Virtual
  (`@tanstack/virtual-core`, about 10 kB gzip), loaded on demand by the virtual
  mode of data-table and by `VirtualListController`; and ProseMirror
  (`prosemirror-*`), the editing engine of [rich-text](components/rich-text.md),
  loaded on demand by that entry only. They stay external in `dist/` (the host's
  bundler includes them once).
- **Themes**: light, dark and custom themes from one configuration object.
- **Customizable**: theme tokens, per-instance custom properties, `::part()`
  and slots.
- **Accessible**: WAI-ARIA patterns, keyboard, visible focus,
  `prefers-reduced-motion`.
- **Native forms**: fields take part in `<form>` (value, validation, reset).
- **Numeric fields**: compact by default, horizontally resizable and set in the selected theme's monospace font.
- **No data requests**: no component fetches application data. Data comes from attributes,
  properties, slots or child elements; changes are reported with events. The host
  application loads and supplies data. Tweakcn
  themes optionally request their chosen font from Google Fonts. Themes
  applied to shadow roots can load different fonts alongside the document
  theme and reuse the same stylesheet when they choose the same font.

Every component has its own page under [components/](components/) with its
properties and attributes (type, default, reflection), methods, events,
slots, CSS parts and custom properties, the demo markup and usage examples. Shared behaviour (form fields, comboboxes, buttons, style props)
is in [Base-classes](Base-classes.md). The same information is in each
component's JSDoc and in the generated `custom-elements.json` (Custom
Elements Manifest, also read by editors).

## Install and use

```sh
npm install nui.sh.litcomponents
```

Evergreen browsers are required (Popover API, `ElementInternals`,
`color-mix()`).

```js
import "nui.sh.litcomponents/button"; // only what is needed (recommended)
import "nui.sh.litcomponents/text-input";
// import "nui.sh.litcomponents";          // or everything
```

```html
<nlc-text-input label="Email" type="email" required></nlc-text-input>
<nlc-button type="submit">Send</nlc-button>
```

In Lit templates, pass arrays and objects as properties and listen to the
native-like events:

```ts
html`<nlc-select
  label="Currency"
  .data=${[
    { value: "EUR", label: "Euro" },
    { value: "USD", label: "US dollar" },
  ]}
  .value=${this.currency}
  @change=${(e: Event) => (this.currency = (e.target as HTMLInputElement).value)}
></nlc-select>`;
```

The primitives for writing new components (base class, form base, combobox,
positioning, focus trap, transitions, spring motion, color and date utilities) are in
`nui.sh.litcomponents/core` (spring motion: see [notification](components/notification.md#spring-motion-for-lists)).

`VirtualListController` (`core/virtual-list.ts`) draws only the visible items of a long list in any Lit host, inside
whatever ancestor scrolls (also across shadow roots, e.g. the body of a column): in `render()`, `items()` gives the
items to draw (each element gets `data-index`) and `padding()` the space of the others (`margin-top` /
`margin-bottom` of the list). Items are measured once drawn (any height, the list's `row-gap` kept) and measured
again when the list's width changes. TanStack Virtual is loaded on first use; until then the first 12 items are drawn.

## Theme

Components apply the default theme if the host has not applied a theme. To customize it:

```js
import { createTheme, applyBaseline } from "nui.sh.litcomponents/theme";

const theme = createTheme(
  {
    colors: { light: { primary: "#7950f2" }, dark: { primary: "#9775fa" } },
    radius: { md: "12px" },
    font: { family: "Inter, sans-serif" },
  },
  { storageKey: "my-app-scheme" }, // remembers the light/dark choice
).apply();

applyBaseline(); // optional CSS reset (body, box-sizing…)
theme.setScheme("dark"); // "light" | "dark" | "auto"
theme.toggleScheme();
```

- Base tokens used by custom themes: the shadcn/ui proportions of the [tweakcn](https://tweakcn.com)
  theme previews, which tweakcn presets keep unless they set their own radius,
  spacing or shadows: radius xs 4px, sm 6px, md 8px, lg 10px, xl 14px
  (shadcn's `--radius: 0.625rem`); control heights xs 28px, sm 32px, md 36px,
  lg 40px, xl 44px (the 44px touch minimum still applies on coarse pointers)
  with 14px text from sm to lg, as shadcn's `text-sm` buttons and inputs;
  inputs with `shadow-xs` and a 3px focus ring; Tailwind's `shadow-xs` …
  `shadow-xl`; line height 1.5; Inter first in `font.family` (the app loads
  the font; system fonts otherwise); semibold headings h1 2.25rem → h6 1rem;
  `nlc-card` with `rounded-xl` radius and `lg` padding. Uppercase
  micro-labels are not forced: use `::part(label)` or a preset where needed.
- Themes: `tweakcnThemeCatalog` contains Default, Notebook, and Nature.
  Convert a preset with `fromTweakcn` and customize it with `.extend({...})`.
  Theme configs also support extra CSS for styles that need selectors such as
  `::part()`.

- Tokens (`src/theme/types.ts`): scheme colors (`bg`, `surface`, `text`,
  `textMuted`, `border`, `overlay`, `focusRing`, the accents `primary`,
  `neutral`, `success`, `warning`, `danger`, `info` and their `on*` text
  colors), `radius`, `space`, `control` heights (with the `touch` minimum
  hit area), `font` (sans, serif, monospace and letter spacing), `input` (shared
  form-field background, color, border, focus, radius and shadows), `fontSize`,
  `heading`, `shadow`, `container`, `zIndex`.
  The `-hover` and `-light` variants of every color are computed.
- shadcn semantic colors (`--nlc-color-<name>`): `card`/`cardForeground`
  (card, paper, notification), `popover`/`popoverForeground` (dropdowns,
  menus, popovers), `muted`/`mutedForeground`, `accent`/`accentForeground`,
  `secondary`/`secondaryForeground`, `input` (field borders), `chart`
  (five series, `--nlc-color-chart-1..5`) and the `sidebar*` colors
  (`sidebarBackground`, `sidebarForeground`, `sidebarPrimary`,
  `sidebarPrimaryForeground`, `sidebarAccent`, `sidebarAccentForeground`,
  `sidebarBorder`, `sidebarRing`; navbar and aside of `nlc-app-shell`).
  `--nlc-color-destructive`, `--nlc-color-destructive-foreground` and
  `--nlc-color-ring` are aliases of `danger`, `onDanger` and `focusRing`. In
  `defaultPreset` they reference the base tokens (`card` is `bg`, `muted` is
  `surface`, `input` is `border`…), so a theme that only sets the base colors
  stays consistent; `chart` replaces the whole list when overridden.
- Scheme tokens with their own names (optional `SchemeColors` keys, per
  scheme; `createTheme` derives the ones a preset leaves out, so **every**
  preset and catalog theme declares them in both schemes):

  | Key                | Custom property              | Meaning and default                                                                                                                                                                                                        |
  | ------------------ | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `shellCanvas`      | `--nlc-shell-canvas`         | Background under the app shell columns. Derived from `card` and `bg` in OKLCH: light columns → the page hue 0.31 darker than the page, 4.3× its chroma; dark columns → 0.13 lighter than the columns, 1.4× the page chroma |
  | `tableGroupBg`     | `--nlc-table-group-bg-1..3`  | Row tint of a group by nesting level (outermost first): heading, rows and subtotal share it. Sand/paper tones, never the primary. Default: `card` with 20%, 40%, 60% of `border` (OKLab)                                   |
  | `tableGroupBar`    | `--nlc-table-group-bar-1..3` | The vertical bar of each containing level on the start edge of grouped rows. Default: `border` with 35%, 18%, 0% of `text`                                                                                                 |
  | `tableGroupStripe` | `--nlc-table-group-stripe`   | Overlay of the alternate rows inside a group (the stripes restart in every group). Default: `text` at 3%                                                                                                                   |

  The default theme’s derived canvas uses `#9e9175` under white columns, `#4a4a55` under `#292930`. A canvas whose
  colors cannot be read (`var()`, `color-mix()`) falls back to
  `color-mix(in oklab, card 70%, text)`. The grouped table tokens are used by
  `nlc-data-table` and `nlc-entity-items`; see [nlc-data-table](components/data-table.md#nested-groups).

### tweakcn / shadcn themes (copy and paste)

`fromTweakcn()` turns a shadcn theme into an nlc theme configuration. It maps
typography, spacing, shadows, radius, semantic colors and shared form-field
styles to nlc tokens. A named Google Font is loaded when the theme is applied;
if the stylesheet is unavailable, the font stack falls back. On
[tweakcn](https://tweakcn.com) open _Code_, copy the CSS (Tailwind v4 or v3)
and paste it:

```js
import { createTheme, fromTweakcn } from "nui.sh.litcomponents/theme";

const css = `:root { --background: oklch(1 0 0); --primary: oklch(0.205 0 0); … }
.dark { --background: oklch(0.145 0 0); … }`;
createTheme(fromTweakcn(css)).apply();
```

| shadcn                                                 | nlc                                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `--background` / `--foreground`                        | `bg` / `text`                                                                                     |
| `--card*` / `--popover*`                               | `card` / `popover` (+ `Foreground`)                                                               |
| `--muted` / `--muted-foreground`                       | `muted` and `surface` / `mutedForeground`, `textMuted` and `neutral`                              |
| `--primary*` / `--secondary*` / `--accent*`            | `primary`, `onPrimary` / `secondary*` / `accent*`                                                 |
| `--destructive*`                                       | `danger` / `onDanger`                                                                             |
| `--border` / `--input` / `--ring`                      | `border` / `input` / `focusRing`; shared field border and focus styling                           |
| `--radius`                                             | `radius`: xs = r-6, sm = r-4, md = r-2, lg = r, xl = r+4 (never negative); also sets field radius |
| `--chart-1..5`                                         | `chart`                                                                                           |
| `--sidebar` (or `--sidebar-background`), `--sidebar-*` | `sidebarBackground`, `sidebar*`                                                                   |
| `--font-sans` / `--font-serif` / `--font-mono`         | `font.family` / `font.familySerif` / `font.familyMono` (sans font loaded from Google Fonts)       |
| `--letter-spacing` / `--tracking-normal`               | `font.letterSpacing`                                                                              |
| `--spacing`                                            | nlc `space` scale                                                                                 |
| `--shadow-xs..xl`                                      | `shadow` (dark shadows, when different, go to `css`) and form-field shadows                       |
| `--success*`, `--warning*`, `--info*` (if present)     | `success`, `warning`, `info` (+ `on*`)                                                            |
| `--font-condensed` (nlc extension)                     | `font.familyCondensed`, emitted as `--nlc-font-family-condensed`                                  |
| `--input-background` (nlc extension)                   | `input.bg`, the fill of the form fields (default: the page `bg`)                                  |

- `:root` gives the light colors and `.dark` the dark ones; without `.dark`
  the same colors are used in both schemes.
- Values pass through unchanged (`oklch()`, `hsl()`, `rgb()`, hex);
  `var(--x)` between shadcn variables is resolved and shadcn v3 HSL channels
  (`240 10% 4%`) are wrapped in `hsl()`.
- shadcn has no success/warning/info: they keep the nlc defaults.
- Tailwind `@theme` and `@apply` rules are dropped; an `@import` is not copied,
  because the font family is loaded as a Google Fonts stylesheet from the
  mapped `font-sans` value. Other CSS rules are kept in `css`.
- Variables named `nlc-*` (not tweakcn keys) pass through as `--nlc-*` custom
  properties of their scheme, for component tokens shadcn has no name for
  (`"nlc-dock-bg"`, `"nlc-table-header-bg"`…): in `theme` for both schemes, in
  `light` / `dark` for one (one set in `light` only is `initial` in dark, so the
  component's own default applies there). The scheme tokens
  `nlc-shell-canvas`, `nlc-table-group-bg-1..3`, `nlc-table-group-bar-1..3`
  and `nlc-table-group-stripe` are read into `shellCanvas`, `tableGroupBg`,
  `tableGroupBar` and `tableGroupStripe` of their own scheme instead (never
  copied from light to dark): one a scheme leaves out is derived for it.
- The JSON form works too: `fromTweakcn({ light: {...}, dark: {...} })`, with
  or without the leading `--`, or tweakcn's registry item (`{ cssVars }`).
- Fine-tune the result with `.extend()`:
  `createTheme(fromTweakcn(css)).extend({ colors: { light: { success: "#2f9e44" } } })`.
- A theme for one section: `createTheme(config, { selector: ".admin" }).apply()`;
  a scheme for one section: `<div data-nlc-scheme="dark">…</div>`.
- No flash at startup: put `colorSchemeScript("my-app-scheme")` in a
  `<script>` in the `<head>`.

### Bundled theme catalog

Storybook and the playground open with the **Default** theme. Both also offer
**Notebook** and **Nature**, in light and dark schemes. Applications can apply
the same presets directly:

```js
import {
  createTheme,
  fromTweakcn,
  tweakcnThemeCatalog,
} from "nui.sh.litcomponents/theme";

createTheme(fromTweakcn(tweakcnThemeCatalog["default"].cssVars)).apply();
```

The [third-party notices](../THIRD-PARTY-NOTICES.md) record the sources
and license for Notebook and Nature.

## Strings (i18n)

Default user-facing strings (mostly accessible names: "Close", "Clear",
"Nothing found", "Previous page"…) are in English. Translate them once per
app, before the components are created:

```js
import { setStrings, itStrings, enStrings } from "nui.sh.litcomponents/core";

setStrings(itStrings); // built-in Italian dictionary
setStrings({ nothingFound: "Niente" }); // or single keys (`NlcStrings`)
setStrings(enStrings); // back to the English defaults
```

Per-instance attributes and slots (`close-label`, `nothing-found`,
`show-label`…) always win over these defaults.

## Customization

| Level          | How                                                      | Example                                                     |
| -------------- | -------------------------------------------------------- | ----------------------------------------------------------- |
| Project        | theme tokens                                             | `createTheme({ radius: { md: "12px" } })`                   |
| Instance       | custom properties `--nlc-<component>-*` / `--nlc-accent` | `<nlc-button style="--nlc-accent: #e64980">`                |
| Structure      | `::part()`                                               | `nlc-text-input::part(label) { text-transform: uppercase }` |
| Content        | slots                                                    | `<span slot="label">Label <b>custom</b></span>`             |
| Strings        | `setStrings()` (app) / label attributes (instance)       | `setStrings(itStrings)`, `<nlc-modal close-label="Chiudi">` |
| Order of parts | `order` attribute of fields                              | `<nlc-text-input order="helper label input">`               |

### Scrollbars

Every scrollbar (document and inside components) follows the theme: the standard
`scrollbar-width` / `scrollbar-color` are used everywhere, and the
`::-webkit-scrollbar` rules (rounded thumb) are added only inside
`@supports not (scrollbar-color: auto)`, for old WebKit/Blink. The theme's CSS
(`createTheme`) styles the document; `styles/base.scss` (mixin `scrollbar` in
`styles/_mixins.scss`) styles shadow roots. Optional tokens, by default derived
from the text color: `--nlc-scrollbar-thumb`, `--nlc-scrollbar-thumb-hover`,
`--nlc-scrollbar-track`, `--nlc-scrollbar-size` (`thin` | `auto` | `none`),
`--nlc-scrollbar-width` (px, old WebKit) and `--nlc-scrollbar-radius`.
`nlc-scroll-area` keeps its own `--nlc-scroll-area-thumb`.

### Text size by category and density

On top of the root font size (the global text size), the theme's CSS
(`createTheme`, `TEXT_SCALES_CSS` in `theme/create-theme.ts`) lets three factors
scale a kind of text everywhere: `--nlc-text-scale-headings` (`--nlc-heading-h1..h6`),
`--nlc-text-scale-body` (`--nlc-font-size-md|lg|xl`) and
`--nlc-text-scale-secondary` (`--nlc-font-size-xs|sm`). `:root` keeps the theme
values as `--nlc-base-*` and `body` redefines the tokens as
`calc(base * factor)`, so nothing is cyclic; every factor defaults to 1.

An area of the screen scales all of its text with its own factor:
`--nlc-table-text-scale` (`nlc-table`, `nlc-data-table`, `nlc-entity-items`),
`--nlc-modal-text-scale` (`nlc-modal`), `--nlc-notification-text-scale`
(`nlc-notification`). The Sass mixin
`text-area-scale($var, $host: ":host")` (`styles/_mixins.scss`) and the helper
`textAreaScale(variable)` (`core/text-area-scale.ts`, for `css` styles) capture
the tokens on the host, redefine them on its children multiplied by the factor
and reset the factor there, so an area nested in the same area (a table in a
table) is not scaled twice; a table in a modal is modal × table.

`--nlc-density-scale` (default 1) multiplies the padding of table cells and nav
links.

Common attributes: `color` (`primary|neutral|success|warning|danger|info`),
`size` (`xs..xl`), `radius`, `variant`. Layouts (`nlc-box`, `nlc-stack`,
`nlc-grid`…) accept zero-cost style props (`p`, `m`, `gap`, `bg`…) and
responsive variants (`cols-md="3"`, `direction-md="row"`): see
[Box style props](Base-classes.md#box-style-props).

## Components

### Layout

| Component                                  | Tags                           | What it is                                                                                                                                                                    |
| ------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [box](components/box.md)                   | `nlc-box`                      | Generic container with theme-aware style props (no JS cost: pure attribute selectors).                                                                                        |
| [stack](components/stack.md)               | `nlc-stack`                    | Vertical flex layout.                                                                                                                                                         |
| [group](components/group.md)               | `nlc-group`                    | Horizontal, wrapping flex layout.                                                                                                                                             |
| [flex](components/flex.md)                 | `nlc-flex`                     | Flex layout with responsive direction (mobile first).                                                                                                                         |
| [center](components/center.md)             | `nlc-center`                   | Centers its content on both axes.                                                                                                                                             |
| [space](components/space.md)               | `nlc-space`                    | Empty spacer.                                                                                                                                                                 |
| [grid](components/grid.md)                 | `nlc-grid`, `nlc-grid-col`     | CSS grid with a column count (default 12).                                                                                                                                    |
| [container](components/container.md)       | `nlc-container`                | Centered, max-width page container with horizontal padding.                                                                                                                   |
| [aspect-ratio](components/aspect-ratio.md) | `nlc-aspect-ratio`             | Keeps its content at a fixed aspect ratio.                                                                                                                                    |
| [paper](components/paper.md)               | `nlc-paper`                    | Surface with theme background, radius and optional border/shadow.                                                                                                             |
| [card](components/card.md)                 | `nlc-card`, `nlc-card-section` | Card container.                                                                                                                                                               |
| [divider](components/divider.md)           | `nlc-divider`                  | Horizontal or vertical separator, optionally with a label.                                                                                                                    |
| [scroll-area](components/scroll-area.md)   | `nlc-scroll-area`              | Scrollable area with thin, themed native scrollbars (no JS scrollbar emulation).                                                                                              |
| [app-shell](components/app-shell.md)       | `nlc-app-shell`                | Application layout: fixed header, side navbar (with a bottom-anchored `navbar-footer`), optional aside and footer.                                                            |
| [app-bar](components/app-bar.md)           | `nlc-app-bar`                  | Top application bar / toolbar with start, breadcrumb, tabs, search, actions and avatar regions.                                                                               |
| [splitter](components/splitter.md)         | `nlc-splitter`                 | Resizable panes separated by draggable gutters (mouse, touch and keyboard: the gutter is a focusable `separator`; arrows resize by 1%, Shift by 10%, Home/End to the limits). |

### Typography

| Component                                          | Tags                   | What it is                                                                                                                         |
| -------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| [text](components/text.md)                         | `nlc-text`             | Text with theme typography.                                                                                                        |
| [title](components/title.md)                       | `nlc-title`            | Heading exposed to assistive tech as `heading` with level `order`.                                                                 |
| [typography](components/typography.md)             | `nlc-typography`       | Styles plain HTML content (headings, paragraphs, lists, code, tables...) placed inside it.                                         |
| [anchor](components/anchor.md)                     | `nlc-anchor`           | Themed link.                                                                                                                       |
| [code](components/code.md)                         | `nlc-code`             | Inline code, or a code block with `block`.                                                                                         |
| [number-formatter](components/number-formatter.md) | `nlc-number-formatter` | Formats a number with `Intl.NumberFormat` (locale-aware thousands/decimal separators, currency, percent, units, compact notation). |
| [rolling-number](components/rolling-number.md)     | `nlc-rolling-number`   | Number whose digits roll (odometer effect) when `value` changes.                                                                   |

### Form controls

| Component                                            | Tags                                 | What it is                                                                                                                                                                                                                           |
| ---------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [button](components/button.md)                       | `nlc-button`                         | Button.                                                                                                                                                                                                                              |
| [icon-button](components/icon-button.md)             | `nlc-icon-button`                    | Square button for an icon.                                                                                                                                                                                                           |
| [text-input](components/text-input.md)               | `nlc-text-input`                     | Text field.                                                                                                                                                                                                                          |
| [json-input](components/json-input.md)               | `nlc-json-input`                     | JSON code editor (CodeMirror, light and dark, `${ … }` variable completion) or plain textarea, with invalid drafts kept and object/array validation.                                                                                 |
| [token-field](components/token-field.md)             | `nlc-token-field`                    | Text whose values are picked from a tree a level at a time, with colored chips, inline suggestions and a Manual text entry; modes mixed, path, expression and list.                                                                  |
| [sentence-field](components/sentence-field.md)       | `nlc-sentence-field`                 | A sentence whose pieces are picked from suggestions (token fields in list mode) with fixed text between them; sizes up to `xl`, centered.                                                                                            |
| [rich-text](components/rich-text.md)                 | `nlc-rich-text`                      | Rich text (ProseMirror, loaded on demand) with `{{…}}` values as pills colored by entity, picked with the drill-down token picker, and `/` commands (headings, lists, quote, line); the document is the JSON of the print templates. |
| [token-picker](components/token-picker.md)           | `nlc-token-picker`                   | The one drill-down selector of values from a tree: levels, filter, deep search, sample values, Manual text; a controlled panel used by token-field, json-input and the rich text.                                                    |
| [token-tag](components/token-tag.md)                 | `nlc-token-tag`                      | Read-only chip (optionally a link) with the colors of the token kinds.                                                                                                                                                               |
| [diagram](components/diagram.md)                     | `nlc-diagram`                        | The one diagram frame: Mermaid text drawn by the registered renderer (Pele), dark theme palette, compact layout, zoom controls on the drawing, colors by node class, clickable nodes.                                                |
| [ER diagram](components/er-diagram.md)               | `nlc-er-diagram`                     | Entity-relationship diagram from entities and relations.                                                                                                                                                                             |
| [mind map diagram](components/mindmap-diagram.md)    | `nlc-mindmap-diagram`                | Mind map from a root and branches (where an element is used).                                                                                                                                                                        |
| [tree diagram](components/tree-diagram.md)           | `nlc-tree-diagram`                   | Tree view from nested nodes (the menu map).                                                                                                                                                                                          |
| [railroad diagram](components/railroad-diagram.md)   | `nlc-railroad-diagram`               | Railroad path with choices and loops (the steps of a workflow, a run on them).                                                                                                                                                       |
| [condition-builder](components/condition-builder.md) | `nlc-condition-builder`              | Guided editor of a bare JSONata condition: rows of data, operator and value joined by all/any, with the type-aware operators and the generated text.                                                                                 |
| [lookup-input](components/lookup-input.md)           | `nlc-lookup-input`                   | Free-text input with abortable, debounced asynchronous suggestions.                                                                                                                                                                  |
| [textarea](components/textarea.md)                   | `nlc-textarea`                       | Multi-line text field, with optional auto-size and JSON mode.                                                                                                                                                                        |
| [number-input](components/number-input.md)           | `nlc-number-input`                   | Numeric field with steppers, keyboard support (↑/↓, Shift = ×10), clamping and precision.                                                                                                                                            |
| [native-select](components/native-select.md)         | `nlc-native-select`                  | Select based on the native `<select>` (best on mobile: uses the OS picker).                                                                                                                                                          |
| [schema-form](components/schema-form.md)             | `nlc-schema-form`                    | A value described by a JSON Schema as form fields (objects, maps, lists of cards, tags, selects, tree pickers); JSON only for what it cannot show.                                                                                   |
| [select](components/select.md)                       | `nlc-select`                         | Custom select built on the combobox primitive.                                                                                                                                                                                       |
| [autocomplete](components/autocomplete.md)           | `nlc-autocomplete`                   | Free-text input with suggestions: `value` is whatever is typed; options only help.                                                                                                                                                   |
| [checkbox](components/checkbox.md)                   | `nlc-checkbox`, `nlc-checkbox-group` | Checkbox built on a native `<input type="checkbox">` (native semantics and keyboard).                                                                                                                                                |
| [radio](components/radio.md)                         | `nlc-radio`, `nlc-radio-group`       | A radio option.                                                                                                                                                                                                                      |
| [switch](components/switch.md)                       | `nlc-switch`                         | On/off switch: a native checkbox with `role="switch"`.                                                                                                                                                                               |
| [chip](components/chip.md)                           | `nlc-chip`, `nlc-chip-group`         | Toggleable chip (a checkbox with a pill look).                                                                                                                                                                                       |
| [segmented-control](components/segmented-control.md) | `nlc-segmented-control`              | Segmented control (toggle group): one choice among a few, with an animated indicator.                                                                                                                                                |
| [slider](components/slider.md)                       | `nlc-slider`                         | Slider for a single value, or a range with `range` (two thumbs, `value="20,80"`).                                                                                                                                                    |
| [pin-input](components/pin-input.md)                 | `nlc-pin-input`                      | PIN / OTP code input: one box per character, with paste distribution, auto-advance, Backspace/arrow navigation and SMS autofill (`otp`).                                                                                             |
| [file-input](components/file-input.md)               | `nlc-file-input`, `nlc-file-button`  | File picker styled as a field.                                                                                                                                                                                                       |
| [file-preview](components/file-preview.md)           | `nlc-file-preview`                   | Lazy, allowlisted preview for an authorized Blob; never fetches URLs and never embeds HTML or SVG.                                                                                                                                   |
| [spreadsheet](components/spreadsheet.md)             | `nlc-spreadsheet`                    | On-demand spreadsheet rendering from authorized bytes and a same-origin OpenCalc distribution.                                                                                                                                       |
| [fieldset](components/fieldset.md)                   | `nlc-fieldset`                       | Groups related fields under a legend.                                                                                                                                                                                                |
| [color-picker](components/color-picker.md)           | `nlc-color-picker`                   | Inline color picker: saturation/brightness area, hue and alpha sliders, swatches and eyedropper (where the browser supports the EyeDropper API).                                                                                     |
| [color-input](components/color-input.md)             | `nlc-color-input`                    | Text field for colors with a preview swatch and a picker in a dropdown.                                                                                                                                                              |
| [color-swatch](components/color-swatch.md)           | `nlc-color-swatch`                   | Color preview (shows a checkerboard behind transparent colors).                                                                                                                                                                      |
| [date-picker](components/date-picker.md)             | `nlc-date-picker`                    | Inline calendar.                                                                                                                                                                                                                     |
| [date-input](components/date-input.md)               | `nlc-date-input`                     | Date field with the calendar in a dropdown: single date, multiple dates or a range.                                                                                                                                                  |
| [tree-select](components/tree-select.md)             | `nlc-tree-select`                    | Select whose options are a tree.                                                                                                                                                                                                     |
| [cascader](components/cascader.md)                   | `nlc-cascader`                       | Hierarchical select with one menu column per level (e.g. country → region → city).                                                                                                                                                   |

### Overlays and feedback

| Component                                              | Tags                                                                             | What it is                                                                                                                                                                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [modal](components/modal.md)                           | `nlc-modal`                                                                      | Modal dialog built on the native `<dialog>` (top layer, inert background, focus management, Esc), with a document layout (icon, badge, meta, footer totals).                                |
| [modal-configurator](components/modal-configurator.md) | `nlc-modal-configurator`                                                         | Large modal that configures through a sequence of screens sliding horizontally, each on its own paper sheets by default (stepper and breadcrumb in the header, floating footer, resizable). |
| [paper-stack](components/paper-stack.md)               | `nlc-paper-stack`                                                                | Stack of paper sheets (a sheet above two rotated ones) moving as one; the paper of the modal configurator.                                                                                  |
| [slide-view](components/slide-view.md)                 | `nlc-slide-view`                                                                 | One view at a time, sliding horizontally to the next (forward/back); `flow` for views as tall as their content.                                                                             |
| [drawer](components/drawer.md)                         | `nlc-drawer`                                                                     | Side panel.                                                                                                                                                                                 |
| [popover](components/popover.md)                       | `nlc-popover`                                                                    | Floating panel attached to a target element, rendered in the top layer (never clipped).                                                                                                     |
| [tooltip](components/tooltip.md)                       | `nlc-tooltip`                                                                    | Tooltip for the wrapped element.                                                                                                                                                            |
| [menu](components/menu.md)                             | `nlc-menu`, `nlc-menu-divider`, `nlc-menu-item`, `nlc-menu-label`, `nlc-menubar` | Dropdown menu (ARIA menu pattern).                                                                                                                                                          |
| [notification](components/notification.md)             | `nlc-notification`, `nlc-notifications`, `nlc-toast`                             | Notification card; ding-style toast.                                                                                                                                                        |
| [alert](components/alert.md)                           | `nlc-alert`                                                                      | Status message with optional title, icon and close button.                                                                                                                                  |
| [overlay](components/overlay.md)                       | `nlc-overlay`, `nlc-loading-overlay`                                             | Covers its positioned parent (or the viewport with `fixed`) with a translucent layer.                                                                                                       |
| [loader](components/loader.md)                         | `nlc-loader`                                                                     | Loading indicator.                                                                                                                                                                          |
| [progress](components/progress.md)                     | `nlc-progress`                                                                   | Linear progress bar, optionally split into multiple colored sections.                                                                                                                       |
| [ring-progress](components/ring-progress.md)           | `nlc-ring-progress`                                                              | Circular progress with one or more sections.                                                                                                                                                |
| [skeleton](components/skeleton.md)                     | `nlc-skeleton`                                                                   | Placeholder while content loads.                                                                                                                                                            |
| [tour](components/tour.md)                             | `nlc-tour`                                                                       | Product walkthrough: highlights one element at a time (spotlight) with an explanation card.                                                                                                 |
| [action-bar](components/action-bar.md)                 | `nlc-action-bar`                                                                 | Bar of actions: floating bulk actions, sticky page subheader or footer, optionally segmented.                                                                                               |

### Navigation and data

| Component                                                  | Tags                                        | What it is                                                                                                                                                                                   |
| ---------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [tabs](components/tabs.md)                                 | `nlc-tabs`, `nlc-tab`, `nlc-tab-panel`      | Tabs (WAI-ARIA tabs pattern): ←/→ (↑/↓ when vertical), Home/End; automatic activation by default, `activation="manual"` to activate with Enter/Space.                                        |
| [breadcrumbs](components/breadcrumbs.md)                   | `nlc-breadcrumbs`                           | Breadcrumb trail.                                                                                                                                                                            |
| [pagination](components/pagination.md)                     | `nlc-pagination`                            | Pagination control.                                                                                                                                                                          |
| [nav-link](components/nav-link.md)                         | `nlc-nav-link`                              | Navigation link for sidebars.                                                                                                                                                                |
| [stepper](components/stepper.md)                           | `nlc-stepper`, `nlc-step`                   | Multi-step progress.                                                                                                                                                                         |
| [table](components/table.md)                               | `nlc-table`                                 | Styles a native `<table>` placed inside it (or renders one from `data`): toolbar/footer, sortable headers, collapsible groups, sticky header/footer.                                         |
| [data-table](components/data-table.md)                     | `nlc-data-table`                            | Generic business list table: filters, column management, grouping, aggregates, selection, actions and pagination over the standard list API.                                                 |
| [customer-information](components/customer-information.md) | `nlc-customer-information`                  | Themeable customer-information form section with heading, description, icon and actions slots.                                                                                               |
| [form-tabs](components/form-tabs.md)                       | `nlc-form-tabs`                             | Configurable tabs that host independent forms, widgets or data tables in named panels.                                                                                                       |
| [status-stamp](components/status-stamp.md)                 | `nlc-status-stamp`                          | Straight document stamp with Courier Prime and an uneven double frame.                                                                                                                       |
| [entity-items](components/entity-items.md)                 | `nlc-entity-items`                          | Data-table surface for adding, editing, deleting and reordering related items through host events.                                                                                           |
| [list](components/list.md)                                 | `nlc-list`, `nlc-list-item`                 | Bulleted or numbered list.                                                                                                                                                                   |
| [data-list](components/data-list.md)                       | `nlc-data-list`, `nlc-data-list-item`       | Description list (label/value pairs), e.g. for detail pages.                                                                                                                                 |
| [page-edits](components/page-edits.md)                     | `nlc-page-edits`                            | Themed panel for grouped page changes, undo confirmation and save progress.                                                                                                                  |
| [timeline](components/timeline.md)                         | `nlc-timeline`, `nlc-timeline-item`         | Vertical list of events.                                                                                                                                                                     |
| [timeline-blocks](components/timeline-blocks.md)           | `nlc-timeline-blocks`, `nlc-timeline-block` | Blocks of a guided editor on a dashed timeline with numbered balls, outlined in the color of what they are.                                                                                  |
| [carousel](components/carousel.md)                         | `nlc-carousel`, `nlc-carousel-item`         | Row of cards that scrolls sideways with arrows and snapping, for the sections or elements of a guided editor.                                                                                |
| [confirm-bar](components/confirm-bar.md)                   | `nlc-confirm-bar`                           | Sticky Confirm / Cancel bar listing what is missing; Confirm stays disabled until the page is complete.                                                                                      |
| [missing](components/missing.md)                           | `nlc-missing`                               | Wraps confirm buttons: a count of what is still missing and, on hover or focus, the list in a scrolling overlay.                                                                             |
| [step-bar](components/step-bar.md)                         | `nlc-step-bar`                              | Horizontal stepper (circles and lines, checks on the complete steps) that only shows and navigates.                                                                                          |
| [choice-cards](components/choice-cards.md)                 | `nlc-choice-cards`                          | A choice among a few options as colored cards with a description, the selected one thick-outlined (radio group).                                                                             |
| [legend](components/legend.md)                             | `nlc-legend`                                | The color legend of the guided editors (entity, field, value, rule, system).                                                                                                                 |
| [tree](components/tree.md)                                 | `nlc-tree`                                  | Hierarchical list (WAI-ARIA tree): ↑/↓ move, → expand / go to first child, ← collapse / go to parent, Home/End, Enter/Space select (or check), `*` expands siblings, typing jumps to a node. |
| [accordion](components/accordion.md)                       | `nlc-accordion`, `nlc-accordion-item`       | Accordion: a list of expandable items.                                                                                                                                                       |
| [collapse](components/collapse.md)                         | `nlc-collapse`                              | Animates its content's height open/closed.                                                                                                                                                   |
| [spoiler](components/spoiler.md)                           | `nlc-spoiler`                               | Shows the first `max-height` px of its content with a "show more" toggle.                                                                                                                    |
| [badge](components/badge.md)                               | `nlc-badge`                                 | Small status label.                                                                                                                                                                          |
| [avatar](components/avatar.md)                             | `nlc-avatar`, `nlc-avatar-group`            | User avatar: image, initials (from `name`) or a placeholder icon.                                                                                                                            |
| [avatar-picker](components/avatar-picker.md)               | `nlc-avatar-picker`                         | Single-choice avatar grid with keyboard navigation and a loading state.                                                                                                                      |
| [pill](components/pill.md)                                 | `nlc-pill`                                  | Small label, optionally removable (used for tags and multi-select values).                                                                                                                   |
| [theme-icon](components/theme-icon.md)                     | `nlc-theme-icon`                            | Icon wrapper with themed background.                                                                                                                                                         |
| [empty-state](components/empty-state.md)                   | `nlc-empty-state`                           | Placeholder for empty lists, search results without matches, first-run screens.                                                                                                              |
| [background-image](components/background-image.md)         | `nlc-background-image`                      | Container with a background image (hero sections, cards).                                                                                                                                    |
| [copy-button](components/copy-button.md)                   | `nlc-copy-button`                           | Copies `value` to the clipboard when its content is clicked, and reflects `copied` for `timeout` ms (style with `[copied]` or use the `copied` slot).                                        |
| [overflow-list](components/overflow-list.md)               | `nlc-overflow-list`                         | Shows as many children as fit on one line and replaces the rest with a "+N" control; activating it expands the list (wrapping).                                                              |
| [scroller](components/scroller.md)                         | `nlc-scroller`                              | Horizontal scroller for rows of cards/chips, with previous/next buttons and edge fades that appear only when there is something to scroll.                                                   |

### Utilities

| Component                                        | Tags                  | What it is                                                                                                                             |
| ------------------------------------------------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [transition](components/transition.md)           | `nlc-transition`      | Animates its content in/out when `mounted` changes (Web Animations API).                                                               |
| [focus-trap](components/focus-trap.md)           | `nlc-focus-trap`      | Keeps keyboard focus inside its content while `active`.                                                                                |
| [portal](components/portal.md)                   | `nlc-portal`          | Moves its children into another container (default `document.body`) while connected, to escape `overflow: hidden` / stacking contexts. |
| [visually-hidden](components/visually-hidden.md) | `nlc-visually-hidden` | Hides content visually while keeping it available to screen readers.                                                                   |

## Development

From this package directory:

```sh
npm ci
npm run storybook        # one interactive page per component
npm run build-storybook  # static Storybook output
npm run dev              # Vite playground; use ?only=button,select to isolate demos
npm run check            # format, types, unit tests, library build and size report
```

Component examples live beside their component in `src/components/<name>/`.
The build emits ES modules, declarations, and a Custom Elements Manifest.
The size command reports gzip sizes per entry. Editor dependencies are loaded on demand.

To enable the spreadsheet demo, run `npm run spreadsheet:assets` before starting
Storybook or the playground.

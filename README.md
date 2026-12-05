# Nice Web Components

Last updated: 2026-12-05

Themeable, mobile-first Web Components built with [Lit](https://lit.dev/) and Sass.
Use them in plain HTML or in frameworks that support native custom elements.

See the [component reference](docs/README.md) for examples, properties, events, slots, and CSS parts.

## Install

```sh
npm install nui.sh.litcomponents
```

Import the components you use. The library ships ES modules, TypeScript declarations,
and a Custom Elements Manifest. It targets current browsers with native custom elements,
Popover API, and `ElementInternals`.

```js
import "nui.sh.litcomponents/button";
import "nui.sh.litcomponents/text-input";
```

```html
<form>
  <nlc-text-input
    name="email"
    label="Email"
    type="email"
    required
  ></nlc-text-input>
  <nlc-button type="submit">Send</nlc-button>
</form>
```

## Themes

Components and Storybook open with the **Default** theme. The Storybook toolbar also offers
**Notebook** and **Nature**,
with separate light and dark scheme controls on every component page. Applications can
select a bundled theme or extend it with their own tokens.

```js
import {
  createTheme,
  fromTweakcn,
  tweakcnThemeCatalog,
} from "nui.sh.litcomponents/theme";

const { cssVars } = tweakcnThemeCatalog["default"];
const theme = createTheme(fromTweakcn(cssVars), {
  storageKey: "my-app-scheme",
}).apply();
theme.setScheme("dark");
```

See the [theme reference](docs/README.md#theme) for the token API and scoped themes.

## Development

From the repository for the library, use Node.js 24 and run:

```sh
npm ci
npm run storybook
npm run check
npm run build-storybook
```

Storybook derives its component pages from the interactive examples under
`src/components/`. The standalone Vite playground is also available with `npm run dev`.
To enable the spreadsheet demo, run `npm run spreadsheet:assets` before starting
Storybook or the playground. This downloads and verifies the optional OpenCalc assets.

## Issues

Report bugs and request features in [GitHub Issues](https://github.com/Strae/nui.sh.litcomponents/issues).

## License

[MIT](LICENSE). See [third-party notices](THIRD-PARTY-NOTICES.md) for the bundled presets
and dependency licenses.

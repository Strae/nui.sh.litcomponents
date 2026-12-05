# Third-party notices

## Notebook and Nature presets

The Notebook and Nature presets are adapted from the [tweakcn theme registry](https://github.com/jnsahaj/tweakcn).
They are distributed under the [Apache License 2.0](licenses/Apache-2.0.txt).
Nice Web Components converts the theme definitions to local TypeScript data and maps the CSS variables
to component tokens. See the upstream [Notebook](https://tweakcn.com/r/themes/notebook.json) and
[Nature](https://tweakcn.com/r/themes/nature.json) theme definitions.

## Runtime dependencies

The library imports its dependencies as separate npm packages. Each retains its upstream license.
Lit and its runtime packages use BSD-3-Clause. CodeMirror, Lezer, TanStack, and ProseMirror use MIT,
as do the other runtime packages resolved by the package lockfile.

## Development dependencies and optional demo assets

Storybook and Vite are development tools. OpenCalc is an optional dependency used to prepare
the spreadsheet demo. OpenCalc, Caladea, and this distribution of Roboto use Apache-2.0. Carlito and Liberation
use SIL OFL 1.1. The setup script copies their copyright and license notices alongside the fonts.
The library's npm archive excludes the OpenCalc demo assets.

The development-only `buffers@0.1.1` tarball is missing license metadata.
The [upstream source metadata](https://github.com/substack/node-buffers/commit/1b745ee35d33eb166e15ef1866073a07c6d7de87)
declares MIT/X11.

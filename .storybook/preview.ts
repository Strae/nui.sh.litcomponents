import type { Preview } from "@storybook/web-components-vite";
import {
  applyBaseline,
  createTheme,
  fromTweakcn,
  tweakcnThemeCatalog,
} from "../src/theme";
import "../src";

const defaultTheme = "default";
const themes = Object.entries(tweakcnThemeCatalog).map(([id, entry]) => ({
  id,
  title: entry.title,
  theme: createTheme(fromTweakcn(entry.cssVars)),
}));

let active = themes[0]!.theme;
applyBaseline();

const preview: Preview = {
  initialGlobals: { theme: defaultTheme, scheme: "light" },
  globalTypes: {
    theme: {
      description: "Component theme",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        dynamicTitle: true,
        items: themes.map(({ id, title }) => ({ value: id, title })),
      },
    },
    scheme: {
      description: "Color scheme",
      toolbar: {
        title: "Scheme",
        icon: "contrast",
        dynamicTitle: true,
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
      },
    },
  },
  decorators: [
    (story, { globals }) => {
      const next =
        themes.find(({ id }) => id === globals.theme)?.theme ??
        themes[0]!.theme;
      if (next !== active) active.remove();
      active = next;
      active.apply().setScheme(globals.scheme === "dark" ? "dark" : "light");
      return story();
    },
  ],
};

export default preview;

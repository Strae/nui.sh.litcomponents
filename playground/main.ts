import {
  applyBaseline,
  createTheme,
  fromTweakcn,
  tweakcnThemeCatalog,
} from "../src/theme";
import "../src";

const demos = import.meta.glob<string>("../src/components/*/*.demo.html", {
  query: "?raw",
  import: "default",
  eager: true,
});

const mounts = import.meta.glob<(section: HTMLElement) => void>(
  "../src/components/*/*.demo.ts",
  { import: "default", eager: true },
);

const base = createTheme({}, { storageKey: "nlc-playground-scheme" });
base.apply();
applyBaseline();

// `?only=button,text-input` renders just those demos.
const only = new URLSearchParams(location.search).get("only")?.split(",");

const main = document.getElementById("pg-main")!;
const nav = document.getElementById("pg-nav") as HTMLSelectElement;
for (const [path, html] of Object.entries(demos).sort()) {
  const name = path.split("/").at(-2)!;
  if (only && !only.includes(name)) continue;
  const section = document.createElement("section");
  section.className = "pg-section";
  section.id = `pg-${name}`;
  section.innerHTML = `<h2>${name}</h2><div class="pg-demo">${html}</div>`;
  // Inline <script> in demos is executed so demos can wire up interactions.
  section.querySelectorAll("script").forEach((old) => {
    const s = document.createElement("script");
    s.type = "module";
    // The package is already imported above; a bare specifier cannot resolve in an inline script.
    s.textContent = (old.textContent ?? "").replace(
      /^\s*import\s+["']nui\.sh\.litcomponents\/[^"']+["'];?[ \t]*$/gm,
      "",
    );
    old.replaceWith(s);
  });
  main.append(section);
  mounts[path.replace(/\.html$/, ".ts")]?.(section);
  nav.add(new Option(name, `pg-${name}`));
}
nav.addEventListener("change", () =>
  document.getElementById(nav.value)?.scrollIntoView(),
);
if (location.hash)
  requestAnimationFrame(() =>
    document.getElementById(`pg-${location.hash.slice(1)}`)?.scrollIntoView(),
  );

document
  .getElementById("pg-scheme")!
  .addEventListener("click", () => base.toggleScheme());
// The playground opens with the default catalog theme.
const themes = Object.fromEntries(
  Object.entries(tweakcnThemeCatalog).map(([id, { cssVars }]) => [
    id,
    base.extend(fromTweakcn(cssVars)),
  ]),
);
const DEFAULT_THEME = "default";
const themeSelect = document.getElementById("pg-theme") as HTMLSelectElement;
for (const [id, { title }] of Object.entries(tweakcnThemeCatalog))
  themeSelect.add(new Option(`Tema ${title}`, id));
const pick = (id: string) => {
  Object.values(themes).forEach((t) => t.remove());
  themes[id]?.apply();
};
themeSelect.value = DEFAULT_THEME;
pick(DEFAULT_THEME);
themeSelect.addEventListener("change", () => pick(themeSelect.value));

// Size report (gzip, `lit` excluded). Report only: there are no size budgets and the script never fails.
// - "runtime": chunks shared by most entries (base element + theme), paid once per app.
// - per entry: entry + every other internal chunk it imports, i.e. what adding that component costs on top of the
//   runtime. Dependencies loaded on demand (CodeMirror, ProseMirror, TanStack Virtual…) are not counted.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const RUNTIME_FILTER = (f) => f.includes("/chunks/");

const read = (f) => readFileSync(f, "utf8");
/** Files reachable from `file` through relative imports (the entry included). */
function deps(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, spec] of read(file).matchAll(
    /(?:from|import)\s*"(\.{1,2}\/[^"]+)"/g,
  ))
    deps(normalize(join(dirname(file), spec)), seen);
  return seen;
}

const entries = readdirSync("dist")
  .filter((f) => f.endsWith(".js"))
  .map((f) => ({ name: f.replace(/\.js$/, ""), files: deps(`dist/${f}`) }));

// Files used by more than half of the entries are the shared runtime: paid once per app, so they are reported apart.
const usage = new Map();
for (const e of entries)
  for (const f of e.files) usage.set(f, (usage.get(f) ?? 0) + 1);
const runtime = [...usage]
  .filter(([f, n]) => RUNTIME_FILTER(f) && n > entries.length / 2)
  .map(([f]) => f);
const gz = (files) => gzipSync(files.map(read).join("\n")).length;
const kb = (n) => `${(n / 1024).toFixed(2)} kB`;

console.log(`runtime (shared, once) ${kb(gz(runtime))}\n`);
const rows = entries.map((e) => {
  const own = [...e.files].filter((f) => !runtime.includes(f));
  return `${e.name.padEnd(22)} ${kb(gz(own)).padStart(9)}`;
});
console.log(rows.sort((a, b) => a.localeCompare(b)).join("\n"));

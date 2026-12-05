import { defineConfig } from "vite";
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

// Every `src/components/<name>/<name>.ts` becomes its own entry (`nui.sh.litcomponents/<name>`),
// so consumers only pay for what they import.
const componentsDir = resolve(import.meta.dirname, "src/components");
const components = Object.fromEntries(
  readdirSync(componentsDir)
    .filter((n) => existsSync(resolve(componentsDir, n, `${n}.ts`)))
    .map((n) => [n, resolve(componentsDir, n, `${n}.ts`)]),
);

export default defineConfig({
  build: {
    target: "es2022",
    cssCodeSplit: false,
    copyPublicDir: false,
    lib: {
      formats: ["es"],
      entry: {
        index: resolve(import.meta.dirname, "src/index.ts"),
        theme: resolve(import.meta.dirname, "src/theme/index.ts"),
        core: resolve(import.meta.dirname, "src/core/index.ts"),
        ...components,
      },
    },
    rollupOptions: {
      external: [
        /^lit(\/.*)?$/,
        /^@lit\/.*/,
        /^@codemirror\//,
        /^@lezer\//,
        // TanStack Table (data-table engine) and Virtual (its virtual mode, loaded on demand)
        /^@tanstack\//,
        // ProseMirror (nlc-rich-text, loaded on demand)
        /^prosemirror-/,
      ],
      output: { chunkFileNames: "chunks/[name]-[hash].js" },
    },
  },
});

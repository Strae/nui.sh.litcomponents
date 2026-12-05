import { existsSync, readFileSync } from "node:fs";
import type { StorybookConfig } from "@storybook/web-components-vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  framework: "@storybook/web-components-vite",
  stories: ["./generated/*.stories.ts"],
  staticDirs: existsSync(new URL("../public/opencalc/", import.meta.url))
    ? ["../public"]
    : [],
  viteFinal: (config) =>
    mergeConfig(config, {
      build: { license: { fileName: "dependency-licenses.md" } },
      plugins: [
        {
          name: "nlc-storybook-license-notices",
          apply: "build",
          generateBundle() {
            for (const fileName of [
              "LICENSE",
              "THIRD-PARTY-NOTICES.md",
              "licenses/Apache-2.0.txt",
            ]) {
              this.emitFile({
                type: "asset",
                fileName,
                source: readFileSync(
                  new URL(`../${fileName}`, import.meta.url),
                ),
              });
            }
          },
        },
      ],
    }),
};

export default config;

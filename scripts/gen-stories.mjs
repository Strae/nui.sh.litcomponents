import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";

const components = new URL("../src/components/", import.meta.url);
const output = new URL("../.storybook/generated/", import.meta.url);

const entries = await readdir(components, { withFileTypes: true });
const names = entries
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
await Promise.all(
  names.map(async (name) => {
    const demo = new URL(`${name}/${name}.demo.html`, components);
    const file = await stat(demo).catch(() => undefined);
    if (!file?.isFile())
      throw new Error(`Missing component demo: ${demo.pathname}`);
  }),
);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await Promise.all(
  names.map(async (name) => {
    const setup = new URL(`${name}/${name}.demo.ts`, components);
    const setupFile = await stat(setup).catch(() => undefined);
    const setupImport = setupFile?.isFile()
      ? `import mount from "../../src/components/${name}/${name}.demo";\n`
      : "";
    await writeFile(
      new URL(`${name}.stories.ts`, output),
      `import markup from "../../src/components/${name}/${name}.demo.html?raw";
import { renderDemo } from "../render-demo";
${setupImport}
export default { title: "Components/${name}" };
export const Demo = { render: () => renderDemo(markup${setupImport ? ", mount" : ""}) };
`,
    );
  }),
);

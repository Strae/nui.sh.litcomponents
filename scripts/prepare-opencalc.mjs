import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const target = resolve(
  process.argv[2] ?? resolve(packageRoot, "public/opencalc"),
);
const embedEntry = new URL(import.meta.resolve("@opencalc/sheet"));
const packageDir = fileURLToPath(new URL("..", embedEntry));

// npm 0.0.1 lacks the editor's topic modules. Restore only the checked files
// from the npm manifest's gitHead, alongside that release's WASM and fonts.
const commit = "58f81ed6d48c0a4ed3973d6cf0cb5e2295085043";
const files = {
  "webapp/editor.charts.js":
    "5d3ac48e99a0a91f4c3e2306913a39f3a779e606e369e5dba956cf86f89ea795",
  "webapp/editor.clipboard.js":
    "025598c84c6748fa5391917a4d16c9b9879fdd3ead4ab1d0baf4ea4789f1d5ea",
  "webapp/editor.core.js":
    "8f8caec433b62ba0cee5c492ff24427d43e5c1fbc60ce5672794d0fd80ee8e09",
  "webapp/editor.dialogs.js":
    "8fb4ddbfe8a39283ed314dbeec07f58f8689b1cb238587d9084e0ea417a67a33",
  "webapp/editor.drafts.js":
    "229cc1c2aea12598e1b4bfa633269725e5118bc71d8385555ad629b29d30471f",
  "webapp/editor.find.js":
    "31eb4fa5002c64fb0e1c23e4de9cc7675eeed68717ad8fb18e0b6266e0b4e6d5",
  "webapp/editor.formatting.js":
    "8301826171af264f4b41bc635b6995921b35f59d0492f73f66fb93a942bb91cb",
  "webapp/editor.geometry.js":
    "bd1d74aff46d077be6b2c7acbdb25e3c94a5c07182704c7476f21cb895196353",
  "webapp/editor.i18n.js":
    "1c9518fdc375a2afbbe811ca880c40a44958fbde3ad1592b5958a7a38870b8e3",
  "webapp/editor.paint.js":
    "e1a0269de2a10543d18007f0ebc94ff00222ecf62231d980877b5e2176dc26ec",
  "webapp/editor.paintlist.js":
    "dfd76e12b4ac1a617cb8090ba2f198d8afc255dd4c22158dd5eab4d3201301c7",
  "webapp/editor.pivot.js":
    "31e222372528655df59ec552ca87af578ee30f733c5bcd36029cd6ddf66ba393",
  "webapp/editor.presence.js":
    "aa4d63b934482bdb9dcc442ee9ca93573d9680fefc4e37cfaa63d3afb8ed5475",
  "webapp/editor.selection.js":
    "f1024cfa3675fa70fd44a781f9f4dd28620d65edae29b0d9a986b0bc07ea8a3c",
  "webapp/editor.sheets.js":
    "bc44575c45d853786bbcb64ca5064913c700bf7f7c8aabad5c7eb4d20042655a",
  "webapp/editor.versions.js":
    "064f8f0fdfab195c1cf41ae1446b1b1bc06afbe99a37f1f3cc3be09dfdc5b8ab",
  LICENSE: "c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4",
};

const staging = await mkdtemp(resolve(packageRoot, ".opencalc-"));
try {
  execFileSync(
    process.execPath,
    [resolve(packageDir, "bin/opencalc-assets.mjs"), staging],
    { stdio: "inherit" },
  );
  await cp(fileURLToPath(embedEntry), resolve(staging, "embed.js"));
  const downloads = await Promise.allSettled(
    Object.entries(files).map(async ([path, digest]) => {
      const url = `https://raw.githubusercontent.com/CasualOffice/opencalc/${commit}/${path}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (createHash("sha256").update(bytes).digest("hex") !== digest)
        throw new Error(`${path}: OpenCalc checksum mismatch`);
      await writeFile(resolve(staging, basename(path)), bytes);
    }),
  );
  const failure = downloads.find((download) => download.status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;
  for (const license of ["Carlito-OFL.txt", "Liberation-OFL.txt"]) {
    await cp(
      resolve(packageRoot, "licenses", license),
      resolve(staging, "fonts", license),
    );
  }
  await writeFile(
    resolve(staging, "fonts", "Apache-fonts.txt"),
    "Caladea: Copyright (c) 2012 Huerta Tipografia.\n" +
      "Roboto: Copyright 2015 Google Inc. All Rights Reserved.\n" +
      "These fonts use the Apache License, Version 2.0. See ../LICENSE.\n",
  );
  await cp(staging, target, { recursive: true });
  console.log(`Prepared OpenCalc 0.0.1 assets in ${target}`);
} finally {
  await rm(staging, { recursive: true, force: true });
}

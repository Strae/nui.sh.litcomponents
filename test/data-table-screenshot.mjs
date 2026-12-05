import { resolve } from "node:path";

/** Capture the generic table demo states using its local mock rows. */
export async function captureFlows({
  context,
  url,
  output,
  prefix = "data-table",
}) {
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(`${url}/?only=data-table`, { waitUntil: "networkidle" });
  const demo = page.locator("#pg-data-table");
  const table = demo.locator("nlc-data-table");
  await table.waitFor({ state: "visible" });
  await table.evaluate(async (element) => {
    await customElements.whenDefined("nlc-data-table");
    await element.updateComplete;
  });

  const rows = table.locator("tbody tr:not([data-group])");
  await rows.first().waitFor({ state: "visible" });
  if ((await rows.count()) !== 3)
    throw new Error(
      "The mock data table should show three rows on its first page.",
    );

  const capture = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await demo.screenshot({
      path: resolve(output, `${prefix}-${name}.png`),
      animations: "disabled",
    });
    console.log(`${prefix}: ${name}`);
  };

  await capture("01-grouped-list");

  await table.getByText("Advanced search").click();
  await demo.locator('[part="advanced"]').waitFor({ state: "visible" });
  await capture("02-advanced-filters");

  await table.evaluate(async (element) => {
    element.selected = ["1"];
    await element.updateComplete;
  });
  await demo.locator('[part="selection"]').waitFor({ state: "visible" });
  await capture("03-selected-row");

  if (pageErrors.length) throw new Error(pageErrors.join("\n"));
  await page.close();
}

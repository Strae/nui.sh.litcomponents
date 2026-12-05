import { resolve } from "node:path";

/** Capture the four invoice-detail primitives with two presets and both schemes. */
export async function captureFlows({
  context,
  url,
  output,
  prefix = "invoice-detail",
}) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(
    `${url}/?only=customer-information,form-tabs,status-stamp,entity-items`,
    {
      waitUntil: "networkidle",
    },
  );
  await page.locator("#pg-customer-information").waitFor({ state: "visible" });
  const themes = ["default", "tweakcn-nature"];
  for (const theme of themes) {
    for (const scheme of ["light", "dark"]) {
      await page.locator("#pg-theme").selectOption(theme);
      await page.evaluate((value) => {
        document.documentElement.setAttribute("data-nlc-scheme", value);
      }, scheme);
      await page.waitForTimeout(120);
      await page.evaluate(() => document.fonts.ready);
      for (const component of [
        "customer-information",
        "form-tabs",
        "status-stamp",
        "entity-items",
      ]) {
        const name = `${theme}-${scheme}-${component}`;
        await page.locator(`#pg-${component}`).screenshot({
          path: resolve(output, `${prefix}-${name}.png`),
          animations: "disabled",
        });
        console.log(`${prefix}: ${name}`);
      }
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  await page.close();
}

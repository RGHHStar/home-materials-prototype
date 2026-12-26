import { withPreview } from "./local-browser.mjs";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = "exports/phase6";
mkdirSync(dir, { recursive: true });
await withPreview(async ({ base, open }) => {
  async function device(w) {
    const p = await open(w);
    await p.route("**/auth-client.js", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: readFileSync("work/preview-account.mjs", "utf8"),
      }),
    );
    await p.goto(base + "/#house");
    await p.locator("#save-design button").click();
    await p.locator("#auth-send").click();
    await p.locator("#auth-code").fill("123456");
    await p.locator("#auth-submit").click();
    await p.locator("#save-design .save-alt").waitFor();
    return p;
  }
  async function shot(p, name) {
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await p.screenshot({
      path: dir + "/" + name + ".png",
      animations: "disabled",
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  const pc = await device(1440),
    phone = await device(390);
  const choose = (p, i) => p.locator("[data-builder-material]").nth(i).click();
  const save = (p) =>
    p.locator("#save-design .save-actions .save-main").click();
  const load = (p) => p.locator("#save-design .save-alt").first().click();
  const restore = (p) => p.locator("#save-design .save-row .save-main").click();
  const status = (p, text) =>
    p.locator("#save-design [role=status]").filter({ hasText: text }).waitFor();
  await choose(pc, 0);
  await save(pc);
  await status(pc, "Saved to");
  await shot(pc, "desktop");
  await load(phone);
  await restore(phone);
  await status(phone, "Opened");
  assert.equal(
    await phone
      .locator("[data-builder-material]")
      .first()
      .getAttribute("aria-pressed"),
    "true",
  );
  await choose(phone, 1);
  await save(phone);
  await status(phone, "Saved to");
  await shot(phone, "mobile");
  await choose(pc, 2);
  await save(pc);
  await status(pc, "different design");
  await load(pc);
  await shot(pc, "conflict");
  await restore(pc);
  assert.equal(
    await pc
      .locator("[data-builder-material]")
      .nth(2)
      .getAttribute("aria-pressed"),
    "true",
  );
  await restore(pc);
  assert.equal(
    await pc
      .locator("[data-builder-material]")
      .nth(1)
      .getAttribute("aria-pressed"),
    "true",
  );
  await pc.route("**/api/saves?kind=design", (r) => r.abort());
  await choose(pc, 0);
  await save(pc);
  await status(pc, "Could not confirm");
  await pc.unroute("**/api/saves?kind=design");
  for (const p of [phone, pc]) await p.goto(base + "/#assessment");
  await pc.locator("#assessment-next").waitFor();
  await pc.evaluate(() => {
    for (let i = 0; i < 40; i++) {
      document
        .querySelector("[data-slider-choice],[data-assessment-key]")
        .click();
      document.querySelector("#assessment-next").click();
    }
  });
  const score = await pc.locator(".impact-gauge strong").innerText();
  await pc.locator("#save-assessment .save-actions .save-main").click();
  await pc
    .locator("#save-assessment [role=status]")
    .filter({ hasText: "Saved to" })
    .waitFor();
  await phone.locator("#save-assessment .save-alt").click();
  await phone.locator("#save-assessment .save-row").waitFor();
  await shot(phone, "history");
  await phone.locator("#save-assessment .save-row button").click();
  assert.equal(await phone.locator(".impact-gauge strong").innerText(), score);
  await phone.click('#language-toggle');
  await phone.locator('[data-lang="fr"]:visible').first().click();
  await shot(phone, "report-fr");
  await pc.locator("#auth-open").click();
  await pc.locator("#auth-signout").click();
  await pc
    .locator("#save-assessment button")
    .filter({ hasText: "Sign in" })
    .waitFor();
  assert.equal(await pc.locator("#assessment-results").isVisible(), false);
  assert.equal(
    await pc.locator("[data-builder-material][aria-pressed=true]").count(),
    0,
  );
  console.log(
    "PASS save, restore, conflict, explicit replacement, offline, report, signout",
  );
}, 22);

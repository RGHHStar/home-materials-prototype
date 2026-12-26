import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { withPreview } from "./local-browser.mjs";
const dir = "exports/phase4";
mkdirSync(dir, { recursive: true });
await withPreview(async ({ base, open }) => {
  for (const w of [390, 1440, 320, 820]) {
    const p = await open(w);
    const snap = async (name) => {
      await p.screenshot({
        path: dir + "/" + name + "-" + w + ".png",
        animations: "disabled",
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflow " + w,
      );
    };
    await p.goto(base + "/#build");
    if (w === 820 || w === 320) {
      await p.click('#language-toggle');
      await p.locator('[data-lang="fr"]:visible').first().click();
      assert.equal(await p.locator("html").getAttribute("lang"), "fr-CA");
    }
    await p.locator(".identify-link").click();
    await p.locator('[data-location="attic"]').click();
    await p.fill("#material-query", "pink fluffy");
    await p.click("#identify-submit");
    await p.locator("[data-compare]").first().check();
    await p.locator("[data-compare]").nth(1).check();
    await p.waitForTimeout(500);
    await p
      .locator("#compare-open")
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await snap("identify");
    await p.click("#compare-open");
    await p.locator("#compare-modal[open] th").first().waitFor();
    assert(
      await p
        .locator("#compare-table")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    await snap("compare");
    await p.keyboard.press("Escape");
    await p.goBack();
    assert(await p.isHidden("#compare-tray"));
    await p.locator('[data-plan-system="flooring"]').click();
    await p.locator("[data-plan-item]").first().click();
    assert.match(await p.innerText("#detail-content"), /m²/);
    await snap("detail");
    await p.keyboard.press("Escape");
    await p.goto(base + "/#house");
    await p.locator("[data-builder-system]").first().waitFor();
    await p.evaluate(() => {
      for (const button of [
        ...document.querySelectorAll("[data-builder-system]"),
      ]) {
        document
          .querySelector(
            '[data-builder-system="' + button.dataset.builderSystem + '"]',
          )
          .click();
        document.querySelector("[data-builder-material]").click();
      }
    });
    assert.equal(
      await p.evaluate(
        () => window.everDwellAdvisorContext().selections.length,
      ),
      13,
    );
    await p.click("[data-builder-open-bill]");
    await p.click(".purchase-list summary");
    assert.equal(await p.locator(".purchase-list div").count(), 13);
    await p.locator(".purchase-list").evaluate((e) => e.scrollIntoView());
    await snap("estimate");
    await p.keyboard.press("Escape");
    await p.goto(base + "/#assessment");
    await p.locator("#assessment-next").waitFor();
    await p.evaluate(() => {
      for (let i = 0; i < 40; i++) {
        document
          .querySelector("[data-slider-choice],[data-assessment-key]")
          .click();
        document.querySelector("#assessment-next").click();
      }
    });
    await p.locator("#assessment-results .results-hero").waitFor();
    await snap("assessment");
    await p.goto(base + "/admin/?demo=1#users");
    await p.waitForTimeout(350);
    await snap("users");
    await p.close();
    console.log(
      "PASS",
      w,
      "compare, material detail, 13 purchases, advisor context, 40 answers, admin",
    );
  }
}, 7);

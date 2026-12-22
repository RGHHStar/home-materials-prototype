import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { materials, planSystems } from "../shared/catalog.mjs";
import { estimate, metric } from "../shared/units.mjs";
import { entries } from "../functions/_advisor/core.mjs";
import { copy } from "../src/translations.mjs";
test("all public material facts match the advisor even in reversed order", () => {
  const list = entries.filter((e) => e.kind === "plan");
  assert.equal(list.length, 62);
  for (const s of planSystems)
    for (const i of s.items.toReversed()) {
      const e = list.find((e) => e.system_id === s.id && e.name_en === i.en);
      assert.deepEqual(
        [
          e.name_fr,
          e.price_en,
          e.price_fr,
          e.description_en,
          e.description_fr,
          e.score,
          e.environment,
          e.health,
          e.efficiency,
          e.durability,
        ],
        [
          i.fr,
          i.priceEn,
          i.priceFr,
          i.descriptionEn,
          i.descriptionFr,
          i.score,
          i.environment,
          i.health,
          i.efficiency,
          i.durability,
        ],
      );
      const total = estimate({ ...i, priceEn: "changed" }, "en").total;
      assert.equal(total, estimate(i, "fr").total);
      assert.equal(
        total,
        Math.round((i.purchase.quantity * i.purchase.cents) / 100),
      );
    }
});
test("metric quantity and inverse unit price preserve budget, no implicit package conversions", () => {
  assert.equal(metric(2000, "ft2"), 185.80608);
  assert.equal(metric(500, "ft"), 152.4);
  assert.ok(Math.abs(metric(1, "yd3") - 0.764554857984) < 1e-12);
  for (const q of [-1, NaN, Infinity]) assert.throws(() => metric(q, "ft2"));
  assert.throws(() => metric(1, "package"));
  const item = planSystems
    .find((s) => s.id === "exterior")
    .items.find((i) => i.purchase.cents === 130);
  assert.match(item.priceEn, /13\.99 \/ m²/);
  assert.match(item.priceFr, /13,99 \$ CA \/ m²/);
  assert.equal(estimate(item, "fr").total, 2600);
});
test("all translated page labels have both languages", () => {
  const html = readFileSync("index.html", "utf8");
  for (const [, key] of html.matchAll(
    /data-i18n(?:-placeholder|-alt|-aria-label)?="([^"]+)"/g,
  )) {
    for (const lang of ["en", "fr"])
      assert.equal(typeof copy[lang][key], "string", lang + " " + key);
  }
  assert.deepEqual(Object.keys(copy.en).sort(), Object.keys(copy.fr).sort());
});

test("installed insulation estimates stay distinct from package prices in both languages", () => {
  assert.equal(materials.length, 4);
  for (const i of materials) {
    const ref = entries.find(
      (e) => e.kind === "reference" && e.name_en === i.en.name,
    );
    assert.equal(ref.price_en, i.en.cost);
    assert.equal(ref.price_fr, i.fr.cost);
    assert.match(i.en.cost, /ft².*m²/);
    assert.match(i.fr.cost, /pi².*m²/);
  }
});

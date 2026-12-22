import assert from "node:assert/strict";
import { planSystems, materials } from "../shared/catalog.mjs";
const names = new Set();
for (const system of planSystems) {
  for (const item of system.items) {
    const key = system.id + "/" + item.en;
    assert(!names.has(key), key);
    names.add(key);
    const { quantity, cents, basis, per, unit } = item.purchase;
    assert(
      Number.isSafeInteger(quantity) &&
        quantity > 0 &&
        Number.isSafeInteger(cents) &&
        cents > 0,
      key,
    );
    assert(["ft2", "ft", "yd3", "package"].includes(unit), key);
    for (const labels of [basis, per])
      assert(
        labels.length === 2 &&
          labels.every((x) => typeof x === "string" && x.length),
        key,
      );
  }
}
console.log(
  planSystems.length,
  "systems,",
  names.size,
  "options,",
  materials.length,
  "detailed references",
);

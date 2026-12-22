import source from "./materials.mjs";
import { price, installedRange } from "./units.mjs";
export const materials = source.insulation.map((i) => ({
  ...i,
  en: { ...i.en, cost: installedRange(i.installedCentsPerSqFt, "en") },
  fr: { ...i.fr, cost: installedRange(i.installedCentsPerSqFt, "fr") },
}));
export const planSystems = source.systems.map((system) => ({
  ...system,
  items: system.items.map((item) => ({
    ...item,
    priceEn: price(item, "en"),
    priceFr: price(item, "fr"),
  })),
}));
export default { insulation: materials, systems: planSystems };

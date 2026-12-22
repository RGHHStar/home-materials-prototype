import { state, qs, t } from "./session.mjs";
function renderCredits() {
  const credits =
    state.lang === "fr"
      ? [
          [
            "Maison moderne — Shixart1985, CC BY 2.0",
            "https://commons.wikimedia.org/wiki/File:Modern_house_exterior_with_red_roof_and_landscaped_garden_under_clear_blue_sky.jpg",
          ],
          [
            "Fibre de verre — Radomil, CC BY-SA 3.0 / GFDL",
            "https://commons.wikimedia.org/wiki/File:Glass_wool_insulation.jpg",
          ],
          [
            "Laine minérale — Achim Hering, CC BY 3.0",
            "https://commons.wikimedia.org/wiki/File:Rockwool_close_up_3.jpg",
          ],
          [
            "Mousse projetée — Chicagosprayfoam, CC BY-SA 3.0",
            "https://commons.wikimedia.org/wiki/File:Chicago_Closed_Cell_Spray_Foam_Insulation_In_Wall.jpg",
          ],
          [
            "Cellulose — Melville, CC BY 3.0",
            "https://commons.wikimedia.org/wiki/File:Cellulose_insulation.jpg",
          ],
          [
            "Images de référence du plan de construction — sources et licences complètes",
            "assets/plan/system-credits.json",
          ],
        ]
      : [
          [
            "Modern house — Shixart1985, CC BY 2.0",
            "https://commons.wikimedia.org/wiki/File:Modern_house_exterior_with_red_roof_and_landscaped_garden_under_clear_blue_sky.jpg",
          ],
          [
            "Fibreglass — Radomil, CC BY-SA 3.0 / GFDL",
            "https://commons.wikimedia.org/wiki/File:Glass_wool_insulation.jpg",
          ],
          [
            "Mineral wool — Achim Hering, CC BY 3.0",
            "https://commons.wikimedia.org/wiki/File:Rockwool_close_up_3.jpg",
          ],
          [
            "Spray foam — Chicagosprayfoam, CC BY-SA 3.0",
            "https://commons.wikimedia.org/wiki/File:Chicago_Closed_Cell_Spray_Foam_Insulation_In_Wall.jpg",
          ],
          [
            "Cellulose — Melville, CC BY 3.0",
            "https://commons.wikimedia.org/wiki/File:Cellulose_insulation.jpg",
          ],
          [
            "Building-plan reference images — full source and licence records",
            "assets/plan/system-credits.json",
          ],
        ];
  qs("#credits-content").innerHTML =
    `<p>${t("creditsIntro")}</p><ul>${credits.map(([label, url]) => `<li><a href="${url}" target="_blank" rel="noreferrer">${label}</a></li>`).join("")}</ul>`;
}

export { renderCredits };

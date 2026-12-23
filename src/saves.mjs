import { state, qs } from "./session.mjs";
import { planSystems } from "../shared/catalog.mjs";
import { schema, validateData } from "../shared/saves.mjs";
import { builderSelectedEntries, renderBuilder } from "./builder.mjs";
import { renderAssessment } from "./assessment.mjs";
import { scoreAssessment } from "./assessment-score.mjs";

const labels = {
  design: ["My design", "Mon projet"],
  assessment: ["My assessments", "Mes évaluations"],
  guest: [
    "Sign in to save or open your work on another device.",
    "Connectez-vous pour enregistrer ou retrouver votre travail sur un autre appareil.",
  ],
  sign: ["Sign in", "Connexion"],
  save: ["Save design", "Enregistrer"],
  report: ["Save results", "Enregistrer les résultats"],
  open: ["Open saved design", "Projet enregistré"],
  history: ["View history", "Historique"],
  ready: [
    "Choose materials, then save to your account.",
    "Choisissez vos matériaux puis enregistrez votre projet.",
  ],
  finish: [
    "Complete the assessment to save your results.",
    "Terminez l’évaluation pour enregistrer vos résultats.",
  ],
  complete: [
    "Save your results and answers to your account.",
    "Enregistrez vos résultats et réponses dans votre compte.",
  ],
  changed: [
    "Unsaved changes on this device.",
    "Modifications non enregistrées sur cet appareil.",
  ],
  saved: ["Saved to your account", "Enregistré dans votre compte"],
  loaded: ["Opened on this device", "Ouvert sur cet appareil"],
  empty: ["Nothing saved yet.", "Aucun enregistrement."],
  working: ["Connecting…", "Connexion en cours…"],
  unavailable: [
    "Could not confirm. Check your connection and try again.",
    "Impossible de confirmer. Vérifiez votre connexion et réessayez.",
  ],
  conflict: [
    "A different design is saved. Your edits are still here. Open the saved design to review it.",
    "Un autre projet est enregistré. Vos modifications sont intactes. Consultez le projet enregistré.",
  ],
  incompatible: [
    "This version cannot read that save. Please update the site.",
    "Cette version ne peut pas lire ces données. Veuillez actualiser le site.",
  ],
  restore: ["Open", "Ouvrir"],
  replace: ["Replace current work?", "Remplacer le travail actuel ?"],
  cancel: ["Cancel", "Annuler"],
  close: ["Close", "Fermer"],
  more: ["Older results", "Résultats précédents"],
  systems: ["systems", "systèmes"],
  impact: ["Impact", "Impact"],
  again: ["Please sign in again.", "Veuillez vous reconnecter."],
};
const t = (k) => labels[k][state.lang === "fr" ? 1 : 0];
const date = (s) =>
  new Date(s).toLocaleString(state.lang === "fr" ? "fr-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const element = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function button(text, fn, main = false) {
  const b = element("button", text, main ? "save-main" : "save-alt");
  b.type = "button";
  b.onclick = fn;
  return b;
}
function panel(kind) {
  const design = kind === "design",
    root = qs("#save-" + kind),
    auth = window.EverDwellAuth;
  const title = element("strong", ""),
    note = element("span", ""),
    info = element("div", "", "save-info"),
    actions = element("div", "", "save-actions"),
    list = element("div", "", "save-list");
  note.setAttribute("role", "status");
  info.append(title, note);
  const icon = element("div", "", "save-icon");
  icon.innerHTML =
    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 18a5 5 0 0 1-.3-10A6.5 6.5 0 0 1 19 10a4 4 0 0 1-.5 8M12 21V11m-4 4 4-4 4 4"/></svg>';
  root.append(icon, info, actions, list);
  let version = 0,
    epoch = 0,
    busy = false,
    message = "",
    time = "",
    rows = [],
    next = null,
    confirm = null,
    baseline = "",
    controller;
  const snapshot = () =>
    design
      ? Object.fromEntries(
          builderSelectedEntries().map(({ system, item }) => [
            system.id,
            item.en,
          ]),
        )
      : { ...state.assessmentAnswers };
  const canSave = () =>
    design ? builderSelectedEntries().length > 0 : state.assessmentComplete;
  function draw() {
    title.textContent = t(kind);
    actions.replaceChildren();
    list.replaceChildren();
    const signed = auth?.isSignedIn();
    const hint = !signed
      ? "guest"
      : baseline === JSON.stringify(snapshot())
        ? "saved"
        : design
          ? canSave()
            ? "changed"
            : "ready"
          : canSave()
            ? "complete"
            : "finish";
    note.textContent =
      t(busy ? "working" : message || hint) +
      (!busy && time ? " · " + date(time) : "");
    if (!signed) {
      actions.append(
        button(
          t("sign"),
          (e) => auth?.open({ context: "saves", returnFocus: e.currentTarget }),
          true,
        ),
      );
      return;
    }
    const open = button(
      t(rows.length ? "close" : design ? "open" : "history"),
      () => {
        if (rows.length) {
          rows = [];
          confirm = null;
          draw();
        } else run(false);
      },
    );
    open.disabled = busy;
    actions.append(open);
    if (design || canSave()) {
      const save = button(t(design ? "save" : "report"), () => run(true), true);
      save.disabled =
        busy ||
        !canSave() ||
        baseline === JSON.stringify(snapshot()) ||
        message === "conflict";
      actions.append(save);
    }
    for (const row of rows) {
      const line = element("div", "", "save-row");
      const summary = design
        ? Object.keys(row.data).length +
          " / " +
          planSystems.length +
          " " +
          t("systems")
        : t("impact") +
          " " +
          Math.round(scoreAssessment(row.data).ratio * 100) +
          "/100";
      const desc = element("div", "");
      desc.append(
        element("strong", summary),
        element("span", date(row.savedAt)),
      );
      if (design)
        desc.append(
          element(
            "span",
            planSystems
              .flatMap((s) =>
                s.items
                  .filter((i) => i.en === row.data[s.id])
                  .map((i) => i[state.lang]),
              )
              .join(" · "),
          ),
        );
      line.append(desc);
      if (confirm === row)
        line.append(
          button(t("cancel"), () => {
            confirm = null;
            draw();
          }),
        );
      const apply = button(
        t(confirm === row ? "replace" : "restore"),
        () => {
          if (busy) return;
          if (
            confirm !== row &&
            Object.keys(snapshot()).length &&
            JSON.stringify(snapshot()) !== JSON.stringify(row.data)
          ) {
            confirm = row;
            draw();
            return;
          }
          if (design) {
            version = row.version;
            for (const s of planSystems) {
              const i = s.items.findIndex((m) => m.en === row.data[s.id]);
              state.builderSelections[s.id] = i < 0 ? null : i;
            }
            state.builderPart = Object.keys(row.data)[0];
            renderBuilder();
          } else {
            state.assessmentAnswers = { ...row.data };
            state.assessmentComplete = true;
            renderAssessment();
          }
          baseline = JSON.stringify(snapshot());
          message = "loaded";
          time = row.savedAt;
          rows = [];
          confirm = null;
          draw();
        },
        true,
      );
      apply.disabled = busy;
      line.append(apply);
      list.append(line);
    }
    if (rows.length && next)
      list.append(button(t("more"), () => run(false, next)));
  }
  async function run(save, before = null) {
    if (busy) return;
    const start = epoch,
      local = snapshot(),
      json = JSON.stringify(local);
    controller = new AbortController();
    busy = true;
    confirm = null;
    draw();
    try {
      const token = await auth.getAccessToken();
      if (start !== epoch) return;
      if (!token) {
        message = "again";
        auth.open({ context: "saves", reauthenticate: true });
        return;
      }
      const response = await fetch(
        "/api/saves?kind=" + kind + (before ? "&before=" + before : ""),
        {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15000),
          ]),
          method: save ? (design ? "PUT" : "POST") : "GET",
          headers: {
            Authorization: "Bearer " + token,
            ...(save ? { "Content-Type": "application/json" } : {}),
          },
          body: save
            ? JSON.stringify({
                schema,
                data: local,
                ...(design ? { version } : {}),
              })
            : undefined,
        },
      );
      if (start !== epoch) return;
      time = "";
      if (response.status === 401) {
        message = "again";
        auth.open({ context: "saves", reauthenticate: true });
        return;
      }
      if (response.status === 409) {
        message = "conflict";
        rows = [];
        return;
      }
      if (!response.ok) throw Error();
      const result = await response.json();
      if (start !== epoch) return;
      const batch = save
        ? [result[kind]]
        : design
          ? result.design
            ? [result.design]
            : []
          : result.history;
      if (
        batch.some(
          (row) => row.schema !== schema || !validateData(kind, row.data),
        )
      ) {
        message = "incompatible";
        return;
      }
      if (save) {
        if (design) version = result.design.version;
        baseline = json;
        rows = [];
        message = json === JSON.stringify(snapshot()) ? "saved" : "changed";
        if (message === "saved") time = result[kind].savedAt;
      } else {
        rows = before ? rows.concat(batch) : batch;
        next = result.next;
        if (!rows.length) message = "empty";
        else if (message !== "conflict") message = "";
      }
    } catch {
      if (start === epoch) {
        message = "unavailable";
        time = "";
      }
    } finally {
      if (start === epoch) {
        busy = false;
        draw();
      }
    }
  }
  function clear() {
    epoch++;
    controller?.abort();
    version = 0;
    baseline = "";
    busy = false;
    message = "";
    time = "";
    rows = [];
    confirm = null;
    next = null;
    if (design) {
      for (const s of planSystems) state.builderSelections[s.id] = null;
      if (state.route === "house" && qs("#detail-modal").open) {
        qs("#detail-modal").close();
        qs("#detail-content").replaceChildren();
      }
      state.builderPart = planSystems[0].id;
      renderBuilder();
    } else {
      qs("#assessment-results").replaceChildren();
      state.assessmentStep = 0;
      state.assessmentComplete = false;
      state.assessmentAnswers = {};
      renderAssessment();
    }
    draw();
  }
  window.addEventListener("everdwell:auth-change", ({ detail }) => {
    if (!detail.signedIn || detail.accountChanged) clear();
    else draw();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-lang]")) {
      draw();
      return;
    }
    if (
      !e.target.closest(
        design
          ? "[data-builder-material]"
          : "#assessment-next,#assessment-restart",
      )
    )
      return;
    if (message !== "conflict") {
      message = "";
      time = "";
    }
    confirm = null;
    draw();
  });
  draw();
}
export function initSaves() {
  panel("design");
  panel("assessment");
}

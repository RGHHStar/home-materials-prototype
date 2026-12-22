import { feedbackCopy } from "../src/admin/feedback-copy.mjs";
import { fresh } from "../src/admin/demo.mjs";
import { readFilters, matchesDemo } from "../src/admin/filters.mjs";
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const demo = window.AdminSession?.demo === true;
  const copy = feedbackCopy(demo);
  const KEY = "everdwell-admin-local-demo-v1",
    LANG = "everdwell-admin-demo-language";
  let rows = demo ? fresh() : [],
    lang = "zh",
    filter = "all",
    activeId = null,
    busy = false,
    returnButton = null,
    toastTimer,
    nextCursor = null,
    loading = false,
    dataRevision = 0,
    stateReady = false,
    dataError = "";
  let mailReady = false;
  const replyRequests = new Map();
  const mailHistory = demo
    ? null
    : window.EverDwellMailHistory.create({
        api: window.AdminSession.api,
        onChange: renderDialog,
        onRetry: retryEmail,
        node,
        t: (key) => t(key),
      });
  const drafts = new Map();
  try {
    lang = localStorage.getItem(LANG) === "en" ? "en" : "zh";
    const saved = demo ? JSON.parse(localStorage.getItem(KEY) || "null") : null;
    if (Array.isArray(saved))
      for (const row of rows) {
        const state = saved.find((x) => x && x.id === row.id);
        if (!state) continue;
        if (["pending", "done"].includes(state.status))
          row.status = state.status;
        if (Array.isArray(state.replies))
          row.replies = state.replies
            .filter(
              (r) =>
                r &&
                typeof r.date === "string" &&
                Number.isFinite(Date.parse(r.date)) &&
                ((typeof r.text === "string" && r.text.length <= 5000) ||
                  (r.sample &&
                    typeof r.sample.zh === "string" &&
                    typeof r.sample.en === "string")),
            )
            .slice(-100);
      }
  } catch {}
  const t = (key, vars = {}) =>
    Object.entries(vars).reduce(
      (text, [key, value]) => text.replaceAll("{" + key + "}", String(value)),
      copy[lang][key] || key,
    );
  function node(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const date = (value) =>
    new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-CA", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  function persist() {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify(
          rows.map(({ id, status, replies }) => ({ id, status, replies })),
        ),
      );
      return true;
    } catch {
      return false;
    }
  }
  let totals = null,
    matched = 0,
    pageRevision = 0,
    hasPage = false,
    filters = { status: "all" },
    liveReply = null;
  function applyFilters(next = filter) {
    if (!$("feedback-filters").reportValidity()) return;
    const input = readFilters($, t, filter);
    if (!input) return;
    filter = next;
    filters = { ...input, status: filter };
    if (!demo) {
      rows = [];
      nextCursor = null;
      hasPage = false;
      loadFeedback();
    }
    render();
  }
  function clearFilters() {
    $("feedback-filters").reset();
    $("filter-error").hidden = true;
    filter = "all";
    filters = { status: filter };
  }
  function reflectStatus(row, saved) {
    if (!rows.includes(row) || loading) return loadFeedback();
    if (totals && saved.status !== row.status) {
      totals[row.status]--;
      totals[saved.status]++;
    }
    row.status = saved.status;
    row.version = saved.version;
    if (filter !== "all" && row.status !== filter) {
      rows = rows.filter((other) => other.id !== row.id);
      matched = Math.max(0, matched - 1);
      if (!rows.length && nextCursor) return loadFeedback(true);
    }
  }
  function renderSummary() {
    if (demo) {
      const pending = rows.filter((row) => row.status === "pending").length;
      totals = { total: rows.length, pending, done: rows.length - pending };
    }
    for (const [id, key] of [
      ["total-count", "total"],
      ["pending-count", "pending"],
      ["done-count", "done"],
      ["nav-count", "pending"],
      ["filter-total", "total"],
    ]) {
      $(id).textContent = totals?.[key] ?? "—";
    }
  }
  async function firstLoad() {
    if (demo || !window.AdminSession.current()) return;
    if (location.hash === "#feedback") {
      await loadFeedback();
      return;
    }
    const request = ++pageRevision;
    try {
      const data = await window.AdminSession.api("feedback/summary");
      if (request === pageRevision) {
        totals = data.counts;
        renderSummary();
      }
    } catch {
      if (request === pageRevision) {
        totals = null;
        renderSummary();
      }
    }
  }
  function toRow(row) {
    return {
      id: row.id,
      email: row.email || "",
      initials: row.email ? row.email.slice(0, 2).toUpperCase() : "?",
      category: row.category,
      section: row.section,
      date: new Date(row.created_at * 1000).toISOString(),
      status: row.status,
      version: row.version,
      message: { zh: row.message, en: row.message },
      replyCount: row.replyCount || 0,
    };
  }
  async function loadFeedback(append = false) {
    if (
      demo ||
      !window.AdminSession.current() ||
      (append && (!nextCursor || loading))
    )
      return;
    const revision = ++pageRevision;
    loading = true;
    dataError = "loading";
    renderDataStatus();
    try {
      const body = JSON.stringify({
        ...filters,
        before: append ? nextCursor : null,
      });
      const data = await window.AdminSession.api("feedback/search", {
        method: "POST",
        body,
      });
      if (revision !== pageRevision) return;
      const incoming = data.items.map(toRow);
      rows = append ? [...rows, ...incoming] : incoming;
      nextCursor = data.nextCursor;
      totals = data.counts;
      matched = data.matched;
      hasPage = true;
      stateReady = data.stateReady;
      mailReady = data.mailReady === true;
      dataError =
        stateReady && window.AdminSession.current()?.remoteWrites
          ? "ready"
          : "readOnly";
      if ($("reply-dialog").open) {
        liveReply = rows.find((row) => row.id === activeId) || liveReply;
        renderDialog();
      }
    } catch (e) {
      if (revision !== pageRevision) return;
      dataError = copy.zh[e.error] ? e.error : "data_unavailable";
    } finally {
      if (revision === pageRevision) {
        loading = false;
        renderRows();
        renderDataStatus();
      }
    }
  }
  function renderDataStatus() {
    if (demo) return;
    $("data-status").hidden = !dataError;
    $("data-status").textContent = t(dataError);
    $("reset").disabled = loading;
    $("load-more").hidden = !nextCursor;
    $("load-more").disabled = loading;
    $("load-more").textContent = t("loadMore");
  }
  function toast(key, vars) {
    clearTimeout(toastTimer);
    $("toast").textContent = t(key, vars);
    $("toast").hidden = false;
    toastTimer = setTimeout(() => ($("toast").hidden = true), 5500);
  }
  function renderRows() {
    const shown = demo ? rows.filter((row) => matchesDemo(row, filters)) : rows;
    const body = $("feedback-rows");
    body.replaceChildren();
    for (const row of shown) {
      const tr = node("tr");
      tr.dataset.id = row.id;
      const user = node("td"),
        wrap = node("div", "user-cell"),
        details = node("div", "user-details");
      wrap.append(node("span", "user-avatar", row.initials));
      details.append(
        node("span", "email", row.email || t("missingUser")),
        node("time", "row-date", date(row.date)),
      );
      details.lastChild.dateTime = row.date;
      wrap.append(details);
      user.append(wrap);
      const category = node("td");
      category.append(node("span", "tag " + row.category, t(row.category)));
      const content = node("td");
      content.append(
        node("span", "section-label", t(row.section)),
        node("p", "feedback-message", row.message[lang]),
      );
      const action = node("td"),
        reply = node("button", "reply-button");
      reply.type = "button";
      reply.setAttribute("aria-label", t("replyFor", { email: row.email }));
      reply.append(node("span", "", t("reply")), node("span", ""));
      reply.lastChild.innerHTML =
        '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
      reply.lastChild.setAttribute("aria-hidden", "true");
      reply.addEventListener("click", () => openReply(row.id, reply));
      action.append(reply);
      const replyCount = demo ? row.replies.length : row.replyCount;
      if (replyCount)
        action.append(
          node("span", "reply-number", t("replyCount", { n: replyCount })),
        );
      const status = node("td"),
        select = node("select", "status-select " + row.status);
      select.setAttribute("aria-label", t("statusFor", { email: row.email }));
      for (const value of ["pending", "done"]) {
        const option = node("option", "", t(value));
        option.value = value;
        select.append(option);
      }
      select.value = row.status;
      select.disabled =
        !demo && (!stateReady || !window.AdminSession.current()?.remoteWrites);
      select.addEventListener("change", async () => {
        const requested = select.value,
          revision = dataRevision;
        select.disabled = true;
        try {
          if (demo) {
            row.status = requested;
            toast(persist() ? "statusSaved" : "storageError", {
              status: t(row.status),
            });
          } else {
            const saved = await window.AdminSession.api("status", {
              method: "PATCH",
              body: JSON.stringify({
                id: row.id,
                status: requested,
                version: row.version,
              }),
            });
            if (revision !== dataRevision) return;
            await reflectStatus(row, saved);
            toast("statusSaved");
          }
        } catch (e) {
          if (revision !== dataRevision) return;
          toast(copy.zh[e.error] ? e.error : "data_unavailable");
          if (e.error === "status_conflict") await loadFeedback();
        } finally {
          if (revision === dataRevision) {
            renderRows();
            const next = $("feedback-rows").querySelector(
              `[data-id="${row.id}"] select`,
            );
            (
              next || document.querySelector(`[data-filter="${filter}"]`)
            ).focus();
          }
        }
      });
      status.append(select);
      tr.append(user, category, content, action, status);
      body.append(tr);
    }
    renderSummary();
    $("result-count").textContent =
      demo || hasPage
        ? t("results", {
            n: shown.length,
            total: demo ? shown.length : matched,
          })
        : "—";
    $("empty").hidden = shown.length > 0 || (!demo && (!hasPage || loading));
  }
  function updateSend() {
    if (!demo)
      $("send-reply").disabled =
        busy ||
        !mailReady ||
        !liveReply?.email ||
        !window.AdminSession.current()?.remoteWrites ||
        !mailHistory.canSend() ||
        mailHistory.failedDraft($("reply-message").value);
  }
  function renderDialog() {
    const row = demo ? rows.find((r) => r.id === activeId) : liveReply;
    if (!row) return;
    $("recipient").textContent = row.email || t("missingUser");
    $("original-message").textContent = row.message[lang];
    const history = $("history");
    if (demo) {
      history.replaceChildren();
      history.hidden = !row.replies.length;
    }
    history.setAttribute("aria-label", t("history"));
    if (demo && row.replies.length) {
      history.append(node("h3", "", t("history")));
      for (const reply of row.replies) {
        const article = node("article");
        article.append(
          node("time", "", date(reply.date)),
          node("p", "", reply.text ?? reply.sample[lang]),
        );
        history.append(article);
      }
    }
    if (!demo) {
      const writable = !!(
        mailReady &&
        row.email &&
        window.AdminSession.current()?.remoteWrites
      );
      mailHistory.render(history, busy, writable);
      updateSend();
    }
    $("send-reply").querySelector("[data-i18n]").textContent = t(
      busy ? "sending" : "send",
    );
  }
  function mailNotice(key) {
    $("reply-feedback").textContent = t(key);
    $("reply-feedback").hidden = false;
    $("reply-feedback").scrollIntoView({ block: "nearest" });
  }
  async function afterMail() {
    $("history").scrollTop = 0;
    await Promise.all([mailHistory.refresh(), loadFeedback()]);
  }
  async function retryEmail(id) {
    if (busy || !mailReady || !window.AdminSession.current()?.remoteWrites)
      return;
    busy = true;
    renderDialog();
    const revision = dataRevision;
    try {
      const result = await window.AdminSession.api("mail/retry", {
        method: "POST",
        body: JSON.stringify({ id }),
      });
      if (revision !== dataRevision) return;
      if (
        result.mail.status === "accepted" &&
        result.mail.kind === "reply" &&
        $("reply-message").value === result.mail.body
      ) {
        drafts.delete(activeId);
        replyRequests.delete(activeId);
        $("reply-message").value = "";
        $("reply-count").textContent = "0 / 5,000";
      }
      mailNotice(
        result.mail.status === "accepted"
          ? result.mail.kind === "ack"
            ? "checkMail"
            : "mailAccepted"
          : result.mail.status === "failed"
            ? "mailFailed"
            : "mailUnknown",
      );
    } catch (e) {
      if (revision === dataRevision)
        mailNotice(copy.zh[e.error] ? e.error : "mailUnknown");
    } finally {
      if (revision === dataRevision) {
        await afterMail();
        if (revision === dataRevision) {
          busy = false;
          renderDialog();
        }
      }
    }
  }
  function render() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = "EverDwell · " + t("feedbackNav");
    document
      .querySelectorAll("[data-i18n]")
      .forEach((n) => (n.textContent = t(n.dataset.i18n)));
    document
      .querySelectorAll("[data-placeholder]")
      .forEach((n) => (n.placeholder = t(n.dataset.placeholder)));
    renderSearchField();
    if (!$("filter-error").hidden)
      $("filter-error").textContent = t("dateError");
    $("close-reply").setAttribute("aria-label", t("close"));
    document
      .querySelectorAll("[data-lang]")
      .forEach((n) =>
        n.setAttribute("aria-pressed", String(n.dataset.lang === lang)),
      );
    document
      .querySelectorAll("[data-filter]")
      .forEach((n) =>
        n.setAttribute("aria-pressed", String(n.dataset.filter === filter)),
      );
    if (!$("reply-error").hidden) $("reply-error").textContent = t("required");
    renderRows();
    renderDialog();
    renderDataStatus();
  }
  function openReply(id, button) {
    activeId = id;
    if (!demo) liveReply = rows.find((row) => row.id === id);
    returnButton = button;
    $("reply-feedback").hidden = true;
    $("history").scrollTop = 0;
    mailHistory?.open(id);
    $("reply-message").value = drafts.get(id) || "";
    $("reply-count").textContent = `${$("reply-message").value.length} / 5,000`;
    $("reply-error").hidden = true;
    $("reply-message").removeAttribute("aria-invalid");
    renderDialog();
    $("reply-dialog").showModal();
    $("reply-message").focus();
  }
  function closeReply() {
    if (!busy) $("reply-dialog").close();
  }
  $("close-reply").addEventListener("click", closeReply);
  $("cancel-reply").addEventListener("click", closeReply);
  $("reply-dialog").addEventListener("cancel", (event) => {
    if (busy) event.preventDefault();
  });
  $("reply-dialog").addEventListener("close", () => {
    if (activeId !== null) drafts.set(activeId, $("reply-message").value);
    const target = returnButton?.isConnected
      ? returnButton
      : $("feedback-rows").querySelector(`[data-id="${activeId}"] button`);
    (target || document.querySelector(`[data-filter="${filter}"]`)).focus();
    activeId = null;
    returnButton = null;
    liveReply = null;
    mailHistory?.reset();
    $("history").replaceChildren();
    $("reply-feedback").hidden = true;
  });
  $("reply-message").addEventListener("input", () => {
    updateSend();
    $("reply-feedback").hidden = true;
    drafts.set(activeId, $("reply-message").value);
    $("reply-count").textContent = `${$("reply-message").value.length} / 5,000`;
    $("reply-error").hidden = true;
    $("reply-message").removeAttribute("aria-invalid");
  });
  $("reply-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy || activeId === null) return;
    const text = $("reply-message").value;
    if (!text.trim()) {
      $("reply-error").textContent = t("required");
      $("reply-error").hidden = false;
      $("reply-message").setAttribute("aria-invalid", "true");
      $("reply-message").focus();
      return;
    }
    if (!demo) {
      if (!mailReady) {
        mailNotice("mail_not_configured");
        return;
      }
      if (
        !mailHistory.canSend() ||
        mailHistory.failedDraft(text) ||
        !window.AdminSession.current()?.remoteWrites
      )
        return;
      const row = liveReply,
        revision = dataRevision;
      if (!row?.email || row.id !== activeId) return;
      let request = replyRequests.get(row.id);
      if (!request || request.text !== text) {
        request = {
          id: row.id,
          text,
          requestId: crypto.randomUUID(),
          version: row.version,
        };
        replyRequests.set(row.id, request);
      }
      busy = true;
      ["send-reply", "cancel-reply", "close-reply", "reply-message"].forEach(
        (id) => ($(id).disabled = true),
      );
      renderDialog();
      try {
        const result = await window.AdminSession.api("reply", {
          method: "POST",
          body: JSON.stringify(request),
        });
        if (revision !== dataRevision) return;
        if (result.mail.status === "accepted") {
          drafts.delete(row.id);
          replyRequests.delete(row.id);
          $("reply-message").value = "";
          $("reply-count").textContent = "0 / 5,000";
          mailNotice("mailAccepted");
        } else
          mailNotice(
            result.mail.status === "failed" ? "mailFailed" : "mailUnknown",
          );
      } catch (e) {
        if (revision === dataRevision) {
          if (e.error === "reply_conflict") replyRequests.delete(row.id);
          mailNotice(copy.zh[e.error] ? e.error : "mailUnknown");
        }
      } finally {
        if (revision === dataRevision) await afterMail();
        if (revision === dataRevision) {
          busy = false;
          ["cancel-reply", "close-reply", "reply-message"].forEach(
            (id) => ($(id).disabled = false),
          );
          renderDialog();
        }
      }
      return;
    }
    busy = true;
    $("reply-form").setAttribute("aria-busy", "true");
    ["send-reply", "cancel-reply", "close-reply", "reply-message"].forEach(
      (id) => ($(id).disabled = true),
    );
    renderDialog();
    // LOCAL DEMO ONLY. No fetch, email, authentication credentials or live database access.
    await new Promise((resolve) => setTimeout(resolve, 650));
    const row = rows.find((r) => r.id === activeId);
    row.replies.push({ date: new Date().toISOString(), text });
    row.status = "done";
    const stored = persist();
    drafts.delete(activeId);
    $("reply-message").value = "";
    busy = false;
    $("reply-form").setAttribute("aria-busy", "false");
    ["send-reply", "cancel-reply", "close-reply", "reply-message"].forEach(
      (id) => ($(id).disabled = false),
    );
    renderRows();
    closeReply();
    toast(stored ? "saved" : "storageError");
  });
  document.querySelectorAll("[data-lang]").forEach((button) =>
    button.addEventListener("click", () => {
      lang = button.dataset.lang;
      try {
        localStorage.setItem(LANG, lang);
      } catch {}
      $("toast").hidden = true;
      render();
    }),
  );
  function renderSearchField() {
    const label = t(
      $("feedback-mode").value === "email" ? "searchEmail" : "search",
    );
    $("search").placeholder = label;
    $("search").setAttribute("aria-label", label);
  }
  document
    .querySelectorAll("[data-filter]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        applyFilters(button.dataset.filter),
      ),
    );
  $("feedback-filters").addEventListener("submit", (event) => {
    event.preventDefault();
    applyFilters();
  });
  $("feedback-clear").addEventListener("click", () => {
    clearFilters();
    applyFilters();
  });
  $("feedback-mode").addEventListener("change", () => {
    renderSearchField();
    $("search").focus();
  });
  $("search").addEventListener("input", () => {
    if (!$("search").value && filters.q) applyFilters();
  });
  for (const id of ["feedback-from", "feedback-to"])
    $(id).addEventListener("change", () => applyFilters());
  window.addEventListener("hashchange", () => {
    if (location.hash === "#feedback" && !hasPage && !loading && !demo)
      loadFeedback();
  });
  $("reset").addEventListener("click", () =>
    demo ? $("reset-dialog").showModal() : applyFilters(),
  );
  $("cancel-reset").addEventListener("click", () => $("reset-dialog").close());
  $("confirm-reset").addEventListener("click", () => {
    if (!demo) return;
    rows = fresh();
    drafts.clear();
    const stored = persist();
    clearFilters();
    $("reset-dialog").close();
    render();
    toast(stored ? "resetSaved" : "storageError");
  });
  $("load-more").addEventListener("click", () => loadFeedback(true));
  window.addEventListener("admin-session-change", (event) => {
    if (demo) return;
    dataRevision++;
    pageRevision++;
    rows = [];
    liveReply = null;
    totals = null;
    matched = 0;
    hasPage = false;
    loading = false;
    mailHistory?.reset();
    busy = false;
    ["cancel-reply", "close-reply", "reply-message"].forEach(
      (id) => ($(id).disabled = false),
    );
    clearFilters();
    drafts.clear();
    replyRequests.clear();
    nextCursor = null;
    stateReady = false;
    mailReady = false;
    dataError = "";
    $("search").value = "";
    $("reply-message").value = "";
    if ($("reply-dialog").open) $("reply-dialog").close();
    renderRows();
    renderDataStatus();
    if (event.detail) firstLoad();
    if (!event.detail) {
      $("history").replaceChildren();
      $("recipient").textContent = "";
      $("original-message").textContent = "";
    }
  });
  render();
  if (!demo && window.AdminSession.current()) firstLoad();
})();

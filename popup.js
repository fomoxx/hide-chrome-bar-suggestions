import { DICT, formatRelativeTime, resolveLang } from "./lib/i18n.js";
import { MAX_CUSTOM_SITES, normalizeCustomSite, SEARCH_ENGINES } from "./lib/rules.js";

const SETTINGS_URL = "chrome://settings/syncSetup";

const els = {
  titleText: document.getElementById("titleText"),
  enableSwitchLabel: document.getElementById("enableSwitchLabel"),
  enableToggle: document.getElementById("enableToggle"),
  statusDot: document.getElementById("statusDot"),
  clearedText: document.getElementById("clearedText"),
  metaText: document.getElementById("metaText"),
  cleanNowBtn: document.getElementById("cleanNowBtn"),
  cleanNowLabel: document.getElementById("cleanNowLabel"),
  enginesTitle: document.getElementById("enginesTitle"),
  enginesToggleBtn: document.getElementById("enginesToggleBtn"),
  enginesSummary: document.getElementById("enginesSummary"),
  enginesDrawer: document.getElementById("enginesDrawer"),
  enginesGrid: document.getElementById("enginesGrid"),
  enginesHint: document.getElementById("enginesHint"),
  helpCard: document.getElementById("helpCard"),
  helpTitle: document.getElementById("helpTitle"),
  helpCloseBtn: document.getElementById("helpCloseBtn"),
  tipClockTitle: document.getElementById("tipClockTitle"),
  tipClockBody: document.getElementById("tipClockBody"),
  tipSyncTitle: document.getElementById("tipSyncTitle"),
  tipSyncBody: document.getElementById("tipSyncBody"),
  tipOtherTitle: document.getElementById("tipOtherTitle"),
  tipOtherBody: document.getElementById("tipOtherBody"),
  copySettingsBtn: document.getElementById("copySettingsBtn"),
  sitesLabel: document.getElementById("sitesLabel"),
  sitesPills: document.getElementById("sitesPills"),
  showAddBtn: document.getElementById("showAddBtn"),
  customForm: document.getElementById("customForm"),
  customInput: document.getElementById("customInput"),
  addCustomBtn: document.getElementById("addCustomBtn"),
  cancelAddBtn: document.getElementById("cancelAddBtn"),
  customError: document.getElementById("customError"),
  footerHomeLink: document.getElementById("footerHomeLink"),
  footerTavreLink: document.getElementById("footerTavreLink"),
  helpTextBtn: document.getElementById("helpTextBtn"),
  langBtn: document.getElementById("langBtn"),
};

let currentState = null;
let isBusy = false;
let enginesOpen = false;
let helpOpen = false;
let addFormOpen = false;
let flashFeedback = "";
let copyResetTimer = null;

function sendMessage(payload) {
  return chrome.runtime.sendMessage(payload);
}

function getBrowserLang() {
  if (typeof chrome !== "undefined" && chrome.i18n?.getUILanguage) {
    return chrome.i18n.getUILanguage();
  }
  return navigator.language || "en";
}

function getLang() {
  return resolveLang(currentState?.uiLang || "auto", getBrowserLang());
}

function getStrings() {
  return DICT[getLang()];
}

function showCustomError(text) {
  if (!text) {
    els.customError.hidden = true;
    els.customError.textContent = "";
    return;
  }
  els.customError.textContent = text;
  els.customError.hidden = false;
}

function setHelpOpen(next) {
  helpOpen = next;
  if (helpOpen) {
    enginesOpen = false;
    addFormOpen = false;
    showCustomError("");
  }
  render();
}

function render() {
  if (!currentState) return;
  const lang = getLang();
  const t = DICT[lang];
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

  els.titleText.textContent = t.title;
  els.helpTextBtn.setAttribute("aria-expanded", String(helpOpen));

  els.enableSwitchLabel.title = t.toggleLabel;
  els.enableToggle.setAttribute("aria-label", t.toggleLabel);
  els.enableToggle.checked = Boolean(currentState.enabled);

  els.statusDot.classList.toggle("is-paused", !currentState.enabled);
  const total = currentState.stats.totalCleared || 0;
  els.clearedText.textContent = t.clearedSummary(total);
  if (flashFeedback) {
    els.metaText.textContent = flashFeedback;
  } else if (!currentState.enabled) {
    els.metaText.textContent = t.cleanPausedHint;
  } else {
    els.metaText.textContent = formatRelativeTime(currentState.stats.lastClearedAt, t);
  }

  els.cleanNowBtn.disabled = isBusy;
  els.cleanNowLabel.textContent = isBusy ? t.cleaning : t.cleanNow;

  const activeEngineLabels = SEARCH_ENGINES.filter((e) => currentState.engines[e.id]).map((e) => e.label);
  els.enginesTitle.textContent = t.enginesTitle;
  els.enginesSummary.textContent = t.enginesSummary(activeEngineLabels);
  els.enginesToggleBtn.setAttribute("aria-expanded", String(enginesOpen));
  els.enginesDrawer.hidden = !enginesOpen;
  els.enginesHint.textContent = t.enginesHint;
  renderEngines();

  els.helpCard.hidden = !helpOpen;
  els.helpTitle.textContent = t.helpTitle;
  els.tipClockTitle.textContent = t.tipClockTitle;
  els.tipClockBody.textContent = t.tipClockBody;
  els.tipSyncTitle.textContent = t.tipSyncTitle;
  els.tipSyncBody.textContent = t.tipSyncBody;
  els.tipOtherTitle.textContent = t.tipOtherTitle;
  els.tipOtherBody.textContent = t.tipOtherBody;
  if (!copyResetTimer) {
    els.copySettingsBtn.textContent = t.copySettingsUrl;
  }

  els.sitesLabel.textContent = t.sitesLabel;
  els.showAddBtn.textContent = t.addSiteBtn;
  els.showAddBtn.hidden = addFormOpen;
  els.showAddBtn.disabled = currentState.customSites.length >= MAX_CUSTOM_SITES || isBusy;
  els.customForm.hidden = !addFormOpen;
  els.customInput.placeholder = t.customPlaceholder;
  els.addCustomBtn.textContent = t.addBtn;
  els.addCustomBtn.disabled = isBusy;
  els.cancelAddBtn.textContent = t.cancelBtn;
  renderSites(t);

  els.footerHomeLink.textContent = t.footerBy;
  els.footerHomeLink.href = t.footerHomeUrl;
  els.footerTavreLink.textContent = t.footerTavre;
  els.footerTavreLink.href = t.footerTavreUrl;
  els.helpTextBtn.textContent = t.helpBtn;
  els.langBtn.textContent = t.langSwitchLabel;
  els.langBtn.title = t.langSwitchTitle;
}

function renderEngines() {
  els.enginesGrid.textContent = "";
  for (const engine of SEARCH_ENGINES) {
    const active = Boolean(currentState.engines[engine.id]);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "engine-chip";
    btn.dataset.engineId = engine.id;
    btn.setAttribute("aria-pressed", String(active));

    const dot = document.createElement("span");
    dot.className = "engine-chip-dot";
    dot.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = engine.label;

    btn.append(dot, text);
    btn.addEventListener("click", () => handleEngineToggle(engine.id));
    els.enginesGrid.appendChild(btn);
  }
}

function renderSites(t) {
  const sites = currentState.customSites;
  els.sitesPills.textContent = "";

  if (sites.length === 0) {
    const empty = document.createElement("span");
    empty.className = "sites-empty";
    empty.textContent = t.sitesEmpty;
    els.sitesPills.appendChild(empty);
    return;
  }

  for (const rule of sites) {
    const pill = document.createElement("span");
    pill.className = "site-pill";

    const text = document.createElement("span");
    text.className = "site-pill-text";
    text.textContent = rule;
    text.title = rule;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "site-pill-remove";
    removeBtn.textContent = "×";
    removeBtn.setAttribute("aria-label", t.removeRuleLabel(rule));
    removeBtn.addEventListener("click", () => handleRemoveCustomSite(rule));

    pill.append(text, removeBtn);
    els.sitesPills.appendChild(pill);
  }
}

async function patchState(patch) {
  const res = await sendMessage({ type: "UPDATE_STATE", patch });
  if (res?.ok && res.state) {
    currentState = res.state;
  }
  render();
}

async function handleEngineToggle(engineId) {
  if (!currentState || isBusy) return;
  const nextValue = !currentState.engines[engineId];
  const nextEngines = { ...currentState.engines, [engineId]: nextValue };
  await patchState({ engines: nextEngines });

  if (nextValue) {
    const res = await sendMessage({ type: "CLEAN_ENGINE", engineId });
    if (res?.ok) {
      if (res.state?.stats) currentState = { ...currentState, stats: res.state.stats };
      if (res.deletedCount > 0 || res.failedCount > 0 || res.incomplete) {
        flashFeedback = getStrings().cleanDone(
          res.deletedCount || 0,
          res.failedCount || 0,
          Boolean(res.incomplete)
        );
      }
      render();
    }
  }
}

async function handleRemoveCustomSite(rule) {
  if (!currentState || isBusy) return;
  showCustomError("");
  const nextSites = currentState.customSites.filter((item) => item !== rule);
  flashFeedback = getStrings().customRemoved(rule);
  await patchState({ customSites: nextSites });
}

els.enableToggle.addEventListener("change", async () => {
  const enabled = els.enableToggle.checked;
  flashFeedback = "";
  await patchState({ enabled });
});

els.enginesToggleBtn.addEventListener("click", () => {
  enginesOpen = !enginesOpen;
  if (enginesOpen) {
    helpOpen = false;
  }
  render();
});

els.helpTextBtn.addEventListener("click", () => setHelpOpen(!helpOpen));
els.helpCloseBtn.addEventListener("click", () => setHelpOpen(false));

els.showAddBtn.addEventListener("click", () => {
  addFormOpen = true;
  helpOpen = false;
  showCustomError("");
  render();
  els.customInput.focus();
});

els.cancelAddBtn.addEventListener("click", () => {
  addFormOpen = false;
  els.customInput.value = "";
  showCustomError("");
  render();
});

els.customInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    addFormOpen = false;
    els.customInput.value = "";
    showCustomError("");
    render();
  }
});

els.langBtn.addEventListener("click", async () => {
  const nextLang = getLang() === "zh" ? "en" : "zh";
  flashFeedback = "";
  showCustomError("");
  await patchState({ uiLang: nextLang });
});

els.cleanNowBtn.addEventListener("click", async () => {
  if (isBusy) return;
  isBusy = true;
  render();
  try {
    const res = await sendMessage({ type: "CLEAN_NOW" });
    if (res?.ok) {
      if (res.state?.stats) currentState = { ...currentState, stats: res.state.stats };
      flashFeedback = getStrings().cleanDone(
        res.deletedCount || 0,
        res.failedCount || 0,
        Boolean(res.incomplete)
      );
    }
  } finally {
    isBusy = false;
    render();
  }
});

els.customForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentState || isBusy) return;
  const t = getStrings();
  showCustomError("");

  if (currentState.customSites.length >= MAX_CUSTOM_SITES) {
    showCustomError(t.errLimit(MAX_CUSTOM_SITES));
    return;
  }

  const normalized = normalizeCustomSite(els.customInput.value);
  if (!normalized.ok) {
    if (normalized.error === "empty") {
      showCustomError(t.errEmpty);
    } else if (normalized.error === "unsupported_scheme") {
      showCustomError(t.errScheme);
    } else if (normalized.error === "query_not_allowed") {
      showCustomError(t.errQueryNotAllowed);
    } else if (normalized.error === "public_suffix") {
      showCustomError(t.errPublicSuffix);
    } else {
      showCustomError(t.errInvalid);
    }
    return;
  }

  if (currentState.customSites.includes(normalized.rule)) {
    showCustomError(t.errDuplicate);
    return;
  }

  isBusy = true;
  render();
  try {
    const nextSites = [...currentState.customSites, normalized.rule];
    await patchState({ customSites: nextSites });
    els.customInput.value = "";
    addFormOpen = false;

    const res = await sendMessage({ type: "CLEAN_CUSTOM_RULE", rule: normalized.rule });
    if (res?.ok) {
      if (res.state?.stats) currentState = { ...currentState, stats: res.state.stats };
      flashFeedback = getStrings().customAdded(
        normalized.rule,
        res.deletedCount || 0,
        res.failedCount || 0,
        Boolean(res.incomplete)
      );
    }
  } finally {
    isBusy = false;
    render();
  }
});

els.copySettingsBtn.addEventListener("click", async () => {
  const t = getStrings();
  try {
    await navigator.clipboard.writeText(SETTINGS_URL);
  } catch {
    const temp = document.createElement("textarea");
    temp.value = SETTINGS_URL;
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }
  els.copySettingsBtn.textContent = t.copiedSettingsUrl;
  clearTimeout(copyResetTimer);
  copyResetTimer = setTimeout(() => {
    copyResetTimer = null;
    els.copySettingsBtn.textContent = getStrings().copySettingsUrl;
  }, 2200);
});

async function init() {
  const res = await sendMessage({ type: "GET_STATE" });
  if (res?.ok && res.state) {
    currentState = res.state;
    render();
  }
}

init();

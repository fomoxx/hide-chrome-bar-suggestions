import { DEFAULT_ENGINES, MAX_CUSTOM_SITES, normalizeCustomSite } from "./rules.js";

// Separate keys prevent background stats flushes from ever overwriting user config updates
export const CONFIG_KEY = "omniboxHideConfig";
export const STATS_KEY = "omniboxHideStats";
export const LEGACY_STORAGE_KEY = "omniboxHideState";

export function createDefaultConfig() {
  return {
    enabled: true,
    engines: { ...DEFAULT_ENGINES },
    customSites: [],
    uiLang: "auto",
  };
}

export function createDefaultStats() {
  return {
    totalCleared: 0,
    lastClearedAt: null,
    lastBatchCount: 0,
  };
}

export function createDefaultState() {
  return {
    ...createDefaultConfig(),
    stats: createDefaultStats(),
  };
}

export function sanitizeConfig(raw) {
  const defaults = createDefaultConfig();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  const engines = { ...defaults.engines };
  if (raw.engines && typeof raw.engines === "object") {
    for (const key of Object.keys(engines)) {
      if (typeof raw.engines[key] === "boolean") {
        engines[key] = raw.engines[key];
      }
    }
  }

  const customSites = [];
  if (Array.isArray(raw.customSites)) {
    const seen = new Set();
    for (const entry of raw.customSites) {
      const normalized = normalizeCustomSite(entry);
      if (normalized.ok && !seen.has(normalized.rule)) {
        seen.add(normalized.rule);
        customSites.push(normalized.rule);
        if (customSites.length >= MAX_CUSTOM_SITES) break;
      }
    }
  }

  const uiLang = raw.uiLang === "zh" || raw.uiLang === "en" ? raw.uiLang : "auto";

  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
    engines,
    customSites,
    uiLang,
  };
}

export function sanitizeStats(raw) {
  if (!raw || typeof raw !== "object") {
    return createDefaultStats();
  }
  return {
    totalCleared:
      typeof raw.totalCleared === "number" && Number.isFinite(raw.totalCleared) && raw.totalCleared >= 0
        ? Math.floor(raw.totalCleared)
        : 0,
    lastClearedAt:
      typeof raw.lastClearedAt === "number" && Number.isFinite(raw.lastClearedAt)
        ? raw.lastClearedAt
        : null,
    lastBatchCount:
      typeof raw.lastBatchCount === "number" && Number.isFinite(raw.lastBatchCount) && raw.lastBatchCount >= 0
        ? Math.floor(raw.lastBatchCount)
        : 0,
  };
}

export function sanitizeState(raw) {
  return {
    ...sanitizeConfig(raw),
    stats: sanitizeStats(raw?.stats),
  };
}

export async function loadConfig(storageArea = chrome.storage.local) {
  const result = await storageArea.get([CONFIG_KEY, LEGACY_STORAGE_KEY]);
  if (result?.[CONFIG_KEY]) {
    return sanitizeConfig(result[CONFIG_KEY]);
  }
  if (result?.[LEGACY_STORAGE_KEY]) {
    return sanitizeConfig(result[LEGACY_STORAGE_KEY]);
  }
  return createDefaultConfig();
}

export async function saveConfig(config, storageArea = chrome.storage.local) {
  const clean = sanitizeConfig(config);
  await storageArea.set({ [CONFIG_KEY]: clean });
  return clean;
}

export async function loadStats(storageArea = chrome.storage.local) {
  const result = await storageArea.get([STATS_KEY, LEGACY_STORAGE_KEY]);
  if (result?.[STATS_KEY]) {
    return sanitizeStats(result[STATS_KEY]);
  }
  if (result?.[LEGACY_STORAGE_KEY]?.stats) {
    return sanitizeStats(result[LEGACY_STORAGE_KEY].stats);
  }
  return createDefaultStats();
}

export async function saveStats(stats, storageArea = chrome.storage.local) {
  const clean = sanitizeStats(stats);
  await storageArea.set({ [STATS_KEY]: clean });
  return clean;
}

export async function loadState(storageArea = chrome.storage.local) {
  const result = await storageArea.get([CONFIG_KEY, STATS_KEY, LEGACY_STORAGE_KEY]);
  const config = result?.[CONFIG_KEY]
    ? sanitizeConfig(result[CONFIG_KEY])
    : sanitizeConfig(result?.[LEGACY_STORAGE_KEY]);
  const stats = result?.[STATS_KEY]
    ? sanitizeStats(result[STATS_KEY])
    : sanitizeStats(result?.[LEGACY_STORAGE_KEY]?.stats);
  return { ...config, stats };
}

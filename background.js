import { sweepMatchingHistory, sweepSingleCustomRule, sweepSingleEngine } from "./lib/cleaner.js";
import { shouldDeleteUrl } from "./lib/rules.js";
import {
  CONFIG_KEY,
  loadConfig,
  loadState,
  loadStats,
  saveConfig,
  saveStats,
} from "./lib/storage.js";

/**
 * Create an isolated background controller (exported for deterministic unit testing).
 */
export function createBackgroundController({
  historyApi = chrome.history,
  storageArea = chrome.storage.local,
} = {}) {
  let cachedConfig = null;
  const inFlightUrls = new Set();
  const recheckUrls = new Set();

  let configWriteChain = Promise.resolve();
  let pendingClearedDelta = 0;
  let pendingIsBatch = false;
  let statsFlushPromise = null;

  async function getConfig() {
    if (cachedConfig) return cachedConfig;
    cachedConfig = await loadConfig(storageArea);
    return cachedConfig;
  }

  function updateCachedConfig(next) {
    cachedConfig = next;
  }

  function updateConfigSerialized(patch) {
    const run = configWriteChain.then(async () => {
      const current = await loadConfig(storageArea);
      const next = await saveConfig({ ...current, ...patch }, storageArea);
      cachedConfig = next;
      return next;
    });
    configWriteChain = run.catch(() => {});
    return run;
  }

  async function flushPendingCleared() {
    if (statsFlushPromise) return statsFlushPromise;
    if (pendingClearedDelta <= 0) return loadStats(storageArea);

    statsFlushPromise = (async () => {
      try {
        await Promise.resolve();
        const delta = pendingClearedDelta;
        const isBatch = pendingIsBatch;
        pendingClearedDelta = 0;
        pendingIsBatch = false;
        if (delta <= 0) return loadStats(storageArea);

        const latest = await loadStats(storageArea);
        const next = await saveStats(
          {
            totalCleared: latest.totalCleared + delta,
            lastClearedAt: Date.now(),
            lastBatchCount: isBatch ? delta : latest.lastBatchCount,
          },
          storageArea
        );
        return next;
      } finally {
        statsFlushPromise = null;
        if (pendingClearedDelta > 0) {
          void flushPendingCleared();
        }
      }
    })();

    return statsFlushPromise;
  }

  async function recordCleared(count, isBatch = false) {
    if (!count || count <= 0) return loadStats(storageArea);
    pendingClearedDelta += count;
    if (isBatch) pendingIsBatch = true;
    return flushPendingCleared();
  }

  async function handleVisited(historyItem) {
    const url = historyItem?.url;
    if (!url) return;

    if (inFlightUrls.has(url)) {
      recheckUrls.add(url);
      return;
    }

    inFlightUrls.add(url);
    let deletedCount = 0;
    try {
      while (true) {
        recheckUrls.delete(url);
        const config = await getConfig();
        if (!shouldDeleteUrl(url, config)) break;

        try {
          await historyApi.deleteUrl({ url });
          deletedCount += 1;
        } catch {
          // Best effort: ignore if blocked by browser policy or already removed
          break;
        }

        if (!recheckUrls.has(url)) break;
      }
    } finally {
      inFlightUrls.delete(url);
      recheckUrls.delete(url);
    }

    // Record stats outside the per-URL delete lock so rapid revisits are never skipped
    if (deletedCount > 0) {
      await recordCleared(deletedCount, false);
    }
  }

  async function handleInstalled() {
    const config = await loadConfig(storageArea);
    cachedConfig = await saveConfig(config, storageArea);
    if (!cachedConfig.enabled) return;

    const result = await sweepMatchingHistory(cachedConfig, historyApi);
    if (result.deletedCount > 0) {
      await recordCleared(result.deletedCount, true);
    }
  }

  async function handleMessage(message) {
    if (!message || typeof message.type !== "string") {
      return { ok: false, error: "invalid_message" };
    }

    try {
      if (message.type === "GET_STATE") {
        const state = await loadState(storageArea);
        cachedConfig = {
          enabled: state.enabled,
          engines: state.engines,
          customSites: state.customSites,
          uiLang: state.uiLang,
        };
        return { ok: true, state };
      }

      if (message.type === "UPDATE_STATE") {
        const nextConfig = await updateConfigSerialized(message.patch || {});
        const stats = await loadStats(storageArea);
        return { ok: true, state: { ...nextConfig, stats } };
      }

      if (message.type === "CLEAN_NOW") {
        const configAtStart = await loadConfig(storageArea);
        cachedConfig = configAtStart;
        const result = await sweepMatchingHistory(configAtStart, historyApi);
        const stats =
          result.deletedCount > 0
            ? await recordCleared(result.deletedCount, true)
            : await loadStats(storageArea);
        // Re-read latest config so any user edits made during the sweep are never reverted
        const latestConfig = await loadConfig(storageArea);
        cachedConfig = latestConfig;
        return { ok: true, ...result, state: { ...latestConfig, stats } };
      }

      if (message.type === "CLEAN_ENGINE") {
        const result = await sweepSingleEngine(message.engineId, historyApi);
        const stats =
          result.deletedCount > 0
            ? await recordCleared(result.deletedCount, true)
            : await loadStats(storageArea);
        const config = await loadConfig(storageArea);
        cachedConfig = config;
        return { ok: true, ...result, state: { ...config, stats } };
      }

      if (message.type === "CLEAN_CUSTOM_RULE") {
        const result = await sweepSingleCustomRule(message.rule, historyApi);
        const stats =
          result.deletedCount > 0
            ? await recordCleared(result.deletedCount, true)
            : await loadStats(storageArea);
        const config = await loadConfig(storageArea);
        cachedConfig = config;
        return { ok: true, ...result, state: { ...config, stats } };
      }

      return { ok: false, error: "unknown_message" };
    } catch (error) {
      return { ok: false, error: String(error?.message || error) };
    }
  }

  return {
    getConfig,
    updateCachedConfig,
    recordCleared,
    handleVisited,
    handleInstalled,
    handleMessage,
  };
}

// Register Chrome event listeners only inside an actual extension runtime
if (typeof chrome !== "undefined" && chrome.history && chrome.runtime && chrome.storage?.local) {
  const controller = createBackgroundController();

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes[CONFIG_KEY]?.newValue) {
      controller.updateCachedConfig(changes[CONFIG_KEY].newValue);
    }
  });

  chrome.history.onVisited.addListener((historyItem) => {
    void controller.handleVisited(historyItem);
  });

  chrome.runtime.onInstalled.addListener(() => {
    void controller.handleInstalled();
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== "string") return false;
    controller.handleMessage(message).then(sendResponse);
    return true;
  });
}

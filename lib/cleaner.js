import {
  getHistorySearchTokens,
  getRuleSearchToken,
  matchesCustomRule,
  SEARCH_ENGINES,
  shouldDeleteUrl,
} from "./rules.js";

const CHUNK_SIZE = 50;
const PAGE_SIZE = 2000;
const MAX_PAGES_PER_TOKEN = 100;

async function deleteUrlsInChunks(urls, historyApi) {
  let deletedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
    const chunk = urls.slice(i, i + CHUNK_SIZE);
    const settled = await Promise.allSettled(
      chunk.map((url) => historyApi.deleteUrl({ url }))
    );
    for (const outcome of settled) {
      if (outcome.status === "fulfilled") {
        deletedCount += 1;
      } else {
        failedCount += 1;
      }
    }
  }

  return {
    matchedCount: urls.length,
    deletedCount,
    failedCount,
  };
}

async function findInWindowVisitTime(url, ceilingTime, historyApi) {
  if (typeof historyApi?.getVisits !== "function") return null;
  try {
    const visits = await historyApi.getVisits({ url });
    if (!Array.isArray(visits) || visits.length === 0) return null;
    let latestInWindow = -Infinity;
    for (const v of visits) {
      if (typeof v?.visitTime === "number" && v.visitTime <= ceilingTime && v.visitTime > latestInWindow) {
        latestInWindow = v.visitTime;
      }
    }
    return Number.isFinite(latestInWindow) ? latestInWindow : null;
  } catch {
    return null;
  }
}

/**
 * Paginate backwards through chrome.history.search using endTime so older entries
 * beyond Chrome's per-query maxResults cap are never missed — even when returned URLs
 * were revisited after endTime (making global item.lastVisitTime > endTime).
 */
async function collectMatchingUrlsForToken(token, matcher, historyApi, options = {}) {
  const pageSize = options.pageSize || PAGE_SIZE;
  const maxPages = options.maxPages || MAX_PAGES_PER_TOKEN;
  const matchedUrls = new Set();

  let endTime = typeof options.initialEndTime === "number" ? options.initialEndTime : undefined;
  let page = 0;
  let incomplete = false;

  while (page < maxPages && (endTime === undefined || endTime > 0)) {
    page += 1;
    const query = {
      text: token,
      startTime: 0,
      maxResults: pageSize,
    };
    if (typeof endTime === "number") {
      query.endTime = endTime;
    }

    const items = await historyApi.search(query);
    if (!Array.isArray(items) || items.length === 0) {
      break;
    }

    const ceiling = typeof endTime === "number" ? endTime : Infinity;
    let oldestValidInWindow = Infinity;
    for (const item of items) {
      if (!item?.url) continue;
      if (matcher(item.url)) {
        matchedUrls.add(item.url);
      }
      if (
        typeof item.lastVisitTime === "number" &&
        item.lastVisitTime <= ceiling &&
        item.lastVisitTime < oldestValidInWindow
      ) {
        oldestValidInWindow = item.lastVisitTime;
      }
    }

    if (items.length < pageSize) {
      break;
    }

    // Chromium sorts search results descending by latest visit inside [startTime, endTime],
    // while item.lastVisitTime is the URL's global latest visit (which can exceed endTime).
    const lastItem = items[items.length - 1];
    let nextCursor = oldestValidInWindow;

    if (
      lastItem?.url &&
      typeof endTime === "number" &&
      (lastItem.lastVisitTime > endTime || !Number.isFinite(nextCursor))
    ) {
      const exactInWindow = await findInWindowVisitTime(lastItem.url, endTime, historyApi);
      if (typeof exactInWindow === "number" && exactInWindow < nextCursor) {
        nextCursor = exactInWindow;
      }
    }

    if (Number.isFinite(nextCursor) && nextCursor <= ceiling) {
      const candidate = Math.floor(nextCursor) - 1;
      endTime = typeof endTime === "number" && candidate >= endTime ? endTime - 1 : candidate;
    } else {
      // Never blindly skip over unseen history when cursor cannot advance safely
      incomplete = true;
      break;
    }

    if (page >= maxPages) {
      incomplete = true;
    }
  }

  return { matchedUrls, incomplete };
}

/**
 * Sweep existing Chrome history matching all currently configured engines & custom sites.
 * Returns { matchedCount, deletedCount, failedCount, incomplete }.
 */
export async function sweepMatchingHistory(config, historyApi = chrome.history, options = {}) {
  const tokens = getHistorySearchTokens(config);
  if (tokens.length === 0) {
    return { matchedCount: 0, deletedCount: 0, failedCount: 0, incomplete: false };
  }

  const effectiveConfig = { ...config, enabled: true };
  const matchedUrls = new Set();
  let incomplete = false;

  for (const token of tokens) {
    const res = await collectMatchingUrlsForToken(
      token,
      (url) => shouldDeleteUrl(url, effectiveConfig),
      historyApi,
      options
    );
    if (res.incomplete) incomplete = true;
    for (const url of res.matchedUrls) {
      matchedUrls.add(url);
    }
  }

  const outcome = await deleteUrlsInChunks([...matchedUrls], historyApi);
  return { ...outcome, incomplete };
}

/**
 * Sweep existing Chrome history for a single search engine id (used when toggling an engine on).
 */
export async function sweepSingleEngine(engineId, historyApi = chrome.history, options = {}) {
  const engine = SEARCH_ENGINES.find((item) => item.id === engineId);
  if (!engine) {
    return { matchedCount: 0, deletedCount: 0, failedCount: 0, incomplete: false };
  }

  const matchedUrls = new Set();
  let incomplete = false;
  for (const token of engine.queryTokens) {
    const res = await collectMatchingUrlsForToken(
      token,
      (url) => {
        try {
          return engine.match(new URL(url));
        } catch {
          return false;
        }
      },
      historyApi,
      options
    );
    if (res.incomplete) incomplete = true;
    for (const url of res.matchedUrls) {
      matchedUrls.add(url);
    }
  }

  const outcome = await deleteUrlsInChunks([...matchedUrls], historyApi);
  return { ...outcome, incomplete };
}

/**
 * Sweep existing Chrome history for a single newly added custom site rule.
 */
export async function sweepSingleCustomRule(rule, historyApi = chrome.history, options = {}) {
  const token = getRuleSearchToken(rule);
  if (!token) {
    return { matchedCount: 0, deletedCount: 0, failedCount: 0, incomplete: false };
  }

  const res = await collectMatchingUrlsForToken(
    token,
    (url) => {
      try {
        return matchesCustomRule(new URL(url), rule);
      } catch {
        return false;
      }
    },
    historyApi,
    options
  );

  const outcome = await deleteUrlsInChunks([...res.matchedUrls], historyApi);
  return { ...outcome, incomplete: res.incomplete };
}

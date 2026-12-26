import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createBackgroundController } from "../background.js";
import { sweepMatchingHistory, sweepSingleCustomRule, sweepSingleEngine } from "../lib/cleaner.js";
import { DICT, formatRelativeTime, resolveLang } from "../lib/i18n.js";
import {
  DEFAULT_ENGINES,
  getHistorySearchTokens,
  matchesCustomRule,
  normalizeCustomSite,
  shouldDeleteUrl,
} from "../lib/rules.js";
import { createDefaultState, loadConfig, loadStats, sanitizeState } from "../lib/storage.js";

describe("rules: search engines", () => {
  const googleOnly = { enabled: true, engines: { ...DEFAULT_ENGINES }, customSites: [] };

  it("matches Google search pages across real regional TLDs including trailing slash", () => {
    assert.equal(shouldDeleteUrl("https://www.google.com/search?q=hello", googleOnly), true);
    assert.equal(shouldDeleteUrl("https://www.google.com/search/?q=hello", googleOnly), true);
    assert.equal(shouldDeleteUrl("https://google.co.jp/search?q=ramen", googleOnly), true);
    assert.equal(shouldDeleteUrl("https://www.google.com.hk/search?q=test", googleOnly), true);
    assert.equal(shouldDeleteUrl("https://www.google.de/webhp?q=berlin", googleOnly), true);
    assert.equal(shouldDeleteUrl("https://www.google.com/?q=direct", googleOnly), true);
  });

  it("rejects spoofed Google domains and preserves non-search Google services", () => {
    assert.equal(shouldDeleteUrl("https://google.example.de/search?q=x", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://www.google.com/", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://www.google.com/maps/place/Tokyo", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://docs.google.com/document/d/123", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://drive.google.com/drive/my-drive", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://mail.google.com/mail/u/0/", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://chromewebstore.google.com/detail/foo", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://www.google.com/imgres?imgurl=foo", googleOnly), false);
  });

  it("matches optional engines accurately including regional domains and excludes non-search paths", () => {
    const allEnabled = {
      enabled: true,
      engines: {
        google: true,
        bing: true,
        baidu: true,
        duckduckgo: true,
        yahoo: true,
        yandex: true,
      },
      customSites: [],
    };

    assert.equal(shouldDeleteUrl("https://www.bing.com/search?q=chrome", googleOnly), false);
    assert.equal(shouldDeleteUrl("https://www.bing.com/search?q=chrome", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://cn.bing.com/search?q=test", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://www.bing.com/maps", allEnabled), false);

    assert.equal(shouldDeleteUrl("https://www.baidu.com/s?wd=hello", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://m.baidu.com/s?word=hello", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://www.baidu.com/", allEnabled), false);

    assert.equal(shouldDeleteUrl("https://duckduckgo.com/?q=privacy", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://html.duckduckgo.com/html/?q=privacy", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://duckduckgo.com/about", allEnabled), false);
    assert.equal(shouldDeleteUrl("https://duckduckgo.com/about?q=a", allEnabled), false);

    assert.equal(shouldDeleteUrl("https://search.yahoo.com/search?p=news", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://search.yahoo.co.jp/search?p=test", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://www.yahoo.com/", allEnabled), false);

    assert.equal(shouldDeleteUrl("https://yandex.com/search/?text=music", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://yandex.com.tr/search/?text=test", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://ya.ru/search/?text=test", allEnabled), true);
    assert.equal(shouldDeleteUrl("https://yandex.ru/maps/", allEnabled), false);
  });

  it("does nothing when disabled", () => {
    assert.equal(
      shouldDeleteUrl("https://www.google.com/search?q=hello", {
        enabled: false,
        engines: { ...DEFAULT_ENGINES },
        customSites: ["x.com"],
      }),
      false
    );
  });
});

describe("rules: custom sites", () => {
  it("normalizes domains and preserves path case cleanly", () => {
    assert.deepEqual(normalizeCustomSite("x.com"), { ok: true, rule: "x.com" });
    assert.deepEqual(normalizeCustomSite("  https://www.X.com/  "), { ok: true, rule: "x.com" });
    assert.deepEqual(normalizeCustomSite("http://reddit.com/r/chrome/"), {
      ok: true,
      rule: "reddit.com/r/chrome",
    });
    assert.deepEqual(normalizeCustomSite("bit.ly/AbC"), {
      ok: true,
      rule: "bit.ly/AbC",
    });
    assert.deepEqual(normalizeCustomSite("user.github.io"), {
      ok: true,
      rule: "user.github.io",
    });
  });

  it("rejects public suffixes, query strings, fragments, and browser schemes", () => {
    assert.deepEqual(normalizeCustomSite("co.uk"), { ok: false, error: "public_suffix" });
    assert.deepEqual(normalizeCustomSite("github.io"), { ok: false, error: "public_suffix" });
    assert.deepEqual(normalizeCustomSite("s3.amazonaws.com"), { ok: false, error: "public_suffix" });
    assert.deepEqual(normalizeCustomSite("s3.us-east-1.amazonaws.com"), {
      ok: false,
      error: "public_suffix",
    });
    assert.deepEqual(normalizeCustomSite("s3.dualstack.us-east-1.amazonaws.com"), {
      ok: false,
      error: "public_suffix",
    });
    assert.deepEqual(normalizeCustomSite("blob.core.windows.net"), {
      ok: false,
      error: "public_suffix",
    });
    assert.deepEqual(normalizeCustomSite("vercel.app"), { ok: false, error: "public_suffix" });
    assert.deepEqual(normalizeCustomSite("https://127.0.0.1:443"), {
      ok: true,
      rule: "127.0.0.1:443",
    });
    assert.deepEqual(normalizeCustomSite("http://127.0.0.1:80"), {
      ok: true,
      rule: "127.0.0.1:80",
    });
    assert.deepEqual(normalizeCustomSite("https://www.example.com:8443"), {
      ok: true,
      rule: "www.example.com:8443",
    });
    assert.deepEqual(normalizeCustomSite("https://127.0.0.1:8443"), {
      ok: true,
      rule: "127.0.0.1:8443",
    });
    assert.deepEqual(normalizeCustomSite("https://www.google.com/?q=foo"), {
      ok: false,
      error: "query_not_allowed",
    });
    assert.deepEqual(normalizeCustomSite("example.com/page#section"), {
      ok: false,
      error: "query_not_allowed",
    });
    assert.equal(normalizeCustomSite("").ok, false);
    assert.equal(normalizeCustomSite("chrome://settings").ok, false);
    assert.equal(normalizeCustomSite("javascript:alert(1)").ok, false);
    assert.equal(normalizeCustomSite("localhost").ok, false);
    assert.equal(normalizeCustomSite(".com").ok, false);
  });

  it("matches exact domain, www alias, explicit ports, and case-sensitive paths without cross-subdomain bleed", () => {
    assert.equal(matchesCustomRule(new URL("https://x.com/home"), "x.com"), true);
    assert.equal(matchesCustomRule(new URL("https://www.x.com/home"), "x.com"), true);
    assert.equal(matchesCustomRule(new URL("https://tenant.x.com/home"), "x.com"), false);
    assert.equal(matchesCustomRule(new URL("https://notx.com/"), "x.com"), false);

    assert.equal(matchesCustomRule(new URL("https://bit.ly/AbC"), "bit.ly/AbC"), true);
    assert.equal(matchesCustomRule(new URL("https://bit.ly/AbC/details"), "bit.ly/AbC"), true);
    assert.equal(matchesCustomRule(new URL("https://bit.ly/aBc"), "bit.ly/AbC"), false);

    assert.equal(matchesCustomRule(new URL("https://127.0.0.1:443/app"), "127.0.0.1:443"), true);
    assert.equal(matchesCustomRule(new URL("https://127.0.0.1/app"), "127.0.0.1:443"), true);
    assert.equal(matchesCustomRule(new URL("https://127.0.0.1:3000/app"), "127.0.0.1:443"), false);
    assert.equal(matchesCustomRule(new URL("https://127.0.0.1:8443/app"), "127.0.0.1:443"), false);
    assert.equal(matchesCustomRule(new URL("http://127.0.0.1/app"), "127.0.0.1:80"), true);
    assert.equal(matchesCustomRule(new URL("http://127.0.0.1:3000/app"), "127.0.0.1:80"), false);
    assert.equal(matchesCustomRule(new URL("https://www.example.com:8443/a"), "www.example.com:8443"), true);
    assert.equal(matchesCustomRule(new URL("https://example.com:8443/a"), "www.example.com:8443"), false);
    assert.equal(matchesCustomRule(new URL("https://127.0.0.1:8443/admin"), "127.0.0.1:8443"), true);
    assert.equal(matchesCustomRule(new URL("https://127.0.0.1:3000/admin"), "127.0.0.1:8443"), false);
    assert.equal(matchesCustomRule(new URL("http://127.0.0.1/"), "127.0.0.1:8443"), false);

    assert.equal(
      matchesCustomRule(new URL("https://example.com/private/doc"), "example.com/private"),
      true
    );
    assert.equal(
      matchesCustomRule(new URL("https://example.com/private-public"), "example.com/private"),
      false
    );
  });
});

describe("storage & i18n", () => {
  it("sanitizes corrupted or partial state safely", () => {
    const clean = sanitizeState({
      enabled: false,
      engines: { google: false, baidu: true, unknown: true },
      customSites: ["https://www.x.com/", "x.com", "co.uk", "chrome://bad", "reddit.com"],
      stats: { totalCleared: 42.8, lastClearedAt: 1700000000000, lastBatchCount: -3 },
      uiLang: "zh",
    });

    assert.equal(clean.enabled, false);
    assert.equal(clean.engines.google, false);
    assert.equal(clean.engines.baidu, true);
    assert.equal("unknown" in clean.engines, false);
    assert.deepEqual(clean.customSites, ["x.com", "reddit.com"]);
    assert.equal(clean.stats.totalCleared, 42);
    assert.equal(clean.stats.lastBatchCount, 0);
    assert.equal(clean.uiLang, "zh");
  });

  it("resolves language, relative time, and delete-failure feedback cleanly", () => {
    assert.equal(resolveLang("auto", "zh-CN"), "zh");
    assert.equal(resolveLang("auto", "en-US"), "en");
    assert.equal(resolveLang("en", "zh-CN"), "en");
    assert.equal(formatRelativeTime(null, DICT.en), DICT.en.lastClearedNever);
    assert.equal(formatRelativeTime(1000, DICT.en, 30_000), DICT.en.lastClearedJustNow);
    assert.equal(formatRelativeTime(0, DICT.zh, 5 * 60_000), "5 分钟前");
    assert.match(DICT.en.cleanDone(0, 3), /Failed to delete 3/);
    assert.match(DICT.zh.cleanDone(0, 3), /删除失败/);
  });
});

describe("cleaner: pagination and failure handling", () => {
  function createMockHistory(entries, { rejectDelete = false } = {}) {
    // entries: Array<{ url: string, lastVisitTime: number }>
    const map = new Map(entries.map((e) => [e.url, e]));
    const deleted = [];
    return {
      map,
      deleted,
      async search({ text, startTime = 0, endTime = Infinity, maxResults = 100 }) {
        return [...map.values()]
          .filter(
            (e) =>
              e.lastVisitTime >= startTime &&
              e.lastVisitTime <= endTime &&
              e.url.toLowerCase().includes(text.toLowerCase())
          )
          .sort((a, b) => b.lastVisitTime - a.lastVisitTime)
          .slice(0, maxResults);
      },
      async deleteUrl({ url }) {
        if (rejectDelete) {
          throw new Error("History deletion disabled by policy");
        }
        if (map.delete(url)) {
          deleted.push(url);
        }
      },
    };
  }

  it("sweeps matching search history and custom sites while sparing ordinary URLs", async () => {
    const mockHistory = createMockHistory([
      { url: "https://www.google.com/search?q=old+query", lastVisitTime: 6000 },
      { url: "https://www.google.co.jp/search?q=tokyo", lastVisitTime: 5000 },
      { url: "https://www.google.com/maps/place/Tokyo", lastVisitTime: 4000 },
      { url: "https://docs.google.com/document/d/abc", lastVisitTime: 3000 },
      { url: "https://x.com/byfomoxx", lastVisitTime: 2000 },
      { url: "https://github.com/fomoxx", lastVisitTime: 1000 },
    ]);

    const config = { ...createDefaultState(), customSites: ["x.com"] };
    assert.deepEqual(getHistorySearchTokens(config), ["google.", "x.com"]);

    const res = await sweepMatchingHistory(config, mockHistory);
    assert.deepEqual(res, { matchedCount: 3, deletedCount: 3, failedCount: 0, incomplete: false });
    assert.deepEqual(
      [...mockHistory.map.keys()].sort(),
      [
        "https://docs.google.com/document/d/abc",
        "https://github.com/fomoxx",
        "https://www.google.com/maps/place/Tokyo",
      ]
    );
  });

  it("paginates past maxResults cap to find older search history behind many non-search entries", async () => {
    const entries = [];
    // 25 newer Google Docs entries
    for (let i = 0; i < 25; i += 1) {
      entries.push({
        url: `https://docs.google.com/document/d/${i}`,
        lastVisitTime: 100_000 + i * 100,
      });
    }
    // 1 older Google Search entry beyond the first 10-item page
    entries.push({
      url: "https://www.google.com/search?q=ancient+query",
      lastVisitTime: 50_000,
    });

    const mockHistory = createMockHistory(entries);
    const res = await sweepMatchingHistory(createDefaultState(), mockHistory, { pageSize: 10 });

    assert.deepEqual(res, { matchedCount: 1, deletedCount: 1, failedCount: 0, incomplete: false });
    assert.equal(mockHistory.map.has("https://www.google.com/search?q=ancient+query"), false);
    assert.equal(mockHistory.map.size, 25);
  });

  it("paginates accurately even when repeatedly revisited Docs URLs report global lastVisitTime > endTime", async () => {
    const visitsByUrl = new Map();
    for (let i = 0; i < 25; i += 1) {
      const url = `https://docs.google.com/document/d/revisited-${i}`;
      visitsByUrl.set(url, [100_000 + i * 1000, 900_000 + i]);
    }
    const targetUrl = "https://www.google.com/search?q=buried+under+revisited+docs";
    visitsByUrl.set(targetUrl, [50_000]);

    const chromiumHistory = {
      async search({ text, startTime = 0, endTime = Infinity, maxResults = 100 }) {
        const rows = [];
        for (const [url, times] of visitsByUrl.entries()) {
          if (!url.toLowerCase().includes(text.toLowerCase())) continue;
          const inWindow = times.filter((t) => t >= startTime && t <= endTime);
          if (inWindow.length === 0) continue;
          rows.push({
            url,
            sortKey: Math.max(...inWindow),
            lastVisitTime: Math.max(...times),
          });
        }
        return rows
          .sort((a, b) => b.sortKey - a.sortKey)
          .slice(0, maxResults)
          .map(({ url, lastVisitTime }) => ({ url, lastVisitTime }));
      },
      async getVisits({ url }) {
        return (visitsByUrl.get(url) || []).map((visitTime) => ({ visitTime }));
      },
      async deleteUrl({ url }) {
        visitsByUrl.delete(url);
      },
    };

    const res = await sweepMatchingHistory(createDefaultState(), chromiumHistory, { pageSize: 10 });
    assert.deepEqual(res, { matchedCount: 1, deletedCount: 1, failedCount: 0, incomplete: false });
    assert.equal(visitsByUrl.has(targetUrl), false);
    assert.equal(visitsByUrl.size, 25);
  });

  it("marks sweep incomplete instead of skipping unseen history when getVisits fails on saturated revisited pages", async () => {
    const visitsByUrl = new Map();
    for (let i = 0; i < 25; i += 1) {
      const url = `https://docs.google.com/document/d/revisited-${i}`;
      visitsByUrl.set(url, [100_000 + i * 1000, 900_000 + i]);
    }
    visitsByUrl.set("https://www.google.com/search?q=old", [50_000]);

    const brokenGetVisitsHistory = {
      async search({ text, startTime = 0, endTime = Infinity, maxResults = 100 }) {
        const rows = [];
        for (const [url, times] of visitsByUrl.entries()) {
          if (!url.toLowerCase().includes(text.toLowerCase())) continue;
          const inWindow = times.filter((t) => t >= startTime && t <= endTime);
          if (inWindow.length === 0) continue;
          rows.push({ url, sortKey: Math.max(...inWindow), lastVisitTime: Math.max(...times) });
        }
        return rows
          .sort((a, b) => b.sortKey - a.sortKey)
          .slice(0, maxResults)
          .map(({ url, lastVisitTime }) => ({ url, lastVisitTime }));
      },
      async getVisits() {
        throw new Error("getVisits failed");
      },
      async deleteUrl() {},
    };

    const res = await sweepMatchingHistory(createDefaultState(), brokenGetVisitsHistory, {
      pageSize: 10,
      initialEndTime: 500_000,
    });
    assert.equal(res.incomplete, true);
    assert.match(DICT.en.cleanDone(res.deletedCount, res.failedCount, res.incomplete), /incomplete/i);
    assert.match(DICT.zh.cleanDone(res.deletedCount, res.failedCount, res.incomplete), /未完成/);
  });

  it("reports failed deletions instead of falsely claiming already clean", async () => {
    const mockHistory = createMockHistory(
      [{ url: "https://www.google.com/search?q=blocked", lastVisitTime: 1000 }],
      { rejectDelete: true }
    );

    const res = await sweepMatchingHistory(createDefaultState(), mockHistory);
    assert.deepEqual(res, { matchedCount: 1, deletedCount: 0, failedCount: 1, incomplete: false });
  });

  it("sweeps a newly enabled engine or custom rule individually", async () => {
    const mockHistory = createMockHistory([
      { url: "https://www.bing.com/search?q=weather", lastVisitTime: 4000 },
      { url: "https://www.bing.com/maps", lastVisitTime: 3000 },
      { url: "https://reddit.com/r/chrome/comments/1", lastVisitTime: 2000 },
      { url: "https://reddit.com/r/rust", lastVisitTime: 1000 },
    ]);

    const bingRes = await sweepSingleEngine("bing", mockHistory);
    assert.equal(bingRes.deletedCount, 1);

    const customRes = await sweepSingleCustomRule("reddit.com/r/chrome", mockHistory);
    assert.equal(customRes.deletedCount, 1);
  });
});

describe("background controller: concurrency & rapid revisits", () => {
  function createAsyncStorage() {
    const store = {};
    return {
      async get(keys) {
        await Promise.resolve();
        const list = Array.isArray(keys) ? keys : [keys];
        const out = {};
        for (const k of list) {
          if (k in store) out[k] = structuredClone(store[k]);
        }
        return out;
      },
      async set(patch) {
        await Promise.resolve();
        for (const [k, v] of Object.entries(patch)) {
          store[k] = structuredClone(v);
        }
      },
    };
  }

  it("never lets stats flush overwrite a concurrent user pause toggle", async () => {
    const storageArea = createAsyncStorage();
    const controller = createBackgroundController({
      storageArea,
      historyApi: { async search() { return []; }, async deleteUrl() {} },
    });

    // Fire stats write and user pause concurrently
    await Promise.all([
      controller.recordCleared(3, false),
      controller.handleMessage({ type: "UPDATE_STATE", patch: { enabled: false } }),
    ]);

    const cfg = await loadConfig(storageArea);
    const stats = await loadStats(storageArea);
    assert.equal(cfg.enabled, false);
    assert.equal(stats.totalCleared, 3);
  });

  it("re-deletes a URL when revisited while a previous deletion is still in flight", async () => {
    const storageArea = createAsyncStorage();
    let deleteCalls = 0;
    let releaseFirstDelete;
    const firstDeleteStarted = new Promise((r) => {
      releaseFirstDelete = r;
    });

    const historyApi = {
      async search() { return []; },
      async deleteUrl() {
        deleteCalls += 1;
        if (deleteCalls === 1) {
          await firstDeleteStarted;
        }
      },
    };

    const controller = createBackgroundController({ historyApi, storageArea });
    const url = "https://www.google.com/search?q=repeat";

    const first = controller.handleVisited({ url });
    // Trigger second visit while first deleteUrl is still in flight
    const second = controller.handleVisited({ url });
    releaseFirstDelete();

    await Promise.all([first, second]);
    assert.equal(deleteCalls, 2);
  });

  it("CLEAN_NOW returns the latest config when a rule is removed while the sweep is running", async () => {
    const storageArea = createAsyncStorage();
    let releaseSearch;
    const searchGate = new Promise((r) => {
      releaseSearch = r;
    });

    const historyApi = {
      async search() {
        await searchGate;
        return [];
      },
      async deleteUrl() {},
    };

    const controller = createBackgroundController({ historyApi, storageArea });
    await controller.handleMessage({
      type: "UPDATE_STATE",
      patch: { customSites: ["rule-a.com"] },
    });

    const cleanPromise = controller.handleMessage({ type: "CLEAN_NOW" });
    // User removes rule-a.com while CLEAN_NOW is still running
    await controller.handleMessage({
      type: "UPDATE_STATE",
      patch: { customSites: [] },
    });
    releaseSearch();

    const cleanRes = await cleanPromise;
    assert.deepEqual(cleanRes.state.customSites, []);
  });
});

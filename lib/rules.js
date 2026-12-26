export const MAX_CUSTOM_SITES = 10;

// Explicit allowlist of real Google search country/regional suffixes (prevents matching e.g. google.example.de)
const GOOGLE_SUFFIXES = new Set([
  "com", "ad", "ae", "al", "am", "as", "at", "az", "ba", "be", "bf", "bg", "bi", "bj", "bs", "bt",
  "by", "ca", "cat", "cd", "cf", "cg", "ch", "ci", "cl", "cm", "cn", "cv", "cz", "de", "dj", "dk",
  "dm", "dz", "ee", "es", "fi", "fm", "fr", "ga", "ge", "gg", "gl", "gm", "gr", "gy", "hn", "hr",
  "ht", "hu", "ie", "im", "iq", "is", "it", "je", "jo", "kg", "ki", "kz", "la", "li", "lk", "lt",
  "lu", "lv", "md", "me", "mg", "mk", "ml", "mn", "mu", "mv", "mw", "ne", "nl", "no", "nr", "nu",
  "pl", "pn", "ps", "pt", "ro", "rs", "ru", "rw", "sc", "se", "sh", "si", "sk", "sm", "sn", "so",
  "sr", "st", "td", "tg", "tl", "tm", "tn", "to", "tt", "vg", "vu", "ws",
  "co.ao", "co.bw", "co.ck", "co.cr", "co.id", "co.il", "co.in", "co.jp", "co.ke", "co.kr",
  "co.ls", "co.ma", "co.mz", "co.nz", "co.th", "co.tz", "co.ug", "co.uk", "co.uz", "co.ve",
  "co.vi", "co.za", "co.zm", "co.zw",
  "com.af", "com.ag", "com.ar", "com.au", "com.bd", "com.bh", "com.bn", "com.bo", "com.br",
  "com.bz", "com.co", "com.cu", "com.cy", "com.do", "com.ec", "com.eg", "com.et", "com.fj",
  "com.gh", "com.gi", "com.gt", "com.hk", "com.jm", "com.kh", "com.kw", "com.lb", "com.ly",
  "com.mm", "com.mt", "com.mx", "com.my", "com.na", "com.ng", "com.ni", "com.np", "com.om",
  "com.pa", "com.pe", "com.pg", "com.ph", "com.pk", "com.pr", "com.py", "com.qa", "com.sa",
  "com.sb", "com.sg", "com.sl", "com.sv", "com.tj", "com.tr", "com.tw", "com.ua", "com.uy",
  "com.vc", "com.vn",
]);

const YANDEX_HOSTS = new Set([
  "ya.ru",
  "www.ya.ru",
  "yandex.com",
  "www.yandex.com",
  "yandex.ru",
  "www.yandex.ru",
  "yandex.com.tr",
  "www.yandex.com.tr",
  "yandex.kz",
  "www.yandex.kz",
  "yandex.by",
  "www.yandex.by",
  "yandex.uz",
  "www.yandex.uz",
  "yandex.eu",
  "www.yandex.eu",
]);

// Common multi-label public suffixes and shared hosting roots that must not be blocked as whole domains
const BLOCKED_PUBLIC_SUFFIXES = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk", "net.uk",
  "co.jp", "ne.jp", "or.jp", "ac.jp", "go.jp", "ed.jp",
  "com.cn", "net.cn", "org.cn", "gov.cn", "edu.cn",
  "com.hk", "edu.hk", "gov.hk", "org.hk", "net.hk",
  "com.tw", "edu.tw", "gov.tw", "org.tw", "net.tw",
  "com.au", "net.au", "org.au", "edu.au", "gov.au",
  "com.sg", "com.my", "com.br", "com.mx", "com.ar", "com.tr", "com.vn", "com.ph", "com.pk",
  "co.kr", "co.in", "co.nz", "co.za", "co.id", "co.il", "co.th",
  "github.io", "gitlab.io", "pages.dev", "workers.dev", "vercel.app", "netlify.app",
  "herokuapp.com", "appspot.com", "blogspot.com", "wordpress.com", "firebaseapp.com",
  "web.app", "cloudfront.net", "amazonaws.com", "s3.amazonaws.com",
  "azurewebsites.net", "blob.core.windows.net", "core.windows.net",
  "eu.org", "fly.dev", "onrender.com", "railway.app",
  "googleusercontent.com", "googleapis.com", "storage.googleapis.com",
  "ngrok.io", "ngrok-free.app", "trycloudflare.com",
]);

function isBlockedPublicSuffixOrSharedRoot(host) {
  if (BLOCKED_PUBLIC_SUFFIXES.has(host)) return true;
  // Block regional/dualstack shared cloud storage & API roots
  if (/^(?:s3(?:[.-][a-z0-9-]+)*|execute-api\.[a-z0-9-]+|compute(?:-\d+)?)\.(?:amazonaws\.com(?:\.cn)?)$/.test(host)) {
    return true;
  }
  if (/^(?:blob|file|queue|table|dfs|web)\.core\.windows\.net$/.test(host)) {
    return true;
  }
  return false;
}

function isGoogleSearchHost(hostname) {
  const host = hostname.toLowerCase();
  const stripped = host.startsWith("www.") ? host.slice(4) : host;
  if (!stripped.startsWith("google.")) return false;
  return GOOGLE_SUFFIXES.has(stripped.slice("google.".length));
}

export const SEARCH_ENGINES = [
  {
    id: "google",
    label: "Google",
    queryTokens: ["google."],
    match(url) {
      if (!isGoogleSearchHost(url.hostname)) return false;
      const path = url.pathname.toLowerCase();
      if (path === "/search" || path === "/search/" || path === "/m" || path === "/m/") {
        return true;
      }
      if ((path === "/" || path === "/webhp" || path === "/webhp/") && url.searchParams.has("q")) {
        return true;
      }
      return false;
    },
  },
  {
    id: "bing",
    label: "Bing",
    queryTokens: ["bing.com"],
    match(url) {
      if (!/^(?:www\.|cn\.)?bing\.com$/i.test(url.hostname)) {
        return false;
      }
      const path = url.pathname.toLowerCase();
      return path === "/search" || path.startsWith("/search/");
    },
  },
  {
    id: "baidu",
    label: "Baidu",
    queryTokens: ["baidu.com"],
    match(url) {
      if (!/^(?:www\.|m\.)?baidu\.com$/i.test(url.hostname)) {
        return false;
      }
      const path = url.pathname.toLowerCase();
      return path === "/s" || path === "/s/" || path === "/baidu" || path === "/baidu/";
    },
  },
  {
    id: "duckduckgo",
    label: "DuckDuckGo",
    queryTokens: ["duckduckgo.com"],
    match(url) {
      if (!/^(?:www\.|html\.|lite\.)?duckduckgo\.com$/i.test(url.hostname)) {
        return false;
      }
      const path = url.pathname.toLowerCase();
      if (path !== "/" && path !== "/html" && path !== "/html/" && path !== "/lite" && path !== "/lite/") {
        return false;
      }
      return url.searchParams.has("q");
    },
  },
  {
    id: "yahoo",
    label: "Yahoo",
    queryTokens: ["search.yahoo."],
    match(url) {
      const host = url.hostname.toLowerCase();
      const validHost =
        host === "search.yahoo.com" ||
        host.endsWith(".search.yahoo.com") ||
        host === "search.yahoo.co.jp";
      if (!validHost) return false;
      const path = url.pathname.toLowerCase();
      return path === "/search" || path.startsWith("/search/");
    },
  },
  {
    id: "yandex",
    label: "Yandex",
    queryTokens: ["yandex.", "ya.ru"],
    match(url) {
      if (!YANDEX_HOSTS.has(url.hostname.toLowerCase())) {
        return false;
      }
      const path = url.pathname.toLowerCase();
      return path === "/search" || path.startsWith("/search/");
    },
  },
];

export const DEFAULT_ENGINES = Object.freeze({
  google: true,
  bing: false,
  baidu: false,
  duckduckgo: false,
  yahoo: false,
  yandex: false,
});

/**
 * Parse and normalize a user-entered custom site rule.
 * Accepts:
 *   - Bare domains: "x.com", "www.reddit.com" -> "x.com", "reddit.com"
 *   - Domain + path prefix (case-preserving): "example.com/Private/" -> "example.com/Private"
 * Rejects:
 *   - Empty, invalid hosts, unsupported schemes (chrome://, javascript:, etc.)
 *   - URLs containing query strings (?...) or fragments (#...) so users never accidentally broaden a query URL into a whole-domain rule
 *   - Common public suffixes / shared hosting roots (co.uk, github.io, vercel.app, etc.)
 *
 * @param {string} raw
 * @returns {{ ok: true, rule: string } | { ok: false, error: string }}
 */
export function normalizeCustomSite(raw) {
  if (typeof raw !== "string") {
    return { ok: false, error: "invalid" };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "empty" };
  }
  if (/^(?:chrome|edge|about|file|javascript|data|chrome-extension):/i.test(trimmed)) {
    return { ok: false, error: "unsupported_scheme" };
  }
  if (trimmed.includes("?") || trimmed.includes("#")) {
    return { ok: false, error: "query_not_allowed" };
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  // Preserve explicit default ports (:80, :443) before WHATWG URL normalizes them away
  const rawAuthority = withScheme.replace(/^https?:\/\//i, "").split("/")[0];
  const explicitPortMatch = rawAuthority.match(/:(\d+)$/);
  const explicitPort = explicitPortMatch ? explicitPortMatch[1] : "";

  let parsed;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, error: "invalid_url" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "unsupported_scheme" };
  }
  if (parsed.search || parsed.hash) {
    return { ok: false, error: "query_not_allowed" };
  }

  const finalPort = parsed.port || explicitPort;
  const rawHost = parsed.hostname.toLowerCase();
  // Keep exact hostname (including www.) when an explicit port is specified
  const host = finalPort ? rawHost : rawHost.replace(/^www\./, "");
  if (!host || !host.includes(".") || host.startsWith(".") || host.endsWith(".") || host.includes("..")) {
    return { ok: false, error: "invalid_host" };
  }
  if (!/^[a-z0-9.-]+$/.test(host)) {
    return { ok: false, error: "invalid_host" };
  }
  if (isBlockedPublicSuffixOrSharedRoot(host)) {
    return { ok: false, error: "public_suffix" };
  }

  const hostWithPort = finalPort ? `${host}:${finalPort}` : host;
  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  const rule = cleanPath && cleanPath !== "/" ? `${hostWithPort}${cleanPath}` : hostWithPort;
  return { ok: true, rule };
}

function getEffectivePort(url) {
  if (url.port) return url.port;
  return url.protocol === "https:" ? "443" : "80";
}

function isIpAddress(host) {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host);
}

/**
 * Check whether a URL matches a single normalized custom site rule.
 * - Domain-only rule ("x.com") matches "x.com" and "www.x.com" only (never wildcarding arbitrary
 *   subdomains, preventing cross-tenant deletion on shared hosting/cloud domains).
 * - Explicit port rule ("127.0.0.1:443", "www.example.com:8443") matches exact host & exact port only.
 * - IPv4 rule ("127.0.0.1") matches exact IP only.
 * - Domain + path rule ("bit.ly/AbC") preserves path case sensitivity and matches exact segment
 *   or sub-paths ("/AbC" or "/AbC/...").
 *
 * @param {URL} url
 * @param {string} rule
 * @returns {boolean}
 */
export function matchesCustomRule(url, rule) {
  if (!rule || typeof rule !== "string") return false;
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  const slashIdx = rule.indexOf("/");
  const authority = (slashIdx === -1 ? rule : rule.slice(0, slashIdx)).toLowerCase();
  const rulePath = slashIdx === -1 ? "" : rule.slice(slashIdx);

  const colonIdx = authority.lastIndexOf(":");
  const hasExplicitPort = colonIdx !== -1 && /^\d+$/.test(authority.slice(colonIdx + 1));
  const ruleHost = hasExplicitPort ? authority.slice(0, colonIdx) : authority;
  const rulePort = hasExplicitPort ? authority.slice(colonIdx + 1) : "";

  const host = url.hostname.toLowerCase();
  const exactOnly = hasExplicitPort || isIpAddress(ruleHost) || ruleHost.startsWith("www.");
  const hostMatches = exactOnly
    ? host === ruleHost
    : host === ruleHost || host === `www.${ruleHost}`;
  if (!hostMatches) return false;

  if (hasExplicitPort && getEffectivePort(url) !== rulePort) {
    return false;
  }

  if (!rulePath) return true;

  const pathname = url.pathname;
  return pathname === rulePath || pathname.startsWith(`${rulePath}/`);
}

/**
 * Determine if a URL should be deleted from Chrome history given the active config.
 *
 * @param {string} rawUrl
 * @param {{ enabled?: boolean, engines?: Record<string, boolean>, customSites?: string[] }} config
 * @returns {boolean}
 */
export function shouldDeleteUrl(rawUrl, config) {
  if (!config || config.enabled === false) return false;
  if (typeof rawUrl !== "string" || (!rawUrl.startsWith("http://") && !rawUrl.startsWith("https://"))) {
    return false;
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  const engines = config.engines || DEFAULT_ENGINES;
  for (const engine of SEARCH_ENGINES) {
    if (engines[engine.id] && engine.match(parsed)) {
      return true;
    }
  }

  const customSites = Array.isArray(config.customSites) ? config.customSites : [];
  for (const rule of customSites) {
    if (matchesCustomRule(parsed, rule)) {
      return true;
    }
  }

  return false;
}

/**
 * Extract the history.search text tokens needed to find existing entries for a config.
 *
 * @param {{ engines?: Record<string, boolean>, customSites?: string[] }} config
 * @returns {string[]}
 */
export function getHistorySearchTokens(config) {
  const tokens = new Set();
  const engines = (config && config.engines) || DEFAULT_ENGINES;

  for (const engine of SEARCH_ENGINES) {
    if (engines[engine.id]) {
      for (const token of engine.queryTokens) {
        tokens.add(token);
      }
    }
  }

  const customSites = Array.isArray(config?.customSites) ? config.customSites : [];
  for (const rule of customSites) {
    const token = getRuleSearchToken(rule);
    if (token) tokens.add(token);
  }

  return [...tokens];
}

/**
 * Extract the host token for a single custom rule to query chrome.history.search.
 *
 * @param {string} rule
 * @returns {string}
 */
export function getRuleSearchToken(rule) {
  if (typeof rule !== "string" || !rule) return "";
  const slashIdx = rule.indexOf("/");
  const authority = slashIdx === -1 ? rule : rule.slice(0, slashIdx);
  const colonIdx = authority.lastIndexOf(":");
  if (colonIdx !== -1 && /^\d+$/.test(authority.slice(colonIdx + 1))) {
    return authority.slice(0, colonIdx);
  }
  return authority;
}

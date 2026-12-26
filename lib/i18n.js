export const DICT = {
  en: {
    title: "Hide Omnibox",
    statusActive: "Active",
    statusPaused: "Paused",
    clearedSummary: (n) => `${n.toLocaleString()} cleared`,
    lastClearedNever: "Waiting for matches",
    lastClearedJustNow: "Just now",
    lastClearedMins: (m) => `${m}m ago`,
    lastClearedHours: (h) => `${h}h ago`,
    lastClearedDays: (d) => `${d}d ago`,
    cleanNow: "Clean",
    cleaning: "Cleaning…",
    cleanDone: (deleted, failed = 0, incomplete = false) => {
      if (failed > 0 && deleted === 0) return `Failed to delete ${failed} ${failed === 1 ? "entry" : "entries"} (blocked by Chrome)`;
      if (failed > 0) return `Removed ${deleted}, ${failed} failed`;
      if (incomplete && deleted > 0) return `Removed ${deleted} (partial scan — history limit reached)`;
      if (incomplete) return "Scan incomplete — older history could not be checked";
      return deleted > 0 ? `Removed ${deleted} ${deleted === 1 ? "entry" : "entries"}` : "Already clean";
    },
    cleanPausedHint: "Paused · manual clean available",
    enginesTitle: "Search engines",
    enginesSummary: (labels) => {
      if (labels.length === 0) return "None";
      if (labels.length <= 2) return labels.join(", ");
      return `${labels[0]} +${labels.length - 1}`;
    },
    enginesHint: "Clears search result pages only; keeps Maps, Docs, and normal history.",
    sitesLabel: "BLOCKED",
    sitesEmpty: "No sites",
    addSiteBtn: "+ Add",
    cancelBtn: "Cancel",
    customPlaceholder: "x.com or site.com/path",
    addBtn: "Add",
    customAdded: (rule, deleted, failed = 0, incomplete = false) => {
      if (failed > 0 && deleted === 0) return `Added ${rule} · ${failed} blocked by Chrome`;
      if (failed > 0) return `Added ${rule} · cleared ${deleted}, ${failed} failed`;
      if (incomplete && deleted > 0) return `Added ${rule} · cleared ${deleted} (partial scan)`;
      if (incomplete) return `Added ${rule} · scan incomplete`;
      return deleted > 0 ? `Added ${rule} · cleared ${deleted}` : `Added ${rule}`;
    },
    customRemoved: (rule) => `Removed ${rule}`,
    errEmpty: "Enter a domain like x.com",
    errInvalid: "Enter a valid domain (e.g. x.com or site.com/path)",
    errScheme: "Browser internal URLs are not supported",
    errQueryNotAllowed: "Enter a domain or path only — remove ?query or #hash",
    errPublicSuffix: "Too broad — enter a specific site domain (e.g. user.github.io)",
    errDuplicate: "Already in your list",
    errLimit: (max) => `Maximum ${max} sites reached`,
    helpBtn: "Not working?",
    helpTitle: "Still seeing suggestions?",
    tipClockTitle: "Clock icon",
    tipClockBody: "Older local searches — click Clean above to sweep them.",
    tipSyncTitle: "Items keep returning",
    tipSyncBody: "Chrome History Sync or Google Web & App Activity restores cloud searches.",
    tipOtherTitle: "Star, globe, or magnifier",
    tipOtherBody: "Bookmarks or Chrome live predictions — disable “Autocomplete searches and URLs”.",
    copySettingsUrl: "Copy chrome://settings/syncSetup",
    copiedSettingsUrl: "Copied — paste in address bar",
    footerBy: "fomoxx",
    footerTavre: "Tavre",
    footerHomeUrl: "https://fomoxx.com/en/?ref=omnibox",
    footerTavreUrl: "https://chromewebstore.google.com/detail/lfnjampjcgghgpapnlpigogekklmdmpg?utm_source=omnibox",
    toggleLabel: "Toggle protection",
    helpToggleLabel: "Troubleshooting guide",
    removeRuleLabel: (rule) => `Remove ${rule}`,
    langSwitchLabel: "中文",
    langSwitchTitle: "切换为中文",
  },
  zh: {
    title: "隐藏地址栏建议",
    statusActive: "保护中",
    statusPaused: "已暂停",
    clearedSummary: (n) => `已清理 ${n.toLocaleString()} 条`,
    lastClearedNever: "等待匹配",
    lastClearedJustNow: "刚刚",
    lastClearedMins: (m) => `${m} 分钟前`,
    lastClearedHours: (h) => `${h} 小时前`,
    lastClearedDays: (d) => `${d} 天前`,
    cleanNow: "立即清理",
    cleaning: "清理中…",
    cleanDone: (deleted, failed = 0, incomplete = false) => {
      if (failed > 0 && deleted === 0) return `删除失败（${failed} 条受浏览器策略限制）`;
      if (failed > 0) return `已清理 ${deleted} 条，${failed} 条失败`;
      if (incomplete && deleted > 0) return `已清理 ${deleted} 条（部分扫描，较早记录未查完）`;
      if (incomplete) return "扫描未完成（较早历史记录无法继续翻页）";
      return deleted > 0 ? `已清理 ${deleted} 条记录` : "已经很干净";
    },
    cleanPausedHint: "已暂停 · 仍可手动清理",
    enginesTitle: "搜索引擎",
    enginesSummary: (labels) => {
      if (labels.length === 0) return "未开启";
      if (labels.length <= 2) return labels.join("、");
      return `${labels[0]} +${labels.length - 1}`;
    },
    enginesHint: "仅清理搜索结果页，保留地图、文档与普通网页历史。",
    sitesLabel: "屏蔽网站",
    sitesEmpty: "未添加",
    addSiteBtn: "+ 添加",
    cancelBtn: "取消",
    customPlaceholder: "如 x.com 或 site.com/path",
    addBtn: "添加",
    customAdded: (rule, deleted, failed = 0, incomplete = false) => {
      if (failed > 0 && deleted === 0) return `已添加 ${rule} · ${failed} 条删除失败`;
      if (failed > 0) return `已添加 ${rule} · 清理 ${deleted} 条，${failed} 条失败`;
      if (incomplete && deleted > 0) return `已添加 ${rule} · 清理 ${deleted} 条（部分扫描）`;
      if (incomplete) return `已添加 ${rule} · 历史扫描未完成`;
      return deleted > 0 ? `已添加 ${rule} · 清理 ${deleted} 条` : `已添加 ${rule}`;
    },
    customRemoved: (rule) => `已移除 ${rule}`,
    errEmpty: "请输入域名，如 x.com",
    errInvalid: "请输入有效域名（如 x.com 或 site.com/path）",
    errScheme: "不支持浏览器内部链接",
    errQueryNotAllowed: "请只输入域名或路径，不要包含 ? 参数或 # 锚点",
    errPublicSuffix: "范围过宽，请输入具体站点域名（如 user.github.io）",
    errDuplicate: "该网站已在列表中",
    errLimit: (max) => `最多支持添加 ${max} 个网站`,
    helpBtn: "没生效？",
    helpTitle: "还是看到建议？",
    tipClockTitle: "时钟图标",
    tipClockBody: "本地旧搜索记录，点上方「立即清理」即可扫清。",
    tipSyncTitle: "清完又自动冒出来",
    tipSyncBody: "Chrome 历史同步或 Google 活动记录从云端恢复了，需关闭「历史记录」同步。",
    tipOtherTitle: "星标 / 地球 / 放大镜",
    tipOtherBody: "来自书签或在线搜索预测（扩展无法拦截），需关闭「自动补全搜索字词和网址」。",
    copySettingsUrl: "复制 chrome://settings/syncSetup",
    copiedSettingsUrl: "已复制，粘贴到地址栏打开",
    footerBy: "fomoxx",
    footerTavre: "Tavre",
    footerHomeUrl: "https://fomoxx.com/?ref=omnibox",
    footerTavreUrl: "https://chromewebstore.google.com/detail/lfnjampjcgghgpapnlpigogekklmdmpg?utm_source=omnibox",
    toggleLabel: "开启或暂停自动清理",
    helpToggleLabel: "排查说明",
    removeRuleLabel: (rule) => `移除 ${rule}`,
    langSwitchLabel: "EN",
    langSwitchTitle: "Switch to English",
  },
};

export function resolveLang(uiLang, browserLang = "") {
  if (uiLang === "zh" || uiLang === "en") return uiLang;
  return /^zh\b/i.test(browserLang) ? "zh" : "en";
}

export function formatRelativeTime(timestamp, t, now = Date.now()) {
  if (timestamp == null) return t.lastClearedNever;
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return t.lastClearedJustNow;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t.lastClearedMins(diffMin);
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return t.lastClearedHours(diffHour);
  const diffDay = Math.floor(diffHour / 24);
  return t.lastClearedDays(diffDay);
}

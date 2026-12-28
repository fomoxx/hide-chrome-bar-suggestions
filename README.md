# Hide/Disable Chrome Omnibox Suggestions

**English** · [简体中文](README.zh-CN.md)

**Keep your Chrome address bar (Omnibox) clean of past search history and unwanted URL autocomplete — minimal Manifest V3 permissions, zero tracking, zero external requests.**

[Chrome Web Store](https://chromewebstore.google.com/detail/mmpochobbdodlkfloecpicjaecionmgh) · [Website](https://fomoxx.com/en/apps/hide-chrome-bar-suggestions/) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

![Hide/Disable Chrome Omnibox Suggestions overview](design/store-assets/screenshot-1-hero.png)

## Why This Extension

Google Chrome removed native toggles to hide past search dropdowns in the New Tab address bar. Every time you click the Omnibox — during screen sharing, meetings, recording demos, or focused daily work — previous search queries appear immediately.

**Hide/Disable Chrome Omnibox Suggestions** automatically removes matching search result history entries and lets you block URL autocomplete for specific domains or paths, **without touching your ordinary browsing history**.

## Features

- **Instant & retroactive cleanup**: Automatically removes matching search history on visit, and sweeps older local entries across all time (not limited to 30 days) on install/update or on demand, using time-paginated history queries.
- **Precise multi-engine support**: Enabled for **Google** across all regional search domains (`google.com`, `google.co.jp`, `google.co.uk`, `google.de`, etc.) by default, with one-click toggles for **Bing**, **Baidu**, **DuckDuckGo**, **Yahoo**, and **Yandex**.
- **Normal history stays safe**: Matches only search result pages (`/search`, `?q=`). Google Maps, Docs, Drive, Gmail, and ordinary websites remain untouched.
- **Block autocomplete for custom sites (up to 10)**: Prevent Chrome from autofilling domains or path prefixes (such as `x.com`, `reddit.com/r/chrome`, `bit.ly/AbC`, or `127.0.0.1:8443`), with immediate retroactive cleanup of matching entries. Public suffixes and shared multi-tenant cloud roots are rejected to prevent accidental over-deletion.
- **Quiet, native popup UI**: Compact light & dark mode interface (English / 中文) with active/paused toggle, live cleared count, one-click cleanup, and a built-in troubleshooting guide.

### Block Custom Sites

![Block autocomplete for custom sites](design/store-assets/screenshot-2-custom-sites.png)

### Multi-Engine Support & Light / Dark Mode

![Multi-engine toggles in light and dark mode](design/store-assets/screenshot-3-engines-dark.png)

### Transparent Troubleshooting & Minimal Permissions

![Zero tracking and built-in troubleshooting checklist](design/store-assets/screenshot-4-privacy-help.png)

## Install & Develop

- **Install from Chrome Web Store (recommended)**: [Get Hide/Disable Chrome Omnibox Suggestions](https://chromewebstore.google.com/detail/mmpochobbdodlkfloecpicjaecionmgh)

Zero build step or `npm install` is required. Node.js 22+ is used only for the built-in unit test runner:

```sh
# Run unit tests
node --test tests/extension.test.mjs

# Build Chrome Web Store upload zip into dist/
bash scripts/package.sh
```

- **Load unpacked in Chrome / Chromium**:
  1. Open `chrome://extensions`
  2. Enable **Developer mode**
  3. Click **Load unpacked** and select this repository folder

## Privacy & Permissions

The extension itself makes **zero external network requests**, collects **zero analytics**, and includes **zero third-party scripts**.

| Permission | Purpose |
| :--- | :--- |
| `history` | Search and delete matching search-engine or user-configured site entries via `chrome.history.search`, `chrome.history.getVisits`, and `chrome.history.deleteUrl`. |
| `storage` | Persist local preferences (enabled state, selected search engines, custom blocked sites, UI language) and cleared counters in separate `chrome.storage.local` keys. |

No host permissions, no `tabs` permission, and no webpage content access are requested.

> **Chrome Sync note**: When Chrome History Sync is enabled, Chrome's own `chrome.history.deleteUrl()` API propagates history deletions through Google Sync to your other signed-in devices (`DeleteLocalAndRemoteUrl`). The extension never contacts any server directly; turn off **History** sync at `chrome://settings/syncSetup` if you prefer deletions to stay strictly on the current device.

## FAQ — Still Seeing Suggestions?

1. **Clock icon (past local searches)**: Open the extension popup and click **Clean** to sweep older local search history immediately.
2. **Deleted items keep returning**: Chrome History Sync or Google Web & App Activity restores cloud searches back into Chrome. Turn off **History** sync at `chrome://settings/syncSetup`.
3. **Star, globe, or magnifying glass icons**: These come from bookmarks, open tabs, or Chrome's live search predictions (not local history). Chrome does not allow extensions to block server-side predictions; disable **Autocomplete searches and URLs** at `chrome://settings/syncSetup`.

## Contributing & License

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

Released under the [MIT License](LICENSE) © 2026 [fomoxx](https://fomoxx.com/en/).

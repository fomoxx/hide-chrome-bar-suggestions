# Security Policy

## Reporting a Vulnerability

If you discover a security or privacy vulnerability in Hide/Disable Chrome Omnibox Suggestions, please **do not** disclose sensitive reproduction details in a public issue before coordinated review.

- Preferred channel: Open a [GitHub Private Security Advisory](https://github.com/fomoxx/hide-chrome-bar-suggestions/security/advisories/new).
- Alternative: Open a general issue requesting a private contact channel without posting sensitive details.

We aim to acknowledge reports promptly and verify fixes before publishing an advisory.

## Data Storage & Privacy Architecture

### Minimal Permissions

- Requests **zero** `host_permissions` and **zero** `tabs` permission.
- Permissions are strictly limited to:
  - `history`: Required to search and delete URLs matching enabled search engines or user-configured blocked sites via `chrome.history.search`, `chrome.history.getVisits`, and `chrome.history.deleteUrl`.
  - `storage`: Required to persist local preferences (`omniboxHideConfig`) and local counters (`omniboxHideStats`) in `chrome.storage.local` using isolated keys so background stats updates never overwrite user settings.

### Network & Sync Behavior

- The extension executes **zero external network requests**, loads **zero remote code**, and includes **zero analytics or third-party dependencies**.
- **Chrome History Sync**: Calling Chrome's native `chrome.history.deleteUrl()` API triggers Chromium's `DeleteLocalAndRemoteUrl()`. If the user has Chrome History Sync enabled, Chrome itself propagates that URL deletion via Google Sync to other signed-in devices. Users who want strictly device-local deletion can disable History sync in `chrome://settings/syncSetup`.

### Safeguards Against Over-Deletion

- Built-in search engine rules use explicit domain allowlists and strict search-path checks so non-search services (e.g., Google Maps, Docs, Drive, Gmail) are never matched.
- Custom site rules:
  - Reject browser internal schemes (`chrome://`, `javascript:`, etc.), query strings (`?`), and fragments (`#`).
  - Reject common multi-label public suffixes and shared multi-tenant cloud roots (e.g., `co.uk`, `github.io`, `s3.amazonaws.com`, `blob.core.windows.net`).
  - Preserve explicit ports (including `:80` / `:443`) and path case sensitivity (`bit.ly/AbC`).
  - Never wildcard arbitrary subdomains (domain-only rules match exact host and `www.<host>` only).

# Changelog

All notable changes to Hide/Disable Chrome Omnibox Suggestions are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.0] - 2026-12-26

### Added

- Quiet, native-style light & dark popup UI (English and Simplified Chinese) with protection toggle, cleared counter, one-click cleanup, and built-in troubleshooting checklist.
- Optional search engine toggles for **Bing**, **Baidu**, **DuckDuckGo**, **Yahoo**, and **Yandex** alongside default **Google** coverage across explicit regional domains.
- Custom blocked sites list (up to 10 domains, explicit host:port rules, or case-sensitive path prefixes) with instant retroactive history sweep and public-suffix / shared-cloud-root safeguards.
- Time-paginated full local history sweep using `endTime` and `chrome.history.getVisits` with explicit failure and incomplete-scan reporting.
- Redesigned **Silent Caret** icon set (`16px`, `32px`, `48px`, `128px`) paired with a matching popup header mark.
- Automated `node:test` unit & concurrency test suite (`tests/extension.test.mjs`) and release zip script (`scripts/package.sh`).

### Changed

- Replaced brittle `setTimeout` bulk deletion loops with chunked async cleanup and isolated config/stats storage keys (`omniboxHideConfig` / `omniboxHideStats`) to eliminate concurrent overwrite races.
- Narrowed Google matching to search result pages only (`/search`, `?q=`), preserving Google Maps, Docs, Drive, Gmail, and regular pages.
- Re-checks rapidly revisited URLs that arrive while an earlier deletion is still in flight.

## [1.2.0] - 2025-11-14

- Initial Manifest V3 release supporting automatic removal of Google Omnibox search history entries.

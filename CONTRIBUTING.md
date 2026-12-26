# Contributing

Thank you for your interest in contributing to **Hide/Disable Chrome Omnibox Suggestions**! Please keep the extension lightweight, dependency-free, and strictly aligned with its single-purpose privacy architecture.

## Local Setup & Verification

Requires Node.js 22+ for the built-in test runner (no `npm install` or build step needed):

```sh
# Run the full unit test suite
node --test tests/extension.test.mjs

# Build a clean Chrome Web Store upload zip in dist/
bash scripts/package.sh
```

To test in Chrome / Chromium:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the repository root

## Module Boundaries

- `manifest.json` & `_locales/{en,zh_CN}/messages.json`: Manifest V3 metadata and store localization.
- `background.js`: MV3 service worker, serialized config updates, debounced stats persistence, and `onVisited` recheck locking.
- `lib/rules.js`: Search engine allowlists, custom site normalization, public-suffix/shared-root guards, explicit port and case-sensitive path matching.
- `lib/cleaner.js`: Time-paginated (`endTime` + `getVisits`) history sweep engine returning `{ matchedCount, deletedCount, failedCount, incomplete }`.
- `lib/storage.js`: Split `CONFIG_KEY` / `STATS_KEY` persistence and state sanitization.
- `lib/i18n.js`: English and Simplified Chinese UI strings and relative time formatting.
- `popup.html`, `popup.css`, `popup.js`: Light/dark bilingual popover UI.
- `tests/extension.test.mjs`: Deterministic unit and concurrency tests using `node:test`.

## Pull Request Guidelines

- Do not add new Manifest permissions without a clear justification; never add `host_permissions`, `tabs`, or external network calls.
- Maintain English (`en`) and Simplified Chinese (`zh`) string parity in `lib/i18n.js` and `_locales/`.
- Add unit tests in `tests/extension.test.mjs` for any URL matching, pagination, storage, or concurrency changes.
- Respect light/dark color schemes and `prefers-reduced-motion` in `popup.css`, and verify zero console errors and zero horizontal overflow in the popup.
- Never commit `dist/`, browser profiles, credentials, or local machine paths.

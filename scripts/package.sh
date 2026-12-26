#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(node -p "require('${ROOT_DIR}/manifest.json').version")"
OUT_DIR="${ROOT_DIR}/dist"
ZIP_PATH="${OUT_DIR}/hide-chrome-bar-suggestions-v${VERSION}.zip"

mkdir -p "${OUT_DIR}"
rm -f "${ZIP_PATH}"

cd "${ROOT_DIR}"
zip -r -q "${ZIP_PATH}" \
  manifest.json \
  background.js \
  popup.html \
  popup.css \
  popup.js \
  lib \
  img \
  _locales \
  -x "*.DS_Store"

echo "Built Chrome Web Store package: ${ZIP_PATH}"
unzip -l "${ZIP_PATH}"

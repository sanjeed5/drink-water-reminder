#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/drink-water-reminder.zip"

cd "$ROOT"
rm -f "$OUT"

zip -r "$OUT" . \
  -x "*.git*" \
  -x "*.zip" \
  -x ".DS_Store" \
  -x ".cursor/*" \
  -x "scripts/*" \
  -x "PUBLISHING.md"

echo "Created $OUT"
echo "Upload this zip to the Chrome Web Store developer dashboard."

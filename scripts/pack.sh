#!/usr/bin/env bash
# 打包两个产物到 dist/：
#   DSH_Frosted-v<ver>.zip  → 解压到 <VAULT>/.obsidian/themes/DSH_Frosted/
#   dsh-frosted-v<ver>.zip  → 解压到 Components 插件目录
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist"; mkdir -p "$OUT"; rm -f "$OUT"/*.zip
ver() { python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['version'])" "$1"; }
TV="$(ver "$ROOT/theme/manifest.json")"; PV="$(ver "$ROOT/plugin/plugin.json")"
stage="$(mktemp -d)"
mkdir -p "$stage/DSH_Frosted" "$stage/dsh-frosted"
cp "$ROOT/theme/theme.css" "$ROOT/theme/manifest.json" "$stage/DSH_Frosted/"
cp "$ROOT/plugin/plugin.json" "$stage/dsh-frosted/"
cp "$ROOT/plugin/main.js" "$ROOT/plugin/styles.css" "$stage/dsh-frosted/"
for n in DSH_Frosted dsh-frosted; do cp "$ROOT/LICENSE" "$ROOT/LICENSE.cupertino" "$stage/$n/"; done
(cd "$stage" && zip -qr "$OUT/DSH_Frosted-v$TV.zip" DSH_Frosted && zip -qr "$OUT/dsh-frosted-v$PV.zip" dsh-frosted)
rm -rf "$stage"
echo "✓ DSH_Frosted-v$TV.zip"; echo "✓ dsh-frosted-v$PV.zip"

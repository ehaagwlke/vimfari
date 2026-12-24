#!/bin/bash
# Build Vimfari and install the single dev-signed copy into ~/Applications.
# Usage: DEVELOPMENT_TEAM=<team id> scripts/install.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TEAM="${DEVELOPMENT_TEAM:?set DEVELOPMENT_TEAM to your Apple team id}"
LSREGISTER=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister
BUILD=xcode/build
DEST="$HOME/Applications/Vimfari.app"
EXT_ID=local.vimfari.Extension

xcodebuild -project "xcode/Vimfari/Vimfari.xcodeproj" -scheme Vimfari \
  -configuration Debug -derivedDataPath "$BUILD" -allowProvisioningUpdates \
  DEVELOPMENT_TEAM="$TEAM" build 2>&1 | grep -E "error:|BUILD (SUCCEEDED|FAILED)" || true

pkill -x Vimfari 2>/dev/null || true
mkdir -p "$HOME/Applications"
rm -rf "$DEST"
ditto "$BUILD/Build/Products/Debug/Vimfari.app" "$DEST"

# Drop the build copy so Safari shows no duplicate extension, then delete it.
"$LSREGISTER" -u "$BUILD/Build/Products/Debug/Vimfari.app" || true
rm -rf "$BUILD"

# Unregistering the build copy can drop the installed one too: register it again.
"$LSREGISTER" -f "$DEST"
pluginkit -a "$DEST/Contents/PlugIns/Vimfari Extension.appex"
open -g "$DEST"; sleep 2

pluginkit -mAD -i "$EXT_ID" | grep -q "$EXT_ID" \
  || { echo "ERROR: $EXT_ID is not registered with pluginkit" >&2; exit 1; }
echo "Installed $DEST; extension registered. Enable it in Safari > Settings > Extensions."

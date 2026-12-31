#!/bin/bash
# v256: the archive is built without signing, so it does not say yet that the app may receive push messages. This puts that in with a
# temporary signature; the real signature (xcodebuild -exportArchive) takes it over. Usage: push-sign.sh <App.app> [on|off]
set -euo pipefail
app="$1"
find "$app/Frameworks" -maxdepth 1 \( -name '*.framework' -o -name '*.dylib' \) -print0 2>/dev/null | xargs -0 -I{} codesign --force --sign - {}
if [ "${2:-on}" = on ]; then
  codesign --force --sign - --entitlements "$(dirname "$0")/ios/App/App/App.entitlements" --generate-entitlement-der "$app"
  codesign -d --entitlements - --xml "$app" 2>/dev/null | grep -q aps-environment
else codesign --force --sign - "$app"; fi

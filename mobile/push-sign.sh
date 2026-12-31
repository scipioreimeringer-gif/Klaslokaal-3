#!/bin/bash
# v256: the archive is built without signing, so it does not say yet that the app may receive push messages. This puts that in with a
# temporary signature; the real signature (xcodebuild -exportArchive) takes it over. Usage: push-sign.sh <App.app> [on|off]
set -euo pipefail
app="$1"
# everything can also be built into the app itself: then there is no such folder
if [ -d "$app/Frameworks" ]; then find "$app/Frameworks" -maxdepth 1 \( -name '*.framework' -o -name '*.dylib' \) -print0 | xargs -0 -I{} codesign --force --sign - {}; fi
if [ "${2:-on}" = on ]; then
  codesign --force --sign - --entitlements "$(dirname "$0")/ios/App/App/App.entitlements" --generate-entitlement-der "$app"
  got=$(codesign -d --entitlements - --xml "$app"); [[ "$got" == *aps-environment* ]] || { echo "no push permission in the signature: $got"; exit 1; }
else codesign --force --sign - "$app"; fi

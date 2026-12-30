#!/bin/bash
# Opens the app in an iPhone simulator and saves two pictures: start.png and link.png (after a lingavio:// link). Used by iphone-app.yml.
set -e
xcrun simctl shutdown all || true
id=$(xcrun simctl list devices available -j | python3 -c "import json,sys; print([d['udid'] for r in json.load(sys.stdin)['devices'].values() for d in r if d['name'].startswith('iPhone')][${1:-0}])")
xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b
xcrun simctl install "$id" build/Build/Products/Debug-iphonesimulator/App.app
# v238: film the start too: the opening picture must go over into the page without an empty moment. The app's own log says when the page
# asked for the opening picture to go. The first start on a fresh simulator takes minutes and says nothing about a phone: film the second.
start() {
  : > "$1"
  (xcrun simctl launch --console-pty --terminate-running-process "$id" com.lingavio.app 2>&1 | while IFS= read -r l; do echo "$(date +%T) ${l:0:300}"; done >> "$1") &
  for i in $(seq 100); do grep -q 'SplashScreen hide' "$1" && break; sleep 3; done
  echo "--- $1 ($(date +%T), load $(sysctl -n vm.loadavg))"; head -60 "$1"
  grep -q 'SplashScreen hide' "$1" || echo "::error::the page never asked for the opening picture to go ($1)"
}
start first.log; sleep 20
xcrun simctl terminate "$id" com.lingavio.app || true; sleep 5
xcrun simctl io "$id" recordVideo --codec h264 --force opening.mov & film=$!; sleep 15
start second.log
sleep 25; kill -INT $film || true; wait $film || true
xcrun simctl io "$id" screenshot start.png
xcrun simctl openurl "$id" 'lingavio://login/privacy?code=test' || true
sleep 12; xcrun simctl io "$id" screenshot link.png
xcrun simctl terminate "$id" com.lingavio.app || true   # also ends the reading of its log

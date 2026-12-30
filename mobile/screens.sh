#!/bin/bash
# Opens the app in an iPhone simulator and saves two pictures: start.png and link.png (after a lingavio:// link). Used by iphone-app.yml.
set -e
xcrun simctl shutdown all || true
id=$(xcrun simctl list devices available -j | python3 -c "import json,sys; print([d['udid'] for r in json.load(sys.stdin)['devices'].values() for d in r if d['name'].startswith('iPhone')][${1:-0}])")
xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b
xcrun simctl install "$id" build/Build/Products/Debug-iphonesimulator/App.app
# v237: film the start too: the opening picture must go over into the page without an empty moment
xcrun simctl io "$id" recordVideo --codec h264 --force opening.mov & film=$!; sleep 4
xcrun simctl launch "$id" com.lingavio.app
# a busy Mac needed more than 25 seconds to show the first page
sleep 75; kill -INT $film || true; wait $film || true
xcrun simctl io "$id" screenshot start.png
xcrun simctl openurl "$id" 'lingavio://login/privacy?code=test' || true
sleep 12; xcrun simctl io "$id" screenshot link.png

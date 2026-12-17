#!/bin/bash
set -eu
node build.mjs
out=dist/Sprout.app
mkdir -p "$out"
cp ios/Info.plist dist/index.html "$out/"
xcrun --sdk iphonesimulator swiftc -module-cache-path /private/tmp/sprout-modules -target arm64-apple-ios16.0-simulator ios/main.swift -o "$out/Sprout"
codesign --force --sign - "$out"

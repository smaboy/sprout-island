#!/bin/bash
set -eu
out=dist/Sprout.app
node build.mjs "$out"
cp ios/Info.plist "$out/"
sips -s format png -z 120 120 ios/AppIcon.svg --out "$out/Icon60@2x.png"
sips -s format png -z 180 180 ios/AppIcon.svg --out "$out/Icon60@3x.png"
sips -s format png -z 152 152 ios/AppIcon.svg --out "$out/Icon76@2x~ipad.png"
sips -s format png -z 167 167 ios/AppIcon.svg --out "$out/Icon83.5@2x~ipad.png"
xcrun --sdk iphonesimulator swiftc -module-cache-path /private/tmp/sprout-modules -target arm64-apple-ios16.0-simulator ios/main.swift -o "$out/Sprout"
codesign --force --sign - "$out"

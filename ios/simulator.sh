#!/bin/bash
set -eu
out=dist/Sprout.app
mkdir -p "$out"
tmp=$(mktemp -d)
sips -s format jpeg -s formatOptions 86 design/tablet-02-island.png --out "$tmp/island.jpg"
node build.mjs "$out" "$tmp/island.jpg"
sed 's/<rect /<rect rx="17" /' ios/AppIcon.svg >"$tmp/Bear.svg"
sips -s format png -z 384 384 "$tmp/Bear.svg" --out "$out/Bear.png"
xcrun ibtool --compile "$out/LaunchScreen.storyboardc" --target-device iphone --target-device ipad --minimum-deployment-target 16.0 ios/LaunchScreen.storyboard
cp ios/Info.plist "$out/"
sips -s format png -z 120 120 ios/AppIcon.svg --out "$out/Icon60@2x.png"
sips -s format png -z 180 180 ios/AppIcon.svg --out "$out/Icon60@3x.png"
sips -s format png -z 152 152 ios/AppIcon.svg --out "$out/Icon76@2x~ipad.png"
sips -s format png -z 167 167 ios/AppIcon.svg --out "$out/Icon83.5@2x~ipad.png"
xcrun --sdk iphonesimulator swiftc -module-cache-path /private/tmp/sprout-modules -target arm64-apple-ios16.0-simulator ios/main.swift -o "$out/Sprout"
codesign --force --sign - "$out"

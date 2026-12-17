#!/bin/bash
set -eu
sdk=${ANDROID_HOME:-"$HOME/Library/Android/sdk"}
export JAVA_HOME=${JAVA_HOME:-"/Applications/Android Studio.app/Contents/jbr/Contents/Home"}
export PATH="$JAVA_HOME/bin:$sdk/build-tools/35.0.0:$PATH"
jar="$sdk/platforms/android-35/android.jar"
tmp=$(mktemp -d)
mkdir "$tmp/assets" "$tmp/classes"
node build.mjs "$tmp/assets"
mkdir -p dist
aapt2 compile --dir android/res -o "$tmp/resources.zip"
aapt2 link "$tmp/resources.zip" -I "$jar" --manifest android/AndroidManifest.xml -A "$tmp/assets" -o "$tmp/raw.apk"
javac -source 8 -target 8 -bootclasspath "$jar" -d "$tmp/classes" android/MainActivity.java
d8 --lib "$jar" --min-api 26 --output "$tmp" "$tmp"/classes/com/sproutisland/play/*.class
(cd "$tmp" && zip -q raw.apk classes.dex)
zipalign -f -P 16 4 "$tmp/raw.apk" "$tmp/aligned.apk"
apksigner sign --v4-signing-enabled false --ks "$HOME/.android/debug.keystore" --ks-key-alias androiddebugkey --ks-pass pass:android --out dist/Sprout.apk "$tmp/aligned.apk"
apksigner verify --verbose dist/Sprout.apk

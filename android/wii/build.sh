#!/bin/bash
# Builds the helper that pairs a Wii Remote with a TV box: android/wii.apk
set -euo pipefail
cd "$(dirname "$0")/../.."
TOOLS="${ANDROID_TOOLS:-$HOME/Development/Huawei/.tools}"
export JAVA_HOME="$TOOLS/jdk/Contents/Home"
BIN="$TOOLS/sdk/build-tools/35.0.0"
JAR="$TOOLS/sdk/platforms/android-36/android.jar"
OUT="android/build/wii"
rm -rf "$OUT" && mkdir -p "$OUT/classes"
"$BIN/aapt2" link -o "$OUT/raw.apk" -I "$JAR" --manifest android/wii/AndroidManifest.xml \
  --min-sdk-version 33 --target-sdk-version 34 --version-code 1 --version-name 1
"$JAVA_HOME/bin/javac" -nowarn -source 8 -target 8 -bootclasspath "$JAR:$BIN/core-lambda-stubs.jar" -d "$OUT/classes" $(find android/wii/java -name '*.java')
"$BIN/d8" --release --min-api 33 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q raw.apk classes.dex)
"$BIN/zipalign" -f 4 "$OUT/raw.apk" "$OUT/aligned.apk"
"$BIN/apksigner" sign --ks android/dino.keystore --ks-pass pass:android --out android/wii.apk "$OUT/aligned.apk"
rm -rf "$OUT"

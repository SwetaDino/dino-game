#!/bin/bash
# Builds the Android app for TV boxes, phones and tablets: android/dino.apk
set -euo pipefail
cd "$(dirname "$0")/.."
# Borrowed from the Huawei project, only read here
TOOLS="${ANDROID_TOOLS:-$HOME/Development/Huawei/.tools}"
export JAVA_HOME="$TOOLS/jdk/Contents/Home"
BIN="$TOOLS/sdk/build-tools/35.0.0"
JAR="$TOOLS/sdk/platforms/android-36/android.jar"
KEY="android/dino.keystore"
OUT="android/build"

npm run build
rm -rf "$OUT"
mkdir -p "$OUT/classes" "$OUT/assets"
cp -R dist "$OUT/assets/www"

"$BIN/aapt2" compile --dir android/res -o "$OUT/res.zip"
"$BIN/aapt2" link -o "$OUT/raw.apk" -I "$JAR" --manifest android/AndroidManifest.xml -A "$OUT/assets" \
  --min-sdk-version 23 --target-sdk-version 34 \
  --version-code "$(git rev-list --count HEAD)" --version-name "1.$(git rev-list --count HEAD)" "$OUT/res.zip"
"$JAVA_HOME/bin/javac" -nowarn -source 8 -target 8 -bootclasspath "$JAR:$BIN/core-lambda-stubs.jar" -d "$OUT/classes" $(find android/java -name '*.java')
"$BIN/d8" --release --min-api 23 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q raw.apk classes.dex)
"$BIN/zipalign" -f 4 "$OUT/raw.apk" "$OUT/aligned.apk"

# Updates only install over the old app when they are signed with the same key, so keep this file
[ -f "$KEY" ] || "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KEY" -storepass android -alias dino \
  -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Dino Game" 
"$BIN/apksigner" sign --ks "$KEY" --ks-pass pass:android --out android/dino.apk "$OUT/aligned.apk"
"$BIN/apksigner" verify android/dino.apk
rm -rf "$OUT"
ls -lh android/dino.apk

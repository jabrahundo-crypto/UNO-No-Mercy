#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set ANDROID_HOME}}"
bt="$sdk/build-tools/35.0.0"
api="$sdk/platforms/android-35/android.jar"
version=$(sed -n "s/.*version:'\([0-9.]*\)'.*/\1/p" web/version.js)
number=$(sed -n 's/.*code:\([0-9]*\).*/\1/p' web/version.js)
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && "$number" =~ ^[1-9][0-9]*$ ]]
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/classes" "$tmp/dex" "$tmp/assets" out
node scripts/portable.mjs
cp out/ONUPowerHouse.html "$tmp/assets/index.html"
"$bt/aapt2" compile --dir android/res -o "$tmp/res.zip"
"$bt/aapt2" link -I "$api" --manifest android/AndroidManifest.xml -A "$tmp/assets" \
    --version-code "$number" --version-name "$version" -o "$tmp/app.apk" "$tmp/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$api" -d "$tmp/classes" android/src/*.java
jar cf "$tmp/classes.jar" -C "$tmp/classes" .
"$bt/d8" --lib "$api" --min-api 26 --output "$tmp/dex" "$tmp/classes.jar"
zip -q -j "$tmp/app.apk" "$tmp/dex/classes.dex"
"$bt/zipalign" -f 4 "$tmp/app.apk" "$tmp/unsigned.apk"
cp "$tmp/unsigned.apk" out/signing-input.apk
key="${ONU_KEY_FILE:-$tmp/key.p12}"
if [[ -n "${ONU_KEY_BASE64:-}" ]]; then
    printf '%s' "$ONU_KEY_BASE64" | base64 -d > "$tmp/key.p12"
    key="$tmp/key.p12"
fi
suffix=""
if [[ ! -f "$key" ]]; then
    [[ -z "${ONU_KEY_FILE:-}" ]] || { echo "Signing file missing"; exit 1; }
    suffix="-test"
    export ONU_KEY_PASSWORD="$(openssl rand -hex 24)"
    keytool -genkeypair -storetype PKCS12 -keystore "$key" -storepass:env ONU_KEY_PASSWORD \
        -alias onu -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=ONU Power House Test" -noprompt
fi
apk="out/ONUPowerHouse-$version$suffix.apk"
"$bt/apksigner" sign --ks "$key" --ks-pass env:ONU_KEY_PASSWORD --out "$apk" "$tmp/unsigned.apk"
"$bt/apksigner" verify --verbose --print-certs "$apk"
sha256sum "$apk"

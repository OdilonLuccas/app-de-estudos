#!/bin/bash
# Monta o aplicativo do celular: dist/AppEstudos-<versão>.apk (DEPURAR=1: dist/teste, só para testes).
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."
F=${ANDROID_DEV:-$HOME/.local/share/android-dev}; BT=$F/sdk/build-tools/36.0.0; PLAT=$F/sdk/platforms/android-36/android.jar
export JAVA_HOME=$F/jdk PATH=$F/jdk/bin:$PATH
CHAVE=$HOME/.config/app-estudos/android # guarde uma cópia: sem ela, o celular não aceita a próxima versão por cima
v=$(node -p 'require("./package.json").version'); IFS=. read -r a b c <<<"$v"; destino=dist; [ -n "${DEPURAR:-}" ] && destino=dist/teste
mkdir -p "$destino"; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
mkdir -p "$t/gen" "$t/classes" "$t/dex" "$t/apk/assets"
cp -r web "$t/apk/assets/web"; rm -rf "$t/apk/assets/web/pdf" # a Biblioteca fica no computador
"$BT/aapt2" compile --dir android/res -o "$t/res.zip"
"$BT/aapt2" link -o "$t/app.apk" -I "$PLAT" --manifest android/AndroidManifest.xml "$t/res.zip" --java "$t/gen" --version-code $((a * 1000000 + b * 1000 + c)) --version-name "$v" --min-sdk-version 29 --target-sdk-version 34 ${DEPURAR:+--debug-mode}
javac -nowarn -Xlint:-options -Xlint:-deprecation --release 17 -encoding UTF-8 -classpath "$PLAT" -d "$t/classes" $(find android/java "$t/gen" -name '*.java')
"$BT/d8" --release --min-api 29 --lib "$PLAT" --output "$t/dex" $(find "$t/classes" -name '*.class')
(cd "$t/dex" && zip -q -X "$t/app.apk" classes.dex); (cd "$t/apk" && zip -q -r -X "$t/app.apk" assets)
"$BT/zipalign" -f 4 "$t/app.apk" "$t/ok.apk"
if [ ! -f "$CHAVE/assinatura.jks" ]; then
  mkdir -p "$CHAVE"; chmod 700 "$CHAVE"; (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=' >"$CHAVE/senha.txt")
  keytool -genkeypair -keystore "$CHAVE/assinatura.jks" -storepass:file "$CHAVE/senha.txt" -alias estudos -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=App de estudos" 2>/dev/null; chmod 600 "$CHAVE/assinatura.jks"
fi
apk="$destino/AppEstudos-$v.apk"; "$BT/apksigner" sign --ks "$CHAVE/assinatura.jks" --ks-pass "file:$CHAVE/senha.txt" --ks-key-alias estudos --out "$apk" "$t/ok.apk"; rm -f "$apk.idsig"
echo "Pronto: $apk ($(du -h "$apk" | cut -f1))"

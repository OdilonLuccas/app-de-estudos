#!/bin/bash
# Monta o APK de teste enquanto o celular simulado liga, e testa. ./testes/apk.sh [pasta das imagens]
cd "$(dirname "$0")/.." || exit 1; rm -f dist/teste/*.apk
DEPURAR=1 ./android/montar-apk.sh >/dev/null 2>&1 & node --experimental-websocket --no-warnings testes/celular.mjs "$1"

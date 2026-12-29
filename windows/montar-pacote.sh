#!/bin/bash
# Monta o instalador do Windows: dist/AppEstudos-<versão>-Instalador.exe (precisa do NSIS).
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."
NODE=v26.15.1; cache=$HOME/.cache/app-estudos; zip=node-$NODE-win-x64.zip; v=$(node -p 'require("./package.json").version')
mkdir -p "$cache" dist; [ -f "$cache/$zip" ] || cp "$HOME/.cache/meu-diario/$zip" "$cache/$zip" 2>/dev/null || curl -fsSL -o "$cache/$zip" "https://nodejs.org/dist/$NODE/$zip"
curl -fsSL "https://nodejs.org/dist/$NODE/SHASUMS256.txt" | grep " $zip\$" | (cd "$cache" && sha256sum -c --quiet) || { echo "O Node não confere com o nodejs.org."; exit 1; }
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT; p=$t/AppEstudos; mkdir -p "$p/node" "$p/windows"
cp -r web servico package.json servidor.mjs biblioteca.mjs celular.mjs textos.mjs "$p/"; cp windows/{abrir.vbs,parar.ps1,icone.ico} "$p/windows/"; unzip -q -j "$cache/$zip" "node-$NODE-win-x64/node.exe" -d "$p/node"; unzip -q -j "$cache/$zip" "node-$NODE-win-x64/LICENSE" -d "$p/node"
# Pasta que o desinstalador não conhece ficaria para trás no computador da pessoa.
desinstala=$(sed -n '/^Section "Uninstall"/,/^SectionEnd/p' windows/instalador.nsi)
for pasta in "$p"/*/; do pasta=$(basename "$pasta"); grep -qF "RMDir /r \"\$INSTDIR\\$pasta\"" <<<"$desinstala" || { echo "Falta tirar a pasta $pasta no desinstalador (windows/instalador.nsi)."; exit 1; }; done
makensis -V2 -INPUTCHARSET UTF8 -DVERSAO="$v" -DSAIDA="$PWD/dist/AppEstudos-$v-Instalador.exe" -DPROG="$p" windows/instalador.nsi
echo "Pronto: dist/AppEstudos-$v-Instalador.exe ($(du -h "dist/AppEstudos-$v-Instalador.exe" | cut -f1))"

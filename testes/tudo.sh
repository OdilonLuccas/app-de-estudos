#!/bin/bash
# Roda todos os testes do computador ao mesmo tempo. ./testes/tudo.sh [pasta das imagens]
cd "$(dirname "$0")/.." || exit 1; [ -n "$1" ] && mkdir -p "$1"; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
(npm run -s testar >"$t/1" 2>&1 || touch "$t/ruim"; grep -E '^not ok|error:|^# (pass|fail)' "$t/1") &
(node testes/telas.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-materiais.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-centro.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-guiada.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-lab.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-achar.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-foco.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-provas.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-visual.mjs 2>&1 || touch "$t/ruim") &
(node testes/telas-montar.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/telas-web.mjs "$1" 2>&1 || touch "$t/ruim") &
(node testes/telas-extremos.mjs "$1" 2>&1 || touch "$t/ruim") & (node testes/acaso.mjs "" "${SEMENTE:-11}" 20 2>&1 || touch "$t/ruim") &
wait; [ ! -e "$t/ruim" ]

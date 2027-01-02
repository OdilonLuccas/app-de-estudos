#!/bin/bash
# Roda todos os testes do computador, vários ao mesmo tempo. ./testes/tudo.sh [pasta das imagens]
# Um navegador por núcleo: com mais do que isso, a lentidão parece erro. JUNTOS=2 muda a quantidade.
cd "$(dirname "$0")/.." || exit 1
export imagens=$1
[ -n "$imagens" ] && mkdir -p "$imagens"

rodar() {
  case $1 in
    unidades)
      local saida
      saida=$(npm run -s testar 2>&1)
      local resultado=$?
      grep -E '^not ok|error:|^# (pass|fail)' <<<"$saida"
      return $resultado
      ;;
    acaso) node testes/acaso.mjs "" "${SEMENTE:-11}" 20 2>&1 ;;
    telas-visual) node testes/telas-visual.mjs 2>&1 ;;
    *) node "testes/$1.mjs" "$imagens" 2>&1 ;;
  esac || return 1 # o xargs para tudo se receber 255
}
export -f rodar

testes=(unidades acaso telas telas-conforto telas-materiais telas-centro telas-guiada telas-lab telas-achar telas-foco telas-provas
  telas-montar telas-web telas-extremos telas-visual)
printf '%s\n' "${testes[@]}" | xargs -P "${JUNTOS:-$(nproc)}" -I{} bash -c 'rodar {}'

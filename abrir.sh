#!/bin/bash
# Liga o app, se ainda não estiver ligado, e abre numa janela própria.
#   ./abrir.sh            abre      ./abrir.sh --religar   use depois de mudar o servidor
cd "$(dirname "$(readlink -f "$0")")" || exit 1
log="${XDG_RUNTIME_DIR:-$HOME}/app-estudos.log"
no_ar() { curl -sf http://localhost:8095/ | grep -q '<title>App de estudos'; }
if [ "$1" = --religar ]; then
  for p in $(pgrep -f '^([^ ]*/)?node servidor.mjs'); do [ "$(readlink "/proc/$p/cwd")" = "$PWD" ] && kill "$p"; done; sleep .5
fi
if ! no_ar; then setsid node servidor.mjs >"$log" 2>&1 </dev/null & for _ in {1..20}; do no_ar && break; sleep .2; done; fi
no_ar || { echo "O app não ligou. O motivo:"; cat "$log"; exit 1; }
for nav in google-chrome chromium microsoft-edge; do
  command -v "$nav" >/dev/null && exec "$nav" --user-data-dir="$HOME/.local/share/app-estudos/navegador" --app=http://estudos.localhost:8095/ --class=AppEstudos --ozone-platform=x11 --no-first-run >/dev/null 2>&1
done
xdg-open http://localhost:8095/

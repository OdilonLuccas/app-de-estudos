#!/bin/bash
# Coloca o app no menu do computador (só para este usuário).
cd "$(dirname "$(readlink -f "$0")")" || exit 1
mkdir -p ~/.local/share/applications
cat > ~/.local/share/applications/app-estudos.desktop <<FIM
[Desktop Entry]
Type=Application
Name=App de estudos
Comment=Plano, foco e progresso nos estudos
Exec="$PWD/abrir.sh"
Icon=$PWD/web/icone.svg
Categories=Education;
StartupWMClass=AppEstudos
FIM
echo "Pronto: procure por \"App de estudos\" no menu."

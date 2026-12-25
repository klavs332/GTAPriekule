#!/bin/sh
# Vienreiz serverī, bez sudo: sh server/sargs.sh
# Uzstāda lietotāja servisu, kas pats izlaiž jaunās versijas no GitHub (tools/serveris.mjs).
# Skatīties: journalctl --user -u priekule-sargs -n 30     Izslēgt: systemctl --user disable --now priekule-sargs
set -eu
[ "$(id -u)" != 0 ] || { echo "Palaid bez sudo."; exit 1; }
ROOT=$(dirname "$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir)")
[ -f "$ROOT/.work/izlaide/tools/serveris.mjs" ] || { echo "Dzīvajā versijā tools/serveris.mjs vēl nav."; exit 1; }
sudo -n -l /usr/local/sbin/priekule-izlaist >/dev/null || { echo "Vispirms: sudo sh server/atlauja.sh"; exit 1; }
mkdir -p "$HOME/.config/systemd/user"
cat > "$HOME/.config/systemd/user/priekule-sargs.service" <<UNIT
[Unit]
Description=Priekule, jauno versiju izlaisana no GitHub
StartLimitIntervalSec=0

[Service]
ExecStart=/usr/bin/node $ROOT/.work/izlaide/tools/serveris.mjs
WorkingDirectory=$ROOT
Restart=always
RestartSec=5
Nice=10

[Install]
WantedBy=default.target
UNIT
loginctl enable-linger # strādā arī tad, kad neviens nav pieslēdzies
systemctl --user daemon-reload
systemctl --user enable priekule-sargs
systemctl --user restart priekule-sargs
sleep 3; systemctl --user is-active priekule-sargs

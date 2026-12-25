#!/bin/sh
# Vienreiz serverī: sudo sh server/dati.sh
# Dod spēles servisam mapi /var/lib/priekule, kur glabāt līderu tabulu. Citādi tā pazūd ar katru izlaišanu.
# Atcelt: sudo rm /etc/systemd/system/priekule.service.d/dati.conf, tad sudo systemctl daemon-reload
set -eu
[ "$(id -u)" = 0 ] || { echo "Palaid ar sudo."; exit 1; }
systemctl cat priekule >/dev/null || { echo "Servisa priekule te nav."; exit 1; }
install -d -m 755 /etc/systemd/system/priekule.service.d
printf '[Service]\nStateDirectory=priekule\n' > /etc/systemd/system/priekule.service.d/dati.conf
systemctl daemon-reload
systemctl restart priekule
sleep 2; systemctl is-active --quiet priekule || { echo "Serveris nesākās: journalctl -u priekule -n 20"; exit 1; }
echo "Gatavs. Līderu tabula paliks arī pēc izlaišanas."

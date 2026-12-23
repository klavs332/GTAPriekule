#!/bin/sh
# Vienreiz: sudo sh server/atlauja.sh
# Atļauj lietotājam klavs bez paroles palaist tikai /usr/local/sbin/priekule-izlaist.
# Atcelt: sudo rm /etc/sudoers.d/priekule /usr/local/sbin/priekule-izlaist
set -eu
[ "$(id -u)" = 0 ] || { echo "Palaid ar sudo."; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); T=$(mktemp); trap 'rm -f "$T"' EXIT
printf '%s\n' 'klavs ALL=(root) NOPASSWD: /usr/local/sbin/priekule-izlaist "", /usr/local/sbin/priekule-izlaist atpakal' > "$T"
visudo -cqf "$T"
install -o root -g root -m 755 "$HERE/priekule-izlaist" /usr/local/sbin/priekule-izlaist
install -o root -g root -m 440 "$T" /etc/sudoers.d/priekule
echo "Gatavs. Izlaist: node tools/izlaist.mjs"

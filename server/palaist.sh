#!/bin/sh
# Viss vienā: serviss, jauna nginx vietne un HTTPS sertifikāts.
#   sudo sh palaist.sh spele.mansdomens.lv
# Citas nginx vietnes netiek mainītas. Vajag nginx un certbot.
set -eu
DOMAIN="${1:-}"
PORT="${PORT:-3090}"
SITE=/etc/nginx/sites-available/priekule
LINK=/etc/nginx/sites-enabled/priekule
HERE=$(cd "$(dirname "$0")" && pwd)

[ "$(id -u)" = 0 ] || { echo "Palaid ar sudo."; exit 1; }
case "$DOMAIN" in ''|*[!A-Za-z0-9.-]*) echo "Lietošana: sudo sh palaist.sh spele.mansdomens.lv"; exit 1;; esac
case "$PORT" in *[!0-9]*|'') echo "Nederīgs ports: $PORT"; exit 1;; esac
for c in nginx certbot; do command -v $c >/dev/null || { echo "Nav $c."; exit 1; }; done
if grep -RqsE "server_name[^;]*[[:space:]]$DOMAIN[[:space:];]" /etc/nginx/sites-enabled --exclude=priekule; then
  echo "$DOMAIN jau izmanto cita nginx vietne. Izvēlies citu adresi."; exit 1
fi
getent ahosts "$DOMAIN" >/dev/null || { echo "$DOMAIN vēl nav DNS ieraksta. Pievieno A ierakstu uz šo serveri un mēģini vēlreiz."; exit 1; }

SKIP_PROXY=1 PORT="$PORT" sh "$HERE/uzstadit.sh" "$DOMAIN"

if [ -e "$SITE" ] && grep -q "server_name $DOMAIN;" "$SITE" && grep -q "127.0.0.1:$PORT;" "$SITE"; then
  echo "nginx vietne jau ir."
else
  if [ -e "$SITE" ]; then cp -p "$SITE" "$SITE.bak-$(date +%Y%m%d%H%M%S)"; fi
  cat > "$SITE" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_read_timeout 75s;
        proxy_send_timeout 120s;
        proxy_buffering off;
    }
}
EOF
  ln -sf "$SITE" "$LINK"
  # A broken file must not stay behind and block the other sites' next reload.
  nginx -t || { rm -f "$LINK"; echo "nginx pārbaude neizdevās, vietne atslēgta."; exit 1; }
  systemctl reload nginx
fi
grep -q ssl_certificate "$SITE" || certbot --nginx -n --redirect -d "$DOMAIN" || {
  echo "Sertifikātu neizdevās saņemt. Spēle pagaidām: http://$DOMAIN"; exit 1; }
echo "Gatavs: https://$DOMAIN"

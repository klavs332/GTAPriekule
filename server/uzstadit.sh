#!/bin/sh
# Uzstāda vai atjauno "NFS Priekule" uz Linux servera ar systemd.
#   sudo sh uzstadit.sh spele.mansdomens.lv    aiz Caddy vai nginx, tikai 127.0.0.1
#   sudo sh uzstadit.sh                        bez domēna, http://SERVERA-IP:PORTS
# Citu portu var norādīt ar PORT=9000 (sudo PORT=9000 sh uzstadit.sh ...).
set -eu
DOMAIN="${1:-}"
PORT="${PORT:-8080}"
DIR=/opt/priekule
HERE=$(cd "$(dirname "$0")" && pwd)

[ "$(id -u)" = 0 ] || { echo "Palaid ar sudo."; exit 1; }
case "$PORT" in *[!0-9]*|'') echo "Nederīgs ports: $PORT"; exit 1;; esac
case "$DOMAIN" in *[!A-Za-z0-9.-]*) echo "Nederīgs domēns: $DOMAIN"; exit 1;; esac
command -v systemctl >/dev/null || { echo "Šim skriptam vajag systemd."; exit 1; }
NODE=$(command -v node || true)
[ -n "$NODE" ] || { echo "Nav Node.js. Debian/Ubuntu: sudo apt install nodejs"; exit 1; }
"$NODE" -e 'process.exit(+process.versions.node.split(".")[0]>=18?0:1)' || { echo "Vajag Node.js 18 vai jaunāku, te ir $("$NODE" -v)."; exit 1; }
# Serviss netiek pie mājas mapēm (ProtectHome).
case "$(readlink -f "$NODE")" in /root/*|/home/*) echo "Node.js ir mājas mapē ($NODE). Uzstādi to sistēmai: sudo apt install nodejs"; exit 1;; esac
for f in server.mjs Priekule.html; do [ -f "$HERE/$f" ] || { echo "Trūkst faila $HERE/$f"; exit 1; }; done

if ! systemctl is-active --quiet priekule && command -v ss >/dev/null && ss -ltnH "sport = :$PORT" | grep -q .; then
  echo "Ports $PORT jau ir aizņemts. Izvēlies citu: sudo PORT=8090 sh uzstadit.sh $DOMAIN"; exit 1
fi

install -d -m 755 "$DIR"
# Katru failu nomaina uzreiz veselu. Saspiestie nav obligāti, vecos izdzēš.
for f in server.mjs Priekule.html Priekule.html.gz Priekule.html.br; do
  if [ -f "$HERE/$f" ]; then
    install -m 644 "$HERE/$f" "$DIR/.$f.new"
    mv -f "$DIR/.$f.new" "$DIR/$f"
  else
    rm -f "$DIR/$f"
  fi
done
if [ -n "$DOMAIN" ]; then HOST=127.0.0.1; PROXY=1; else HOST=0.0.0.0; PROXY=0; fi

cat > /etc/systemd/system/priekule.service <<EOF
[Unit]
Description=NFS Priekule
After=network.target
StartLimitIntervalSec=0

[Service]
ExecStart=$NODE $DIR/server.mjs
WorkingDirectory=$DIR
Environment=PORT=$PORT HOST=$HOST TRUST_PROXY=$PROXY
DynamicUser=yes
StateDirectory=priekule
Restart=always
RestartSec=2
MemoryMax=256M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
CapabilityBoundingSet=
RestrictAddressFamilies=AF_INET AF_INET6

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --quiet priekule
systemctl restart priekule

i=0
until "$NODE" -e "fetch('http://127.0.0.1:$PORT/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"; do
  i=$((i+1)); [ $i -lt 20 ] || { echo "Serveris nesākās:"; journalctl -u priekule -n 20 --no-pager; exit 1; }
  sleep 1
done
echo "Spēle darbojas portā $PORT."
[ -z "${SKIP_PROXY:-}" ] || exit 0 # palaist.sh sagatavo nginx pats
if [ -n "$DOMAIN" ] && systemctl is-active --quiet nginx; then
  echo "Izveido /etc/nginx/conf.d/priekule.conf ar šo saturu:"
  cat <<EOF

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
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}

EOF
  echo "Tad palaid: sudo nginx -t && sudo systemctl reload nginx"
  echo "HTTPS: sudo certbot --nginx -d $DOMAIN"
  echo "Pēc tam atver https://$DOMAIN"
elif [ -n "$DOMAIN" ]; then
  echo "Pievieno /etc/caddy/Caddyfile un palaid: sudo systemctl reload caddy"
  printf '\n%s {\n\treverse_proxy 127.0.0.1:%s\n}\n\n' "$DOMAIN" "$PORT"
  echo "Pēc tam atver https://$DOMAIN"
else
  echo "Atver ugunsmūrī TCP portu $PORT un pārlūkā http://SERVERA-IP:$PORT"
fi

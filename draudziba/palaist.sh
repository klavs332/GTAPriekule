#!/bin/sh
# Uzstāda vai atjauno Draudzību: serviss, sava nginx vietne un HTTPS.
#   sudo sh palaist.sh draudziba.autobums.lv
#   sudo sh palaist.sh --saites          tikai parāda saites
#   sudo sh palaist.sh --rutina          ievada jaunu Claude rutīnas adresi un atslēgu
# Spēle un citas nginx vietnes netiek mainītas. Dati ir /var/lib/draudziba un paliek arī pēc atjaunošanas.
set -eu
PORT="${PORT:-3091}"
DIR=/opt/draudziba
SITE=/etc/nginx/sites-available/draudziba
LINK=/etc/nginx/sites-enabled/draudziba
HERE=$(cd "$(dirname "$0")" && pwd)
[ "$(id -u)" = 0 ] || { echo "Palaid ar sudo."; exit 1; }
NODE=$(command -v node || true)
[ -n "$NODE" ] || { echo "Nav Node.js."; exit 1; }

saites() {
  "$NODE" -e '
    const d=JSON.parse(require("fs").readFileSync("/var/lib/draudziba/dati.json","utf8")),u="https://"+process.argv[1]+"/#ieiet="
    console.log("\nTava saimnieka saite (nevienam nesūti):\n  "+u+d.adminCode+"\n\nSaite draugiem:\n  "+u+d.friendCode+"\n")' "$1"
}
if [ "${1:-}" = --saites ]; then saites "$(sed -n 's/^ *server_name \([^;]*\);.*/\1/p' "$SITE" | head -1)"; exit; fi

# Claude strādā mākonī. Jaunu sesiju palaiž rutīnas atslēga (prot tikai to), ziņas sesijai sūta $OWNER esošā Claude pieslēgšanās.
OWNER="${SUDO_USER:-klavs}"
OWNER_HOME=$(getent passwd "$OWNER" | cut -d: -f6)
SPELE="${SPELE:-$OWNER_HOME/GTAPriekule}"
KEYS=/etc/draudziba

rutina() {
  [ -t 0 ] || { echo "Rutīnas atslēgas nav. Palaid terminālī: sudo sh palaist.sh --rutina"; return 0; }
  echo "Claude rutīna: claude.ai/code/routines, atver “Draudzība”, Add trigger, API, Generate token."
  printf "Adrese (https://api.anthropic.com/.../fire): "; read -r URL
  case "$URL" in https://api.anthropic.com/v1/claude_code/routines/*/fire) ;; *) echo "Tā nav rutīnas adrese."; return 1;; esac
  printf "Atslēga (ievadot nerāda): "; stty -echo; read -r TOKEN || true; stty echo; echo
  case "$TOKEN" in sk-ant-*) ;; *) echo "Tā nav rutīnas atslēga."; return 1;; esac
  install -d -m 700 "$KEYS"
  (umask 077; printf '%s\n%s\n' "$URL" "$TOKEN" > "$KEYS/rutina")
  echo "Atslēga saglabāta."
}
if [ "${1:-}" = --rutina ]; then rutina && systemctl restart draudziba-izlaide; exit; fi

DOMAIN="${1:-}"
case "$DOMAIN" in ''|*[!A-Za-z0-9.-]*) echo "Lietošana: sudo sh palaist.sh draudziba.autobums.lv"; exit 1;; esac
case "$PORT" in *[!0-9]*|'') echo "Nederīgs ports: $PORT"; exit 1;; esac
for c in nginx certbot systemctl ss; do command -v $c >/dev/null || { echo "Nav $c."; exit 1; }; done
if grep -RqsE "server_name[^;]*[[:space:]]$DOMAIN[[:space:];]" /etc/nginx/sites-enabled --exclude=draudziba; then
  echo "$DOMAIN jau izmanto cita nginx vietne."; exit 1
fi
if ! systemctl is-active --quiet draudziba && ss -ltnH "sport = :$PORT" | grep -q .; then
  echo "Ports $PORT jau ir aizņemts. Izvēlies citu: sudo PORT=3092 sh palaist.sh $DOMAIN"; exit 1
fi

install -d -m 755 "$DIR" "$DIR/public"
install -m 644 "$HERE/server.mjs" "$HERE/darbinieks.mjs" "$DIR/"
install -d -m 700 "$KEYS"
for k in kods izlaide; do
  [ -s "$KEYS/$k.key" ] || (umask 077; head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$KEYS/$k.key")
done
[ -s "$KEYS/rutina" ] || rutina
touch "$KEYS/rutina"; chmod 600 "$KEYS/rutina"
install -m 644 "$HERE"/public/* "$DIR/public/"

cat > /etc/systemd/system/draudziba.service <<EOF
[Unit]
Description=Draudziba, ieteikumi spelei
After=network.target
StartLimitIntervalSec=0

[Service]
ExecStart=$NODE $DIR/server.mjs
WorkingDirectory=$DIR
Environment=PORT=$PORT HOST=127.0.0.1 TRUST_PROXY=1 WORK_HOST=127.0.0.91 ADRESE=https://$DOMAIN
LoadCredential=kods.key:$KEYS/kods.key
LoadCredential=izlaide.key:$KEYS/izlaide.key
DynamicUser=yes
StateDirectory=draudziba
StateDirectoryMode=0700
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
# Vēro GitHub un būvē izmēģināmo spēli. Tas ir vēl neapstiprināts kods, tāpēc savs lietotājs, kas redz tikai
# spēles kodu un netiek pie citām vietnēm, mājas mapes un servera iekšējiem portiem.
CLAUDE_BIN=$(readlink -f "$OWNER_HOME/.local/bin/claude" 2>/dev/null || true)
AI=
if [ -d "$SPELE/.git" ] && [ -x "$CLAUDE_BIN" ]; then
  AI=1
  install -d -m 755 "$DIR/avots" "$DIR/avots/git" "$DIR/avots/node_modules"
  rm -f "$DIR/claude" # palika no laika, kad Claude strādāja serverī
  cat > /etc/systemd/system/draudziba-claude.service <<EOF
[Unit]
Description=Draudziba, GitHub verosana un izmeginama spele
After=network-online.target draudziba.service
Wants=network-online.target
StartLimitIntervalSec=0

[Service]
ExecStart=$NODE $DIR/darbinieks.mjs kods
Environment=WEB=http://127.0.0.91:$PORT HOME=/var/lib/draudziba-ai
Environment=SOURCE=$DIR/avots/git MODULES=$DIR/avots/node_modules
LoadCredential=kods.key:$KEYS/kods.key
DynamicUser=yes
StateDirectory=draudziba-ai
StateDirectoryMode=0700
WorkingDirectory=/var/lib/draudziba-ai
Restart=always
RestartSec=5
Nice=10
CPUWeight=30
MemoryMax=3G
TasksMax=400
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ProtectProc=invisible
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectControlGroups=yes
CapabilityBoundingSet=
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX AF_NETLINK
TemporaryFileSystem=/opt:ro /srv:ro /var/www:ro /mnt:ro /media:ro
BindReadOnlyPaths=$DIR $SPELE/.git:$DIR/avots/git $SPELE/node_modules:$DIR/avots/node_modules
InaccessiblePaths=-/run/postgresql -/run/mysqld -/run/docker.sock -/run/redis
IPAddressDeny=localhost link-local multicast 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16
IPAddressAllow=127.0.0.53 127.0.0.91

[Install]
WantedBy=multi-user.target
EOF
  # Sarunas ar mākoni ir atsevišķi: te neviena spēles koda rinda netiek palaista.
  cat > /etc/systemd/system/draudziba-izlaide.service <<EOF
[Unit]
Description=Draudziba, zinas Claude makona sesijam
After=network-online.target draudziba.service
Wants=network-online.target
StartLimitIntervalSec=0

[Service]
ExecStart=$NODE $DIR/darbinieks.mjs izlaide
Environment=WEB=http://127.0.0.91:$PORT CLAUDE=$OWNER_HOME/.local/bin/claude
LoadCredential=izlaide.key:$KEYS/izlaide.key
LoadCredential=rutina:$KEYS/rutina
User=$OWNER
WorkingDirectory=$SPELE
Restart=always
RestartSec=5
Nice=5

[Install]
WantedBy=multi-user.target
EOF
else
  echo "Claude daļa izlaista: nav $SPELE vai claude programmas."
fi
systemctl daemon-reload
systemctl enable --quiet draudziba
systemctl restart draudziba
i=0
until "$NODE" -e "fetch('http://127.0.0.1:$PORT/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"; do
  i=$((i+1)); [ $i -lt 20 ] || { echo "Serveris nesākās:"; journalctl -u draudziba -n 20 --no-pager; exit 1; }
  sleep 1
done

if [ -e "$SITE" ] && grep -q "server_name $DOMAIN;" "$SITE" && grep -q "127.0.0.1:$PORT;" "$SITE"; then
  echo "nginx vietne jau ir."
else
  if [ -e "$SITE" ]; then cp -p "$SITE" "$SITE.bak-$(date +%Y%m%d%H%M%S)"; fi
  cat > "$SITE" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    client_max_body_size 5m;
    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header Connection "";
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_read_timeout 75s;
    }
}
EOF
  ln -sf "$SITE" "$LINK"
  # Bojāts fails nedrīkst palikt un traucēt pārējām vietnēm.
  nginx -t || { rm -f "$LINK"; echo "nginx pārbaude neizdevās, vietne atslēgta."; exit 1; }
  systemctl reload nginx
fi
grep -q ssl_certificate "$SITE" || certbot --nginx -n --redirect -d "$DOMAIN" || { echo "Sertifikātu neizdevās saņemt. Pamēģini šo pašu komandu vēlreiz."; exit 1; }
if [ -n "$AI" ]; then
  rm -f "$KEYS/claude.token"
  [ -s "$OWNER_HOME/.claude/.credentials.json" ] || echo "Lietotājs $OWNER serverī nav pieslēdzies Claude. Palaid: claude auth login"
  systemctl enable --quiet draudziba-izlaide draudziba-claude; systemctl restart draudziba-izlaide draudziba-claude; sleep 3
  for s in draudziba-izlaide draudziba-claude; do
    if systemctl is-active --quiet $s; then echo "$s strādā."; else echo "$s nesākās:"; journalctl -u $s -n 20 --no-pager; fi
  done
fi
echo "Gatavs: https://$DOMAIN"
saites "$DOMAIN"

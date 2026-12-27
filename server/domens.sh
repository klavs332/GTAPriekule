#!/bin/sh
# Vienreiz serverī: sudo sh server/domens.sh
# Ieslēdz nfspriekule.lv (nginx un HTTPS), pārbauda, vai tur ir spēle, un tikai tad priekule.autobums.lv sāk pāradresēt.
# Veco adresi un tās sertifikātu neaiztiek: no turienes spēlētājiem atnāk progress (src/move-in.js).
# Atcelt pāradresāciju: sudo sh server/domens.sh atpakal
set -eu
NEW=nfspriekule.lv; OLD=priekule.autobums.lv; PORT=3090
SITE=/etc/nginx/sites-available/nfspriekule; LINK=/etc/nginx/sites-enabled/nfspriekule
CONF=/etc/systemd/system/priekule.service.d/parcelts.conf
[ "$(id -u)" = 0 ] || { echo "Palaid ar sudo."; exit 1; }
sakt() {
  systemctl daemon-reload; systemctl restart priekule; i=0
  until curl -fsS -m 5 -o /dev/null "http://127.0.0.1:$PORT/health" 2>/dev/null; do i=$((i+1)); [ $i -lt 30 ] || return 1; sleep 1; done
}
if [ "${1:-}" = atpakal ]; then rm -f "$CONF"; sakt; echo "Pāradresācija izslēgta. Abas adreses rāda spēli."; exit; fi

grep -q PARCELTS /opt/priekule/server.mjs || { echo "Dzīvajā spēlē pārcelšanās vēl nav. Pagaidi izlaišanu."; exit 1; }
for c in nginx certbot curl; do command -v $c >/dev/null || { echo "Nav $c."; exit 1; }; done
ip() { getent ahostsv4 "$1" | awk 'NR==1{print $1}'; }
HERE=$(ip $OLD)
for d in $NEW www.$NEW; do
  [ -n "$HERE" ] && [ "$(ip $d)" = "$HERE" ] || { echo "$d DNS vēl nerāda uz $HERE (tagad: $(ip $d)). Ieliec A ierakstu un mēģini vēlāk."; exit 1; }
  ! getent ahostsv6 $d | grep -v '::ffff:' | grep -q : || { echo "$d ir lieks AAAA ieraksts. Izdzēs to."; exit 1; }
done

if [ ! -e "$SITE" ]; then
  cat > "$SITE" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $NEW www.$NEW;
    if (\$host = www.$NEW) { return 301 https://$NEW\$request_uri; }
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
fi
ln -sf "$SITE" "$LINK"
# Bojāts fails nedrīkst palikt un traucēt pārējām vietnēm.
nginx -t || { rm -f "$LINK"; echo "nginx pārbaude neizdevās, vietne atslēgta."; exit 1; }
systemctl reload nginx
grep -q ssl_certificate "$SITE" || certbot --nginx -n --redirect -d $NEW -d www.$NEW || { echo "Sertifikātu neizdevās saņemt. Vecā adrese strādā kā līdz šim."; exit 1; }
curl -fsS -m 20 "https://$NEW/health" | grep -q '"ok":true' || { echo "https://$NEW neatbild. Vecā adrese strādā kā līdz šim."; exit 1; }

install -d -m 755 "$(dirname "$CONF")"
printf '[Service]\nEnvironment=PARCELTS=1\n' > "$CONF"
if ! sakt || ! curl -fsS -m 20 "https://$OLD/" --max-filesize 100000 | grep -q "$NEW"; then
  rm -f "$CONF"; sakt || true; echo "Pāradresācija neieslēdzās un ir atcelta. Abas adreses rāda spēli."; exit 1
fi
echo "Gatavs: https://$NEW. No https://$OLD spēlētājus sūta turp kopā ar progresu."

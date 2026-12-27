# Priekule uz sava servera

Mape `.work/vps` satur visu vajadzīgo: `server.mjs`, `Priekule.html` ar saspiestu kopiju (`.gz`), mūzikas arhīvu (`Priekule.html.br`) un `uzstadit.sh`. To izveido `node tools/pack.mjs`.
Sadalītajai spēlei `Priekule.html.br` satur MP3 failus. Vienmēr uzstādi to kopā ar tās pašas būves `server.mjs`. Nginx nedrīkst izmantot šo failu kā lapas Brotli kopiju.
Serverim vajag Linux ar systemd un Node.js 18 vai jaunāku. Citas pakotnes nav vajadzīgas.

## 1. Pārkopē failus

No projekta mapes datorā (nomaini `lietotajs` un `SERVERIS`):

```powershell
scp -r .work/vps lietotajs@SERVERIS:
```

Serverī mājas mapē būs mape `vps`. Atkārtojot faili tajā tiek nomainīti.

## 2. Uzstādi

Servera terminālī ar domēnu, kas jau rāda uz šo serveri:

```sh
sudo sh vps/uzstadit.sh spele.mansdomens.lv
```

Skripts izveido servisu `priekule` un izdrukā bloku, kas jāpievieno: nginx, ja tas serverī darbojas, citādi Caddy. Esošo Caddy vai nginx konfigurāciju tas neaiztiek.
Caddy HTTPS sertifikātu sagādā pats, nginx to vajag pielikt atsevišķi, piemēram, ar `certbot`.

Ja domēna vēl nav, palaid bez tā un atver portu 8080 ugunsmūrī. Spēle būs `http://SERVERA-IP:8080`:

```sh
sudo sh vps/uzstadit.sh
```

## Viss ar vienu komandu

Ja uz servera ir nginx un certbot un domēna A ieraksts rāda uz serveri, 2. soļa vietā pietiek ar šo:

```sh
sudo sh vps/palaist.sh spele.mansdomens.lv
```

Skripts uzstāda servisu portā 3090, pievieno jaunu nginx vietni `priekule` un saņem HTTPS sertifikātu. Citas vietnes tas nemaina.

## nginx

Fails `/etc/nginx/conf.d/priekule.conf`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name spele.mansdomens.lv;
    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}
```

```sh
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d spele.mansdomens.lv
```

`Host` rinda ir obligāta: serveris pieņem savienojumus tikai no savas lapas.

## Ikdienā

- Atjaunot: atkārto 1. un 2. soli. Spēlētāji pēc dažām sekundēm pieslēdzas paši.
- Līderu tabula ir `/var/lib/priekule/tabula.json` un paliek arī pēc atjaunošanas. Ja serviss uzstādīts, pirms tabula bija, vienreiz palaid `sudo sh server/dati.sh`. Bez tā rezultāti pazūd, kad serveris sākas no jauna, un atgriežas, kad spēlētāji atkal atver spēli.
- Spēlētāju konti ir `/var/lib/priekule/konti`, katram savs fails. Šo mapi iekļauj rezerves kopijās. Ja `/health` rāda `"konti":false`, konti nestrādā: palaid `sudo sh server/dati.sh`.
- Kur spēlētājiem raustās: `node tools/ravieni.mjs` datorā, dati ir `/var/lib/priekule/ravieni.json` (bez vārdiem, 21 diena).
- Žurnāls: `journalctl -u priekule -n 50`
- Stāvoklis un spēlētāju skaits: `curl http://127.0.0.1:8080/health`. Ja `darbojas` (sekundes) ik pa brīdim sākas no nulles, serveris krīt: `systemctl show priekule -p NRestarts,MemoryMax,MemoryPeak,Result`
- Noņemt: `sudo systemctl disable --now priekule`, tad izdzēs `/opt/priekule` un `/etc/systemd/system/priekule.service`

Vienā istabā ir līdz 16 spēlētājiem. Istabas nav ar paroli: atvērtā iebraukt var ikviens no saraksta, pārējās ikviens, kam ir saite vai kods.
Lapa pirmoreiz lejupielādē ap 10 MB (bez HTTPS ap 12 MB), pēc tam pārlūks to glabā pats.

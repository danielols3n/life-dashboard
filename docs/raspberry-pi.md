# Kjøkkenskjermen på Raspberry Pi

Oppsett for Raspberry Pi 5 med Waveshare 10,1" DSI-touchskjerm (800×1280, stående som standard). Pi-en kjører hele dashboardet selv og viser det i Chromium i kioskmodus, med alle sidene i menyen.

## Hva skjermen viser

Hele dashboardet, tilpasset touch på under en meter:

- Oversikten (`/`) får plass uten å rulle, både stående (800×1280) og liggende (1280×800). Størrelsene følger den korteste skjermsiden, så andre skjermer fungerer også. Hvert kort er én stor trykkflate som åpner siden sin.
- Menyen har Oversikt, Vær, Reise, Kalender, Tømming og E-post. Stående ligger den nederst, innen rekkevidde; liggende ligger den øverst. Knappene er minst 52 px høye.
- Kioskskriptet åpner `/?kiosk`. Det slår på kioskmodus, som huskes i nettleseren: musepekeren skjules, og undersidene går tilbake til oversikten etter to minutter uten berøring. `/?kiosk=0` slår det av igjen.

## 1. Skjermen

Waveshare har flere 10,1"-modeller med ulik overlay. Sjekk etiketten på kortet (for eksempel 10.1-DSI-TOUCH-A eller -B) og følg wikien for akkurat den modellen. For TOUCH-A på Pi 5 står det omtrent slik i `/boot/firmware/config.txt`:

```
dtoverlay=vc4-kms-v3d
dtoverlay=vc4-kms-dsi-waveshare-panel-v2,10_1_inch_a
```

Endringen gjelder etter omstart.

## 2. Node og dashboardet

Raspberry Pi OS med skrivebord (64-bit). Dashboardet krever Node 22 eller nyere:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs git
git clone https://github.com/danielols3n/life-dashboard.git ~/life-dashboard
cd ~/life-dashboard
npm ci
cp /sti/til/.env .env        # samme .env som på PC-en
npm run build
```

Start serveren som tjeneste, så den kommer opp igjen etter strømbrudd:

```bash
sudo cp scripts/pi/life-dashboard.service /etc/systemd/system/
sudo systemctl enable --now life-dashboard
```

Filen antar brukeren `pi` og mappen `/home/pi/life-dashboard`. Endre begge hvis du bruker noe annet.

## 3. Chromium i kioskmodus

Raspberry Pi OS bruker Wayland med labwc. Legg dette i `~/.config/labwc/autostart`:

```
/home/pi/life-dashboard/scripts/pi/kiosk.sh &
```

Skriptet venter til serveren svarer og åpner `http://localhost:3000/?kiosk` i fullskjerm uten adresselinje, sveip-tilbake eller zoom.

## 4. Liggende skjerm

Skjermen er stående som standard. Siden tilpasser seg selv, så du trenger bare å rotere skjermbildet. Enklest er Skjermkonfigurasjon i skrivebordsmenyen (Preferences → Screen Configuration), som husker valget. Alternativt, øverst i `~/.config/labwc/autostart` før kiosk-linja:

```
wlr-randr --output DSI-1 --transform 90
```

Kjør `wlr-randr` uten argumenter for å se hva skjermen heter (`DSI-1` eller `DSI-2`). Hvis berøringen ikke følger med når skjermen roteres, kan touch knyttes til skjermen i `~/.config/labwc/rc.xml` med `<touch mapToOutput="DSI-1" />`.

## 5. Skjermsparer

Slå av at skjermen blir svart: `sudo raspi-config` → Display Options → Screen Blanking → No.

## Oppdatere

```bash
cd ~/life-dashboard && git pull && npm ci && npm run build && sudo systemctl restart life-dashboard
```

Siden som allerede er åpen, bruker gammel kode til den lastes på nytt. Enklest er `sudo reboot` etter en oppdatering.

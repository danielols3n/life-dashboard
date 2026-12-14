#!/bin/sh
# Starter Chromium i kioskmodus på kjøkkenvisningen. Kjøres fra ~/.config/labwc/autostart.
URL="${DASHBOARD_URL:-http://localhost:3000/kjokken}"

# Vent til serveren svarer (etter omstart bruker den noen sekunder)
for i in $(seq 1 60); do
  curl -fs -o /dev/null "$URL" && break
  sleep 1
done

# Raspberry Pi OS Bookworm kaller den chromium-browser, nyere utgaver chromium
BROWSER=$(command -v chromium-browser || command -v chromium)

exec "$BROWSER" \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --disable-features=Translate,TouchpadOverscrollHistoryNavigation \
  --overscroll-history-navigation=0 \
  --disable-pinch \
  --check-for-update-interval=31536000 \
  --password-store=basic \
  "$URL"

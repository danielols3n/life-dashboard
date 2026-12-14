import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

/**
 * Kioskmodus for kjøkkenskjermen. Slås på når skjermen åpner /kjokken og av når den åpner /,
 * og huskes i nettleseren, så Pi-en holder seg i kioskmodus etter omstart.
 */
const KEY = "life-dashboard:kiosk";
export const KIOSK_HOME = "/kjokken";

/** Tilbake til kjøkkenvisningen etter så lang tid uten berøring på en underside. */
const IDLE_MS = 2 * 60_000;

export function useKiosk() {
  const { pathname } = useLocation();
  const [kiosk, setKiosk] = useState(false);

  useEffect(() => {
    try {
      if (pathname === KIOSK_HOME) localStorage.setItem(KEY, "1");
      else if (pathname === "/") localStorage.removeItem(KEY);
      setKiosk(localStorage.getItem(KEY) === "1");
    } catch {
      setKiosk(pathname === KIOSK_HOME);
    }
  }, [pathname]);

  return kiosk;
}

/** Går tilbake til kjøkkenvisningen når ingen har rørt skjermen på en stund. */
export function useIdleReturn(enabled: boolean) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!enabled || pathname === KIOSK_HOME) return;
    let timer = setTimeout(back, IDLE_MS);
    function back() {
      // Ikke midt i et søk eller en åpen dialog
      if (document.querySelector("dialog[open]")) return void (timer = setTimeout(back, IDLE_MS));
      navigate(KIOSK_HOME, { viewTransition: true });
    }
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(back, IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [enabled, pathname, navigate]);
}

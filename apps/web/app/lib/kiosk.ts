import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

/**
 * Kioskmodus for skjermen på Pi-en. Slås på med ?kiosk i adressen (som kioskskriptet åpner)
 * og av med ?kiosk=0, og huskes i nettleseren. I kioskmodus går undersidene tilbake til
 * oversikten etter en stund uten berøring, og musepekeren skjules.
 */
const KEY = "life-dashboard:kiosk";

/** Tilbake til oversikten etter så lang tid uten berøring på en underside. */
const IDLE_MS = 2 * 60_000;

export function useKiosk() {
  const { search } = useLocation();
  const [kiosk, setKiosk] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(search).get("kiosk");
    try {
      if (param === "0") localStorage.removeItem(KEY);
      else if (param !== null) localStorage.setItem(KEY, "1");
      setKiosk(localStorage.getItem(KEY) === "1");
    } catch {
      setKiosk(param !== null && param !== "0");
    }
  }, [search]);

  return kiosk;
}

/** Går tilbake til oversikten når ingen har rørt skjermen på en stund. */
export function useIdleReturn(enabled: boolean) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!enabled || pathname === "/") return;
    let timer = setTimeout(back, IDLE_MS);
    function back() {
      // Ikke midt i et søk eller en åpen dialog
      if (document.querySelector("dialog[open]")) return void (timer = setTimeout(back, IDLE_MS));
      navigate("/", { viewTransition: true });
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

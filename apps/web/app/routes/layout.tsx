import { Outlet, useLocation } from "react-router";
import { Clock } from "@/components/Clock";
import { Navbar } from "@/components/Navbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { homeDefaults } from "@/lib/tools.server";
import { KIOSK_HOME, useIdleReturn, useKiosk } from "@/lib/kiosk";

// Standardsted og -holdeplass fra .env, brukt når skjermen ikke har valgt noe selv
export function loader() {
  return homeDefaults();
}

export default function Layout() {
  const { pathname } = useLocation();
  const kiosk = useKiosk();
  useIdleReturn(kiosk);

  // Kjøkkenvisningen tegner sin egen klokke og meny, tilpasset touch
  if (pathname === KIOSK_HOME) return <Outlet />;

  // Stor klokke på oversikten (veggskjermen), mindre på de andre sidene
  const overview = pathname === "/";

  return (
    <div className="shell" data-overview={overview || undefined} data-kiosk={kiosk || undefined}>
      <header className="top">
        <Clock />
        <div className="top-actions">
          <Navbar kiosk={kiosk} />
          <ThemeToggle />
        </div>
      </header>
      <Outlet />
    </div>
  );
}

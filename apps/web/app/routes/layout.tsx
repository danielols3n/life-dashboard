import { Outlet, useLocation } from "react-router";
import { Clock } from "@/components/Clock";
import { Navbar } from "@/components/Navbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { homeDefaults } from "@/lib/tools.server";
import { useIdleReturn, useKiosk } from "@/lib/kiosk";

// Standardsted og -holdeplass fra .env, brukt når skjermen ikke har valgt noe selv
export function loader() {
  return homeDefaults();
}

export default function Layout() {
  // Oversikten fyller skjermen uten å rulle; de andre sidene ruller som vanlig
  const overview = useLocation().pathname === "/";
  const kiosk = useKiosk();
  useIdleReturn(kiosk);

  return (
    <div className="shell" data-overview={overview || undefined} data-kiosk={kiosk || undefined}>
      <header className="top">
        <Clock />
        <div className="top-actions">
          <Navbar />
          <ThemeToggle />
        </div>
      </header>
      <Outlet />
    </div>
  );
}

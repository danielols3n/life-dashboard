import { Link } from "react-router";
import type { CalendarResult, TransitResult, WasteResult, WeatherResult } from "@life/tools";
import { dataOf, useNow, useTool } from "@/lib/useTool";
import { useStopQuery, useWeatherQuery } from "@/lib/location";
import { dayKey, dayLabel, describeSymbol, mm, temp, windFrom } from "@/lib/format";
import { Clock } from "@/components/Clock";
import { Icon, type IconName } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WeatherIcon } from "@/components/WeatherIcon";
import { RainNow } from "@/components/widgets/RainNow";
import { LongForecast } from "@/components/widgets/LongForecast";
import { DepartureRow } from "@/components/widgets/TransitWidget";
import { EventRow, endsAt, groupByDay } from "@/components/widgets/CalendarWidget";

export const meta = () => [{ title: "Kjøkken · Life Dashboard" }];

/**
 * Kjøkkenskjermen (Pi med 10,1" touch, 800×1280 eller 1280×800).
 * Alt får plass uten å rulle, hvert kort er én stor trykkflate som åpner siden sin,
 * og størrelsene følger den korteste skjermsiden, så samme side passer begge veier.
 */
export default function Kitchen() {
  return (
    <main className="kitchen">
      <header className="k-top">
        <Clock />
      </header>
      <KitchenWeather />
      <KitchenDepartures />
      <KitchenCalendar />
      <KitchenWaste />
      <KitchenNav />
    </main>
  );
}

function Card({
  to,
  area,
  title,
  children,
}: {
  to: string;
  area: string;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link to={to} viewTransition className={`k-card k-${area}`}>
      <h2 className="k-title">
        <span>{title}</span>
        <Icon name="arrow" size={22} />
      </h2>
      {children}
    </Link>
  );
}

function Status({ loading, error }: { loading: string; error?: string | null }) {
  return error ? <p className="k-quiet">{error}</p> : <p className="k-quiet">{loading}</p>;
}

/* ---------- Vær ---------- */

function KitchenWeather() {
  const { query, label, pending } = useWeatherQuery(12);
  const state = useTool<WeatherResult>("hent_vaer", 10 * 60_000, query);
  const data = dataOf(state);
  const place = query && { lat: query.lat, lon: query.lon };
  const now = data?.hours[0];

  const next3 = data ? data.hours.slice(0, 3).reduce((sum, h) => sum + h.rainMm, 0) : 0;

  return (
    <Card to="/vaer" area="weather" title={label ? `Været i ${label}` : "Været"}>
      {!now && (
        <Status
          loading={pending?.message ?? "Henter varsel fra Yr …"}
          error={state.status === "error" ? state.message : pending?.kind === "error" ? pending.message : null}
        />
      )}
      {now && (
        <div className="k-now">
          <WeatherIcon symbol={now.symbol} size={120} />
          <span className="k-temp" data-sign={now.tempC < -0.5 ? "minus" : "plus"}>
            {temp(now.tempC)}
          </span>
          <span className="k-now-text">
            <strong>{describeSymbol(now.symbol)}</strong>
            <span>
              {next3 < 0.1 ? "Opphold neste tre timer" : `${mm(next3)} mm neste tre timer`}
            </span>
            <span className="k-quiet">
              Vind {Math.round(now.windMs)} m/s fra {windFrom(now.windFromDeg)}
            </span>
          </span>
        </div>
      )}
      {data && <RainNow query={place} />}
      {data && <LongForecast query={place} variant="compact" days={5} />}
    </Card>
  );
}

/* ---------- Avganger ---------- */

function KitchenDepartures() {
  const show = 6;
  const { query, pending } = useStopQuery(show + 2);
  const state = useTool<TransitResult>("neste_avganger", 30_000, query);
  const now = useNow(15_000);
  const data = dataOf(state);
  const upcoming = data && now ? data.departures.filter((d) => new Date(d.at).getTime() > now.getTime() - 30_000) : [];

  return (
    <Card to="/reise/avganger" area="transit" title={data ? data.stop : "Avganger"}>
      {!data && (
        <Status
          loading={pending?.message ?? "Henter avganger fra Entur …"}
          error={state.status === "error" ? state.message : null}
        />
      )}
      {data && now && upcoming.length === 0 && <p className="k-quiet">Ingen flere avganger i kveld.</p>}
      {now && upcoming.length > 0 && (
        <ol className="departures k-list">
          {upcoming.slice(0, show).map((d) => (
            <DepartureRow key={`${d.line}-${d.aimedAt}-${d.to}`} d={d} now={now} />
          ))}
        </ol>
      )}
    </Card>
  );
}

/* ---------- Kalender ---------- */

function KitchenCalendar() {
  const state = useTool<CalendarResult>("hent_kalender", 5 * 60_000, { days: 3, max: 10 });
  const now = useNow(60_000);
  const data = dataOf(state);
  const upcoming = data && now ? data.events.filter((e) => endsAt(e) > now.getTime()) : [];
  const groups = now ? groupByDay(upcoming, now) : [];

  return (
    <Card to="/kalender" area="calendar" title="Kalender">
      {!data && <Status loading="Henter kalenderen …" error={state.status === "error" ? state.message : null} />}
      {data && now && groups.length === 0 && <p className="k-quiet">Ingen avtaler de neste dagene.</p>}
      <div className="k-fade">
        {now &&
          groups.map(([key, events]) => (
            <div key={key} className="cal-day">
              <h3 className="cal-day-title">{dayLabel(key, now)}</h3>
              <ol className="cal-events">
                {events.map((e) => (
                  <EventRow key={e.id} e={e} now={now} />
                ))}
              </ol>
            </div>
          ))}
      </div>
    </Card>
  );
}

/* ---------- Tømming ---------- */

function KitchenWaste() {
  const state = useTool<WasteResult>("tommekalender", 60 * 60_000, { days: 45 });
  const now = useNow(60_000);
  const data = dataOf(state);
  const today = now ? dayKey(now) : null;
  const tomorrow = now ? dayKey(new Date(now.getTime() + 86_400_000)) : null;
  const next = data && today ? data.pickups.find((p) => p.date >= today) : undefined;
  const name = (id: string) => data?.types.find((t) => t.id === id)?.name ?? id;
  const urgent = next && (next.date === today || next.date === tomorrow);

  return (
    <Link to="/avfall" viewTransition className="k-card k-waste" data-urgent={urgent || undefined}>
      <span className="k-waste-label">
        {urgent ? (next!.date === today ? "Tømmes i dag" : "Sett ut i kveld") : "Neste tømming"}
      </span>
      {next && now ? (
        <span className="k-waste-what">
          {!urgent && <strong>{dayLabel(next.date, now)}</strong>}
          <span className="waste-types">
            {next.types.map((t) => (
              <span key={t} className="waste-chip" data-waste={t}>
                {name(t)}
              </span>
            ))}
          </span>
        </span>
      ) : (
        <span className="k-quiet">
          {state.status === "error" ? state.message : data ? "Ingen tømming de neste ukene" : "Henter …"}
        </span>
      )}
      <Icon name="arrow" size={22} />
    </Link>
  );
}

/* ---------- Meny ---------- */

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: "/vaer", label: "Vær", icon: "weather" },
  { to: "/reise", label: "Reise", icon: "travel" },
  { to: "/kalender", label: "Kalender", icon: "calendar" },
  { to: "/reise/planlegger", label: "Planlegg tur", icon: "search" },
];

function KitchenNav() {
  return (
    <nav className="k-nav" aria-label="Meny">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} viewTransition className="k-nav-link">
          <Icon name={n.icon} size={30} />
          <span>{n.label}</span>
        </Link>
      ))}
      <ThemeToggle />
    </nav>
  );
}

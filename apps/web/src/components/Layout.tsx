import { NavLink, Outlet } from "react-router";
import { getScanner, nativeTemporalResolutionMs, parseRrList } from "@app/core";
import { APP_NAME } from "../config";
import { useSession } from "../store/session";

const TABS = [
  { to: "/ecg", label: "ECG & Acquisition" },
  { to: "/injection", label: "Injection" },  
  { to: "/summary", label: "Résumé" },
];

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
      {children}
    </span>
  );
}

export function Layout() {
  const s = useSession();
  const scanner = getScanner(s.scannerId);
  const measured = parseRrList(s.rrText);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="font-extrabold tracking-tight">
            {APP_NAME} <span className="text-xs font-medium uppercase tracking-wider text-slate-400">· pédagogique</span>
          </div>
          <nav className="flex gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${
                    isActive ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
                  }`
                }
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="mx-auto flex max-w-5xl flex-wrap gap-1.5 px-4 pb-2">
          <Chip>{measured ? "R–R mesurés" : `${s.heartRate} bpm ±${s.variability}`}</Chip>
          <Chip>{s.rhythm === "regular" ? "Régulier" : "Irrégulier"}</Chip>
    
          <Chip>
            {scanner?.model ?? "Aucun scanner"} · {scanner ? (nativeTemporalResolutionMs(scanner) ?? "?") : "?"} ms
            {scanner?.rotationTime.value ? ` · rot. ${(scanner.rotationTime.value / 1000).toFixed(2).replace(".", ",")} s` : ""}
          </Chip>
          <Chip>{s.weightKg} kg</Chip>
          <Chip>{s.tubeVoltageKv} kV</Chip>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}
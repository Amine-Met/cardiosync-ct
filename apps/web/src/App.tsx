import { useState } from "react";
import {
  assessModes,
  evaluatePhase,
  nativeTemporalResolutionMs,
  parseRrList,
  phaseUncertainty,
  rrStatsFromList,
  rrStatsFromRange,
  scanners,
  type ModeStatus,
  type PhaseLevel,
} from "@app/core";
import { EcgChart } from "./components/EcgChart";

function Metric({ label, value, unit, hint }: { label: string; value: string; unit?: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="font-mono text-xl font-semibold">
        {value} <span className="text-xs font-normal text-slate-500">{unit}</span>
      </div>
      {hint && <div className="text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`flex-1 rounded-md px-2 py-1 text-sm font-semibold ${value === o.value ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const LEVEL_UI: Record<PhaseLevel, { icon: string; title: string; box: string }> = {
  candidate: { icon: "✓", title: "Fenêtre candidate", box: "border-green-300 bg-green-50" },
  caution: { icon: "!", title: "Candidate avec prudence", box: "border-amber-300 bg-amber-50" },
  review: { icon: "?", title: "Clinical review required", box: "border-red-300 bg-red-50" },
};

const MODE_BADGE: Record<ModeStatus, { text: string; cls: string }> = {
  candidate: { text: "candidat", cls: "bg-green-100 text-green-800" },
  caution: { text: "attention", cls: "bg-amber-100 text-amber-800" },
  review: { text: "revue clinique", cls: "bg-red-100 text-red-800" },
  available: { text: "disponible", cls: "bg-green-100 text-green-800" },
  "vendor-rule-required": { text: "règle constructeur requise", cls: "bg-amber-100 text-amber-800" },
  unavailable: { text: "non disponible", cls: "bg-slate-100 text-slate-500" },
};

const WINDOW_LABEL = { diastasis: "Diastasis", "end-systole": "Télésystole" } as const;

export default function App() {
  const [heartRate, setHeartRate] = useState(80);
  const [variability, setVariability] = useState(5);
  const [rrText, setRrText] = useState("");
  const [rhythm, setRhythm] = useState<"regular" | "irregular">("regular");
  const [phaseMode, setPhaseMode] = useState<"auto" | "manual">("auto");
  const [manualPhase, setManualPhase] = useState(40);
  const [scannerId, setScannerId] = useState(scanners[0]?.id ?? "");

  const scanner = scanners.find((s) => s.id === scannerId);
  const tr = scanner ? nativeTemporalResolutionMs(scanner) : null;

  const measured = parseRrList(rrText);
  const stats = measured ? rrStatsFromList(measured) : rrStatsFromRange(heartRate, variability);

  const ev = evaluatePhase({
    stats,
    irregular: rhythm === "irregular",
    temporalResolutionMs: tr,
    manualPhasePercent: phaseMode === "manual" ? manualPhase : null,
  });
  const uncertainty = phaseUncertainty(Math.min(100, ev.phasePercent), stats);
  const modes = scanner ? assessModes(scanner, ev) : [];
  const ui = LEVEL_UI[ev.level];

  const candidates = [
    {
      window: ev.primary.window,
      label: WINDOW_LABEL[ev.primary.kind],
      tone: ev.level === "candidate" ? ("good" as const) : ("caution" as const),
    },
    { window: ev.alternative.window, label: WINDOW_LABEL[ev.alternative.kind], tone: "caution" as const },
  ];

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8">
      <div className="mx-auto max-w-5xl space-y-4">
        <h1 className="text-2xl font-bold">ECG &amp; Acquisition</h1>

        <section className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-slate-600">
            <span className="flex justify-between">
              Fréquence cardiaque <b className="font-mono text-slate-900">{heartRate} bpm</b>
            </span>
            <input type="range" min={40} max={120} value={heartRate} disabled={!!measured}
              onChange={(e) => setHeartRate(Number(e.target.value))} />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-600">
            <span className="flex justify-between">
              Variabilité min/max <b className="font-mono text-slate-900">±{variability} bpm</b>
            </span>
            <input type="range" min={0} max={25} value={variability} disabled={!!measured}
              onChange={(e) => setVariability(Number(e.target.value))} />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-600">
            R–R mesurés (ms, optionnel)
            <input type="text" value={rrText} placeholder="ex. 760, 745, 790, 735"
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900"
              onChange={(e) => setRrText(e.target.value)} />
            {rrText && !measured && <span className="text-xs text-red-600">Saisie invalide : au moins 2 valeurs entre 250 et 2500 ms.</span>}
          </label>

          <div className="grid gap-1 text-sm font-medium text-slate-600">
            Rythme
            <Segmented value={rhythm} onChange={setRhythm}
              options={[{ value: "regular", label: "Régulier" }, { value: "irregular", label: "Irrégulier" }]} />
          </div>

          <div className="grid gap-1 text-sm font-medium text-slate-600">
            <span className="flex justify-between">
              Phase <b className="font-mono text-slate-900">{Math.round(ev.phasePercent)} % · {Math.round(ev.centerMs)} ms</b>
            </span>
            <Segmented value={phaseMode} onChange={setPhaseMode}
              options={[{ value: "auto", label: "Candidat" }, { value: "manual", label: "Manuelle" }]} />
            <input type="range" min={0} max={99} aria-label="Phase en % du R–R"
              value={Math.round(ev.phasePercent)}
              onChange={(e) => { setManualPhase(Number(e.target.value)); setPhaseMode("manual"); }} />
          </div>

          <label className="grid gap-1 text-sm font-medium text-slate-600">
            Scanner
            <select className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900"
              value={scannerId} onChange={(e) => setScannerId(e.target.value)}>
              {scanners.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.model} · {nativeTemporalResolutionMs(s) ?? "?"} ms
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <EcgChart
            rrMs={stats.meanRrMs}
            minRrMs={stats.minRrMs}
            maxRrMs={stats.maxRrMs}
            phasePercent={Math.min(100, ev.phasePercent)}
            phaseUncertainty={uncertainty}
            temporalResolutionMs={tr}
            scannerLabel={scanner?.model ?? ""}
            candidates={candidates}
          />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="R–R moyen" value={String(Math.round(stats.meanRrMs))} unit="ms" hint={`${Math.round(stats.meanHeartRate)} bpm`} />
            <Metric label="Plage R–R" value={`${Math.round(stats.minRrMs)}–${Math.round(stats.maxRrMs)}`} unit="ms"
              hint={stats.source === "measured" ? "depuis les R–R mesurés" : "depuis la variabilité en bpm"} />
            <Metric label="Δ battement à battement"
              value={stats.maxBeatToBeatMs === null ? "—" : String(Math.round(stats.maxBeatToBeatMs))} unit="ms"
              hint={stats.maxBeatToBeatMs === null ? "saisir les R–R pour l'obtenir" : "max |R–R(n) − R–R(n−1)|"} />
            <Metric label="Padding géométrique" value={`±${ev.paddingMs}`} unit="ms" hint="hypothèse : la phase suit le R–R" />
          </div>
        </section>

        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Évaluation des modes d'acquisition</h2>
            <span className="rounded border border-amber-400 px-2 py-0.5 font-mono text-xs text-amber-700">{ev.ruleset}</span>
          </div>

          <div className={`flex gap-3 rounded-xl border p-3 ${ui.box}`} role="status">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white font-bold">{ui.icon}</span>
            <div>
              <b className="block text-sm">{ui.title}</b>
              <ul className="text-sm text-slate-600">
                {ev.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>
          </div>

          <ul className="space-y-2">
            {modes.map((m) => (
              <li key={m.mode} className="flex gap-3 rounded-xl border border-slate-200 p-3">
                <span className={`h-fit whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${MODE_BADGE[m.status].cls}`}>
                  {MODE_BADGE[m.status].text}
                </span>
                <div>
                  <b className="block text-sm">{m.label}</b>
                  <p className="text-sm text-slate-500">{m.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-sm text-slate-500">
            Usage pédagogique : règles de démonstration, non validées cliniquement.
            {scanner?.nativeTemporalResolution.status !== "verified" && " Donnée scanner à vérifier."}
          </p>
        </section>
      </div>
    </main>
  );
}
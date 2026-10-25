import { useState } from "react";
import {
  nativeTemporalResolutionMs,
  parseRrList,
  phaseToMs,
  phaseUncertainty,
  rrStatsFromList,
  rrStatsFromRange,
  scanners,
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

export default function App() {
  const [heartRate, setHeartRate] = useState(80);
  const [variability, setVariability] = useState(5);
  const [rrText, setRrText] = useState("");
  const [phase, setPhase] = useState(40);
  const [scannerId, setScannerId] = useState(scanners[0]?.id ?? "");

  const scanner = scanners.find((s) => s.id === scannerId);
  const tr = scanner ? nativeTemporalResolutionMs(scanner) : null;

  const measured = parseRrList(rrText);
  const stats = measured ? rrStatsFromList(measured) : rrStatsFromRange(heartRate, variability);
  const rr = stats.meanRrMs;
  const centerMs = phaseToMs(phase, rr);
  const uncertainty = phaseUncertainty(phase, stats);
  const halfSpread = (uncertainty.endMs - uncertainty.startMs) / 2;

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

          <label className="grid gap-1 text-sm font-medium text-slate-600">
            <span className="flex justify-between">
              Phase <b className="font-mono text-slate-900">{phase} % · {Math.round(centerMs)} ms</b>
            </span>
            <input type="range" min={0} max={99} value={phase}
              onChange={(e) => setPhase(Number(e.target.value))} />
          </label>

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
            rrMs={rr}
            minRrMs={stats.minRrMs}
            maxRrMs={stats.maxRrMs}
            phasePercent={phase}
            phaseUncertainty={uncertainty}
            temporalResolutionMs={tr}
            scannerLabel={scanner?.model ?? ""}
          />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="R–R moyen" value={String(Math.round(rr))} unit="ms" hint={`${Math.round(stats.meanHeartRate)} bpm`} />
            <Metric label="Plage R–R" value={`${Math.round(stats.minRrMs)}–${Math.round(stats.maxRrMs)}`} unit="ms"
              hint={stats.source === "measured" ? "depuis les R–R mesurés" : "depuis la variabilité en bpm"} />
            <Metric label="Δ battement à battement"
              value={stats.maxBeatToBeatMs === null ? "—" : String(Math.round(stats.maxBeatToBeatMs))} unit="ms"
              hint={stats.maxBeatToBeatMs === null ? "saisir les R–R pour l'obtenir" : "max |R–R(n) − R–R(n−1)|"} />
            <Metric label="Incertitude de position" value={`±${Math.round(halfSpread)}`} unit="ms" hint="hypothèse : la phase suit le R–R" />
          </div>
          <p className="text-sm text-slate-500">
            Usage pédagogique : les limites des phases sont illustratives.
            {scanner?.nativeTemporalResolution.status !== "verified" && " Donnée scanner à vérifier."}
          </p>
        </section>
      </div>
    </main>
  );
}
import { useState } from "react";
import { nativeTemporalResolutionMs, phaseToMs, rrIntervalMs, scanners } from "@app/core";
import { EcgChart } from "./components/EcgChart";

export default function App() {
  const [heartRate, setHeartRate] = useState(80);
  const [phase, setPhase] = useState(40);
  const [scannerId, setScannerId] = useState(scanners[0]?.id ?? "");

  const scanner = scanners.find((s) => s.id === scannerId);
  const rr = rrIntervalMs(heartRate);
  const tr = scanner ? nativeTemporalResolutionMs(scanner) : null;
  const centerMs = phaseToMs(phase, rr);

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8">
      <div className="mx-auto max-w-5xl space-y-4">
        <h1 className="text-2xl font-bold">ECG &amp; Acquisition</h1>

        <section className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-slate-600">
            <span className="flex justify-between">
              Fréquence cardiaque <b className="font-mono text-slate-900">{heartRate} bpm</b>
            </span>
            <input
              type="range" min={40} max={120} value={heartRate}
              onChange={(e) => setHeartRate(Number(e.target.value))}
            />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-600">
            <span className="flex justify-between">
              Phase <b className="font-mono text-slate-900">{phase} % · {Math.round(centerMs)} ms</b>
            </span>
            <input
              type="range" min={0} max={99} value={phase}
              onChange={(e) => setPhase(Number(e.target.value))}
            />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-600">
            Scanner
            <select
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900"
              value={scannerId}
              onChange={(e) => setScannerId(e.target.value)}
            >
              {scanners.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.model} · {nativeTemporalResolutionMs(s) ?? "?"} ms
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <EcgChart
            rrMs={rr}
            phasePercent={phase}
            temporalResolutionMs={tr}
            scannerLabel={scanner?.model ?? ""}
          />
          <p className="mt-3 text-sm text-slate-500">
            R–R {Math.round(rr)} ms · Usage pédagogique : les limites des phases sont illustratives.
            {scanner?.nativeTemporalResolution.status !== "verified" && " Donnée scanner à vérifier."}
          </p>
        </section>
      </div>
    </main>
  );
}
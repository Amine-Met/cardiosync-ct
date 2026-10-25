import { phaseToMs, reconstructionWindow, rrIntervalMs } from "@app/core";

export default function App() {
  const hr = 80;
  const rr = rrIntervalMs(hr);
  const center = phaseToMs(40, rr);
  const force = reconstructionWindow(center, 66);

  return (
    <main className="min-h-screen bg-slate-100 p-8 font-sans text-slate-900">
      <h1 className="text-2xl font-bold">Moteur connecté</h1>
      <p className="mt-2">FC {hr} bpm → R–R {rr} ms → phase 40 % = {center} ms</p>
      <p>Empreinte 66 ms : {force.startMs}–{force.endMs} ms</p>
    </main>
  );
}
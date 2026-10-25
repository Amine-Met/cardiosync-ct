import {
  bolusTracking,
  computeInjection,
  enhancementCurve,
  getScanner,
  injectionChecks,
  type CheckLevel,
  type TubeVoltageKv,
} from "@app/core";
import { InjectionChart } from "../components/InjectionChart";
import { Card, fmt, Metric, Segmented, Slider } from "../components/ui";
import { useSession } from "../store/session";

const CONCENTRATIONS = [300, 320, 350, 370, 400];
const KVS: TubeVoltageKv[] = [70, 80, 100, 120];

const CHECK_UI: Record<CheckLevel, { icon: string; box: string }> = {
  ok: { icon: "✓", box: "border-green-300 bg-green-50" },
  info: { icon: "i", box: "border-slate-200 bg-slate-50" },
  caution: { icon: "!", box: "border-amber-300 bg-amber-50" },
  review: { icon: "?", box: "border-red-300 bg-red-50" },
  blocking: { icon: "✕", box: "border-red-400 bg-red-50" },
};

export function InjectionPage() {
  const s = useSession();
  const { update } = s;
  const scanner = getScanner(s.scannerId);

  const inj = computeInjection({
    concentrationMgIPerMl: s.concentration,
    flowRateMlPerS: s.flowRate,
    volumeMl: s.volumeMl,
    flushVolumeMl: s.flushMl,
    weightKg: s.weightKg,
  });

  const durationS = Math.ceil(Math.max(60, s.arrivalS + inj.injectionDurationS + s.delayS + s.scanDurationS + 20) / 5) * 5;
  const paramsFor = (kv: TubeVoltageKv) => ({
    idrGIPerS: inj.iodineDeliveryRateGIPerS,
    injectionDurationS: inj.injectionDurationS,
    tubeVoltageKv: kv,
    weightKg: s.weightKg,
    arrivalTimeS: s.arrivalS,
  });

  const curve = enhancementCurve(paramsFor(s.tubeVoltageKv), durationS);
  const timeline = bolusTracking(curve, s.thresholdHu, s.delayS, s.scanDurationS);
  const kvPeaks = KVS.map((kv) => ({
    kv,
    peak: kv === s.tubeVoltageKv ? timeline.peakHu : Math.max(...enhancementCurve(paramsFor(kv), durationS).map((p) => p.hu)),
  }));
  const maxPeak = Math.max(...kvPeaks.map((k) => k.peak), s.referenceHu ?? 0) * 1.1;

  const checks = injectionChecks({
    flowRateMlPerS: s.flowRate,
    declaredMaxRateMlPerS: s.maxRateMlS,
    contrastReactionHistory: s.contrastReaction,
    timeline,
    arrivalTimeS: s.arrivalS,
    injectionDurationS: inj.injectionDurationS,
  });

  return (
    <>
      <h1 className="text-2xl font-bold">Injection iodée</h1>

      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* ---------- Réglages ---------- */}
        <Card className="grid gap-4">
          <h2 className="font-bold">Patient</h2>
          <Slider label="Poids" display={`${s.weightKg} kg`} value={s.weightKg} min={40} max={160}
            onChange={(weightKg) => update({ weightKg })} />
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm font-medium text-slate-600">
              Accès veineux
              <select className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900" value={s.ivGauge}
                onChange={(e) => update({ ivGauge: e.target.value as "18" | "20" | "22" })}>
                <option value="18">18 G</option>
                <option value="20">20 G</option>
                <option value="22">22 G</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium text-slate-600">
              Débit max (mL/s)
              <input type="number" min={0.5} max={10} step={0.5} placeholder="cathéter"
                className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900"
                value={s.maxRateMlS ?? ""}
                onChange={(e) => update({ maxRateMlS: e.target.value === "" ? null : Number(e.target.value) })} />
            </label>
          </div>
          <div className="grid gap-1 text-sm font-medium text-slate-600">
            Antécédent de réaction au contraste
            <Segmented value={s.contrastReaction ? "yes" : "no"} onChange={(v) => update({ contrastReaction: v === "yes" })}
              options={[{ value: "no", label: "Non" }, { value: "yes", label: "Oui" }]} />
          </div>

          <h2 className="mt-2 font-bold">Scanner · {scanner?.model}</h2>
          <div className="grid gap-1 text-sm font-medium text-slate-600">
            Tension du tube
            <Segmented value={String(s.tubeVoltageKv)} onChange={(v) => update({ tubeVoltageKv: Number(v) as TubeVoltageKv })}
              options={KVS.map((kv) => ({ value: String(kv), label: `${kv} kV` }))} />
          </div>
          <Slider label="Durée d'acquisition" display={`${fmt(s.scanDurationS, 1)} s`} value={s.scanDurationS}
            min={0.2} max={12} step={0.1} onChange={(scanDurationS) => update({ scanDurationS })} />

          <h2 className="mt-2 font-bold">Produit &amp; injecteur</h2>
          <label className="grid gap-1 text-sm font-medium text-slate-600">
            Concentration (mgI/mL)
            <select className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900" value={s.concentration}
              onChange={(e) => update({ concentration: Number(e.target.value) })}>
              {CONCENTRATIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <Slider label="Débit" display={`${fmt(s.flowRate, 1)} mL/s`} value={s.flowRate} min={2} max={7} step={0.1}
            onChange={(flowRate) => update({ flowRate })} />
          <Slider label="Volume" display={`${s.volumeMl} mL`} value={s.volumeMl} min={20} max={120}
            onChange={(volumeMl) => update({ volumeMl })} />
          <Slider label="Rinçage NaCl" display={`${s.flushMl} mL`} value={s.flushMl} min={0} max={80} step={5}
            onChange={(flushMl) => update({ flushMl })} />

          <h2 className="mt-2 font-bold">Synchronisation</h2>
          <Slider label="Seuil bolus tracking" display={`${s.thresholdHu} HU`} value={s.thresholdHu} min={80} max={250} step={5}
            onChange={(thresholdHu) => update({ thresholdHu })} />
          <Slider label="Délai après le seuil" display={`${fmt(s.delayS, 1)} s`} value={s.delayS} min={2} max={15} step={0.5}
            onChange={(delayS) => update({ delayS })} />
          <Slider label="Arrivée du bolus (hypothèse)" display={`${fmt(s.arrivalS, 1)} s`} value={s.arrivalS} min={8} max={30} step={0.5}
            onChange={(arrivalS) => update({ arrivalS })} />
        </Card>

        {/* ---------- Résultats ---------- */}
        <div className="grid min-w-0 gap-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="IDR" value={fmt(inj.iodineDeliveryRateGIPerS, 2)} unit="gI/s" hint={`${s.concentration} × ${fmt(s.flowRate, 1)} / 1000`} />
            <Metric label="Charge iodée (TIL)" value={fmt(inj.totalIodineLoadGI, 1)} unit="gI" hint={`${s.concentration} × ${s.volumeMl} / 1000`} />
            <Metric label="Iode / kg" value={fmt(inj.iodinePerKgGI, 2)} unit="gI/kg" hint={`${s.weightKg} kg`} />
            <Metric label="Durée d'injection" value={fmt(inj.injectionDurationS, 1)} unit="s" hint={`${s.volumeMl} / ${fmt(s.flowRate, 1)}`} />
          </div>

          <Card className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Chronologie injection · rehaussement · acquisition</h2>
              <span className="rounded border border-sky-400 px-2 py-0.5 font-mono text-xs text-sky-700">ILLUS · non prédictive</span>
            </div>
            <InjectionChart
              curve={curve}
              timeline={timeline}
              injectionDurationS={inj.injectionDurationS}
              flushDurationS={inj.flushDurationS}
              thresholdHu={s.thresholdHu}
              arrivalS={s.arrivalS}
              durationS={durationS}
            />
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">kV et atténuation iodée</h2>
                <span className="rounded border border-sky-400 px-2 py-0.5 font-mono text-xs text-sky-700">ILLUS</span>
              </div>
              <div className="relative space-y-2">
                {kvPeaks.map(({ kv, peak }) => (
                  <div key={kv} className="flex items-center gap-2">
                    <span className={`w-14 font-mono text-sm ${kv === s.tubeVoltageKv ? "font-bold" : ""}`}>{kv} kV</span>
                    <div className="relative h-5 flex-1 rounded bg-slate-100">
                      <div className={`h-5 rounded ${kv === s.tubeVoltageKv ? "bg-teal-700" : "bg-slate-300"}`}
                        style={{ width: `${(peak / maxPeak) * 100}%` }} />
                      {s.referenceHu !== null && (
                        <div className="absolute inset-y-[-3px] w-0.5 bg-green-600" style={{ left: `${(s.referenceHu / maxPeak) * 100}%` }} />
                      )}
                    </div>
                    <span className="w-16 text-right font-mono text-sm">{fmt(peak)} HU</span>
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                Repère personnel (HU)
                <input type="number" min={100} max={800} step={10} placeholder="aucun"
                  className="w-24 rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-900"
                  value={s.referenceHu ?? ""}
                  onChange={(e) => update({ referenceHu: e.target.value === "" ? null : Number(e.target.value) })} />
              </label>
              <p className="text-xs text-slate-500">
                Même injection, pic modélisé avec des facteurs d'atténuation relatifs illustratifs.
                Aucune réduction de volume n'est déduite automatiquement.
              </p>
            </Card>

            <Card className="space-y-2">
              <h2 className="font-bold">Contrôles de sécurité</h2>
              {checks.map((c) => (
                <div key={c.id} className={`flex gap-3 rounded-xl border p-3 ${CHECK_UI[c.level].box}`}>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-sm font-bold">{CHECK_UI[c.level].icon}</span>
                  <div>
                    <b className="block text-sm">{c.title}</b>
                    <span className="text-sm text-slate-600">{c.detail}</span>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
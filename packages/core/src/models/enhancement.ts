/*
 * Niveau de preuve : ILLUS.
 * Courbe pédagogique de rehaussement aortique : entrée rectangulaire (injection)
 * convoluée par une fonction gamma-variate. Ce n'est PAS une prédiction individuelle :
 * le rehaussement réel dépend notamment du débit cardiaque du patient.
 */

export const ENHANCEMENT_STEP_S = 0.25;

/** Facteurs relatifs d'atténuation de l'iode : illustratifs, non validés. */
export const ILLUSTRATIVE_KV_FACTOR = { 70: 1.75, 80: 1.55, 100: 1.25, 120: 1.0 } as const;
export type TubeVoltageKv = keyof typeof ILLUSTRATIVE_KV_FACTOR;

export interface EnhancementParams {
  idrGIPerS: number;
  injectionDurationS: number;
  tubeVoltageKv: TubeVoltageKv;
  weightKg: number;
  /** HYP : temps d'arrivée du bolus dans l'aorte (un test bolus le mesurerait). */
  arrivalTimeS: number;
  baselineHu?: number;
}

export interface EnhancementPoint {
  tS: number;
  hu: number;
}

const gammaVariate = (t: number): number => (t <= 0 ? 0 : (t / 7) ** 3 * Math.exp(3 * (1 - t / 7)));

const H_INTEGRAL = (() => {
  let s = 0;
  for (let t = 0; t < 80; t += ENHANCEMENT_STEP_S) s += gammaVariate(t) * ENHANCEMENT_STEP_S;
  return s;
})();

/** Calibrage illustratif : IDR 1,6 gI/s à 120 kV, 75 kg → plateau d'environ +330 HU. */
const GAIN = 330 / (1.6 * H_INTEGRAL);

export function enhancementCurve(p: EnhancementParams, durationS = 60): EnhancementPoint[] {
  for (const [name, v] of Object.entries({ idr: p.idrGIPerS, inj: p.injectionDurationS, w: p.weightKg })) {
    if (!Number.isFinite(v) || v <= 0) throw new RangeError(`${name} invalide (reçu : ${v})`);
  }
  const k = ILLUSTRATIVE_KV_FACTOR[p.tubeVoltageKv] * (75 / p.weightKg) ** 0.8;
  const baseline = p.baselineHu ?? 40;
  const points: EnhancementPoint[] = [];

  for (let t = 0; t <= durationS; t += ENHANCEMENT_STEP_S) {
    let s = 0;
    for (let u = 0; u <= Math.min(t, p.injectionDurationS); u += ENHANCEMENT_STEP_S) {
      s += gammaVariate(t - u - p.arrivalTimeS) * ENHANCEMENT_STEP_S;
    }
    points.push({ tS: t, hu: baseline + GAIN * p.idrGIPerS * k * s });
  }
  return points;
}

export interface BolusTimeline {
  triggerS: number | null;
  scanStartS: number | null;
  scanEndS: number | null;
  huAtStart: number | null;
  huAtEnd: number | null;
  peakHu: number;
  peakS: number;
}

/** Bolus tracking : premier passage du seuil, puis délai, puis durée d'acquisition. */
export function bolusTracking(
  curve: readonly EnhancementPoint[],
  thresholdHu: number,
  delayS: number,
  scanDurationS: number,
): BolusTimeline {
  if (curve.length === 0) throw new RangeError("Courbe vide");
  const peak = curve.reduce((a, b) => (b.hu > a.hu ? b : a));
  const trigger = curve.find((pt) => pt.hu >= thresholdHu);
  if (!trigger) {
    return { triggerS: null, scanStartS: null, scanEndS: null, huAtStart: null, huAtEnd: null, peakHu: peak.hu, peakS: peak.tS };
  }
  const huAt = (t: number) => curve[Math.round(t / ENHANCEMENT_STEP_S)]?.hu ?? null;
  const scanStartS = trigger.tS + delayS;
  const scanEndS = scanStartS + scanDurationS;
  return {
    triggerS: trigger.tS,
    scanStartS,
    scanEndS,
    huAtStart: huAt(scanStartS),
    huAtEnd: huAt(scanEndS),
    peakHu: peak.hu,
    peakS: peak.tS,
  };
}
/** Niveau de preuve : CALC (formules exactes). */

export interface InjectionParams {
  concentrationMgIPerMl: number;
  flowRateMlPerS: number;
  volumeMl: number;
  flushVolumeMl: number;
  weightKg: number;
}

export interface InjectionResults {
  /** IDR (gI/s) = concentration (mgI/mL) × débit (mL/s) / 1000 */
  iodineDeliveryRateGIPerS: number;
  /** TIL (gI) = concentration (mgI/mL) × volume (mL) / 1000 */
  totalIodineLoadGI: number;
  /** Durée (s) = volume (mL) / débit (mL/s) */
  injectionDurationS: number;
  iodinePerKgGI: number;
  flushDurationS: number;
}

function assertPositive(value: number, name: string, allowZero = false): void {
  const ok = Number.isFinite(value) && (allowZero ? value >= 0 : value > 0);
  if (!ok) throw new RangeError(`${name} invalide (reçu : ${value})`);
}

export function computeInjection(p: InjectionParams): InjectionResults {
  assertPositive(p.concentrationMgIPerMl, "concentrationMgIPerMl");
  assertPositive(p.flowRateMlPerS, "flowRateMlPerS");
  assertPositive(p.volumeMl, "volumeMl");
  assertPositive(p.flushVolumeMl, "flushVolumeMl", true);
  assertPositive(p.weightKg, "weightKg");

  const totalIodineLoadGI = (p.concentrationMgIPerMl * p.volumeMl) / 1000;
  return {
    iodineDeliveryRateGIPerS: (p.concentrationMgIPerMl * p.flowRateMlPerS) / 1000,
    totalIodineLoadGI,
    injectionDurationS: p.volumeMl / p.flowRateMlPerS,
    iodinePerKgGI: totalIodineLoadGI / p.weightKg,
    flushDurationS: p.flushVolumeMl / p.flowRateMlPerS,
  };
}
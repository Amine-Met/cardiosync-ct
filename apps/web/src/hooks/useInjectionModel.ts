import {
  bolusTracking,
  computeInjection,
  enhancementCurve,
  injectionChecks,
  type TubeVoltageKv,
} from "@app/core";
import { useSession } from "../store/session";

export const KVS: TubeVoltageKv[] = [70, 80, 100, 120];

/** Tous les calculs du module Injection, à partir de la session. */
export function useInjectionModel() {
  const s = useSession();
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
  const checks = injectionChecks({
    flowRateMlPerS: s.flowRate,
    declaredMaxRateMlPerS: s.maxRateMlS,
    contrastReactionHistory: s.contrastReaction,
    timeline,
    arrivalTimeS: s.arrivalS,
    injectionDurationS: inj.injectionDurationS,
  });
  return { inj, durationS, curve, timeline, kvPeaks, checks };
}
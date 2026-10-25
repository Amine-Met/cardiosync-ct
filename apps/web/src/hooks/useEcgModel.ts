import {
  assessModes,
  evaluatePhase,
  getScanner,
  nativeTemporalResolutionMs,
  parseRrList,
  phaseUncertainty,
  rrStatsFromList,
  rrStatsFromRange,
} from "@app/core";
import { useSession } from "../store/session";

/** Tous les calculs du module ECG, à partir de la session. */
export function useEcgModel() {
  const s = useSession();
  const scanner = getScanner(s.scannerId);
  const tr = scanner ? nativeTemporalResolutionMs(scanner) : null;
  const measured = parseRrList(s.rrText);
  const stats = measured ? rrStatsFromList(measured) : rrStatsFromRange(s.heartRate, s.variability);
  const ev = evaluatePhase({
    stats,
    irregular: s.rhythm === "irregular",
    temporalResolutionMs: tr,
    manualPhasePercent: s.phaseMode === "manual" ? s.manualPhase : null,
  });
  const uncertainty = phaseUncertainty(Math.min(100, ev.phasePercent), stats);
  const modes = scanner ? assessModes(scanner, ev) : [];
  return { scanner, tr, measured, stats, ev, uncertainty, modes };
}
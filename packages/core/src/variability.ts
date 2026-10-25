import { phaseToMs, rrIntervalMs, type TimeWindow } from "./cardiac";

export interface RrStats {
  meanRrMs: number;
  minRrMs: number;
  maxRrMs: number;
  meanHeartRate: number;
  /** Plus grand écart entre deux R–R consécutifs ; null si les R–R n'ont pas été mesurés. */
  maxBeatToBeatMs: number | null;
  source: "range" | "measured";
}

/** CALC : plage R–R à partir d'une FC moyenne et d'une variabilité min/max en bpm. */
export function rrStatsFromRange(heartRateBpm: number, variabilityBpm: number): RrStats {
  if (!Number.isFinite(variabilityBpm) || variabilityBpm < 0) {
    throw new RangeError(`variabilityBpm doit être positif ou nul (reçu : ${variabilityBpm})`);
  }
  if (heartRateBpm - variabilityBpm <= 0) {
    throw new RangeError("La variabilité doit être inférieure à la fréquence cardiaque");
  }
  return {
    meanRrMs: rrIntervalMs(heartRateBpm),
    minRrMs: rrIntervalMs(heartRateBpm + variabilityBpm),
    maxRrMs: rrIntervalMs(heartRateBpm - variabilityBpm),
    meanHeartRate: heartRateBpm,
    maxBeatToBeatMs: null,
    source: "range",
  };
}

/** CALC : statistiques à partir d'intervalles R–R mesurés successifs. */
export function rrStatsFromList(rrList: readonly number[]): RrStats {
  if (rrList.length < 2) throw new RangeError("Il faut au moins deux intervalles R–R");
  const mean = rrList.reduce((a, b) => a + b, 0) / rrList.length;
  let maxB2b = 0;
  for (let i = 1; i < rrList.length; i++) {
    maxB2b = Math.max(maxB2b, Math.abs(rrList[i]! - rrList[i - 1]!));
  }
  return {
    meanRrMs: mean,
    minRrMs: Math.min(...rrList),
    maxRrMs: Math.max(...rrList),
    meanHeartRate: 60_000 / mean,
    maxBeatToBeatMs: maxB2b,
    source: "measured",
  };
}

/**
 * HYP : si la phase est définie en % du R–R, sa position absolue varie
 * avec la durée du battement. Renvoie la plage de position possible.
 */
export function phaseUncertainty(phasePercent: number, stats: RrStats): TimeWindow {
  return {
    startMs: phaseToMs(phasePercent, stats.minRrMs),
    endMs: phaseToMs(phasePercent, stats.maxRrMs),
  };
}

/** Lit une saisie du type « 760, 745; 790 735 ». Renvoie null si la saisie est vide ou invalide. */
export function parseRrList(text: string): number[] | null {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (parts.length < 2) return null;
  const values = parts.map(Number);
  const valid = values.every((v) => Number.isFinite(v) && v >= 250 && v <= 2500);
  return valid ? values : null;
}
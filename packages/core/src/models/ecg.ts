import type { TimeWindow } from "../cardiac";

/*
 * Niveau de preuve : ILLUS.
 * Représentation pédagogique : les limites des phases ne se déterminent
 * pas précisément à partir d'un ECG simplifié.
 */

/** Durée illustrative de la systole électromécanique (forme de Bazett). */
export function illustrativeQtMs(rrMs: number): number {
  if (!Number.isFinite(rrMs) || rrMs <= 0) {
    throw new RangeError(`rrMs doit être un nombre fini strictement positif (reçu : ${rrMs})`);
  }
  return 400 * Math.sqrt(rrMs / 1000);
}

export interface CardiacPhases {
  systole: TimeWindow;
  endSystole: TimeWindow;
  diastole: TimeWindow;
}

/** Limites pédagogiques des phases, en ms après l'onde R. */
export function illustrativePhases(rrMs: number): CardiacPhases {
  const qt = illustrativeQtMs(rrMs);
  return {
    systole: { startMs: 0, endMs: qt - 60 },
    endSystole: { startMs: qt - 60, endMs: qt + 40 },
    diastole: { startMs: qt + 40, endMs: rrMs },
  };
}

const gauss = (x: number, mu: number, sigma: number): number =>
  Math.exp(-0.5 * ((x - mu) / sigma) ** 2);

/** Un battement synthétique ; tMs est mesuré depuis son onde R. */
function beat(tMs: number, rrMs: number): number {
  const qt = illustrativeQtMs(rrMs);
  return (
    0.13 * gauss(tMs, -165, 22) - // P
    0.12 * gauss(tMs, -28, 8) +   // Q
    1.0 * gauss(tMs, 0, 9) -      // R
    0.24 * gauss(tMs, 26, 9) +    // S
    0.06 * gauss(tMs, qt - 190, 40) + // segment ST
    0.3 * gauss(tMs, qt - 105, 46)    // T
  );
}

export interface EcgPoint {
  tMs: number;
  amplitude: number;
}

/** Deux battements (R à 0 ms, R′ à rrMs), échantillonnés de fromMs à toMs. */
export function illustrativeEcg(rrMs: number, fromMs: number, toMs: number, stepMs = 2): EcgPoint[] {
  const points: EcgPoint[] = [];
  for (let t = fromMs; t <= toMs; t += stepMs) {
    points.push({ tMs: t, amplitude: beat(t, rrMs) + beat(t - rrMs, rrMs) });
  }
  return points;
}
/**
 * Calculs cardiaques de base.
 * Niveau de preuve : CALC (calculs mathématiques exacts).
 */

export interface TimeWindow {
  startMs: number;
  endMs: number;
}

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} doit être un nombre fini strictement positif (reçu : ${value})`);
  }
}

/** Intervalle R–R en ms : 60 000 / FC. */
export function rrIntervalMs(heartRateBpm: number): number {
  assertPositiveFinite(heartRateBpm, "heartRateBpm");
  return 60_000 / heartRateBpm;
}

/** Position d'une phase (% du R–R) en ms après l'onde R. */
export function phaseToMs(phasePercent: number, rrMs: number): number {
  if (!Number.isFinite(phasePercent) || phasePercent < 0 || phasePercent > 100) {
    throw new RangeError(`phasePercent doit être compris entre 0 et 100 (reçu : ${phasePercent})`);
  }
  assertPositiveFinite(rrMs, "rrMs");
  return (phasePercent / 100) * rrMs;
}

/**
 * Empreinte temporelle simplifiée, centrée sur la phase.
 * Modèle de la durée de contribution à la reconstruction,
 * pas des limites réelles d'exposition aux rayons X.
 */
export function reconstructionWindow(centerMs: number, temporalResolutionMs: number): TimeWindow {
  if (!Number.isFinite(centerMs) || centerMs < 0) {
    throw new RangeError(`centerMs doit être un nombre fini positif ou nul (reçu : ${centerMs})`);
  }
  assertPositiveFinite(temporalResolutionMs, "temporalResolutionMs");
  const half = temporalResolutionMs / 2;
  return { startMs: centerMs - half, endMs: centerMs + half };
}
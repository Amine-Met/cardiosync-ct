import type { TimeWindow } from "../cardiac";
import { illustrativeQtMs } from "../models/ecg";
import type { RrStats } from "../variability";

/** Version des règles : affichée dans l'app à côté de chaque proposition. */
export const RULESET_VERSION = "DEMO-RULES v0.1, non validées cliniquement";

export type WindowKind = "diastasis" | "end-systole";
export type PhaseLevel = "candidate" | "caution" | "review";

export interface CandidateWindow {
  kind: WindowKind;
  window: TimeWindow;
  centerMs: number;
  widthMs: number;
}

/** HYP : fenêtres de mouvement réduit, déduites du modèle ECG illustratif. */
export function candidateWindows(rrMs: number): Record<WindowKind, CandidateWindow> {
  const qt = illustrativeQtMs(rrMs);
  const dia: TimeWindow = { startMs: qt + 120, endMs: rrMs - 180 };
  const sys: TimeWindow = { startMs: qt - 100, endMs: qt + 30 };
  return {
    diastasis: {
      kind: "diastasis",
      window: dia,
      centerMs: (dia.startMs + dia.endMs) / 2,
      widthMs: Math.max(0, dia.endMs - dia.startMs),
    },
    "end-systole": {
      kind: "end-systole",
      window: sys,
      centerMs: qt - 35,
      widthMs: sys.endMs - sys.startMs,
    },
  };
}

export interface PhaseInput {
  stats: RrStats;
  irregular: boolean;
  temporalResolutionMs: number | null;
  /** null = phase proposée automatiquement ; sinon phase choisie par l'utilisateur. */
  manualPhasePercent: number | null;
}

export interface PhaseEvaluation {
  primary: CandidateWindow;
  alternative: CandidateWindow;
  primaryFits: boolean;
  centerMs: number;
  phasePercent: number;
  paddingMs: number;
  level: PhaseLevel;
  reasons: string[];
  ruleset: string;  
  /** Raisons qui imposent une revue clinique (vide si aucune). */
  reviewReasons: string[];
}

const inside = (t: number, w: TimeWindow) => t >= w.startMs && t <= w.endMs;

export function evaluatePhase(input: PhaseInput): PhaseEvaluation {
  const { stats, irregular, temporalResolutionMs: tr, manualPhasePercent } = input;
  const w = candidateWindows(stats.meanRrMs);

  const diaFits = tr !== null && w.diastasis.widthMs >= tr;
  const primary = diaFits ? w.diastasis : w["end-systole"];
  const alternative = diaFits ? w["end-systole"] : w.diastasis;
  const primaryFits = tr !== null && primary.widthMs >= tr;

  const centerMs = manualPhasePercent === null ? primary.centerMs : (manualPhasePercent / 100) * stats.meanRrMs;
  const phasePercent = (centerMs / stats.meanRrMs) * 100;
  const spreadMs = (phasePercent / 100) * (stats.maxRrMs - stats.minRrMs);
  const paddingMs = Math.round(spreadMs / 2);

  const reasons: string[] = [];
  if (diaFits) {
    reasons.push(`La fenêtre diastolique modélisée (${Math.round(w.diastasis.widthMs)} ms) contient l'empreinte de ${tr} ms.`);
  } else if (tr !== null) {
    reasons.push(
      `La fenêtre diastolique modélisée (${Math.round(w.diastasis.widthMs)} ms) est plus courte que l'empreinte de ${tr} ms ; la télésystole devient candidate.`,
    );
  }
  
  const reviewReasons: string[] = [];
  if (tr === null) reviewReasons.push("Résolution temporelle du scanner non renseignée.");
  if (irregular) reviewReasons.push("Rythme déclaré irrégulier : évaluation clinique et protocole du site requis.");
  reasons.push(...reviewReasons);

  let level: PhaseLevel = reviewReasons.length > 0 ? "review" : "candidate";

  if (level !== "review") {
    if (!primaryFits) {
      level = "caution";
      reasons.push(`Aucune fenêtre modélisée ne contient l'empreinte de ${tr} ms.`);
    } else if (manualPhasePercent !== null && !inside(centerMs, primary.window) && !inside(centerMs, alternative.window)) {
      level = "caution";
      reasons.push("La phase choisie est en dehors des fenêtres modélisées.");
    } else if (manualPhasePercent === null && spreadMs + (tr ?? 0) > primary.widthMs) {
      level = "caution";
      reasons.push(`La variabilité déplace la phase de ±${paddingMs} ms : la marge dans la fenêtre est réduite.`);
    }
  }

  return { primary, alternative, primaryFits, centerMs, phasePercent, paddingMs, level, reasons, reviewReasons, ruleset: RULESET_VERSION };
}
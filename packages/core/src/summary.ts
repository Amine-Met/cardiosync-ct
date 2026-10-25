import type { EvidenceLevel } from "./evidence";
import type { InjectionResults } from "./injection";
import type { BolusTimeline, TubeVoltageKv } from "./models/enhancement";
import type { PhaseEvaluation } from "./rules/phaseWindows";
import type { Scanner } from "./scanner";
import type { RrStats } from "./variability";
import { nativeTemporalResolutionMs } from "./scanner";
import { reconstructionWindow } from "./cardiac";

export type SummarySection = "Scanner" | "Rythme et phase" | "Injection" | "Synchronisation";

export interface SummaryRow {
  section: SummarySection;
  label: string;
  value: string;
  evidence: EvidenceLevel;
  origin: string;
}

export interface SummaryInput {
  scanner: Scanner | undefined;
  stats: RrStats;
  variabilityBpm: number;
  irregular: boolean;
  manualPhase: boolean;
  ev: PhaseEvaluation;
  injection: {
    concentration: number;
    flowRate: number;
    volumeMl: number;
    flushMl: number;
    weightKg: number;
    tubeVoltageKv: TubeVoltageKv;
  };
  inj: InjectionResults;
  tracking: { thresholdHu: number; delayS: number; scanDurationS: number };
  timeline: BolusTimeline;
}

export interface Summary {
  rows: SummaryRow[];
  status: "draft" | "review";
}

const fr = (n: number, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

const STATUS_FR = { verified: "vérifiée", "to-verify": "à vérifier", missing: "manquante" } as const;
const WINDOW_FR = { diastasis: "Diastasis", "end-systole": "Télésystole" } as const;
const LEVEL_FR = { candidate: "Fenêtre candidate", caution: "Candidate avec prudence", review: "Clinical review required" } as const;

export function buildSummary(i: SummaryInput): Summary {
  const rows: SummaryRow[] = [];
  const add = (section: SummarySection, label: string, value: string, evidence: EvidenceLevel, origin: string) =>
    rows.push({ section, label, value, evidence, origin });

  /* ---------- Scanner ---------- */
  const sc = i.scanner;
  const tr = sc ? nativeTemporalResolutionMs(sc) : null;
  if (sc) {
    add("Scanner", "Modèle", `${sc.model} (${sc.architecture === "dual-source" ? "dual-source" : "single-source"})`, "DATA", `Base ${sc.dataVersion}`);
    add("Scanner", "Temps de rotation",
      sc.rotationTime.value === null ? "non renseigné" : `${fr(sc.rotationTime.value / 1000, 2)} s (${sc.rotationTime.value} ms)`,
      "DATA",
      `Donnée ${STATUS_FR[sc.rotationTime.status]}${sc.rotationTime.method ? ` · ${sc.rotationTime.method}` : ""}`);
    add("Scanner", "Résolution temporelle native", tr === null ? "non renseignée" : `${tr} ms`, "DATA",
      `Donnée ${STATUS_FR[sc.nativeTemporalResolution.status]}${sc.nativeTemporalResolution.method ? ` · ${sc.nativeTemporalResolution.method}` : ""}`);
    add("Scanner", "Couverture z", sc.zCoverage.value === null ? "non vérifiée" : `${fr(sc.zCoverage.value, 1)} mm`, "DATA",
      `Donnée ${STATUS_FR[sc.zCoverage.status]}`);
  } else {
    add("Scanner", "Modèle", "aucun scanner sélectionné", "INPUT", "Saisie manquante");
  }

  /* ---------- Rythme et phase ---------- */
  const s = i.stats;
  add("Rythme et phase", "Fréquence cardiaque",
    s.source === "measured" ? `${fr(s.meanHeartRate)} bpm (moyenne des R–R mesurés)` : `${fr(s.meanHeartRate)} bpm ± ${i.variabilityBpm} bpm`,
    "INPUT", "Saisie utilisateur");
  add("Rythme et phase", "Rythme", i.irregular ? "irrégulier" : "régulier", "INPUT", "Saisie utilisateur");
  add("Rythme et phase", "R–R moyen (plage)", `${fr(s.meanRrMs)} ms (${fr(s.minRrMs)}–${fr(s.maxRrMs)} ms)`, "CALC", "60 000 / FC");
  if (s.maxBeatToBeatMs !== null) {
    add("Rythme et phase", "Δ battement à battement", `${fr(s.maxBeatToBeatMs)} ms`, "CALC", "max |R–R(n) − R–R(n−1)|");
  }
  add("Rythme et phase", "Phase de reconstruction", `${fr(i.ev.phasePercent)} % · ${fr(i.ev.centerMs)} ms`, "HYP",
    i.manualPhase ? "Choisie manuellement" : i.ev.ruleset);
  add("Rythme et phase", "Fenêtre proposée", WINDOW_FR[i.ev.primary.kind], "HYP", i.ev.ruleset);
  if (tr !== null) {
    const fp = reconstructionWindow(i.ev.centerMs, tr);
    add("Rythme et phase", "Empreinte de reconstruction", `${fr(fp.startMs)}–${fr(fp.endMs)} ms`, "CALC",
      "Modèle simplifié, pas l'exposition réelle");
  }
  add("Rythme et phase", "Padding géométrique", i.ev.paddingMs ? `±${i.ev.paddingMs} ms` : "aucun", "HYP", "Hypothèse : la phase suit le R–R");
  add("Rythme et phase", "Statut", LEVEL_FR[i.ev.level], "HYP", i.ev.ruleset);

  /* ---------- Injection ---------- */
  const p = i.injection;
  add("Injection", "Tension du tube", `${p.tubeVoltageKv} kV`, "INPUT", "Saisie utilisateur");
  add("Injection", "Produit et injection",
    `${p.concentration} mgI/mL · ${p.volumeMl} mL à ${fr(p.flowRate, 1)} mL/s + NaCl ${p.flushMl} mL`, "INPUT", "Saisie utilisateur");
  add("Injection", "IDR", `${fr(i.inj.iodineDeliveryRateGIPerS, 2)} gI/s`, "CALC", "concentration × débit / 1000");
  add("Injection", "Charge iodée totale", `${fr(i.inj.totalIodineLoadGI, 1)} gI`, "CALC", "concentration × volume / 1000");
  add("Injection", "Iode par kg", `${fr(i.inj.iodinePerKgGI, 2)} gI/kg (${p.weightKg} kg)`, "CALC", "charge iodée / poids");
  add("Injection", "Durée d'injection", `${fr(i.inj.injectionDurationS, 1)} s`, "CALC", "volume / débit");

  /* ---------- Synchronisation ---------- */
  const t = i.tracking;
  add("Synchronisation", "Bolus tracking",
    `seuil ${t.thresholdHu} HU · délai ${fr(t.delayS, 1)} s · acquisition ${fr(t.scanDurationS, 1)} s`, "INPUT", "Saisie utilisateur");
  add("Synchronisation", "Fenêtre d'acquisition estimée",
    i.timeline.scanStartS === null ? "seuil non atteint" : `${fr(i.timeline.scanStartS, 1)}–${fr(i.timeline.scanEndS!, 1)} s`,
    "ILLUS", "Courbe illustrative, non prédictive");
  add("Synchronisation", "Pic de rehaussement modélisé", `≈ ${fr(i.timeline.peakHu)} HU à ${fr(i.timeline.peakS, 1)} s`,
    "ILLUS", "Courbe illustrative, non prédictive");

  return { rows, status: i.ev.level === "review" || !sc ? "review" : "draft" };
}

/** Version texte, pour copier-coller. */
export function summaryToText(summary: Summary): string {
  const lines = ["Scénario pédagogique, ne constitue pas un protocole d'examen.", ""];
  let section = "";
  for (const r of summary.rows) {
    if (r.section !== section) {
      section = r.section;
      lines.push(`— ${section} —`);
    }
    lines.push(`${r.label} : ${r.value} [${r.evidence}] (${r.origin})`);
  }
  lines.push("", "Validation humaine requise avant toute utilisation.");
  return lines.join("\n");
}
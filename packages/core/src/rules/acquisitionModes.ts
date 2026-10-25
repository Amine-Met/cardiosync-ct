import type { Scanner } from "../scanner";
import type { PhaseEvaluation } from "./phaseWindows";

export type ModeId = Scanner["ecgModes"][number];
export type ModeStatus = "candidate" | "caution" | "review" | "available" | "vendor-rule-required" | "unavailable";

export interface ModeAssessment {
  mode: ModeId;
  label: string;
  status: ModeStatus;
  detail: string;
}

/** HYP : évaluation des modes, sans aucun seuil clinique universel. */
export function assessModes(scanner: Scanner, ev: PhaseEvaluation, heartLengthMm = 120): ModeAssessment[] {
  const has = (m: ModeId) => scanner.ecgModes.includes(m);
  const cov = scanner.zCoverage.value;
  const positions = cov ? Math.ceil(heartLengthMm / cov) : null;
  const pct = Math.round(ev.phasePercent);
  const center = Math.round(ev.centerMs);

  return [
    {
      mode: "prospective-sequential",
      label: "Prospectif séquentiel (triggering)",
      status: has("prospective-sequential") ? ev.level : "unavailable",
      detail: has("prospective-sequential")
        ? `Phase ${pct} % (${center} ms). ${
            positions ? `${positions} position(s) de table pour ${heartLengthMm} mm (couverture ${cov} mm).` : "Couverture z non vérifiée."
          } Padding géométrique : ${ev.paddingMs ? `±${ev.paddingMs} ms` : "aucun"}.`
        : "Mode non listé pour ce scanner.",
    },
    {
      mode: "retrospective-spiral",
      label: "Spiral rétrospectif (gating)",
      status: has("retrospective-spiral") ? "available" : "unavailable",
      detail: has("retrospective-spiral")
        ? "Reconstruction multiphase possible, dose plus élevée. Le choix face au séquentiel relève du protocole du site."
        : "Mode non listé pour ce scanner.",
    },
    {
      mode: "high-pitch-spiral",
      label: "High-pitch spiral",
      status: has("high-pitch-spiral") ? "vendor-rule-required" : "unavailable",
      detail: has("high-pitch-spiral")
        ? "Les critères de FC et de régularité doivent venir du protocole validé du constructeur ou du site."
        : "Mode non disponible sur ce scanner.",
    },
    {
      mode: "single-beat-volume",
      label: "Volume cœur entier en un battement",
      status: has("single-beat-volume") && cov !== null && cov >= heartLengthMm ? "available" : "unavailable",
      detail:
        cov === null
          ? "Couverture z non vérifiée."
          : cov >= heartLengthMm
            ? `Couverture ${cov} mm ≥ ${heartLengthMm} mm : pas de raccord entre battements.`
            : `Couverture ${cov} mm < ${heartLengthMm} mm.`,
    },
  ];
}
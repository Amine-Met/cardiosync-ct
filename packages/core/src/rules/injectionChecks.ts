import type { BolusTimeline } from "../models/enhancement";

export type CheckLevel = "ok" | "info" | "caution" | "review" | "blocking";

export interface InjectionCheck {
  id: string;
  level: CheckLevel;
  title: string;
  detail: string;
}

export interface InjectionCheckInput {
  flowRateMlPerS: number;
  /** Débit maximal déclaré pour l'accès veineux (étiquette du cathéter) ; null si non renseigné. */
  declaredMaxRateMlPerS: number | null;
  contrastReactionHistory: boolean;
  timeline: BolusTimeline;
  arrivalTimeS: number;
  injectionDurationS: number;
}

/** HYP : marge illustrative après la fin de l'arrivée du bolus. */
const PLATEAU_MARGIN_S = 4;

export function injectionChecks(i: InjectionCheckInput): InjectionCheck[] {
  const checks: InjectionCheck[] = [];

  if (i.declaredMaxRateMlPerS === null) {
    checks.push({ id: "rate", level: "info", title: "Débit maximal de l'accès veineux non renseigné",
      detail: "Saisir la valeur indiquée sur le cathéter pour activer ce contrôle." });
  } else if (i.flowRateMlPerS > i.declaredMaxRateMlPerS) {
    checks.push({ id: "rate", level: "blocking", title: "Débit au-dessus de la limite déclarée",
      detail: `${i.flowRateMlPerS.toFixed(1)} mL/s > ${i.declaredMaxRateMlPerS.toFixed(1)} mL/s déclarés. Vérifier le cathéter, l'injecteur et le protocole local.` });
  } else {
    checks.push({ id: "rate", level: "ok", title: "Débit compatible avec la limite saisie",
      detail: `${i.flowRateMlPerS.toFixed(1)} ≤ ${i.declaredMaxRateMlPerS.toFixed(1)} mL/s (valeur saisie par l'utilisateur).` });
  }

  if (i.contrastReactionHistory) {
    checks.push({ id: "allergy", level: "review", title: "Antécédent de réaction : décision médicale",
      detail: "Appliquer la politique locale. L'application ne propose aucune prémédication." });
  }

  if (i.timeline.triggerS === null) {
    checks.push({ id: "trigger", level: "blocking", title: "Seuil jamais atteint dans le modèle",
      detail: "Le seuil de déclenchement dépasse le pic modélisé. Vérifier le seuil, l'IDR et la position du ROI." });
  } else if (i.timeline.scanEndS !== null && i.timeline.scanEndS > i.arrivalTimeS + i.injectionDurationS + PLATEAU_MARGIN_S) {
    const late = i.timeline.scanEndS - (i.arrivalTimeS + i.injectionDurationS);
    checks.push({ id: "plateau", level: "caution", title: "Fin d'acquisition après la fin probable du plateau",
      detail: `Le modèle place la fin du scan ${late.toFixed(1)} s après la fin de l'arrivée du bolus (hypothèse illustrative).` });
  }

  checks.push({ id: "renal", level: "info", title: "Fonction rénale",
    detail: "Appliquer la politique locale. Aucun seuil n'est calculé par l'application." });

  return checks;
}
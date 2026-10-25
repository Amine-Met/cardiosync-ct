/**
 * Niveaux de preuve affichés à côté de chaque valeur.
 * CALC, ILLUS, HYP, PUB, VAL : définis dans la destination d'usage.
 * INPUT : saisie de l'utilisateur. DATA : base scanners (avec son statut de vérification).
 */
export type EvidenceLevel = "CALC" | "ILLUS" | "HYP" | "PUB" | "VAL" | "INPUT" | "DATA";

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  CALC: "Calcul exact",
  ILLUS: "Représentation illustrative",
  HYP: "Hypothèse de simulation",
  PUB: "Règle publiée",
  VAL: "Protocole validé",
  INPUT: "Saisie utilisateur",
  DATA: "Base scanners",
};
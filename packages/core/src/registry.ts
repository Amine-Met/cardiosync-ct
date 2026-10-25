import force from "../data/scanners/siemens-somatom-force.json";
import alphaPrime from "../data/scanners/siemens-naeotom-alpha-prime.json";
import { type Scanner, ScannerSchema } from "./scanner";

/** Base scanners validée au chargement : une donnée invalide fait échouer l'app tout de suite. */
export const scanners: readonly Scanner[] = [force, alphaPrime].map((raw) => ScannerSchema.parse(raw));

export function getScanner(id: string): Scanner | undefined {
  return scanners.find((s) => s.id === id);
}
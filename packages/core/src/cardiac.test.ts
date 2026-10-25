import { describe, expect, it } from "vitest";
import { getScanner, scanners } from "./registry";
import { nativeTemporalResolutionMs, ScannerSchema } from "./scanner";

describe("base scanners", () => {
  it("tous les fichiers de la base sont valides", () => {
    expect(scanners.length).toBeGreaterThan(0);
  });

  it("les identifiants sont uniques", () => {
    const ids = scanners.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("SOMATOM Force : résolution native 66 ms", () => {
    const force = getScanner("siemens-somatom-force");
    expect(force && nativeTemporalResolutionMs(force)).toBe(66);
  });

  it("Alpha.Prime : couverture z manquante = null, jamais une valeur inventée", () => {
    expect(getScanner("siemens-naeotom-alpha-prime")?.zCoverage.value).toBeNull();
  });
});

describe("règles du schéma", () => {
  const base = getScanner("siemens-somatom-force")!;

  it("refuse une valeur 'verified' sans source", () => {
    const bad = {
      ...base,
      rotationTime: { value: 250, unit: "ms", status: "verified", verifiedAt: "2026-10-25" },
    };
    expect(ScannerSchema.safeParse(bad).success).toBe(false);
  });

  it("refuse une valeur 'missing' qui contient un nombre", () => {
    const bad = { ...base, zCoverage: { value: 40, unit: "mm", status: "missing" } };
    expect(ScannerSchema.safeParse(bad).success).toBe(false);
  });

  it("la résolution effective annoncée ne remplace pas la native", () => {
    const withClaim = ScannerSchema.parse({
      ...base,
      effectiveTemporalResolutionClaim: {
        value: 20,
        unit: "ms",
        technology: "Exemple de correction de mouvement",
        source: { label: "Test" },
      },
    });
    expect(nativeTemporalResolutionMs(withClaim)).toBe(66);
  });
});
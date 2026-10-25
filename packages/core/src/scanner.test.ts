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
  
  it("une couverture manquante reste null, jamais une valeur inventée", () => {
    const force = getScanner("siemens-somatom-force")!;
    const missing = ScannerSchema.parse({ ...force, zCoverage: { value: null, unit: "mm", status: "missing" } });
    expect(missing.zCoverage.value).toBeNull();
  });

  it("Alpha.Pro et Alpha.Peak : 66 ms vérifiés ; Alpha.Prime : 125 ms vérifiés", () => {
    for (const [id, tr] of [["siemens-naeotom-alpha-pro", 66], ["siemens-naeotom-alpha-peak", 66], ["siemens-naeotom-alpha-prime", 125]] as const) {
      const s = getScanner(id)!;
      expect(nativeTemporalResolutionMs(s)).toBe(tr);
      expect(s.nativeTemporalResolution.status).toBe("verified");
    }
  });

  it("Alpha.Peak : vitesse de table 737 mm/s au pitch 3,2", () => {
    const peak = getScanner("siemens-naeotom-alpha-peak")!;
    expect(peak.maxTableSpeed?.value).toBe(737);
    expect(peak.maxPitch).toBe(3.2);
  });

  it("cohérence : vitesse ≈ pitch × couverture / rotation (écart < 2 %)", () => {
    for (const s of scanners) {
      const speed = s.maxTableSpeed?.value, pitch = s.maxPitch, cov = s.zCoverage.value, rot = s.rotationTime.value;
      if (!speed || !pitch || !cov || !rot) continue;
      const computed = (pitch * cov) / (rot / 1000);
      expect(Math.abs(computed - speed) / speed).toBeLessThan(0.02);
    }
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
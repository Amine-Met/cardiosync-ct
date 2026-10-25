import { describe, expect, it } from "vitest";
import { computeInjection } from "./injection";
import { bolusTracking, enhancementCurve } from "./models/enhancement";
import { getScanner } from "./registry";
import { evaluatePhase } from "./rules/phaseWindows";
import { buildSummary, summaryToText, type SummaryInput } from "./summary";
import { rrStatsFromRange } from "./variability";

function input(overrides: Partial<SummaryInput> = {}): SummaryInput {
  const stats = rrStatsFromRange(80, 5);
  const ev = evaluatePhase({ stats, irregular: false, temporalResolutionMs: 66, manualPhasePercent: null });
  const injection = { concentration: 350, flowRate: 5, volumeMl: 55, flushMl: 40, weightKg: 78, tubeVoltageKv: 100 as const };
  const inj = computeInjection({ concentrationMgIPerMl: 350, flowRateMlPerS: 5, volumeMl: 55, flushVolumeMl: 40, weightKg: 78 });
  const curve = enhancementCurve({ idrGIPerS: inj.iodineDeliveryRateGIPerS, injectionDurationS: inj.injectionDurationS, tubeVoltageKv: 100, weightKg: 78, arrivalTimeS: 14 });
  return {
    scanner: getScanner("siemens-somatom-force"),
    stats, variabilityBpm: 5, irregular: false, manualPhase: false, ev, injection, inj,
    tracking: { thresholdHu: 120, delayS: 6, scanDurationS: 2 },
    timeline: bolusTracking(curve, 120, 6, 2),
    ...overrides,
  };
}

const row = (label: string, s = buildSummary(input())) => s.rows.find((r) => r.label === label)!;

describe("buildSummary", () => {
  it("l'IDR est un calcul exact (CALC) de 1,75 gI/s", () => {
    expect(row("IDR").evidence).toBe("CALC");
    expect(row("IDR").value).toContain("1,75");
  });
  it("la phase est une hypothèse (HYP) qui cite la version des règles", () => {
    expect(row("Phase de reconstruction").evidence).toBe("HYP");
    expect(row("Phase de reconstruction").origin).toContain("DEMO-RULES");
  });
  it("la courbe de rehaussement reste illustrative (ILLUS)", () => {
    expect(row("Pic de rehaussement modélisé").evidence).toBe("ILLUS");
  });
  it("une donnée scanner non vérifiée est signalée comme telle", () => {
    expect(row("Résolution temporelle native").origin).toContain("à vérifier");
  });
  it("rythme irrégulier : le résumé passe en revue clinique", () => {
    const stats = rrStatsFromRange(80, 5);
    const ev = evaluatePhase({ stats, irregular: true, temporalResolutionMs: 66, manualPhasePercent: null });
    expect(buildSummary(input({ irregular: true, ev })).status).toBe("review");
  });
  it("la version texte porte les étiquettes et l'avertissement", () => {
    const text = summaryToText(buildSummary(input()));
    expect(text).toContain("[CALC]");
    expect(text).toContain("ne constitue pas un protocole d'examen");
  });
});
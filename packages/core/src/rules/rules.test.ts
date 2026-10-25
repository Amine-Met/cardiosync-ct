import { describe, expect, it } from "vitest";
import { getScanner } from "../registry";
import { rrStatsFromRange } from "../variability";
import { assessModes } from "./acquisitionModes";
import { evaluatePhase } from "./phaseWindows";

const regular80 = rrStatsFromRange(80, 0);

describe("evaluatePhase (règles de démonstration)", () => {
  it("80 bpm stable, 66 ms : diastasis candidate", () => {
    const ev = evaluatePhase({ stats: regular80, irregular: false, temporalResolutionMs: 66, manualPhasePercent: null });
    expect(ev.primary.kind).toBe("diastasis");
    expect(ev.level).toBe("candidate");
  });

  it("80 bpm stable, 125 ms : la télésystole devient candidate", () => {
    const ev = evaluatePhase({ stats: regular80, irregular: false, temporalResolutionMs: 125, manualPhasePercent: null });
    expect(ev.primary.kind).toBe("end-systole");
    expect(ev.level).toBe("candidate");
  });

  it("80 ± 5 bpm, 66 ms : marge réduite et padding de ±33 ms", () => {
    const ev = evaluatePhase({ stats: rrStatsFromRange(80, 5), irregular: false, temporalResolutionMs: 66, manualPhasePercent: null });
    expect(ev.level).toBe("caution");
    expect(ev.paddingMs).toBe(33);
  });

  it("100 bpm : plus de diastasis modélisée, télésystole candidate", () => {
    const ev = evaluatePhase({ stats: rrStatsFromRange(100, 0), irregular: false, temporalResolutionMs: 66, manualPhasePercent: null });
    expect(ev.primary.kind).toBe("end-systole");
  });

  it("rythme irrégulier : Clinical review required", () => {
    const ev = evaluatePhase({ stats: regular80, irregular: true, temporalResolutionMs: 66, manualPhasePercent: null });
    expect(ev.level).toBe("review");
  });

  it("résolution inconnue : Clinical review required", () => {
    const ev = evaluatePhase({ stats: regular80, irregular: false, temporalResolutionMs: null, manualPhasePercent: null });
    expect(ev.level).toBe("review");
  });

  it("phase manuelle hors des fenêtres : prudence", () => {
    const ev = evaluatePhase({ stats: regular80, irregular: false, temporalResolutionMs: 66, manualPhasePercent: 10 });
    expect(ev.level).toBe("caution");
  });
  
  it("la revue clinique indique sa raison exacte", () => {
    const ev = evaluatePhase({ stats: regular80, irregular: true, temporalResolutionMs: 66, manualPhasePercent: null });
    expect(ev.reviewReasons).toEqual(["Rythme déclaré irrégulier : évaluation clinique et protocole du site requis."]);
  });
});

describe("assessModes", () => {
  const ev = evaluatePhase({ stats: regular80, irregular: false, temporalResolutionMs: 66, manualPhasePercent: null });
  const byMode = (id: string, list: ReturnType<typeof assessModes>) => list.find((m) => m.mode === id)!;

  it("Force : high-pitch soumis à une règle constructeur, 3 positions de table", () => {
    const modes = assessModes(getScanner("siemens-somatom-force")!, ev);
    expect(byMode("high-pitch-spiral", modes).status).toBe("vendor-rule-required");
    expect(byMode("prospective-sequential", modes).detail).toContain("3 position(s)");
    expect(byMode("single-beat-volume", modes).status).toBe("unavailable");
  });
  
  it("Alpha.Prime : pas de high-pitch, 3 positions de table", () => {
    const modes = assessModes(getScanner("siemens-naeotom-alpha-prime")!, ev);
    expect(byMode("high-pitch-spiral", modes).status).toBe("unavailable");
    expect(byMode("prospective-sequential", modes).detail).toContain("3 position(s)");
  });

  it("Alpha.Pro : high-pitch soumis à une règle constructeur, 4 positions pour 38,4 mm", () => {
    const modes = assessModes(getScanner("siemens-naeotom-alpha-pro")!, ev);
    expect(byMode("high-pitch-spiral", modes).status).toBe("vendor-rule-required");
    expect(byMode("prospective-sequential", modes).detail).toContain("4 position(s)");
  });

  it("couverture inconnue : signalée comme non vérifiée", () => {
    const force = getScanner("siemens-somatom-force")!;
    const noCov = { ...force, zCoverage: { value: null, unit: "mm" as const, status: "missing" as const } };
    expect(byMode("prospective-sequential", assessModes(noCov, ev)).detail).toContain("Couverture z non vérifiée");
  });
});
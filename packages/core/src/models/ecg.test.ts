import { describe, expect, it } from "vitest";
import { illustrativeEcg, illustrativePhases, illustrativeQtMs } from "./ecg";

describe("modèle ECG illustratif", () => {
  it("QT illustratif de 400 ms pour un R–R de 1000 ms", () => {
    expect(illustrativeQtMs(1000)).toBe(400);
  });

  it("les phases se suivent sans trou et finissent à R′", () => {
    for (const rr of [1000, 750, 600, 500]) {
      const p = illustrativePhases(rr);
      expect(p.systole.startMs).toBe(0);
      expect(p.systole.endMs).toBe(p.endSystole.startMs);
      expect(p.endSystole.endMs).toBe(p.diastole.startMs);
      expect(p.diastole.endMs).toBe(rr);
    }
  });

  it("quand la FC monte, la diastole raccourcit plus que la systole", () => {
    const lent = illustrativePhases(1000); // 60 bpm
    const rapide = illustrativePhases(600); // 100 bpm
    const dSys = (lent.systole.endMs - lent.systole.startMs) - (rapide.systole.endMs - rapide.systole.startMs);
    const dDia = (lent.diastole.endMs - lent.diastole.startMs) - (rapide.diastole.endMs - rapide.diastole.startMs);
    expect(dDia).toBeGreaterThan(dSys);
  });

  it("l'onde R est au maximum à 0 ms et à R′", () => {
    const [atR] = illustrativeEcg(750, 0, 0);
    const [atRprime] = illustrativeEcg(750, 750, 750);
    const [midDiastole] = illustrativeEcg(750, 450, 450);
    expect(atR?.amplitude).toBeGreaterThan(0.95);
    expect(atRprime?.amplitude).toBeGreaterThan(0.95);
    expect(midDiastole?.amplitude).toBeLessThan(0.2);
  });
});
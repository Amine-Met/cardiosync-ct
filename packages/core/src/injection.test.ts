import { describe, expect, it } from "vitest";
import { computeInjection } from "./injection";
import { bolusTracking, enhancementCurve } from "./models/enhancement";

describe("computeInjection (CALC)", () => {
  const r = computeInjection({ concentrationMgIPerMl: 350, flowRateMlPerS: 5, volumeMl: 55, flushVolumeMl: 40, weightKg: 78 });

  it("IDR = 350 × 5 / 1000 = 1,75 gI/s", () => {
    expect(r.iodineDeliveryRateGIPerS).toBeCloseTo(1.75, 10);
  });
  it("TIL = 350 × 55 / 1000 = 19,25 gI", () => {
    expect(r.totalIodineLoadGI).toBeCloseTo(19.25, 10);
  });
  it("durée = 55 / 5 = 11 s ; rinçage = 40 / 5 = 8 s", () => {
    expect(r.injectionDurationS).toBe(11);
    expect(r.flushDurationS).toBe(8);
  });
  it("iode par kg = 19,25 / 78", () => {
    expect(r.iodinePerKgGI).toBeCloseTo(0.2468, 4);
  });
  it("refuse un débit nul et accepte un rinçage nul", () => {
    expect(() => computeInjection({ concentrationMgIPerMl: 350, flowRateMlPerS: 0, volumeMl: 55, flushVolumeMl: 0, weightKg: 78 })).toThrow(RangeError);
    expect(() => computeInjection({ concentrationMgIPerMl: 350, flowRateMlPerS: 5, volumeMl: 55, flushVolumeMl: 0, weightKg: 78 })).not.toThrow();
  });
});

describe("enhancementCurve (ILLUS)", () => {
  const base = { idrGIPerS: 1.75, injectionDurationS: 11, tubeVoltageKv: 100 as const, weightKg: 78, arrivalTimeS: 14 };
  const peak = (pts: { hu: number }[]) => Math.max(...pts.map((p) => p.hu));

  it("reste à la ligne de base avant l'arrivée du bolus", () => {
    const pts = enhancementCurve(base);
    expect(pts.find((p) => p.tS === 10)?.hu).toBe(40);
  });

  it("calibrage : IDR 1,6 à 120 kV, 75 kg, injection longue → plateau ≈ 370 HU", () => {
    const pts = enhancementCurve({ ...base, idrGIPerS: 1.6, injectionDurationS: 60, tubeVoltageKv: 120, weightKg: 75 });
    const plateau = pts.find((p) => p.tS === 45)!.hu;
    expect(plateau).toBeGreaterThan(355);
    expect(plateau).toBeLessThan(372);
  });

  it("80 kV : rehaussement 1,55 fois celui de 120 kV (facteur illustratif)", () => {
    const at80 = peak(enhancementCurve({ ...base, tubeVoltageKv: 80 })) - 40;
    const at120 = peak(enhancementCurve({ ...base, tubeVoltageKv: 120 })) - 40;
    expect(at80 / at120).toBeCloseTo(1.55, 5);
  });

  it("un patient plus lourd a un pic plus bas", () => {
    expect(peak(enhancementCurve({ ...base, weightKg: 110 }))).toBeLessThan(peak(enhancementCurve(base)));
  });
});

describe("bolusTracking", () => {
  const curve = enhancementCurve({ idrGIPerS: 1.75, injectionDurationS: 11, tubeVoltageKv: 100, weightKg: 78, arrivalTimeS: 14 });

  it("acquisition = déclenchement + délai, pendant la durée de scan", () => {
    const b = bolusTracking(curve, 120, 6, 0.3);
    expect(b.triggerS).not.toBeNull();
    expect(b.scanStartS).toBe(b.triggerS! + 6);
    expect(b.scanEndS).toBeCloseTo(b.scanStartS! + 0.3, 10);
  });

  it("seuil jamais atteint : aucun déclenchement", () => {
    const b = bolusTracking(curve, 5000, 6, 0.3);
    expect(b.triggerS).toBeNull();
    expect(b.scanStartS).toBeNull();
  });
});
import { describe, expect, it } from "vitest";
import { bolusTracking, enhancementCurve } from "../models/enhancement";
import { injectionChecks } from "./injectionChecks";

const curve = enhancementCurve({ idrGIPerS: 1.75, injectionDurationS: 11, tubeVoltageKv: 100, weightKg: 78, arrivalTimeS: 14 });
const ok = bolusTracking(curve, 120, 6, 2);
const base = { flowRateMlPerS: 5, declaredMaxRateMlPerS: 6, contrastReactionHistory: false, timeline: ok, arrivalTimeS: 14, injectionDurationS: 11 };
const level = (id: string, list: ReturnType<typeof injectionChecks>) => list.find((c) => c.id === id)?.level;

describe("injectionChecks", () => {
  it("débit au-dessus de la limite déclarée : bloquant", () => {
    expect(level("rate", injectionChecks({ ...base, flowRateMlPerS: 6.5 }))).toBe("blocking");
  });
  it("limite non renseignée : information, pas de valeur inventée", () => {
    expect(level("rate", injectionChecks({ ...base, declaredMaxRateMlPerS: null }))).toBe("info");
  });
  it("antécédent de réaction : revue médicale", () => {
    expect(level("allergy", injectionChecks({ ...base, contrastReactionHistory: true }))).toBe("review");
  });
  it("seuil jamais atteint : bloquant", () => {
    expect(level("trigger", injectionChecks({ ...base, timeline: bolusTracking(curve, 5000, 6, 2) }))).toBe("blocking");
  });
  it("acquisition très tardive : prudence", () => {
    expect(level("plateau", injectionChecks({ ...base, timeline: bolusTracking(curve, 120, 14, 8) }))).toBe("caution");
  });
});
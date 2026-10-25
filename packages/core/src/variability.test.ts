import { describe, expect, it } from "vitest";
import { parseRrList, phaseUncertainty, rrStatsFromList, rrStatsFromRange } from "./variability";

describe("rrStatsFromRange", () => {
  it("80 ± 5 bpm : R–R de 705,9 à 800 ms", () => {
    const s = rrStatsFromRange(80, 5);
    expect(s.meanRrMs).toBe(750);
    expect(s.minRrMs).toBeCloseTo(705.88, 2);
    expect(s.maxRrMs).toBe(800);
    expect(s.maxBeatToBeatMs).toBeNull();
  });
  it("refuse une variabilité supérieure ou égale à la FC", () => {
    expect(() => rrStatsFromRange(40, 40)).toThrow(RangeError);
  });
});

describe("rrStatsFromList", () => {
  it("calcule moyenne, plage et écart battement à battement", () => {
    const s = rrStatsFromList([760, 745, 790, 735]);
    expect(s.meanRrMs).toBe(757.5);
    expect(s.minRrMs).toBe(735);
    expect(s.maxRrMs).toBe(790);
    expect(s.maxBeatToBeatMs).toBe(55);
  });
});

describe("phaseUncertainty", () => {
  it("phase 40 % à 80 ± 5 bpm : position entre 282,4 et 320 ms", () => {
    const u = phaseUncertainty(40, rrStatsFromRange(80, 5));
    expect(u.startMs).toBeCloseTo(282.35, 2);
    expect(u.endMs).toBe(320);
  });
});

describe("parseRrList", () => {
  it("accepte virgules, points-virgules et espaces", () => {
    expect(parseRrList("760, 745;790 735")).toEqual([760, 745, 790, 735]);
  });
  it("renvoie null si vide, trop court ou invalide", () => {
    expect(parseRrList("")).toBeNull();
    expect(parseRrList("760")).toBeNull();
    expect(parseRrList("760, abc")).toBeNull();
    expect(parseRrList("760, 7600")).toBeNull();
  });
});
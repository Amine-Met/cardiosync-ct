import { describe, expect, it } from "vitest";
import { phaseToMs, reconstructionWindow, rrIntervalMs } from "./cardiac";

describe("rrIntervalMs", () => {
  it("80 bpm donne un R–R de 750 ms", () => {
    expect(rrIntervalMs(80)).toBe(750);
  });
  it("60 bpm donne un R–R de 1000 ms", () => {
    expect(rrIntervalMs(60)).toBe(1000);
  });
  it("refuse une FC nulle, négative ou non numérique", () => {
    expect(() => rrIntervalMs(0)).toThrow(RangeError);
    expect(() => rrIntervalMs(-70)).toThrow(RangeError);
    expect(() => rrIntervalMs(Number.NaN)).toThrow(RangeError);
  });
});

describe("phaseToMs", () => {
  it("40 % d'un R–R de 750 ms = 300 ms", () => {
    expect(phaseToMs(40, 750)).toBe(300);
  });
  it("refuse une phase hors de 0–100 %", () => {
    expect(() => phaseToMs(-1, 750)).toThrow(RangeError);
    expect(() => phaseToMs(101, 750)).toThrow(RangeError);
  });
});

describe("reconstructionWindow (exemples du cahier des charges)", () => {
  it("SOMATOM Force, 66 ms centrés à 300 ms : 267–333 ms", () => {
    expect(reconstructionWindow(300, 66)).toEqual({ startMs: 267, endMs: 333 });
  });
  it("NAEOTOM Alpha.Prime, 125 ms centrés à 300 ms : 237,5–362,5 ms", () => {
    expect(reconstructionWindow(300, 125)).toEqual({ startMs: 237.5, endMs: 362.5 });
  });
});
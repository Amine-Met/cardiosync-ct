import { create } from "zustand";
import { scanners, type TubeVoltageKv } from "@app/core";

/** Données de la session pédagogique en cours. Aucune donnée nominative. */
export interface SessionData {
  heartRate: number;
  variability: number;
  rrText: string;
  rhythm: "regular" | "irregular";
  phaseMode: "auto" | "manual";
  manualPhase: number;
  scannerId: string;
  weightKg: number;
  tubeVoltageKv: TubeVoltageKv;
  concentration: number;
  flowRate: number;
  volumeMl: number;
  flushMl: number;
  scanDurationS: number;
  thresholdHu: number;
  delayS: number;
  arrivalS: number;
  ivGauge: "18" | "20" | "22";
  maxRateMlS: number | null;
  contrastReaction: boolean;
  referenceHu: number | null;
}

interface SessionStore extends SessionData {
  update: (patch: Partial<SessionData>) => void;
  reset: () => void;
}

const DEFAULTS: SessionData = {
  heartRate: 80,
  variability: 5,
  rrText: "",
  rhythm: "regular",
  phaseMode: "auto",
  manualPhase: 40,
  scannerId: scanners[0]?.id ?? "",
  weightKg: 78,
  tubeVoltageKv: 100,  
  concentration: 350,
  flowRate: 5,
  volumeMl: 55,
  flushMl: 40,
  scanDurationS: 2,
  thresholdHu: 120,
  delayS: 6,
  arrivalS: 14,
  ivGauge: "20",
  maxRateMlS: null,
  contrastReaction: false,
  referenceHu: null,
};

export const useSession = create<SessionStore>()((set) => ({
  ...DEFAULTS,
  update: (patch) => set(patch),
  reset: () => set(DEFAULTS),
}));
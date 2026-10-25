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
};

export const useSession = create<SessionStore>()((set) => ({
  ...DEFAULTS,
  update: (patch) => set(patch),
  reset: () => set(DEFAULTS),
}));
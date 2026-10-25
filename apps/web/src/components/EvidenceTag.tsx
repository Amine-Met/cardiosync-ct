import { EVIDENCE_LABEL, type EvidenceLevel } from "@app/core";

const STYLE: Record<EvidenceLevel, string> = {
  CALC: "border-slate-800 text-slate-800",
  ILLUS: "border-sky-600 text-sky-700",
  HYP: "border-amber-500 text-amber-700",
  PUB: "border-violet-600 text-violet-700",
  VAL: "border-green-600 text-green-700",
  INPUT: "border-slate-300 text-slate-500",
  DATA: "border-slate-400 text-slate-600",
};

const SHORT: Record<EvidenceLevel, string> = {
  CALC: "CALC", ILLUS: "ILLUS", HYP: "HYP", PUB: "PUB", VAL: "VAL", INPUT: "SAISIE", DATA: "DONNÉE",
};

export function EvidenceTag({ level }: { level: EvidenceLevel }) {
  return (
    <span title={EVIDENCE_LABEL[level]}
      className={`inline-block whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${STYLE[level]}`}>
      {SHORT[level]}
    </span>
  );
}
import type { Scanner } from "@app/core";
import { fmt } from "./ui";

type Status = "verified" | "to-verify" | "missing";

const STATUS: Record<Status, { text: string; cls: string }> = {
  verified: { text: "vérifiée", cls: "bg-green-100 text-green-800" },
  "to-verify": { text: "à vérifier", cls: "bg-amber-100 text-amber-800" },
  missing: { text: "manquante", cls: "bg-slate-100 text-slate-500" },
};

interface SpecProps {
  label: string;
  value: string;
  status?: Status;
  tooltip?: string;
}

function Spec({ label, value, status, tooltip }: SpecProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" title={tooltip}>
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="font-mono text-base font-semibold">{value}</div>
      {status && (
        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[status].cls}`}>
          {STATUS[status].text}
        </span>
      )}
    </div>
  );
}

const tip = (v: { method?: string; source?: { label: string }; verifiedAt?: string }) =>
  [v.method, v.source?.label, v.verifiedAt && `vérifié le ${v.verifiedAt}`].filter(Boolean).join("\n");

export function ScannerSpecs({ scanner }: { scanner: Scanner }) {
  const rot = scanner.rotationTime;
  const tr = scanner.nativeTemporalResolution;
  const cov = scanner.zCoverage;
  const speed = scanner.maxTableSpeed;

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
      <Spec label="Architecture" value={scanner.architecture === "dual-source" ? "Dual-source" : "Single-source"} />
      <Spec label="Détecteur"
        value={scanner.detector === "photon-counting" ? "Comptage photonique" : scanner.detector === "dual-layer" ? "Double couche" : "Intégration d'énergie"}
        tooltip={scanner.detectorConfiguration} />
      <Spec label="Temps de rotation"
        value={rot.value === null ? "—" : `${fmt(rot.value / 1000, 2)} s`} status={rot.status} tooltip={tip(rot)} />
      <Spec label="Résolution temporelle native"
        value={tr.value === null ? "—" : `${tr.value} ms`} status={tr.status} tooltip={tip(tr)} />
      <Spec label="Couverture z"
        value={cov.value === null ? "—" : `${fmt(cov.value, 1)} mm`} status={cov.status} tooltip={tip(cov)} />
      <Spec label="Vitesse de table max"
        value={speed?.value ? `${speed.value} mm/s` : "—"} status={speed?.status ?? "missing"}
        tooltip={speed ? `${tip(speed)}${scanner.maxPitch ? `\nPitch ${fmt(scanner.maxPitch, 1)}` : ""}` : undefined} />
    </div>
  );
}
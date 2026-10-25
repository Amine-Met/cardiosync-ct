import { getScanner } from "@app/core";
import { Card } from "../components/ui";
import { useSession } from "../store/session";

export function InjectionPage() {
  const s = useSession();
  const scanner = getScanner(s.scannerId);
  return (
    <>
      <h1 className="text-2xl font-bold">Injection iodée</h1>
      <Card>
        <p className="text-slate-600">
          Écran en construction (étape 10b). Contexte repris automatiquement :{" "}
          <b>{scanner?.model}</b>, <b>{s.weightKg} kg</b>, <b>{s.tubeVoltageKv} kV</b>, FC <b>{s.heartRate} bpm</b>.
        </p>
      </Card>
    </>
  );
}
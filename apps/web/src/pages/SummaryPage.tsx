import { useState } from "react";
import { buildSummary, EVIDENCE_LABEL, summaryToText, type EvidenceLevel, type SummarySection } from "@app/core";
import { EvidenceTag } from "../components/EvidenceTag";
import { Card } from "../components/ui";
import { useEcgModel } from "../hooks/useEcgModel";
import { useInjectionModel } from "../hooks/useInjectionModel";
import { useSession } from "../store/session";

const SECTIONS: SummarySection[] = ["Scanner", "Rythme et phase", "Injection", "Synchronisation"];
const LEGEND: EvidenceLevel[] = ["CALC", "ILLUS", "HYP", "PUB", "VAL", "INPUT", "DATA"];

export function SummaryPage() {
  const s = useSession();
  const ecg = useEcgModel();
  const injModel = useInjectionModel();
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const [pdfState, setPdfState] = useState<"idle" | "busy" | "error">("idle");

  const summary = buildSummary({
    scanner: ecg.scanner,
    stats: ecg.stats,
    variabilityBpm: s.variability,
    irregular: s.rhythm === "irregular",
    manualPhase: s.phaseMode === "manual",
    ev: ecg.ev,
    injection: {
      concentration: s.concentration, flowRate: s.flowRate, volumeMl: s.volumeMl,
      flushMl: s.flushMl, weightKg: s.weightKg, tubeVoltageKv: s.tubeVoltageKv,
    },
    inj: injModel.inj,
    tracking: { thresholdHu: s.thresholdHu, delayS: s.delayS, scanDurationS: s.scanDurationS },
    timeline: injModel.timeline,
  });

  const blocking = injModel.checks.filter((c) => c.level === "blocking" || c.level === "review");

  async function copy() {
    try {
      await navigator.clipboard.writeText(summaryToText(summary));
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied("idle"), 2000);
  }

    async function exportPdf() {
    setPdfState("busy");
    try {
      // Chargé seulement au clic : la bibliothèque PDF ne ralentit pas l'ouverture de l'app
      const [{ pdf }, { SummaryPdf }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../components/SummaryPdf"),
      ]);
      const now = new Date();
      const blob = await pdf(
        <SummaryPdf
          summary={summary}
          generatedAt={now}
          reviewReasons={[...(!ecg.scanner ? ["Aucun scanner sélectionné."] : []), ...ecg.ev.reviewReasons]}
          blockingChecks={blocking.map((c) => c.title)}
        />,
      ).toBlob();

      const stamp = now.toISOString().slice(0, 16).replace("T", "_").replace(":", "h");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scenario-coroscanner_${stamp}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPdfState("idle");
    } catch (err) {
      console.error(err);
      setPdfState("error");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Scénario pédagogique · brouillon</div>
          <h1 className="text-2xl font-bold">Résumé du protocole</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={copy}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
            {copied === "ok" ? "Copié" : copied === "fail" ? "Copie impossible" : "Copier le texte"}
          </button>    
        <button type="button" onClick={exportPdf} disabled={pdfState === "busy"}
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">
            {pdfState === "busy" ? "Génération…" : pdfState === "error" ? "Erreur, réessayer" : "Exporter en PDF"}
          </button>
        </div>
      </div>

      {summary.status === "review" ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm" role="status">
          <b>Analyse clinique requise</b>
          <ul className="mt-1 list-disc pl-5 text-slate-700">
            {!ecg.scanner && <li>Aucun scanner sélectionné.</li>}
            {ecg.ev.reviewReasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm" role="status">
          <b>Brouillon pédagogique.</b> Aucun protocole validé n'est chargé : les lignes HYP et ILLUS ne constituent pas une recommandation.
        </div>
      )}
      {blocking.length > 0 && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm">
          <b>Contrôles à traiter :</b> {blocking.map((c) => c.title).join(" · ")}
        </div>
      )}

      {SECTIONS.map((section) => (
        <Card key={section} className="overflow-x-auto">
          <h2 className="mb-2 font-bold">{section}</h2>
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-3 font-semibold">Paramètre</th>
                <th className="py-2 pr-3 font-semibold">Valeur</th>
                <th className="py-2 pr-3 font-semibold">Preuve</th>
                <th className="py-2 font-semibold">Origine</th>
              </tr>
            </thead>
            <tbody>
              {summary.rows.filter((r) => r.section === section).map((r) => (
                <tr key={r.label} className="border-t border-slate-100 align-top">
                  <td className="py-2 pr-3 font-medium">{r.label}</td>
                  <td className="py-2 pr-3 font-mono">{r.value}</td>
                  <td className="py-2 pr-3"><EvidenceTag level={r.evidence} /></td>
                  <td className="py-2 text-slate-500">{r.origin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ))}

      <Card className="space-y-3">
        <h2 className="font-bold">Validation humaine requise</h2>
        <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
          <span>Validé par : ____________</span>
          <span>Fonction : ____________</span>
          <span>Date et heure : ____________</span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-dashed border-slate-200 pt-3 text-xs text-slate-500">
          {LEGEND.map((l) => (
            <span key={l} className="inline-flex items-center gap-1.5"><EvidenceTag level={l} /> {EVIDENCE_LABEL[l]}</span>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          Scénario pédagogique, ne constitue pas un protocole d'examen. Aucune donnée nominative, rien n'est transmis au scanner ni à l'injecteur.
        </p>
      </Card>
    </>
  );
}
import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { EVIDENCE_LABEL, type EvidenceLevel, type Summary, type SummarySection } from "@app/core";
import { APP_NAME } from "../config";

const base = import.meta.env.BASE_URL;
Font.register({
  family: "Noto Sans",
  fonts: [
    { src: `${base}fonts/NotoSans-Regular.ttf` },
    { src: `${base}fonts/NotoSans-Bold.ttf`, fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => [word]); // pas de césure automatique

const SECTIONS: SummarySection[] = ["Scanner", "Rythme et phase", "Injection", "Synchronisation"];
const LEGEND: EvidenceLevel[] = ["CALC", "ILLUS", "HYP", "PUB", "VAL", "INPUT", "DATA"];
const SHORT: Record<EvidenceLevel, string> = {
  CALC: "CALC", ILLUS: "ILLUS", HYP: "HYP", PUB: "PUB", VAL: "VAL", INPUT: "SAISIE", DATA: "DONNÉE",
};
const TAG_COLOR: Record<EvidenceLevel, string> = {
  CALC: "#1E293B", ILLUS: "#0369A1", HYP: "#B45309", PUB: "#6D28D9", VAL: "#15803D", INPUT: "#64748B", DATA: "#475569",
};

const s = StyleSheet.create({
  page: { fontFamily: "Noto Sans", fontSize: 9, color: "#0F172A", paddingTop: 36, paddingBottom: 48, paddingHorizontal: 36 },
  eyebrow: { fontSize: 7.5, color: "#64748B", letterSpacing: 1, textTransform: "uppercase" },
  title: { fontSize: 17, fontWeight: 700, marginTop: 2 },
  meta: { fontSize: 8, color: "#64748B", marginTop: 4 },
  banner: { marginTop: 12, padding: 8, borderRadius: 4, borderWidth: 1 },
  bannerTitle: { fontWeight: 700, fontSize: 9.5 },
  section: { marginTop: 14 },
  sectionTitle: { fontSize: 11, fontWeight: 700, marginBottom: 4 },
  headRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#CBD5E1", paddingBottom: 3 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#E2E8F0", paddingVertical: 4 },
  th: { fontSize: 7, color: "#64748B", fontWeight: 700, textTransform: "uppercase" },
  cLabel: { width: "27%", paddingRight: 6 },
  cValue: { width: "33%", paddingRight: 6 },
  cTag: { width: "11%", paddingRight: 6 },
  cOrigin: { width: "29%", color: "#64748B" },
  tag: { fontSize: 6.5, fontWeight: 700, borderWidth: 0.75, borderRadius: 2, paddingHorizontal: 3, paddingVertical: 1, alignSelf: "flex-start" },
  box: { marginTop: 16, padding: 10, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 4 },
  signRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  legend: { flexDirection: "row", flexWrap: "wrap", marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", marginRight: 10, marginBottom: 4 },
  disclaimer: { marginTop: 10, fontSize: 7.5, color: "#64748B" },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: "#94A3B8" },
});

function Tag({ level }: { level: EvidenceLevel }) {
  return <Text style={[s.tag, { color: TAG_COLOR[level], borderColor: TAG_COLOR[level] }]}>{SHORT[level]}</Text>;
}

export interface SummaryPdfProps {
  summary: Summary;
  generatedAt: Date;
  reviewReasons: string[];
  blockingChecks: string[];
}

export function SummaryPdf({ summary, generatedAt, reviewReasons, blockingChecks }: SummaryPdfProps) {
  const date = generatedAt.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  const review = summary.status === "review";

  return (
    <Document title="Scénario pédagogique de coroscanner" author={APP_NAME} creator={APP_NAME} language="fr">
      <Page size="A4" style={s.page}>
        <Text style={s.eyebrow}>{APP_NAME} · scénario pédagogique</Text>
        <Text style={s.title}>Résumé du protocole</Text>
        <Text style={s.meta}>Généré le {date} · aucune donnée nominative</Text>

        <View style={[s.banner, review
          ? { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2" }
          : { borderColor: "#FCD34D", backgroundColor: "#FFFBEB" }]}>
          <Text style={s.bannerTitle}>{review ? "Clinical review required" : "Brouillon pédagogique"}</Text>
          {review
            ? reviewReasons.map((r) => <Text key={r}>• {r}</Text>)
            : <Text>Aucun protocole validé n'est chargé : les lignes HYP et ILLUS ne constituent pas une recommandation.</Text>}
          {blockingChecks.length > 0 && <Text style={{ marginTop: 3 }}>Contrôles à traiter : {blockingChecks.join(" · ")}</Text>}
        </View>

        {SECTIONS.map((section) => (
          <View key={section} style={s.section}>
            <Text style={s.sectionTitle}>{section}</Text>
            <View style={s.headRow} fixed={false}>
              <Text style={[s.th, s.cLabel]}>Paramètre</Text>
              <Text style={[s.th, s.cValue]}>Valeur</Text>
              <Text style={[s.th, s.cTag]}>Preuve</Text>
              <Text style={[s.th, s.cOrigin]}>Origine</Text>
            </View>
            {summary.rows.filter((r) => r.section === section).map((r) => (
              <View key={r.label} style={s.row} wrap={false}>
                <Text style={[s.cLabel, { fontWeight: 700 }]}>{r.label}</Text>
                <Text style={s.cValue}>{r.value}</Text>
                <View style={s.cTag}><Tag level={r.evidence} /></View>
                <Text style={s.cOrigin}>{r.origin}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={s.box} wrap={false}>
          <Text style={{ fontWeight: 700, fontSize: 10 }}>Validation humaine requise</Text>
          <View style={s.signRow}>
            <Text>Validé par : ____________________</Text>
            <Text>Fonction : ________________</Text>
            <Text>Date et heure : ______________</Text>
          </View>
          <View style={s.legend}>
            {LEGEND.map((l) => (
              <View key={l} style={s.legendItem}>
                <Tag level={l} />
                <Text style={{ marginLeft: 4, fontSize: 7.5, color: "#475569" }}>{EVIDENCE_LABEL[l]}</Text>
              </View>
            ))}
          </View>
          <Text style={s.disclaimer}>
            Scénario pédagogique, ne constitue pas un protocole d'examen. Les représentations ILLUS et HYP sont des modèles simplifiés.
            Rien n'est transmis au scanner ni à l'injecteur.
          </Text>
        </View>

        <View style={s.footer} fixed>
          <Text>{APP_NAME} · usage pédagogique uniquement</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
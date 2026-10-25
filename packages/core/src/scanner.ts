import { z } from "zod";

/** Statut de vérification d'une donnée. */
export const VerificationStatus = z.enum(["verified", "to-verify", "missing"]);

const Source = z.object({
  label: z.string().min(1),
  url: z.string().url().optional(),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date au format AAAA-MM-JJ");

/** Une valeur numérique accompagnée de sa provenance. */
function sourcedNumber<U extends string>(unit: U) {
  return z
    .object({
      value: z.number().positive().nullable(),
      unit: z.literal(unit),
      status: VerificationStatus,
      method: z.string().optional(),
      source: Source.optional(),
      verifiedAt: isoDate.optional(),
    })
    .superRefine((v, ctx) => {
      if (v.status === "verified" && (v.value === null || !v.source || !v.verifiedAt)) {
        ctx.addIssue({
          code: "custom",
          message: "Une valeur 'verified' exige une valeur, une source et une date de vérification",
        });
      }
      if (v.status === "missing" && v.value !== null) {
        ctx.addIssue({ code: "custom", message: "Une valeur 'missing' doit être null" });
      }
    });
}

export const ScannerSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "id en minuscules, chiffres et tirets"),
  vendor: z.enum(["Siemens Healthineers", "GE HealthCare", "Canon Medical", "Philips"]),
  model: z.string().min(1),
  architecture: z.enum(["single-source", "dual-source"]),
  detector: z.enum(["energy-integrating", "photon-counting", "dual-layer"]),
  /** Configuration du détecteur telle qu'annoncée (ex. « 2 × 6 cm, QuantaMax »). */
  detectorConfiguration: z.string().optional(),
  rotationTime: sourcedNumber("ms"),
  nativeTemporalResolution: sourcedNumber("ms"),
  zCoverage: sourcedNumber("mm"),
  /** Vitesse de table maximale annoncée. */
  maxTableSpeed: sourcedNumber("mm/s").optional(),
  /** Pitch associé à la vitesse de table maximale. */
  maxPitch: z.number().positive().optional(),
  /** Résolution « effective » annoncée après correction de mouvement : jamais utilisée comme native. */
  effectiveTemporalResolutionClaim: z
    .object({
      value: z.number().positive(),
      unit: z.literal("ms"),
      technology: z.string().min(1),
      source: Source,
    })
    .optional(),
  ecgModes: z.array(
    z.enum(["prospective-sequential", "retrospective-spiral", "high-pitch-spiral", "single-beat-volume"]),
  ),
  motionCorrection: z.array(z.string()),
  dataVersion: z.string().min(1),
});

export type Scanner = z.infer<typeof ScannerSchema>;

/** Résolution temporelle native en ms, ou null si la donnée manque. */
export function nativeTemporalResolutionMs(scanner: Scanner): number | null {
  return scanner.nativeTemporalResolution.value;
}
import { useId } from "react";
import { scaleLinear } from "d3-scale";
import {
  illustrativeEcg,
  illustrativePhases,
  illustrativeQtMs,
  phaseToMs,
  reconstructionWindow,
  type TimeWindow,
} from "@app/core";

interface Candidate {
  window: TimeWindow;
  label: string;
  tone: "good" | "caution";
}

interface EcgChartProps {
  rrMs: number;
  minRrMs: number;
  maxRrMs: number;
  phasePercent: number;
  phaseUncertainty: TimeWindow;
  temporalResolutionMs: number | null;
  scannerLabel: string;
  candidates: Candidate[];
}

/* ---------- Mise en page ---------- */
const W = 1000;
const LEFT = 92;
const RIGHT = 20;
const PAPER_TOP = 28;
const PAPER_BOTTOM = 182;
const TRACE_TOP = 42;
const TRACE_BOTTOM = 170;
const BRACKET_Y = 198;
const LANE_H = 22;
const LANE_GAP = 8;
const LANE1_Y = 216;
const LANE2_Y = LANE1_Y + LANE_H + LANE_GAP;
const LANE3_Y = LANE2_Y + LANE_H + LANE_GAP;
const AXIS_Y = LANE3_Y + LANE_H + 18;
const H = AXIS_Y + 30;

/* ---------- Couleurs ---------- */
const C = {
  paper: "#FFFBFA",
  gridSmall: "#F7E3E0",
  gridLarge: "#EDC8C3",
  trace: "#14202E",
  ghost: "#9AA5B4",
  muted: "#64748B",
  track: "#F1F5F9",
  unc: "#94A3B8",
  footprint: "#7446D0",
  systole: { fill: "#F6C799", text: "#6B3510" },
  endSystole: { fill: "#D46F22", text: "#FFFFFF" },
  diastole: { fill: "#3C7FC4", text: "#FFFFFF" },
  good: { fill: "#23915A", text: "#14653D" },
  caution: { fill: "#D9A21B", text: "#7A5600" },
};

/** Estimation de la largeur d'un texte pour décider s'il tient dans sa case. */
const textWidth = (label: string, size = 12) => label.length * size * 0.6;

export function EcgChart({
  rrMs,
  minRrMs,
  maxRrMs,
  phasePercent,
  phaseUncertainty,
  temporalResolutionMs,
  scannerLabel,
  candidates,
}: EcgChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const hatchId = `unc-${uid}`;

  const fromMs = -200;
  const toMs = Math.max(rrMs, maxRrMs) + 150;
  const x = scaleLinear().domain([fromMs, toMs]).range([LEFT, W - RIGHT]);
  const y = scaleLinear().domain([-0.35, 1.1]).range([TRACE_BOTTOM, TRACE_TOP]);

  const toPath = (pts: { tMs: number; amplitude: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.tMs).toFixed(1)},${y(p.amplitude).toFixed(1)}`).join("");

  const mainPath = toPath(illustrativeEcg(rrMs, fromMs, toMs));
  const hasSpread = maxRrMs - minRrMs > 8;
  const ghostShort = hasSpread ? toPath(illustrativeEcg(minRrMs, minRrMs - 260, toMs)) : null;
  const ghostLong = hasSpread ? toPath(illustrativeEcg(maxRrMs, minRrMs - 260, toMs)) : null;

  const qt = illustrativeQtMs(rrMs);
  const phases = illustrativePhases(rrMs);
  const centerMs = phaseToMs(phasePercent, rrMs);
  const tr = temporalResolutionMs;
  const footprint = tr ? reconstructionWindow(centerMs, tr) : null;
  const half = (tr ?? 0) / 2;

  const grid: number[] = [];
  for (let t = Math.ceil(fromMs / 40) * 40; t <= toMs; t += 40) grid.push(t);
  const msTicks: number[] = [];
  for (let t = 0; t <= toMs; t += 100) msTicks.push(t);
  const pctTicks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  /** Coordonnées d'une fenêtre, limitée au cycle [0, R–R]. */
  const span = (w: TimeWindow) => {
    const x1 = x(Math.max(0, w.startMs));
    const x2 = x(Math.min(rrMs, w.endMs));
    return x2 > x1 ? { x1, x2 } : null;
  };

  const solidBand = (w: TimeWindow, laneY: number, fill: string, textColor: string, label: string) => {
    const s = span(w);
    if (!s) return null;
    const fits = textWidth(label) + 14 <= s.x2 - s.x1;
    return (
      <g key={`${laneY}-${label}`}>
        <title>{`${label} : ${Math.round(w.startMs)}–${Math.round(w.endMs)} ms`}</title>
        <rect x={s.x1} y={laneY} width={s.x2 - s.x1} height={LANE_H} rx={6} fill={fill} />
        {fits && (
          <text x={(s.x1 + s.x2) / 2} y={laneY + 15} textAnchor="middle" fontSize={12} fontWeight={700} fill={textColor}>
            {label}
          </text>
        )}
      </g>
    );
  };

  const outlinedBand = (c: Candidate) => {
    const s = span(c.window);
    if (!s) return null;
    const col = c.tone === "good" ? C.good : C.caution;
    const fits = textWidth(c.label) + 14 <= s.x2 - s.x1;
    return (
      <g key={`cand-${c.label}`}>
        <title>{`${c.label} : ${Math.round(c.window.startMs)}–${Math.round(c.window.endMs)} ms`}</title>
        <rect x={s.x1} y={LANE2_Y} width={s.x2 - s.x1} height={LANE_H} rx={6}
          fill={col.fill} fillOpacity={0.16} stroke={col.fill} strokeWidth={1.5} />
        {fits && (
          <text x={(s.x1 + s.x2) / 2} y={LANE2_Y + 15} textAnchor="middle" fontSize={12} fontWeight={700} fill={col.text}>
            {c.label}
          </text>
        )}
      </g>
    );
  };

  const laneLabel = (laneY: number, text: string) => (
    <text x={LEFT - 12} y={laneY + 15} textAnchor="end" fontSize={11.5} fontWeight={600} fill={C.muted}>
      {text}
    </text>
  );

  const track = (laneY: number) => (
    <rect x={x(0)} y={laneY} width={x(rrMs) - x(0)} height={LANE_H} rx={6} fill={C.track} />
  );

  /* Libellé de l'empreinte, placé du côté où il y a de la place */
  const fpX1 = footprint ? x(footprint.startMs) : x(0);
  const fpX2 = footprint ? x(footprint.endMs) : x(0);
  return (
    <figure className="m-0">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        {footprint ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 font-semibold text-violet-800">
            <i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: C.footprint }} />
            {scannerLabel}
            <span className="font-mono">{tr} ms</span>
            <span className="font-normal text-violet-600">·</span>
            <span className="font-mono">
              {Math.round(footprint.startMs)}–{Math.round(footprint.endMs)} ms
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-500">
            {scannerLabel} : résolution temporelle non renseignée
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
          Phase <span className="font-mono">{Math.round(phasePercent)} % · {Math.round(centerMs)} ms</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" role="img"
        aria-label={`ECG pédagogique, R–R ${Math.round(rrMs)} ms (plage ${Math.round(minRrMs)}–${Math.round(maxRrMs)} ms), phase ${Math.round(phasePercent)} %`}>
        <defs>
          <pattern id={hatchId} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={6} height={6} fill={C.unc} fillOpacity={0.08} />
            <line x1={0} y1={0} x2={0} y2={6} stroke={C.unc} strokeWidth={1.4} strokeOpacity={0.45} />
          </pattern>
        </defs>

        {/* ---------- Axe en % du R–R ---------- */}
        {pctTicks.map((p) => (
          <g key={`pct-${p}`}>
            <line x1={x((p / 100) * rrMs)} x2={x((p / 100) * rrMs)} y1={PAPER_TOP - 5} y2={PAPER_TOP} stroke={C.muted} />
            <text x={x((p / 100) * rrMs)} y={16} textAnchor="middle" fontSize={10.5} fill={C.muted} className="font-mono">
              {p}%
            </text>
          </g>
        ))}

        {/* ---------- Papier millimétré ---------- */}
        <rect x={LEFT} y={PAPER_TOP} width={W - LEFT - RIGHT} height={PAPER_BOTTOM - PAPER_TOP} fill={C.paper} rx={4} />
        {grid.map((t) => (
          <line key={`g-${t}`} x1={x(t)} x2={x(t)} y1={PAPER_TOP} y2={PAPER_BOTTOM}
            stroke={t % 200 === 0 ? C.gridLarge : C.gridSmall} strokeWidth={t % 200 === 0 ? 1 : 0.6} />
        ))}

        {/* ---------- Incertitude (hachures) ---------- */}
        {hasSpread && (
          <rect x={x(minRrMs)} y={PAPER_TOP} width={x(maxRrMs) - x(minRrMs)} height={PAPER_BOTTOM - PAPER_TOP} fill={`url(#${hatchId})`} />
        )}
        {footprint && hasSpread && (
          <rect x={x(phaseUncertainty.startMs - half)} y={PAPER_TOP}
            width={x(phaseUncertainty.endMs + half) - x(phaseUncertainty.startMs - half)}
            height={PAPER_BOTTOM - PAPER_TOP} fill={`url(#${hatchId})`} />
        )}

        {/* ---------- Empreinte sur le tracé + repères vers son couloir ---------- */}
        {footprint && (
          <g>
            <rect x={fpX1} y={PAPER_TOP} width={fpX2 - fpX1} height={PAPER_BOTTOM - PAPER_TOP}
              fill={C.footprint} fillOpacity={0.08} stroke={C.footprint} strokeWidth={2} rx={4} />
            <line x1={fpX1} x2={fpX1} y1={PAPER_BOTTOM} y2={LANE3_Y} stroke={C.footprint} strokeOpacity={0.45} strokeDasharray="3 3" />
            <line x1={fpX2} x2={fpX2} y1={PAPER_BOTTOM} y2={LANE3_Y} stroke={C.footprint} strokeOpacity={0.45} strokeDasharray="3 3" />
          </g>
        )}

        {/* ---------- Tracés ---------- */}
        {ghostShort && <path d={ghostShort} fill="none" stroke={C.ghost} strokeWidth={1.1} strokeDasharray="3 3" />}
        {ghostLong && <path d={ghostLong} fill="none" stroke={C.ghost} strokeWidth={1.1} strokeDasharray="3 3" />}
        <path d={mainPath} fill="none" stroke={C.trace} strokeWidth={2.2} strokeLinejoin="round" />

        {/* ---------- Annotations des ondes ---------- */}
        <text x={x(0)} y={y(1.0) - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.muted}>R</text>
        <text x={x(rrMs)} y={y(1.0) - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.muted}>R′</text>
        <text x={x(rrMs - 165)} y={y(0.13) - 10} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.muted}>P</text>
        <text x={x(qt - 105)} y={y(0.3) - 10} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.muted}>T</text>
        <text x={x(0) + 26} y={y(-0.24) + 4} fontSize={11} fontWeight={600} fill={C.muted}>QRS</text>

        {/* ---------- Accolade R–R ---------- */}
        <g stroke={C.trace} strokeWidth={1}>
          <line x1={x(0)} x2={x(rrMs)} y1={BRACKET_Y} y2={BRACKET_Y} />
          <line x1={x(0)} x2={x(0)} y1={BRACKET_Y - 5} y2={BRACKET_Y + 5} />
          <line x1={x(rrMs)} x2={x(rrMs)} y1={BRACKET_Y - 5} y2={BRACKET_Y + 5} />
        </g>
        <rect x={(x(0) + x(rrMs)) / 2 - 52} y={BRACKET_Y - 9} width={104} height={18} rx={4} fill="white" />
        <text x={(x(0) + x(rrMs)) / 2} y={BRACKET_Y + 4} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.trace} className="font-mono">
          R–R {Math.round(rrMs)} ms
        </text>

        {/* ---------- Couloir 1 : phases (ILLUS) ---------- */}
        {laneLabel(LANE1_Y, "Phases")}
        {track(LANE1_Y)}
        {solidBand(phases.systole, LANE1_Y, C.systole.fill, C.systole.text, "Systole")}
        {solidBand(phases.endSystole, LANE1_Y, C.endSystole.fill, C.endSystole.text, "Télésystole")}
        {solidBand(phases.diastole, LANE1_Y, C.diastole.fill, C.diastole.text, "Diastole")}

        {/* ---------- Couloir 2 : fenêtres candidates (HYP) ---------- */}
        {laneLabel(LANE2_Y, "Fenêtres")}
        {track(LANE2_Y)}
        {candidates.map(outlinedBand)}

        {/* ---------- Couloir 3 : empreinte du scanner ---------- */}
        {laneLabel(LANE3_Y, "Scanner")}
        {track(LANE3_Y)}
        {footprint && hasSpread && (
          <rect x={x(phaseUncertainty.startMs - half)} y={LANE3_Y}
            width={x(phaseUncertainty.endMs + half) - x(phaseUncertainty.startMs - half)}
            height={LANE_H} rx={6} fill={`url(#${hatchId})`} />
        )}
        {footprint && (
          <rect x={fpX1} y={LANE3_Y} width={fpX2 - fpX1} height={LANE_H} rx={6} fill={C.footprint}>
            <title>{`${scannerLabel} · ${tr} ms · ${Math.round(footprint.startMs)}–${Math.round(footprint.endMs)} ms`}</title>
          </rect>
        )}

        {/* ---------- Axe en ms ---------- */}
        {msTicks.map((t) => (
          <g key={`ms-${t}`}>
            <line x1={x(t)} x2={x(t)} y1={AXIS_Y - 6} y2={AXIS_Y - 2} stroke={C.muted} />
            <text x={x(t)} y={AXIS_Y + 10} textAnchor="middle" fontSize={10.5} fill={C.muted} className="font-mono">{t}</text>
          </g>
        ))}
        <text x={W - RIGHT} y={AXIS_Y + 26} textAnchor="end" fontSize={10.5} fill={C.muted}>ms après R</text>
      </svg>

      {/* ---------- Légende ---------- */}
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <Swatch style={{ background: C.systole.fill }} label="Systole" />
        <Swatch style={{ background: C.endSystole.fill }} label="Télésystole" />
        <Swatch style={{ background: C.diastole.fill }} label="Diastole" />
        <Swatch style={{ background: `${C.good.fill}29`, border: `1.5px solid ${C.good.fill}` }} label="Fenêtre candidate" />
        <Swatch style={{ background: `${C.caution.fill}29`, border: `1.5px solid ${C.caution.fill}` }} label="Alternative / prudence" />
        <Swatch style={{ background: C.footprint }} label="Empreinte de reconstruction" />
        <Swatch style={{ background: `repeating-linear-gradient(45deg, ${C.unc}73 0 2px, transparent 2px 5px)`, border: `1px solid ${C.unc}` }} label="Incertitude (variabilité)" />
      </figcaption>
    </figure>
  );
}

function Swatch({ style, label }: { style: React.CSSProperties; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className="inline-block h-2.5 w-4 rounded-sm" style={style} />
      {label}
    </span>
  );
}
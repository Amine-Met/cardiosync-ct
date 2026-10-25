import { scaleLinear } from "d3-scale";
import type { BolusTimeline, EnhancementPoint } from "@app/core";
import { fmt } from "./ui";

interface InjectionChartProps {
  curve: EnhancementPoint[];
  timeline: BolusTimeline;
  injectionDurationS: number;
  flushDurationS: number;
  thresholdHu: number;
  arrivalS: number;
  durationS: number;
}

const W = 1000;
const LEFT = 92;
const RIGHT = 20;
const TOP = 16;
const PLOT_BOTTOM = 262;
const LANE_Y = 300;
const LANE_H = 20;
const H = LANE_Y + LANE_H + 34;

const C = {
  grid: "#E2E8F0",
  muted: "#64748B",
  aorta: "#0C6B73",
  contrast: "#D46F22",
  flush: "#94A3B8",
  scan: "#7446D0",
  track: "#F1F5F9",
};

const textWidth = (s: string, size = 12) => s.length * size * 0.6;

export function InjectionChart({
  curve, timeline, injectionDurationS, flushDurationS, thresholdHu, arrivalS, durationS,
}: InjectionChartProps) {
  const yMax = Math.max(500, Math.ceil((timeline.peakHu + 60) / 100) * 100);
  const x = scaleLinear().domain([0, durationS]).range([LEFT, W - RIGHT]);
  const y = scaleLinear().domain([0, yMax]).range([PLOT_BOTTOM, TOP]);

  const line = curve.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.tS).toFixed(1)},${y(p.hu).toFixed(1)}`).join("");
  const last = curve.at(-1)?.tS ?? durationS;
  const area = `${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`;

  const huTicks: number[] = [];
  for (let v = 0; v <= yMax; v += 100) huTicks.push(v);
  const tTicks: number[] = [];
  for (let t = 0; t <= durationS; t += 5) tTicks.push(t);

  const contrastLabel = `Contraste ${fmt(injectionDurationS, 1)} s`;
  const flushLabel = `NaCl ${fmt(flushDurationS, 1)} s`;
  const cx1 = x(0), cx2 = x(injectionDurationS), fx2 = x(injectionDurationS + flushDurationS);

  return (
    <figure className="m-0">
      {/* Chiffres de la chronologie, hors du graphique pour ne rien superposer */}
      <div className="mb-2 flex flex-wrap gap-2 text-sm">
        {timeline.triggerS !== null ? (
          <>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
              Déclenchement <span className="font-mono">{fmt(timeline.triggerS, 1)} s</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 font-semibold text-violet-800">
              <i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: C.scan }} />
              Acquisition <span className="font-mono">{fmt(timeline.scanStartS!, 1)}–{fmt(timeline.scanEndS!, 1)} s</span>
            </span>
            {timeline.huAtStart !== null && timeline.huAtEnd !== null && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
                HU modèle <span className="font-mono">{fmt(timeline.huAtStart)} → {fmt(timeline.huAtEnd)}</span>
              </span>
            )}
          </>
        ) : (
          <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 font-semibold text-red-700">
            Seuil de déclenchement jamais atteint
          </span>
        )}
        <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 font-semibold text-teal-800">
          Pic modélisé <span className="font-mono">≈ {fmt(timeline.peakHu)} HU à {fmt(timeline.peakS, 1)} s</span>
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" role="img"
        aria-label={`Courbe de rehaussement illustrative, pic ${Math.round(timeline.peakHu)} HU`}>
        {/* Grille et axe HU */}
        {huTicks.map((v) => (
          <g key={`hu-${v}`}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke={C.grid} strokeWidth={v === 0 ? 1.2 : 0.8} />
            <text x={LEFT - 10} y={y(v) + 4} textAnchor="end" fontSize={10.5} fill={C.muted} className="font-mono">{v}</text>
          </g>
        ))}
        <text x={LEFT - 10} y={TOP - 4} textAnchor="end" fontSize={10.5} fontWeight={600} fill={C.muted}>HU</text>

        {/* Fenêtre d'acquisition */}
        {timeline.scanStartS !== null && timeline.scanEndS !== null && (
          <rect x={x(timeline.scanStartS)} y={TOP}
            width={Math.max(3, x(timeline.scanEndS) - x(timeline.scanStartS))} height={PLOT_BOTTOM - TOP}
            fill={C.scan} fillOpacity={0.12} stroke={C.scan} strokeWidth={2} rx={3} />
        )}

        {/* Arrivée du bolus (hypothèse) */}
        <line x1={x(arrivalS)} x2={x(arrivalS)} y1={TOP} y2={PLOT_BOTTOM} stroke={C.muted} strokeDasharray="2 4" />

        {/* Seuil de déclenchement */}
        <line x1={LEFT} x2={W - RIGHT} y1={y(thresholdHu)} y2={y(thresholdHu)} stroke={C.muted} strokeDasharray="5 4" />
        <text x={W - RIGHT - 4} y={y(thresholdHu) - 6} textAnchor="end" fontSize={10.5} fill={C.muted}>
          seuil {thresholdHu} HU
        </text>

        {/* Courbe aortique illustrative */}
        <path d={area} fill={C.aorta} fillOpacity={0.08} />
        <path d={line} fill="none" stroke={C.aorta} strokeWidth={2.6} strokeLinejoin="round" />
        <circle cx={x(timeline.peakS)} cy={y(timeline.peakHu)} r={4.5} fill={C.aorta} />
        {timeline.triggerS !== null && (
          <circle cx={x(timeline.triggerS)} cy={y(thresholdHu)} r={4.5} fill="white" stroke="#14202E" strokeWidth={2} />
        )}

        {/* Axe du temps */}
        {tTicks.map((t) => (
          <g key={`t-${t}`}>
            <line x1={x(t)} x2={x(t)} y1={PLOT_BOTTOM} y2={PLOT_BOTTOM + 4} stroke={C.muted} />
            <text x={x(t)} y={PLOT_BOTTOM + 18} textAnchor="middle" fontSize={10.5} fill={C.muted} className="font-mono">{t}</text>
          </g>
        ))}

        {/* Couloir injecteur */}
        <text x={LEFT - 12} y={LANE_Y + 14} textAnchor="end" fontSize={11.5} fontWeight={600} fill={C.muted}>Injecteur</text>
        <rect x={LEFT} y={LANE_Y} width={W - LEFT - RIGHT} height={LANE_H} rx={6} fill={C.track} />
        <rect x={cx1} y={LANE_Y} width={cx2 - cx1} height={LANE_H} rx={6} fill={C.contrast} />
        {textWidth(contrastLabel) + 14 <= cx2 - cx1 && (
          <text x={(cx1 + cx2) / 2} y={LANE_Y + 14} textAnchor="middle" fontSize={12} fontWeight={700} fill="white">{contrastLabel}</text>
        )}
        {flushDurationS > 0 && (
          <>
            <rect x={cx2} y={LANE_Y} width={fx2 - cx2} height={LANE_H} rx={6} fill={C.flush} />
            {textWidth(flushLabel) + 14 <= fx2 - cx2 && (
              <text x={(cx2 + fx2) / 2} y={LANE_Y + 14} textAnchor="middle" fontSize={12} fontWeight={700} fill="white">{flushLabel}</text>
            )}
          </>
        )}
        <text x={W - RIGHT} y={LANE_Y + LANE_H + 22} textAnchor="end" fontSize={10.5} fill={C.muted}>
          secondes depuis le début de l'injection
        </text>
      </svg>

      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <Swatch color={C.aorta} label="Rehaussement aortique (modèle)" />
        <Swatch color={C.contrast} label="Injection de contraste" />
        <Swatch color={C.flush} label="Rinçage NaCl" />
        <Swatch color={C.scan} label="Fenêtre d'acquisition" />
        <span>┄ Seuil de déclenchement</span>
        <span>┆ Arrivée du bolus (hypothèse)</span>
        <span>○ Déclenchement</span>
      </figcaption>
    </figure>
  );
}

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className="inline-block h-2.5 w-4 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}
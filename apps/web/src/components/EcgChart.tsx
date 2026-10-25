import { scaleLinear } from "d3-scale";
import {
  illustrativeEcg,
  illustrativePhases,
  phaseToMs,
  reconstructionWindow,
  type TimeWindow,
} from "@app/core";

interface EcgChartProps {
  rrMs: number;
  minRrMs: number;
  maxRrMs: number;
  phasePercent: number;
  phaseUncertainty: TimeWindow;
  temporalResolutionMs: number | null;
  scannerLabel: string;
    candidates: { window: TimeWindow; label: string; tone: "good" | "caution" }[];      
}

const W = 1000;
const H = 310;
const LEFT = 56;
const RIGHT = 16;
const TRACE_TOP = 44;
const TRACE_BOTTOM = 190;
const LANE_Y = 204;
const LANE_H = 22;
const LANE2_Y = 232;
const AXIS_Y = 270;

const COLORS = {
  paper: "#FFFBFA",
  gridSmall: "#F6DEDB",
  gridLarge: "#EDC2BE",
  trace: "#14202E",
  ghost: "#8A96A6",
  uncertainty: "rgba(88, 100, 118, 0.18)",
  systole: "#F4BE8C",
  endSystole: "#D46F22",
  diastole: "#3C7FC4",
  footprint: "#7446D0",
  good: "#23915A",
  caution: "#D9A21B",
};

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
  const fromMs = -200;
  const toMs = Math.max(rrMs, maxRrMs) + 150;
  const x = scaleLinear().domain([fromMs, toMs]).range([LEFT, W - RIGHT]);
  const y = scaleLinear().domain([-0.35, 1.1]).range([TRACE_BOTTOM, TRACE_TOP]);

  const toPath = (points: { tMs: number; amplitude: number }[]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.tMs).toFixed(1)},${y(p.amplitude).toFixed(1)}`).join("");

  const mainPath = toPath(illustrativeEcg(rrMs, fromMs, toMs));
  const hasSpread = maxRrMs - minRrMs > 8;
  const ghostShort = hasSpread ? toPath(illustrativeEcg(minRrMs, minRrMs - 260, toMs)) : null;
  const ghostLong = hasSpread ? toPath(illustrativeEcg(maxRrMs, minRrMs - 260, toMs)) : null;

  const phases = illustrativePhases(rrMs);
  const centerMs = phaseToMs(phasePercent, rrMs);
  const footprint = temporalResolutionMs ? reconstructionWindow(centerMs, temporalResolutionMs) : null;
  const half = (temporalResolutionMs ?? 0) / 2;

  const grid: number[] = [];
  for (let t = Math.ceil(fromMs / 40) * 40; t <= toMs; t += 40) grid.push(t);
  const msTicks: number[] = [];
  for (let t = 0; t <= toMs; t += 100) msTicks.push(t);
  const pctTicks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  const band = (w: TimeWindow, color: string, label: string) => {
    const x1 = x(Math.max(0, w.startMs));
    const x2 = x(Math.min(rrMs, w.endMs));
    if (x2 <= x1) return null;
    return (
      <g key={label}>
        <rect x={x1} y={LANE_Y} width={x2 - x1} height={LANE_H} rx={5} fill={color} />
        {x2 - x1 > 60 && (
          <text x={(x1 + x2) / 2} y={LANE_Y + 15} textAnchor="middle" fontSize={12} fontWeight={700} fill="white">
            {label}
          </text>
        )}
      </g>
    );
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`ECG pédagogique, R–R ${Math.round(rrMs)} ms (plage ${Math.round(minRrMs)}–${Math.round(maxRrMs)} ms), phase ${phasePercent} %`}
    >
      {/* Papier millimétré */}
      <rect x={LEFT} y={TRACE_TOP - 10} width={W - LEFT - RIGHT} height={TRACE_BOTTOM - TRACE_TOP + 10} fill={COLORS.paper} />
      {grid.map((t) => (
        <line
          key={t}
          x1={x(t)} x2={x(t)} y1={TRACE_TOP - 10} y2={TRACE_BOTTOM}
          stroke={t % 200 === 0 ? COLORS.gridLarge : COLORS.gridSmall}
          strokeWidth={t % 200 === 0 ? 1 : 0.6}
        />
      ))}

      {/* Incertitude : position possible de R′ */}
      {hasSpread && (
        <rect
          x={x(minRrMs)} y={TRACE_TOP - 10}
          width={x(maxRrMs) - x(minRrMs)} height={TRACE_BOTTOM - TRACE_TOP + 10}
          fill={COLORS.uncertainty}
        />
      )}

      {/* Phases physiologiques (ILLUS) */}
      <text x={LEFT - 8} y={LANE_Y + 15} textAnchor="end" fontSize={11} className="fill-slate-500">Phases</text>
      {band(phases.systole, COLORS.systole, "Systole")}
      {band(phases.endSystole, COLORS.endSystole, "Télésystole")}
      {band(phases.diastole, COLORS.diastole, "Diastole")}

        {/* Fenêtres candidates (HYP) */}
      <text x={LEFT - 8} y={LANE2_Y + 15} textAnchor="end" fontSize={11} className="fill-slate-500">Fenêtres</text>
      {candidates.map((c) => band(c.window, c.tone === "good" ? COLORS.good : COLORS.caution, c.label))}

      {/* Incertitude : position possible de l'empreinte */}
      {footprint && hasSpread && (
        <rect
          x={x(phaseUncertainty.startMs - half)} y={TRACE_TOP - 10}
          width={x(phaseUncertainty.endMs + half) - x(phaseUncertainty.startMs - half)}
          height={LANE2_Y + LANE_H + 4 - (TRACE_TOP - 10)}
          fill={COLORS.uncertainty}
        />
      )}

      {/* Empreinte temporelle du scanner */}
      {footprint && (
        <g>
          <rect
            x={x(footprint.startMs)} y={TRACE_TOP - 10}
            width={x(footprint.endMs) - x(footprint.startMs)}
            height={LANE2_Y + LANE_H + 4 - (TRACE_TOP - 10)}
            rx={5} fill={COLORS.footprint} fillOpacity={0.1}
            stroke={COLORS.footprint} strokeWidth={2.2}
          />
          <text x={x(centerMs)} y={TRACE_TOP - 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={COLORS.footprint}>
            {scannerLabel} · {temporalResolutionMs} ms
          </text>
        </g>
      )}

      {/* Battements fantômes : R–R le plus court et le plus long */}
      {ghostShort && <path d={ghostShort} fill="none" stroke={COLORS.ghost} strokeWidth={1.2} strokeDasharray="3 3" />}
      {ghostLong && <path d={ghostLong} fill="none" stroke={COLORS.ghost} strokeWidth={1.2} strokeDasharray="3 3" />}

      {/* Tracé principal */}
      <path d={mainPath} fill="none" stroke={COLORS.trace} strokeWidth={2.2} strokeLinejoin="round" />
      <text x={x(0)} y={y(1.1) - 4} textAnchor="middle" fontSize={12} fontWeight={700} className="fill-slate-500">R</text>
      <text x={x(rrMs)} y={y(1.1) - 4} textAnchor="middle" fontSize={12} fontWeight={700} className="fill-slate-500">R′</text>

      {/* Axe en % du R–R moyen */}
      {pctTicks.map((p) => (
        <text key={p} x={x((p / 100) * rrMs)} y={14} textAnchor="middle" fontSize={10} className="fill-slate-500 font-mono">
          {p}%
        </text>
      ))}

      {/* Axe en ms */}
      {msTicks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={AXIS_Y - 12} y2={AXIS_Y - 8} className="stroke-slate-400" />
          <text x={x(t)} y={AXIS_Y + 4} textAnchor="middle" fontSize={10} className="fill-slate-500 font-mono">{t}</text>
        </g>
      ))}
      <text x={W - RIGHT} y={AXIS_Y + 22} textAnchor="end" fontSize={10.5} className="fill-slate-500">ms après R</text>
    </svg>
  );
}
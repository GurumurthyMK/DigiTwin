'use client';

/** Minimal accessible SVG charts. Static geometry (no animation libraries);
 *  entrance motion comes from parent components. Every chart exposes a
 *  text summary for screen readers via role="img" + aria-label.
 */

import { useTheme } from '@/lib/theme';

const INDIGO = '#6D5DFB';
const CYAN = '#42D9FF';
const CYAN_LIGHT = '#0B7EA8';
const GRID_DARK = 'rgba(255, 255, 255, 0.07)';
const GRID_LIGHT = 'rgba(20, 23, 31, 0.1)';
const AXIS_DARK = '#79839A';
const AXIS_LIGHT = '#667085';

interface Point {
  x: string;
  y: number;
}

function niceMax(values: number[]): number {
  const max = Math.max(...values, 1);
  const magnitude = 10 ** Math.floor(Math.log10(max));
  return Math.ceil(max / magnitude) * magnitude;
}

export function AreaChart({
  data,
  height = 180,
  label,
  summary,
  formatX,
}: {
  data: Point[];
  height?: number;
  label: string;
  summary: string;
  formatX?: (x: string, i: number) => string;
}) {
  const { theme } = useTheme();
  const GRID = theme === 'dark' ? GRID_DARK : GRID_LIGHT;
  const AXIS = theme === 'dark' ? AXIS_DARK : AXIS_LIGHT;
  const W = 640;
  const H = height;
  const PAD = { l: 36, r: 8, t: 10, b: 22 };
  const max = niceMax(data.map((d) => d.y));
  const stepX = data.length > 1 ? (W - PAD.l - PAD.r) / (data.length - 1) : 0;
  const px = (i: number) => PAD.l + i * stepX;
  const py = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max);
  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)},${py(d.y).toFixed(1)}`).join(' ');
  const area = `${line} L${px(data.length - 1).toFixed(1)},${(H - PAD.b).toFixed(1)} L${px(0).toFixed(1)},${(H - PAD.b).toFixed(1)} Z`;
  const allZero = data.every((d) => d.y === 0);
  // An all-zero series should not invent a 0.5/1.0 scale.
  const ticks = allZero ? [0] : [0, max / 2, max];

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}. ${summary}`}>
        <defs>
          <linearGradient id="dt-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={INDIGO} stopOpacity="0.45" />
            <stop offset="100%" stopColor={INDIGO} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={py(t)} y2={py(t)} stroke={GRID} strokeWidth="1" />
            <text x={PAD.l - 6} y={py(t) + 3.5} textAnchor="end" fontSize="10" fill={AXIS}>
              {t >= 1000 ? `${Math.round(t / 100) / 10}k` : t}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#dt-area)" />
        <path d={line} fill="none" stroke={INDIGO} strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) =>
          i % Math.ceil(data.length / 6) === 0 || i === data.length - 1 ? (
            <text key={i} x={px(i)} y={H - 6} textAnchor="middle" fontSize="10" fill={AXIS}>
              {formatX ? formatX(d.x, i) : d.x}
            </text>
          ) : null,
        )}
      </svg>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

export function Sparkline({
  values,
  width = 120,
  height = 36,
  label,
}: {
  values: number[];
  width?: number;
  height?: number;
  label: string;
}) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const { theme } = useTheme();
  const upColor = theme === 'dark' ? CYAN : CYAN_LIGHT;
  if (values.length < 2) {
    return (
      <span className="text-xs text-[#79839A]" role="img" aria-label={`${label}: not enough data yet`}>
        —
      </span>
    );
  }
  const px = (i: number) => 2 + (i / (values.length - 1)) * (width - 4);
  const py = (v: number) => 2 + (height - 4) * (1 - (v - min) / span);
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ');
  const up = values[values.length - 1] >= values[0];
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${label}: ${up ? 'trending up' : 'trending down'}, ${values[0]} to ${values[values.length - 1]}`}
    >
      <path d={line} fill="none" stroke={up ? upColor : '#FFB84D'} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={px(values.length - 1)} cy={py(values[values.length - 1])} r="2.5" fill={up ? upColor : '#FFB84D'} />
    </svg>
  );
}

export function BarRow({ label, value, max, display }: { label: string; value: number; max: number; display: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="truncate text-[13px] text-white">{label}</span>
        <span className="shrink-0 text-xs tabular-nums text-[#9AA3B2]">{display}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="img" aria-label={`${label}: ${display}`}>
        <div className="h-full rounded-full bg-gradient-to-r from-[#6D5DFB] to-[#42D9FF]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

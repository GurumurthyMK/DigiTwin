'use client';

/** Skill radar: current confidence vs roadmap targets on one shape.
 *  The gap between the two polygons IS the development story — no fake
 *  precision, both series labeled with their provenance.
 */

const INDIGO = '#6D5DFB';
const CYAN = '#42D9FF';

export interface RadarSkill {
  name: string;
  confidence: number;
  target: number | null;
}

export function SkillRadar({ skills, size = 240 }: { skills: RadarSkill[]; size?: number }) {
  const shown = skills.slice(0, 8);
  const n = shown.length;
  if (n < 3) {
    return (
      <p className="text-[13px] text-[#79839A]" role="img" aria-label="Skill radar needs at least three skills">
        Add at least three skills to draw the radar.
      </p>
    );
  }
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 34;
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (i: number, v: number) => {
    const r = (Math.max(0, Math.min(100, v)) / 100) * R;
    return `${(cx + r * Math.cos(angle(i))).toFixed(1)},${(cy + r * Math.sin(angle(i))).toFixed(1)}`;
  };
  const ring = (frac: number) =>
    shown.map((_, i) => pt(i, frac * 100)).join(' ');
  const current = shown.map((s, i) => pt(i, s.confidence)).join(' ');
  const targets = shown.filter((s) => s.target !== null);
  const summary = shown
    .map((s) => `${s.name} ${s.confidence}${s.target !== null ? ` of ${s.target}` : ''}`)
    .join(', ');

  return (
    <figure>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width="100%"
        style={{ maxWidth: size }}
        role="img"
        aria-label={`Skill radar. ${summary}`}
        className="mx-auto"
      >
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={ring(f)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        ))}
        {shown.map((s, i) => (
          <line
            key={s.name}
            x1={cx}
            y1={cy}
            x2={pt(i, 100).split(',')[0]}
            y2={pt(i, 100).split(',')[1]}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
        ))}
        {targets.length > 0 && (
          <polygon
            points={shown.map((s, i) => pt(i, s.target ?? s.confidence)).join(' ')}
            fill="none"
            stroke={CYAN}
            strokeWidth="1.5"
            strokeDasharray="5 4"
            opacity="0.9"
          />
        )}
        <polygon points={current} fill="rgba(109,93,251,0.25)" stroke={INDIGO} strokeWidth="2" strokeLinejoin="round" />
        {shown.map((s, i) => (
          <g key={s.name}>
            <circle cx={pt(i, s.confidence).split(',')[0]} cy={pt(i, s.confidence).split(',')[1]} r="3" fill={INDIGO} />
            <text
              x={pt(i, 118).split(',')[0]}
              y={pt(i, 118).split(',')[1]}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="10.5"
              fill="#9AA3B2"
            >
              {s.name.length > 12 ? `${s.name.slice(0, 11)}…` : s.name}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex items-center justify-center gap-4 text-[11px] text-[#79839A]">
        <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm bg-[#6D5DFB]" aria-hidden /> now</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-0 w-4 border-t-2 border-dashed border-[#42D9FF]" aria-hidden /> roadmap target</span>
      </figcaption>
    </figure>
  );
}

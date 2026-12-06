'use client';

export type RacePoint = { t: number; a: number; b: number };

export function RaceChart({ points, aName, bName }: { points: RacePoint[]; aName: string; bName: string }) {
  const W = 640, H = 180, P = 8;
  if (points.length < 2) {
    return <div className="grid h-[180px] place-items-center rounded-2xl bg-haze text-[14px] text-slate">The race line fills in while you watch.</div>;
  }
  const t0 = points[0].t, t1 = points[points.length - 1].t;
  const vals = points.flatMap((p) => [p.a, p.b]).concat(1000);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.15, 0.5);
  lo -= pad; hi += pad;
  const x = (t: number) => P + ((t - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const y = (v: number) => P + (1 - (v - lo) / (hi - lo)) * (H - 2 * P);
  const line = (k: 'a' | 'b') => points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}`).join(' ');
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[180px] w-full" preserveAspectRatio="none" role="img" aria-label={`Portfolio value over time for ${aName} and ${bName}`}>
        <line x1={P} x2={W - P} y1={y(1000)} y2={y(1000)} className="stroke-mist" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        <path d={line('b')} fill="none" className="stroke-ink" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <path d={line('a')} fill="none" className="stroke-accent" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-2 flex gap-4 text-[13px] text-slate">
        <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-4 rounded-full bg-accent" />{aName}</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-4 rounded-[10px] bg-ink" />{bName}</span>
        <span className="ml-auto">Dashed line is the $1,000 start</span>
      </figcaption>
    </figure>
  );
}

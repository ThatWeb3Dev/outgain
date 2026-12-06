'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COIN_BY_SYMBOL } from '@/lib/coins';
import { formatPrice } from '@/lib/game';
import { api } from '@/lib/client/api';
import { useCoinMap } from './coins-context';
import { Delta, Spinner, TokenMark } from './ui';

let opener: ((symbol: string) => void) | null = null;
/** Opens the price chart popup for an asset from anywhere in the app. */
export function openChart(symbol: string) {
  opener?.(symbol);
}

const RANGES = ['1D', '7D', '1M', '3M'] as const;
type Range = (typeof RANGES)[number];

export function ChartModalHost() {
  const [symbol, setSymbol] = useState<string | null>(null);
  useEffect(() => {
    opener = setSymbol;
    return () => { opener = null; };
  }, []);
  useEffect(() => {
    if (!symbol) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setSymbol(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [symbol]);
  if (!symbol) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-night/50 p-3 backdrop-blur-sm" onClick={() => setSymbol(null)}>
      <div role="dialog" aria-modal="true" aria-label={`${symbol} price chart`} className="modal-in w-full max-w-2xl rounded-2xl border border-mist bg-paper p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <ChartBody symbol={symbol} onClose={() => setSymbol(null)} />
      </div>
    </div>
  );
}

function ChartBody({ symbol, onClose }: { symbol: string; onClose: () => void }) {
  const coin = COIN_BY_SYMBOL[symbol];
  const live = useCoinMap()[symbol];
  const [range, setRange] = useState<Range>('1D');
  const [points, setPoints] = useState<[number, number][] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setPoints(null);
    setErr(null);
    api<{ points: [number, number][] }>(`/api/chart?symbol=${symbol}&range=${range}`)
      .then((r) => alive && (r.points.length > 1 ? setPoints(r.points) : setErr('No price history for this range yet.')))
      .catch((e) => alive && setErr(e.message));
    return () => { alive = false; };
  }, [symbol, range]);

  const first = points?.[0]?.[1];
  const last = live?.price ?? points?.[points.length - 1]?.[1];
  const change = first && last ? ((last - first) / first) * 100 : null;

  return (
    <>
      <div className="flex items-start gap-3">
        <TokenMark symbol={symbol} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[20px] font-medium tracking-tight">{coin?.name ?? symbol}</h2>
            <span className="font-mono text-[13px] text-slate">{symbol}</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-[28px] font-medium tabular-nums tracking-tight">{last ? formatPrice(last) : '—'}</span>
            <Delta value={change} className="text-[15px]" />
            <span className="text-[13px] text-slate">over {range === '1D' ? '24 hours' : range === '7D' ? '7 days' : range === '1M' ? '30 days' : '90 days'}</span>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close chart" className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-haze hover:text-ink">✕</button>
      </div>
      <div className="mt-5 h-[260px]">
        {err ? <div className="grid h-full place-items-center text-slate">{err}</div>
          : !points ? <div className="grid h-full place-items-center text-slate"><Spinner /></div>
          : <AreaChart points={points} up={(change ?? 0) >= 0} />}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Chart range" className="inline-flex gap-1 rounded-xl border border-mist p-1">
          {RANGES.map((r) => (
            <button key={r} role="radio" aria-checked={r === range} onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1 font-mono text-[12px] ${r === range ? 'bg-ink text-paper' : 'text-steel hover:bg-haze'}`}>{r}</button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-slate">Pyth Network</span>
      </div>
    </>
  );
}

function AreaChart({ points, up }: { points: [number, number][]; up: boolean }) {
  const W = 640, H = 260, PX = 4, PY = 12;
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const { path, area, xs, ys, min, max } = useMemo(() => {
    const vals = points.map((p) => p[1]);
    let min = Math.min(...vals), max = Math.max(...vals);
    if (min === max) { min *= 0.99; max *= 1.01; }
    const t0 = points[0][0], t1 = points[points.length - 1][0];
    const xs = points.map((p) => PX + ((p[0] - t0) / Math.max(1, t1 - t0)) * (W - 2 * PX));
    const ys = points.map((p) => PY + (1 - (p[1] - min) / (max - min)) * (H - 2 * PY));
    const path = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
    return { path, area: `${path} L${xs[xs.length - 1]},${H} L${xs[0]},${H} Z`, xs, ys, min, max };
  }, [points]);

  function onMove(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
    setHover(best);
  }
  const color = up ? 'rgb(var(--gain))' : 'rgb(var(--loss))';
  const h = hover != null ? points[hover] : null;

  return (
    <div className="relative h-full">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full touch-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)}
        role="img" aria-label={`Price from ${formatPrice(points[0][1])} to ${formatPrice(points[points.length - 1][1])}, low ${formatPrice(min)}, high ${formatPrice(max)}`}>
        <defs>
          <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#area-fill)" />
        <path d={path} fill="none" stroke={color} strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <>
            <line x1={xs[hover]} x2={xs[hover]} y1={0} y2={H} className="stroke-mist" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            <circle cx={xs[hover]} cy={ys[hover]} r={4} fill={color} vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      <div className="pointer-events-none absolute left-0 top-0 font-mono text-[11px] text-slate">{formatPrice(max)}</div>
      <div className="pointer-events-none absolute bottom-0 left-0 font-mono text-[11px] text-slate">{formatPrice(min)}</div>
      {h && (
        <div className="pointer-events-none absolute right-0 top-0 rounded-lg border border-mist bg-paper px-2.5 py-1.5 text-right">
          <div className="text-[14px] font-medium tabular-nums">{formatPrice(h[1])}</div>
          <div className="font-mono text-[11px] text-slate">{new Date(h[0]).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      )}
    </div>
  );
}

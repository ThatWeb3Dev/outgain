'use client';
import { useState } from 'react';
import { COIN_BY_SYMBOL } from '@/lib/coins';
import { hashStr } from '@/lib/client/hash';
import { useCoinMap } from './coins-context';
import { HeroAvatar } from './hero-avatar';

export function TokenMark({ symbol, size = 32, className = '' }: { symbol: string; size?: number; className?: string }) {
  const coins = useCoinMap();
  const c = COIN_BY_SYMBOL[symbol];
  const src = c?.logo ? `/coins/${symbol}.svg` : coins[symbol]?.logo ?? null;
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} onError={() => setFailed(true)} className={`shrink-0 rounded-full bg-white p-[1px] ${className}`} style={{ width: size, height: size }} />;
  }
  const label = symbol.length > 4 ? symbol.slice(0, 3) : symbol;
  const hue = hashStr(symbol) % 360;
  return (
    <span aria-hidden className={`inline-grid shrink-0 place-items-center rounded-full font-mono font-medium text-white ${className}`}
      style={{ width: size, height: size, background: `hsl(${hue} 45% 42%)`, fontSize: size * (label.length > 3 ? 0.24 : 0.3) }}>
      {label}
    </span>
  );
}

/** Small square with a dot grid, used inside primary buttons. */
export function DotIcon({ tone = 'accent', size = 28 }: { tone?: 'accent' | 'ink'; size?: number }) {
  const dots = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const on = (x === 2 || y === 2) || (x + y) % 2 === 0;
    dots.push(<circle key={`${x}${y}`} cx={4 + x * 4} cy={4 + y * 4} r={on ? 1.05 : 0.55} fill="white" opacity={on ? 1 : 0.45} />);
  }
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-[7px] ${tone === 'accent' ? 'bg-accent' : 'bg-night'}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * 0.72} height={size * 0.72}>{dots}</svg>
    </span>
  );
}

/** Mono pill label, like the tags on a circuit diagram. */
export function Tag({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex w-fit items-center rounded-full border border-mist bg-paper px-2.5 py-0.5 font-mono text-[11px] text-steel ${className}`}>{children}</span>;
}

/** Every wallet gets its own original masked-hero avatar. */
export function Avatar({ wallet, size = 36 }: { wallet: string; size?: number }) {
  return <HeroAvatar wallet={wallet} size={size} />;
}

export function Segmented<T extends string | number>({
  options, value, onChange, label,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl border border-mist bg-paper p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-[14px] transition-colors ${o.value === value ? 'bg-ink text-paper' : 'text-steel hover:bg-haze hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Delta({ value, className = '' }: { value: number | null | undefined; className?: string }) {
  if (value == null || Number.isNaN(value)) return <span className={`text-slate ${className}`}>—</span>;
  const s = value > 0 ? '+' : value < 0 ? '−' : '';
  return <span className={`tabular-nums ${value > 0 ? 'text-gain' : value < 0 ? 'text-loss' : 'text-slate'} ${className}`}>{s}{Math.abs(value).toFixed(2)}%</span>;
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent align-[-2px]" aria-hidden />;
}

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function fmtLeft(ms: number) {
  if (ms <= 0) return '0:00';
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

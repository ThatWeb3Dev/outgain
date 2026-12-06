'use client';
import { BASKET_BUDGET } from '@/lib/coins';

/**
 * The race strip: two dotted bars pushing against each other.
 * The split point moves 8% for every 1% of lead in portfolio value.
 * Colours are fixed (orange vs. near-black) so it reads the same in light and dark mode.
 */
export function VersusBar({
  left, right, leftName, rightName, height = 64, compact = false,
}: { left: number; right: number; leftName: string; rightName: string; height?: number; compact?: boolean }) {
  const diffPct = ((left - right) / BASKET_BUDGET) * 100;
  const pos = Math.max(8, Math.min(92, 50 + diffPct * 8));
  const lp = ((left - BASKET_BUDGET) / BASKET_BUDGET) * 100;
  const rp = ((right - BASKET_BUDGET) / BASKET_BUDGET) * 100;
  const fmt = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}%`;
  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-night ring-1 ring-mist/60" style={{ height }} role="img"
      aria-label={`${leftName} ${fmt(lp)}, ${rightName} ${fmt(rp)}`}>
      <div className="dots absolute inset-0 opacity-60" />
      <div className="race-fill absolute inset-y-0 left-0 bg-accent" style={{ width: `${pos}%` }}>
        <div className="dots absolute inset-0" />
      </div>
      <div className="race-fill absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white" style={{ left: `${pos}%` }} />
      <div className={`absolute inset-0 flex items-center justify-between text-white ${compact ? 'px-3.5' : 'px-5'}`}>
        <div className="min-w-0">
          {!compact && <div className="truncate font-mono text-[11px] opacity-80">{leftName}</div>}
          <div className={` font-medium tracking-[-0.04em] tabular-nums ${compact ? 'text-[18px]' : 'text-[30px] leading-none'}`}>{fmt(lp)}</div>
        </div>
        <div className="min-w-0 text-right">
          {!compact && <div className="truncate font-mono text-[11px] opacity-80">{rightName}</div>}
          <div className={` font-medium tracking-[-0.04em] tabular-nums ${compact ? 'text-[18px]' : 'text-[30px] leading-none'}`}>{fmt(rp)}</div>
        </div>
      </div>
    </div>
  );
}

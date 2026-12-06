'use client';
import { useMemo, useState } from 'react';
import { ALLOC_STEP, BASKET_BUDGET, BASKET_SIZE, MIN_ALLOC } from '@/lib/coins';
import { formatPrice, type Basket } from '@/lib/game';
import type { CoinRow } from '@/lib/client/api';
import { Delta, TokenMark } from './ui';
import { GROUPS, type CoinGroup } from '@/lib/coins';
import { openChart } from './chart-modal';

/** Spreads the budget evenly across the picked coins, in $10 steps. */
export function evenSplit(symbols: string[]): Basket {
  if (!symbols.length) return [];
  const base = Math.floor(BASKET_BUDGET / symbols.length / ALLOC_STEP) * ALLOC_STEP;
  let rest = BASKET_BUDGET - base * symbols.length;
  return symbols.map((symbol) => {
    const extra = rest > 0 ? ALLOC_STEP : 0;
    rest -= extra;
    return { symbol, alloc: base + extra };
  });
}

export function BasketBuilder({ coins, basket, onChange }: { coins: CoinRow[]; basket: Basket; onChange: (b: Basket) => void }) {
  const [group, setGroup] = useState<CoinGroup | 'all'>('all');
  const [q, setQ] = useState('');
  const picked = new Set(basket.map((b) => b.symbol));
  const used = basket.reduce((s, b) => s + b.alloc, 0);
  const left = BASKET_BUDGET - used;
  const full = basket.length === BASKET_SIZE;

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return coins.filter((c) => (group === 'all' || c.group === group) && (!qq || c.symbol.toLowerCase().includes(qq) || c.name.toLowerCase().includes(qq)));
  }, [coins, group, q]);

  function toggle(symbol: string) {
    if (picked.has(symbol)) onChange(evenSplit(basket.filter((b) => b.symbol !== symbol).map((b) => b.symbol)));
    else if (!full) onChange(evenSplit([...basket.map((b) => b.symbol), symbol]));
  }
  function setAlloc(symbol: string, v: number) {
    const others = basket.filter((b) => b.symbol !== symbol).reduce((s, b) => s + b.alloc, 0);
    const max = BASKET_BUDGET - others - MIN_ALLOC * (BASKET_SIZE - basket.length);
    const clamped = Math.max(MIN_ALLOC, Math.min(max, Math.round(v / ALLOC_STEP) * ALLOC_STEP));
    onChange(basket.map((b) => (b.symbol === symbol ? { ...b, alloc: clamped } : b)));
  }
  function surprise() {
    const pool = [...coins].sort(() => Math.random() - 0.5).slice(0, BASKET_SIZE).map((c) => c.symbol);
    onChange(evenSplit(pool));
  }

  const coinBy = Object.fromEntries(coins.map((c) => [c.symbol, c]));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      {/* coin list */}
      <section className="rounded-2xl border border-mist/70 bg-paper p-4 sm:p-5" aria-label="Assets">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${coins.length} assets`} aria-label="Search assets"
          className="w-full rounded-xl border border-mist bg-haze px-4 py-2.5 text-[15px] outline-none placeholder:text-slate focus:border-ink" />
        <div role="radiogroup" aria-label="Category" className="no-scrollbar mt-3 flex gap-1 overflow-x-auto">
          {GROUPS.map((g) => (
            <button key={g.value} role="radio" aria-checked={group === g.value} onClick={() => setGroup(g.value)}
              className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[12px] ${group === g.value ? 'border-ink bg-ink text-paper' : 'border-mist text-steel hover:border-steel'}`}>
              {g.label}
            </button>
          ))}
        </div>
        <ul className="mt-3 max-h-[460px] divide-y divide-mist/70 overflow-y-auto pr-1">
          {list.map((c) => {
            const on = picked.has(c.symbol);
            const disabled = !on && full;
            return (
              <li key={c.symbol} className={`flex items-center ${on ? 'bg-haze' : ''}`}>
                <button onClick={() => toggle(c.symbol)} disabled={disabled} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Add'} ${c.name}`}
                  className="flex min-w-0 flex-1 items-center gap-3 px-2 py-3 text-left transition-colors hover:bg-haze/70 disabled:cursor-not-allowed disabled:opacity-40">
                  <TokenMark symbol={c.symbol} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{c.symbol}</span>
                    <span className="block truncate text-[13px] text-slate">{c.name}</span>
                  </span>
                  <span className="text-right">
                    <span className="block tabular-nums text-[15px]">{formatPrice(c.price)}</span>
                    <Delta value={c.change24h} className="block text-[13px]" />
                  </span>
                </button>
                <button onClick={() => openChart(c.symbol)} aria-label={`Open ${c.symbol} chart`} title="Price chart"
                  className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate hover:bg-paper hover:text-ink">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3 17l5-6 4 3 6-8 3 3" /><path d="M3 21h18" /></svg>
                </button>
                <button onClick={() => toggle(c.symbol)} disabled={disabled} aria-hidden tabIndex={-1}
                  className={`mx-2 grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-lg leading-none disabled:opacity-40 ${on ? 'border-ink bg-ink text-paper' : 'border-mist text-steel'}`}>
                  {on ? '✓' : '+'}
                </button>
              </li>
            );
          })}
          {!list.length && <li className="px-2 py-8 text-center text-slate">No coin matches “{q}”.</li>}
        </ul>
        <p className="mt-3 text-[13px] text-slate">Tap the chart icon to see an asset&apos;s price history. 24h change is for reference only: your score counts moves from the moment the race starts.</p>
      </section>

      {/* basket */}
      <section className="rounded-2xl bg-ink p-5 text-paper" aria-label="Your basket">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[20px] font-medium tracking-tight">Your $1,000 basket</h3>
          <span className="text-[14px] text-paper/60 tabular-nums">{basket.length}/{BASKET_SIZE}</span>
        </div>
        <div className="mt-1 text-[14px] text-paper/60">
          {basket.length < BASKET_SIZE ? `Pick ${BASKET_SIZE - basket.length} more coin${BASKET_SIZE - basket.length === 1 ? '' : 's'}.` : left === 0 ? 'Every dollar is placed.' : `$${left} still to place.`}
        </div>

        <ol className="mt-4 space-y-2.5">
          {Array.from({ length: BASKET_SIZE }).map((_, i) => {
            const b = basket[i];
            if (!b) return <li key={i} className="h-[74px] rounded-2xl border border-dashed border-paper/20" />;
            const c = coinBy[b.symbol];
            return (
              <li key={b.symbol} className="rounded-2xl bg-paper/[.06] px-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  <TokenMark symbol={b.symbol} size={28} />
                  <span className="flex-1 font-medium">{b.symbol}</span>
                  <button onClick={() => setAlloc(b.symbol, b.alloc - ALLOC_STEP)} aria-label={`Less ${b.symbol}`} className="grid h-7 w-7 place-items-center rounded-full bg-paper/10 hover:bg-paper/20">−</button>
                  <span className="w-16 text-center  text-[20px] font-medium tracking-[-0.04em] tabular-nums">${b.alloc}</span>
                  <button onClick={() => setAlloc(b.symbol, b.alloc + ALLOC_STEP)} aria-label={`More ${b.symbol}`} className="grid h-7 w-7 place-items-center rounded-full bg-paper/10 hover:bg-paper/20">+</button>
                  <button onClick={() => toggle(b.symbol)} aria-label={`Remove ${b.symbol}`} className="ml-1 text-paper/50 hover:text-paper">✕</button>
                </div>
                <input type="range" min={MIN_ALLOC} max={BASKET_BUDGET - MIN_ALLOC * (BASKET_SIZE - 1)} step={ALLOC_STEP} value={b.alloc}
                  onChange={(e) => setAlloc(b.symbol, Number(e.target.value))} aria-label={`${b.symbol} allocation`} className="range mt-2 w-full" />
                {c && <div className="mt-0.5 text-[12px] text-paper/45 tabular-nums">{(b.alloc / 10).toFixed(0)}% of basket</div>}
              </li>
            );
          })}
        </ol>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-paper/10" aria-hidden>
          <div className="h-full bg-accent transition-[width]" style={{ width: `${(used / BASKET_BUDGET) * 100}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => onChange(evenSplit(basket.map((b) => b.symbol)))} disabled={!basket.length} className="rounded-full bg-paper/10 px-3.5 py-1.5 text-[14px] hover:bg-paper/20 disabled:opacity-40">Split evenly</button>
          <button onClick={surprise} className="rounded-full bg-paper/10 px-3.5 py-1.5 text-[14px] hover:bg-paper/20">Surprise me</button>
          <button onClick={() => onChange([])} disabled={!basket.length} className="rounded-full px-3.5 py-1.5 text-[14px] text-paper/60 hover:text-paper disabled:opacity-40">Clear</button>
        </div>
      </section>
    </div>
  );
}

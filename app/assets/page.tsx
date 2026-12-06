'use client';
import { useMemo, useState } from 'react';
import { GROUPS, type CoinGroup } from '@/lib/coins';
import { formatPrice } from '@/lib/game';
import { useCoins } from '@/components/hooks';
import { openChart } from '@/components/chart-modal';
import { Delta, TokenMark } from '@/components/ui';

const LABEL: Record<string, string> = Object.fromEntries(GROUPS.map((g) => [g.value, g.label]));

function compact(n: number | null) {
  if (!n) return '—';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(0)}M`;
  return `$${n.toLocaleString()}`;
}

export default function Assets() {
  const { coins, error } = useCoins();
  const [group, setGroup] = useState<CoinGroup | 'all'>('all');
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return (coins ?? []).filter((c) => (group === 'all' || c.group === group) && (!qq || c.symbol.toLowerCase().includes(qq) || c.name.toLowerCase().includes(qq)));
  }, [coins, group, q]);

  return (
    <div className="py-10">
      <h1 className=" text-[clamp(40px,7vw,80px)] font-medium tracking-[-0.04em] leading-none">Assets</h1>
      <p className="mt-4 max-w-xl text-steel">
        Every asset you can put in a basket, with its live Pyth price. Open any row to see its chart before you pick.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or ticker" aria-label="Search assets"
          className="min-w-0 flex-1 rounded-xl border border-mist bg-paper px-4 py-2.5 text-[15px] outline-none placeholder:text-slate focus:border-ink sm:max-w-xs" />
        <div role="radiogroup" aria-label="Category" className="no-scrollbar flex gap-1 overflow-x-auto">
          {GROUPS.map((g) => (
            <button key={g.value} role="radio" aria-checked={group === g.value} onClick={() => setGroup(g.value)}
              className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[12px] ${group === g.value ? 'border-ink bg-ink text-paper' : 'border-mist text-steel hover:border-steel'}`}>
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-mist/70 bg-paper">
        {error ? <p className="p-10 text-center text-steel">Prices could not load: {error}</p> : !coins ? <p className="p-10 text-center text-slate">Loading live prices…</p> : (
          <table className="w-full text-[15px]">
            <thead className="border-b border-mist text-left font-mono text-[11px] text-slate">
              <tr>
                <th className="w-12 py-3 pl-5 font-normal">#</th>
                <th className="font-normal">Asset</th>
                <th className="hidden font-normal md:table-cell">Category</th>
                <th className="text-right font-normal">Price</th>
                <th className="text-right font-normal">24h</th>
                <th className="hidden pr-5 text-right font-normal sm:table-cell">Market cap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist/70">
              {rows.map((c, i) => (
                <tr key={c.symbol} onClick={() => openChart(c.symbol)} className="cursor-pointer hover:bg-haze">
                  <td className="py-3 pl-5 font-mono text-[12px] text-slate">{i + 1}</td>
                  <td>
                    <button onClick={(e) => { e.stopPropagation(); openChart(c.symbol); }} className="flex items-center gap-3 text-left" aria-label={`Open ${c.name} chart`}>
                      <TokenMark symbol={c.symbol} size={30} />
                      <span><span className="block font-medium">{c.name}</span><span className="block font-mono text-[12px] text-slate">{c.symbol}</span></span>
                    </button>
                  </td>
                  <td className="hidden md:table-cell"><span className="rounded-full border border-mist px-2 py-0.5 font-mono text-[11px] text-steel">{LABEL[c.group]}</span></td>
                  <td className="text-right tabular-nums">{formatPrice(c.price)}</td>
                  <td className="text-right"><Delta value={c.change24h} /></td>
                  <td className="hidden pr-5 text-right tabular-nums text-steel sm:table-cell">{compact(c.mcap)}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={6} className="p-10 text-center text-slate">No asset matches “{q}”.</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt-3 font-mono text-[11px] text-slate">Prices: Pyth Network. 24h change and market cap: CoinGecko, for reference.</p>
    </div>
  );
}

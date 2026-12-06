'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, explorerTx } from '@/lib/client/api';
import { basketValue, durationLabel, modeOf, shortWallet, usd, type Challenge } from '@/lib/game';
import type { ListRes } from '@/components/challenge-lists';
import { useApp } from '@/components/providers';
import { useNow, usePrices } from '@/components/hooks';
import { Avatar, DotIcon, Spinner, fmtLeft, timeAgo } from '@/components/ui';
import { VersusBar } from '@/components/versus';
import { toast } from '@/components/toast';

export default function MyChallenges() {
  const { profile, ready, openConnect, refreshBalance, config } = useApp();
  const [res, setRes] = useState<ListRes | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const now = useNow(1000);
  const me = profile?.wallet ?? null;

  const load = useCallback(async () => {
    if (!me) return;
    try { setRes(await api<ListRes>(`/api/challenges?wallet=${me}&limit=100`)); } catch { /* keep last */ }
  }, [me]);
  useEffect(() => {
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [load]);

  const rows = res?.challenges ?? [];
  const payoutOf = (c: Challenge) => (c.creator === me ? c.creator_payout : c.opponent_payout) ?? 0;
  const claimedOf = (c: Challenge) => (c.creator === me ? c.creator_claimed : c.opponent_claimed);
  const claimTxOf = (c: Challenge) => (c.creator === me ? c.creator_claim_tx : c.opponent_claim_tx);
  const toClaim = rows.filter((c) => c.status === 'settled' && payoutOf(c) > 0 && !claimedOf(c));
  const live = rows.filter((c) => c.status === 'live');
  const waiting = rows.filter((c) => c.status === 'open' && c.creator === me);
  const history = rows.filter((c) => (c.status === 'settled' && !toClaim.includes(c)) || c.status === 'cancelled');
  const wins = rows.filter((c) => c.status === 'settled' && c.winner === me).length;
  const losses = rows.filter((c) => c.status === 'settled' && c.winner && c.winner !== me && c.winner !== 'tie').length;
  const claimTotal = toClaim.reduce((s, c) => s + payoutOf(c), 0);

  const liveSymbols = useMemo(() => Array.from(new Set(live.flatMap((c) => Object.keys(c.start_prices ?? {})))), [live]);
  const { prices } = usePrices(liveSymbols, 5000, liveSymbols.length > 0);
  const name = (w: string | null) => (!w ? 'Waiting' : w === me ? 'You' : res?.profiles[w]?.username ?? shortWallet(w));
  const cluster = config?.escrow.mode === 'onchain' ? config.escrow.cluster : 'devnet';

  async function claim(c: Challenge) {
    setBusy(c.id);
    try {
      const r = await api<{ amount: number }>(`/api/challenges/${c.id}/claim`, { body: {} });
      toast(`${usd(r.amount)} USDC claimed.`);
      await refreshBalance();
    } catch (e: any) { toast(e.message, 'error'); }
    finally { setBusy(null); load(); }
  }
  async function claimAll() {
    for (const c of toClaim) await claim(c);
  }
  async function cancel(c: Challenge) {
    setBusy(c.id);
    try {
      await api(`/api/challenges/${c.id}/cancel`, { body: {} });
      toast(`Challenge cancelled. ${usd(c.stake)} refunded.`);
      await refreshBalance();
    } catch (e: any) { toast(e.message, 'error'); }
    finally { setBusy(null); load(); }
  }

  if (!ready) return <p className="py-24 text-center text-slate">Loading…</p>;
  if (!profile) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="text-[40px] font-medium tracking-[-0.04em]">My challenges</h1>
        <p className="mt-3 text-steel">Connect your wallet to see your races, what you can claim and your history.</p>
        <button onClick={openConnect} className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-ink py-1.5 pl-1.5 pr-5 font-medium text-paper"><DotIcon /> Connect wallet</button>
      </div>
    );
  }

  return (
    <div className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(36px,6vw,64px)] font-medium leading-none tracking-[-0.045em]">My challenges</h1>
        <Link href="/new" className="inline-flex items-center gap-2.5 rounded-xl bg-ink py-1.5 pl-1.5 pr-5 font-medium text-paper hover:opacity-90"><DotIcon /> New challenge</Link>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-mist/70 bg-mist/70 md:grid-cols-4">
        {[
          { k: 'Ready to claim', v: usd(claimTotal), tone: claimTotal > 0 ? 'text-gain' : '' },
          { k: 'Live now', v: String(live.length), tone: live.length ? 'text-accent' : '' },
          { k: 'Waiting for opponent', v: String(waiting.length), tone: '' },
          { k: 'Record', v: `${wins}W ${losses}L`, tone: '' },
        ].map((t) => (
          <div key={t.k} className="bg-paper p-5">
            <dt className="text-[14px] text-slate">{t.k}</dt>
            <dd className={`mt-1 text-[30px] font-medium tracking-[-0.04em] tabular-nums ${t.tone}`}>{t.v}</dd>
          </div>
        ))}
      </dl>

      {res === null ? <p className="py-16 text-center text-slate">Loading your challenges…</p> : rows.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-mist p-12 text-center">
          <p className="text-[24px] font-medium tracking-tight">No challenges yet</p>
          <p className="mt-1 text-steel">Post one or accept an open challenge. It will show up here.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/new" className="rounded-[10px] bg-ink px-5 py-2.5 font-medium text-paper">New challenge</Link>
            <Link href="/open" className="rounded-[10px] border border-mist px-5 py-2.5 font-medium">Open challenges</Link>
          </div>
        </div>
      ) : (
        <>
          {/* claim */}
          {toClaim.length > 0 && (
            <Section title="Ready to claim" hint="Your payout is waiting in escrow. Claim sends it to your wallet."
              action={toClaim.length > 1 ? <button onClick={claimAll} disabled={!!busy} className="rounded-[10px] bg-gain px-4 py-2 text-[14px] font-medium text-white disabled:opacity-60">Claim all {usd(claimTotal)}</button> : null}>
              {toClaim.map((c) => (
                <Row key={c.id} c={c} name={name}
                  meta={`${c.winner === 'tie' ? 'Tie, full refund' : c.winner === me ? 'You won' : modeOf(c) === 'mayhem' ? 'Lost' : 'Lost, safe half back'}, ${usd(c.stake, 0)} stake`}
                  right={
                    <button onClick={(e) => { e.preventDefault(); claim(c); }} disabled={busy === c.id}
                      className="flex items-center gap-2 rounded-[10px] bg-gain px-4 py-2 text-[14px] font-medium text-white hover:opacity-90 disabled:opacity-60">
                      {busy === c.id ? <><Spinner /> Claiming</> : `Claim ${usd(payoutOf(c))}`}
                    </button>
                  } />
              ))}
            </Section>
          )}

          {/* live */}
          {live.length > 0 && (
            <Section raw title="Live" hint="Baskets are locked. These settle on their own when the clock runs out.">
              <ul className="grid gap-3 p-4 md:grid-cols-2">
                {live.map((c) => {
                  const ok = c.start_prices && Object.keys(c.start_prices).every((s) => prices[s]);
                  const a = ok ? basketValue(c.creator_basket!, c.start_prices!, prices) : 1000;
                  const b = ok ? basketValue(c.opponent_basket!, c.start_prices!, prices) : 1000;
                  const left = new Date(c.end_at!).getTime() - now;
                  return (
                    <li key={c.id}>
                      <Link href={`/c/${c.id}`} className="block rounded-xl border border-mist/70 p-4 hover:border-steel">
                        <div className="mb-3 flex items-center justify-between gap-3 text-[14px]">
                          <span className="truncate font-medium">{name(c.creator)} <span className="text-slate">vs</span> {name(c.opponent)}</span>
                          <span className="shrink-0 font-mono text-[12px] tabular-nums text-slate">{left > 0 ? `${fmtLeft(left)} left` : 'settling…'}</span>
                        </div>
                        <VersusBar compact height={40} left={a} right={b} leftName={name(c.creator)} rightName={name(c.opponent)} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}

          {/* waiting */}
          {waiting.length > 0 && (
            <Section title="Waiting for an opponent" hint="Share the link, or cancel for a full refund before anyone joins.">
              {waiting.map((c) => (
                <Row key={c.id} c={c} name={name} meta={`Posted ${timeAgo(c.created_at)}, ${usd(c.stake, 0)} stake, ${durationLabel(c.duration_sec)}${modeOf(c) === 'mayhem' ? ', Mayhem' : ''}`}
                  right={
                    <div className="flex gap-2">
                      <button onClick={(e) => { e.preventDefault(); navigator.clipboard.writeText(`${location.origin}/c/${c.id}`).then(() => toast('Link copied.')); }}
                        className="rounded-[10px] border border-mist px-3 py-2 text-[14px] hover:border-steel">Copy link</button>
                      <button onClick={(e) => { e.preventDefault(); cancel(c); }} disabled={busy === c.id}
                        className="rounded-[10px] border border-mist px-3 py-2 text-[14px] hover:border-loss hover:text-loss disabled:opacity-60">
                        {busy === c.id ? 'Refunding…' : 'Cancel'}
                      </button>
                    </div>
                  } />
              ))}
            </Section>
          )}

          {/* history */}
          {history.length > 0 && (
            <Section title="History">
              {history.map((c) => {
                const result = c.status === 'cancelled' ? 'Cancelled' : c.winner === 'tie' ? 'Tie' : c.winner === me ? 'Won' : 'Lost';
                const tone = result === 'Won' ? 'text-gain' : result === 'Lost' ? 'text-loss' : 'text-slate';
                const tx = claimTxOf(c);
                return (
                  <Row key={c.id} c={c} name={name}
                    meta={`${usd(c.stake, 0)} stake, ${durationLabel(c.duration_sec)}${modeOf(c) === 'mayhem' ? ', Mayhem' : ''}, ${timeAgo(c.created_at)}`}
                    right={
                      <div className="text-right">
                        <div className={`font-medium ${tone}`}>{result}{c.status === 'settled' && payoutOf(c) > 0 ? `, ${usd(payoutOf(c))}` : ''}</div>
                        {tx && tx !== 'ledger' ? (
                          <a href={explorerTx(tx, cluster)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-[12px] text-slate underline underline-offset-2">Claimed, view transaction</a>
                        ) : c.status === 'settled' && payoutOf(c) > 0 ? <span className="text-[12px] text-slate">Claimed</span> : null}
                      </div>
                    } />
                );
              })}
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, hint, action, raw, children }: { title: string; hint?: string; action?: React.ReactNode; raw?: boolean; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[26px] font-normal tracking-[-0.035em]">{title}</h2>
          {hint && <p className="text-[14px] text-steel">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-mist/70 bg-paper">{raw ? children : <ul className="divide-y divide-mist/70">{children}</ul>}</div>
    </section>
  );
}

function Row({ c, name, meta, right }: { c: Challenge; name: (w: string | null) => string; meta: string; right: React.ReactNode }) {
  const other = name(c.creator) === 'You' ? c.opponent : c.creator;
  return (
    <li>
      <Link href={`/c/${c.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-haze">
        {other ? <Avatar wallet={other} /> : <span className="dots-ink h-9 w-9 rounded-full border border-mist" aria-hidden />}
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{other ? `vs ${name(other)}` : 'Waiting for an opponent'}</div>
          <div className="text-[13px] text-slate">{meta}</div>
        </div>
        {right}
      </Link>
    </li>
  );
}

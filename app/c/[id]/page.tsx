'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, explorerTx } from '@/lib/client/api';
import { basketValue, durationLabel, formatPrice, modeOf, payoutFor, pct, shortWallet, signedPct, usd, validateBasket, type Basket, type Challenge, type Profile } from '@/lib/game';
import { useApp } from '@/components/providers';
import { useCoins, useNow, usePrices } from '@/components/hooks';
import { Avatar, Delta, fmtLeft, Spinner, TokenMark, timeAgo } from '@/components/ui';
import { VersusBar } from '@/components/versus';
import { RaceChart, type RacePoint } from '@/components/race-chart';
import { BasketBuilder } from '@/components/basket-builder';
import { PayoutPreview } from '@/components/payout';
import { toast } from '@/components/toast';

type Res = { challenge: Challenge; profiles: Record<string, Profile>; now: number };

export default function ChallengePage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<Res | null>(null);
  const [notFound, setNotFound] = useState<string | null>(null);
  const { profile } = useApp();

  const load = useCallback(async () => {
    try { setData(await api<Res>(`/api/challenges/${params.id}`)); }
    catch (e: any) { setNotFound(e.message); }
  }, [params.id]);

  useEffect(() => { load(); }, [load, profile?.wallet]);
  const status = data?.challenge.status;
  useEffect(() => {
    if (status !== 'open' && status !== 'live') return;
    const t = setInterval(load, status === 'live' ? 5000 : 4000);
    return () => clearInterval(t);
  }, [status, load]);

  if (notFound) return <Empty title="Challenge not found" text={notFound} />;
  if (!data) return <div className="py-24 text-center text-slate">Loading challenge…</div>;

  const c = data.challenge;
  const nameOf = (w: string | null) => (w ? (w === profile?.wallet ? 'You' : data.profiles[w]?.username ?? shortWallet(w)) : 'Waiting…');
  const role = profile?.wallet === c.creator ? 'creator' : profile?.wallet && profile.wallet === c.opponent ? 'opponent' : 'viewer';

  return (
    <div className="py-10">
      <Summary c={c} nameOf={nameOf} />
      {c.status === 'open' && (role === 'creator' ? <Waiting c={c} onChange={load} /> : <JoinFlow c={c} nameOf={nameOf} onJoined={load} />)}
      {c.status === 'live' && <Live c={c} nameOf={nameOf} />}
      {c.status === 'settled' && <Settled c={c} nameOf={nameOf} role={role} onClaim={load} />}
      {c.status === 'cancelled' && <Empty title="This challenge was cancelled" text={`${nameOf(c.creator)} cancelled before anyone joined, and the ${usd(c.stake)} stake went back to them.`} />}
    </div>
  );
}

function Summary({ c, nameOf }: { c: Challenge; nameOf: (w: string | null) => string }) {
  const label = { open: 'Open', live: 'Live', settled: 'Finished', cancelled: 'Cancelled' }[c.status];
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <div className="flex items-center gap-2 text-[14px] text-steel">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${c.status === 'live' ? 'bg-accent text-white' : 'bg-paper text-ink'}`}>
            {c.status === 'live' && <span className="live-dot h-1.5 w-1.5 rounded-full bg-paper" aria-hidden />}{label}
          </span>
          {modeOf(c) === 'mayhem' && <span className="rounded-full border border-accent px-2.5 py-0.5 font-medium text-accent">Mayhem</span>}
          <span>Posted {timeAgo(c.created_at)}</span>
        </div>
        <h1 className="mt-3 text-[clamp(30px,4.6vw,48px)] font-normal leading-[1.05] tracking-[-0.035em]">
          {nameOf(c.creator)} <span className="text-slate">vs</span> {nameOf(c.opponent)}
        </h1>
      </div>
      <dl className="flex gap-8">
        <div><dt className="text-[14px] text-slate">Stake each</dt><dd className=" text-[34px] font-medium tracking-[-0.04em] tabular-nums">${c.stake}</dd></div>
        <div><dt className="text-[14px] text-slate">Duration</dt><dd className=" text-[34px] font-medium tracking-[-0.04em]">{durationLabel(c.duration_sec).replace(/ hours?| minutes/, (m) => m.trim()[0])}</dd></div>
        <div><dt className="text-[14px] text-slate">Winner gets</dt><dd className=" text-[34px] font-medium tracking-[-0.04em] tabular-nums text-gain">{usd(payoutFor(c.stake, modeOf(c)).win)}</dd></div>
      </dl>
    </header>
  );
}

// ------------------------------------------------------------------ open: creator view

function Waiting({ c, onChange }: { c: Challenge; onChange: () => void }) {
  const { refreshBalance } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function cancel() {
    if (!confirm) return setConfirm(true);
    setBusy(true);
    try {
      await api(`/api/challenges/${c.id}/cancel`, { body: {} });
      toast(`Challenge cancelled. ${usd(c.stake)} refunded.`);
      await refreshBalance();
      onChange();
    } catch (e: any) { toast(e.message, 'error'); onChange(); }
    finally { setBusy(false); setConfirm(false); }
  }
  function share() {
    navigator.clipboard.writeText(window.location.href).then(() => toast('Link copied. Send it to the person you want to challenge.'));
  }
  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_380px]">
      <section className="rounded-2xl bg-paper p-6">
        <h2 className="font-display text-[24px] font-medium tracking-tight">Your basket</h2>
        <p className="text-[14px] text-slate">Only you can see this until someone joins.</p>
        <BasketTable basket={c.creator_basket!} />
      </section>
      <section className="flex flex-col rounded-2xl bg-ink p-6 text-paper">
        <h2 className="font-display text-[24px] font-medium tracking-tight">Waiting for an opponent</h2>
        <p className="mt-2 text-paper/70">Your challenge is listed in the Arena. The {durationLabel(c.duration_sec)} clock starts the moment someone joins.</p>
        <div className="mt-6 flex items-center gap-2 text-paper/70" aria-live="polite"><span className="live-dot h-2 w-2 rounded-full bg-accent" /> Listening for a join</div>
        <div className="mt-auto space-y-2 pt-8">
          <button onClick={share} className="w-full rounded-[10px] bg-paper py-3 font-medium text-ink hover:bg-haze">Copy challenge link</button>
          <button onClick={cancel} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-paper/25 py-3 font-medium hover:border-paper">
            {busy ? <><Spinner /> Refunding…</> : confirm ? `Tap again to cancel and get ${usd(c.stake)} back` : 'Cancel and refund'}
          </button>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ open: joiner view

function JoinFlow({ c, nameOf, onJoined }: { c: Challenge; nameOf: (w: string | null) => string; onJoined: () => void }) {
  const { profile, requireAuth, payStake, refreshBalance, config, balance, getTestUsdt, fauceting } = useApp();
  const low = !!profile && balance != null && balance < c.stake;
  const { coins, error } = useCoins();
  const [basket, setBasket] = useState<Basket>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const err = validateBasket(basket);

  async function join() {
    if (!requireAuth()) return;
    if (err) return toast(err, 'error');
    try {
      setBusy(config?.escrow.mode === 'onchain' ? 'Confirm the stake in your wallet…' : 'Joining…');
      const signature = await payStake(c.stake);
      setBusy('Joining…');
      await api(`/api/challenges/${c.id}/join`, { body: { basket, signature } });
      await refreshBalance();
      toast('You are in. The race has started.');
      onJoined();
    } catch (e: any) {
      toast(e?.message?.includes('reject') ? 'Payment cancelled in the wallet.' : e.message, 'error');
      onJoined();
    } finally { setBusy(null); }
  }

  return (
    <>
      <section className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-paper p-5">
        <Avatar wallet={c.creator} size={44} />
        <div className="min-w-0 flex-1">
          <div className="font-medium">{nameOf(c.creator)} has a basket ready</div>
          <div className="text-[14px] text-slate">You will see it the moment you join. Build yours without peeking.</div>
        </div>
        <div className="flex gap-1.5" aria-hidden>{Array.from({ length: 5 }).map((_, i) => <span key={i} className="dots-ink h-9 w-9 rounded-full bg-haze" />)}</div>
      </section>
      <div className="mt-5">
        {error ? <Empty title="Prices could not load" text={error} /> : !coins ? <div className="rounded-2xl bg-paper p-10 text-center text-slate">Loading live prices…</div> :
          <BasketBuilder coins={coins} basket={basket} onChange={setBasket} />}
      </div>
      <section className="mt-5 grid gap-6 rounded-2xl bg-paper p-6 md:grid-cols-[1fr_360px]">
        <PayoutPreview stake={c.stake} mode={modeOf(c)} />
        <div className="flex flex-col justify-end">
          {low ? (
            <button onClick={getTestUsdt} disabled={fauceting} className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-accent py-3.5 text-[16px] font-medium text-white hover:opacity-90 disabled:opacity-60">
              {fauceting ? <><Spinner /> Sending test USDC…</> : 'Get 100 test USDC first'}
            </button>
          ) : (
          <button onClick={join} disabled={!!busy || (!!profile && !!err)} className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-ink py-3.5 text-[16px] font-medium text-paper hover:bg-steel disabled:opacity-50">
            {busy ? <><Spinner /> {busy}</> : profile ? `Join and stake ${usd(c.stake, 0)}` : 'Connect wallet to join'}
          </button>
          )}
          <p className="mt-2 text-center text-[13px] text-slate">
            {profile && err ? err : low ? `Your balance is ${balance!.toFixed(2)} USDC. Free test USDC, not real money.` : modeOf(c) === 'mayhem' ? 'Mayhem: if you lose, nothing comes back. Joining starts the clock and locks both baskets.' : 'Joining starts the clock. Baskets lock and the challenge cannot be cancelled.'}
          </p>
        </div>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ live

function Live({ c, nameOf }: { c: Challenge; nameOf: (w: string | null) => string }) {
  const symbols = useMemo(() => Object.keys(c.start_prices ?? {}), [c.start_prices]);
  const { prices, at } = usePrices(symbols, 4000);
  const now = useNow(1000);
  const [points, setPoints] = useState<RacePoint[]>([]);
  const ready = symbols.every((s) => prices[s]);
  const a = ready ? basketValue(c.creator_basket!, c.start_prices!, prices) : 1000;
  const b = ready ? basketValue(c.opponent_basket!, c.start_prices!, prices) : 1000;
  const lastAt = useRef(0);
  useEffect(() => {
    if (!ready || at === lastAt.current) return;
    lastAt.current = at;
    setPoints((p) => [...(p.length ? p : [{ t: new Date(c.start_at!).getTime(), a: 1000, b: 1000 }]), { t: at, a, b }].slice(-400));
  }, [at, ready, a, b, c.start_at]);
  const left = new Date(c.end_at!).getTime() - now;
  const leader = Math.abs(a - b) < 0.005 ? null : a > b ? c.creator : c.opponent;

  return (
    <div className="mt-8 space-y-5">
      <section className="rounded-2xl bg-paper p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[14px] text-slate">{left > 0 ? 'Time left' : 'Settling'}</div>
            <div className=" text-[56px] font-medium tracking-[-0.04em] leading-none tabular-nums">{left > 0 ? fmtLeft(left) : <Spinner />}</div>
          </div>
          <div className="text-right text-[15px]">
            {leader ? <><b>{nameOf(leader)}</b> {nameOf(leader) === 'You' ? 'are' : 'is'} ahead by {usd(Math.abs(a - b))}</> : 'Dead level'}
          </div>
        </div>
        <VersusBar left={a} right={b} leftName={nameOf(c.creator)} rightName={nameOf(c.opponent)} height={72} />
        <div className="mt-6"><RaceChart points={points} aName={nameOf(c.creator)} bName={nameOf(c.opponent)} /></div>
      </section>
      <div className="grid gap-5 md:grid-cols-2">
        <BasketPanel title={nameOf(c.creator)} accent="accent" basket={c.creator_basket!} start={c.start_prices!} now={prices} value={a} />
        <BasketPanel title={nameOf(c.opponent)} accent="ink" basket={c.opponent_basket!} start={c.start_prices!} now={prices} value={b} />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ settled

function Settled({ c, nameOf, role, onClaim }: { c: Challenge; nameOf: (w: string | null) => string; role: string; onClaim: () => void }) {
  const { refreshBalance, config } = useApp();
  const [busy, setBusy] = useState(false);
  const tie = c.winner === 'tie';
  const mine = role === 'creator' || role === 'opponent';
  const myPayout = role === 'creator' ? c.creator_payout : c.opponent_payout;
  const claimed = role === 'creator' ? c.creator_claimed : c.opponent_claimed;
  const claimTx = role === 'creator' ? c.creator_claim_tx : c.opponent_claim_tx;
  const won = c.winner === (role === 'creator' ? c.creator : c.opponent);
  const cluster = config?.escrow.mode === 'onchain' ? config.escrow.cluster : 'devnet';

  async function claim() {
    setBusy(true);
    try {
      const r = await api<{ amount: number }>(`/api/challenges/${c.id}/claim`, { body: {} });
      toast(`${usd(r.amount)} USDC claimed.`);
      await refreshBalance();
      onClaim();
    } catch (e: any) { toast(e.message, 'error'); onClaim(); }
    finally { setBusy(false); }
  }

  const headline = tie ? 'Dead heat. Both stakes come back in full.'
    : !mine ? `${nameOf(c.winner)} outgained ${nameOf(c.winner === c.creator ? c.opponent : c.creator)}.`
    : won ? `You outgained ${nameOf(role === 'creator' ? c.opponent : c.creator)}.`
    : `${nameOf(c.winner)} outgained you this time.`;

  return (
    <div className="mt-8 space-y-5">
      <section style={mine && won ? ({ '--paper': '255 255 255', '--ink': '14 14 13' } as React.CSSProperties) : undefined}
        className={`grid gap-6 rounded-2xl p-6 sm:p-8 md:grid-cols-[1fr_auto] ${mine && won ? 'bg-accent text-paper' : 'bg-ink text-paper'}`}>
        <div>
          <h2 className="font-display text-[clamp(28px,4vw,44px)] font-medium leading-[1.05] tracking-[-0.03em]">{headline}</h2>
          <p className="mt-3 text-paper/75">
            Final baskets: {nameOf(c.creator)} {usd(c.creator_value!)} ({signedPct(pct(c.creator_value!))}), {nameOf(c.opponent)} {usd(c.opponent_value!)} ({signedPct(pct(c.opponent_value!))}).
          </p>
        </div>
        {mine && (
          <div className="min-w-[240px] rounded-xl bg-paper/10 p-5">
            <div className="text-[14px] text-paper/70">{won ? 'Your winnings' : tie ? 'Your refund' : modeOf(c) === 'mayhem' ? 'Your payout' : 'Your safe half'}</div>
            <div className=" text-[46px] font-medium tracking-[-0.04em] leading-none tabular-nums">{usd(myPayout ?? 0)}</div>
            {(myPayout ?? 0) <= 0 ? (
              <p className="mt-4 text-[14px] text-paper/80">Nothing to claim. Mayhem mode has no safety net.</p>
            ) : claimed ? (
              <p className="mt-4 text-[14px] text-paper/80">
                Claimed.{claimTx && claimTx !== 'ledger' && <> <a className="underline" href={explorerTx(claimTx, cluster)} target="_blank" rel="noreferrer">View transaction</a></>}
              </p>
            ) : (
              <button onClick={claim} disabled={busy} className="mt-4 flex w-full items-center justify-center gap-2 rounded-[10px] bg-paper py-3 font-medium text-ink hover:bg-haze">
                {busy ? <><Spinner /> Claiming…</> : `Claim ${usd(myPayout ?? 0)}`}
              </button>
            )}
          </div>
        )}
      </section>
      <VersusBar left={c.creator_value!} right={c.opponent_value!} leftName={nameOf(c.creator)} rightName={nameOf(c.opponent)} height={64} />
      <div className="grid gap-5 md:grid-cols-2">
        <BasketPanel title={nameOf(c.creator)} accent="accent" basket={c.creator_basket!} start={c.start_prices!} now={c.end_prices!} value={c.creator_value!} final />
        <BasketPanel title={nameOf(c.opponent)} accent="ink" basket={c.opponent_basket!} start={c.start_prices!} now={c.end_prices!} value={c.opponent_value!} final />
      </div>
      <p className="text-[13px] text-slate">Start prices were taken when the second player joined ({new Date(c.start_at!).toLocaleString()}); end prices at {new Date(c.end_at!).toLocaleString()}. Source: Pyth Network.</p>
    </div>
  );
}

// ------------------------------------------------------------------ shared pieces

function BasketPanel({ title, accent, basket, start, now, value, final }: {
  title: string; accent: 'accent' | 'ink'; basket: Basket; start: Record<string, number>; now: Record<string, number>; value: number; final?: boolean;
}) {
  return (
    <section className="rounded-2xl bg-paper p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-[20px] font-medium tracking-tight">
          <span className={`h-3 w-3 rounded-full ${accent === 'accent' ? 'bg-accent' : 'bg-ink'}`} aria-hidden />{title}
        </h3>
        <div className="text-right">
          <div className="font-display text-[22px] font-medium tabular-nums">{usd(value)}</div>
          <Delta value={pct(value)} className="text-[14px]" />
        </div>
      </div>
      <table className="mt-3 w-full text-[14px]">
        <thead className="text-left text-slate">
          <tr><th className="py-2 font-normal">Coin</th><th className="font-normal">Placed</th><th className="hidden font-normal sm:table-cell">Start</th><th className="font-normal">{final ? 'End' : 'Now'}</th><th className="text-right font-normal">Move</th></tr>
        </thead>
        <tbody className="divide-y divide-mist/70">
          {basket.map((it) => {
            const s = start[it.symbol], n = now[it.symbol];
            const m = s && n ? ((n - s) / s) * 100 : null;
            return (
              <tr key={it.symbol}>
                <td className="py-2.5"><span className="flex items-center gap-2"><TokenMark symbol={it.symbol} size={24} /><b className="font-medium">{it.symbol}</b></span></td>
                <td className="tabular-nums">${it.alloc}</td>
                <td className="hidden tabular-nums text-slate sm:table-cell">{formatPrice(s)}</td>
                <td className="tabular-nums">{n ? formatPrice(n) : '…'}</td>
                <td className="text-right"><Delta value={m} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function BasketTable({ basket }: { basket: Basket }) {
  return (
    <ul className="mt-4 divide-y divide-mist/70">
      {basket.map((b) => (
        <li key={b.symbol} className="flex items-center gap-3 py-3">
          <TokenMark symbol={b.symbol} />
          <span className="flex-1 font-medium">{b.symbol}</span>
          <span className="w-40 overflow-hidden rounded-full bg-haze" aria-hidden><span className="block h-2 bg-accent" style={{ width: `${(b.alloc / 1000) * 100}%` }} /></span>
          <span className="w-16 text-right font-display text-[18px] font-medium tabular-nums">${b.alloc}</span>
        </li>
      ))}
    </ul>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-8 rounded-2xl bg-paper p-10 text-center">
      <p className="font-display text-[24px] font-medium">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-steel">{text}</p>
      <Link href="/" className="mt-6 inline-block rounded-[10px] bg-ink px-5 py-2.5 font-medium text-paper">Back to the Arena</Link>
    </div>
  );
}

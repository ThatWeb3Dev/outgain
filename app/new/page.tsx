'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import { allowedDurations, STAKES, validateBasket, type Basket, type Challenge } from '@/lib/game';
import { useApp } from '@/components/providers';
import { useCoins } from '@/components/hooks';
import { BasketBuilder } from '@/components/basket-builder';
import { PayoutPreview } from '@/components/payout';
import { Segmented, Spinner } from '@/components/ui';
import { toast } from '@/components/toast';

export default function NewChallenge() {
  const router = useRouter();
  const { profile, config, requireAuth, payStake, refreshBalance, balance, getTestUsdt, fauceting } = useApp();
  const { coins, error } = useCoins();
  const [basket, setBasket] = useState<Basket>([]);
  const [stake, setStake] = useState(5);
  const durations = allowedDurations(!!config?.enable5m);
  const [duration, setDuration] = useState(3600);
  const [busy, setBusy] = useState<string | null>(null);
  const [mayhem, setMayhem] = useState(false);
  const mode = mayhem ? 'mayhem' : 'classic';

  const basketError = validateBasket(basket);
  const lowBalance = profile && balance != null && balance < stake;

  async function create() {
    if (!requireAuth()) return;
    if (basketError) return toast(basketError, 'error');
    try {
      setBusy(config?.escrow.mode === 'onchain' ? 'Confirm the stake in your wallet…' : 'Posting challenge…');
      const signature = await payStake(stake);
      setBusy('Posting challenge…');
      const r = await api<{ challenge: Challenge }>('/api/challenges', { body: { stake, duration_sec: duration, basket, signature, mode } });
      await refreshBalance();
      toast(mayhem ? 'Mayhem challenge posted. It goes live when someone joins.' : 'Challenge posted. It goes live when someone joins.');
      router.push(`/c/${r.challenge.id}`);
    } catch (e: any) {
      toast(e?.message?.includes('reject') ? 'Payment cancelled in the wallet.' : e.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="py-10">
      <h1 className=" text-[clamp(40px,7vw,80px)] font-medium tracking-[-0.04em] leading-none">New challenge</h1>
      <p className="mt-3 max-w-xl text-steel">Choose five assets and decide how much of the $1,000 each one gets. Your basket stays sealed until someone accepts. The moment they do, the clock starts and both baskets lock.</p>

      <div className="mt-8">
        {error ? (
          <div className="rounded-2xl bg-paper p-8 text-center"><p className="font-medium">Prices could not load.</p><p className="text-slate">{error} Refresh the page to try again.</p></div>
        ) : !coins ? (
          <div className="rounded-2xl bg-paper p-10 text-center text-slate">Loading live prices…</div>
        ) : (
          <BasketBuilder coins={coins} basket={basket} onChange={setBasket} />
        )}
      </div>

      <section className="mt-5 grid gap-5 rounded-2xl bg-paper p-5 sm:p-7 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-[22px] font-medium tracking-tight">Stake</h2>
            <p className="mb-3 text-[14px] text-slate">Your opponent puts up the same amount. Maximum $100.</p>
            <Segmented label="Stake" value={stake} onChange={setStake} options={STAKES.map((s) => ({ value: s, label: `$${s}` }))} />
          </div>
          <div>
            <h2 className="font-display text-[22px] font-medium tracking-tight">How long</h2>
            <p className="mb-3 text-[14px] text-slate">Counted from the moment your opponent joins.</p>
            <Segmented label="Duration" value={duration} onChange={setDuration} options={durations.map((d) => ({ value: d.sec, label: d.label }))} />
          </div>
          <div className={`rounded-xl border p-4 transition-colors ${mayhem ? 'border-accent bg-accent/[.07]' : 'border-mist'}`}>
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <h2 className="text-[20px] font-medium tracking-tight">Mayhem mode</h2>
                <p className="mt-1 text-[14px] leading-relaxed text-steel">
                  No safety net. The winner takes <b className="font-medium text-ink">1.8×</b> the stake and the loser gets nothing back.
                  {` On a $${stake} stake you walk away with $${(stake * 1.8).toFixed(2)}, or with nothing.`}
                </p>
              </div>
              <button role="switch" aria-checked={mayhem} aria-label="Mayhem mode" onClick={() => setMayhem((m) => !m)}
                className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors ${mayhem ? 'bg-accent' : 'bg-mist'}`}>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${mayhem ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-haze p-5">
          <PayoutPreview stake={stake} mode={mode} />
          {lowBalance ? (
            <button onClick={getTestUsdt} disabled={fauceting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-[10px] bg-accent py-3.5 text-[16px] font-medium text-white hover:opacity-90 disabled:opacity-60">
              {fauceting ? <><Spinner /> Sending test USDC…</> : 'Get 100 test USDC first'}
            </button>
          ) : (
          <button onClick={create} disabled={!!busy || (!!profile && !!basketError)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-[10px] bg-ink py-3.5 text-[16px] font-medium text-paper hover:bg-steel disabled:opacity-50">
            {busy ? <><Spinner /> {busy}</> : profile ? `Post ${mayhem ? 'Mayhem ' : ''}challenge for $${stake}` : 'Connect wallet to post'}
          </button>
          )}
          <p className="mt-2 text-center text-[13px] text-slate">
            {profile && basketError ? basketError : lowBalance ? `Your balance is ${balance!.toFixed(2)} USDC. Free test USDC, not real money.` : mayhem ? 'Mayhem: winner takes 1.8×, loser gets nothing. You can still cancel for a full refund until someone joins.' : 'You can cancel for a full refund until someone joins.'}
          </p>
        </div>
      </section>
    </div>
  );
}

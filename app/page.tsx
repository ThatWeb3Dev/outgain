'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client/api';
import { basketValue, durationLabel, modeOf, payoutFor, shortWallet, usd, type Challenge, type Profile } from '@/lib/game';
import { BUILDING_ASCII } from '@/lib/ascii';
import { useApp } from '@/components/providers';
import { useCoins, usePrices, useNow } from '@/components/hooks';
import { Avatar, DotIcon, fmtLeft, Segmented, Tag, TokenMark, timeAgo } from '@/components/ui';
import { VersusBar } from '@/components/versus';
import { PayoutPreview } from '@/components/payout';
import { LogoMark } from '@/components/logo';

type ListRes = { challenges: Challenge[]; profiles: Record<string, Profile> };

export default function Arena() {
  const { profile, openConnect } = useApp();
  const { coins } = useCoins();
  const [open, setOpen] = useState<ListRes | null>(null);
  const [live, setLive] = useState<ListRes | null>(null);
  const [dur, setDur] = useState<number>(0);
  const [stakeMax, setStakeMax] = useState<number>(0);
  const now = useNow(1000);

  useEffect(() => {
    let alive = true;
    const load = () => {
      api<ListRes>('/api/challenges?status=open').then((r) => alive && setOpen(r)).catch(() => {});
      api<ListRes>('/api/challenges?status=live&limit=12').then((r) => alive && setLive(r)).catch(() => {});
    };
    load();
    const t = setInterval(load, 8000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const liveSymbols = useMemo(() => Array.from(new Set((live?.challenges ?? []).flatMap((c) => Object.keys(c.start_prices ?? {})))), [live]);
  const { prices } = usePrices(liveSymbols, 6000, liveSymbols.length > 0);

  const openRows = (open?.challenges ?? []).filter((c) => (!dur || c.duration_sec === dur) && (!stakeMax || c.stake <= stakeMax));
  const name = (res: ListRes | null, w: string | null) => (w ? res?.profiles[w]?.username ?? shortWallet(w) : '');

  return (
    <>
      <Hero />

      {/* proof strip */}
      <section className="grid overflow-hidden rounded-2xl border border-mist/70 bg-paper md:grid-cols-[1fr_1fr_0.9fr]">
        <div className="flex flex-col justify-between gap-10 border-b border-mist/70 p-6 md:border-b-0 md:border-r">
          <div className="flex -space-x-1.5">
            {['BTC', 'ETH', 'SOL', 'BONK', 'WIF', 'JUP'].map((s) => <TokenMark key={s} symbol={s} size={26} className="ring-2 ring-paper" />)}
          </div>
          <div>
            <div className=" text-[56px] font-medium tracking-[-0.04em] leading-none">{coins ? coins.length : 100}+</div>
            <div className="mt-2 text-[15px] text-steel">Assets to pick from, each priced live by Pyth</div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-10 border-b border-mist/70 p-6 md:border-b-0 md:border-r">
          <Tag>Stake protection</Tag>
          <div>
            <div className=" text-[56px] font-medium tracking-[-0.04em] leading-none">50%</div>
            <div className="mt-2 text-[15px] text-steel">Of every stake comes back, even when you lose</div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-6 p-6">
          <p className="text-[15px] leading-relaxed text-steel">
            Your Phantom or Solflare wallet is your account. Sign one message and you have a profile. No email, no password, no forms.
          </p>
          {profile ? (
            <Link href={`/u/${profile.wallet}`} className="inline-flex w-fit items-center gap-2.5 rounded-xl border border-mist bg-paper py-1.5 pl-1.5 pr-4 text-[14px] font-medium hover:border-steel">
              <DotIcon tone="ink" /> Your profile
            </Link>
          ) : (
            <button onClick={openConnect} className="inline-flex w-fit items-center gap-2.5 rounded-xl border border-mist bg-paper py-1.5 pl-1.5 pr-4 text-[14px] font-medium hover:border-steel">
              <DotIcon tone="ink" /> Connect wallet
            </button>
          )}
        </div>
      </section>

      {/* the idea */}
      <section className="relative mt-24 grid items-center gap-10 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-[clamp(32px,4.4vw,50px)] font-normal leading-[1.08] tracking-[-0.035em]">
            Two baskets. One clock.<br /><span className="text-slate">The bigger basket at the bell takes the pot.</span>
          </h2>
          <p className="mt-6 max-w-sm text-[16px] leading-relaxed text-steel">
            Think fantasy cricket, with coins instead of players. You scout the market, pick five, decide how much each one gets,
            and test your read against one other person.
          </p>
          <Link href="/vision" className="mt-7 inline-flex items-center gap-2.5 rounded-xl border border-mist bg-paper py-1.5 pl-1.5 pr-4 text-[14px] font-medium hover:border-steel">
            <DotIcon tone="ink" /> Read the vision
          </Link>
        </div>
        <pre aria-hidden className="select-none overflow-hidden whitespace-pre font-mono text-[6.5px] leading-[7px] text-slate/80 [mask-image:linear-gradient(to_right,transparent,black_20%,black_85%,transparent)] sm:text-[7.5px] sm:leading-[8px]">
          {BUILDING_ASCII}
        </pre>
      </section>

      {/* open challenges */}
      <section id="open" className="mt-24 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[clamp(28px,3.4vw,40px)] font-normal tracking-[-0.035em]">Open challenges</h2>
            <p className="text-steel">Every basket stays sealed until someone accepts, so nobody can copy your picks.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Segmented label="Duration" value={dur} onChange={setDur}
              options={[{ value: 0, label: 'Any time' }, { value: 3600, label: '1h' }, { value: 21600, label: '6h' }, { value: 43200, label: '12h' }, { value: 86400, label: '24h' }]} />
            <Segmented label="Stake" value={stakeMax} onChange={setStakeMax}
              options={[{ value: 0, label: 'Any stake' }, { value: 10, label: '≤ $10' }, { value: 50, label: '≤ $50' }]} />
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-mist/70 bg-paper">
          {open === null ? (
            <div className="p-10 text-center text-slate">Loading challenges…</div>
          ) : openRows.length === 0 ? (
            <div className="flex flex-col items-center p-12 text-center">
              <p className=" text-[28px] font-medium tracking-[-0.04em]">No open challenges</p>
              <p className="mt-2 text-steel">{dur || stakeMax ? 'Nothing matches this filter. Try another one, or ' : 'Be the first. '}Post a challenge and it shows up here for anyone to accept.</p>
              <Link href="/new" className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-ink py-1.5 pl-1.5 pr-4 font-medium text-paper"><DotIcon /> Start a challenge</Link>
            </div>
          ) : (
            <ul className="divide-y divide-mist/70">
              {openRows.map((c) => {
                const mine = profile?.wallet === c.creator;
                return (
                  <li key={c.id}>
                    <Link href={`/c/${c.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-haze sm:grid-cols-[auto_1.4fr_1fr_1fr_1.2fr_auto]">
                      <Avatar wallet={c.creator} />
                      <div className="min-w-0">
                        <div className="truncate font-medium">{name(open, c.creator)}</div>
                        <div className="text-[13px] text-slate">{mine ? 'Your challenge, waiting for an opponent' : `Posted ${timeAgo(c.created_at)}`}</div>
                      </div>
                      <div className="hidden items-center gap-1 sm:flex" aria-label="Basket sealed">
                        {Array.from({ length: 5 }).map((_, i) => <span key={i} className="dots-ink h-6 w-6 rounded-full border border-mist" />)}
                      </div>
                      <div className="hidden sm:block">
                        <div className=" text-[24px] font-medium tracking-[-0.04em] tabular-nums leading-none">${c.stake}</div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate">{durationLabel(c.duration_sec)}{modeOf(c) === 'mayhem' && <span className="rounded-full bg-accent px-1.5 py-px font-sans text-[10px] font-medium text-white">Mayhem</span>}</div>
                      </div>
                      <div className="hidden sm:block">
                        <div className="text-[13px] text-slate">You may win</div>
                        <div className="font-medium tabular-nums text-gain">{usd(payoutFor(c.stake, modeOf(c)).win)} USDC</div>
                      </div>
                      <span className={`justify-self-end rounded-[9px] px-4 py-2 text-[14px] font-medium ${mine ? 'border border-mist' : 'bg-ink text-paper'}`}>
                        {mine ? 'Manage' : 'Join'}
                      </span>
                      <div className="col-span-3 flex gap-4 text-[14px] sm:hidden">
                        <span className="font-medium tabular-nums">{usd(c.stake, 0)} stake</span>
                        <span className="text-slate">{durationLabel(c.duration_sec)}{modeOf(c) === 'mayhem' ? ', Mayhem' : ''}</span>
                        <span className="text-gain tabular-nums">Win {usd(payoutFor(c.stake, modeOf(c)).win)}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* live */}
      <section className="mt-20">
        <h2 className="flex items-center gap-3 text-[clamp(28px,3.4vw,40px)] font-normal tracking-[-0.035em]">
          <span className="live-dot h-2.5 w-2.5 rounded-full bg-accent" aria-hidden /> Live now
        </h2>
        <p className="text-steel">Baskets are locked. Scores move with the market every few seconds.</p>
        {live && live.challenges.length === 0 && <p className="mt-5 rounded-2xl border border-dashed border-mist p-8 text-center text-slate">No races running. Accept an open challenge to start one.</p>}
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {(live?.challenges ?? []).map((c) => {
            const hasAll = c.start_prices && Object.keys(c.start_prices).every((s) => prices[s]);
            const a = hasAll ? basketValue(c.creator_basket!, c.start_prices!, prices) : 1000;
            const b = hasAll ? basketValue(c.opponent_basket!, c.start_prices!, prices) : 1000;
            return (
              <li key={c.id}>
                <Link href={`/c/${c.id}`} className="block rounded-2xl border border-mist/70 bg-paper p-4 hover:border-steel">
                  <div className="mb-3 flex items-center justify-between gap-3 text-[14px]">
                    <span className="truncate font-medium">{name(live, c.creator)} <span className="text-slate">vs</span> {name(live, c.opponent)}</span>
                    <span className="shrink-0 font-mono text-[12px] tabular-nums text-slate">${c.stake} stake, {fmtLeft(new Date(c.end_at!).getTime() - now)} left</span>
                  </div>
                  <VersusBar compact height={44} left={a} right={b} leftName={name(live, c.creator)} rightName={name(live, c.opponent)} />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* payouts */}
      <section id="payouts" className="mt-24 grid gap-8 rounded-2xl bg-ink p-7 text-paper md:grid-cols-2 md:p-10">
        <div>
          <h2 className="text-[clamp(30px,3.6vw,44px)] font-normal leading-[1.08] tracking-[-0.035em]">
            Half your stake is never in play.<br /><span className="text-paper/50">Lose, learn, play again.</span>
          </h2>
          <ol className="mt-8 space-y-4 text-paper/75">
            <li className="flex gap-4"><span className=" text-[22px] font-medium tracking-[-0.04em] text-accent">1</span><span><b className="font-medium text-paper">Post or accept.</b> Pick five coins, split $1,000 between them, set a stake and a clock.</span></li>
            <li className="flex gap-4"><span className=" text-[22px] font-medium tracking-[-0.04em] text-accent">2</span><span><b className="font-medium text-paper">The clock starts when the second player joins.</b> Before that, the creator can cancel and get every cent back.</span></li>
            <li className="flex gap-4"><span className=" text-[22px] font-medium tracking-[-0.04em] text-accent">3</span><span><b className="font-medium text-paper">The bigger basket at the bell wins.</b> Both players claim their share from the challenge page.</span></li>
          </ol>
          <p className="mt-8 rounded-xl border border-accent/40 bg-accent/10 p-4 text-[15px] text-paper/80">
            <b className="font-medium text-paper">Want it all or nothing?</b> Turn on Mayhem mode when you post. The winner takes 1.8× the stake and the loser gets nothing back.
          </p>
        </div>
        <div className="rounded-xl bg-paper/[.06] p-6">
          <div className="mb-4 font-mono text-[12px] text-paper/60">Example: $5 stake each</div>
          <PayoutPreview stake={5} tone="dark" />
        </div>
      </section>
    </>
  );
}

/** Dot-matrix headline with a circuit diagram: coins flow into the duel, results flow out. */
function Hero() {
  const L = ['BTC', 'SOL', 'BONK', 'ETH', 'WIF'];
  return (
    <section className="relative pb-16 pt-10 text-center md:pt-14">
      <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 -z-10" />
      <h1 className="dot-in  text-[clamp(44px,9vw,104px)] font-medium tracking-[-0.04em] leading-[0.95] tracking-[-0.045em]">Pick five.</h1>

      <div className="relative mx-auto my-6 hidden h-[260px] max-w-5xl md:block" aria-hidden>
        <svg viewBox="0 0 1000 260" className="absolute inset-0 h-full w-full" fill="none">
          {[
            'M30 60 H330 C380 60 400 90 430 110', 'M30 200 H330 C380 200 400 170 430 150',
            'M970 60 H670 C620 60 600 90 570 110', 'M970 200 H670 C620 200 600 170 570 150',
          ].map((d, i) => (
            <g key={i}>
              <path id={`wire-${i}`} d={d} className="stroke-mist" strokeWidth="1.2" />
              <circle r="3" className={i < 2 ? 'fill-ink' : 'fill-accent'}>
                <animateMotion dur={`${3 + i * 0.4}s`} repeatCount="indefinite" keyPoints={i < 2 ? '0;1' : '1;0'} keyTimes="0;1" calcMode="linear">
                  <mpath href={`#wire-${i}`} />
                </animateMotion>
              </circle>
            </g>
          ))}
          {[[30, 60], [330, 60], [30, 200], [330, 200], [970, 60], [670, 60], [970, 200], [670, 200]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.2" className="fill-ink" />
          ))}
        </svg>
        <div className="absolute left-[11%] top-[46px] flex gap-1.5"><Tag>{L[0]}</Tag><Tag>{L[1]}</Tag><Tag>{L[2]}</Tag></div>
        <div className="absolute left-[13%] top-[186px] flex gap-1.5"><Tag>{L[3]}</Tag><Tag>{L[4]}</Tag></div>
        <div className="absolute right-[12%] top-[46px] flex gap-1.5"><Tag>stake $5</Tag><Tag>6h clock</Tag></div>
        <div className="absolute right-[10%] top-[186px] flex gap-1.5"><Tag>opponent</Tag><Tag>live</Tag><Tag>payout</Tag></div>
        <div className="absolute left-1/2 top-1/2 grid h-[150px] w-[150px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[28px] border border-mist bg-haze p-3">
          <div className="grid h-full w-full place-items-center rounded-[20px] border border-mist bg-paper shadow-[0_1px_0_rgba(255,255,255,.6)_inset]">
            <LogoMark size={70} />
          </div>
        </div>
      </div>

      <h1 className="dot-in  text-[clamp(44px,9vw,104px)] font-medium tracking-[-0.04em] leading-[0.95] tracking-[-0.045em] [animation-delay:.25s] max-md:mt-2">Outgain one.</h1>
      <p className="mx-auto mt-7 max-w-[36rem] text-[17px] leading-relaxed text-steel">
        Build a $1,000 crypto basket, stake $5 to $100 in USDC and race one other trader for up to 24 hours.
        Settled on Solana with Pyth prices. Half your stake is always safe.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/new" className="inline-flex items-center gap-3 rounded-xl bg-ink py-1.5 pl-1.5 pr-5 text-[15px] font-medium text-paper ring-1 ring-ink/10 hover:opacity-90">
          <DotIcon size={32} /> Start a challenge
        </Link>
        <a href="#open" className="inline-flex items-center rounded-xl border border-mist bg-paper px-5 text-[15px] font-medium hover:border-steel">Accept one</a>
      </div>
      <p className="mt-5 text-[14px] text-slate">New here? <Link href="/how-to-play" className="text-ink underline underline-offset-4">Learn how to play in 3 minutes</Link></p>
    </section>
  );
}

'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client/api';
import { basketValue, durationLabel, modeOf, payoutFor, shortWallet, usd, type Challenge, type Profile } from '@/lib/game';
import { useApp } from './providers';
import { usePrices, useNow } from './hooks';
import { Avatar, DotIcon, fmtLeft, Segmented, timeAgo } from './ui';
import { VersusBar } from './versus';

export type ListRes = { challenges: Challenge[]; profiles: Record<string, Profile> };
const nameIn = (res: ListRes | null, w: string | null) => (w ? res?.profiles[w]?.username ?? shortWallet(w) : '');

/** Polls a challenge list from the API. */
export function useChallengeList(query: string, every = 8000) {
  const [res, setRes] = useState<ListRes | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => api<ListRes>(`/api/challenges?${query}`).then((r) => alive && setRes(r)).catch(() => {});
    load();
    const t = setInterval(load, every);
    return () => { alive = false; clearInterval(t); };
  }, [query, every]);
  return res;
}

function Heading({ level, children }: { level: 'page' | 'section'; children: React.ReactNode }) {
  return level === 'page'
    ? <h1 className="flex items-center gap-3 text-[clamp(36px,6vw,64px)] font-medium leading-none tracking-[-0.045em]">{children}</h1>
    : <h2 className="flex items-center gap-3 text-[clamp(28px,3.4vw,40px)] font-normal tracking-[-0.035em]">{children}</h2>;
}

export function OpenChallenges({ level = 'section', className = '' }: { level?: 'page' | 'section'; className?: string }) {
  const { profile } = useApp();
  const open = useChallengeList('status=open');
  const [dur, setDur] = useState<number>(0);
  const [stakeMax, setStakeMax] = useState<number>(0);
  const openRows = (open?.challenges ?? []).filter((c) => (!dur || c.duration_sec === dur) && (!stakeMax || c.stake <= stakeMax));
  const name = nameIn;
  return (
      <section id="open" className={`scroll-mt-24 ${className}`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Heading level={level}>Open challenges</Heading>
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
  );
}

export function LiveChallenges({ level = 'section', className = '' }: { level?: 'page' | 'section'; className?: string }) {
  const live = useChallengeList('status=live&limit=30', 6000);
  const now = useNow(1000);
  const liveSymbols = useMemo(() => Array.from(new Set((live?.challenges ?? []).flatMap((c) => Object.keys(c.start_prices ?? {})))), [live]);
  const { prices } = usePrices(liveSymbols, 6000, liveSymbols.length > 0);
  const name = nameIn;
  return (
      <section id="live" className={`scroll-mt-24 ${className}`}>
        <Heading level={level}><span className="live-dot h-2.5 w-2.5 rounded-full bg-accent" aria-hidden /> Live now</Heading>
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
  );
}

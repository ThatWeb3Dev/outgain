'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client/api';
import { durationLabel, shortWallet, usd, type Challenge, type Profile } from '@/lib/game';
import { useApp } from '@/components/providers';
import { Avatar, timeAgo } from '@/components/ui';
import { toast } from '@/components/toast';

type Stats = { played: number; wins: number; losses: number; ties: number; wagered: number; net: number; best: number | null; streak: number };
type Res = { profile: Profile; stats: Stats; challenges: Challenge[]; profiles: Record<string, Profile> };

export default function ProfilePage({ params }: { params: { wallet: string } }) {
  const { profile: me, setProfile } = useApp();
  const [data, setData] = useState<Res | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    api<Res>(`/api/profile/${params.wallet}`).then((r) => { setData(r); setName(r.profile.username); }).catch((e) => setErr(e.message));
  }, [params.wallet]);

  if (err) return <p className="py-24 text-center text-steel">{err}</p>;
  if (!data) return <p className="py-24 text-center text-slate">Loading profile…</p>;
  const { profile, stats } = data;
  const isMe = me?.wallet === profile.wallet;
  const nameOf = (w: string | null) => (w ? (w === profile.wallet ? profile.username : data.profiles[w]?.username ?? shortWallet(w)) : 'Waiting');

  async function save() {
    try {
      const r = await api<{ profile: Profile }>('/api/me', { method: 'PATCH', body: { username: name } });
      setProfile(r.profile);
      setData((d) => (d ? { ...d, profile: r.profile } : d));
      setEditing(false);
      toast('Username saved.');
    } catch (e: any) { toast(e.message, 'error'); }
  }

  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
  const tiles = [
    { k: 'Played', v: String(stats.played) },
    { k: 'Win rate', v: `${winRate}%` },
    { k: 'Record', v: `${stats.wins}W ${stats.losses}L${stats.ties ? ` ${stats.ties}T` : ''}` },
    { k: 'Net result', v: `${stats.net >= 0 ? '+' : '−'}${usd(Math.abs(stats.net))}` },
    { k: 'Win streak', v: String(stats.streak) },
    { k: 'Best basket', v: stats.best ? usd(stats.best) : '—' },
  ];

  return (
    <div className="py-10">
      <header className="flex flex-wrap items-center gap-5">
        <Avatar wallet={profile.wallet} size={72} />
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex flex-wrap gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Username" className="rounded-full border border-mist bg-paper px-4 py-2 font-display text-[22px] outline-none focus:border-ink" />
              <button onClick={save} className="rounded-[10px] bg-ink px-4 py-2 font-medium text-paper">Save username</button>
              <button onClick={() => setEditing(false)} className="rounded-full px-3 py-2 text-slate">Cancel</button>
            </div>
          ) : (
            <h1 className="flex flex-wrap items-baseline gap-3 font-display text-[clamp(32px,5vw,48px)] font-bold tracking-[-0.04em]">
              {profile.username}
              {isMe && <button onClick={() => setEditing(true)} className="font-sans text-[15px] font-normal tracking-normal text-slate underline-offset-4 hover:text-ink hover:underline">Edit username</button>}
            </h1>
          )}
          <div className="text-steel">{profile.wallet} <span className="text-slate">, joined {new Date(profile.created_at).toLocaleDateString()}</span></div>
        </div>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-mist sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <div key={t.k} className="bg-paper p-5">
            <dt className="text-[14px] text-slate">{t.k}</dt>
            <dd className={`mt-1 font-display text-[26px] font-medium tabular-nums ${t.k === 'Net result' ? (stats.net >= 0 ? 'text-gain' : 'text-loss') : ''}`}>{t.v}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 font-display text-[28px] font-medium tracking-[-0.03em]">History</h2>
      <div className="mt-4 overflow-hidden rounded-2xl bg-paper">
        {data.challenges.length === 0 ? (
          <p className="p-8 text-center text-slate">{isMe ? 'No challenges yet. ' : 'No challenges yet.'}{isMe && <Link className="underline" href="/new">Start your first one</Link>}</p>
        ) : (
          <ul className="divide-y divide-mist/70">
            {data.challenges.map((c) => {
              const mine = c.creator === profile.wallet;
              const opp = mine ? c.opponent : c.creator;
              const payout = mine ? c.creator_payout : c.opponent_payout;
              const result = c.status !== 'settled' ? { open: 'Open', live: 'Live', cancelled: 'Cancelled', settled: '' }[c.status]
                : c.winner === 'tie' ? 'Tie' : c.winner === profile.wallet ? 'Won' : 'Lost';
              const tone = result === 'Won' ? 'text-gain' : result === 'Lost' ? 'text-loss' : result === 'Live' ? 'text-accent' : 'text-slate';
              return (
                <li key={c.id}>
                  <Link href={`/c/${c.id}`} className="grid grid-cols-[70px_1fr_auto] items-center gap-4 px-5 py-4 hover:bg-haze">
                    <span className={`font-display text-[18px] font-medium ${tone}`}>{result}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">vs {nameOf(opp)}</span>
                      <span className="block text-[13px] text-slate">{usd(c.stake, 0)} stake, {durationLabel(c.duration_sec)}, {timeAgo(c.created_at)}</span>
                    </span>
                    <span className="text-right tabular-nums">
                      {c.status === 'settled' ? <>{usd(payout ?? 0)}<span className="block text-[13px] text-slate">{(mine ? c.creator_claimed : c.opponent_claimed) ? 'claimed' : 'to claim'}</span></> : ''}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

import 'server-only';
import type { Challenge, Profile } from '../game';
import { basketValue, modeOf, payoutFor } from '../game';
import { pricesAt } from './prices';
import { store } from './store';

/** Settles a live challenge once its time is up. Safe to call many times. */
export async function ensureSettled(c: Challenge): Promise<Challenge> {
  if (c.status !== 'live' || !c.end_at || !c.start_prices) return c;
  const endSec = Math.floor(new Date(c.end_at).getTime() / 1000);
  if (Date.now() / 1000 < endSec + 2) return c;

  const symbols = Object.keys(c.start_prices);
  let end: Record<string, number>;
  try {
    end = await pricesAt(symbols, endSec);
  } catch (e) {
    console.error('[outgain] settlement price fetch failed', c.id, e);
    return c; // retry on the next read
  }
  const cv = basketValue(c.creator_basket!, c.start_prices, end);
  const ov = basketValue(c.opponent_basket!, c.start_prices, end);
  const p = payoutFor(c.stake, modeOf(c));
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  let winner: string;
  let creator_payout: number;
  let opponent_payout: number;
  if (Math.abs(cv - ov) < 1e-6) {
    winner = 'tie';
    creator_payout = opponent_payout = p.tie;
  } else if (cv > ov) {
    winner = c.creator;
    creator_payout = p.win;
    opponent_payout = p.lose;
  } else {
    winner = c.opponent!;
    creator_payout = p.lose;
    opponent_payout = p.win;
  }
  const updated = await store().updateChallenge(
    c.id,
    { status: 'settled', end_prices: end, creator_value: round(cv), opponent_value: round(ov), winner, creator_payout, opponent_payout },
    { status: 'live' },
  );
  return updated ?? (await store().getChallenge(c.id)) ?? c;
}

export async function settleDue(rows: Challenge[]) {
  return Promise.all(rows.map((c) => ensureSettled(c)));
}

/** Removes data the viewer must not see (the creator's basket before someone joins). */
export function forViewer(c: Challenge, viewer: string | null): Challenge {
  const hidden = (c.status === 'open' || c.status === 'cancelled') && viewer !== c.creator;
  return hidden ? { ...c, creator_basket: null } : c;
}

export async function withProfiles(rows: Challenge[]) {
  const wallets = Array.from(new Set(rows.flatMap((c) => [c.creator, c.opponent]).filter(Boolean) as string[]));
  const profiles = await store().getProfiles(wallets);
  const map: Record<string, Profile> = Object.fromEntries(profiles.map((p) => [p.wallet, p]));
  return map;
}

export type Stats = {
  wallet: string;
  played: number;
  wins: number;
  losses: number;
  ties: number;
  wagered: number;
  net: number;
  best: number | null;
  streak: number;
};

/** Stats for one wallet from its settled challenges (newest first). */
export function statsFor(wallet: string, rows: Challenge[]): Stats {
  const settled = rows.filter((c) => c.status === 'settled' && (c.creator === wallet || c.opponent === wallet));
  const s: Stats = { wallet, played: 0, wins: 0, losses: 0, ties: 0, wagered: 0, net: 0, best: null, streak: 0 };
  let streakOpen = true;
  for (const c of settled) {
    const mine = c.creator === wallet;
    const payout = (mine ? c.creator_payout : c.opponent_payout) ?? 0;
    const value = (mine ? c.creator_value : c.opponent_value) ?? 1000;
    s.played++;
    s.wagered += c.stake;
    s.net += payout - c.stake;
    s.best = s.best === null ? value : Math.max(s.best, value);
    if (c.winner === 'tie') { s.ties++; streakOpen = false; }
    else if (c.winner === wallet) { s.wins++; if (streakOpen) s.streak++; }
    else { s.losses++; streakOpen = false; }
  }
  s.net = Math.round(s.net * 100) / 100;
  return s;
}

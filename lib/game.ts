// Shared game rules. Imported by both server and client code.
import { ALLOC_STEP, BASKET_BUDGET, BASKET_SIZE, COIN_BY_SYMBOL, MIN_ALLOC } from './coins';

export type BasketItem = { symbol: string; alloc: number };
export type Basket = BasketItem[];

export type ChallengeStatus = 'open' | 'live' | 'settled' | 'cancelled';

/** classic: half of each stake is safe. mayhem: winner takes 1.8x the stake, loser gets nothing back. */
export type GameMode = 'classic' | 'mayhem';
export const MAYHEM_MULTIPLIER = 1.8;

export type Challenge = {
  id: string;
  created_at: string;
  creator: string;
  opponent: string | null;
  stake: number;
  duration_sec: number;
  status: ChallengeStatus;
  /** missing on old rows means classic */
  mode?: GameMode;
  creator_basket: Basket | null; // null when hidden from the viewer
  opponent_basket: Basket | null;
  start_at: string | null;
  end_at: string | null;
  start_prices: Record<string, number> | null;
  end_prices: Record<string, number> | null;
  creator_value: number | null;
  opponent_value: number | null;
  winner: string | null; // wallet address, 'tie', or null
  creator_payout: number | null;
  opponent_payout: number | null;
  creator_claimed: boolean;
  opponent_claimed: boolean;
  creator_stake_tx: string | null;
  opponent_stake_tx: string | null;
  creator_claim_tx: string | null;
  opponent_claim_tx: string | null;
  cancel_tx: string | null;
};

export type Profile = { wallet: string; username: string; created_at: string };

export const STAKES = [5, 10, 25, 50, 100];
export const MAX_STAKE = 100;

export const DURATIONS: { sec: number; label: string; short: string }[] = [
  { sec: 3600, label: '1 hour', short: '1h' },
  { sec: 21600, label: '6 hours', short: '6h' },
  { sec: 43200, label: '12 hours', short: '12h' },
  { sec: 86400, label: '24 hours', short: '24h' },
];
export const DEMO_DURATION = { sec: 300, label: '5 minutes', short: '5m' };

export function allowedDurations(enable5m: boolean) {
  return enable5m ? [DEMO_DURATION, ...DURATIONS] : DURATIONS;
}

export function durationLabel(sec: number) {
  return [DEMO_DURATION, ...DURATIONS].find((d) => d.sec === sec)?.label ?? `${Math.round(sec / 60)} minutes`;
}

/** Share of a stake that is never at risk. */
export const SAFE_SHARE = 0.5;
/** Share of the loser's at-risk half that goes to the winner (the rest is the platform fee). */
export const WINNER_SHARE = 0.8;

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Payout for a 1v1 where both sides staked `stake` USDC.
 * winner: own stake + 80% of the loser's at-risk half
 * loser:  the safe half of their stake (claimable)
 * fee:    20% of the loser's at-risk half
 */
export function payoutFor(stake: number, mode: GameMode = 'classic') {
  if (mode === 'mayhem') {
    const win = r2(stake * MAYHEM_MULTIPLIER);
    return { stake, safe: 0, atRisk: stake, bonus: r2(win - stake), fee: r2(stake * 2 - win), win, lose: 0, tie: stake };
  }
  const safe = r2(stake * SAFE_SHARE);
  const atRisk = r2(stake - safe);
  const bonus = r2(atRisk * WINNER_SHARE);
  const fee = r2(atRisk - bonus);
  return { stake, safe, atRisk, bonus, fee, win: r2(stake + bonus), lose: safe, tie: stake };
}

export const modeOf = (c: { mode?: GameMode | null }): GameMode => (c.mode === 'mayhem' ? 'mayhem' : 'classic');

export function validateBasket(b: unknown, available?: Set<string>): string | null {
  if (!Array.isArray(b)) return 'Basket is missing.';
  if (b.length !== BASKET_SIZE) return `Pick exactly ${BASKET_SIZE} coins.`;
  const seen = new Set<string>();
  let sum = 0;
  for (const it of b) {
    if (!it || typeof it.symbol !== 'string' || typeof it.alloc !== 'number') return 'Basket format is invalid.';
    if (!COIN_BY_SYMBOL[it.symbol]) return `${it.symbol} is not on the coin list.`;
    if (available && !available.has(it.symbol)) return `${it.symbol} has no live price right now. Pick another coin.`;
    if (seen.has(it.symbol)) return `${it.symbol} is in the basket twice.`;
    seen.add(it.symbol);
    if (!Number.isInteger(it.alloc) || it.alloc < MIN_ALLOC) return `Each coin needs at least $${MIN_ALLOC}.`;
    if (it.alloc % ALLOC_STEP !== 0) return `Allocations go in steps of $${ALLOC_STEP}.`;
    sum += it.alloc;
  }
  if (sum !== BASKET_BUDGET) return `Allocations must add up to $${BASKET_BUDGET} (now $${sum}).`;
  return null;
}

/** Portfolio value of a basket given start and current prices. */
export function basketValue(b: Basket, start: Record<string, number>, now: Record<string, number>) {
  let v = 0;
  for (const it of b) {
    const s = start[it.symbol];
    const n = now[it.symbol];
    v += s && n ? (it.alloc * n) / s : it.alloc;
  }
  return v;
}

export function pct(v: number) {
  return ((v - BASKET_BUDGET) / BASKET_BUDGET) * 100;
}

export function shortWallet(w: string) {
  return `${w.slice(0, 4)}…${w.slice(-4)}`;
}

export function usd(n: number, digits = 2) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function signedPct(n: number, digits = 2) {
  const s = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${s}${Math.abs(n).toFixed(digits)}%`;
}

export function formatPrice(p: number) {
  if (!p) return '—';
  if (p >= 1000) return usd(p, 0);
  if (p >= 1) return usd(p, 2);
  if (p >= 0.01) return `$${p.toFixed(4)}`;
  return `$${p.toPrecision(3)}`;
}

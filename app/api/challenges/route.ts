import { allowedDurations, MAX_STAKE, STAKES, validateBasket, type Challenge, type ChallengeStatus } from '@/lib/game';
import { config } from '@/lib/server/config';
import { collectStake } from '@/lib/server/escrow';
import { handle, HttpError, ok, requireWallet } from '@/lib/server/http';
import { availableSymbols } from '@/lib/server/prices';
import { sessionWallet } from '@/lib/server/session';
import { store } from '@/lib/server/store';
import { forViewer, settleDue, withProfiles } from '@/lib/server/challenges';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const sp = new URL(req.url).searchParams;
  const viewer = await sessionWallet();
  const statusParam = sp.get('status');
  const status = statusParam ? (statusParam.split(',') as ChallengeStatus[]) : undefined;
  const wallet = sp.get('wallet') ?? undefined;
  let rows = await store().listChallenges({ status, wallet, limit: Number(sp.get('limit') ?? 100) });
  rows = await settleDue(rows);
  if (status) rows = rows.filter((c) => status.includes(c.status));
  const profiles = await withProfiles(rows);
  return ok({ challenges: rows.map((c) => forViewer(c, viewer)), profiles });
});

export const POST = handle(async (req) => {
  const wallet = await requireWallet();
  const body = await req.json();
  const stake = Number(body.stake);
  const duration = Number(body.duration_sec);
  if (!STAKES.includes(stake) || stake > MAX_STAKE) throw new HttpError(400, 'Pick a stake from the list.');
  if (!allowedDurations(config.enable5m).some((d) => d.sec === duration)) throw new HttpError(400, 'Pick a duration from the list.');
  const mode = body.mode === 'mayhem' ? 'mayhem' : 'classic';
  const err = validateBasket(body.basket, await availableSymbols());
  if (err) throw new HttpError(400, err);

  const tx = await collectStake(wallet, stake, body.signature);
  const c: Challenge = {
    id: crypto.randomUUID().slice(0, 8),
    created_at: new Date().toISOString(),
    creator: wallet,
    opponent: null,
    stake,
    duration_sec: duration,
    status: 'open',
    mode,
    creator_basket: body.basket.map((b: any) => ({ symbol: b.symbol, alloc: b.alloc })),
    opponent_basket: null,
    start_at: null, end_at: null, start_prices: null, end_prices: null,
    creator_value: null, opponent_value: null, winner: null,
    creator_payout: null, opponent_payout: null,
    creator_claimed: false, opponent_claimed: false,
    creator_stake_tx: tx, opponent_stake_tx: null,
    creator_claim_tx: null, opponent_claim_tx: null, cancel_tx: null,
  };
  return ok({ challenge: await store().insertChallenge(c) });
});

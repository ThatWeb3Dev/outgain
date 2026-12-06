import { validateBasket } from '@/lib/game';
import { collectStake, payOut } from '@/lib/server/escrow';
import { handle, HttpError, ok, requireWallet } from '@/lib/server/http';
import { availableSymbols, latestPrices } from '@/lib/server/prices';
import { store } from '@/lib/server/store';

export const POST = handle(async (req, { params }) => {
  const wallet = await requireWallet();
  const body = await req.json();
  const c = await store().getChallenge(params.id);
  if (!c) throw new HttpError(404, 'This challenge does not exist.');
  if (c.creator === wallet) throw new HttpError(400, 'You cannot join your own challenge.');
  if (c.status !== 'open') throw new HttpError(409, 'This challenge is no longer open.');
  const err = validateBasket(body.basket, await availableSymbols());
  if (err) throw new HttpError(400, err);
  const basket = body.basket.map((b: any) => ({ symbol: b.symbol, alloc: b.alloc }));

  const symbols = Array.from(new Set([...c.creator_basket!, ...basket].map((b) => b.symbol)));
  const start = await latestPrices(symbols);
  if (symbols.some((s) => !start[s])) throw new HttpError(503, 'Live prices are unavailable right now. Try again in a minute.');

  const tx = await collectStake(wallet, c.stake, body.signature);
  const now = new Date();
  const updated = await store().updateChallenge(
    c.id,
    {
      status: 'live',
      opponent: wallet,
      opponent_basket: basket,
      opponent_stake_tx: tx,
      start_at: now.toISOString(),
      end_at: new Date(now.getTime() + c.duration_sec * 1000).toISOString(),
      start_prices: start,
    },
    { status: 'open' },
  );
  if (!updated) {
    await payOut(wallet, c.stake);
    throw new HttpError(409, 'Someone joined or cancelled just before you. Your stake was refunded.');
  }
  return ok({ challenge: updated });
});

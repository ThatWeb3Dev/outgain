import { payOut } from '@/lib/server/escrow';
import { handle, HttpError, ok, requireWallet } from '@/lib/server/http';
import { store } from '@/lib/server/store';
import { ensureSettled } from '@/lib/server/challenges';

export const POST = handle(async (_req, { params }) => {
  const wallet = await requireWallet();
  let c = await store().getChallenge(params.id);
  if (!c) throw new HttpError(404, 'This challenge does not exist.');
  c = await ensureSettled(c);
  if (c.status !== 'settled') throw new HttpError(409, 'This challenge has not finished yet.');
  const side = c.creator === wallet ? 'creator' : c.opponent === wallet ? 'opponent' : null;
  if (!side) throw new HttpError(403, 'You did not play in this challenge.');
  const amount = (side === 'creator' ? c.creator_payout : c.opponent_payout) ?? 0;
  if (amount <= 0) throw new HttpError(409, 'There is nothing to claim from this challenge.');
  const flag = `${side}_claimed` as const;
  const locked = await store().updateChallenge(c.id, { [flag]: true }, { [flag]: false });
  if (!locked) throw new HttpError(409, 'You already claimed this payout.');
  try {
    const tx = await payOut(wallet, amount);
    const done = await store().updateChallenge(c.id, { [`${side}_claim_tx`]: tx ?? 'ledger' });
    return ok({ challenge: done, amount, tx });
  } catch (e) {
    console.error('[outgain] claim payout failed', c.id, e);
    await store().updateChallenge(c.id, { [flag]: false });
    throw new HttpError(502, 'The payout could not be sent. Try claiming again.');
  }
});

import { payOut } from '@/lib/server/escrow';
import { handle, HttpError, ok, requireWallet } from '@/lib/server/http';
import { store } from '@/lib/server/store';

export const POST = handle(async (_req, { params }) => {
  const wallet = await requireWallet();
  const c = await store().getChallenge(params.id);
  if (!c) throw new HttpError(404, 'This challenge does not exist.');
  if (c.creator !== wallet) throw new HttpError(403, 'Only the creator can cancel this challenge.');
  if (c.status !== 'open') throw new HttpError(409, 'An opponent already joined, so this challenge can no longer be cancelled.');
  const updated = await store().updateChallenge(c.id, { status: 'cancelled' }, { status: 'open' });
  if (!updated) throw new HttpError(409, 'An opponent joined just now, so this challenge is live.');
  try {
    const tx = await payOut(wallet, c.stake);
    return ok({ challenge: (await store().updateChallenge(c.id, { cancel_tx: tx ?? 'ledger' })) ?? updated });
  } catch (e) {
    console.error('[outgain] cancel refund failed', c.id, e);
    await store().updateChallenge(c.id, { status: 'open' }, { status: 'cancelled' });
    throw new HttpError(502, 'The refund could not be sent. Your challenge is still open; try cancelling again.');
  }
});

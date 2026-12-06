import { handle, HttpError, ok } from '@/lib/server/http';
import { sessionWallet } from '@/lib/server/session';
import { store } from '@/lib/server/store';
import { ensureSettled, forViewer, withProfiles } from '@/lib/server/challenges';

export const dynamic = 'force-dynamic';

export const GET = handle(async (_req, { params }) => {
  let c = await store().getChallenge(params.id);
  if (!c) throw new HttpError(404, 'This challenge does not exist.');
  c = await ensureSettled(c);
  const viewer = await sessionWallet();
  return ok({ challenge: forViewer(c, viewer), profiles: await withProfiles([c]), now: Date.now() });
});

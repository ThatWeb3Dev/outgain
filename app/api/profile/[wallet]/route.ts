import { handle, HttpError, ok } from '@/lib/server/http';
import { store } from '@/lib/server/store';
import { settleDue, statsFor, withProfiles, forViewer } from '@/lib/server/challenges';
import { sessionWallet } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

export const GET = handle(async (_req, { params }) => {
  const p = await store().getProfile(params.wallet);
  if (!p) throw new HttpError(404, 'No Outgain profile for this wallet yet.');
  const rows = await settleDue(await store().listChallenges({ wallet: p.wallet, limit: 100 }));
  const viewer = await sessionWallet();
  return ok({
    profile: p,
    stats: statsFor(p.wallet, rows),
    challenges: rows.map((c) => forViewer(c, viewer)),
    profiles: await withProfiles(rows),
  });
});

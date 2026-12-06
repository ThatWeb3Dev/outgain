import { handle, HttpError, ok, requireWallet } from '@/lib/server/http';
import { sessionWallet } from '@/lib/server/session';
import { store } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const w = await sessionWallet();
  if (!w) return ok({ profile: null });
  return ok({ profile: await store().getProfile(w) });
});

export const PATCH = handle(async (req) => {
  const w = await requireWallet();
  const { username } = await req.json();
  const u = String(username ?? '').trim();
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(u)) throw new HttpError(400, 'Use 3 to 20 letters, numbers, dashes or underscores.');
  if (await store().usernameTaken(u, w)) throw new HttpError(409, 'That username is taken.');
  return ok({ profile: await store().updateProfile(w, { username: u }) });
});

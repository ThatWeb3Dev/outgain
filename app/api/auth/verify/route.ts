import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { PublicKey } from '@solana/web3.js';
import { handle, HttpError, ok } from '@/lib/server/http';
import { setSession, signInMessage, takeNonce } from '@/lib/server/session';
import { store } from '@/lib/server/store';
import { defaultUsername } from '@/lib/server/names';

export const POST = handle(async (req) => {
  const { wallet, signature } = await req.json();
  const n = await takeNonce();
  if (!n || n.wallet !== wallet) throw new HttpError(400, 'Sign-in request expired. Try again.');
  const msg = new TextEncoder().encode(signInMessage(n));
  let valid = false;
  try {
    valid = nacl.sign.detached.verify(msg, bs58.decode(signature), new PublicKey(wallet).toBytes());
  } catch { valid = false; }
  if (!valid) throw new HttpError(401, 'Signature did not match this wallet.');
  let profile = await store().getProfile(wallet);
  const isNew = !profile;
  if (!profile) profile = await store().insertProfile({ wallet, username: defaultUsername(wallet), created_at: new Date().toISOString() });
  await setSession(wallet);
  return ok({ profile, isNew });
});

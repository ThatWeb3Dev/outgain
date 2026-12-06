import { PublicKey } from '@solana/web3.js';
import { handle, HttpError, ok } from '@/lib/server/http';
import { setNonce, signInMessage } from '@/lib/server/session';

export const POST = handle(async (req) => {
  const { wallet } = await req.json();
  try { new PublicKey(wallet); } catch { throw new HttpError(400, 'Invalid wallet address.'); }
  const url = new URL(req.url);
  const domain = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? url.host;
  const proto = req.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '');
  const r = {
    wallet,
    nonce: crypto.randomUUID().replace(/-/g, '').slice(0, 16),
    issuedAt: new Date().toISOString(),
    domain,
    uri: `${proto}://${domain}`,
  };
  await setNonce(r);
  return ok({ message: signInMessage(r) });
});

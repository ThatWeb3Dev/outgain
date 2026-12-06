import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { config } from './config';

const key = () => new TextEncoder().encode(config.sessionSecret);
const SESSION = 'og_session';
const NONCE = 'og_nonce';
const secure = process.env.NODE_ENV === 'production';

async function sign(payload: Record<string, unknown>, ttl: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(ttl).sign(key());
}
async function read(token?: string) {
  if (!token) return null;
  try {
    return (await jwtVerify(token, key())).payload as Record<string, any>;
  } catch {
    return null;
  }
}

export type SignInRequest = { wallet: string; nonce: string; issuedAt: string; domain: string; uri: string };

/**
 * Sign-In With Solana (SIWS) message. Phantom and Solflare check that `domain`
 * equals the site's host, so it must come from the request, never be hard-coded.
 */
export function signInMessage(r: SignInRequest) {
  return [
    `${r.domain} wants you to sign in with your Solana account:`,
    r.wallet,
    '',
    'Sign in to Outgain. This is free and does not send a transaction.',
    '',
    `URI: ${r.uri}`,
    'Version: 1',
    `Nonce: ${r.nonce}`,
    `Issued At: ${r.issuedAt}`,
  ].join('\n');
}

export async function setNonce(r: SignInRequest) {
  cookies().set(NONCE, await sign(r, '10m'), { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: 600 });
}
export async function takeNonce() {
  const p = await read(cookies().get(NONCE)?.value);
  cookies().delete(NONCE);
  return p as SignInRequest | null;
}

export async function setSession(wallet: string) {
  cookies().set(SESSION, await sign({ wallet }, '7d'), { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: 7 * 86400 });
}
export function clearSession() {
  cookies().delete(SESSION);
}
export async function sessionWallet(): Promise<string | null> {
  const p = await read(cookies().get(SESSION)?.value);
  return typeof p?.wallet === 'string' ? p.wallet : null;
}

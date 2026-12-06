import 'server-only';
import { NextResponse } from 'next/server';
import { sessionWallet } from './session';
import { EscrowError } from './escrow';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const ok = (data: unknown) => NextResponse.json(data);

export async function requireWallet() {
  const w = await sessionWallet();
  if (!w) throw new HttpError(401, 'Connect your wallet and sign in first.');
  return w;
}

export function handle(fn: (req: Request, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try {
      return await fn(req, ctx);
    } catch (e: any) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof EscrowError) return NextResponse.json({ error: e.message }, { status: 400 });
      console.error('[outgain]', e);
      return NextResponse.json({ error: process.env.NODE_ENV === 'production' ? 'Something went wrong on the server. Try again.' : `Server error: ${e?.message ?? e}` }, { status: 500 });
    }
  };
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(path, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  let data: any = null;
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  return data as T;
}

export type CoinRow = { symbol: string; name: string; group: string; logo: string | null; price: number; change24h: number | null; mcap: number | null };

export type EscrowConfig =
  | { mode: 'demo' }
  | { mode: 'onchain'; mint: string; vault: string; vaultAta: string; decimals: number; rpc: string; cluster: string };

export type AppConfig = { escrow: EscrowConfig; enable5m: boolean; priceSource: 'pyth' | 'mock' };

export function explorerTx(sig: string, cluster = 'devnet') {
  return `https://explorer.solana.com/tx/${sig}${cluster === 'mainnet-beta' ? '' : `?cluster=${cluster}`}`;
}

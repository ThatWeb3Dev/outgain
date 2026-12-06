'use client';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, type CoinRow } from '@/lib/client/api';

type Ctx = { coins: CoinRow[] | null; error: string | null; map: Record<string, CoinRow> };
const CoinsCtx = createContext<Ctx>({ coins: null, error: null, map: {} });

export function CoinsProvider({ children }: { children: React.ReactNode }) {
  const [coins, setCoins] = useState<CoinRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => api<{ coins: CoinRow[] }>('/api/coins')
      .then((r) => { if (alive) { setCoins(r.coins); setError(null); } })
      .catch((e) => alive && setError(e.message));
    load();
    const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const map = useMemo(() => Object.fromEntries((coins ?? []).map((c) => [c.symbol, c])), [coins]);
  return <CoinsCtx.Provider value={{ coins, error, map }}>{children}</CoinsCtx.Provider>;
}

export const useCoinList = () => useContext(CoinsCtx);
export const useCoinMap = () => useContext(CoinsCtx).map;

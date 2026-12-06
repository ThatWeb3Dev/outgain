'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client/api';

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

export function usePrices(symbols: string[], interval = 5000, enabled = true) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [at, setAt] = useState(0);
  const key = symbols.slice().sort().join(',');
  useEffect(() => {
    if (!enabled || !key) return;
    let alive = true;
    const load = () => api<{ prices: Record<string, number>; at: number }>(`/api/prices?symbols=${key}`)
      .then((r) => { if (alive) { setPrices(r.prices); setAt(r.at); } })
      .catch(() => {});
    load();
    const t = setInterval(load, interval);
    return () => { alive = false; clearInterval(t); };
  }, [key, interval, enabled]);
  return { prices, at };
}

export { useCoinList as useCoins } from './coins-context';

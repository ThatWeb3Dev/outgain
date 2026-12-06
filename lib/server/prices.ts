import 'server-only';
import { COINS, COIN_BY_SYMBOL } from '../coins';
import { config } from './config';

type PriceMap = Record<string, number>;

const g = globalThis as unknown as {
  __feeds?: { at: number; map: Record<string, string> };
  __latest?: { at: number; prices: PriceMap };
  __market?: { at: number; data: Record<string, MarketInfo> };
  __charts?: Record<string, { at: number; points: [number, number][] }>;
};

// ---------------------------------------------------------------- mock source (offline dev)

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}
/** Deterministic wobble so the same timestamp always gives the same price. */
function mockPrice(symbol: string, tsSec: number) {
  const c = COIN_BY_SYMBOL[symbol];
  const h = hash(symbol);
  const vol = c.group === 'meme' ? 2.2 : c.group === 'major' ? 1 : 1.5;
  const t = tsSec;
  const w =
    0.03 * Math.sin(t / (900 + (h % 700)) + h) +
    0.012 * Math.sin(t / (61 + (h % 50)) + h / 7) +
    0.006 * Math.sin(t / (13 + (h % 9)) + h / 3);
  return c.mock * (1 + w * vol);
}

// ---------------------------------------------------------------- Pyth Hermes

async function feedMap(): Promise<Record<string, string>> {
  if (g.__feeds && Date.now() - g.__feeds.at < 3600_000) return g.__feeds.map;
  const res = await fetch(`${config.hermes}/v2/price_feeds?asset_type=crypto`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Pyth feed list failed (${res.status})`);
  const feeds: { id: string; attributes: Record<string, string> }[] = await res.json();
  const wanted = new Set(COINS.map((c) => c.symbol));
  const map: Record<string, string> = {};
  for (const f of feeds) {
    const sym = f.attributes?.symbol ?? '';
    const m = /^Crypto\.([A-Z0-9]+)\/USD$/.exec(sym);
    if (m && wanted.has(m[1]) && !map[m[1]]) map[m[1]] = f.id;
  }
  g.__feeds = { at: Date.now(), map };
  return map;
}

function parse(json: any, idToSym: Record<string, string>): PriceMap {
  const out: PriceMap = {};
  for (const p of json?.parsed ?? []) {
    const sym = idToSym[String(p.id).replace(/^0x/, '')];
    if (!sym) continue;
    const v = Number(p.price.price) * 10 ** Number(p.price.expo);
    if (v > 0) out[sym] = v;
  }
  return out;
}

const T = () => AbortSignal.timeout(8000);

async function hermes(pathPart: string, symbols: string[]): Promise<PriceMap> {
  const map = await feedMap();
  const ids = symbols.map((s) => map[s]).filter(Boolean);
  if (!ids.length) return {};
  const idToSym = Object.fromEntries(Object.entries(map).map(([s, id]) => [id.replace(/^0x/, ''), s]));
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 25) chunks.push(ids.slice(i, i + 25));
  const results = await Promise.allSettled(chunks.map(async (chunk) => {
    const qs = chunk.map((id) => `ids[]=${id}`).join('&');
    const res = await fetch(`${config.hermes}${pathPart}?${qs}&parsed=true`, { cache: 'no-store', signal: T() });
    if (!res.ok) throw new Error(`Pyth price request failed (${res.status}): ${(await res.text()).slice(0, 120)}`);
    return parse(await res.json(), idToSym);
  }));
  const out: PriceMap = {};
  const errors: string[] = [];
  for (const r of results) r.status === 'fulfilled' ? Object.assign(out, r.value) : errors.push(String(r.reason?.message ?? r.reason));
  if (errors.length) console.warn('[outgain] some Pyth requests failed:', errors[0]);
  if (!Object.keys(out).length) throw new Error(errors[0] ?? 'Pyth returned no prices');
  return out;
}

// ---------------------------------------------------------------- CoinGecko fallback (used only if Pyth is unreachable)

async function geckoLatest(symbols: string[]): Promise<PriceMap> {
  const coins = symbols.map((s) => COIN_BY_SYMBOL[s]).filter(Boolean);
  const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coins.map((c) => c.cg).join(',')}&vs_currencies=usd`, { cache: 'no-store', signal: T() });
  if (!res.ok) throw new Error(`CoinGecko price request failed (${res.status})`);
  const j = await res.json();
  return Object.fromEntries(coins.filter((c) => j[c.cg]?.usd).map((c) => [c.symbol, Number(j[c.cg].usd)]));
}

async function geckoAt(symbols: string[], tsSec: number): Promise<PriceMap> {
  const out: PriceMap = {};
  await Promise.all(symbols.map(async (s) => {
    const cg = COIN_BY_SYMBOL[s]?.cg;
    const res = await fetch(`https://api.coingecko.com/api/v3/coins/${cg}/market_chart/range?vs_currency=usd&from=${tsSec - 900}&to=${tsSec + 900}`, { cache: 'no-store', signal: T() });
    if (!res.ok) return;
    const pts: [number, number][] = (await res.json()).prices ?? [];
    let best: [number, number] | null = null;
    for (const p of pts) if (!best || Math.abs(p[0] / 1000 - tsSec) < Math.abs(best[0] / 1000 - tsSec)) best = p;
    if (best) out[s] = best[1];
  }));
  return out;
}

// ---------------------------------------------------------------- public API

/** Coins that currently have a price feed. */
export async function availableSymbols(): Promise<Set<string>> {
  if (config.priceSource === 'mock') return new Set(COINS.map((c) => c.symbol));
  try {
    return new Set(Object.keys(await feedMap()));
  } catch (e: any) {
    console.warn('[outgain] Pyth feed list unreachable, allowing every listed coin:', e.message);
    return new Set(COINS.map((c) => c.symbol));
  }
}

export async function latestPrices(symbols: string[] = COINS.map((c) => c.symbol)): Promise<PriceMap> {
  const now = Date.now();
  if (config.priceSource === 'mock') {
    return Object.fromEntries(symbols.map((s) => [s, mockPrice(s, Math.floor(now / 1000))]));
  }
  if (!g.__latest || now - g.__latest.at > 3000) {
    const all = COINS.map((c) => c.symbol);
    let prices: PriceMap;
    try {
      prices = await hermes('/v2/updates/price/latest', all);
    } catch (e: any) {
      console.warn('[outgain] Pyth unreachable, using CoinGecko prices:', e.message);
      try {
        prices = await geckoLatest(all);
      } catch (e2: any) {
        if (g.__latest) return Object.fromEntries(symbols.filter((s) => g.__latest!.prices[s]).map((s) => [s, g.__latest!.prices[s]]));
        throw new Error(`Live prices unavailable. Pyth: ${e.message}. CoinGecko: ${e2.message}`);
      }
    }
    g.__latest = { at: now, prices };
  }
  return Object.fromEntries(symbols.filter((s) => g.__latest!.prices[s]).map((s) => [s, g.__latest!.prices[s]]));
}

/** Prices at (or just after) a past unix timestamp, used for settlement. */
export async function pricesAt(symbols: string[], tsSec: number): Promise<PriceMap> {
  if (config.priceSource === 'mock') return Object.fromEntries(symbols.map((s) => [s, mockPrice(s, tsSec)]));
  let out: PriceMap = {};
  try {
    out = await hermes(`/v2/updates/price/${tsSec}`, symbols);
  } catch (e: any) {
    console.warn('[outgain] Pyth history unreachable, trying CoinGecko:', e.message);
  }
  const gap = symbols.filter((s) => !out[s]);
  if (gap.length) Object.assign(out, await geckoAt(gap, tsSec).catch(() => ({})));
  let missing = symbols.filter((s) => !out[s]);
  if (missing.length) {
    // last resort so a race never hangs in "settling": use the current price for what is still missing
    console.warn(`[outgain] no historical price for ${missing.join(', ')} at ${tsSec}; using the latest price`);
    Object.assign(out, await latestPrices(missing).catch(() => ({})));
    missing = symbols.filter((s) => !out[s]);
  }
  if (missing.length) throw new Error(`No price for ${missing.join(', ')}`);
  return out;
}

export type MarketInfo = { change24h: number | null; image: string | null; mcap: number | null };

/** 24h change, logo URL and market cap from CoinGecko, for display only. Never used for settlement. */
export async function marketInfo(): Promise<Record<string, MarketInfo>> {
  const now = Date.now();
  if (g.__market && now - g.__market.at < 120_000) return g.__market.data;
  const data: Record<string, MarketInfo> = {};
  if (config.priceSource === 'mock') {
    COINS.forEach((c, i) => (data[c.symbol] = { change24h: ((hash(c.symbol) % 1600) - 800) / 100, image: null, mcap: 1e12 / (i + 1) }));
  } else {
    try {
      const ids = COINS.map((c) => c.cg).join(',');
      const res = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&per_page=250&price_change_percentage=24h`, { cache: 'no-store' });
      if (res.ok) {
        const rows: any[] = await res.json();
        const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
        for (const c of COINS) {
          const r = byId[c.cg];
          if (r) data[c.symbol] = { change24h: r.price_change_percentage_24h ?? null, image: r.image ?? null, mcap: r.market_cap ?? null };
        }
      }
    } catch {
      /* display-only */
    }
    if (!Object.keys(data).length && g.__market) return g.__market.data; // keep the last good copy
  }
  g.__market = { at: now, data };
  return data;
}

export const RANGES = {
  '1D': { sec: 86400, res: '15', cgDays: '1' },
  '7D': { sec: 7 * 86400, res: '60', cgDays: '7' },
  '1M': { sec: 30 * 86400, res: '240', cgDays: '30' },
  '3M': { sec: 90 * 86400, res: '1D', cgDays: '90' },
} as const;
export type Range = keyof typeof RANGES;

/** Price history for the asset chart popup: [unix ms, price][] */
export async function chartSeries(symbol: string, range: Range): Promise<[number, number][]> {
  const key = `${symbol}:${range}`;
  g.__charts ??= {};
  const hit = g.__charts[key];
  if (hit && Date.now() - hit.at < 60_000) return hit.points;
  const r = RANGES[range];
  const to = Math.floor(Date.now() / 1000);
  const from = to - r.sec;
  let points: [number, number][] = [];
  if (config.priceSource === 'mock') {
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const t = from + Math.round((r.sec * i) / n);
      points.push([t * 1000, mockPrice(symbol, t)]);
    }
  } else {
    try {
      const url = `https://benchmarks.pyth.network/v1/shims/tradingview/history?symbol=${encodeURIComponent(`Crypto.${symbol}/USD`)}&resolution=${r.res}&from=${from}&to=${to}`;
      const res = await fetch(url, { cache: 'no-store' });
      const j = res.ok ? await res.json() : null;
      if (j?.s === 'ok' && Array.isArray(j.t)) points = j.t.map((t: number, i: number) => [t * 1000, Number(j.c[i])]);
    } catch { /* fall through */ }
    if (points.length < 2) {
      const cg = COIN_BY_SYMBOL[symbol]?.cg;
      try {
        const res = await fetch(`https://api.coingecko.com/api/v3/coins/${cg}/market_chart?vs_currency=usd&days=${r.cgDays}`, { cache: 'no-store' });
        const j = res.ok ? await res.json() : null;
        if (Array.isArray(j?.prices)) points = j.prices.map((p: [number, number]) => [p[0], p[1]]);
      } catch { /* none */ }
    }
  }
  g.__charts[key] = { at: Date.now(), points };
  return points;
}

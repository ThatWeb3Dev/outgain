import { COINS } from '@/lib/coins';
import { handle, ok } from '@/lib/server/http';
import { availableSymbols, latestPrices, marketInfo } from '@/lib/server/prices';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => {
  const [avail, prices, market] = await Promise.all([availableSymbols(), latestPrices(), marketInfo()]);
  const coins = COINS.filter((c) => avail.has(c.symbol) && prices[c.symbol])
    .map((c, i) => ({
      symbol: c.symbol, name: c.name, group: c.group,
      logo: c.logo ? `/coins/${c.symbol}.svg` : market[c.symbol]?.image ?? null,
      price: prices[c.symbol],
      change24h: market[c.symbol]?.change24h ?? null,
      mcap: market[c.symbol]?.mcap ?? null,
      order: i,
    }))
    .sort((a, b) => (b.mcap ?? 0) - (a.mcap ?? 0) || a.order - b.order);
  return ok({ coins });
});

import { handle, ok } from '@/lib/server/http';
import { latestPrices } from '@/lib/server/prices';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req) => {
  const s = new URL(req.url).searchParams.get('symbols');
  const symbols = s ? s.split(',').filter(Boolean).slice(0, 30) : undefined;
  return ok({ prices: await latestPrices(symbols), at: Date.now() });
});

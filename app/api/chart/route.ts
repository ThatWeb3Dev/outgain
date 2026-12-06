import { COIN_BY_SYMBOL } from '@/lib/coins';
import { handle, HttpError, ok } from '@/lib/server/http';
import { chartSeries, RANGES, type Range } from '@/lib/server/prices';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req) => {
  const sp = new URL(req.url).searchParams;
  const symbol = sp.get('symbol') ?? '';
  const range = (sp.get('range') ?? '1D') as Range;
  if (!COIN_BY_SYMBOL[symbol]) throw new HttpError(400, 'Unknown asset.');
  if (!RANGES[range]) throw new HttpError(400, 'Unknown range.');
  return ok({ symbol, range, points: await chartSeries(symbol, range) });
});

import { handle, ok } from '@/lib/server/http';
import { escrowInfo } from '@/lib/server/escrow';
import { config } from '@/lib/server/config';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => ok({ escrow: escrowInfo(), enable5m: config.enable5m, priceSource: config.priceSource }));

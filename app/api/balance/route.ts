import { handle, ok, requireWallet } from '@/lib/server/http';
import { balanceOf } from '@/lib/server/escrow';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => ok({ balance: await balanceOf(await requireWallet()) }));

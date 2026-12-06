import { handle, ok, requireWallet } from '@/lib/server/http';
import { faucet } from '@/lib/server/escrow';
export const POST = handle(async () => ok(await faucet(await requireWallet())));

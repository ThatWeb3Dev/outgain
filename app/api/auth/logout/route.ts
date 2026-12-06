import { handle, ok } from '@/lib/server/http';
import { clearSession } from '@/lib/server/session';
export const POST = handle(async () => { clearSession(); return ok({ ok: true }); });

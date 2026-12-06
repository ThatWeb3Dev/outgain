import 'server-only';

export const config = {
  sessionSecret: process.env.SESSION_SECRET || 'dev-only-insecure-secret-change-me-please-0000',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  vaultSecret: process.env.VAULT_SECRET_KEY || '',
  mint: process.env.NEXT_PUBLIC_USDC_MINT || process.env.NEXT_PUBLIC_USDT_MINT || '', // USDT name kept for older .env files
  rpc: process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com',
  cluster: process.env.NEXT_PUBLIC_CLUSTER || 'devnet',
  priceSource: (process.env.PRICE_SOURCE || 'pyth') as 'pyth' | 'mock',
  hermes: process.env.PYTH_HERMES_URL || 'https://hermes.pyth.network',
  enable5m: process.env.NEXT_PUBLIC_ENABLE_5M === 'true',
};

export const escrowMode: 'demo' | 'onchain' = config.vaultSecret && config.mint ? 'onchain' : 'demo';

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  console.warn('[outgain] SESSION_SECRET is not set. Set it before deploying.');
}

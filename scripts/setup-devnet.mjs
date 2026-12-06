// One-time devnet setup for "onchain" escrow mode.
// Creates (or reuses) the vault keypair, a 6-decimal test USDC mint whose mint authority is the vault,
// and the vault's token account. Prints the env vars to paste into .env.local / Vercel.
//
//   node scripts/setup-devnet.mjs                 # new vault
//   VAULT_SECRET_KEY=... node scripts/setup-devnet.mjs   # reuse an existing vault
import { Connection, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { createMint, getOrCreateAssociatedTokenAccount } from '@solana/spl-token';
import bs58 from 'bs58';
import fs from 'fs';
import crypto from 'crypto';

const rpc = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com';
const conn = new Connection(rpc, 'confirmed');
const vault = process.env.VAULT_SECRET_KEY
  ? Keypair.fromSecretKey(bs58.decode(process.env.VAULT_SECRET_KEY))
  : Keypair.generate();

console.log('Vault address:', vault.publicKey.toBase58());
let bal = await conn.getBalance(vault.publicKey);
if (bal < 0.2 * LAMPORTS_PER_SOL) {
  console.log('Requesting a 1 SOL devnet airdrop for fees...');
  try {
    const sig = await conn.requestAirdrop(vault.publicKey, LAMPORTS_PER_SOL);
    await conn.confirmTransaction(sig, 'confirmed');
  } catch (e) {
    console.log('\nAirdrop failed (devnet faucet is often rate limited).');
    console.log(`Send devnet SOL to ${vault.publicKey.toBase58()} from https://faucet.solana.com, then run again with:`);
    console.log(`VAULT_SECRET_KEY=${bs58.encode(vault.secretKey)} npm run setup:devnet\n`);
    process.exit(1);
  }
  bal = await conn.getBalance(vault.publicKey);
}
console.log('Vault SOL:', bal / LAMPORTS_PER_SOL);

const mint = await createMint(conn, vault, vault.publicKey, null, 6);
const ata = await getOrCreateAssociatedTokenAccount(conn, vault, mint, vault.publicKey);
console.log('Test USDC mint:', mint.toBase58());
console.log('Vault token account:', ata.address.toBase58());
const lines = [
  `VAULT_SECRET_KEY=${bs58.encode(vault.secretKey)}`,
  `NEXT_PUBLIC_USDC_MINT=${mint.toBase58()}`,
  `NEXT_PUBLIC_RPC_URL=${rpc}`,
  'NEXT_PUBLIC_CLUSTER=devnet',
  `SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}`,
  'PRICE_SOURCE=pyth',
  'NEXT_PUBLIC_ENABLE_5M=true',
];
fs.writeFileSync('.env.devnet', lines.join('\n') + '\n');
console.log('\nSaved to .env.devnet. Copy it to .env.local for local runs, and paste the same lines into');
console.log('Vercel > Project > Settings > Environment Variables (add your Supabase keys there too).\n');
console.log(lines.join('\n'));
console.log('\nKeep VAULT_SECRET_KEY private. It controls the escrow and the test token.');

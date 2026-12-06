import 'server-only';
import bs58 from 'bs58';
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createMintToInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import { config, escrowMode } from './config';
import { store } from './store';

export const DECIMALS = 6;
const toBase = (usdt: number) => BigInt(Math.round(usdt * 10 ** DECIMALS));

export const FAUCET_AMOUNT = 100;
const FAUCET_CAP = 200;

let _vault: Keypair | null = null;
function vault() {
  if (!_vault) {
    const raw = config.vaultSecret.trim();
    _vault = Keypair.fromSecretKey(raw.startsWith('[') ? Uint8Array.from(JSON.parse(raw)) : bs58.decode(raw));
  }
  return _vault;
}
const conn = () => new Connection(config.rpc, 'confirmed');
const mint = () => new PublicKey(config.mint);

export function escrowInfo() {
  if (escrowMode !== 'onchain') return { mode: 'demo' as const };
  const v = vault().publicKey;
  return {
    mode: 'onchain' as const,
    mint: config.mint,
    vault: v.toBase58(),
    vaultAta: getAssociatedTokenAddressSync(mint(), v).toBase58(),
    decimals: DECIMALS,
    rpc: config.rpc,
    cluster: config.cluster,
  };
}

export class EscrowError extends Error {}

/**
 * Takes a stake from a player.
 * demo:    debits the off-chain test balance.
 * onchain: verifies that `signature` is a confirmed USDC transfer of exactly `amount`
 *          from `wallet` into the vault, and that it was not used before.
 */
export async function collectStake(wallet: string, amount: number, signature?: string): Promise<string | null> {
  if (escrowMode === 'demo') {
    try {
      await store().addBalance(wallet, -amount);
    } catch (e: any) {
      if (e.message === 'INSUFFICIENT') throw new EscrowError('Not enough test USDC. Use "Get test USDC" first.');
      throw e;
    }
    return null;
  }

  if (!signature) throw new EscrowError('Missing payment signature.');
  const c = conn();
  let tx = null;
  for (let i = 0; i < 6 && !tx; i++) {
    tx = await c.getParsedTransaction(signature, { maxSupportedTransactionVersion: 0, commitment: 'confirmed' });
    if (!tx) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!tx) throw new EscrowError('Payment transaction was not found on-chain yet. Try again in a few seconds.');
  if (tx.meta?.err) throw new EscrowError('Payment transaction failed on-chain.');
  if (tx.blockTime && Date.now() / 1000 - tx.blockTime > 15 * 60) throw new EscrowError('Payment transaction is too old.');

  const { vaultAta } = escrowInfo() as { vaultAta: string };
  const all = [
    ...tx.transaction.message.instructions,
    ...(tx.meta?.innerInstructions ?? []).flatMap((x) => x.instructions),
  ] as any[];
  const ok = all.some((ix) => {
    const p = ix.parsed;
    if (!p || ix.program !== 'spl-token' || p.type !== 'transferChecked') return false;
    const info = p.info;
    return (
      info.mint === config.mint &&
      info.destination === vaultAta &&
      info.authority === wallet &&
      BigInt(info.tokenAmount.amount) === toBase(amount)
    );
  });
  if (!ok) throw new EscrowError('Payment does not match this challenge (wrong amount, sender or destination).');
  if (!(await store().claimSignature(signature))) throw new EscrowError('This payment was already used.');
  return signature;
}

/** Sends USDC from the escrow to a player. Returns the transaction signature in onchain mode. */
export async function payOut(wallet: string, amount: number): Promise<string | null> {
  if (amount <= 0) return null;
  if (escrowMode === 'demo') {
    await store().addBalance(wallet, amount);
    return null;
  }
  const v = vault();
  const owner = new PublicKey(wallet);
  const from = getAssociatedTokenAddressSync(mint(), v.publicKey);
  const to = getAssociatedTokenAddressSync(mint(), owner);
  const tx = new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(v.publicKey, to, owner, mint()),
    createTransferCheckedInstruction(from, mint(), to, v.publicKey, toBase(amount), DECIMALS),
  );
  return sendFromVault(tx);
}

async function sendFromVault(tx: Transaction) {
  const c = conn();
  const v = vault();
  const { blockhash, lastValidBlockHeight } = await c.getLatestBlockhash('confirmed');
  tx.recentBlockhash = blockhash;
  tx.feePayer = v.publicKey;
  tx.sign(v);
  const sig = await c.sendRawTransaction(tx.serialize());
  const res = await c.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed');
  if (res.value.err) throw new Error('Payout transaction failed.');
  return sig;
}

export async function balanceOf(wallet: string): Promise<number> {
  if (escrowMode === 'demo') return store().getBalance(wallet);
  try {
    const ata = getAssociatedTokenAddressSync(mint(), new PublicKey(wallet));
    const b = await conn().getTokenAccountBalance(ata);
    return Number(b.value.uiAmount ?? 0);
  } catch {
    return 0;
  }
}

/** Gives a player test USDC. The vault is the mint authority of the devnet test token. */
export async function faucet(wallet: string): Promise<{ balance: number; tx: string | null }> {
  const bal = await balanceOf(wallet);
  if (bal >= FAUCET_CAP) throw new EscrowError(`You already have ${bal} test USDC. The faucet tops up to ${FAUCET_CAP}.`);
  if (escrowMode === 'demo') {
    return { balance: await store().addBalance(wallet, FAUCET_AMOUNT), tx: null };
  }
  const v = vault();
  const owner = new PublicKey(wallet);
  const to = getAssociatedTokenAddressSync(mint(), owner);
  const tx = new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(v.publicKey, to, owner, mint()),
    createMintToInstruction(mint(), to, v.publicKey, toBase(FAUCET_AMOUNT)),
  );
  // top up a little devnet SOL so new players can pay transaction fees without hunting for a faucet
  const sol = await conn().getBalance(owner);
  if (sol < 0.005 * LAMPORTS_PER_SOL) {
    tx.add(SystemProgram.transfer({ fromPubkey: v.publicKey, toPubkey: owner, lamports: 0.02 * LAMPORTS_PER_SOL }));
  }
  const sig = await sendFromVault(tx);
  return { balance: bal + FAUCET_AMOUNT, tx: sig };
}

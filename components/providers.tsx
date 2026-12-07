'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import bs58 from 'bs58';
import { ConnectionProvider as CP, WalletProvider as WP, useConnection, useWallet } from '@solana/wallet-adapter-react';

// the adapter packages ship React 19 types; cast so they type-check under React 18
const ConnectionProvider = CP as unknown as React.FC<{ endpoint: string; children: React.ReactNode }>;
const WalletProvider = WP as unknown as React.FC<{ wallets: any[]; autoConnect?: boolean; children: React.ReactNode }>;
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare';
import { ComputeBudgetProgram, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { createTransferCheckedInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import type { Profile } from '@/lib/game';
import { api, type AppConfig } from '@/lib/client/api';
import { ConnectModal } from './connect-modal';
import { CoinsProvider } from './coins-context';
import { ChartModalHost } from './chart-modal';
import { Toaster, toast } from './toast';

type Ctx = {
  profile: Profile | null;
  setProfile: (p: Profile | null) => void;
  ready: boolean;
  config: AppConfig | null;
  balance: number | null;
  refreshBalance: () => Promise<void>;
  openConnect: () => void;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  signingIn: boolean;
  /** Makes sure the user is signed in (opens the wallet picker if needed). Returns false if not. */
  requireAuth: () => boolean;
  getTestUsdt: () => Promise<void>;
  fauceting: boolean;
  /** Pays a stake into escrow (onchain mode) and returns the signature, or undefined in demo mode. */
  payStake: (amount: number) => Promise<string | undefined>;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => useContext(AppCtx)!;

export function Providers({ children }: { children: React.ReactNode }) {
  const endpoint = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com';
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <CoinsProvider>
          <AppProvider>{children}</AppProvider>
        </CoinsProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

function AppProvider({ children }: { children: React.ReactNode }) {
  const { publicKey, connected, signMessage, signTransaction, disconnect } = useWallet();
  const { connection } = useConnection();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const wantSignIn = useRef(false);

  useEffect(() => {
    api<{ profile: Profile | null }>('/api/me').then((r) => setProfile(r.profile)).catch(() => {}).finally(() => setReady(true));
    api<AppConfig>('/api/config').then(setConfig).catch(() => {});
  }, []);

  const refreshBalance = useCallback(async () => {
    if (!profile) return setBalance(null);
    try { setBalance((await api<{ balance: number }>('/api/balance')).balance); } catch { /* ignore */ }
  }, [profile]);
  useEffect(() => { refreshBalance(); }, [refreshBalance]);

  const signingRef = useRef(false);
  const signIn = useCallback(async () => {
    if (signingRef.current) return false;
    if (!publicKey || !signMessage) {
      toast('This wallet cannot sign messages. Try Phantom or Solflare.', 'error');
      return false;
    }
    signingRef.current = true;
    setSigningIn(true);
    try {
      const wallet = publicKey.toBase58();
      const { message } = await api<{ message: string }>('/api/auth/nonce', { body: { wallet } });
      const sig = await signMessage(new TextEncoder().encode(message));
      const r = await api<{ profile: Profile; isNew: boolean }>('/api/auth/verify', { body: { wallet, signature: bs58.encode(sig) } });
      setProfile(r.profile);
      toast(r.isNew ? `Profile created. You are ${r.profile.username}.` : `Signed in as ${r.profile.username}.`);
      return true;
    } catch (e: any) {
      toast(e?.message?.includes('reject') ? 'Sign-in cancelled in the wallet.' : e.message, 'error');
      return false;
    } finally {
      signingRef.current = false;
      setSigningIn(false);
    }
  }, [publicKey, signMessage]);

  // after the user picks a wallet in our modal, ask it to sign the login message
  useEffect(() => {
    if (connected && publicKey && wantSignIn.current) {
      wantSignIn.current = false;
      if (profile?.wallet !== publicKey.toBase58()) signIn();
    }
  }, [connected, publicKey, profile, signIn]);

  const openConnect = useCallback(() => {
    if (connected && publicKey) {
      signIn();
      return;
    }
    wantSignIn.current = true;
    setConnectOpen(true);
  }, [connected, publicKey, signIn]);

  const signOut = useCallback(async () => {
    await api('/api/auth/logout', { body: {} }).catch(() => {});
    setProfile(null);
    setBalance(null);
    await disconnect().catch(() => {});
  }, [disconnect]);

  const requireAuth = useCallback(() => {
    if (profile) return true;
    openConnect();
    return false;
  }, [profile, openConnect]);

  const [fauceting, setFauceting] = useState(false);
  const getTestUsdt = useCallback(async () => {
    setFauceting(true);
    try {
      const r = await api<{ balance: number }>('/api/faucet', { body: {} });
      await refreshBalance();
      toast(`100 test USDC added. Balance: ${Number(r.balance).toFixed(2)} USDC.`);
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setFauceting(false);
    }
  }, [refreshBalance]);

  const payStake = useCallback(
    async (amount: number) => {
      if (!config || config.escrow.mode === 'demo') return undefined;
      const esc = config.escrow;
      if (!publicKey || !connected) {
        wantSignIn.current = false;
        setConnectOpen(true);
        throw new Error('Connect your wallet to pay the stake.');
      }
      if (profile && publicKey.toBase58() !== profile.wallet) {
        throw new Error('The connected wallet is not the one you signed in with. Switch wallets or sign in again.');
      }
      const mint = new PublicKey(esc.mint);
      const from = getAssociatedTokenAddressSync(mint, publicKey);
      // check the balance first, so the wallet never shows a transaction that is bound to fail
      const have = await connection.getTokenAccountBalance(from).then((b) => Number(b.value.uiAmount ?? 0)).catch(() => 0);
      if (have < amount) throw new Error(`You need ${amount} test USDC but have ${have.toFixed(2)}. Tap “Get 100 test USDC” first.`);
      const sol = await connection.getBalance(publicKey).catch(() => 0);
      if (sol < 10_000) throw new Error('Your wallet needs a little devnet SOL for the network fee. Tap “Get 100 test USDC”, which also sends some SOL.');
      if (!signTransaction) throw new Error('This wallet cannot sign transactions. Use Phantom or Solflare.');

      // Built the way Phantom recommends, so its safety check can simulate it:
      // a v0 transaction, one signer, explicit compute limits, simulated on our RPC first,
      // signed by the wallet and sent through our own devnet RPC.
      const latest = await connection.getLatestBlockhash('confirmed');
      const message = new TransactionMessage({
        payerKey: publicKey,
        recentBlockhash: latest.blockhash,
        instructions: [
          ComputeBudgetProgram.setComputeUnitLimit({ units: 40_000 }),
          ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 10_000 }),
          createTransferCheckedInstruction(from, mint, new PublicKey(esc.vaultAta), publicKey, BigInt(Math.round(amount * 10 ** esc.decimals)), esc.decimals),
        ],
      }).compileToV0Message();
      const tx = new VersionedTransaction(message);

      const sim = await connection.simulateTransaction(tx, { sigVerify: false, commitment: 'confirmed' });
      if (sim.value.err) {
        console.warn('[outgain] stake simulation failed', sim.value.err, sim.value.logs);
        throw new Error('The stake transaction would fail on devnet. Refresh your balance and try again.');
      }

      const signed = await signTransaction(tx);
      const sig = await connection.sendRawTransaction(signed.serialize(), { skipPreflight: false, preflightCommitment: 'confirmed', maxRetries: 3 });
      const res = await connection.confirmTransaction({ signature: sig, ...latest }, 'confirmed');
      if (res.value.err) throw new Error('The stake transaction failed on-chain. Nothing was taken; try again.');
      return sig;
    },
    [config, publicKey, connected, profile, connection, signTransaction],
  );

  const value: Ctx = { profile, setProfile, ready, config, balance, refreshBalance, openConnect, signIn, signOut, signingIn, requireAuth, payStake, getTestUsdt, fauceting };
  return (
    <AppCtx.Provider value={value}>
      {children}
      <ConnectModal open={connectOpen} onClose={() => setConnectOpen(false)} />
      <ChartModalHost />
      <Toaster />
    </AppCtx.Provider>
  );
}

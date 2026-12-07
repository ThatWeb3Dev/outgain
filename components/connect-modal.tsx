'use client';
import { useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletReadyState } from '@solana/wallet-adapter-base';

const INSTALL: Record<string, string> = { Phantom: 'https://phantom.com/download', Solflare: 'https://solflare.com/download' };

export function ConnectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wallets, select, connected, connecting } = useWallet();
  useEffect(() => { if (connected) onClose(); }, [connected, onClose]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="connect-title" className="modal-in w-full max-w-sm rounded-2xl bg-paper p-6" onClick={(e) => e.stopPropagation()}>
        <h2 id="connect-title" className="font-display text-2xl font-medium tracking-tight">Connect a wallet</h2>
        <p className="mt-1 text-[15px] text-slate">Your wallet is your login. We ask it to sign one message to create your profile. No transaction, no fee.</p>
        <ul className="mt-5 space-y-2">
          {wallets.map((w) => {
            const installed = w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable;
            return (
              <li key={w.adapter.name}>
                {installed ? (
                  <button
                    disabled={connecting}
                    onClick={() => select(w.adapter.name)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-mist px-4 py-3 text-left transition-colors hover:border-ink disabled:opacity-60"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.adapter.icon} alt="" className="h-8 w-8 rounded-lg" />
                    <span className="flex-1 font-medium">{w.adapter.name}</span>
                    <span className="text-sm text-slate">{connecting ? 'Opening…' : 'Detected'}</span>
                  </button>
                ) : (
                  <a href={INSTALL[w.adapter.name] ?? w.adapter.url} target="_blank" rel="noreferrer" className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-mist px-4 py-3 text-slate hover:border-steel">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.adapter.icon} alt="" className="h-8 w-8 rounded-lg opacity-60" />
                    <span className="flex-1 font-medium">{w.adapter.name}</span>
                    <span className="text-sm">Install</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 rounded-xl bg-haze px-3 py-2.5 text-[13px] text-steel">
          Outgain runs on Solana <b className="font-medium text-ink">devnet</b>. In Phantom, open Settings, Developer Settings, turn on Testnet Mode and pick Solana Devnet.
        </p>
        <button onClick={onClose} className="mt-5 w-full rounded-full py-2.5 text-[15px] text-slate hover:text-ink">Not now</button>
      </div>
    </div>
  );
}

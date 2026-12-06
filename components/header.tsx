'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useApp } from './providers';
import { Avatar, Spinner } from './ui';
import { Logo } from './logo';
import { ThemeToggle } from './theme';

const NAV = [
  { href: '/', label: 'Arena' },
  { href: '/how-to-play', label: 'How to play' },
  { href: '/assets', label: 'Assets' },
  { href: '/vision', label: 'Vision' },
];

export function Header() {
  const path = usePathname();
  const { profile, ready, openConnect, signOut, balance, signingIn, config, getTestUsdt, fauceting } = useApp();
  const [menu, setMenu] = useState(false);
  const isActive = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));
  return (
    <header className="sticky top-0 z-40 px-3 pt-3">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 rounded-xl border border-mist/70 bg-paper/85 px-3 backdrop-blur-md sm:px-4">
        <Logo />
        <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? 'page' : undefined}
              className={`rounded-lg px-3 py-1.5 text-[14px] transition-colors ${isActive(n.href) ? 'bg-haze text-ink' : 'text-steel hover:text-ink'}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <ThemeToggle />
          {profile && (
            <button onClick={getTestUsdt} disabled={fauceting}
              title={config?.escrow.mode === 'onchain' ? 'Mints 100 devnet test USDC to your wallet' : 'Adds 100 test USDC to your balance'}
              className="hidden items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-haze lg:flex">
              <span className="font-mono tabular-nums">{balance == null ? '…' : balance.toFixed(2)} USDC</span>
              <span className="text-slate">{fauceting ? <Spinner /> : '+ test USDC'}</span>
            </button>
          )}
          {!ready ? null : profile ? (
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Account menu" className="flex items-center rounded-full p-0.5 hover:ring-2 hover:ring-mist">
                <Avatar wallet={profile.wallet} size={30} />
              </button>
              {menu && (
                <div className="modal-in absolute right-0 top-11 w-64 rounded-xl border border-mist bg-paper p-1.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,.35)]" onMouseLeave={() => setMenu(false)}>
                  <div className="px-3 py-2">
                    <div className="font-medium">{profile.username}</div>
                    <div className="font-mono text-[12px] text-slate">{profile.wallet.slice(0, 6)}…{profile.wallet.slice(-6)}</div>
                    <div className="mt-1 font-mono text-[12px] text-steel">{balance == null ? '…' : balance.toFixed(2)} USDC</div>
                  </div>
                  <button onClick={() => { setMenu(false); getTestUsdt(); }} className="block w-full rounded-lg px-3 py-2 text-left text-[14px] hover:bg-haze">Get 100 test USDC</button>
                  <Link onClick={() => setMenu(false)} href={`/u/${profile.wallet}`} className="block rounded-lg px-3 py-2 text-[14px] hover:bg-haze">Profile and history</Link>
                  <button onClick={() => { setMenu(false); signOut(); }} className="block w-full rounded-lg px-3 py-2 text-left text-[14px] hover:bg-haze">Disconnect</button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={openConnect} disabled={signingIn} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[14px] hover:bg-haze">
              {signingIn ? 'Check wallet…' : <><span className="sm:hidden">Log in</span><span className="hidden sm:inline">Connect wallet</span></>}
            </button>
          )}
          <Link href="/new" className="whitespace-nowrap rounded-[9px] bg-ink px-3.5 py-2 text-[14px] font-medium text-paper hover:opacity-90">
            <span className="sm:hidden">New</span><span className="hidden sm:inline">New challenge</span>
          </Link>
        </div>
      </div>
      <nav className="no-scrollbar mx-auto mt-2 flex max-w-6xl gap-1 overflow-x-auto md:hidden" aria-label="Main mobile">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-3 py-1 text-[13px] ${isActive(n.href) ? 'bg-paper text-ink' : 'text-steel'}`}>{n.label}</Link>
        ))}
      </nav>
    </header>
  );
}

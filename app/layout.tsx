import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { Providers } from '@/components/providers';
import { Header } from '@/components/header';
import { THEME_SCRIPT } from '@/components/theme';
import { LogoMark } from '@/components/logo';
import { XLink } from '@/components/x-link';

export const metadata: Metadata = {
  title: 'Outgain: 1v1 crypto basket challenges on Solana',
  description: 'Pick five coins, split $1,000 between them and race one other trader for 1 to 24 hours. Half your stake is always safe. Settled on Solana with Pyth prices.',
  metadataBase: new URL('https://outgain.app'),
  openGraph: { title: 'Outgain: Pick five. Outgain one.', description: '1v1 crypto duels on Solana. Best basket wins.', url: 'https://outgain.app', siteName: 'Outgain' },
  twitter: { card: 'summary', site: '@UseOutgain', creator: '@UseOutgain', title: 'Outgain: Pick five. Outgain one.', description: '1v1 crypto duels on Solana. Best basket wins.' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>
          <Header />
          <main className="mx-auto min-h-[70vh] max-w-6xl px-5 pb-20">{children}</main>
          <footer className="border-t border-mist/70">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-8 text-[13px] text-slate">
              <LogoMark size={20} />
              <span>Outgain runs on Solana devnet with test USDC. Nothing here is real money.</span>
              <Link href="/how-to-play" className="hover:text-ink">How to play</Link>
              <Link href="/assets" className="hover:text-ink">Assets</Link>
              <Link href="/vision" className="hover:text-ink">Vision</Link>
              <XLink label className="hover:text-ink" />
              <span className="ml-auto">Prices by Pyth Network</span>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}

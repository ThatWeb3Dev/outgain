import Link from 'next/link';
import { DotIcon, Tag, TokenMark } from '@/components/ui';
import { PayoutPreview } from '@/components/payout';

export const metadata = { title: 'How to play · Outgain' };

const STEPS: { title: string; body: React.ReactNode; tip?: string }[] = [
  {
    title: 'Get a Solana wallet',
    body: (
      <>
        Install <a className="underline underline-offset-4" href="https://phantom.com/download" target="_blank" rel="noreferrer">Phantom</a> or{' '}
        <a className="underline underline-offset-4" href="https://solflare.com/download" target="_blank" rel="noreferrer">Solflare</a> in your browser.
        Outgain runs on Solana devnet, so switch the wallet to devnet first. In Phantom: Settings, then Developer Settings, then turn on Testnet Mode and pick Solana Devnet.
      </>
    ),
    tip: 'Devnet tokens have no real value',
  },
  {
    title: 'Connect and create your profile',
    body: 'Click Connect wallet at the top and pick your wallet. It asks you to sign one message. Signing is free and sends no transaction. Your profile is created on the spot with a random username, which you can change on your profile page.',
  },
  {
    title: 'Get test USDC',
    body: 'Open the menu under your avatar and choose Get 100 test USDC. That is enough for twenty $5 challenges. You can top up again whenever your balance drops below 200.',
  },
  {
    title: 'Build a $1,000 basket',
    body: 'Pick five assets from more than a hundred: majors like BTC and SOL, Solana tokens like JUP, DeFi, AI and memecoins. Then split $1,000 between them. Each coin needs at least $50, in steps of $10. Put more money on the coins you believe in most.',
    tip: 'Tap the chart icon next to any coin to see its price history before you pick',
  },
  {
    title: 'Choose a stake and a clock',
    body: 'Pick how much to put up: $5, $10, $25, $50 or $100. Then pick how long the race lasts: 1, 6, 12 or 24 hours. Before you post, the page shows exactly what you win and what you get back if you lose. Want higher stakes? Switch on Mayhem mode.',
    tip: 'Mayhem mode: winner takes 1.8× the stake, loser gets nothing back',
  },
  {
    title: 'Post it, or accept someone else’s',
    body: 'Post your challenge and it appears in the Arena for anyone to accept. Or skip posting and accept an open challenge. Either way, you cannot see the other basket before you join, and they cannot see yours.',
    tip: 'Changed your mind? Cancel any time before someone joins and your full stake comes back',
  },
  {
    title: 'Race',
    body: 'The moment the second player joins, both baskets lock and the clock starts. Starting prices are recorded from Pyth at that second. Watch the race bar, the chart and every coin’s move live on the challenge page.',
  },
  {
    title: 'Claim your share',
    body: 'When the clock runs out, the basket worth more wins. Open the challenge page and press Claim. The winner gets their stake back plus 80% of the loser’s at-risk half. The loser claims back half of their stake. A dead heat refunds both players in full.',
  },
];

const EXAMPLE = [
  { s: 'SOL', a: 300, m: 4.0 },
  { s: 'JUP', a: 200, m: -2.5 },
  { s: 'BONK', a: 200, m: 9.0 },
  { s: 'ETH', a: 200, m: 1.0 },
  { s: 'WIF', a: 100, m: -6.0 },
];

const FAQ = [
  { q: 'What if nobody accepts my challenge?', a: 'It stays open until you cancel it. Cancelling returns your full stake.' },
  { q: 'Can I change my basket after the race starts?', a: 'No. Both baskets lock the moment the second player joins, so the race is fair.' },
  { q: 'Where do the prices come from?', a: 'Pyth Network, the price oracle used across Solana. The start price is taken when the race begins and the end price at the exact second it finishes.' },
  { q: 'What is Mayhem mode?', a: 'An all-or-nothing version of the game that the creator turns on when posting. The winner takes 1.8× the stake and the loser gets nothing back, so there is no safe half. A tie still refunds both players in full.' },
  { q: 'Is this real money?', a: 'Not yet. Outgain runs on Solana devnet with a test USDC token, so you can learn the game without risking anything.' },
];

export default function HowToPlay() {
  const total = EXAMPLE.reduce((s, r) => s + r.a * (1 + r.m / 100), 0);
  return (
    <div className="mx-auto max-w-3xl">
      <section className="pb-14 pt-12">
        <Tag>8 steps, about 3 minutes</Tag>
        <h1 className="mt-5 text-[clamp(40px,6vw,72px)] font-medium leading-[1] tracking-[-0.045em]">
          How to play<br /><span className="text-slate">Outgain.</span>
        </h1>
        <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-steel">
          You build a basket of five coins, another player builds theirs, and whoever&apos;s basket grows more by the end of the clock wins.
          Here is every step, from installing a wallet to claiming your winnings.
        </p>
      </section>

      <ol className="border-t border-mist">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid gap-3 border-b border-mist py-9 sm:grid-cols-[88px_1fr] sm:gap-6">
            <span className="text-[44px] font-medium leading-none tracking-[-0.04em] text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h2 className="text-[24px] font-medium tracking-[-0.03em]">{s.title}</h2>
              <p className="mt-2 text-[17px] leading-relaxed text-steel">{s.body}</p>
              {s.tip && <p className="mt-3 inline-block rounded-lg bg-haze px-3 py-1.5 text-[14px] text-steel">{s.tip}</p>}
            </div>
          </li>
        ))}
      </ol>

      <section className="py-16">
        <h2 className="text-[clamp(26px,3vw,34px)] font-normal tracking-[-0.035em]">How your score is counted</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-steel">
          Each coin&apos;s dollars grow or shrink with its price. Add them up at the end and that is your basket. Here is a basket after a 6-hour race:
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-mist/70 bg-paper">
          <table className="w-full text-[15px]">
            <thead className="border-b border-mist text-left text-[13px] text-slate">
              <tr><th className="py-3 pl-5 font-normal">Coin</th><th className="font-normal">Placed</th><th className="font-normal">Price move</th><th className="pr-5 text-right font-normal">Worth at the end</th></tr>
            </thead>
            <tbody className="divide-y divide-mist/70">
              {EXAMPLE.map((r) => (
                <tr key={r.s}>
                  <td className="py-3 pl-5"><span className="flex items-center gap-2"><TokenMark symbol={r.s} size={24} /><b className="font-medium">{r.s}</b></span></td>
                  <td className="tabular-nums">${r.a}</td>
                  <td className={`tabular-nums ${r.m >= 0 ? 'text-gain' : 'text-loss'}`}>{r.m >= 0 ? '+' : '−'}{Math.abs(r.m).toFixed(1)}%</td>
                  <td className="pr-5 text-right tabular-nums">${(r.a * (1 + r.m / 100)).toFixed(2)}</td>
                </tr>
              ))}
              <tr className="bg-haze">
                <td className="py-3 pl-5 font-medium" colSpan={3}>Basket at the bell</td>
                <td className="pr-5 text-right font-medium tabular-nums">${total.toFixed(2)} <span className="text-gain">(+{((total - 1000) / 10).toFixed(2)}%)</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[14px] text-slate">If the other basket ends below ${total.toFixed(2)}, this one wins. Bigger bets on the right coins move the score more.</p>
      </section>

      <section className="grid gap-8 rounded-2xl bg-ink p-7 text-paper sm:p-10 md:grid-cols-2">
        <div>
          <h2 className="text-[clamp(26px,3vw,34px)] font-normal leading-tight tracking-[-0.035em]">What you win and what you keep</h2>
          <p className="mt-4 text-paper/70">
            Both players put up the same stake, but only half of it is in play. Win, and you take most of your opponent&apos;s half.
            Lose, and you still claim your own half back.
          </p>
        </div>
        <div className="rounded-xl bg-paper/[.06] p-6"><PayoutPreview stake={5} tone="dark" /></div>
      </section>

      <section className="mt-6 grid gap-8 rounded-2xl border border-accent/50 bg-accent/[.06] p-7 sm:p-10 md:grid-cols-2">
        <div>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[12px] font-medium text-white">Mayhem mode</span>
          <h2 className="mt-4 text-[clamp(26px,3vw,34px)] font-normal leading-tight tracking-[-0.035em]">All or nothing</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-steel">
            Mayhem is a switch you turn on when you post a challenge. There is no safe half: the winner takes 1.8× the stake and the loser
            gets nothing back. Everything else stays the same: five coins, $1,000 basket, sealed picks, same clock.
          </p>
          <ul className="mt-5 space-y-2 text-[15px] text-steel">
            <li><b className="font-medium text-ink">Who decides:</b> the creator, when posting. Mayhem challenges carry an orange tag in the Arena so you know before you join.</li>
            <li><b className="font-medium text-ink">Tie:</b> both players get their full stake back.</li>
            <li><b className="font-medium text-ink">Cancel:</b> still allowed for a full refund until someone joins.</li>
          </ul>
        </div>
        <div className="grid content-start gap-4">
          <div className="rounded-xl border border-mist bg-paper p-5"><div className="mb-3 text-[13px] text-slate">Classic, $5 stake</div><PayoutPreview stake={5} /></div>
          <div className="rounded-xl border border-accent/60 bg-paper p-5"><div className="mb-3 text-[13px] text-slate">Mayhem, $5 stake</div><PayoutPreview stake={5} mode="mayhem" /></div>
        </div>
      </section>

      <section className="py-16">
        <h2 className="text-[clamp(26px,3vw,34px)] font-normal tracking-[-0.035em]">Common questions</h2>
        <dl className="mt-6 divide-y divide-mist border-y border-mist">
          {FAQ.map((f) => (
            <div key={f.q} className="py-5">
              <dt className="text-[17px] font-medium">{f.q}</dt>
              <dd className="mt-1.5 text-steel">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/new" className="inline-flex items-center gap-3 rounded-xl bg-ink py-1.5 pl-1.5 pr-5 font-medium text-paper hover:opacity-90"><DotIcon /> Start a challenge</Link>
          <Link href="/#open" className="inline-flex items-center rounded-xl border border-mist bg-paper px-5 font-medium hover:border-steel">See open challenges</Link>
        </div>
      </section>
    </div>
  );
}

import Link from 'next/link';
import Image from 'next/image';
import { DotIcon } from '@/components/ui';

export const metadata = { title: 'Vision — Outgain' };

const BELIEFS = [
  { t: 'Small stakes, real stakes', d: 'Five dollars is enough to make you care about your picks, and small enough that a bad day is a lesson rather than a loss you hide from.' },
  { t: 'Losing should not wipe you out', d: 'Half of every stake is safe. You can be wrong, claim half back, and play again tomorrow with what you learned.' },
  { t: 'Your picks are yours', d: 'Baskets stay hidden until both sides commit. Nobody can see your basket and copy it with a few tweaks.' },
  { t: 'Anyone can check the score', d: 'Start and end prices come from Pyth, and every stake and payout is a transaction you can open on Solana Explorer.' },
];

const NEXT = [
  { t: 'Trustless escrow', d: 'Move stakes from the platform vault into an Anchor program, so payouts follow code that nobody can override.' },
  { t: 'Leagues', d: 'Ten players, one entry fee, top three paid. The same basket rules with a bigger table.' },
  { t: 'Challenges you can post anywhere', d: 'Share a challenge as a Solana Blink and let people accept it straight from X or Telegram.' },
  { t: 'Captain picks', d: 'Name one coin your captain and count its move twice, for players who want to back one conviction.' },
  { t: 'Mainnet', d: 'Real USDC in the regions where skill-based contests are allowed, after a legal review.' },
];

export default function Vision() {
  return (
    <div>
      <section className="relative isolate mt-4 overflow-hidden rounded-2xl">
        <Image src="/vision.jpg" alt="Halftone print of a columned building facade" width={1800} height={1013} priority
          className="h-[min(78vh,640px)] w-full object-cover object-left" />
        <div className="absolute inset-0 flex items-start justify-end px-5 pt-10 sm:pt-16">
          <div className="max-w-[30rem] text-paper sm:mr-6">
            <p className=" text-[clamp(28px,4vw,44px)] font-medium tracking-[-0.04em] leading-none">Vision</p>
            <h1 className="mt-4 text-[clamp(32px,4.8vw,60px)] font-normal leading-[1.02] tracking-[-0.04em] [text-shadow:0_2px_30px_rgba(0,0,0,.45)]">
              Markets were built for institutions. Outgain is built for two people with an opinion.
            </h1>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5">
        <section className="py-16">
          <h2 className="text-[clamp(26px,3vw,34px)] font-normal tracking-[-0.035em]">Why we are building this</h2>
          <div className="mt-5 space-y-4 text-[18px] leading-relaxed text-steel">
            <p>
              Most people make their first crypto trade alone. They put in money they cannot afford to lose, on a coin a friend mentioned,
              and get no feedback beyond a number going up or down. Many never try again.
            </p>
            <p>
              Fantasy sports already taught millions of people a better habit. You study the players, pick a team, put a little on it, and test
              your judgement against someone else. Outgain applies that habit to crypto. Your research becomes a five-coin basket picked from more than a
              hundred assets, the match is the market over the next few hours, and the score is public.
            </p>
            <p>
              We want the first trade to feel like a match with a friend. If you lose, you get half your stake back, you can see exactly which
              pick hurt you, and you come back sharper.
            </p>
          </div>
        </section>

        <section className="border-t border-mist py-16">
          <h2 className="text-[clamp(26px,3vw,34px)] font-normal tracking-[-0.035em]">What we believe</h2>
          <dl className="mt-8 grid gap-8 sm:grid-cols-2">
            {BELIEFS.map((b) => (
              <div key={b.t}>
                <dt className="font-display text-[20px] font-medium">{b.t}</dt>
                <dd className="mt-1.5 text-steel">{b.d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-mist py-16">
          <h2 className="text-[clamp(26px,3vw,34px)] font-normal tracking-[-0.035em]">Why Solana</h2>
          <div className="mt-5 space-y-4 text-[18px] leading-relaxed text-steel">
            <p>
              A $5 challenge only works if moving $5 costs a fraction of a cent. On Solana a stake, a refund and a payout each settle in seconds
              for less than a cent, so the fee never eats the game.
            </p>
            <p>
              Prices come from Pyth, the oracle network that grew up on Solana, so both players are scored against the same public feed.
              Your Phantom or Solflare wallet is your account. There is no sign-up form, no password and no email.
            </p>
          </div>
        </section>

        <section className="border-t border-mist py-16">
          <h2 className="text-[clamp(26px,3vw,34px)] font-normal tracking-[-0.035em]">What comes next</h2>
          <ul className="mt-8 space-y-6">
            {NEXT.map((n) => (
              <li key={n.t} className="grid gap-1 sm:grid-cols-[220px_1fr] sm:gap-6">
                <span className="font-display text-[20px] font-medium">{n.t}</span>
                <span className="text-steel">{n.d}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-16 rounded-2xl bg-ink p-8 text-paper sm:p-10">
          <h2 className="font-display text-[30px] font-medium tracking-[-0.03em]">Where things stand today</h2>
          <p className="mt-3 text-paper/75">
            Outgain runs on Solana devnet with a test USDC token, so you can play every part of it without real money. Stakes are held in a
            platform vault account whose balance anyone can inspect. Moving that vault into an on-chain program is the first item above.
          </p>
          <Link href="/new" className="mt-6 inline-flex items-center gap-3 rounded-xl bg-paper py-1.5 pl-1.5 pr-5 font-medium text-ink hover:opacity-90"><DotIcon /> Start a challenge</Link>
        </section>
      </div>
    </div>
  );
}

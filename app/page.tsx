'use client';
import Link from 'next/link';
import { BUILDING_ASCII } from '@/lib/ascii';
import { useApp } from '@/components/providers';
import { useCoins } from '@/components/hooks';
import { DotIcon, Tag, TokenMark } from '@/components/ui';
import { OpenChallenges, LiveChallenges } from '@/components/challenge-lists';
import { PayoutPreview } from '@/components/payout';
import { LogoMark } from '@/components/logo';

export default function Arena() {
  const { profile, openConnect } = useApp();
  const { coins } = useCoins();
  return (
    <>
      <Hero />
      <OpenChallenges />
      <LiveChallenges className="mt-20" />

      {/* proof strip */}
      <section className="mt-24 grid overflow-hidden rounded-2xl border border-mist/70 bg-paper md:grid-cols-[1fr_1fr_0.9fr]">
        <div className="flex flex-col justify-between gap-10 border-b border-mist/70 p-6 md:border-b-0 md:border-r">
          <div className="flex -space-x-1.5">
            {['BTC', 'ETH', 'SOL', 'BONK', 'WIF', 'JUP'].map((s) => <TokenMark key={s} symbol={s} size={26} className="ring-2 ring-paper" />)}
          </div>
          <div>
            <div className=" text-[56px] font-medium tracking-[-0.04em] leading-none">{coins ? coins.length : 100}+</div>
            <div className="mt-2 text-[15px] text-steel">Assets to pick from, each priced live by Pyth</div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-10 border-b border-mist/70 p-6 md:border-b-0 md:border-r">
          <Tag>Stake protection</Tag>
          <div>
            <div className=" text-[56px] font-medium tracking-[-0.04em] leading-none">50%</div>
            <div className="mt-2 text-[15px] text-steel">Of every stake comes back, even when you lose</div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-6 p-6">
          <p className="text-[15px] leading-relaxed text-steel">
            Your Phantom or Solflare wallet is your account. Sign one message and you have a profile. No email, no password, no forms.
          </p>
          {profile ? (
            <Link href={`/u/${profile.wallet}`} className="inline-flex w-fit items-center gap-2.5 rounded-xl border border-mist bg-paper py-1.5 pl-1.5 pr-4 text-[14px] font-medium hover:border-steel">
              <DotIcon tone="ink" /> Your profile
            </Link>
          ) : (
            <button onClick={openConnect} className="inline-flex w-fit items-center gap-2.5 rounded-xl border border-mist bg-paper py-1.5 pl-1.5 pr-4 text-[14px] font-medium hover:border-steel">
              <DotIcon tone="ink" /> Connect wallet
            </button>
          )}
        </div>
      </section>

      {/* the idea */}
      <section className="relative mt-24 grid items-center gap-10 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-[clamp(32px,4.4vw,50px)] font-normal leading-[1.08] tracking-[-0.035em]">
            Two baskets. One clock.<br /><span className="text-slate">The bigger basket at the bell takes the pot.</span>
          </h2>
          <p className="mt-6 max-w-sm text-[16px] leading-relaxed text-steel">
            Think fantasy cricket, with coins instead of players. You scout the market, pick five, decide how much each one gets,
            and test your read against one other person.
          </p>
          <Link href="/vision" className="mt-7 inline-flex items-center gap-2.5 rounded-xl border border-mist bg-paper py-1.5 pl-1.5 pr-4 text-[14px] font-medium hover:border-steel">
            <DotIcon tone="ink" /> Read the vision
          </Link>
        </div>
        <pre aria-hidden className="select-none overflow-hidden whitespace-pre font-mono text-[6.5px] leading-[7px] text-slate/80 [mask-image:linear-gradient(to_right,transparent,black_20%,black_85%,transparent)] sm:text-[7.5px] sm:leading-[8px]">
          {BUILDING_ASCII}
        </pre>
      </section>

      {/* payouts */}
      <section id="payouts" className="mt-24 grid gap-8 rounded-2xl bg-ink p-7 text-paper md:grid-cols-2 md:p-10">
        <div>
          <h2 className="text-[clamp(30px,3.6vw,44px)] font-normal leading-[1.08] tracking-[-0.035em]">
            Half your stake is never in play.<br /><span className="text-paper/50">Lose, learn, play again.</span>
          </h2>
          <ol className="mt-8 space-y-4 text-paper/75">
            <li className="flex gap-4"><span className=" text-[22px] font-medium tracking-[-0.04em] text-accent">1</span><span><b className="font-medium text-paper">Post or accept.</b> Pick five coins, split $1,000 between them, set a stake and a clock.</span></li>
            <li className="flex gap-4"><span className=" text-[22px] font-medium tracking-[-0.04em] text-accent">2</span><span><b className="font-medium text-paper">The clock starts when the second player joins.</b> Before that, the creator can cancel and get every cent back.</span></li>
            <li className="flex gap-4"><span className=" text-[22px] font-medium tracking-[-0.04em] text-accent">3</span><span><b className="font-medium text-paper">The bigger basket at the bell wins.</b> Both players claim their share from the challenge page.</span></li>
          </ol>
          <p className="mt-8 rounded-xl border border-accent/40 bg-accent/10 p-4 text-[15px] text-paper/80">
            <b className="font-medium text-paper">Want it all or nothing?</b> Turn on Mayhem mode when you post. The winner takes 1.8× the stake and the loser gets nothing back.
          </p>
        </div>
        <div className="rounded-xl bg-paper/[.06] p-6">
          <div className="mb-4 font-mono text-[12px] text-paper/60">Example: $5 stake each</div>
          <PayoutPreview stake={5} tone="dark" />
        </div>
      </section>
    </>
  );
}

/** Dot-matrix headline with a circuit diagram: coins flow into the duel, results flow out. */
function Hero() {
  const L = ['BTC', 'SOL', 'BONK', 'ETH', 'WIF'];
  return (
    <section className="relative pb-16 pt-10 text-center md:pt-14">
      <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 -z-10" />
      <h1 className="dot-in  text-[clamp(44px,9vw,104px)] font-medium tracking-[-0.04em] leading-[0.95] tracking-[-0.045em]">Pick five.</h1>

      <div className="relative mx-auto my-6 hidden h-[260px] max-w-5xl md:block" aria-hidden>
        <svg viewBox="0 0 1000 260" className="absolute inset-0 h-full w-full" fill="none">
          {[
            'M30 60 H330 C380 60 400 90 430 110', 'M30 200 H330 C380 200 400 170 430 150',
            'M970 60 H670 C620 60 600 90 570 110', 'M970 200 H670 C620 200 600 170 570 150',
          ].map((d, i) => (
            <g key={i}>
              <path id={`wire-${i}`} d={d} className="stroke-mist" strokeWidth="1.2" />
              <circle r="3" className={i < 2 ? 'fill-ink' : 'fill-accent'}>
                <animateMotion dur={`${3 + i * 0.4}s`} repeatCount="indefinite" keyPoints={i < 2 ? '0;1' : '1;0'} keyTimes="0;1" calcMode="linear">
                  <mpath href={`#wire-${i}`} />
                </animateMotion>
              </circle>
            </g>
          ))}
          {[[30, 60], [330, 60], [30, 200], [330, 200], [970, 60], [670, 60], [970, 200], [670, 200]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.2" className="fill-ink" />
          ))}
        </svg>
        <div className="absolute left-[11%] top-[46px] flex gap-1.5"><Tag>{L[0]}</Tag><Tag>{L[1]}</Tag><Tag>{L[2]}</Tag></div>
        <div className="absolute left-[13%] top-[186px] flex gap-1.5"><Tag>{L[3]}</Tag><Tag>{L[4]}</Tag></div>
        <div className="absolute right-[12%] top-[46px] flex gap-1.5"><Tag>stake $5</Tag><Tag>6h clock</Tag></div>
        <div className="absolute right-[10%] top-[186px] flex gap-1.5"><Tag>opponent</Tag><Tag>live</Tag><Tag>payout</Tag></div>
        <div className="absolute left-1/2 top-1/2 grid h-[150px] w-[150px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[28px] border border-mist bg-haze p-3">
          <div className="grid h-full w-full place-items-center rounded-[20px] border border-mist bg-paper shadow-[0_1px_0_rgba(255,255,255,.6)_inset]">
            <LogoMark size={70} />
          </div>
        </div>
      </div>

      <h1 className="dot-in  text-[clamp(44px,9vw,104px)] font-medium tracking-[-0.04em] leading-[0.95] tracking-[-0.045em] [animation-delay:.25s] max-md:mt-2">Outgain one.</h1>
      <p className="mx-auto mt-7 max-w-[36rem] text-[17px] leading-relaxed text-steel">
        Build a $1,000 crypto basket, stake $5 to $100 in USDC and race one other trader for up to 24 hours.
        Settled on Solana with Pyth prices. Half your stake is always safe.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/new" className="inline-flex items-center gap-3 rounded-xl bg-ink py-1.5 pl-1.5 pr-5 text-[15px] font-medium text-paper ring-1 ring-ink/10 hover:opacity-90">
          <DotIcon size={32} /> Start a challenge
        </Link>
        <a href="#open" className="inline-flex items-center rounded-xl border border-mist bg-paper px-5 text-[15px] font-medium hover:border-steel">Accept a challenge</a>
      </div>
      <p className="mt-5 text-[14px] text-slate">New here? <Link href="/how-to-play" className="text-ink underline underline-offset-4">Learn how to play in 3 minutes</Link></p>
    </section>
  );
}

<p align="center">
  <img src="app/apple-icon.png" width="72" alt="Outgain logo" />
</p>

<h1 align="center">Outgain</h1>

<p align="center">
  <b>Pick five coins. Outgain one person.</b><br />
  1v1 crypto basket challenges on Solana, settled with Pyth prices.
</p>

<p align="center">
  <a href="https://outgain.app"><b>Live demo</b></a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it-yourself">Run it yourself</a> ·
  <a href="https://x.com/UseOutgain">X / Twitter</a>
</p>

![Outgain home](docs/screenshots/home.png)

## What it is

Outgain turns crypto trading into a match between two people. Each player builds a basket of five coins from 120+ assets (majors, Solana tokens, DeFi, AI and memecoins) and splits $1,000 between them. Both put up the same USDC stake and pick a clock: 1, 6, 12 or 24 hours. When time runs out, the basket that grew more wins.

Built for the Solana **Perps & Prediction Markets** hackathon (consumer track). Everything in this repo was built during the hackathon.

> The live demo runs on **Solana devnet**. Connect Phantom or Solflare on devnet and tap **Get 100 test USDC**. The faucet also sends a little devnet SOL for fees.

## Why

Most people make their first crypto trade alone, with money they can't afford to lose and no feedback beyond a number going up or down. Fantasy sports taught millions of people a better habit: research, pick a team, put a little on it, and test your judgement against someone else. Outgain brings that format to crypto.

## How it works

1. **Connect a wallet.** Phantom or Solflare signs one Sign-In With Solana message and a profile is created. No email, no password.
2. **Build a basket.** Five coins, $1,000 split in $10 steps. Every asset has a price chart one tap away.
3. **Post or accept a challenge.** Stake $5 to $100 USDC. The creator's basket stays sealed until someone joins, so picks can't be copied. The creator can cancel for a full refund until then.
4. **Race.** When the second player joins, both baskets lock and start prices are recorded from Pyth. A live race bar and chart track the score.
5. **Settle and claim.** At the end time Outgain reads Pyth prices for that exact second, settles automatically, and each player claims their payout from **My challenges**.

| Open challenges | Building a basket to join |
|---|---|
| ![Open challenges](docs/screenshots/open-challenges.png) | ![Join with a basket](docs/screenshots/join-basket.png) |

### Two modes

| | Classic | Mayhem |
|---|---|---|
| Winner gets | stake + 80% of the loser's at-risk half ($7.00 on $5) | 1.8× the stake ($9.00 on $5) |
| Loser gets back | half the stake ($2.50 on $5) | nothing |
| Tie | full refund | full refund |

Score: `basket value = Σ allocation × end price / start price`. The bigger basket at the bell wins.

![Live race](docs/screenshots/live-race.png)

| Waiting for an opponent | Result and claim |
|---|---|
| ![Waiting for an opponent](docs/screenshots/waiting.png) | ![Result](docs/screenshots/result.png) |

## Why Solana

- **Small stakes need tiny fees.** Stakes, refunds and payouts are real SPL token transfers that confirm in seconds for a fraction of a cent.
- **Pyth decides every result**, from a public price feed both players can check.
- **Wallets are accounts.** No sign-up forms, and every stake and payout has a Solana Explorer link.

## What's in the box

- Phantom and Solflare login with Sign-In With Solana
- On-chain USDC escrow (devnet): stakes are signed in the player's wallet. The server verifies each transfer (mint, amount, sender, destination, single use) before accepting it, and pays out from the escrow vault
- Pyth Hermes for live prices and Pyth Benchmarks for settlement, with fallbacks so a race never hangs
- Sealed baskets, cancel and refund before join, automatic settlement, claims
- Classic and Mayhem modes
- My challenges dashboard: claim, live races, waiting challenges, history
- 127 assets with logos, a chart popup for each, light and dark mode, original hero avatars for every wallet, how-to-play guide

## Run it yourself

```bash
npm install
npm run dev            # demo mode: no setup, off-chain test balances, live Pyth prices
```

On-chain mode on devnet:

```bash
npm run setup:devnet   # creates the escrow vault and a 6-decimal test USDC mint, writes .env.devnet
cp .env.devnet .env.local
npm run dev
```

For production, run `supabase/schema.sql` in a Supabase project, then add the variables from `.env.devnet` plus `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Vercel. `.env.example` lists every variable.

## Project map

```
app/                 pages (home, /new, /c/[id], /my, /open, /live, /how-to-play, /vision) and API routes
components/          basket builder, race bar, race chart, chart popup, hero avatars, wallet modal
lib/game.ts          shared rules: stakes, durations, payouts, basket validation
lib/server/          sign-in sessions, data store (Supabase or local file), Pyth prices, escrow, settlement
supabase/schema.sql  database schema
scripts/             devnet setup and Vercel env helper
```

## What's next

- Move escrow from a platform vault into an Anchor program, so payouts follow code nobody can override
- 10-player leagues with one entry fee
- Challenges shareable as Solana Blinks on X and Telegram
- Mainnet with real USDC, after a legal review

## Built with

Next.js, Tailwind, Solana wallet adapter, @solana/web3.js, @solana/spl-token, Pyth Network, Supabase, Vercel. Token logos from [web3icons](https://github.com/0xa3k5/web3icons) (MIT) with CoinGecko images as fallback. Fonts: Geist and Geist Mono.

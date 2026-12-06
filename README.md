# Outgain

1v1 crypto basket challenges on Solana. Pick five coins, split a $1,000 basket between them, stake $5–$100 in USDC and race one other trader for 1, 6, 12 or 24 hours. The bigger basket at the end wins.

Built for the Solana **Perps & Prediction Markets** hackathon (consumer / social trading).

## How it works

- **Log in with Phantom or Solflare.** The wallet signs one message (no transaction). That creates your profile.
- **Create a challenge.** Choose 5 coins (majors and memecoins), split $1,000 between them, pick a stake (5/10/25/50/100 USDC) and a duration. The challenge appears in the Arena.
- **Hidden until joined.** Other players see the stake, duration and "You may win" amount, but not your basket. You see each other's baskets once they join.
- **Cancel any time before someone joins** and get your full stake back.
- **The clock starts when the opponent joins.** Start prices are recorded then. Baskets are locked and the challenge cannot be cancelled.
- **Settlement** uses Pyth prices at the exact end timestamp. Settlement runs the next time anyone opens the challenge after the clock runs out.
- **Claim.** Each player claims their payout from the challenge page.

### Payout

For a stake `S` per side:

| | Formula | $5 stake |
|---|---|---|
| Winner | `S + 80% × (50% × S)` | $7.00 |
| Loser | `50% × S` (claimable) | $2.50 |
| Platform fee | `20% × (50% × S)` | $0.50 |
| Tie | both get `S` back | $5.00 each |

The scoring rule: `basket value = Σ allocation × end price / start price`.

### Additions beyond the brief

- 127 assets across Majors, Solana, DeFi, AI, Gaming and Memecoins, with logos (only those with a live Pyth feed are shown)
- Price chart popup for every asset (1D / 7D / 1M / 3M, Pyth Benchmarks with CoinGecko fallback), from the basket builder and the Assets page
- Light and dark mode (follows the system, toggle in the header)

- Live race bar and race chart, per-coin moves, countdown
- "Split evenly" and "Surprise me" in the basket builder, plus 24h change for reference
- Profiles with an editable username, win rate, net result, win streak and history
- Shareable challenge links, a test USDC faucet, and a 5-minute duration option for demos
- Vision page

## Run locally (no setup)

```bash
npm install
cp .env.example .env.local     # leave everything empty except PRICE_SOURCE if you are offline
npm run dev
```

Without Supabase or vault keys the app runs in **demo mode**. Data goes in `.data/db.json`, and stakes come from an off-chain test balance that you top up with "Get test USDC". Prices still come live from Pyth. Set `PRICE_SOURCE=mock` to work offline.

## Deploy (Vercel + Supabase + devnet escrow)

1. **Supabase:** create a project, open SQL Editor and run `supabase/schema.sql`. Copy the project URL and the `service_role` key.
2. **Devnet escrow:** run `npm run setup:devnet`. It creates a vault keypair, a 6-decimal test USDC mint (the vault is its mint authority) and the vault token account, then saves every env var into `.env.devnet`. If the airdrop is rate limited, fund the printed vault address at https://faucet.solana.com and run the printed command.
3. **Vercel:** import the GitHub repo and add these env vars:
   - `SESSION_SECRET` (random, e.g. `openssl rand -hex 32`)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `VAULT_SECRET_KEY`, `NEXT_PUBLIC_USDC_MINT`, `NEXT_PUBLIC_RPC_URL`, `NEXT_PUBLIC_CLUSTER=devnet`
   - `PRICE_SOURCE=pyth`, `NEXT_PUBLIC_ENABLE_5M=true` (optional)

With vault keys set, the app switches to **onchain mode**. Stakes are real devnet SPL `transferChecked` transactions signed in the player's wallet. The server verifies each one (mint, amount, sender, destination, single use) before accepting it. Refunds and payouts are sent from the vault, and every one has an Explorer link. Players need a little devnet SOL for fees; test USDC comes from the faucet button.

> Use a dedicated RPC (Helius, QuickNode) for `NEXT_PUBLIC_RPC_URL` if the public devnet endpoint rate-limits you.

## Stack

Next.js 14 (App Router), Tailwind, Solana wallet adapter (Phantom, Solflare), `@solana/web3.js` + `@solana/spl-token`, Pyth Hermes and Benchmarks APIs, CoinGecko (display only), Supabase Postgres. Type: Doto (dot-matrix), Geist, Geist Mono. Token logos: web3icons (MIT) with CoinGecko images as fallback.

## Project map

```
app/                 pages (Arena, /new, /c/[id], /u/[wallet], /assets, /how-to-play, /vision) and API routes
components/          basket builder, race bar, race chart, payout preview, wallet modal
lib/game.ts          rules shared by client and server: stakes, durations, payout, basket validation
lib/server/          session auth, data store (file or Supabase), Pyth prices, escrow, settlement
supabase/schema.sql  database schema
scripts/             devnet setup
```

## Known limits (honest list for judges)

- Escrow is a platform-controlled vault account, not yet an on-chain program. The vision page lists moving it into an Anchor program as the next step.
- Settlement runs lazily when someone opens a challenge after it ends. A cron job can call `/api/challenges?status=live` to settle everything on a schedule.
- Coins are limited to those with a Pyth USD feed, which reduces the risk of low-liquidity manipulation.

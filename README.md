# LongTail Scout — Solana New-Pool & Token Due-Diligence Agent

An autonomous scout that watches **new and trending Solana DEX pools**,
scores each one for basic health/risk, and writes a grounded daily brief —
every judgement tied to the exact number behind it. Paste any Solana mint
for an instant due-diligence memo.

Built fresh for the **CoinGecko Long Tail hackathon (AI Agents track)** on
Superteam Earn, December 2026. This is a new, standalone project built
during the hackathon window; it does not reuse any prior trading bot code.

![Dashboard (live CoinGecko data)](screenshots/dashboard-live.png)
![Pool detail with evidence (live CoinGecko data)](screenshots/pool-detail-live.png)
![Token due diligence (live CoinGecko data)](screenshots/diligence-live.png)

> Screenshots above use live CoinGecko Solana onchain data fetched
> 2026-12-11 with the hackathon Analyst key (40 pools scanned: 11 graded
> A/B, 25 flagged avoid D/F). Labelled demo-mode renders are also kept in
> `screenshots/` for keyless evaluation.

## What it does

- **Scans** Solana new pools + trending pools (Raydium, PumpSwap, Meteora,
  Orca, …) via the CoinGecko onchain API.
- **Scores** every pool 0–100 (grades A–F) on: liquidity depth,
  volume-vs-liquidity quality, buy/sell pressure, unique-buyer breadth,
  FDV-vs-liquidity fragility, already-pumped / crashing risk, and pool age.
- **Explains** every point: `+10 Solid liquidity ($184.5k)`,
  `-22 Very thin liquidity ($1.2k)`, with hard flags like
  `THIN_LIQUIDITY`, `SELL_PRESSURE`, `ALREADY_PUMPED`, `FDV_FRAGILE`.
- **Due diligence**: paste a mint address → memo on its deepest pool with
  the same evidence table.
- **Exports** a Markdown daily brief (watchlist + avoid list) for
  Telegram/Discord/X posting.
- **Never fabricates**: scoring is deterministic templating over API data.
  If the live API fails, the UI says so and falls back to clearly-labelled
  demo data instead of pretending.

## Run it (30 seconds, no key needed)

Requires Node.js ≥ 18. Zero dependencies — nothing to install.

```bash
npm start          # → http://localhost:4173  (DEMO mode, fictional data)
npm test           # unit tests
npm run smoke      # boots server, checks every endpoint
```

## Go live with CoinGecko

```bash
cp .env.example .env
# edit .env:
#   COINGECKO_API_KEY=<your key>     # never commit this
#   COINGECKO_PLAN=pro               # Analyst/Lite/Pro keys (incl. hackathon Analyst key)
#   COINGECKO_PLAN=demo              # free CoinGecko Demo key
npm start          # badge switches to "● LIVE CoinGecko"
```

## How CoinGecko API is used

CoinGecko onchain (GeckoTerminal-powered) REST API, network `solana`:

| Purpose | Endpoint |
|---|---|
| New Solana pools | `GET /onchain/networks/solana/new_pools?include=base_token,dex` |
| Trending Solana pools | `GET /onchain/networks/solana/trending_pools?include=base_token,dex` |
| Token due diligence | `GET /onchain/networks/solana/tokens/{mint}?include=top_pools` |

- Pro/Analyst: base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`.
- Demo: base `https://api.coingecko.com/api/v3`, header `x-cg-demo-api-key`.
- Fields driving the score: `reserve_in_usd`, `volume_usd.h24`,
  `transactions.h24.{buys,sells,buyers,sellers}`, `fdv_usd`,
  `market_cap_usd`, `price_change_percentage.h24`, `pool_created_at`.
- The key lives only in the server environment (`.env`, git-ignored) and is
  never sent to the browser or logged.
- Attribution: "Data by CoinGecko" is shown in the dashboard footer and in
  every exported brief.

## How Solana is used

Everything scanned is Solana onchain data: DEX liquidity pools on Solana
(Raydium, PumpSwap, Meteora, Orca), SPL token mints, and pool addresses.
Due-diligence lookups take a Solana mint address and resolve its live
Solana pools. The agent is read-only by design — it researches and warns;
it never trades or moves funds.

## Project layout

```
server.mjs            zero-dep Node server + JSON API (/api/scout, /api/token)
src/coingecko.mjs     CoinGecko client (live pro/demo, or labelled demo mode)
src/scoring.mjs       transparent 0–100 health scoring with evidence
src/agent.mjs         grounded brief/memo generation (no invented numbers)
src/demo-data.mjs     fictional DEMO fixtures for keyless judging
public/               dashboard (HTML/CSS/JS, no build step)
test/                 node:test unit tests
scripts/smoke.mjs     end-to-end smoke check
scripts/make-screenshots.py  regenerates the labelled demo preview images
docs/DEMO_SCRIPT.md   3-minute demo video script
```

## Honest limitations

- Scores are heuristics over pool data only. They do **not** check
  mint/freeze authority, holder concentration, or contract code — the brief
  says so and tells users to verify before trading.
- Demo fixtures are fictional and labelled everywhere they appear.
- Not financial advice.

## License

MIT

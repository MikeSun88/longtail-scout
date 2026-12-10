# 3-Minute Demo Script — LongTail Scout

Record screen + voiceover (YouTube/Loom/X, public link). Keep under 3:00.
If you have the CoinGecko Analyst key by recording time, run live mode and
say so; otherwise demo mode is fine — say "demo data" out loud, honestly.

**[0:00–0:20] Hook**
> "Every day thousands of new Solana pools launch. Most are thin, pumped, or
> already being exited. LongTail Scout is an agent that reads CoinGecko's
> Solana onchain data, scores every new pool, and shows its evidence."

Show: dashboard top, mode badge.

**[0:20–0:55] The scan**
> "It pulls new and trending Solana pools from the CoinGecko API and scores
> each 0 to 100 — liquidity, volume quality, buy pressure, unique buyers,
> FDV fragility, pump risk, pool age."

Show: stat cards, scroll pool cards, use grade filter "Avoid (D/F)".

**[0:55–1:35] Evidence, not vibes**
> "Click any pool. Every point is explained with the exact value behind
> it. This one is flagged thin liquidity and already pumped — the agent
> says avoid, and shows why. No invented numbers: if CoinGecko didn't
> return it, the agent doesn't claim it."

Show: click a red pool, read 2–3 evidence lines; click a green pool, contrast.

**[1:35–2:15] Due diligence**
> "Paste any Solana mint and it runs the same diligence on its deepest
> pool — a memo you can share before anyone apes."

Show: paste mint (live) or demo mint, run, show memo.

**[2:15–2:45] The brief + honesty**
> "One click exports the daily brief — watchlist and avoid list — ready for
> Telegram or X. It runs with zero dependencies, works keyless in labelled
> demo mode for judges, and switches to live CoinGecko data with one env
> var. If the API fails, it says so instead of faking data."

Show: Export brief, open the .md briefly; show .env.example (no real key!).

**[2:45–3:00] Close**
> "LongTail Scout: grounded Solana pool intelligence, powered by CoinGecko.
> Read-only, transparent, and built for the long tail."

Show: dashboard wide shot, end.

## Pre-record checklist
- [ ] `npm start` running; badge shows correct mode (LIVE or DEMO)
- [ ] No real API key visible anywhere on screen (`.env` closed)
- [ ] Browser zoom ~110%, notifications off
- [ ] One green and one red pool identified in advance

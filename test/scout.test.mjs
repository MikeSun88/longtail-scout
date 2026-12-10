import { test } from "node:test";
import assert from "node:assert/strict";
import { scorePool, scorePools } from "../src/scoring.mjs";
import { apiConfig, normalizePool, fetchSolanaPools } from "../src/coingecko.mjs";
import { DEMO_POOLS } from "../src/demo-data.mjs";
import { dailyBrief, poolMemo } from "../src/agent.mjs";

test("healthy pool scores higher than a thin, pumped pool", () => {
  const healthy = DEMO_POOLS.find((p) => p.symbol === "FERRY");
  const sketchy = DEMO_POOLS.find((p) => p.symbol === "LAMBO");
  assert.ok(scorePool(healthy).score > scorePool(sketchy).score);
  assert.ok(scorePool(sketchy).flags.includes("THIN_LIQUIDITY"));
  assert.ok(scorePool(sketchy).flags.includes("ALREADY_PUMPED"));
});

test("every score point is explained with evidence", () => {
  for (const p of scorePools(DEMO_POOLS)) {
    assert.ok(p.evidence.length >= 4, `${p.symbol} evidence`);
    assert.ok(p.score >= 0 && p.score <= 100);
    for (const e of p.evidence) assert.ok(e.label && e.value);
  }
});

test("demo mode needs no key and is labelled demo", async () => {
  assert.equal(apiConfig({}).mode, "demo");
  const meta = await fetchSolanaPools({});
  assert.equal(meta.mode, "demo");
  assert.ok(meta.pools.every((p) => p.source === "demo" && p.name.startsWith("DEMO")));
});

test("live config picks the right CoinGecko host/header per plan", () => {
  const pro = apiConfig({ COINGECKO_API_KEY: "CG-test", COINGECKO_PLAN: "pro" });
  assert.equal(pro.base, "https://pro-api.coingecko.com/api/v3");
  assert.equal(pro.headers["x-cg-pro-api-key"], "CG-test");
  const demo = apiConfig({ COINGECKO_API_KEY: "CG-test", COINGECKO_PLAN: "demo" });
  assert.equal(demo.base, "https://api.coingecko.com/api/v3");
  assert.equal(demo.headers["x-cg-demo-api-key"], "CG-test");
});

test("normalizes a CoinGecko onchain pool payload", () => {
  const included = new Map([
    ["solana_MintABC", { id: "solana_MintABC", attributes: { name: "Token ABC", symbol: "ABC", address: "MintABC" } }],
    ["solana_raydium", { id: "solana_raydium", attributes: { name: "Raydium" } }],
  ]);
  const pool = normalizePool({
    id: "solana_PoolXYZ",
    attributes: {
      name: "ABC / SOL", address: "PoolXYZ", base_token_price_usd: "0.001",
      reserve_in_usd: "120000", fdv_usd: "900000", market_cap_usd: null,
      pool_created_at: "2026-12-10T00:00:00Z",
      price_change_percentage: { h24: "12.5" },
      volume_usd: { h24: "45000" },
      transactions: { h24: { buys: 300, sells: 210, buyers: 180, sellers: 140 } },
    },
    relationships: {
      base_token: { data: { id: "solana_MintABC" } },
      dex: { data: { id: "solana_raydium" } },
    },
  }, included);
  assert.equal(pool.tokenAddress, "MintABC");
  assert.equal(pool.dex, "Raydium");
  assert.equal(pool.liquidityUsd, 120000);
  assert.equal(pool.buys24h, 300);
});

test("brief labels demo data and never claims it is live", () => {
  const brief = dailyBrief(scorePools(DEMO_POOLS), { mode: "demo" });
  assert.match(brief, /DEMO MODE/);
  assert.match(brief, /not financial advice/);
  assert.match(poolMemo(scorePools(DEMO_POOLS)[0]), /Evidence/);
});

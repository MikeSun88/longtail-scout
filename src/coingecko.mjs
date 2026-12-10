// CoinGecko API client (Solana onchain / GeckoTerminal-powered endpoints).
//
// Mode selection:
//   COINGECKO_API_KEY set  -> live CoinGecko API.
//     COINGECKO_PLAN=pro   (default) https://pro-api.coingecko.com/api/v3
//                            header x-cg-pro-api-key  (Analyst/Lite/Pro keys,
//                            incl. the Long Tail hackathon Analyst key)
//     COINGECKO_PLAN=demo            https://api.coingecko.com/api/v3
//                            header x-cg-demo-api-key (free Demo key)
//   No key                 -> clearly-labelled DEMO fixtures, no network.
//
// The key is read from the environment only and is never logged or returned.

import { DEMO_POOLS } from "./demo-data.mjs";

export function apiConfig(env = process.env) {
  const key = (env.COINGECKO_API_KEY ?? "").trim();
  const plan = (env.COINGECKO_PLAN ?? "pro").toLowerCase();
  if (!key) return { mode: "demo", plan: null, base: null, headers: {} };
  if (plan === "demo") {
    return {
      mode: "live", plan,
      base: "https://api.coingecko.com/api/v3",
      headers: { "x-cg-demo-api-key": key, accept: "application/json" },
    };
  }
  return {
    mode: "live", plan: "pro",
    base: "https://pro-api.coingecko.com/api/v3",
    headers: { "x-cg-pro-api-key": key, accept: "application/json" },
  };
}

const num = (v) => {
  const n = typeof v === "string" ? Number(v) : v;
  return Number.isFinite(n) ? n : null;
};

/** Normalize one CoinGecko onchain pool object into our flat shape. */
export function normalizePool(raw, includedById = new Map()) {
  const a = raw?.attributes ?? {};
  const rel = raw?.relationships ?? {};
  const baseId = rel.base_token?.data?.id ?? "";
  const dexId = rel.dex?.data?.id ?? "";
  const base = includedById.get(baseId)?.attributes ?? {};
  const dex = includedById.get(dexId)?.attributes ?? {};
  const tx = a.transactions?.h24 ?? {};
  return {
    id: raw?.id ?? a.address ?? "",
    source: "coingecko",
    dex: dex.name ?? dexId.replace(/^solana_/, "") ?? "Solana DEX",
    name: a.name ?? base.name ?? "Unknown pool",
    symbol: base.symbol ?? (a.name ?? "").split("/")[0].trim(),
    // Relationship ids look like "solana_<mint>"; strip the network prefix.
    tokenAddress: base.address ?? baseId.replace(/^solana_/, ""),
    poolAddress: a.address ?? "",
    priceUsd: num(a.base_token_price_usd),
    liquidityUsd: num(a.reserve_in_usd),
    volume24hUsd: num(a.volume_usd?.h24),
    fdvUsd: num(a.fdv_usd),
    marketCapUsd: num(a.market_cap_usd),
    priceChange24h: num(a.price_change_percentage?.h24),
    buys24h: num(tx.buys), sells24h: num(tx.sells),
    buyers24h: num(tx.buyers), sellers24h: num(tx.sellers),
    poolCreatedAt: a.pool_created_at ?? null,
  };
}

function includedMap(payload) {
  const map = new Map();
  for (const item of payload?.included ?? []) map.set(item.id, item);
  return map;
}

async function cgGet(cfg, path, fetchImpl = fetch) {
  const res = await fetchImpl(`${cfg.base}${path}`, { headers: cfg.headers });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`CoinGecko API ${res.status} on ${path}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

/**
 * Fetch Solana new + trending pools from CoinGecko, de-duplicated by pool.
 * In demo mode returns fixtures. On live API failure, throws — the caller
 * decides how to surface it (we never silently fake live data).
 */
export async function fetchSolanaPools(env = process.env, fetchImpl = fetch) {
  const cfg = apiConfig(env);
  if (cfg.mode === "demo") {
    return { mode: "demo", plan: null, pools: DEMO_POOLS, fetchedAt: new Date().toISOString() };
  }
  const paths = [
    "/onchain/networks/solana/new_pools?include=base_token,dex&page=1",
    "/onchain/networks/solana/trending_pools?include=base_token,dex&page=1",
  ];
  const byPool = new Map();
  for (const path of paths) {
    const payload = await cgGet(cfg, path, fetchImpl);
    const inc = includedMap(payload);
    for (const raw of payload?.data ?? []) {
      const pool = normalizePool(raw, inc);
      if (pool.poolAddress && !byPool.has(pool.poolAddress)) byPool.set(pool.poolAddress, pool);
    }
  }
  return { mode: "live", plan: cfg.plan, pools: [...byPool.values()], fetchedAt: new Date().toISOString() };
}

/** Token due-diligence lookup by Solana mint address. */
export async function fetchTokenDiligence(address, env = process.env, fetchImpl = fetch) {
  const cfg = apiConfig(env);
  if (cfg.mode === "demo") {
    const pool = DEMO_POOLS.find((p) => p.tokenAddress === address) ?? DEMO_POOLS[0];
    return { mode: "demo", token: pool, note: "DEMO data — set COINGECKO_API_KEY for a real lookup." };
  }
  const payload = await cgGet(
    cfg,
    `/onchain/networks/solana/tokens/${encodeURIComponent(address)}?include=top_pools`,
    fetchImpl,
  );
  const a = payload?.data?.attributes ?? {};
  const inc = includedMap(payload);
  const topPools = (payload?.included ?? [])
    .filter((i) => i.type === "pool")
    .map((p) => normalizePool(p, inc));
  const best = topPools.sort((x, y) => (y.liquidityUsd ?? 0) - (x.liquidityUsd ?? 0))[0] ?? {};
  return {
    mode: "live",
    token: {
      ...best,
      name: a.name ?? best.name, symbol: a.symbol ?? best.symbol,
      tokenAddress: a.address ?? address,
      priceUsd: num(a.price_usd) ?? best.priceUsd,
      fdvUsd: num(a.fdv_usd) ?? best.fdvUsd,
      marketCapUsd: num(a.market_cap_usd) ?? best.marketCapUsd,
      liquidityUsd: num(a.total_reserve_in_usd) ?? best.liquidityUsd,
      volume24hUsd: num(a.volume_usd?.h24) ?? best.volume24hUsd,
    },
    topPools,
  };
}

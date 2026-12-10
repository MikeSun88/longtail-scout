// Clearly-labelled DEMO fixtures. These are fictional tokens invented for
// offline judging/demo use only — they are NOT live market data and must
// never be presented as real results. When COINGECKO_API_KEY is set, the
// app switches to the real CoinGecko API (see src/coingecko.mjs).

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60_000).toISOString();

export const DEMO_POOLS = [
  {
    id: "demo-pool-1", source: "demo", dex: "Raydium",
    name: "DEMO Orbit Cat / SOL", symbol: "OCAT",
    tokenAddress: "DEMO1111111111111111111111111111111111111111",
    poolAddress: "DEMOPOOL111111111111111111111111111111111111",
    priceUsd: 0.000412, liquidityUsd: 184_500, volume24hUsd: 412_000,
    fdvUsd: 1_240_000, marketCapUsd: 980_000, priceChange24h: 38.4,
    buys24h: 1_842, sells24h: 1_104, buyers24h: 913, sellers24h: 640,
    poolCreatedAt: minsAgo(187),
  },
  {
    id: "demo-pool-2", source: "demo", dex: "PumpSwap",
    name: "DEMO Turbo Noodle / SOL", symbol: "NOOD",
    tokenAddress: "DEMO2222222222222222222222222222222222222222",
    poolAddress: "DEMOPOOL222222222222222222222222222222222222",
    priceUsd: 0.000031, liquidityUsd: 42_800, volume24hUsd: 96_300,
    fdvUsd: 310_000, marketCapUsd: null, priceChange24h: 121.7,
    buys24h: 964, sells24h: 701, buyers24h: 522, sellers24h: 388,
    poolCreatedAt: minsAgo(54),
  },
  {
    id: "demo-pool-3", source: "demo", dex: "Meteora",
    name: "DEMO Solar Ferry / SOL", symbol: "FERRY",
    tokenAddress: "DEMO3333333333333333333333333333333333333333",
    poolAddress: "DEMOPOOL333333333333333333333333333333333333",
    priceUsd: 0.00218, liquidityUsd: 620_000, volume24hUsd: 288_000,
    fdvUsd: 4_900_000, marketCapUsd: 4_100_000, priceChange24h: 6.2,
    buys24h: 733, sells24h: 689, buyers24h: 401, sellers24h: 377,
    poolCreatedAt: minsAgo(1_320),
  },
  {
    id: "demo-pool-4", source: "demo", dex: "Raydium",
    name: "DEMO Moon Ladder / SOL", symbol: "LADR",
    tokenAddress: "DEMO4444444444444444444444444444444444444444",
    poolAddress: "DEMOPOOL444444444444444444444444444444444444",
    priceUsd: 0.0000094, liquidityUsd: 6_150, volume24hUsd: 88_900,
    fdvUsd: 940_000, marketCapUsd: null, priceChange24h: 486.0,
    buys24h: 412, sells24h: 398, buyers24h: 190, sellers24h: 201,
    poolCreatedAt: minsAgo(23),
  },
  {
    id: "demo-pool-5", source: "demo", dex: "Orca",
    name: "DEMO Harbor Index / SOL", symbol: "HARB",
    tokenAddress: "DEMO5555555555555555555555555555555555555555",
    poolAddress: "DEMOPOOL555555555555555555555555555555555555",
    priceUsd: 0.0512, liquidityUsd: 1_450_000, volume24hUsd: 390_000,
    fdvUsd: 12_800_000, marketCapUsd: 11_900_000, priceChange24h: -3.8,
    buys24h: 512, sells24h: 548, buyers24h: 300, sellers24h: 318,
    poolCreatedAt: minsAgo(2_760),
  },
  {
    id: "demo-pool-6", source: "demo", dex: "PumpSwap",
    name: "DEMO Ghost Pepper / SOL", symbol: "GHST",
    tokenAddress: "DEMO6666666666666666666666666666666666666666",
    poolAddress: "DEMOPOOL666666666666666666666666666666666666",
    priceUsd: 0.000067, liquidityUsd: 18_900, volume24hUsd: 21_400,
    fdvUsd: 670_000, marketCapUsd: null, priceChange24h: -42.5,
    buys24h: 188, sells24h: 431, buyers24h: 121, sellers24h: 260,
    poolCreatedAt: minsAgo(96),
  },
  {
    id: "demo-pool-7", source: "demo", dex: "Meteora",
    name: "DEMO Pixel Shrine / SOL", symbol: "SHRN",
    tokenAddress: "DEMO7777777777777777777777777777777777777777",
    poolAddress: "DEMOPOOL777777777777777777777777777777777777",
    priceUsd: 0.000855, liquidityUsd: 96_700, volume24hUsd: 154_200,
    fdvUsd: 855_000, marketCapUsd: 720_000, priceChange24h: 19.9,
    buys24h: 688, sells24h: 402, buyers24h: 355, sellers24h: 229,
    poolCreatedAt: minsAgo(431),
  },
  {
    id: "demo-pool-8", source: "demo", dex: "Raydium",
    name: "DEMO Instant Lambo / SOL", symbol: "LAMBO",
    tokenAddress: "DEMO8888888888888888888888888888888888888888",
    poolAddress: "DEMOPOOL888888888888888888888888888888888888",
    priceUsd: 0.0000021, liquidityUsd: 1_240, volume24hUsd: 9_800,
    fdvUsd: 2_100_000, marketCapUsd: null, priceChange24h: 1_240.0,
    buys24h: 96, sells24h: 91, buyers24h: 44, sellers24h: 47,
    poolCreatedAt: minsAgo(11),
  },
];

// Transparent, deterministic risk scoring. Every point is explained with
// the exact input value that produced it — the agent never invents numbers.

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const fmtUsd = (n) =>
  n == null || !Number.isFinite(n)
    ? "n/a"
    : n >= 1_000_000
      ? `$${(n / 1_000_000).toFixed(2)}M`
      : n >= 1_000
        ? `$${(n / 1_000).toFixed(1)}k`
        : `$${n.toFixed(2)}`;

export function ageMinutes(pool, nowMs = Date.now()) {
  const t = Date.parse(pool.poolCreatedAt ?? "");
  return Number.isFinite(t) ? Math.max(0, (nowMs - t) / 60_000) : null;
}

/**
 * Score one normalized pool. Returns 0-100 (higher = healthier), a grade,
 * hard flags, and an evidence list tying each judgement to a real value.
 */
export function scorePool(pool, nowMs = Date.now()) {
  const evidence = [];
  const flags = [];
  let score = 42;
  const add = (points, label, value) => {
    score += points;
    evidence.push({ points, label, value });
  };

  const liq = pool.liquidityUsd ?? 0;
  if (liq >= 250_000) add(14, "Deep liquidity", fmtUsd(liq));
  else if (liq >= 75_000) add(10, "Solid liquidity", fmtUsd(liq));
  else if (liq >= 25_000) add(5, "Moderate liquidity", fmtUsd(liq));
  else if (liq >= 5_000) add(-8, "Thin liquidity — slippage risk", fmtUsd(liq));
  else {
    add(-22, "Very thin liquidity — exit may be impossible", fmtUsd(liq));
    flags.push("THIN_LIQUIDITY");
  }

  const vol = pool.volume24hUsd ?? 0;
  const volLiq = liq > 0 ? vol / liq : 0;
  if (volLiq >= 0.3 && volLiq <= 4) add(8, "Healthy volume vs liquidity", `${volLiq.toFixed(2)}x`);
  else if (volLiq > 8) {
    add(-12, "Volume dwarfs liquidity — churn/wash risk", `${volLiq.toFixed(2)}x`);
    flags.push("VOLUME_CHURN");
  } else if (volLiq < 0.05) add(-6, "Barely trading", `${volLiq.toFixed(2)}x`);
  else add(3, "Some trading activity", `${volLiq.toFixed(2)}x`);

  const buys = pool.buys24h ?? 0;
  const sells = pool.sells24h ?? 0;
  const ratio = sells > 0 ? buys / sells : buys > 0 ? 3 : 1;
  if (ratio >= 1.4) add(8, "Buyers outnumbering sellers", `${buys} buys / ${sells} sells`);
  else if (ratio >= 1.05) add(5, "Slight buy pressure", `${buys} buys / ${sells} sells`);
  else if (ratio <= 0.6) {
    add(-14, "Heavy sell pressure", `${buys} buys / ${sells} sells`);
    flags.push("SELL_PRESSURE");
  } else if (ratio < 0.9) add(-5, "More sells than buys", `${buys} buys / ${sells} sells`);
  else add(0, "Balanced buys/sells", `${buys} buys / ${sells} sells`);

  const buyers = pool.buyers24h ?? 0;
  if (buyers >= 400) add(6, "Broad buyer base", `${buyers} unique buyers (24h)`);
  else if (buyers >= 150) add(4, "Growing buyer base", `${buyers} unique buyers (24h)`);
  else if (buyers > 0 && buyers < 60) {
    add(-8, "Very few unique buyers — concentration risk", `${buyers} unique buyers (24h)`);
    flags.push("FEW_BUYERS");
  }

  const fdv = pool.fdvUsd ?? null;
  if (fdv && liq > 0) {
    const fdvLiq = fdv / liq;
    if (fdvLiq > 200) {
      add(-14, "FDV is huge vs liquidity — fragile valuation", `${fdvLiq.toFixed(0)}x`);
      flags.push("FDV_FRAGILE");
    } else if (fdvLiq > 60) add(-6, "FDV stretched vs liquidity", `${fdvLiq.toFixed(0)}x`);
    else if (fdvLiq <= 15) add(4, "FDV backed by real liquidity", `${fdvLiq.toFixed(1)}x`);
  }

  const chg = pool.priceChange24h ?? 0;
  if (chg > 300) {
    add(-12, "Already pumped >300% in 24h — chasing risk", `${chg.toFixed(0)}%`);
    flags.push("ALREADY_PUMPED");
  } else if (chg > 100) add(-5, "Up >100% in 24h — late-entry risk", `${chg.toFixed(0)}%`);
  else if (chg < -40) {
    add(-10, "Down >40% in 24h — possible exit in progress", `${chg.toFixed(0)}%`);
    flags.push("CRASHING");
  } else if (chg >= 5 && chg <= 60) add(4, "Steady uptrend, not vertical", `${chg.toFixed(1)}%`);

  const age = ageMinutes(pool, nowMs);
  if (age != null) {
    if (age < 30) {
      add(-8, "Pool is minutes old — unproven", `${Math.round(age)} min old`);
      flags.push("BRAND_NEW");
    } else if (age < 180) add(-2, "Young pool", `${(age / 60).toFixed(1)}h old`);
    else if (age >= 720) add(4, "Survived 12h+ — some staying power", `${(age / 60).toFixed(1)}h old`);
  }

  score = Math.round(clamp(score, 0, 100));
  const grade = score >= 75 ? "A" : score >= 60 ? "B" : score >= 45 ? "C" : score >= 30 ? "D" : "F";
  const verdict =
    grade === "A" || grade === "B"
      ? "WATCH — passes basic health checks"
      : grade === "C"
        ? "CAUTION — mixed signals, size small or wait"
        : "AVOID — fails basic health checks";
  return { score, grade, verdict, flags, evidence, ageMinutes: age };
}

export function scorePools(pools, nowMs = Date.now()) {
  return pools
    .map((pool) => ({ ...pool, ...scorePool(pool, nowMs) }))
    .sort((a, b) => b.score - a.score);
}

const $ = (s) => document.querySelector(s);
let state = { pools: [], brief: "", mode: "demo" };

const fmtUsd = (n) => n == null ? "n/a" : n >= 1e6 ? `$${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n/1e3).toFixed(1)}k` : `$${Number(n).toFixed(2)}`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function memoText(p) {
  const lines = [
    `${p.name} (${p.symbol}) — ${p.score}/100 · Grade ${p.grade}`,
    `Verdict: ${p.verdict}`,
    ``,
    `DEX: ${p.dex} · Pool age: ${p.ageMinutes == null ? "n/a" : (p.ageMinutes/60).toFixed(1) + "h"}`,
    `Liquidity: ${fmtUsd(p.liquidityUsd)} · 24h volume: ${fmtUsd(p.volume24hUsd)} · FDV: ${fmtUsd(p.fdvUsd)}`,
    `24h change: ${p.priceChange24h == null ? "n/a" : p.priceChange24h.toFixed(1) + "%"} · Buys/sells: ${p.buys24h ?? "n/a"}/${p.sells24h ?? "n/a"}`,
    `Token: ${p.tokenAddress}`,
    `Pool:  ${p.poolAddress}`,
  ];
  if (p.flags?.length) lines.push(`Flags: ${p.flags.join(", ")}`);
  lines.push(``, `Evidence (points → reason → value):`);
  for (const e of p.evidence ?? []) lines.push(`  ${e.points >= 0 ? "+" : ""}${e.points}  ${e.label} (${e.value})`);
  return lines.join("\n");
}

function renderStats() {
  const pools = state.pools;
  const watch = pools.filter(p => "AB".includes(p.grade)).length;
  const avoid = pools.filter(p => "DF".includes(p.grade)).length;
  const liq = pools.reduce((s,p) => s + (p.liquidityUsd ?? 0), 0);
  $("#stats").innerHTML = [
    [pools.length, "Solana pools scanned"],
    [watch, "Pass health checks (A/B)"],
    [avoid, "Flagged avoid (D/F)"],
    [fmtUsd(liq), "Combined pool liquidity"],
  ].map(([v,l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("");
}

function renderPools() {
  const q = $("#search").value.toLowerCase();
  const grades = $("#gradeFilter").value;
  const sort = $("#sortBy").value;
  let pools = state.pools.filter(p =>
    (!q || `${p.name} ${p.symbol}`.toLowerCase().includes(q)) &&
    (!grades || grades.includes(p.grade)));
  pools = [...pools].sort((a,b) => sort === "ageMinutes"
    ? (a.ageMinutes ?? 1e9) - (b.ageMinutes ?? 1e9)
    : (b[sort] ?? 0) - (a[sort] ?? 0));

  $("#pools").innerHTML = pools.length ? pools.map((p,i) => `
    <article class="pool" data-idx="${state.pools.indexOf(p)}" tabindex="0">
      <div class="pool-head">
        <div><h3>${esc(p.name)}</h3><div class="dex">${esc(p.dex)} · ${p.ageMinutes == null ? "age n/a" : (p.ageMinutes/60).toFixed(1) + "h old"}</div></div>
        <div class="score grade-${p.grade}"><b>${p.score}</b><span>GRADE ${p.grade}</span></div>
      </div>
      <div class="bar"><i style="width:${p.score}%"></i></div>
      <div class="grid">
        <span>Liquidity <b>${fmtUsd(p.liquidityUsd)}</b></span>
        <span>Volume 24h <b>${fmtUsd(p.volume24hUsd)}</b></span>
        <span>FDV <b>${fmtUsd(p.fdvUsd)}</b></span>
        <span>Change 24h <b>${p.priceChange24h == null ? "n/a" : p.priceChange24h.toFixed(1) + "%"}</b></span>
        <span>Buys/sells <b>${p.buys24h ?? "n/a"}/${p.sells24h ?? "n/a"}</b></span>
        <span>Buyers <b>${p.buyers24h ?? "n/a"}</b></span>
      </div>
      <div class="verdict grade-${p.grade}">${esc(p.verdict)}</div>
      ${p.flags?.length ? `<div class="flags">${p.flags.map(f => `<span class="flag">${esc(f)}</span>`).join("")}</div>` : ""}
    </article>`).join("")
    : `<p style="color:var(--muted)">No pools match those filters.</p>`;

  document.querySelectorAll(".pool").forEach(el => {
    const open = () => {
      $("#drawerBody").textContent = memoText(state.pools[Number(el.dataset.idx)]);
      $("#drawer").hidden = false;
    };
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
  });
}

async function scan() {
  $("#modeBadge").textContent = "scanning…";
  const res = await fetch("/api/scout");
  const data = await res.json();
  state = data;
  const badge = $("#modeBadge");
  badge.textContent = data.mode === "demo" ? "⚠️ DEMO DATA" : `● LIVE CoinGecko (${data.plan})`;
  badge.className = `badge ${data.mode}`;
  const warn = $("#warning");
  if (data.warning) { warn.textContent = data.warning; warn.hidden = false; }
  else if (data.mode === "demo") {
    warn.textContent = "Demo mode: fictional fixture tokens so judges can run this with no API key. Set COINGECKO_API_KEY in .env for live CoinGecko Solana data.";
    warn.hidden = false;
  } else warn.hidden = true;
  renderStats(); renderPools();
}

$("#refreshBtn").addEventListener("click", scan);
["search","gradeFilter","sortBy"].forEach(id => $("#"+id).addEventListener("input", renderPools));
$("#drawerClose").addEventListener("click", () => $("#drawer").hidden = true);
$("#exportBtn").addEventListener("click", () => {
  const blob = new Blob([state.brief], { type: "text/markdown" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: `solana-scout-brief-${state.mode}.md`,
  });
  a.click(); URL.revokeObjectURL(a.href);
});
$("#diligenceForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const address = $("#mintInput").value.trim();
  if (!address) return;
  const memo = $("#memo");
  memo.hidden = false; memo.textContent = "Running diligence…";
  try {
    const res = await fetch(`/api/token?address=${encodeURIComponent(address)}`);
    const data = await res.json();
    memo.textContent = res.ok
      ? (data.note ? data.note + "\n\n" : "") + data.memo.replace(/^#+\s/gm, "").replace(/\*\*/g, "")
      : `Error: ${data.error ?? res.status}`;
  } catch (err) { memo.textContent = `Error: ${err.message}`; }
});

scan().catch(err => { $("#modeBadge").textContent = "error"; $("#warning").hidden = false; $("#warning").textContent = err.message; });

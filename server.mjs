// LongTail Scout server — zero dependencies, Node >= 18.
// Serves the dashboard and a small JSON API. The CoinGecko key (if any)
// stays server-side in the environment and is never sent to the browser.

import { createServer as httpCreateServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { apiConfig, fetchSolanaPools, fetchTokenDiligence } from "./src/coingecko.mjs";
import { scorePools, scorePool } from "./src/scoring.mjs";
import { dailyBrief, poolMemo } from "./src/agent.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC = join(ROOT, "public");

// Minimal .env loader (KEY=value lines); real environment wins.
export function loadDotEnv(path = join(ROOT, ".env"), env = process.env) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in env)) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".md": "text/plain" };

function sendJson(res, status, obj) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(obj));
}

export function createServer(env = process.env) {
  return httpCreateServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");

      if (url.pathname === "/api/health") {
        const cfg = apiConfig(env);
        return sendJson(res, 200, { ok: true, mode: cfg.mode, plan: cfg.plan });
      }

      if (url.pathname === "/api/scout") {
        try {
          const meta = await fetchSolanaPools(env);
          const pools = scorePools(meta.pools);
          return sendJson(res, 200, { ...meta, pools, brief: dailyBrief(pools, meta) });
        } catch (err) {
          // Live API failed: say so plainly and fall back to labelled demo.
          const meta = await fetchSolanaPools({}); // demo fixtures
          const pools = scorePools(meta.pools);
          return sendJson(res, 200, {
            ...meta, pools, brief: dailyBrief(pools, meta),
            warning: `Live CoinGecko request failed (${err.message}). Showing DEMO data instead — not live markets.`,
          });
        }
      }

      if (url.pathname === "/api/token") {
        const address = (url.searchParams.get("address") ?? "").trim();
        if (!address) return sendJson(res, 400, { error: "address query param required" });
        const result = await fetchTokenDiligence(address, env);
        const scored = { ...result.token, ...scorePool(result.token) };
        return sendJson(res, 200, { ...result, token: scored, memo: poolMemo(scored) });
      }

      // Static files (path-traversal safe).
      const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      const file = normalize(join(PUBLIC, rel));
      if (!file.startsWith(PUBLIC)) return sendJson(res, 403, { error: "forbidden" });
      const body = await readFile(file);
      res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
      res.end(body);
    } catch (err) {
      if (err.code === "ENOENT") return sendJson(res, 404, { error: "not found" });
      return sendJson(res, 500, { error: String(err.message ?? err) });
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  loadDotEnv();
  const port = Number(process.env.PORT ?? 4173);
  const cfg = apiConfig();
  createServer().listen(port, () => {
    console.log(`LongTail Scout → http://localhost:${port}`);
    console.log(cfg.mode === "demo"
      ? "Mode: DEMO (fictional fixtures). Set COINGECKO_API_KEY in .env for live CoinGecko data."
      : `Mode: LIVE CoinGecko API (${cfg.plan} plan).`);
  });
}

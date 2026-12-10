// Smoke check: boot the server on an ephemeral port (demo mode, no key)
// and verify health, scout, diligence and the dashboard HTML all respond.
import { createServer } from "../server.mjs";

const server = createServer({}); // empty env => demo mode
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;
let failed = false;
const check = (name, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed = true; };

try {
  const health = await (await fetch(`${base}/api/health`)).json();
  check("health ok + demo mode", health.ok && health.mode === "demo");

  const scout = await (await fetch(`${base}/api/scout`)).json();
  check("scout returns scored pools", scout.pools?.length >= 5 && scout.pools.every((p) => typeof p.score === "number"));
  check("brief labels demo data", /DEMO MODE/.test(scout.brief));

  const token = await (await fetch(`${base}/api/token?address=DEMO1111111111111111111111111111111111111111`)).json();
  check("diligence memo generated", /Evidence/.test(token.memo ?? ""));

  const html = await (await fetch(`${base}/`)).text();
  check("dashboard HTML served", html.includes("LongTail Scout"));
} finally {
  server.close();
}
process.exit(failed ? 1 : 0);

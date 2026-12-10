#!/usr/bin/env python3
"""Render labelled DEMO preview images from the app's scored fixture data.

These are preview renders for the README (no headless browser in the build
environment) — they are labelled as such and use only fictional demo data.
For submission, replace with real browser screenshots of the running app.
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"; OUT.mkdir(exist_ok=True)

# Pull scored demo pools straight from the app code so previews match reality.
js = """
import { DEMO_POOLS } from './src/demo-data.mjs';
import { scorePools } from './src/scoring.mjs';
console.log(JSON.stringify(scorePools(DEMO_POOLS)));
"""
pools = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT, text=True))

BG, PANEL, LINE, TEXT, MUTED = (7,11,20), (17,26,48), (30,42,71), (232,238,252), (147,164,199)
ACCENT, WARN, BAD = (20,241,149), (255,176,32), (255,84,112)
def font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    for d in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/"):
        p = Path(d) / name
        if p.exists(): return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()
def usd(n):
    if n is None: return "n/a"
    return f"${n/1e6:.2f}M" if n >= 1e6 else f"${n/1e3:.1f}k" if n >= 1e3 else f"${n:.2f}"
def grade_color(g): return ACCENT if g in "AB" else WARN if g == "C" else BAD

W, H = 1280, 800
img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
d.rounded_rectangle([32, 28, 84, 80], 12, fill=ACCENT)
d.text((48, 38), "◎", font=font(30, True), fill=(4,20,12))
d.text((100, 30), "LongTail Scout", font=font(30, True), fill=TEXT)
d.text((100, 64), "Solana new-pool scout + token due-diligence agent", font=font(15), fill=MUTED)
d.rounded_rectangle([1010, 34, 1248, 72], 19, outline=WARN, width=2)
d.text((1032, 44), "⚠ DEMO DATA — preview", font=font(15, True), fill=WARN)

watch = sum(1 for p in pools if p["grade"] in "AB")
avoid = sum(1 for p in pools if p["grade"] in "DF")
stats = [(str(len(pools)), "Solana pools scanned"), (str(watch), "Pass health checks (A/B)"),
         (str(avoid), "Flagged avoid (D/F)"), (usd(sum(p["liquidityUsd"] or 0 for p in pools)), "Combined liquidity")]
for i, (v, label) in enumerate(stats):
    x = 32 + i * 308
    d.rounded_rectangle([x, 104, x + 292, 188], 14, fill=PANEL, outline=LINE)
    d.text((x + 18, 118), v, font=font(30, True), fill=TEXT)
    d.text((x + 18, 156), label, font=font(14), fill=MUTED)

for i, p in enumerate(pools[:6]):
    x = 32 + (i % 3) * 416; y = 212 + (i // 3) * 262
    d.rounded_rectangle([x, y, x + 400, y + 244], 14, fill=PANEL, outline=LINE)
    d.text((x + 18, y + 16), p["name"][:34], font=font(17, True), fill=TEXT)
    d.text((x + 18, y + 42), f"{p['dex']} · {(p['ageMinutes'] or 0)/60:.1f}h old", font=font(13), fill=MUTED)
    c = grade_color(p["grade"])
    d.text((x + 330, y + 12), str(p["score"]), font=font(30, True), fill=c)
    d.text((x + 326, y + 48), f"GRADE {p['grade']}", font=font(11, True), fill=MUTED)
    d.rounded_rectangle([x + 18, y + 76, x + 382, y + 84], 4, fill=(10,16,31))
    d.rounded_rectangle([x + 18, y + 76, x + 18 + int(364 * p["score"] / 100), y + 84], 4, fill=ACCENT)
    rows = [("Liquidity", usd(p["liquidityUsd"])), ("Volume 24h", usd(p["volume24hUsd"])),
            ("FDV", usd(p["fdvUsd"])), ("Change 24h", f"{p['priceChange24h']:.1f}%"),
            ("Buys/sells", f"{p['buys24h']}/{p['sells24h']}"), ("Buyers", str(p["buyers24h"]))]
    for j, (k, v) in enumerate(rows):
        rx = x + 18 + (j % 2) * 196; ry = y + 100 + (j // 2) * 28
        d.text((rx, ry), k, font=font(13), fill=MUTED)
        d.text((rx + 104, ry), v, font=font(13, True), fill=TEXT)
    d.text((x + 18, y + 196), p["verdict"][:46], font=font(13, True), fill=c)
    if p["flags"]:
        d.text((x + 18, y + 218), "⚠ " + ", ".join(p["flags"])[:48], font=font(12), fill=(255,143,165))

d.text((32, H - 34), "Preview render from demo fixtures · Data by CoinGecko in live mode · Not financial advice", font=font(13), fill=MUTED)
img.save(OUT / "dashboard-demo.png")

# Detail / evidence view for the top-scored pool.
p = pools[0]
img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
d.rounded_rectangle([32, 32, W - 32, H - 32], 16, fill=PANEL, outline=ACCENT, width=2)
d.text((64, 56), f"{p['name']} ({p['symbol']})", font=font(28, True), fill=TEXT)
d.text((64, 96), f"{p['score']}/100 · Grade {p['grade']} · {p['verdict']}", font=font(18, True), fill=grade_color(p["grade"]))
lines = [f"DEX: {p['dex']} · Pool age: {(p['ageMinutes'] or 0)/60:.1f}h",
         f"Liquidity: {usd(p['liquidityUsd'])} · 24h volume: {usd(p['volume24hUsd'])} · FDV: {usd(p['fdvUsd'])}",
         f"24h change: {p['priceChange24h']:.1f}% · Buys/sells: {p['buys24h']}/{p['sells24h']}",
         f"Token: {p['tokenAddress']}", f"Pool:  {p['poolAddress']}", "",
         "Evidence (points → reason → value):"]
lines += [f"  {'+' if e['points'] >= 0 else ''}{e['points']}  {e['label']} ({e['value']})" for e in p["evidence"]]
for i, line in enumerate(lines):
    d.text((64, 150 + i * 34), line, font=font(17), fill=TEXT if i < 6 else MUTED)
d.text((64, H - 76), "DEMO preview render · fictional fixture token · live mode uses CoinGecko API data", font=font(14), fill=WARN)
img.save(OUT / "pool-detail-demo.png")
print("wrote", OUT / "dashboard-demo.png", "and", OUT / "pool-detail-demo.png")

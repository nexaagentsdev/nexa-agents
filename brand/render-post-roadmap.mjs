// X image: what is live now and what comes next (1600x900, rendered at 2x).
// Run: node render-post-roadmap.mjs  -> drafts/nexa-post-roadmap.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const out = path.join(here, "drafts", "nexa-post-roadmap.png");
const NOW = ["Six specialist agents", "Tasks and deep research", "Knowledge agents", "Live market data", "Shareable reports", "Proof page with live status"];
const NEXT = [
  ["Watchlist briefs", "Live prices and headlines for your stocks, summed up in one tap", "In testing"],
  ["Compare stocks", "Two companies side by side, straight from live data", "Planned"],
  ["Track a topic", "Run your research again and see only what changed", "Planned"],
  ["Public usage stats", "Real numbers on the proof page, no personal data", "Planned"],
];
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const NOW = ${JSON.stringify(NOW)}, NEXT = ${JSON.stringify(NEXT)};
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
window.render = async () => {
  for (const f of ["900 120px Inter", "800 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'", "400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 307; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = rnd() * W, w = 40 + rnd() * 180, top = 300 + rnd() * 600, len = 800 + rnd() * 900, a = 0.06 + rnd() * 0.18, col = rnd() < 0.7 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const top = x.createLinearGradient(0, 0, 0, 560); top.addColorStop(0, "rgba(3,7,10,0.96)"); top.addColorStop(1, "rgba(3,7,10,0.35)"); x.fillStyle = top; x.fillRect(0, 0, W, 560);

  // header
  const k = await load("data:image/png;base64,${knot}"); const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const rg = kx.createRadialGradient(500, 500, 250, 500, 500, 480); rg.addColorStop(0, "#000"); rg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = rg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, W / 2 - 70, 70, 140, 140);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillStyle = "#f4f1ea"; x.font = "400 150px 'Instrument Serif'"; const a1 = "Built today. ", w1 = x.measureText(a1).width; x.font = "italic 400 150px 'Instrument Serif'"; const w2 = x.measureText("Building next.").width;
  const sx = W / 2 - (w1 + w2) / 2; x.textAlign = "left";
  x.font = "400 150px 'Instrument Serif'"; x.fillText(a1, sx, 360); x.fillStyle = "#9df5d2"; x.font = "italic 400 150px 'Instrument Serif'"; x.fillText("Building next.", sx + w1, 360);
  x.textAlign = "center"; x.fillStyle = "rgba(205,216,224,0.66)"; x.font = "500 38px Inter"; x.fillText("Where Nexa stands, and what we are working on now.", W / 2, 448);

  // columns
  const colY = 560, colH = 1040, gap = 70, lw = 1120, rw = W - 300 - lw - gap, lx = 150, rx = lx + lw + gap;
  const panel = (X, w, border) => { x.save(); x.shadowColor = "rgba(0,0,0,0.5)"; x.shadowBlur = 60; x.shadowOffsetY = 20; rr(x, X, colY, w, colH, 40); x.fillStyle = "rgba(10,15,19,0.86)"; x.fill(); x.restore(); x.strokeStyle = border; x.lineWidth = 3; rr(x, X, colY, w, colH, 40); x.stroke(); };
  panel(lx, lw, "rgba(255,255,255,0.1)"); panel(rx, rw, "rgba(62,230,168,0.45)");
  x.textAlign = "left";
  // live now
  x.fillStyle = "#3ee6a8"; x.beginPath(); x.arc(lx + 74, colY + 104, 12, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#f4f7f8"; x.font = "800 30px Inter"; x.letterSpacing = "7px"; x.fillText("LIVE NOW", lx + 104, colY + 115); x.letterSpacing = "0px";
  NOW.forEach((t, i) => { const y = colY + 230 + i * 136;
    x.strokeStyle = "#3ee6a8"; x.lineWidth = 5; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(lx + 64, y - 12); x.lineTo(lx + 78, y + 2); x.lineTo(lx + 102, y - 26); x.stroke();
    x.fillStyle = "#eef3f6"; x.font = "700 46px Inter"; x.fillText(t, lx + 140, y);
    if (i < NOW.length - 1) { x.fillStyle = "rgba(255,255,255,0.07)"; x.fillRect(lx + 64, y + 50, lw - 128, 2); } });
  // next
  x.strokeStyle = "#9df5d2"; x.lineWidth = 4; x.beginPath(); x.arc(rx + 74, colY + 104, 12, 0, Math.PI * 2); x.stroke();
  x.fillStyle = "#f4f7f8"; x.font = "800 30px Inter"; x.letterSpacing = "7px"; x.fillText("COMING NEXT", rx + 104, colY + 115); x.letterSpacing = "0px";
  NEXT.forEach(([t, d, st], i) => { const y = colY + 240 + i * 200;
    x.fillStyle = "#f4f7f8"; x.font = "800 52px Inter"; x.letterSpacing = "-1px"; x.fillText(t, rx + 64, y); x.letterSpacing = "0px";
    const tw = x.measureText(t).width;
    x.font = "800 24px Inter"; x.letterSpacing = "3px"; const label = st.toUpperCase(), pw = x.measureText(label).width + 44; x.letterSpacing = "0px";
    const testing = st === "In testing"; rr(x, rx + 64 + tw + 30, y - 40, pw, 48, 24); x.fillStyle = testing ? "#3ee6a8" : "rgba(255,255,255,0.08)"; x.fill();
    x.fillStyle = testing ? "#03140d" : "rgba(233,238,243,0.7)"; x.letterSpacing = "3px"; x.fillText(label, rx + 64 + tw + 52, y - 7); x.letterSpacing = "0px";
    x.fillStyle = "rgba(205,216,224,0.68)"; x.font = "500 36px Inter"; x.fillText(d, rx + 64, y + 60);
    if (i < NEXT.length - 1) { x.fillStyle = "rgba(255,255,255,0.07)"; x.fillRect(rx + 64, y + 110, rw - 128, 2); } });
  // footer
  x.textAlign = "center"; x.fillStyle = "rgba(240,244,246,0.85)"; x.font = "600 32px Inter"; x.letterSpacing = "6px"; x.fillText("NEXAAGENTS.DEV", W / 2, H - 70); x.letterSpacing = "0px";
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9431;
const tmp = path.join(process.env.TEMP || here, "nexa-roadmap.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-rm-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

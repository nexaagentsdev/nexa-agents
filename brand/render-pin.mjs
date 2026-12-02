// Image for the pinned X post: four real Studio screens with short labels (1600x900, rendered at 2x).
// Run: node render-pin.mjs  -> drafts/nexa-x-pinned.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const b64 = (f) => fs.readFileSync(path.join(here, f)).toString("base64");
const knot = b64("nexa-chrome-knot.png");
const shots = [
  ["screens/task-running.jpg", "Plans the work, searches the web", "Every step shown live", 0.0, 0.08],
  ["screens/market.jpg", "Live stock quotes and news", "Real data, never buy or sell calls", 0.0, 0.1],
  ["screens/knowledge.jpg", "Answers from your own PDF", "Cites the document it used", 0.3, 0.1],
  ["screens/task-report.jpg", "A finished report with sources", "Copy, save or export", 0.0, 0.0],
].map(([f, a, b, ox, oy]) => ({ src: b64(f), a, b, ox, oy }));
fs.mkdirSync(path.join(here, "drafts"), { recursive: true });
const out = path.join(here, "drafts", "nexa-x-pinned.png");

const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap" rel="stylesheet"></head><body style="margin:0">
<script>
const SHOTS = ${JSON.stringify(shots)};
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
window.render = async () => {
  for (const f of ["800 80px Inter", "700 30px Inter", "600 30px Inter", "500 30px Inter"]) await document.fonts.load(f);
  const W = 3200, H = 1800;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#04070a"; x.fillRect(0, 0, W, H);
  const glow = (gx, gy, r, col) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  glow(W * 0.5, H * 1.05, H * 1.1, "rgba(46,214,150,0.28)");
  glow(W * 0.95, H * 0.0, H * 0.7, "rgba(124,108,240,0.18)");
  glow(W * 0.02, H * 0.0, H * 0.6, "rgba(46,214,150,0.10)");

  // Header: knot + headline on the left, address pill on the right
  const M = 120;
  const k = await load("data:image/png;base64,${knot}");
  const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const kg = kx.createRadialGradient(500, 500, 230, 500, 500, 470); kg.addColorStop(0, "#000"); kg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = kg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, M - 40, 70, 230, 230);
  x.textBaseline = "middle"; x.textAlign = "left";
  x.fillStyle = "#f4f7f8"; x.font = "800 104px Inter"; x.letterSpacing = "-3px";
  x.fillText("Test it yourself. No sign up.", M + 200, 160); x.letterSpacing = "0px";
  x.fillStyle = "rgba(205,216,224,0.72)"; x.font = "500 44px Inter";
  x.fillText("Six AI agents that do real work, live in your browser right now.", M + 204, 252);
  x.font = "700 50px Inter"; const cta = "nexaagents.dev", cw = x.measureText(cta).width + 110;
  rr(x, W - M - cw, 118, cw, 108, 54); x.fillStyle = "#3ee6a8"; x.fill();
  x.fillStyle = "#03140d"; x.fillText(cta, W - M - cw + 55, 174);

  // Four cards
  const top = 360, gap = 56, cwid = (W - M * 2 - gap) / 2, chei = (H - top - 110 - gap) / 2, labH = 150;
  for (let i = 0; i < 4; i++) {
    const s = SHOTS[i], X = M + (i % 2) * (cwid + gap), Y = top + Math.floor(i / 2) * (chei + gap);
    x.save(); x.shadowColor = "rgba(0,0,0,0.7)"; x.shadowBlur = 70; x.shadowOffsetY = 26;
    rr(x, X, Y, cwid, chei, 34); x.fillStyle = "#0b0f14"; x.fill(); x.restore();
    x.save(); rr(x, X, Y, cwid, chei, 34); x.clip();
    const img = await load("data:image/jpeg;base64," + s.src);
    const iw = cwid, ih = chei - labH, sc = Math.max(iw / img.width, ih / img.height);
    const sw = iw / sc, sh = ih / sc, sx = Math.min(img.width - sw, s.ox * img.width), sy = Math.min(img.height - sh, s.oy * img.height);
    x.drawImage(img, sx, sy, sw, sh, X, Y + labH, iw, ih);
    const fade = x.createLinearGradient(0, Y + chei - 140, 0, Y + chei); fade.addColorStop(0, "rgba(11,15,20,0)"); fade.addColorStop(1, "rgba(11,15,20,0.9)");
    x.fillStyle = fade; x.fillRect(X, Y + chei - 140, cwid, 140);
    x.fillStyle = "#0b0f14"; x.fillRect(X, Y, cwid, labH);
    x.strokeStyle = "rgba(255,255,255,0.08)"; x.lineWidth = 2; x.beginPath(); x.moveTo(X, Y + labH); x.lineTo(X + cwid, Y + labH); x.stroke();
    x.restore();
    x.strokeStyle = "rgba(255,255,255,0.14)"; x.lineWidth = 2; rr(x, X + 1, Y + 1, cwid - 2, chei - 2, 34); x.stroke();
    // label: mint dot + title + subtitle
    x.fillStyle = "#3ee6a8"; x.beginPath(); x.arc(X + 62, Y + 56, 11, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#f4f7f8"; x.font = "700 50px Inter"; x.fillText(s.a, X + 94, Y + 58);
    x.fillStyle = "rgba(205,216,224,0.6)"; x.font = "500 36px Inter"; x.fillText(s.b, X + 94, Y + 112);
  }
  x.fillStyle = "rgba(205,216,224,0.5)"; x.font = "500 38px Inter"; x.textAlign = "center";
  x.fillText("Real screens from Nexa Studio   \\u00b7   Open source on GitHub   \\u00b7   Free in your browser", W / 2, H - 56);
  return c.toDataURL("image/png");
};
</script></body></html>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const PORT = 9409;
const tmp = path.join(process.env.TEMP || here, "nexa-pin.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-pin-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const res = await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true });
const r = res.result?.result?.value;
if (!r) { console.error(JSON.stringify(res).slice(0, 600)); process.exit(1); }
fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64"));
console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

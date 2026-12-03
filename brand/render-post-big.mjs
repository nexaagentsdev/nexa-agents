// X image for the Track a topic + Compare launch (1600x900, rendered at 2x): the real brief in Studio, with a floating card.
// Run: node render-post-watch.mjs  -> drafts/nexa-post-watch.png   (needs screens/watchlist-brief.jpg)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const shot = fs.readFileSync(path.join(here, "screens", "topic-update.jpg")).toString("base64");
const out = path.join(here, "drafts", "nexa-post-big.png");
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
window.render = async () => {
  for (const f of ["900 120px Inter", "800 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'", "400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 409; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = W * 0.35 + rnd() * W * 0.7, w = 40 + rnd() * 180, top = 100 + rnd() * 600, len = 800 + rnd() * 900, a = 0.07 + rnd() * 0.2, v = rnd(), col = v < 0.55 ? "46,214,150" : v < 0.85 ? "147,182,220" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const lv = x.createLinearGradient(0, 0, W * 0.55, 0); lv.addColorStop(0, "rgba(3,7,10,0.96)"); lv.addColorStop(1, "rgba(3,7,10,0)"); x.fillStyle = lv; x.fillRect(0, 0, W * 0.55, H);

  // the real answer on a glass card
  const img = await load("data:image/jpeg;base64,${shot}");
  const crop = [620, 110, 2260, 1440], cw = 1860, ch = Math.round(cw * crop[3] / crop[2]), cx = W - cw - 130, cy = (H - ch) / 2 + 20;
  x.save(); x.shadowColor = "rgba(0,0,0,0.8)"; x.shadowBlur = 120; x.shadowOffsetY = 50; rr(x, cx, cy, cw, ch, 36); x.fillStyle = "#0b0f14"; x.fill();
  x.shadowColor = "rgba(147,182,220,0.35)"; x.shadowBlur = 160; x.shadowOffsetY = 0; x.fill(); x.restore();
  x.save(); rr(x, cx, cy, cw, ch, 36); x.clip(); x.drawImage(img, crop[0], crop[1], crop[2], crop[3], cx, cy, cw, ch);
  const fade = x.createLinearGradient(0, cy + ch - 260, 0, cy + ch); fade.addColorStop(0, "rgba(4,7,10,0)"); fade.addColorStop(1, "rgba(4,7,10,0.9)"); x.fillStyle = fade; x.fillRect(cx, cy + ch - 260, cw, 260);
  x.restore();
  x.strokeStyle = "rgba(147,182,220,0.45)"; x.lineWidth = 3; rr(x, cx + 1.5, cy + 1.5, cw - 3, ch - 3, 36); x.stroke();

  // words on the left
  const L = 170;
  x.fillStyle = "#3ee6a8"; x.font = "800 30px Inter"; x.letterSpacing = "9px"; x.fillText("BIGGEST UPDATE YET", L, 470); x.letterSpacing = "0px";
  x.fillStyle = "#f4f1ea"; x.font = "400 190px 'Instrument Serif'"; x.fillText("Ask once.", L - 4, 680);
  x.fillStyle = "#9df5d2"; x.font = "italic 400 150px 'Instrument Serif'"; x.fillText("See what changed.", L, 850);
  x.fillStyle = "rgba(205,216,224,0.76)"; x.font = "500 42px Inter";
  ["Track any research topic and refresh it later:", "Nexa reads fresh sources and leads with what", "is new. Plus live side by side stock compares."].forEach((t, i) => x.fillText(t, L, 990 + i * 62));
  x.fillStyle = "rgba(240,244,246,0.86)"; x.font = "600 34px Inter"; x.letterSpacing = "6px"; x.fillText("NEXAAGENTS.DEV", L, 1520); x.letterSpacing = "0px";
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9433;
const tmp = path.join(process.env.TEMP || here, "nexa-sage.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-sg-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

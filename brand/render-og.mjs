// Link preview image for nexaagents.dev (Open Graph, 1200x630, rendered at 2x).
// A product shot: headline on the left, a real Studio screen on the right.
// Run: node render-og.mjs  -> ../agents-site/og-image.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const shot = fs.readFileSync(path.join(here, "screens", "task-report.jpg")).toString("base64");
const out = path.resolve(here, "..", "agents-site", "og-image.jpg");

const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;800&display=swap" rel="stylesheet"></head><body style="margin:0">
<script>
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
window.render = async () => {
  await document.fonts.load("800 80px Inter"); await document.fonts.load("600 30px Inter"); await document.fonts.load("500 30px Inter");
  const S = 2, W = 1200 * S, H = 630 * S;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  // Background: night with an aurora wash rising from the bottom right
  x.fillStyle = "#04070a"; x.fillRect(0, 0, W, H);
  const glow = (gx, gy, r, col) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  glow(W * 0.78, H * 0.95, H * 1.0, "rgba(46,214,150,0.30)");
  glow(W * 0.98, H * 0.05, H * 0.7, "rgba(124,108,240,0.20)");
  glow(W * 0.05, H * 0.0, H * 0.6, "rgba(46,214,150,0.10)");
  // Fine grid for a product feel
  x.strokeStyle = "rgba(255,255,255,0.035)"; x.lineWidth = 2;
  for (let gx = 0; gx < W; gx += 80) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
  for (let gy = 0; gy < H; gy += 80) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }

  // Product screen on the right, tilted, in a window frame
  const img = await load("data:image/jpeg;base64,${shot}");
  x.save();
  x.translate(W * 0.73, H * 0.55); x.rotate(-0.045);
  const fw = 1180, fh = Math.round(fw * img.height / img.width) + 54, fx = -fw / 2, fy = -fh / 2;
  x.shadowColor = "rgba(0,0,0,0.75)"; x.shadowBlur = 90; x.shadowOffsetY = 40;
  rr(x, fx, fy, fw, fh, 26); x.fillStyle = "#0b0f14"; x.fill();
  x.shadowColor = "rgba(62,230,168,0.35)"; x.shadowBlur = 120; x.shadowOffsetY = 0; x.fill();
  x.shadowColor = "transparent";
  x.save(); rr(x, fx, fy, fw, fh, 26); x.clip();
  x.fillStyle = "#0b0f14"; x.fillRect(fx, fy, fw, 54);
  [["#ff5f57", 0], ["#febc2e", 1], ["#28c840", 2]].forEach(([col, i]) => { x.fillStyle = col; x.beginPath(); x.arc(fx + 34 + i * 28, fy + 27, 8, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = "rgba(255,255,255,0.07)"; rr(x, fx + fw / 2 - 190, fy + 13, 380, 28, 14); x.fill();
  x.fillStyle = "rgba(233,238,243,0.7)"; x.font = "600 19px Inter"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("nexaagents.dev", fx + fw / 2, fy + 28);
  x.drawImage(img, fx, fy + 54, fw, fh - 54);
  x.restore();
  x.strokeStyle = "rgba(255,255,255,0.14)"; x.lineWidth = 2; rr(x, fx + 1, fy + 1, fw - 2, fh - 2, 26); x.stroke();
  x.restore();
  // Fade the screen into the left so the text stays readable
  const fade = x.createLinearGradient(W * 0.34, 0, W * 0.52, 0); fade.addColorStop(0, "rgba(4,7,10,1)"); fade.addColorStop(1, "rgba(4,7,10,0)");
  x.fillStyle = fade; x.fillRect(0, 0, W * 0.52, H);

  // Left column
  const L = 110;
  const k = await load("data:image/png;base64,${knot}");
  // Soft edges so the knot melts into the night instead of sitting in a square
  const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const kg = kx.createRadialGradient(500, 500, 230, 500, 500, 470); kg.addColorStop(0, "rgba(0,0,0,1)"); kg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = kg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, L - 30, 76, 152, 152);
  x.fillStyle = "#f4f7f8"; x.font = "800 58px Inter"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText("Nexa", L + 118, 152);
  x.fillStyle = "#3ee6a8"; x.font = "700 26px Inter"; x.letterSpacing = "6px"; x.fillText("AI AGENTS", L, 300); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "800 92px Inter"; x.letterSpacing = "-3px";
  ["Hand over a goal.", "Get a finished", "report."].forEach((t, i) => x.fillText(t, L, 400 + i * 104));
  x.letterSpacing = "0px";
  x.fillStyle = "rgba(205,216,224,0.72)"; x.font = "500 34px Inter";
  x.fillText("Plans, searches, reads the sources, does the math.", L, 760);
  // Call to action
  x.font = "700 32px Inter"; const cta = "Try it free at nexaagents.dev", cw = x.measureText(cta).width + 72;
  rr(x, L, 840, cw, 88, 44); x.fillStyle = "#3ee6a8"; x.fill();
  x.fillStyle = "#03140d"; x.fillText(cta, L + 36, 885);
  x.fillStyle = "rgba(205,216,224,0.55)"; x.font = "500 26px Inter"; x.fillText("No account needed", L + cw + 28, 885);
  return c.toDataURL("image/jpeg", 0.9);
};
</script></body></html>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const PORT = 9408;
const tmp = path.join(process.env.TEMP || here, "nexa-og.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-og-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64"));
console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

// Nexa banners: a wide README/profile banner and a social preview, in the brand style.
// Run: node render-banner.mjs  -> nexa-banner.png (3000x1000) and nexa-social-preview.png (1280x640)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");

const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;800&display=swap" rel="stylesheet"></head><body style="margin:0;background:#000">
<script>
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function bg(x, W, H) {
  x.fillStyle = "#03060a"; x.fillRect(0, 0, W, H);
  const blob = (cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  x.globalCompositeOperation = "lighter";
  blob(W * 0.18, H * 0.05, H * 1.05, "rgba(46,214,150,0.40)");
  blob(W * 0.86, H * 0.95, H * 0.95, "rgba(124,108,240,0.30)");
  blob(W * 0.55, H * 1.1, H * 0.8, "rgba(30,170,140,0.22)");
  // soft aurora curtains
  x.filter = "blur(" + Math.round(W * 0.012) + "px)";
  for (let i = 0; i < 7; i++) { const cx = W * (0.08 + i * 0.13), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(62,230,168,0)"); g.addColorStop(0.35, "rgba(62,230,168," + (0.06 + (i % 3) * 0.03) + ")"); g.addColorStop(1, "rgba(62,230,168,0)"); x.fillStyle = g; x.beginPath(); x.ellipse(cx + W * 0.025, H * 0.38, W * 0.022, H * 0.55, 0.08 * (i % 2 ? 1 : -1), 0, Math.PI * 2); x.fill(); }
  x.filter = "none";
  x.globalCompositeOperation = "source-over";
  // stars
  for (let i = 0; i < 140; i++) { const sx = (i * 977) % W, sy = (i * 593) % (H * 0.8), a = 0.15 + (i % 5) * 0.08; x.fillStyle = "rgba(255,255,255," + a + ")"; x.beginPath(); x.arc(sx, sy, (i % 3) * 0.6 + 0.6, 0, Math.PI * 2); x.fill(); }
  const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.55)"); x.fillStyle = v; x.fillRect(0, 0, W, H);
}
function softKnot(img) {
  const c = document.createElement("canvas"); c.width = c.height = 1000; const x = c.getContext("2d");
  x.drawImage(img, 0, 0); x.globalCompositeOperation = "destination-in";
  const g = x.createRadialGradient(500, 500, 260, 500, 500, 500); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000);
  return c;
}
function chips(x, labels, X, Y, size, center) {
  x.font = "600 " + size + "px Inter, Arial"; const pad = size * 0.9, h = size * 2.1, gap = size * 0.6;
  const widths = labels.map((l) => x.measureText(l).width + pad * 2);
  let cx = center ? X - (widths.reduce((a, b) => a + b, 0) + gap * (labels.length - 1)) / 2 : X;
  labels.forEach((l, i) => {
    x.fillStyle = "rgba(62,230,168,0.08)"; x.strokeStyle = "rgba(62,230,168,0.45)"; x.lineWidth = size * 0.08; rr(x, cx, Y, widths[i], h, h / 2); x.fill(); x.stroke();
    x.fillStyle = "#e6fff5"; x.textBaseline = "middle"; x.textAlign = "left"; x.fillText(l, cx + pad, Y + h / 2 + size * 0.04); cx += widths[i] + gap;
  });
}
window.render = async () => {
  await document.fonts.load("800 100px Inter"); await document.fonts.load("600 40px Inter"); await document.fonts.load("500 40px Inter");
  const k = softKnot(await load("data:image/png;base64,${knot}"));
  const out = {};
  // Minimal backdrop: near-black with one soft glow
  const plain = (x, W, H, gx, gy) => { x.fillStyle = "#040608"; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W * gx, H * gy, 0, W * gx, H * gy, H * 1.1); g.addColorStop(0, "rgba(46,214,150,0.16)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const W = 3000, H = 1000;
  // A: centered lockup, logo + wordmark side by side, one quiet line under it
  { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); plain(x, W, H, 0.5, 0.5);
    x.font = "800 190px Inter, Arial"; x.letterSpacing = "-6px"; const tw = x.measureText("Nexa").width; const ks = 300, gap = 40, total = ks + gap + tw, left = (W - total) / 2;
    x.drawImage(k, left - 20, H / 2 - ks / 2 - 70, ks + 40, ks + 40);
    x.fillStyle = "#f4f7f8"; x.textBaseline = "middle"; x.textAlign = "left"; x.fillText("Nexa", left + ks + gap, H / 2 - 50); x.letterSpacing = "0px";
    x.fillStyle = "rgba(200,212,220,0.62)"; x.font = "500 52px Inter, Arial"; x.textAlign = "center"; x.fillText("AI agents that do the real work.", W / 2, H / 2 + 150);
    out.a = c.toDataURL("image/png"); }
  // B: only the symbol, large and centered, like a product shot
  { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); plain(x, W, H, 0.5, 0.5);
    const ks = 900; x.drawImage(k, (W - ks) / 2, (H - ks) / 2, ks, ks);
    out.b = c.toDataURL("image/png"); }
  // C: left aligned headline, symbol on the right, nothing else
  { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); plain(x, W, H, 0.78, 0.5);
    const ks = 760; x.drawImage(k, W - ks - 260, (H - ks) / 2, ks, ks);
    x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = "#f4f7f8"; x.font = "800 150px Inter, Arial"; x.letterSpacing = "-5px";
    x.fillText("AI agents that do", 260, 470); x.fillText("the real work.", 260, 640); x.letterSpacing = "0px";
    x.fillStyle = "rgba(200,212,220,0.6)"; x.font = "600 46px Inter, Arial"; x.fillText("Nexa", 266, 760);
    out.c = c.toDataURL("image/png"); }
  // Social preview in the same minimal lockup style
  { const SW = 1280, SH = 640, c = document.createElement("canvas"); c.width = SW; c.height = SH; const x = c.getContext("2d"); plain(x, SW, SH, 0.5, 0.5);
    x.font = "800 108px Inter, Arial"; x.letterSpacing = "-3px"; const tw = x.measureText("Nexa").width; const ks = 170, gap = 22, total = ks + gap + tw, left = (SW - total) / 2;
    x.drawImage(k, left - 12, SH / 2 - ks / 2 - 52, ks + 24, ks + 24);
    x.fillStyle = "#f4f7f8"; x.textBaseline = "middle"; x.textAlign = "left"; x.fillText("Nexa", left + ks + gap, SH / 2 - 30); x.letterSpacing = "0px";
    x.fillStyle = "rgba(200,212,220,0.62)"; x.font = "500 32px Inter, Arial"; x.textAlign = "center"; x.fillText("AI agents that do the real work.", SW / 2, SH / 2 + 86);
    out.social = c.toDataURL("image/png"); }
  // X header (1500x500): lockup sits right of centre so the round profile photo (bottom left) never covers it
  { const XW = 3000, XH = 1000, c = document.createElement("canvas"); c.width = XW; c.height = XH; const x = c.getContext("2d"); plain(x, XW, XH, 0.58, 0.45);
    x.font = "800 170px Inter, Arial"; x.letterSpacing = "-5px"; const tw = x.measureText("Nexa").width; const ks = 270, gap = 36, total = ks + gap + tw, cx = XW * 0.58, left = cx - total / 2;
    x.drawImage(k, left - 18, XH / 2 - ks / 2 - 110, ks + 36, ks + 36);
    x.fillStyle = "#f4f7f8"; x.textBaseline = "middle"; x.textAlign = "left"; x.fillText("Nexa", left + ks + gap, XH / 2 - 92); x.letterSpacing = "0px";
    x.fillStyle = "rgba(200,212,220,0.68)"; x.font = "500 50px Inter, Arial"; x.textAlign = "center"; x.fillText("AI agents that do the real work.", cx, XH / 2 + 70);
    x.fillStyle = "#3ee6a8"; x.font = "600 40px Inter, Arial"; x.letterSpacing = "3px"; x.fillText("nexaagents.dev", cx, XH / 2 + 160); x.letterSpacing = "0px";
    out.xheader = c.toDataURL("image/png"); }
  return out;
};
</script></body></html>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const PORT = 9397;
const tmp = path.join(process.env.TEMP || here, "nexa-banner.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-banner-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.writeFileSync(path.join(here, "nexa-banner.png"), Buffer.from(r.a.split(",")[1], "base64"));
fs.writeFileSync(path.join(here, "nexa-social-preview.png"), Buffer.from(r.social.split(",")[1], "base64"));
fs.writeFileSync(path.join(here, "nexa-x-header.png"), Buffer.from(r.xheader.split(",")[1], "base64"));
for (const k of ["b", "c"]) fs.writeFileSync(path.join(here, "drafts", `banner-option-${k}.png`), Buffer.from(r[k].split(",")[1], "base64"));
console.log("wrote nexa-banner.png (option A) and nexa-social-preview.png");
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

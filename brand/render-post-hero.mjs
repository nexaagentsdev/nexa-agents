// Premium product hero for X (1600x900, rendered at 2x): a laptop showing the real Nexa Studio,
// rim light, a glossy floor reflection and a quiet serif headline.
// Run: node render-post-hero.mjs [site]  -> drafts/nexa-post-hero.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = process.argv[2] || "http://127.0.0.1:4318";
const out = path.join(here, "drafts", "nexa-post-hero.png");
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9429;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-hero-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;

// 1. the real Studio, as a first-time visitor would see it (without the welcome tour)
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: `${SITE}/agents.html` }); await sleep(4500);
await ev(`document.querySelectorAll(".tour, .ws-tab[data-tab=watch]").forEach((e) => e.remove())`); await sleep(400);
const shot = (await send("Page.captureScreenshot", { format: "jpeg", quality: 92 })).result.data;

// 2. compose
await send("Emulation.clearDeviceMetricsOverride");
const tmp = path.join(process.env.TEMP || here, "nexa-hero.html");
fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body></body></html>`);
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(1500);
const r = await ev(`(async () => {
  for (const f of ["400 120px 'Instrument Serif'", "italic 400 120px 'Instrument Serif'", "600 30px Inter", "500 30px Inter"]) await document.fonts.load(f);
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const screen = await load("data:image/jpeg;base64,${shot}");
  const knot = await load("data:image/png;base64,${knot}");

  // backdrop: deep night, a soft mint key light behind the laptop, faint violet from above
  x.fillStyle = "#020405"; x.fillRect(0, 0, W, H);
  const glow = (gx, gy, rx, ry, col) => { x.save(); x.translate(gx, gy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore(); };
  glow(W / 2, 1180, 1500, 700, "rgba(46,214,150,0.30)");
  glow(W / 2, 200, 1300, 500, "rgba(124,108,240,0.10)");
  glow(W / 2, 1420, 1100, 160, "rgba(120,255,200,0.18)");

  // laptop geometry
  const sw = 1480, sh = Math.round(sw * 900 / 1440), bez = 22, lx = (W - sw) / 2, ly = 540;
  const bodyW = sw + bez * 2, bodyH = sh + bez * 2 + 20, bx = lx - bez, by = ly - bez;
  const baseY = by + bodyH, baseW = bodyW + 240, baseH = 40;

  const drawLaptop = () => {
    // lid
    const lid = x.createLinearGradient(0, by, 0, by + bodyH); lid.addColorStop(0, "#1a2026"); lid.addColorStop(1, "#0d1115");
    rr(x, bx, by, bodyW, bodyH, 44); x.fillStyle = lid; x.fill();
    x.strokeStyle = "rgba(220,240,235,0.20)"; x.lineWidth = 3; x.stroke();
    // screen
    x.save(); rr(x, lx, ly, sw, sh, 14); x.clip(); x.drawImage(screen, lx, ly, sw, sh);
    const sheen = x.createLinearGradient(lx, ly, lx + sw * 0.6, ly + sh); sheen.addColorStop(0, "rgba(255,255,255,0.07)"); sheen.addColorStop(0.45, "rgba(255,255,255,0)"); x.fillStyle = sheen; x.fillRect(lx, ly, sw, sh);
    x.restore();
    // camera dot
    x.fillStyle = "#05080a"; x.beginPath(); x.arc(W / 2, by + 13, 5, 0, Math.PI * 2); x.fill();
    // base (keyboard deck seen edge on)
    const bg = x.createLinearGradient(0, baseY, 0, baseY + baseH); bg.addColorStop(0, "#c9d3d8"); bg.addColorStop(0.18, "#7f8b92"); bg.addColorStop(1, "#262c31");
    x.beginPath(); x.moveTo(W / 2 - bodyW / 2 - 10, baseY); x.lineTo(W / 2 + bodyW / 2 + 10, baseY); x.lineTo(W / 2 + baseW / 2, baseY + baseH - 12); x.quadraticCurveTo(W / 2 + baseW / 2, baseY + baseH, W / 2 + baseW / 2 - 30, baseY + baseH); x.lineTo(W / 2 - baseW / 2 + 30, baseY + baseH); x.quadraticCurveTo(W / 2 - baseW / 2, baseY + baseH, W / 2 - baseW / 2, baseY + baseH - 12); x.closePath();
    x.fillStyle = bg; x.fill();
    // opening notch
    x.fillStyle = "rgba(20,24,28,0.9)"; rr(x, W / 2 - 170, baseY, 340, 14, 7); x.fill();
  };

  // floor reflection (drawn first, mirrored and faded)
  x.save(); x.translate(0, (baseY + baseH) * 2 + 6); x.scale(1, -1); x.globalAlpha = 0.22; drawLaptop(); x.restore();
  const floorFade = x.createLinearGradient(0, baseY + baseH, 0, H); floorFade.addColorStop(0, "rgba(2,4,5,0.55)"); floorFade.addColorStop(0.55, "rgba(2,4,5,0.97)"); floorFade.addColorStop(1, "#020405");
  x.fillStyle = floorFade; x.fillRect(0, baseY + baseH, W, H - baseY - baseH);
  // shadow under the laptop
  glow(W / 2, baseY + baseH + 6, baseW / 2 + 60, 40, "rgba(0,0,0,0.85)");
  // rim light around the lid
  x.save(); x.shadowColor = "rgba(62,230,168,0.55)"; x.shadowBlur = 120; rr(x, bx, by, bodyW, bodyH, 44); x.fillStyle = "#0d1115"; x.fill(); x.restore();
  drawLaptop();
  // a thin line of light on the floor edge
  const line = x.createLinearGradient(W / 2 - baseW / 2, 0, W / 2 + baseW / 2, 0); line.addColorStop(0, "rgba(62,230,168,0)"); line.addColorStop(0.5, "rgba(170,255,225,0.55)"); line.addColorStop(1, "rgba(62,230,168,0)");
  x.fillStyle = line; x.fillRect(W / 2 - baseW / 2, baseY + baseH + 2, baseW, 3);

  // headline
  const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(knot, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const rg = kx.createRadialGradient(500, 500, 250, 500, 500, 480); rg.addColorStop(0, "#000"); rg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = rg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, W / 2 - 60, 70, 120, 120);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillStyle = "#f4f1ea"; x.font = "400 168px 'Instrument Serif'"; x.letterSpacing = "-2px";
  const a = "A research team, ", w1 = x.measureText(a).width; x.font = "italic 400 168px 'Instrument Serif'"; const w2 = x.measureText("in one studio.").width;
  const sx = W / 2 - (w1 + w2) / 2; x.textAlign = "left";
  x.font = "400 168px 'Instrument Serif'"; x.fillText(a, sx, 345);
  x.fillStyle = "#9df5d2"; x.font = "italic 400 168px 'Instrument Serif'"; x.fillText("in one studio.", sx + w1, 345); x.letterSpacing = "0px";
  x.textAlign = "center"; x.fillStyle = "rgba(225,232,236,0.62)"; x.font = "500 38px Inter"; x.letterSpacing = "1px";
  x.fillText("Six agents that research, write, plan and analyze. Free in your browser.", W / 2, 432); x.letterSpacing = "0px";
  // signature at the bottom
  x.fillStyle = "rgba(240,244,246,0.86)"; x.font = "600 34px Inter"; x.letterSpacing = "6px"; x.fillText("NEXAAGENTS.DEV", W / 2, H - 70); x.letterSpacing = "0px";
  return c.toDataURL("image/png");
})()`);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

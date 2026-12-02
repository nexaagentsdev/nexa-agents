// X image: "the official $NEXA contract address is now on our website". Shows the real site with the token card highlighted.
// Run: node render-ca-notice.mjs [site url]  -> drafts/nexa-ca-on-site.png (1600x900, rendered at 2x)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = process.argv[2] || "http://127.0.0.1:4318/";
const out = path.join(here, "drafts", "nexa-ca-on-site.png");
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9417;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-ca-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;

// 1. the real site, desktop width, sharp
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 820, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: SITE }); await sleep(5000);
const box = await ev(`(()=>{const r=document.querySelector('.token-card').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
const shot = (await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1440, height: 820, scale: 1 } })).result.data;

// 2. compose the post image
await send("Emulation.clearDeviceMetricsOverride");
const page = `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&display=swap" rel="stylesheet"></head><body style="margin:0"></body></html>`;
const tmp = path.join(process.env.TEMP || here, "nexa-ca.html"); fs.writeFileSync(tmp, page);
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(1500);
const BOX = JSON.stringify(box);
const r = await ev(`(async () => {
  for (const f of ["900 120px Inter", "800 60px Inter", "600 40px Inter", "500 40px Inter"]) await document.fonts.load(f);
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(60px)"; x.globalCompositeOperation = "lighter"; let s = 23; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) { const cx = rnd() * W, w = 40 + rnd() * 160, top = 150 + rnd() * 500, len = 700 + rnd() * 900, a = 0.08 + rnd() * 0.2, col = rnd() < 0.72 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.4, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const v = x.createLinearGradient(0, 0, W * 0.55, 0); v.addColorStop(0, "rgba(3,7,10,0.85)"); v.addColorStop(1, "rgba(3,7,10,0.1)"); x.fillStyle = v; x.fillRect(0, 0, W, H);

  // browser window with the real site, on the right
  const img = await load("data:image/png;base64,${shot}"), B = ${BOX};
  const crop = { x: 0, y: 0, w: 1440 * 2 * 0.62, h: 820 * 2 * 0.78 };
  const fw = 1720, fh = Math.round(fw * crop.h / crop.w) + 80, fx = W - fw - 150, fy = (H - fh) / 2 + 10;
  x.save(); x.shadowColor = "rgba(0,0,0,0.8)"; x.shadowBlur = 120; x.shadowOffsetY = 50; rr(x, fx, fy, fw, fh, 34); x.fillStyle = "#0b0f14"; x.fill();
  x.shadowColor = "rgba(62,230,168,0.35)"; x.shadowBlur = 160; x.shadowOffsetY = 0; x.fill(); x.restore();
  x.save(); rr(x, fx, fy, fw, fh, 34); x.clip();
  x.fillStyle = "#0b0f14"; x.fillRect(fx, fy, fw, 80);
  [["#ff5f57", 0], ["#febc2e", 1], ["#28c840", 2]].forEach(([col, i]) => { x.fillStyle = col; x.beginPath(); x.arc(fx + 46 + i * 38, fy + 40, 11, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = "rgba(255,255,255,0.07)"; rr(x, fx + fw / 2 - 300, fy + 18, 600, 44, 22); x.fill();
  x.fillStyle = "rgba(233,238,243,0.75)"; x.font = "600 28px Inter"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("nexaagents.dev", fx + fw / 2, fy + 41);
  const sc = fw / crop.w; x.drawImage(img, crop.x, crop.y, crop.w, crop.h, fx, fy + 80, fw, fh - 80);
  // dim everything except the token card
  const cx = fx + B.x * 2 * sc, cy = fy + 80 + B.y * 2 * sc, cw = B.w * 2 * sc, ch = B.h * 2 * sc;
  x.fillStyle = "rgba(3,7,10,0.62)"; x.beginPath(); x.rect(fx, fy + 80, fw, fh - 80); rr(x, cx - 14, cy - 14, cw + 28, ch + 28, 34); x.fill("evenodd");
  x.restore();
  x.save(); x.strokeStyle = "#3ee6a8"; x.lineWidth = 6; x.shadowColor = "rgba(62,230,168,0.9)"; x.shadowBlur = 40; rr(x, cx - 14, cy - 14, cw + 28, ch + 28, 34); x.stroke(); x.restore();
  x.strokeStyle = "rgba(233,238,243,0.14)"; x.lineWidth = 3; rr(x, fx + 1.5, fy + 1.5, fw - 3, fh - 3, 34); x.stroke();

  // text on the left
  const L = 150; x.textAlign = "left"; x.textBaseline = "alphabetic";
  const k = await load("data:image/png;base64,${knot}"); const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const rg = kx.createRadialGradient(500, 500, 250, 500, 500, 480); rg.addColorStop(0, "#000"); rg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = rg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, L - 50, 170, 260, 260);
  x.fillStyle = "#3ee6a8"; x.font = "800 32px Inter"; x.letterSpacing = "7px"; x.fillText("NOW ON OUR WEBSITE", L, 540); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "900 104px Inter"; x.letterSpacing = "-4px";
  ["The official", "$NEXA address", "lives on"].forEach((tx, i) => x.fillText(tx, L, 680 + i * 120));
  x.fillStyle = "#3ee6a8"; x.fillText("nexaagents.dev", L, 1040); x.letterSpacing = "0px";
  x.fillStyle = "rgba(205,216,224,0.75)"; x.font = "500 40px Inter";
  ["One trusted place to copy it,", "right at the top of the page."].forEach((tx, i) => x.fillText(tx, L, 1150 + i * 58));
  x.fillStyle = "rgba(205,216,224,0.45)"; x.font = "500 30px Inter"; x.fillText("Only copy it from our website.", L, 1340);
  return c.toDataURL("image/png");
})()`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

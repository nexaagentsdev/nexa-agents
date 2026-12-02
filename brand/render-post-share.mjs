// X image for the "shareable reports" post (1600x900, rendered at 2x).
// The real shared report page in a browser window, with the link floating in front like a message.
// Run: node render-post-share.mjs [site]  -> drafts/nexa-post-share.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = process.argv[2] || "http://127.0.0.1:4318";
const CODE = "v6rwnjh";
const out = path.join(here, "drafts", "nexa-post-share.png");
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9427;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-sh-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;

// 1. the real shared report page
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: `${SITE}/r/${CODE}` }); await sleep(3500);
await ev("window.scrollTo(0, 0)");
const shot = (await send("Page.captureScreenshot", { format: "png" })).result.data;
const title = await ev("document.querySelector('h1').textContent");

// 2. compose
await send("Emulation.clearDeviceMetricsOverride");
const tmp = path.join(process.env.TEMP || here, "nexa-sh.html");
fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body></body></html>`);
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(1500);
const r = await ev(`(async () => {
  for (const f of ["900 120px Inter", "700 40px Inter", "600 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 131; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = W * 0.3 + rnd() * W * 0.75, w = 40 + rnd() * 180, top = 100 + rnd() * 600, len = 800 + rnd() * 900, a = 0.08 + rnd() * 0.2, col = rnd() < 0.72 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const lv = x.createLinearGradient(0, 0, W * 0.55, 0); lv.addColorStop(0, "rgba(3,7,10,0.96)"); lv.addColorStop(1, "rgba(3,7,10,0)"); x.fillStyle = lv; x.fillRect(0, 0, W * 0.55, H);

  // browser window with the real page
  const img = await load("data:image/png;base64,${shot}");
  const crop = [0, 0, img.width, Math.round(img.width * 0.78)];
  const fw = 1700, fh = Math.round(fw * crop[3] / crop[2]) + 80, fx = W - fw - 140, fy = 170;
  x.save(); x.shadowColor = "rgba(0,0,0,0.8)"; x.shadowBlur = 120; x.shadowOffsetY = 50; rr(x, fx, fy, fw, fh, 34); x.fillStyle = "#0b0f14"; x.fill();
  x.shadowColor = "rgba(62,230,168,0.32)"; x.shadowBlur = 160; x.shadowOffsetY = 0; x.fill(); x.restore();
  x.save(); rr(x, fx, fy, fw, fh, 34); x.clip();
  x.fillStyle = "#0b0f14"; x.fillRect(fx, fy, fw, 80);
  [["#ff5f57", 0], ["#febc2e", 1], ["#28c840", 2]].forEach(([col, i]) => { x.fillStyle = col; x.beginPath(); x.arc(fx + 46 + i * 38, fy + 40, 11, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = "rgba(255,255,255,0.07)"; rr(x, fx + fw / 2 - 330, fy + 18, 660, 44, 22); x.fill();
  x.fillStyle = "rgba(233,238,243,0.78)"; x.font = "600 27px Inter"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("nexaagents.dev/r/${CODE}", fx + fw / 2, fy + 41);
  x.drawImage(img, crop[0], crop[1], crop[2], crop[3], fx, fy + 80, fw, fh - 80);
  const fade = x.createLinearGradient(0, fy + fh - 300, 0, fy + fh); fade.addColorStop(0, "rgba(4,7,10,0)"); fade.addColorStop(1, "rgba(4,7,10,0.95)"); x.fillStyle = fade; x.fillRect(fx, fy + fh - 300, fw, 300);
  x.restore();
  x.strokeStyle = "rgba(233,238,243,0.14)"; x.lineWidth = 3; rr(x, fx + 1.5, fy + 1.5, fw - 3, fh - 3, 34); x.stroke();

  // the link, sent like a message: a bubble with a preview card
  const k = await load("data:image/png;base64,${knot}");
  const bx = 1180, by = 1060, bw = 1040, bh = 470;
  x.save(); x.shadowColor = "rgba(0,0,0,0.75)"; x.shadowBlur = 90; x.shadowOffsetY = 36; rr(x, bx, by, bw, bh, 40); x.fillStyle = "#13191f"; x.fill(); x.restore();
  x.strokeStyle = "rgba(62,230,168,0.55)"; x.lineWidth = 3; rr(x, bx, by, bw, bh, 40); x.stroke();
  x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = "#3ee6a8"; x.font = "600 34px Inter"; x.fillText("nexaagents.dev/r/${CODE}", bx + 44, by + 76);
  // preview card inside the bubble
  const px = bx + 34, py = by + 112, pw = bw - 68, ph = 320;
  rr(x, px, py, pw, ph, 26); x.fillStyle = "#0b0f14"; x.fill(); x.strokeStyle = "rgba(255,255,255,0.1)"; x.lineWidth = 2; x.stroke();
  x.save(); rr(x, px, py, pw, ph, 26); x.clip();
  const g2 = x.createLinearGradient(px, py, px + pw, py + ph); g2.addColorStop(0, "rgba(46,214,150,0.22)"); g2.addColorStop(1, "rgba(124,108,240,0.12)"); x.fillStyle = g2; x.fillRect(px, py, pw, 150);
  x.drawImage(k, px + 30, py + 15, 120, 120);
  x.fillStyle = "#f4f7f8"; x.font = "800 34px Inter"; x.fillText("Nexa report", px + 170, py + 70);
  x.fillStyle = "rgba(205,216,224,0.7)"; x.font = "500 26px Inter"; x.fillText("Task report  ·  Five sources", px + 170, py + 112);
  x.restore();
  const tt = ${JSON.stringify(title)}; x.fillStyle = "#eef3f6"; x.font = "700 34px Inter";
  const words = tt.split(" "); let line = "", ly = py + 205; const lines = [];
  for (const w of words) { const tryL = line ? line + " " + w : w; if (x.measureText(tryL).width > pw - 60) { lines.push(line); line = w; } else line = tryL; } lines.push(line);
  lines.slice(0, 2).forEach((l, i) => x.fillText(l, px + 30, ly + i * 46));
  x.fillStyle = "rgba(205,216,224,0.55)"; x.font = "500 24px Inter"; x.fillText("nexaagents.dev", px + 30, py + ph - 24);

  // words on the left
  const L = 170;
  x.fillStyle = "#3ee6a8"; x.font = "800 30px Inter"; x.letterSpacing = "9px"; x.fillText("NEW IN NEXA", L, 420); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "900 150px Inter"; x.letterSpacing = "-6px"; x.fillText("Share the", L - 4, 590); x.fillText("whole report.", L - 4, 740); x.letterSpacing = "0px";
  x.fillStyle = "#9df5d2"; x.font = "italic 400 120px 'Instrument Serif'"; x.fillText("Sources included.", L, 890);
  x.fillStyle = "rgba(205,216,224,0.75)"; x.font = "500 42px Inter";
  ["One tap turns any task or deep research", "into a clean page anyone can read.", "No account needed."].forEach((t, i) => x.fillText(t, L, 1010 + i * 60));
  return c.toDataURL("image/png");
})()`);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

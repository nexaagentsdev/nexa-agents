// X image: product progress, a timeline of what has shipped (1600x900, rendered at 2x).
// Run: node render-post-progress.mjs  -> drafts/nexa-post-progress.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const out = path.join(here, "drafts", "nexa-post-progress.png");
const STEPS = [
  ["Live", "Six specialist agents at nexaagents.dev"],
  ["Tasks and deep research", "Plans, reads the sources, writes cited reports"],
  ["Knowledge agents", "Answers from your own documents"],
  ["Live market data", "Real quotes and company news in the chat"],
  ["Open to everyone", "Every agent works without an account"],
  ["Shareable reports", "One tap turns a report into a public page"],
  ["Proof page", "Real outputs and live status, open to all"],
];
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const STEPS = ${JSON.stringify(STEPS)};
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
window.render = async () => {
  for (const f of ["900 120px Inter", "800 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 211; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = rnd() * W, w = 40 + rnd() * 180, top = 200 + rnd() * 600, len = 800 + rnd() * 900, a = 0.07 + rnd() * 0.2, col = rnd() < 0.72 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const v = x.createLinearGradient(0, 0, W, 0); v.addColorStop(0, "rgba(3,7,10,0.94)"); v.addColorStop(0.45, "rgba(3,7,10,0.6)"); v.addColorStop(1, "rgba(3,7,10,0.4)"); x.fillStyle = v; x.fillRect(0, 0, W, H);

  // left: title
  const L = 180;
  const k = await load("data:image/png;base64,${knot}"); const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const rg = kx.createRadialGradient(500, 500, 250, 500, 500, 480); rg.addColorStop(0, "#000"); rg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = rg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, L - 60, 250, 360, 360);
  x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = "#3ee6a8"; x.font = "800 32px Inter"; x.letterSpacing = "9px"; x.fillText("BUILDING IN PUBLIC", L, 740); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "900 160px Inter"; x.letterSpacing = "-7px"; x.fillText("How far", L - 6, 910); x.fillText("we have come", L - 6, 1070); x.letterSpacing = "0px";
  x.fillStyle = "#9df5d2"; x.font = "italic 400 150px 'Instrument Serif'"; x.fillText("so far.", L, 1220);
  x.fillStyle = "rgba(205,216,224,0.7)"; x.font = "500 40px Inter";
  ["Everything on the right is live", "and free to try today."].forEach((t, i) => x.fillText(t, L, 1350 + i * 58));
  x.fillStyle = "rgba(233,238,243,0.85)"; x.font = "700 40px Inter"; x.fillText("nexaagents.dev", L, 1560);

  // right: timeline
  const TX = 1820, top0 = 220, gap = 196;
  // rail
  const rail = x.createLinearGradient(0, top0, 0, top0 + gap * (STEPS.length - 1)); rail.addColorStop(0, "rgba(62,230,168,0.25)"); rail.addColorStop(1, "rgba(62,230,168,0.9)");
  x.strokeStyle = rail; x.lineWidth = 6; x.beginPath(); x.moveTo(TX, top0); x.lineTo(TX, top0 + gap * (STEPS.length - 1)); x.stroke();
  STEPS.forEach(([t, d], i) => {
    const y = top0 + i * gap, last = i === STEPS.length - 1;
    // dot
    if (last) { const g = x.createRadialGradient(TX, y, 0, TX, y, 70); g.addColorStop(0, "rgba(62,230,168,0.7)"); g.addColorStop(1, "rgba(62,230,168,0)"); x.fillStyle = g; x.fillRect(TX - 70, y - 70, 140, 140); }
    x.beginPath(); x.arc(TX, y, last ? 22 : 16, 0, Math.PI * 2); x.fillStyle = last ? "#3ee6a8" : "#0b1014"; x.fill(); x.strokeStyle = "#3ee6a8"; x.lineWidth = 5; x.stroke();
    if (!last) { x.strokeStyle = "#3ee6a8"; x.lineWidth = 5; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(TX - 7, y + 1); x.lineTo(TX - 2, y + 6); x.lineTo(TX + 8, y - 6); x.stroke(); }
    // card
    const cx = TX + 70, cw = W - cx - 150, ch = 150, cy = y - ch / 2;
    x.save(); x.shadowColor = "rgba(0,0,0,0.5)"; x.shadowBlur = 50; x.shadowOffsetY = 18; rr(x, cx, cy, cw, ch, 30); x.fillStyle = last ? "rgba(14,30,26,0.92)" : "rgba(11,16,20,0.86)"; x.fill(); x.restore();
    x.strokeStyle = last ? "rgba(62,230,168,0.65)" : "rgba(255,255,255,0.1)"; x.lineWidth = 3; rr(x, cx, cy, cw, ch, 30); x.stroke();
    x.fillStyle = "#f4f7f8"; x.font = "800 46px Inter"; x.letterSpacing = "-1px"; x.fillText(t, cx + 44, cy + 66); x.letterSpacing = "0px";
    x.fillStyle = "rgba(205,216,224,0.66)"; x.font = "500 34px Inter"; x.fillText(d, cx + 44, cy + 116);
    if (last) { x.font = "800 24px Inter"; x.letterSpacing = "3px"; const tw = x.measureText("LATEST").width + 48; x.letterSpacing = "0px"; rr(x, cx + cw - tw - 36, cy + 30, tw, 48, 24); x.fillStyle = "#3ee6a8"; x.fill(); x.fillStyle = "#03140d"; x.letterSpacing = "3px"; x.fillText("LATEST", cx + cw - tw - 12, cy + 63); x.letterSpacing = "0px"; }
  });
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9428;
const tmp = path.join(process.env.TEMP || here, "nexa-progress.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-pr-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

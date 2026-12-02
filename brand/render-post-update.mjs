// X image: a product update (changelog) card in the Nexa style (1600x900, rendered at 2x).
// Run: node render-post-update.mjs  -> drafts/nexa-post-update.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const knot = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const out = path.join(here, "drafts", "nexa-post-update.png");
const ITEMS = [
  ["open", "Every agent, no account needed", "Open Studio and start. Sign in only if you want sync."],
  ["sources", "Sources for everyone", "Scout searches the web and links every page it read."],
  ["knot", "A new look", "The chrome knot, now across the whole site."],
  ["phone", "Smoother on phones", "Cleaner spacing and steadier buttons on small screens."],
  ["code", "Built for builders", "Try chat, tasks, images and file reading from the command line."],
];
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const ITEMS = ${JSON.stringify(ITEMS)};
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
const ICON = {
  open: (x) => { x.beginPath(); x.moveTo(-10, 2); x.lineTo(-3, 9); x.lineTo(11, -7); x.stroke(); },
  sources: (x) => { x.beginPath(); x.arc(0, 0, 11, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(-11, 0); x.lineTo(11, 0); x.stroke(); },
  knot: (x) => { x.beginPath(); x.arc(-4, -3, 7, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(5, -1, 7, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(0, 6, 7, 0, Math.PI * 2); x.stroke(); },
  phone: (x) => { rr(x, -7, -12, 14, 24, 3); x.stroke(); x.beginPath(); x.moveTo(-2, 8); x.lineTo(2, 8); x.stroke(); },
  code: (x) => { x.beginPath(); x.moveTo(-5, -8); x.lineTo(-12, 0); x.lineTo(-5, 8); x.moveTo(5, -8); x.lineTo(12, 0); x.lineTo(5, 8); x.stroke(); },
};
window.render = async () => {
  for (const f of ["900 120px Inter", "700 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 97; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = rnd() * W, w = 40 + rnd() * 180, top = 200 + rnd() * 600, len = 800 + rnd() * 900, a = 0.07 + rnd() * 0.2, col = rnd() < 0.72 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const v = x.createLinearGradient(0, 0, W, 0); v.addColorStop(0, "rgba(3,7,10,0.92)"); v.addColorStop(0.45, "rgba(3,7,10,0.55)"); v.addColorStop(1, "rgba(3,7,10,0.35)"); x.fillStyle = v; x.fillRect(0, 0, W, H);

  // left: knot, title
  const L = 180;
  const k = await load("data:image/png;base64,${knot}"); const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const rg = kx.createRadialGradient(500, 500, 250, 500, 500, 480); rg.addColorStop(0, "#000"); rg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = rg; kx.fillRect(0, 0, 1000, 1000);
  x.drawImage(kc, L - 60, 250, 380, 380);
  x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = "#3ee6a8"; x.font = "800 32px Inter"; x.letterSpacing = "9px"; x.fillText("WHAT IS NEW IN NEXA", L, 760); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "900 170px Inter"; x.letterSpacing = "-7px"; x.fillText("Product", L - 6, 940); x.letterSpacing = "0px";
  x.fillStyle = "#9df5d2"; x.font = "italic 400 196px 'Instrument Serif'"; x.fillText("update.", L, 1120);
  x.fillStyle = "rgba(205,216,224,0.7)"; x.font = "500 42px Inter";
  ["Small changes that make Nexa", "easier to try and nicer to use."].forEach((t, i) => x.fillText(t, L, 1250 + i * 60));
  x.fillStyle = "rgba(233,238,243,0.85)"; x.font = "700 40px Inter"; x.fillText("nexaagents.dev", L, 1520);

  // right: changelog cards
  const RX = 1560, RW = 1460, RH = 210, GAP = 34; let y = (H - (ITEMS.length * RH + (ITEMS.length - 1) * GAP)) / 2;
  ITEMS.forEach(([ic, title, sub], i) => {
    x.save(); x.shadowColor = "rgba(0,0,0,0.55)"; x.shadowBlur = 60; x.shadowOffsetY = 24; rr(x, RX, y, RW, RH, 34); x.fillStyle = "rgba(11,16,20,0.86)"; x.fill(); x.restore();
    x.strokeStyle = i === 0 ? "rgba(62,230,168,0.6)" : "rgba(255,255,255,0.1)"; x.lineWidth = 3; rr(x, RX, y, RW, RH, 34); x.stroke();
    // icon tile
    rr(x, RX + 44, y + 45, 120, 120, 32); x.fillStyle = "rgba(62,230,168,0.12)"; x.fill(); x.strokeStyle = "rgba(62,230,168,0.4)"; x.lineWidth = 2; x.stroke();
    x.save(); x.translate(RX + 104, y + 105); x.scale(2.4, 2.4); x.strokeStyle = "#3ee6a8"; x.lineWidth = 2; x.lineCap = "round"; x.lineJoin = "round"; ICON[ic](x); x.restore();
    x.fillStyle = "#f4f7f8"; x.font = "800 50px Inter"; x.letterSpacing = "-1px"; x.fillText(title, RX + 210, y + 95); x.letterSpacing = "0px";
    x.fillStyle = "rgba(205,216,224,0.68)"; x.font = "500 36px Inter"; x.fillText(sub, RX + 210, y + 150);
    if (i === 0) { x.font = "800 26px Inter"; const tw = x.measureText("NEW").width + 44; rr(x, RX + RW - tw - 40, y + 40, tw, 50, 25); x.fillStyle = "#3ee6a8"; x.fill(); x.fillStyle = "#03140d"; x.letterSpacing = "3px"; x.fillText("NEW", RX + RW - tw - 18, y + 75); x.letterSpacing = "0px"; }
    y += RH + GAP;
  });
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9420;
const tmp = path.join(process.env.TEMP || here, "nexa-update-post.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-upd-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

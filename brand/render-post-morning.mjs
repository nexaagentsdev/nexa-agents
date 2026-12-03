// X image: "A morning with Nexa, in three taps" (1600x900, rendered at 2x). Three real Studio screens as a timeline.
// Run: node render-post-morning.mjs  -> drafts/nexa-post-morning.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const b64 = (f) => fs.readFileSync(path.join(here, "screens", f)).toString("base64");
const PANELS = [
  { src: b64("watchlist-brief.jpg"), crop: [700, 300, 1400, 1200], time: "7:58", title: "Brief me", sub: "Your watchlist, live prices and headlines" },
  { src: b64("compare-table.jpg"), crop: [352, 92, 708, 610], time: "8:03", title: "Compare", sub: "Two stocks, one live table" },
  { src: b64("topic-update.jpg"), crop: [700, 250, 1400, 1200], time: "8:10", title: "Refresh a topic", sub: "Opens with what changed" },
];
const out = path.join(here, "drafts", "nexa-post-morning.png");
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const PANELS = ${JSON.stringify(PANELS)};
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
window.render = async () => {
  for (const f of ["900 120px Inter", "800 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'", "400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  // a sunrise: warm light low on the horizon, aurora above
  x.save(); x.filter = "blur(80px)"; x.globalCompositeOperation = "lighter"; let s = 509; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) { const cx = rnd() * W, w = 40 + rnd() * 180, top = 250 + rnd() * 500, len = 700 + rnd() * 900, a = 0.06 + rnd() * 0.16, col = rnd() < 0.7 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const sun = x.createRadialGradient(W / 2, H + 200, 0, W / 2, H + 200, 1400); sun.addColorStop(0, "rgba(255,190,120,0.30)"); sun.addColorStop(0.5, "rgba(255,160,110,0.10)"); sun.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = sun; x.fillRect(0, 0, W, H);
  const top = x.createLinearGradient(0, 0, 0, 520); top.addColorStop(0, "rgba(3,7,10,0.96)"); top.addColorStop(1, "rgba(3,7,10,0.2)"); x.fillStyle = top; x.fillRect(0, 0, W, 520);
  // headline
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillStyle = "#f2b45a"; x.font = "800 30px Inter"; x.letterSpacing = "9px"; x.fillText("BEFORE THE MARKET OPENS", W / 2, 180); x.letterSpacing = "0px";
  x.font = "400 150px 'Instrument Serif'"; const a1 = "A morning with Nexa, ", w1 = x.measureText(a1).width; x.font = "italic 400 150px 'Instrument Serif'"; const w2 = x.measureText("in three taps.").width;
  const sx = W / 2 - (w1 + w2) / 2; x.textAlign = "left";
  x.fillStyle = "#f4f1ea"; x.font = "400 150px 'Instrument Serif'"; x.fillText(a1, sx, 350); x.fillStyle = "#9df5d2"; x.font = "italic 400 150px 'Instrument Serif'"; x.fillText("in three taps.", sx + w1, 350);
  // timeline rail
  const M = 150, gap = 70, pw = (W - M * 2 - gap * 2) / 3, py = 560, railY = 500;
  const rail = x.createLinearGradient(M, 0, W - M, 0); rail.addColorStop(0, "rgba(62,230,168,0.2)"); rail.addColorStop(0.5, "rgba(62,230,168,0.8)"); rail.addColorStop(1, "rgba(242,180,90,0.7)");
  x.strokeStyle = rail; x.lineWidth = 4; x.beginPath(); x.moveTo(M + pw / 2, railY); x.lineTo(W - M - pw / 2, railY); x.stroke();
  for (let i = 0; i < 3; i++) {
    const P = PANELS[i], px = M + i * (pw + gap), cxm = px + pw / 2;
    // dot and time on the rail
    x.beginPath(); x.arc(cxm, railY, 16, 0, Math.PI * 2); x.fillStyle = "#03070a"; x.fill(); x.strokeStyle = "#3ee6a8"; x.lineWidth = 5; x.stroke();
    x.beginPath(); x.arc(cxm, railY, 7, 0, Math.PI * 2); x.fillStyle = "#3ee6a8"; x.fill();
    x.textAlign = "center"; x.fillStyle = "#f4f7f8"; x.font = "800 44px Inter"; x.fillText(P.time, cxm, railY - 40);
    // panel
    const img = await load("data:image/jpeg;base64," + P.src);
    const [cx0, cy0, cw0, ch0] = P.crop, ph = 960;
    x.save(); x.shadowColor = "rgba(0,0,0,0.75)"; x.shadowBlur = 80; x.shadowOffsetY = 34; rr(x, px, py, pw, ph, 34); x.fillStyle = "#0b0f14"; x.fill(); x.restore();
    x.save(); rr(x, px, py, pw, ph, 34); x.clip();
    // title strip
    x.fillStyle = "#0b0f14"; x.fillRect(px, py, pw, 170);
    x.textAlign = "left"; x.fillStyle = "#f4f7f8"; x.font = "800 52px Inter"; x.letterSpacing = "-1px"; x.fillText(P.title, px + 44, py + 82); x.letterSpacing = "0px";
    x.fillStyle = "rgba(205,216,224,0.66)"; x.font = "500 32px Inter"; x.fillText(P.sub, px + 44, py + 132);
    // screen, cover-fit into the panel body
    const bw = pw, bh = ph - 170, sc = Math.max(bw / cw0, bh / ch0), sw = bw / sc, sh = bh / sc;
    x.drawImage(img, cx0, cy0, sw, sh, px, py + 170, bw, bh);
    const fade = x.createLinearGradient(0, py + ph - 200, 0, py + ph); fade.addColorStop(0, "rgba(11,15,20,0)"); fade.addColorStop(1, "rgba(11,15,20,0.95)"); x.fillStyle = fade; x.fillRect(px, py + ph - 200, pw, 200);
    x.restore();
    x.strokeStyle = i === 2 ? "rgba(242,180,90,0.5)" : "rgba(62,230,168,0.45)"; x.lineWidth = 3; rr(x, px + 1.5, py + 1.5, pw - 3, ph - 3, 34); x.stroke();
  }
  x.textAlign = "center"; x.fillStyle = "rgba(240,244,246,0.86)"; x.font = "600 32px Inter"; x.letterSpacing = "6px"; x.fillText("NEXAAGENTS.DEV", W / 2, H - 60); x.letterSpacing = "0px";
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9443;
const tmp = path.join(process.env.TEMP || here, "nexa-morning.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-mo-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

// Announces $NEXA on a chain (CHAIN env, default Robinhood): adds a token card with the contract address and a copy button to the landing hero,
// and renders the X announcement image (1600x900, rendered at 2x).
// Run: node apply-token.mjs <CA> [elysium link]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "..", "agents-site");
const CA = (process.argv[2] || "").trim();
const IMAGE_ONLY = process.argv.includes("--image-only");
const CHAIN = (process.env.CHAIN || "Robinhood Chain").replace(/[^A-Za-z0-9 .-]/g, "").slice(0, 30);
const LINK = ((process.argv[3] || "").startsWith("--") ? "" : (process.argv[3] || "")).trim();
if (!/^[A-Za-z0-9]{20,90}$/.test(CA)) { console.error("CA looks wrong: letters and digits only, 20 to 90 characters"); process.exit(1); }
if (LINK && !/^https:\/\/[^\s"'<>]+$/.test(LINK)) { console.error("link must start with https://"); process.exit(1); }
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ---------- 1. website ----------
if (!IMAGE_ONLY) {
const idx = path.join(site, "index.html");
let html = fs.readFileSync(idx, "utf8");
html = html.replace(/\s*<!-- token:start -->[\s\S]*?<!-- token:end -->/, "");
const card = `
          <!-- token:start -->
          <div class="token-card">
            <div class="token-top"><span class="token-live"><i></i>Live</span><b>$NEXA</b> is live on ${esc(CHAIN)}${LINK ? ` <a href="${esc(LINK)}" target="_blank" rel="noopener">View on ${esc(CHAIN)}</a>` : ""}</div>
            <p class="token-line">Most tokens launch with a promise. <b>$NEXA launches with a product.</b></p>
            <div class="token-ca"><span>CA</span><code id="tokenCa">${esc(CA)}</code><button type="button" id="tokenCopy" aria-label="Copy contract address">Copy</button></div>
          </div>
          <script>(function(){var b=document.getElementById("tokenCopy"),c=document.getElementById("tokenCa");if(!b||!c)return;b.addEventListener("click",function(){var t=c.textContent.trim();var done=function(){b.textContent="Copied";b.classList.add("ok");setTimeout(function(){b.textContent="Copy";b.classList.remove("ok");},1600);};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){});}else{var r=document.createRange();r.selectNodeContents(c);var s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand("copy");done();}catch(e){}}});})();</script>
          <!-- token:end -->`;
const anchor = `<div class="kicker"><b>New</b> Nexa Studio is now open for everyone</div>`;
if (html.split(anchor).length !== 2) throw new Error("hero anchor not found");
html = html.replace(anchor, anchor + card);
fs.writeFileSync(idx, html);
const cssFile = path.join(site, "landing-aurora.css");
let css = fs.readFileSync(cssFile, "utf8");
if (!css.includes(".token-card")) {
  css += `
/* $NEXA token card in the hero */
.token-card { margin: 0 0 22px; padding: 14px 16px; border-radius: 18px; background: rgba(10,16,20,.72); border: 1px solid rgba(62,230,168,.35); box-shadow: 0 0 40px -18px rgba(62,230,168,.6); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); max-width: 620px; }
.token-top { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 15px; color: #c9d4dc; }
.token-top b { color: #f2f6f8; font-size: 16px; }
.token-line { margin: 10px 0 0; font-size: 15px; line-height: 1.5; color: #c9d4dc; }
.token-line b { color: #3ee6a8; font-weight: 600; }
.token-top a { margin-left: auto; color: #3ee6a8; font-weight: 600; font-size: 14px; text-decoration: none; }
.token-top a:hover { text-decoration: underline; }
.token-live { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #3ee6a8; background: rgba(62,230,168,.12); border-radius: 99px; padding: 4px 10px; }
.token-live i { width: 7px; height: 7px; border-radius: 50%; background: #3ee6a8; box-shadow: 0 0 10px #3ee6a8; animation: tokenPulse 1.6s ease-in-out infinite; }
@keyframes tokenPulse { 50% { opacity: .35; } }
.token-ca { margin-top: 10px; display: flex; align-items: center; gap: 10px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.1); border-radius: 12px; padding: 6px 6px 6px 12px; min-width: 0; }
.token-ca span { font-size: 12px; font-weight: 700; color: #8b98a5; letter-spacing: .06em; flex: none; }
.token-ca code { flex: 1; min-width: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; color: #e9eef2; overflow-wrap: anywhere; word-break: break-all; line-height: 1.4; }
.token-ca button { flex: none; border: 0; border-radius: 9px; padding: 9px 14px; font: 600 13px Inter, system-ui, sans-serif; background: #3ee6a8; color: #03140d; cursor: pointer; transition: transform .2s, background .2s; }
.token-ca button:hover { transform: translateY(-1px); }
.token-ca button.ok { background: #e9eef2; }
@media (prefers-reduced-motion: reduce) { .token-live i { animation: none; } }
`;
  fs.writeFileSync(cssFile, css);
}
console.log("site: token card added");
}

// ---------- 2. announcement image ----------
const b64 = (f) => fs.readFileSync(path.join(here, f)).toString("base64");
const knot = b64("nexa-chrome-knot.png");
const out = path.join(here, "drafts", "nexa-token-live.png");
fs.mkdirSync(path.dirname(out), { recursive: true });
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const CA = ${JSON.stringify(CA)};
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
window.render = async () => {
  for (const f of ["900 200px Inter", "800 60px Inter", "500 40px Inter", "700 30px Inter", "500 34px 'JetBrains Mono'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  // aurora curtains
  x.save(); x.filter = "blur(60px)"; x.globalCompositeOperation = "lighter";
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) { const cx = rnd() * W, w = 40 + rnd() * 160, top = 200 + rnd() * 500, len = 700 + rnd() * 900, a = 0.08 + rnd() * 0.2, col = rnd() < 0.72 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.4, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const v = x.createRadialGradient(W * 0.42, H / 2, H * 0.1, W * 0.42, H / 2, W * 0.62); v.addColorStop(0, "rgba(3,7,10,0.72)"); v.addColorStop(1, "rgba(3,7,10,0.15)"); x.fillStyle = v; x.fillRect(0, 0, W, H);
  // knot on the right with a soft glow
  const k = await load("data:image/png;base64,${knot}");
  const kc = document.createElement("canvas"); kc.width = kc.height = 1000; const kx = kc.getContext("2d"); kx.drawImage(k, 0, 0);
  kx.globalCompositeOperation = "destination-in"; const rg = kx.createRadialGradient(500, 500, 250, 500, 500, 490); rg.addColorStop(0, "#000"); rg.addColorStop(1, "rgba(0,0,0,0)"); kx.fillStyle = rg; kx.fillRect(0, 0, 1000, 1000);
  const gl = x.createRadialGradient(W - 640, H / 2 - 60, 0, W - 640, H / 2 - 60, 620); gl.addColorStop(0, "rgba(62,230,168,0.28)"); gl.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  x.drawImage(kc, W - 1120, H / 2 - 540, 960, 960);
  // text column
  const L = 200; x.textBaseline = "alphabetic"; x.textAlign = "left";
  x.font = "800 34px Inter"; x.letterSpacing = "6px"; const lw = x.measureText("LIVE NOW").width;
  rr(x, L, 250, lw + 120, 76, 38); x.fillStyle = "rgba(62,230,168,0.14)"; x.fill(); x.strokeStyle = "rgba(62,230,168,0.5)"; x.lineWidth = 3; x.stroke();
  x.fillStyle = "#3ee6a8"; x.beginPath(); x.arc(L + 48, 288, 11, 0, Math.PI * 2); x.fill();
  x.fillText("LIVE NOW", L + 76, 301); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "900 260px Inter"; x.letterSpacing = "-10px"; x.fillText("$NEXA", L - 8, 610); x.letterSpacing = "0px";
  x.font = "800 96px Inter"; x.letterSpacing = "-3px"; x.fillStyle = "#f4f7f8"; x.fillText("is live on ", L, 750);
  const w1 = x.measureText("is live on ").width; x.fillStyle = "#3ee6a8"; x.fillText(${JSON.stringify(CHAIN)} + ".", L + w1, 750); x.letterSpacing = "0px";
  x.fillStyle = "rgba(205,216,224,0.78)"; x.font = "500 46px Inter";
  ["Backed by a product you can use today: AI agents that", "plan the work, read the sources and deliver finished reports."].forEach((t, i) => x.fillText(t, L, 860 + i * 66));
  // contract address box
  // where to find the official contract address (the address itself lives on the website)
  const by = 1080, msg = "The official contract address is on our website", sub = "Always copy it from nexaagents.dev";
  x.font = "600 40px Inter"; const bw = Math.max(x.measureText(msg).width, 700) + 190;
  rr(x, L, by, bw, 150, 30); x.fillStyle = "rgba(10,16,20,0.86)"; x.fill(); x.strokeStyle = "rgba(62,230,168,0.4)"; x.lineWidth = 3; x.stroke();
  x.save(); x.translate(L + 70, by + 75); x.strokeStyle = "#3ee6a8"; x.lineWidth = 5; x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath(); x.moveTo(-16, -26); x.lineTo(16, -26); x.lineTo(16, 26); x.lineTo(-16, 26); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(-5, -10); x.lineTo(5, 0); x.lineTo(-5, 10); x.stroke(); x.restore();
  x.fillStyle = "#eef3f6"; x.font = "600 40px Inter"; x.fillText(msg, L + 130, by + 66);
  x.fillStyle = "rgba(205,216,224,0.62)"; x.font = "500 32px Inter"; x.fillText(sub, L + 130, by + 112);
  // footer line
  x.font = "700 44px Inter"; const cta = "nexaagents.dev", cw = x.measureText(cta).width + 96;
  rr(x, L, 1340, cw, 100, 50); x.fillStyle = "#3ee6a8"; x.fill(); x.fillStyle = "#03140d"; x.fillText(cta, L + 48, 1406);
  x.fillStyle = "rgba(205,216,224,0.6)"; x.font = "500 38px Inter"; x.fillText("Free to try, no account needed", L + cw + 40, 1404);
  x.fillStyle = "rgba(205,216,224,0.4)"; x.font = "500 30px Inter"; x.fillText("Six AI agents  \\u00b7  Sourced research  \\u00b7  Live market data  \\u00b7  Your own documents", L, H - 150);
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9415;
const tmp = path.join(process.env.TEMP || here, "nexa-token.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-token-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("image:", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

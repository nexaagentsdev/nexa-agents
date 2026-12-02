// X image for a product post about knowledge agents (1600x900, rendered at 2x).
// A floating PDF with the rule highlighted, linked by a beam of light to the real answer that cites it.
// Run: node render-post-docs.mjs  -> drafts/nexa-post-docs.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const shot = fs.readFileSync(path.join(here, "screens", "knowledge.jpg")).toString("base64");
const out = path.join(here, "drafts", "nexa-post-docs.png");
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
window.render = async () => {
  for (const f of ["900 120px Inter", "700 40px Inter", "600 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = W * 0.35 + rnd() * W * 0.7, w = 40 + rnd() * 180, top = 100 + rnd() * 600, len = 800 + rnd() * 900, a = 0.08 + rnd() * 0.2, v = rnd(), col = v < 0.62 ? "46,214,150" : v < 0.85 ? "124,108,240" : "242,180,90";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const lv = x.createLinearGradient(0, 0, W * 0.5, 0); lv.addColorStop(0, "rgba(3,7,10,0.95)"); lv.addColorStop(1, "rgba(3,7,10,0)"); x.fillStyle = lv; x.fillRect(0, 0, W * 0.5, H);

  // ---------- the PDF, tilted, floating behind ----------
  const px = 1560, py = 330, pw = 760, ph = 980;
  x.save(); x.translate(px + pw / 2, py + ph / 2); x.rotate(-0.09);
  x.shadowColor = "rgba(0,0,0,0.7)"; x.shadowBlur = 90; x.shadowOffsetY = 40; rr(x, -pw / 2, -ph / 2, pw, ph, 30); x.fillStyle = "#11161b"; x.fill();
  x.shadowColor = "rgba(242,180,90,0.35)"; x.shadowBlur = 120; x.shadowOffsetY = 0; x.fill(); x.shadowColor = "transparent";
  x.strokeStyle = "rgba(242,180,90,0.55)"; x.lineWidth = 3; x.stroke();
  // header
  x.fillStyle = "rgba(242,180,90,0.16)"; rr(x, -pw / 2 + 50, -ph / 2 + 50, 120, 56, 14); x.fill();
  x.fillStyle = "#f2b45a"; x.font = "800 30px Inter"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("PDF", -pw / 2 + 110, -ph / 2 + 79);
  x.textAlign = "left"; x.fillStyle = "#eef3f6"; x.font = "700 38px Inter"; x.fillText("trading-plan.pdf", -pw / 2 + 196, -ph / 2 + 80);
  x.fillStyle = "rgba(233,238,243,0.85)"; x.font = "800 46px Inter"; x.fillText("My trading rules", -pw / 2 + 50, -ph / 2 + 190);
  // body lines, with the one rule that matters lit up
  const lines = [[0.86], [0.72], [0.8], ["Max risk per trade: 1% of account"], [0.66], [0.78], [0.58], [0.84], [0.7], [0.5]];
  let ly = -ph / 2 + 280;
  for (const l of lines) {
    if (typeof l[0] === "string") {
      x.fillStyle = "rgba(62,230,168,0.18)"; rr(x, -pw / 2 + 34, ly - 40, pw - 68, 80, 16); x.fill();
      x.strokeStyle = "rgba(62,230,168,0.9)"; x.lineWidth = 3; x.stroke();
      x.fillStyle = "#c9fbe6"; x.font = "700 36px Inter"; x.fillText(l[0], -pw / 2 + 60, ly + 2); ly += 110; continue;
    }
    x.fillStyle = "rgba(233,238,243,0.13)"; rr(x, -pw / 2 + 50, ly - 9, (pw - 100) * l[0], 18, 9); x.fill(); ly += 62;
  }
  x.restore();
  // where the highlighted rule sits on screen (after the tilt), for the beam
  const ang = -0.09, hx = -pw / 2 + pw - 34, hy = -ph / 2 + 280 + 62 * 3;
  const rx = px + pw / 2 + hx * Math.cos(ang) - hy * Math.sin(ang), ry = py + ph / 2 + hx * Math.sin(ang) + hy * Math.cos(ang);

  // ---------- the real answer, in front ----------
  const img = await load("data:image/jpeg;base64,${shot}");
  const crop = [575, 92, 790, 450], aw = 1300, ah = Math.round(aw * crop[3] / crop[2]), ax = W - aw - 120, ay = 760;
  x.save(); x.shadowColor = "rgba(0,0,0,0.8)"; x.shadowBlur = 110; x.shadowOffsetY = 50; rr(x, ax, ay, aw, ah, 34); x.fillStyle = "#0b0f14"; x.fill();
  x.shadowColor = "rgba(62,230,168,0.4)"; x.shadowBlur = 140; x.shadowOffsetY = 0; x.fill(); x.restore();
  x.save(); rr(x, ax, ay, aw, ah, 34); x.clip(); x.drawImage(img, crop[0], crop[1], crop[2], crop[3], ax, ay, aw, ah); x.restore();
  x.strokeStyle = "rgba(62,230,168,0.5)"; x.lineWidth = 3; rr(x, ax + 1.5, ay + 1.5, aw - 3, ah - 3, 34); x.stroke();
  // the citation chip inside the answer, found by its place in the screenshot
  const sc = aw / crop[2], chipX = ax + (760 + 70 - crop[0]) * sc, chipY = ay + (432 - crop[1]) * sc;

  // ---------- beam of light from the rule to the citation ----------
  x.save(); x.globalCompositeOperation = "lighter";
  const beam = (wd, al) => { x.strokeStyle = "rgba(62,230,168," + al + ")"; x.lineWidth = wd; x.lineCap = "round"; x.beginPath(); x.moveTo(rx, ry); x.bezierCurveTo(rx + 260, ry + 40, chipX - 200, chipY - 260, chipX, chipY - 26); x.stroke(); };
  x.filter = "blur(14px)"; beam(26, 0.45); x.filter = "none"; beam(5, 0.95);
  for (const [cx, cy] of [[rx, ry], [chipX, chipY - 26]]) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, 60); g.addColorStop(0, "rgba(200,255,235,1)"); g.addColorStop(1, "rgba(62,230,168,0)"); x.fillStyle = g; x.fillRect(cx - 60, cy - 60, 120, 120); }
  x.restore();

  // ---------- words ----------
  const L = 170; x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = "#3ee6a8"; x.font = "800 30px Inter"; x.letterSpacing = "9px"; x.fillText("NEXA  KNOWLEDGE AGENTS", L, 470); x.letterSpacing = "0px";
  x.fillStyle = "#f4f7f8"; x.font = "900 160px Inter"; x.letterSpacing = "-6px"; x.fillText("Your rules.", L, 650); x.letterSpacing = "0px";
  x.fillStyle = "#9df5d2"; x.font = "italic 400 190px 'Instrument Serif'"; x.fillText("Kept.", L, 820);
  x.fillStyle = "rgba(205,216,224,0.78)"; x.font = "500 44px Inter";
  ["Give an agent your own documents.", "It answers from them, and shows", "exactly which file it used."].forEach((t, i) => x.fillText(t, L, 960 + i * 62));
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9419;
const tmp = path.join(process.env.TEMP || here, "nexa-docs-post.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-docs-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

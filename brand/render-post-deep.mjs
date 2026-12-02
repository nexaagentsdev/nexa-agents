// X image for a product post about Deep research (1600x900, rendered at 2x).
// A big centred headline, the real report screen rising from the bottom, and a few facts floating beside it.
// Run: node render-post-deep.mjs  -> drafts/nexa-post-deep.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const shot = fs.readFileSync(path.join(here, "screens", "deep-report.jpg")).toString("base64");
const out = path.join(here, "drafts", "nexa-post-deep.png");
const page = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"></head><body style="margin:0"><script>
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
const ICON = {
  search: (x) => { x.beginPath(); x.arc(-3, -3, 9, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(4, 4); x.lineTo(11, 11); x.stroke(); },
  page: (x) => { x.beginPath(); x.moveTo(-8, -11); x.lineTo(4, -11); x.lineTo(9, -6); x.lineTo(9, 11); x.lineTo(-8, 11); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(-3, 1); x.lineTo(5, 1); x.moveTo(-3, 6); x.lineTo(3, 6); x.stroke(); },
  link: (x) => { x.beginPath(); x.moveTo(-2, 4); x.lineTo(4, -2); x.stroke(); x.beginPath(); x.arc(-5, 5, 6, Math.PI * 0.25, Math.PI * 1.25); x.stroke(); x.beginPath(); x.arc(5, -5, 6, Math.PI * 1.25, Math.PI * 2.25); x.stroke(); },
};
window.render = async () => {
  for (const f of ["900 120px Inter", "700 40px Inter", "500 40px Inter", "italic 400 120px 'Instrument Serif'"]) await document.fonts.load(f);
  const W = 3200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#03070a"; x.fillRect(0, 0, W, H);
  // aurora curtains, brightest behind the product
  x.save(); x.filter = "blur(70px)"; x.globalCompositeOperation = "lighter"; let s = 41; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) { const cx = rnd() * W, w = 40 + rnd() * 180, top = 500 + rnd() * 500, len = 800 + rnd() * 900, a = 0.08 + rnd() * 0.22 * (1 - Math.abs(cx - W / 2) / W), col = rnd() < 0.72 ? "46,214,150" : "124,108,240";
    const g = x.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, top, w, len); }
  x.restore();
  const top = x.createLinearGradient(0, 0, 0, H * 0.5); top.addColorStop(0, "rgba(3,7,10,0.95)"); top.addColorStop(1, "rgba(3,7,10,0)"); x.fillStyle = top; x.fillRect(0, 0, W, H * 0.5);

  // headline
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillStyle = "#3ee6a8"; x.font = "800 30px Inter"; x.letterSpacing = "9px"; x.fillText("NEXA  DEEP RESEARCH", W / 2, 200); x.letterSpacing = "0px";
  x.font = "900 150px Inter"; x.letterSpacing = "-6px"; const a1 = "It reads before ", w1 = x.measureText(a1).width;
  x.font = "italic 400 168px 'Instrument Serif'"; x.letterSpacing = "-2px"; const w2 = x.measureText("it writes.").width;
  const sx = W / 2 - (w1 + w2) / 2;
  x.textAlign = "left"; x.fillStyle = "#f4f7f8"; x.font = "900 150px Inter"; x.letterSpacing = "-6px"; x.fillText(a1, sx, 380);
  x.fillStyle = "#9df5d2"; x.font = "italic 400 168px 'Instrument Serif'"; x.letterSpacing = "-2px"; x.fillText("it writes.", sx + w1, 380); x.letterSpacing = "0px";
  x.textAlign = "center"; x.fillStyle = "rgba(205,216,224,0.75)"; x.font = "500 44px Inter";
  x.fillText("Ask one hard question. It plans the search, reads the sources in full,", W / 2, 490);
  x.fillText("then writes a report with chapters and a citation behind every claim.", W / 2, 552);

  // the real report, rising from the bottom edge
  const img = await load("data:image/jpeg;base64,${shot}");
  const crop = [40, 90, 1170, 1030], fw = 1800, fh = Math.round(fw * crop[3] / crop[2]), fx = (W - fw) / 2, fy = 700;
  x.save(); x.shadowColor = "rgba(62,230,168,0.45)"; x.shadowBlur = 200; rr(x, fx, fy, fw, fh, 40); x.fillStyle = "#0b0f14"; x.fill(); x.restore();
  x.save(); rr(x, fx, fy, fw, fh, 40); x.clip(); x.drawImage(img, crop[0], crop[1], crop[2], crop[3], fx, fy, fw, fh);
  const sheen = x.createLinearGradient(0, fy, 0, fy + 300); sheen.addColorStop(0, "rgba(255,255,255,0.05)"); sheen.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = sheen; x.fillRect(fx, fy, fw, 300);
  x.restore();
  x.strokeStyle = "rgba(62,230,168,0.45)"; x.lineWidth = 3; rr(x, fx + 1.5, fy + 1.5, fw - 3, fh - 3, 40); x.stroke();
  // fade the bottom into the night
  const fade = x.createLinearGradient(0, H - 560, 0, H); fade.addColorStop(0, "rgba(3,7,10,0)"); fade.addColorStop(0.6, "rgba(3,7,10,0.9)"); fade.addColorStop(1, "rgba(3,7,10,1)"); x.fillStyle = fade; x.fillRect(0, H - 560, W, 560);

  // facts floating beside the screen
  const pill = (label, icon, cx, cy) => {
    x.font = "700 38px Inter"; const tw = x.measureText(label).width, w = tw + 150, h = 96;
    x.save(); x.shadowColor = "rgba(0,0,0,0.6)"; x.shadowBlur = 50; x.shadowOffsetY = 20; rr(x, cx - w / 2, cy - h / 2, w, h, 48); x.fillStyle = "rgba(12,18,22,0.92)"; x.fill(); x.restore();
    x.strokeStyle = "rgba(62,230,168,0.55)"; x.lineWidth = 3; rr(x, cx - w / 2, cy - h / 2, w, h, 48); x.stroke();
    x.save(); x.translate(cx - w / 2 + 58, cy); x.strokeStyle = "#3ee6a8"; x.lineWidth = 4; x.lineCap = "round"; x.lineJoin = "round"; x.scale(1.4, 1.4); ICON[icon](x); x.restore();
    x.fillStyle = "#f4f7f8"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(label, cx - w / 2 + 110, cy + 2);
  };
  pill("Searched eight times", "search", 560, 930);
  pill("Read nine pages", "page", 2660, 1080);
  pill("Every claim cited", "link", 540, 1300);
  // signature
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "rgba(233,238,243,0.85)"; x.font = "700 40px Inter"; /* link lives in the caption */
  return c.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9418;
const tmp = path.join(process.env.TEMP || here, "nexa-deep-post.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-deep-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(2500);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

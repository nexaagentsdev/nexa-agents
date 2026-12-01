// Cover image for the README: the intro frame with a play button. Run: node make-cover.mjs
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const PORT = 9395;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP, "nexa-cover-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const b64 = fs.readFileSync(path.join(here, "nexa-tutorial-poster.png")).toString("base64");
const expr = `(async () => {
  const img = new Image(); img.src = "data:image/png;base64,${b64}"; await img.decode();
  const W = 1280, H = 720, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, W, H);
  // play button
  const cx = W / 2, cy = H / 2 - 40, r = 62;
  x.fillStyle = "rgba(3,6,10,0.55)"; x.beginPath(); x.arc(cx, cy, r + 10, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#3ee6a8"; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#03140d"; x.beginPath(); x.moveTo(cx - 18, cy - 28); x.lineTo(cx + 30, cy); x.lineTo(cx - 18, cy + 28); x.closePath(); x.fill();
  // label
  x.font = "600 26px Arial, sans-serif"; x.textAlign = "center"; x.fillStyle = "rgba(238,243,246,0.9)";
  x.fillText("Watch the tutorial", cx, H - 70);
  return c.toDataURL("image/png").split(",")[1];
})()`;
const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
fs.writeFileSync(path.join(here, "nexa-tutorial-cover.png"), Buffer.from(r.result.result.value, "base64"));
console.log("wrote nexa-tutorial-cover.png");
chrome.kill(); process.exit(0);

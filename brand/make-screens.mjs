// README screenshots: crops of real product screens, test account hidden, saved as JPG.
// Run: node make-screens.mjs  (reads brand/video/shots, writes brand/screens)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.join(here, "video", "shots"), out = path.join(here, "screens");
fs.mkdirSync(out, { recursive: true });
// name: [source, crop x, y, w, h (in source pixels), hide sidebar account row?]
const jobs = {
  "studio": ["02-studio.png", 0, 0, 2160, 1350, true],
  "market": ["03-market.png", 640, 0, 1520, 1120, true],
  "task-running": ["04-task-running.png", 640, 0, 1520, 900, true],
  "task-report": ["05-task-report.png", 640, 0, 1520, 1120, true],
  "deep-running": ["06-deep-running.png", 640, 0, 1520, 1000, true],
  "deep-report": ["07-deep-report.png", 640, 0, 1520, 1120, true],
  "builder-docs": ["08-builder-docs.png", 180, 0, 1800, 1350, false],
  "knowledge": ["09-knowledge-answer.png", 0, 0, 2160, 1000, true],
  "dashboard": ["10-dashboard.png", 0, 0, 2160, 1350, false],
  "landing": ["01-landing.png", 0, 0, 2160, 1350, false],
  "phone": ["11-phone.png", 0, 0, 1170, 2532, false],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const PORT = 9401;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-screens-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
for (const [name, [src, x, y, w, h, hide]] of Object.entries(jobs)) {
  const b64 = fs.readFileSync(path.join(shots, src)).toString("base64");
  const expr = `(async () => {
    const img = new Image(); img.src = "data:image/png;base64,${b64}"; await img.decode();
    const full = document.createElement("canvas"); full.width = img.width; full.height = img.height; const f = full.getContext("2d"); f.drawImage(img, 0, 0);
    if (${hide}) { const s = img.width / 2000; const c = f.getImageData(Math.round(200 * s), Math.round(1000 * s), 1, 1).data; f.fillStyle = "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; f.fillRect(Math.round(60 * s), Math.round(1015 * s), Math.round(290 * s), Math.round(45 * s)); }
    const W = Math.min(1600, ${w}), H = Math.round(W * ${h} / ${w});
    const o = document.createElement("canvas"); o.width = W; o.height = H; const ox = o.getContext("2d"); ox.imageSmoothingQuality = "high";
    ox.drawImage(full, ${x}, ${y}, ${w}, ${h}, 0, 0, W, H);
    return o.toDataURL("image/jpeg", 0.86).split(",")[1];
  })()`;
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from(r.result.result.value, "base64"));
  console.log("wrote screens/" + name + ".jpg");
}
chrome.kill(); process.exit(0);

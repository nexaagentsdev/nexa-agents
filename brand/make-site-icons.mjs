// Turns the chosen Nexa symbol into the website icons (favicon, app icons) with high quality downscaling.
// Run: node make-site-icons.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const icons = path.resolve(here, "..", "agents-site", "icons");
const jobs = [
  { src: "nexa-chrome-knot.png", out: "icon-512.png", size: 512 },
  { src: "nexa-chrome-knot.png", out: "icon-192.png", size: 192 },
  { src: "nexa-chrome-knot.png", out: "favicon-48.png", size: 48 },
  { src: "nexa-chrome-knot-maskable.png", out: "icon-maskable-512.png", size: 512 },
];

const PORT = 9385;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = path.join(process.env.TEMP || here, "nexa-icons-chrome-" + Date.now());
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "--no-first-run", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Runtime.enable");

for (const j of jobs) {
  const b64 = fs.readFileSync(path.join(here, j.src)).toString("base64");
  // Halve repeatedly, then a final smooth step: sharper than one big jump
  const expr = `(async () => {
    const img = new Image(); img.src = "data:image/png;base64,${b64}"; await img.decode();
    let cur = document.createElement("canvas"); cur.width = img.width; cur.height = img.height; cur.getContext("2d").drawImage(img, 0, 0);
    while (cur.width / 2 >= ${j.size}) { const n = document.createElement("canvas"); n.width = n.height = cur.width / 2; const c = n.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
    const out = document.createElement("canvas"); out.width = out.height = ${j.size}; const c = out.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(cur, 0, 0, ${j.size}, ${j.size});
    return out.toDataURL("image/png").split(",")[1];
  })()`;
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  const data = r.result?.result?.value;
  if (!data) { console.log("failed", j.out); continue; }
  fs.writeFileSync(path.join(icons, j.out), Buffer.from(data, "base64"));
  console.log("wrote icons/" + j.out);
}
chrome.kill(); process.exit(0);

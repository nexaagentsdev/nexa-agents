// Renders compose.html to an MP4 (or WebM) with headless Chrome, plus a poster image.
// Run from brand/video: node render-video.mjs
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".js": "text/javascript" };
const server = http.createServer((req, res) => {
  const p = path.resolve(root, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" }); res.end(data); });
}).listen(4410);

const PORT = 9391;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = path.join(process.env.TEMP || here, "nexa-video-chrome-" + Date.now());
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "--no-first-run", "--window-size=1920,1080", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: "http://localhost:4410/video/compose.html" });

const t0 = Date.now(); let last = "";
for (;;) {
  await sleep(2000);
  const st = await ev("window.status"); const pr = await ev("window.progress");
  const line = `${st} ${pr ? Math.round(pr * 100) + "%" : ""}`;
  if (line !== last) { console.log(line); last = line; }
  if (st === "done" || String(st).startsWith("error")) break;
  if (Date.now() - t0 > 15 * 60_000) { console.log("timeout"); break; }
}
const st = await ev("window.status");
if (st === "done") {
  const kind = await ev("window.kind"), len = await ev("window.out.length");
  const parts = [];
  for (let i = 0; i < len; i += 3 * 1024 * 1024) parts.push(Buffer.from(await ev(`window.chunk(${i}, ${3 * 1024 * 1024})`), "base64"));
  const file = path.join(here, `nexa-tutorial.${kind}`);
  fs.writeFileSync(file, Buffer.concat(parts));
  const poster = await ev("window.poster");
  fs.writeFileSync(path.join(here, "nexa-tutorial-poster.png"), Buffer.from(poster.split(",")[1], "base64"));
  console.log("wrote", path.basename(file), Math.round(len / 1024 / 1024 * 10) / 10, "MB in", Math.round((Date.now() - t0) / 1000), "s; length", await ev("window.seconds"), "s");
} else console.log("failed:", st, errors.slice(0, 3));
chrome.kill(); server.close(); process.exit(0);

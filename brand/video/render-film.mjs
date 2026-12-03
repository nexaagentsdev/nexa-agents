// Renders film.html (picture + synthesized soundtrack) to nexa-film.mp4 with headless Chrome.
// Run from brand/video:  node render-film.mjs            -> full film
//                        node render-film.mjs 1 5 12    -> preview frames at those seconds
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".js": "text/javascript", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const p = path.resolve(root, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" }); res.end(data); });
}).listen(4412);

const PAGE = process.env.FILM || "film"; // film or luxe
const times = process.argv.slice(2);
const PORT = 9393, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-film-" + Date.now())}`, "--no-first-run", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `http://localhost:4412/video/${PAGE}.html${times.length ? "#frames=" + times.join(",") : ""}` });

const t0 = Date.now(); let last = "";
for (;;) {
  await sleep(1500);
  const st = await ev("window.status"), pr = await ev("window.progress");
  const line = `${st} ${pr ? Math.round(pr * 100) + "%" : ""}`; if (line !== last) { console.log(line); last = line; }
  if (st === "done" || st === "frames" || String(st).startsWith("error")) break;
  if (Date.now() - t0 > 20 * 60_000) { console.log("timeout"); break; }
}
const st = await ev("window.status");
if (st === "frames") {
  fs.mkdirSync(path.join(here, "film-frames"), { recursive: true });
  const frames = await ev("window.frames");
  frames.forEach((d, i) => fs.writeFileSync(path.join(here, "film-frames", `${PAGE}-${times[i]}.jpg`), Buffer.from(d.split(",")[1], "base64")));
  console.log("frames:", frames.length);
} else if (st === "done") {
  const len = await ev("window.out.length"), parts = [];
  for (let i = 0; i < len; i += 3 * 1024 * 1024) parts.push(Buffer.from(await ev(`window.chunk(${i}, ${3 * 1024 * 1024})`), "base64"));
  fs.writeFileSync(path.join(here, `nexa-${PAGE}.mp4`), Buffer.concat(parts));
  fs.writeFileSync(path.join(here, `nexa-${PAGE}-poster.png`), Buffer.from((await ev("window.poster")).split(",")[1], "base64"));
  console.log(`wrote nexa-${PAGE}.mp4`, Math.round(len / 1048576 * 10) / 10, "MB in", Math.round((Date.now() - t0) / 1000), "s; audio", await ev("window.audioCodec"), JSON.stringify(await ev("window.levels")));
} else console.log("failed:", st, errors.slice(0, 3));
chrome.kill(); server.close(); process.exit(0);

// Saves a few frames of compose.html as JPG for checking. Run: node frames.mjs 2.4 12 30
import { spawn } from "node:child_process"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "..");
const server = http.createServer((req, res) => { const p = path.resolve(root, "." + decodeURIComponent(new URL(req.url, "http://x").pathname)); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200); res.end(d); }); }).listen(4411);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const PORT = 9392;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP, "nexa-frames-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true })).result?.result?.value;
const times = process.argv.slice(2);
await send("Page.navigate", { url: `http://localhost:4411/video/compose.html#frames=${times.join(",")}` });
for (let i = 0; i < 120; i++) { await sleep(500); const s = await ev("window.status"); if (s === "frames" || String(s).startsWith("error")) break; }
const frames = await ev("window.frames") || [];
frames.forEach((d, i) => fs.writeFileSync(path.join(here, `frame-${times[i]}.jpg`), Buffer.from(d.split(",")[1], "base64")));
console.log("frames:", frames.length, await ev("window.status"));
chrome.kill(); server.close(); process.exit(0);

// Cuts the chrome knot out of its dark background into a transparent logo for the site header.
// Run: node make-logo.mjs  -> ../agents-site/icons/logo-knot.png (192x192)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, "nexa-chrome-knot.png")).toString("base64");
const out = path.resolve(here, "..", "agents-site", "icons", "logo-knot.png");
const page = `<!doctype html><html><body><script>
window.render = async () => {
  const img = new Image(); await new Promise((r) => { img.onload = r; img.src = "data:image/png;base64,${src}"; });
  const S = 192, big = document.createElement("canvas"); big.width = big.height = 768; const b = big.getContext("2d");
  // the knot fills the middle of the source; crop a little of the empty border
  const m = img.width * 0.17; b.drawImage(img, m, m, img.width - 2 * m, img.height - 2 * m, 0, 0, 768, 768);
  const d = b.getImageData(0, 0, 768, 768), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], bl = p[i + 2], lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    const sat = Math.max(r, g, bl) - Math.min(r, g, bl), a = Math.min(1, Math.max(0, (lum - 62) / 46)) * (sat > 60 ? 0.3 : 1);
    p[i + 3] = Math.round(a * 255);
  }
  b.putImageData(d, 0, 0);
  // downscale in steps for a clean small logo
  let cur = big; for (const s of [384, S]) { const c = document.createElement("canvas"); c.width = c.height = s; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(cur, 0, 0, s, s); cur = c; }
  return cur.toDataURL("image/png");
};
</script></body></html>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9411;
const tmp = path.join(process.env.TEMP || here, "nexa-logo.html"); fs.writeFileSync(tmp, page);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || here, "nexa-logo-" + Date.now())}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send("Page.navigate", { url: "file:///" + tmp.split(path.sep).join("/") }); await sleep(1200);
const r = (await send("Runtime.evaluate", { expression: "render()", awaitPromise: true, returnByValue: true })).result?.result?.value;
fs.writeFileSync(out, Buffer.from(r.split(",")[1], "base64")); console.log("wrote", out);
fs.unlinkSync(tmp); chrome.kill(); process.exit(0);

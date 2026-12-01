// Nexa symbol avatars: abstract 3D marks (no letters, no numbers), rendered with three.js.
// Run: node render-symbol.mjs  -> nexa-symbol-*.png and preview-symbol.png
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SIZE = 1000;
const AURORA = { bg: ["#0a1626", "#020409"], glowA: "#2fd396", glowB: "#7c6cf0", grad: ["#34e0a1", "#14b07f", "#7a5cf0"],
  mat: { metalness: 0.05, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.35, iridescenceIOR: 1.4 } };

const CHROME = { bg: ["#0a0f14", "#000000"], glowA: "#3ee6a8", glowB: "#6f8cff", grad: ["#d7fff0", "#bff5e3", "#c9d6ff"],
  mat: { metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 } };

const variants = {
  "nexa-chrome-knot": { ...CHROME, shape: "knot", cam: 14.5, rot: [0.35, 0.2, 0.3] },
  // App icon for phones: the symbol stays inside the safe zone that every icon shape keeps
  "nexa-chrome-knot-maskable": { ...CHROME, shape: "knot", cam: 14.5, rot: [0.35, 0.2, 0.3], fit: 0.6 },
  "nexa-chrome-nexus": { ...CHROME, shape: "nexus", cam: 15, rot: [0.3, -0.45, 0.05] },
  "nexa-chrome-rings": { ...CHROME, shape: "rings", cam: 15.5, rot: [0.615, 0.785, 0] },
  // Three rings locked together: remove one and the others fall apart, like agents that need each other
  "nexa-symbol-rings": { ...AURORA, shape: "rings", cam: 15.5, rot: [0.615, 0.785, 0] },
  // One endless knot: work that keeps flowing
  "nexa-symbol-knot": { ...AURORA, shape: "knot", cam: 14.5, rot: [0.35, 0.2, 0.3] },
  // Three nodes joined in a triangle: the nexus where agents connect
  "nexa-symbol-nexus": { ...AURORA, shape: "nexus", cam: 15, rot: [0.3, -0.45, 0.05] },
  // A twisted aurora ribbon loop
  "nexa-symbol-ribbon": { ...AURORA, shape: "ribbon", cam: 14, rot: [0.45, 0.35, 0.2] },
};

const page = (v) => `<!doctype html><html style="overflow:hidden"><head><meta charset="utf-8">
<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js", "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/" } }</script>
<style>html,body{margin:0;overflow:hidden;background:#000}canvas{display:block}</style></head><body>
<script type="module">
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const V = ${JSON.stringify(v)};
const S = ${SIZE};
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(S, S);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();

const bgc = document.createElement("canvas"); bgc.width = bgc.height = 1024;
const g = bgc.getContext("2d");
const lg = g.createLinearGradient(0, 0, 0, 1024); lg.addColorStop(0, V.bg[0]); lg.addColorStop(1, V.bg[1]); g.fillStyle = lg; g.fillRect(0, 0, 1024, 1024);
const blob = (x, y, r, c, a) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, "transparent"); g.globalAlpha = a; g.fillStyle = rg; g.fillRect(0, 0, 1024, 1024); g.globalAlpha = 1; };
blob(330, 360, 520, V.glowA, 0.4); blob(760, 700, 460, V.glowB, 0.32);
const bgTex = new THREE.CanvasTexture(bgc); bgTex.colorSpace = THREE.SRGBColorSpace;
scene.background = bgTex;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, V.cam);

// ---------- shapes ----------
const cap = (a, b, r) => { const len = a.distanceTo(b); const c = new THREE.CapsuleGeometry(r, len, 32, 96); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); c.applyQuaternion(q); const m = a.clone().add(b).multiplyScalar(0.5); c.translate(m.x, m.y, m.z); return c; };
let geo;
if (V.shape === "rings") {
  // Borromean rings: three ellipses in the three planes
  const ring = () => new THREE.TorusGeometry(1.75, 0.42, 64, 220);
  const a = ring(); a.scale(1.45, 1, 1);
  const b = ring(); b.scale(1.45, 1, 1); b.rotateX(Math.PI / 2); b.rotateY(Math.PI / 2);
  const c = ring(); c.scale(1.45, 1, 1); c.rotateY(Math.PI / 2); c.rotateZ(Math.PI / 2);
  geo = mergeGeometries([a, b, c]);
} else if (V.shape === "knot") {
  geo = new THREE.TorusKnotGeometry(2.0, 0.62, 520, 96, 2, 3);
} else if (V.shape === "nexus") {
  const r = 2.3, pts = [0, 1, 2].map((i) => new THREE.Vector3(Math.cos(Math.PI / 2 + i * 2 * Math.PI / 3) * r, Math.sin(Math.PI / 2 + i * 2 * Math.PI / 3) * r - 0.2, 0));
  const parts = pts.map((p) => { const s = new THREE.SphereGeometry(0.95, 96, 64); s.translate(p.x, p.y, p.z); return s; });
  for (let i = 0; i < 3; i++) parts.push(cap(pts[i], pts[(i + 1) % 3], 0.4));
  geo = mergeGeometries(parts);
} else {
  // Ribbon: a flat band that twists once as it loops (a Möbius-like aurora ring), with real thickness
  const segU = 360, segV = 24, R = 2.3, W = 0.85, T = 0.16;
  const pos = [], idx = [];
  const P = (u, v, side) => { const a = u * Math.PI * 2, tw = a / 2; const off = v * W, th = side * T;
    const nx = Math.cos(tw), nz = Math.sin(tw);
    const rx = (R + off * nx - th * nz), rz = off * nz + th * nx;
    return [rx * Math.cos(a), rx * Math.sin(a), rz]; };
  for (let s = 0; s < 2; s++) for (let i = 0; i <= segU; i++) for (let j = 0; j <= segV; j++) pos.push(...P(i / segU, j / segV - 0.5, s ? 1 : -1));
  const row = segV + 1, layer = (segU + 1) * row;
  for (let s = 0; s < 2; s++) for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) {
    const a = s * layer + i * row + j, b = a + row, c = b + 1, d = a + 1;
    if (s) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
  }
  geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
}
geo.computeBoundingBox();
const bb = geo.boundingBox;
const c0 = new THREE.Color(V.grad[0]), c1 = new THREE.Color(V.grad[1]), c2 = new THREE.Color(V.grad[2]);
const pa = geo.attributes.position, cols = new Float32Array(pa.count * 3), tmp = new THREE.Color();
const span = (bb.max.x - bb.min.x) + (bb.max.y - bb.min.y) * 0.7;
for (let i = 0; i < pa.count; i++) {
  const t = Math.min(1, Math.max(0, ((pa.getX(i) - bb.min.x) + (pa.getY(i) - bb.min.y) * 0.7) / span));
  if (t < 0.5) tmp.copy(c0).lerp(c1, t * 2); else tmp.copy(c1).lerp(c2, (t - 0.5) * 2);
  cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
}
geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
const mat = new THREE.MeshPhysicalMaterial({ ...V.mat, vertexColors: true, side: THREE.DoubleSide });
const mesh = new THREE.Mesh(geo, mat);
mesh.rotation.set(...V.rot);
scene.add(mesh);
// Fit: scale so the symbol fills about sixty percent of the frame
const box = new THREE.Box3().setFromObject(mesh), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
const view = 2 * Math.tan((camera.fov * Math.PI) / 360) * V.cam;
const k = (view * (V.fit || 0.84)) / Math.max(size.x, size.y);
mesh.scale.setScalar(k); mesh.position.sub(ctr.multiplyScalar(k));

const shc = document.createElement("canvas"); shc.width = shc.height = 256; const sg = shc.getContext("2d");
const srg = sg.createRadialGradient(128, 128, 0, 128, 128, 128); srg.addColorStop(0, "rgba(0,0,0,.5)"); srg.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = srg; sg.fillRect(0, 0, 256, 256);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(view * 0.65, view * 0.18), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shc), transparent: true, depthWrite: false }));
shadow.position.set(0, -view * 0.36, -2); shadow.rotation.x = -1.2; scene.add(shadow);

const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 6, 8); scene.add(key);
const rimA = new THREE.PointLight(new THREE.Color(V.glowA), 60, 30); rimA.position.set(-6, -2, 3); scene.add(rimA);
const rimB = new THREE.PointLight(new THREE.Color(V.glowB), 60, 30); rimB.position.set(6, 3, -2); scene.add(rimB);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
renderer.render(scene, camera);
requestAnimationFrame(() => { renderer.render(scene, camera); window.done = true; });
</script></body></html>`;

const PORT = 9384;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = path.join(process.env.TEMP || here, "nexa-sym-chrome-" + Date.now());
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "--no-first-run", "--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: SIZE, height: SIZE, deviceScaleFactor: 1, mobile: false });
const tmpFile = path.join(process.env.TEMP || here, "nexa-symbol.html");
const only = process.argv[2];
for (const [name, v] of Object.entries(variants)) {
  if (only && !name.includes(only)) continue;
  fs.writeFileSync(tmpFile, page(v));
  await send("Page.navigate", { url: "file:///" + tmpFile.split(path.sep).join("/") });
  let ok = false;
  for (let i = 0; i < 160; i++) { await sleep(250); const r = await send("Runtime.evaluate", { expression: "window.done === true", returnByValue: true }); if (r.result?.result?.value) { ok = true; break; } }
  if (!ok) { console.log("timeout", name, errors.slice(-2)); continue; }
  await sleep(300);
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: SIZE, height: SIZE, scale: 1 } });
  fs.writeFileSync(path.join(here, name + ".png"), Buffer.from(r.result.data, "base64"));
  console.log("wrote", name + ".png");
}
const names = (only ? Object.keys(variants).filter((n) => n.includes(only)) : Object.keys(variants)).filter((n) => fs.existsSync(path.join(here, n + ".png")));
const sheet = `<!doctype html><html><head><style>
  body{margin:0;background:#000;font:600 20px Arial,sans-serif;color:#e7e9ea;padding:32px;display:grid;grid-template-columns:repeat(${names.length},1fr);gap:28px}
  .c{display:flex;flex-direction:column;align-items:center;gap:12px}
  .x{width:250px;height:250px;border-radius:50%;box-shadow:0 0 0 1px #2f3336}
  .g{width:170px;height:170px;border-radius:12px;border:1px solid #30363d}
  .row{display:flex;gap:12px;align-items:center}.row img{border-radius:50%}
  small{color:#71767b;font-weight:500;font-size:15px}
</style></head><body>${names.map((n, i) => `<div class="c"><div>${"ABCD"[i]}</div><img class="x" src="${n}.png"><small>X</small><img class="g" src="${n}.png"><small>GitHub</small><div class="row"><img src="${n}.png" width="48" height="48"><img src="${n}.png" width="32" height="32"></div></div>`).join("")}</body></html>`;
const sheetFile = path.join(here, only ? `preview-${only}.html` : "preview-symbol.html");
fs.writeFileSync(sheetFile, sheet);
await send("Emulation.setDeviceMetricsOverride", { width: 1240, height: 700, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: "file:///" + sheetFile.split(path.sep).join("/") });
await sleep(1000);
const r = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync(path.join(here, only ? `preview-${only}.png` : "preview-symbol.png"), Buffer.from(r.result.data, "base64"));
fs.unlinkSync(sheetFile);
console.log("wrote preview-symbol.png", errors.length ? "errors: " + errors.slice(0, 2).join(" | ") : "");
chrome.kill(); process.exit(0);

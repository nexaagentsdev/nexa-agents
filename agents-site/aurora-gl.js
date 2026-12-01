// Nexa Aurora (WebGL): flowing northern lights drawn on the GPU.
// Renders at a reduced resolution (the light is soft, so it upscales cleanly) to stay smooth on phones.
// Falls back to the CSS aurora when WebGL is missing; draws one still frame for reduced-motion users.
(() => {
  "use strict";
  const host = document.querySelector(".aurora");
  if (!host) return;

  const canvas = document.createElement("canvas");
  canvas.className = "aurora-gl";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power", premultipliedAlpha: false });
  if (!gl) return; // keep the CSS aurora

  const phone = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const OCTAVES = phone ? 4 : 5;

  const vert = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const frag = `
precision mediump float;
uniform vec2 u_res; uniform float u_time; uniform float u_scroll; uniform vec2 u_mouse; uniform float u_spot; uniform float u_light; uniform float u_gain;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < ${OCTAVES}; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  float asp = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = u_time * 0.045;
  float s = u_scroll;

  // Domain warping gives the slow, liquid swirl
  vec2 q = vec2(fbm(p * 1.1 + vec2(0.0, t)), fbm(p * 1.1 + vec2(5.2, -t)));
  vec2 r = vec2(fbm(p * 1.5 + 2.0 * q + vec2(1.7, 9.2) + t * 1.3), fbm(p * 1.5 + 2.0 * q + vec2(8.3, 2.8) - t));
  float n = fbm(p * 1.3 + 2.4 * r);

  // Main curtain: a wavy band that hangs down, with fine vertical rays; it rises as you scroll
  float wave = 0.66 + 0.11 * sin(p.x * 1.5 + t * 5.0 + n * 3.2) + 0.06 * sin(p.x * 3.4 - t * 3.7) + s * 0.22;
  float d = uv.y - wave;
  float band = exp(-d * d * (d < 0.0 ? 9.0 : 70.0));
  float rays = 0.55 + 0.45 * sin(p.x * 46.0 + n * 14.0 + t * 7.0);
  float curtain = band * rays;

  // Second, softer curtain lower on the screen
  float wave2 = 0.34 + 0.09 * sin(p.x * 2.1 - t * 4.4 + n * 2.4) + s * 0.30;
  float d2 = uv.y - wave2;
  float band2 = exp(-d2 * d2 * (d2 < 0.0 ? 14.0 : 90.0)) * (0.6 + 0.4 * sin(p.x * 30.0 - n * 9.0 + t * 5.0)) * 0.55;

  // Natural aurora palette: oxygen green below, a thin violet fringe above, cool teal in between
  vec3 emerald = vec3(0.12, 0.86, 0.52), mint = vec3(0.33, 0.95, 0.72), teal = vec3(0.10, 0.62, 0.62), violet = vec3(0.45, 0.33, 0.85);
  vec3 c1 = mix(emerald, mint, smoothstep(0.2, 0.9, uv.x + n * 0.5 - s * 0.4));
  c1 = mix(c1, teal, smoothstep(0.55, 1.0, n + s * 0.3) * 0.5);
  c1 = mix(c1, violet, smoothstep(0.02, 0.16, d) * 0.85); // the fringe at the top of the curtain
  vec3 c2 = mix(teal, emerald, smoothstep(0.1, 0.9, uv.x - n * 0.35 + s * 0.4));
  c2 = mix(c2, violet, smoothstep(0.02, 0.14, d2) * 0.6);

  vec3 col = c1 * curtain * 1.15 + c2 * band2;
  // Ambient pools of light
  col += violet * 0.14 * smoothstep(0.95, 0.0, length((uv - vec2(0.15, 1.05)) * vec2(asp * 0.7, 1.0))) * (0.55 + 0.45 * n);
  col += emerald * 0.12 * smoothstep(0.85, 0.0, length((uv - vec2(0.88, 0.7 - s * 0.3)) * vec2(asp * 0.7, 1.0)));
  col += teal * 0.10 * smoothstep(0.75, 0.0, length((uv - vec2(0.45, -0.05 + s * 0.4)) * vec2(asp * 0.7, 1.0)));
  // Light that follows the cursor
  col += mint * 0.13 * u_spot * smoothstep(0.38, 0.0, length((uv - u_mouse) * vec2(asp, 1.0)));

  vec3 dark = vec3(0.016, 0.024, 0.035); // night sky
  vec3 light = vec3(0.961, 0.965, 0.98);
  col *= u_gain;
  vec3 outDark = dark + col;
  float k = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  vec3 outLight = mix(light, mix(light, col / max(k, 0.001), 0.5), k * 0.55);
  vec3 outc = mix(outDark, outLight, u_light);
  outc += (hash(gl_FragCoord.xy + t) - 0.5) / 180.0; // dithering: no colour banding
  gl_FragColor = vec4(outc, 1.0);
}`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn("[aurora]", gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }
  const vs = compile(gl.VERTEX_SHADER, vert), fs = compile(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("[aurora] link failed"); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U("u_res"), uTime = U("u_time"), uScroll = U("u_scroll"), uMouse = U("u_mouse"), uSpot = U("u_spot"), uLight = U("u_light"), uGain = U("u_gain");

  // Brightness: the page can ask for a calmer aurora behind lots of text (Studio)
  gl.uniform1f(uGain, Math.max(0.2, Math.min(1.2, parseFloat(host.dataset.gain || "0.62"))));
  host.prepend(canvas);
  host.classList.add("gl");

  // Render size: a fraction of the screen, upscaled by CSS (soft light needs few pixels)
  const SCALE = phone ? 0.3 : 0.42;
  function resize() {
    const w = Math.max(64, Math.round(innerWidth * SCALE)), h = Math.max(64, Math.round(innerHeight * SCALE));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uRes, w, h);
  }
  resize();
  addEventListener("resize", () => { resize(); if (reduce) draw(performance.now()); }, { passive: true });

  // Inputs, smoothed so motion always eases
  const scroller = document.querySelector("#scroll");
  let scrollTarget = 0, scrollNow = 0, mx = 0.5, my = 0.6, tx = 0.5, ty = 0.6, spot = 0, spotTarget = 0;
  function readScroll() {
    const el = scroller || document.documentElement;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    scrollTarget = Math.min(1, Math.max(0, (scroller ? el.scrollTop : scrollY) / max));
  }
  (scroller || window).addEventListener("scroll", readScroll, { passive: true });
  readScroll(); scrollNow = scrollTarget;
  if (!phone) {
    addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; spotTarget = 1; }, { passive: true });
    document.addEventListener("pointerleave", () => { spotTarget = 0; });
  }
  const isLight = () => (document.documentElement.dataset.theme === "light" ? 1 : 0);

  const start = performance.now();
  let running = !reduce, raf = 0, last = 0;
  const minFrame = phone ? 1000 / 45 : 0; // phones: cap around 45 fps to save battery
  function draw(now) {
    scrollNow += (scrollTarget - scrollNow) * 0.06;
    mx += (tx - mx) * 0.08; my += (ty - my) * 0.08; spot += (spotTarget - spot) * 0.05;
    gl.uniform1f(uTime, reduce ? 12.0 : (now - start) / 1000);
    gl.uniform1f(uScroll, scrollNow);
    gl.uniform2f(uMouse, mx, my);
    gl.uniform1f(uSpot, spot);
    gl.uniform1f(uLight, isLight());
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (now - last < minFrame) return;
    last = now;
    draw(now);
  }
  if (running) raf = requestAnimationFrame(loop); else draw(performance.now());
  if (reduce) (scroller || window).addEventListener("scroll", () => draw(performance.now()), { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (running && !raf) raf = requestAnimationFrame(loop);
  });
  new MutationObserver(() => { if (!running) draw(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); host.classList.remove("gl"); canvas.remove(); });
})();

// Scroll sensations for the landing page: word-by-word headlines, staggered reveals,
// velocity skew, hero parallax, a progress line and 3D tilt on agent tiles.
// One animation frame loop that only runs while the page is moving.
(() => {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const phone = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const root = document.documentElement;
  const hero = document.querySelector(".hero");

  // Progress line
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  document.body.appendChild(bar);

  // Stagger items that reveal together
  const groups = new Map();
  document.querySelectorAll(".reveal").forEach((el) => {
    const i = groups.get(el.parentElement) || 0;
    el.style.setProperty("--d", Math.min(i, 6) * 90 + "ms");
    groups.set(el.parentElement, i + 1);
  });

  // Phones: start reveals before they reach the screen so animations never pile up mid-scroll
  if (phone) {
    const early = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); early.unobserve(e.target); } }), { rootMargin: "0px 0px 35% 0px" });
    document.querySelectorAll(".reveal").forEach((el) => early.observe(el));
  }

  // Headlines: split into words (styled pieces like the gradient words stay whole)
  function split(h) {
    let i = 0;
    for (const node of [...h.childNodes]) {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of node.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
          const w = document.createElement("span"); w.className = "w";
          const wi = document.createElement("span"); wi.className = "wi"; wi.style.setProperty("--i", i++); wi.textContent = part;
          w.appendChild(wi); frag.appendChild(w);
        }
        h.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        const w = document.createElement("span"); w.className = "w";
        const wi = document.createElement("span"); wi.className = "wi"; wi.style.setProperty("--i", i++);
        h.replaceChild(w, node); wi.appendChild(node); w.appendChild(wi);
      }
    }
    h.classList.add("split");
  }
  const heads = document.querySelectorAll(".hero h1, .sec-head h2, .center-head h2, .final h2, .trust h2");
  heads.forEach(split);
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.2 });
  heads.forEach((h) => io.observe(h));

  // Elements that lean with the scroll speed
  const skewEls = [...document.querySelectorAll(".bento, .promise, .flow, .marquee, .tabs, .trust-list")];
  skewEls.forEach((el) => el.classList.add("vskew"));
  // Only elements near the screen get the skew (setting it on the page root would restyle everything each frame)
  const visible = new Set();
  const vio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) visible.add(e.target); else { visible.delete(e.target); e.target.style.transform = ""; } }), { rootMargin: "20% 0px" });
  skewEls.forEach((el) => vio.observe(el));

  // Scroll loop
  let lastY = scrollY, vel = 0, raf = 0, idle = 0, lastSkew = "";
  const maxSkew = phone ? 2.2 : 4;
  function tick() {
    const y = scrollY;
    vel += ((y - lastY) - vel) * 0.18;
    lastY = y;
    const skew = Math.max(-maxSkew, Math.min(maxSkew, vel * (phone ? 0.05 : 0.08)));
    const s = skew.toFixed(2) + "deg";
    if (s !== lastSkew) { for (const el of visible) el.style.transform = `skewY(${s})`; lastSkew = s; }
    const max = Math.max(1, root.scrollHeight - innerHeight);
    bar.style.setProperty("--p", (y / max).toFixed(4));
    if (hero) hero.style.setProperty("--hp", Math.min(1, Math.max(0, y / (hero.offsetHeight * 0.9))).toFixed(4));
    if (Math.abs(vel) < 0.05) { if (++idle > 20) { raf = 0; for (const el of visible) el.style.transform = ""; lastSkew = ""; return; } } else idle = 0;
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf) { idle = 0; raf = requestAnimationFrame(tick); } };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake, { passive: true });
  wake();

  // 3D tilt on agent tiles (computers only)
  if (!phone) {
    document.querySelectorAll(".tile").forEach((tile) => {
      tile.addEventListener("pointermove", (e) => {
        if (!tile.classList.contains("in")) return;
        const r = tile.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tile.classList.add("tilting");
        tile.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 9).toFixed(2)}deg) rotateY(${((px - 0.5) * 11).toFixed(2)}deg) translateY(-6px)`;
      });
      tile.addEventListener("pointerleave", () => { tile.classList.remove("tilting"); tile.style.transform = ""; });
    });
  }
})();

// Close the phone menu when the page scrolls or a link is chosen
(() => {
  const header = document.getElementById("top");
  if (!header) return;
  let y0 = 0;
  addEventListener("scroll", () => {
    if (!header.classList.contains("open")) { y0 = scrollY; return; }
    if (Math.abs(scrollY - y0) > 40) header.classList.remove("open");
  }, { passive: true });
})();

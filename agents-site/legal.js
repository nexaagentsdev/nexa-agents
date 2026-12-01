// Reading rail + reveal-on-scroll for legal pages.
(() => {
  document.documentElement.classList.add("js");
  const rail = document.createElement("div"); rail.className = "rail"; document.body.prepend(rail);
  const els = document.querySelectorAll("main h2:not(.summary h2), main > p:not(.meta), main > ul");
  els.forEach((e) => e.classList.add("rv"));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((e) => io.observe(e));
  let t = 0;
  const upd = () => { t = 0; const h = document.documentElement.scrollHeight - innerHeight; rail.style.setProperty("--read", h > 0 ? Math.min(1, scrollY / h).toFixed(3) : 1); };
  addEventListener("scroll", () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true }); upd();
})();

// Landing hero: a live company lookup with real figures from /api/snapshot and /api/earnings. No account needed.
(function () {
  const root = document.getElementById("liveDemo"); if (!root) return;
  const $ = (s) => root.querySelector(s), out = $("#ldOut"), input = $("#ldInput"), ask = $("#ldAsk");
  const TICKER = /^[A-Z][A-Z0-9.\-]{0,9}$/, cache = new Map();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (v, sign) => (typeof v === "number" ? (sign && v > 0 ? "+" : "") + v.toFixed(1) + "%" : "—");
  const date = (d) => { try { return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); } catch { return d; } };
  async function load(sym) {
    if (cache.has(sym)) return cache.get(sym);
    const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [s, e] = await Promise.all([get("/api/snapshot?symbol=" + encodeURIComponent(sym)), get("/api/earnings?symbols=" + encodeURIComponent(sym))]);
    const data = { snap: s && s.snapshot, earn: e && Array.isArray(e.earnings) ? e.earnings[0] : null };
    if (data.snap || data.earn) cache.set(sym, data);
    return data;
  }
  function render(sym, d) {
    if (!d.snap && !d.earn) { out.innerHTML = `<p class="ld-msg">No figures found for ${esc(sym)}. Try a US ticker like NVDA or AAPL.</p>`; return; }
    const M = (d.snap && d.snap.metrics) || {};
    const stat = (label, v, cls = "") => `<div class="ld-stat"><span>${label}</span><b class="${cls}">${v}</b></div>`;
    const tone = (v) => (typeof v === "number" ? (v >= 0 ? "up" : "down") : "");
    const q = d.earn && d.earn.history && d.earn.history[0];
    const beat = q && typeof q.actual === "number" && typeof q.estimate === "number" ? q.actual >= q.estimate : null;
    const next = d.earn && d.earn.next;
    const peers = d.snap && d.snap.peers && d.snap.peers.length ? d.snap.peers.map((p) => esc(p.symbol)).join(", ") : "";
    out.innerHTML = `<div class="ld-top"><b class="ld-sym">${esc(sym)}</b>${next ? `<span class="ld-next">Next report ${esc(date(next.date))}${next.hour ? ", " + esc(next.hour) : ""}</span>` : ""}</div>
      <div class="ld-grid">${stat("Revenue growth, 12 months", pct(M.revenueGrowthTTMYoy, true), tone(M.revenueGrowthTTMYoy))}${stat("Net margin", pct(M.netProfitMarginTTM))}${stat("P/E, 12 months", typeof M.peTTM === "number" ? M.peTTM.toFixed(1) : "—")}${stat("Price, 52 weeks", pct(M["52WeekPriceReturnDaily"], true), tone(M["52WeekPriceReturnDaily"]))}</div>
      ${q ? `<div class="ld-q"><span>Last quarter EPS</span><b>${q.actual.toFixed(2)} vs ${q.estimate.toFixed(2)} est.</b>${beat === null ? "" : `<em class="${beat ? "up" : "down"}">${beat ? "Beat" : "Miss"}${typeof q.surprisePct === "number" ? " " + (q.surprisePct >= 0 ? "+" : "") + q.surprisePct.toFixed(1) + "%" : ""}</em>`}</div>` : ""}
      ${peers ? `<div class="ld-peers">Peers: ${peers}</div>` : ""}`;
  }
  let token = 0;
  async function show(raw) {
    const sym = String(raw || "").trim().toUpperCase();
    if (!TICKER.test(sym)) { out.innerHTML = `<p class="ld-msg">Type a US ticker, like NVDA.</p>`; return; }
    input.value = sym; ask.href = "/agents.html?agent=scout&q=" + encodeURIComponent("Show me " + sym + " fundamentals"); ask.querySelector("span").textContent = "Ask Scout about " + sym;
    root.querySelectorAll(".ld-chip").forEach((c) => c.classList.toggle("on", c.dataset.sym === sym));
    const my = ++token; out.classList.add("loading");
    const d = await load(sym); if (my !== token) return;
    out.classList.remove("loading"); render(sym, d);
  }
  $("#ldForm").addEventListener("submit", (e) => { e.preventDefault(); show(input.value); });
  root.addEventListener("click", (e) => { const c = e.target.closest(".ld-chip"); if (c) show(c.dataset.sym); });
  // Load the first company only when the hero is close to view.
  const start = () => show("NVDA");
  if ("IntersectionObserver" in window) { const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "200px" }); io.observe(root); } else start();
})();

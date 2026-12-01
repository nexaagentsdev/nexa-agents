// Agent Console — reads and updates the same browser storage as Nexa Studio,
// so every chat, task, saved item and pause shows up here (and syncs live between tabs).
(() => {
  "use strict";
  const STUDIO_KEY = "nexa-studio-v1";
  const SETTINGS_KEY = "nexa-console-settings";

  const BUILTIN = {
    scout: { name: "Scout", tag: "Research agent", icon: "scout", color: "#4cc3d4", svg: "scout", grad: "linear-gradient(135deg,#4cc3d4,#1b6e85)" },
    quill: { name: "Quill", tag: "Writing agent", icon: "quill", color: "#f2b45a", svg: "quill", grad: "linear-gradient(135deg,#f2b45a,#b36a28)" },
    atlas: { name: "Atlas", tag: "Operations agent", icon: "atlas", color: "#46e3a6", svg: "atlas", grad: "linear-gradient(135deg,#46e3a6,#138a66)" },
    sage: { name: "Sage", tag: "Analyst agent", icon: "sage", color: "#93b6dc", svg: "sage", grad: "linear-gradient(135deg,#93b6dc,#456b98)" },
    echo: { name: "Echo", tag: "Support agent", icon: "echo", color: "#a191f2", svg: "echo", grad: "linear-gradient(135deg,#a191f2,#5a49b5)" },
    nova: { name: "Nova", tag: "Creative agent", icon: "nova", color: "#e597ad", svg: "nova", grad: "linear-gradient(135deg,#e597ad,#9a4a66)" },
  };
  // Built-in agents plus the ones created in Studio's Agent Builder.
  let AGENTS = { ...BUILTIN }, IDS = Object.keys(AGENTS);
  const clean = (s) => String(s || "").replace(/[<>&"']/g, "").trim();
  function refreshAgents(S) {
    AGENTS = { ...BUILTIN };
    for (const c of Array.isArray(S.custom) ? S.custom : []) {
      if (!c || !c.id) continue;
      AGENTS[c.id] = { name: clean(c.name) || "Custom agent", tag: clean(c.tag) || "Custom agent", icon: "sparkle", svg: /^[a-z-]{2,12}$/.test(c.icon || "") ? c.icon : "sparkle", grad: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#46e3a6", color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#46e3a6", custom: true, skill: c.skill };
    }
    IDS = Object.keys(AGENTS);
  }
  const ACTIVE_WINDOW = 15 * 60 * 1000;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plain = (s) => String(s || "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^>\s?/gm, "");
  const firstLine = (s) => (plain(s).split("\n").find((l) => l.trim()) || "").replace(/:$/, "");
  const clip = (s, n = 70) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const now = () => Date.now();

  // ---------- Storage ----------
  function readStudio() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(STUDIO_KEY) || "{}") || {}; } catch {}
    s.chats = s.chats || {}; s.history = Array.isArray(s.history) ? s.history : []; s.saved = s.saved || []; s.tasks = s.tasks || []; s.paused = s.paused || {};
    return s;
  }
  // Read fresh, change, write back: never clobber what Studio wrote in another tab.
  function mutate(fn) {
    const s = readStudio(); fn(s);
    try { localStorage.setItem(STUDIO_KEY, JSON.stringify(s)); } catch { toast("Could not save. Storage is blocked in this browser."); }
    render();
  }
  function readSettings() { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; } catch { return {}; } }
  function writeSettings(v) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(v)); } catch {} }

  // ---------- Derived data ----------
  function compute() {
    const S = readStudio();
    refreshAgents(S);
    const agents = IDS.map((id) => {
      const msgs = [...S.history.filter((h) => h.agent === id).flatMap((h) => h.msgs || []), ...(S.chats[id] || [])];
      const replies = msgs.filter((m) => m.role === "bot");
      const asks = msgs.filter((m) => m.role === "user");
      const last = msgs.reduce((a, m) => Math.max(a, m.ts || 0), 0);
      const paused = !!S.paused[id];
      const status = paused ? "paused" : last && now() - last < ACTIVE_WINDOW ? "running" : "idle";
      return {
        id, ...AGENTS[id], msgs, replies: replies.length, asks: asks.length, last, status, paused,
        saved: S.saved.filter((x) => x.agent === id), tasks: S.tasks.filter((t) => t.agent === id),
        prompts: asks.slice(-5).reverse(),
      };
    });
    const events = [];
    for (const a of agents) for (const m of a.msgs) {
      events.push(m.role === "user"
        ? { ts: m.ts, agent: a.id, kind: "ask", html: `You asked <b>${esc(a.name)}</b>: “${esc(clip(m.text.replace(/\s+/g, " "), 80))}”` }
        : { ts: m.ts, agent: a.id, kind: "reply", html: `<b>${esc(a.name)}</b> replied: ${esc(clip(firstLine(m.text), 80))}` });
    }
    for (const s of S.saved) events.push({ ts: s.ts, agent: s.agent, kind: "save", html: `Saved “${esc(clip(s.title || firstLine(s.text), 60))}” to the workspace` });
    for (const t of S.tasks) {
      const who = AGENTS[t.agent] ? `<b>${AGENTS[t.agent].name}</b> added a task` : "You added a task";
      if (t.ts) events.push({ ts: t.ts, agent: t.agent, kind: "task", html: `${who}: ${esc(clip(t.text, 70))}` });
      if (t.done && t.doneAt) events.push({ ts: t.doneAt, agent: t.agent, kind: "done", html: `Task done: ${esc(clip(t.text, 70))}` });
    }
    events.sort((a, b) => b.ts - a.ts);
    return { S, agents, events };
  }

  // ---------- Helpers ----------
  const KIND_COLOR = { ask: "var(--accent)", reply: "var(--green)", save: "var(--yellow)", task: "var(--accent-2)", done: "var(--green)" };
  const icon = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const avatar = (a, size = 34) => a.svg
    ? `<div class="avatar av-svg" style="background:${a.grad};width:${size}px;height:${size}px">${icon(a.svg)}</div>`
    : `<div class="avatar" style="background:${a.color};width:${size}px;height:${size}px;font-size:${Math.round(size / 2)}px">${a.icon}</div>`;
  const STATUS_LABEL = { running: "Active", idle: "Idle", paused: "Paused" };
  const badge = (s) => `<span class="badge ${s}">${STATUS_LABEL[s]}</span>`;
  function ago(ts) {
    if (!ts) return "Never";
    const s = Math.max(1, Math.round((now() - ts) / 1000));
    if (s < 60) return "Just now";
    const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
    const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
    const d = Math.round(h / 24); return d === 1 ? "Yesterday" : `${d}d ago`;
  }
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }
  const studioLink = (id) => `../agents.html?agent=${id}`;

  let agentFilter = "all", taskFilter = "all", activityAgent = "all", query = "", openId = null;
  const q = () => query.trim().toLowerCase();

  // ---------- Overview ----------
  function renderStats({ S, agents }) {
    const replies = agents.reduce((s, a) => s + a.replies, 0);
    const asks = agents.reduce((s, a) => s + a.asks, 0);
    const today = new Date().toDateString();
    const repliesToday = agents.reduce((s, a) => s + a.msgs.filter((m) => m.role === "bot" && new Date(m.ts).toDateString() === today).length, 0);
    const used = agents.filter((a) => a.asks).length;
    const done = S.tasks.filter((t) => t.done).length, total = S.tasks.length;
    const cards = [
      ["Agent replies", replies.toLocaleString(), repliesToday ? `+${repliesToday} today` : "None today yet"],
      ["Your messages", asks.toLocaleString(), `Across ${used} of ${IDS.length} agents`],
      ["Tasks done", `${done}<span class="of"> / ${total}</span>`, total ? `${total - done} still open` : "Ask Atlas to plan your week"],
      ["Saved items", S.saved.length.toLocaleString(), "In your Studio workspace"],
    ];
    $("#stats").innerHTML = cards.map(([l, v, d]) => `<div class="stat"><div class="label">${l}</div><div class="value">${v}</div><div class="delta">${d}</div></div>`).join("");
    const pct = total ? (done / total) * 100 : 0;
    $("#progressFill").style.width = pct + "%";
    $("#progressText").textContent = total ? `${done} of ${total} tasks done (${Math.round(pct)}%)` : "No tasks yet";
    $("#onboard").hidden = replies + asks + total + S.saved.length > 0;
  }

  function renderChart({ agents }) {
    const days = 14, buckets = Array(days).fill(0), labels = [];
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (days - 1));
    for (let i = 0; i < days; i++) { const d = new Date(start); d.setDate(start.getDate() + i); labels.push(d); }
    for (const a of agents) for (const m of a.msgs) {
      if (m.role !== "bot") continue;
      const i = Math.floor((new Date(m.ts).setHours(0, 0, 0, 0) - start) / 864e5);
      if (i >= 0 && i < days) buckets[i]++;
    }
    const max = Math.max(...buckets, 1), sum = buckets.reduce((a, b) => a + b, 0);
    $("#chartNote").textContent = `${sum} total`;
    $("#chart").innerHTML = buckets.map((v, i) => `<div class="col"><div class="b ${v ? "" : "zero"}" style="height:${v ? Math.max(6, (v / max) * 88) : 2}%" data-v="${v} repl${v === 1 ? "y" : "ies"}"></div><div class="d">${i % 4 === 1 ? labels[i].toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "&nbsp;"}</div></div>`).join("");
  }

  function renderUsage({ agents }) {
    const total = agents.reduce((s, a) => s + a.replies, 0);
    const rows = agents.slice().sort((a, b) => b.replies - a.replies);
    $("#usageList").innerHTML = rows.map((a) => {
      const pct = total ? Math.round((a.replies / total) * 100) : 0;
      return `<button class="usage-row" data-open="${a.id}">${avatar(a, 28)}<div class="usage-main"><div class="usage-top"><b>${a.name}</b><span>${a.replies} · ${pct}%</span></div>
        <div class="usage-bar"><i style="width:${pct}%;background:${a.color}"></i></div></div></button>`;
    }).join("");
  }

  function agentMatches(a) {
    const okQ = !q() || (a.name + " " + a.tag).toLowerCase().includes(q());
    return okQ && (agentFilter === "all" || a.status === agentFilter);
  }

  function renderAgentGrid({ agents }) {
    const list = agents.filter((a) => !q() || (a.name + " " + a.tag).toLowerCase().includes(q()));
    $("#agentGridMini").innerHTML = list.map((a) => `
      <div class="agent-card" data-open="${a.id}">
        <div class="top">${avatar(a)}<div><div class="name">${a.name}${a.custom ? ` <span class="custom-chip">Custom</span>` : ""}</div>${badge(a.status)}</div></div>
        <div class="role">${a.tag}${a.prompts[0] ? ` · last asked “${esc(clip(a.prompts[0].text, 40))}”` : ""}</div>
        <div class="meta"><span>${a.replies} repl${a.replies === 1 ? "y" : "ies"}</span><span>${ago(a.last)}</span></div>
      </div>`).join("") || `<div class="empty">No agents found.</div>`;
  }

  function feedItem(e) {
    const a = AGENTS[e.agent];
    return `<li><span class="dot" style="background:${KIND_COLOR[e.kind]}"></span>
      ${a ? (a.svg ? `<span class="feed-av av-svg" style="background:${a.grad}">${icon(a.svg)}</span>` : `<span class="feed-av" style="background:${a.color}">${a.icon}</span>`) : `<span class="feed-av you">${icon("sparkle")}</span>`}
      <div class="msg">${e.html}</div><span class="time">${ago(e.ts)}</span></li>`;
  }
  const emptyFeed = `<li class="empty-li">No activity yet. <a href="../agents.html" class="link">Start a chat in Studio</a></li>`;
  function filterEvents(events) {
    return events.filter((e) => (activityAgent === "all" || e.agent === activityAgent) && (!q() || e.html.replace(/<[^>]+>/g, "").toLowerCase().includes(q())));
  }

  // ---------- Agents view ----------
  function renderTable({ agents }) {
    const list = agents.filter(agentMatches);
    $("#agentTable").innerHTML = list.map((a) => `
      <tr data-open="${a.id}">
        <td><div class="cell-agent">${avatar(a)}<div><span class="name">${a.name}</span>${a.custom ? `<span class="custom-chip">Custom</span>` : ""}<small>${a.tag}</small></div></div></td>
        <td>${badge(a.status)}</td>
        <td>${a.replies}</td>
        <td>${a.asks}</td>
        <td>${a.saved.length}</td>
        <td>${a.tasks.length}</td>
        <td>${ago(a.last)}</td>
        <td><div class="actions">
          <button class="btn sm" data-act="${a.paused ? "resume" : "pause"}" data-id="${a.id}">${a.paused ? "Resume" : "Pause"}</button>
          <a class="btn sm" href="${studioLink(a.id)}" data-stop>Open</a>
        </div></td>
      </tr>`).join("");
    $("#emptyAgents").hidden = list.length > 0;
  }

  // ---------- Tasks view ----------
  function renderTasks({ S }) {
    const list = S.tasks.filter((t) => (taskFilter === "all" || (taskFilter === "done" ? t.done : !t.done)) && (!q() || t.text.toLowerCase().includes(q())));
    $("#taskList").innerHTML = list.map((t) => {
      const a = AGENTS[t.agent];
      return `<li class="task-row ${t.done ? "done" : ""}" data-tid="${t.id}">
        <label><input type="checkbox" ${t.done ? "checked" : ""} /><span class="task-text">${esc(t.text)}</span></label>
        <span class="task-src">${a ? a.name : "You"}</span>
        <span class="time">${t.ts ? ago(t.ts) : ""}</span>
        <button class="task-del" data-del title="Delete" aria-label="Delete task">${icon("x")}</button>
      </li>`;
    }).join("") || `<li class="empty-li">${S.tasks.length ? "No tasks match this filter." : `No tasks yet. Ask <a class="link" href="${studioLink("atlas")}">Atlas</a> to plan your week, or add one above.`}</li>`;
    const done = S.tasks.filter((t) => t.done).length;
    $("#taskFoot").innerHTML = S.tasks.length ? `<span>${done} of ${S.tasks.length} done</span>${done ? `<button class="link-btn" id="clearDone">Clear completed</button>` : ""}` : "";
  }

  // ---------- Drawer ----------
  function renderDrawer(data) {
    const a = data.agents.find((x) => x.id === openId);
    if (!a) return closeDrawer();
    const total = data.agents.reduce((s, x) => s + x.replies, 0);
    $("#dName").textContent = a.name;
    $("#drawerBody").innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">${avatar(a, 44)}<div>${badge(a.status)}<div class="muted" style="margin-top:6px">${a.tag}</div></div></div>
      <div class="kv">
        <div><span>Replies</span><b>${a.replies}</b></div>
        <div><span>Your messages</span><b>${a.asks}</b></div>
        <div><span>Saved items</span><b>${a.saved.length}</b></div>
        <div><span>Tasks created</span><b>${a.tasks.length}</b></div>
        <div><span>Share of replies</span><b>${total ? Math.round((a.replies / total) * 100) : 0}%</b></div>
        <div><span>Last active</span><b>${ago(a.last)}</b></div>
      </div>
      <div class="section-title">Recent requests</div>
      ${a.prompts.length ? `<ul class="prompt-list">${a.prompts.map((p) => `<li><span>${esc(clip(p.text.replace(/\s+/g, " "), 120))}</span><small>${ago(p.ts)}</small></li>`).join("")}</ul>` : `<p class="muted">Nothing asked yet.</p>`}
      <div class="section-title">Saved from ${a.name}</div>
      ${a.saved.length ? `<div class="tags">${a.saved.slice(0, 8).map((s) => `<span class="tag">${esc(clip(s.title || firstLine(s.text), 40))}</span>`).join("")}</div>` : `<p class="muted">No saved items.</p>`}
      <div class="section-title">Actions</div>
      <div class="row-actions wrap">
        <a class="btn primary" href="${studioLink(a.id)}">Open in Studio</a>
        ${a.custom ? `<a class="btn" href="../agents.html?agent=${a.id}&edit=${a.id}">Edit agent</a>` : ""}
        <button class="btn" data-act="${a.paused ? "resume" : "pause"}" data-id="${a.id}">${a.paused ? "Resume" : "Pause"}</button>
        <button class="btn danger-ghost" data-act="clear" data-id="${a.id}" ${a.msgs.length ? "" : "disabled"}>Clear chat history</button>
      </div>`;
  }
  function openDrawer(id) { openId = id; renderDrawer(compute()); $("#drawer").classList.add("open"); $("#overlay").classList.add("show"); }
  function closeDrawer() { openId = null; $("#drawer").classList.remove("open"); if (!$("#sidebar").classList.contains("open")) $("#overlay").classList.remove("show"); }

  // ---------- Render all ----------
  function render() {
    const data = compute();
    renderStats(data); renderChart(data); renderUsage(data); renderAgentGrid(data); renderTable(data); renderTasks(data);
    const ev = filterEvents(data.events);
    $("#feedMini").innerHTML = data.events.filter((e) => !q() || e.html.replace(/<[^>]+>/g, "").toLowerCase().includes(q())).slice(0, 7).map(feedItem).join("") || emptyFeed;
    $("#feedFull").innerHTML = ev.slice(0, 200).map(feedItem).join("") || emptyFeed;
    $("#activityFilters").innerHTML = [`<button class="chip ${activityAgent === "all" ? "active" : ""}" data-afilter="all">All</button>`, ...IDS.map((id) => `<button class="chip ${activityAgent === id ? "active" : ""}" data-afilter="${id}">${AGENTS[id].icon} ${AGENTS[id].name}</button>`)].join("");
    const name = readSettings().name || "Agent Console";
    $("#wsNameLabel").textContent = name;
    const h = new Date().getHours();
    $("#hello").textContent = `${h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"}`;
    if (openId) renderDrawer(data);
  }

  // ---------- Actions ----------
  function act(kind, id) {
    const a = AGENTS[id]; if (!a) return;
    if (kind === "pause") { mutate((s) => { s.paused = { ...s.paused, [id]: true }; }); toast(`${a.name} paused. It will not answer in Studio.`); }
    if (kind === "resume") { mutate((s) => { s.paused = { ...s.paused, [id]: false }; }); toast(`${a.name} resumed`); }
    if (kind === "clear") {
      if (!confirm(`Clear the whole chat history with ${a.name}? This cannot be undone.`)) return;
      mutate((s) => { s.chats[id] = []; s.history = s.history.filter((h) => h.agent !== id); if (s.conv) delete s.conv[id]; }); toast(`${a.name}'s chat history cleared`);
    }
  }

  // ---------- Events ----------
  function go(view) {
    $$(".nav-item[data-view]").forEach((n) => n.classList.toggle("active", n.dataset.view === view));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
    $("#sidebar").classList.remove("open");
    if (!openId) $("#overlay").classList.remove("show");
    if (view === "settings") $("#wsName").value = readSettings().name || "";
    try { localStorage.setItem("nexa-console-view", view); } catch {}
    window.scrollTo({ top: 0 });
  }

  document.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-view]");
    if (nav) { e.preventDefault(); return go(nav.dataset.view); }
    const gt = e.target.closest("[data-goto]");
    if (gt) { e.preventDefault(); return go(gt.dataset.goto); }
    if (e.target.closest("[data-stop]")) return; // plain link inside a clickable row
    const btn = e.target.closest("[data-act]");
    if (btn) { e.stopPropagation(); return act(btn.dataset.act, btn.dataset.id); }
    const open = e.target.closest("[data-open]");
    if (open) return openDrawer(open.dataset.open);
    const chip = e.target.closest("[data-filter]");
    if (chip) { agentFilter = chip.dataset.filter; $$("#agentFilters .chip").forEach((c) => c.classList.toggle("active", c === chip)); return render(); }
    const tchip = e.target.closest("[data-tfilter]");
    if (tchip) { taskFilter = tchip.dataset.tfilter; $$("#taskFilters .chip").forEach((c) => c.classList.toggle("active", c === tchip)); return render(); }
    const achip = e.target.closest("[data-afilter]");
    if (achip) { activityAgent = achip.dataset.afilter; return render(); }
    const del = e.target.closest("[data-del]");
    if (del) { const id = del.closest("[data-tid]").dataset.tid; return mutate((s) => { s.tasks = s.tasks.filter((t) => t.id !== id); }); }
    if (e.target.closest("#clearDone")) return mutate((s) => { s.tasks = s.tasks.filter((t) => !t.done); });
  });

  $("#taskList").addEventListener("change", (e) => {
    const row = e.target.closest("[data-tid]"); if (!row) return;
    const done = e.target.checked;
    mutate((s) => { const t = s.tasks.find((x) => x.id === row.dataset.tid); if (t) { t.done = done; t.doneAt = done ? now() : null; } });
  });
  $("#taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("#taskInput").value.trim(); if (!v) return;
    mutate((s) => { s.tasks.unshift({ id: uid(), text: v, done: false, agent: "you", ts: now() }); });
    $("#taskInput").value = ""; toast("Task added");
  });

  $("#search").addEventListener("input", (e) => { query = e.target.value; render(); });
  $("#closeDrawer").addEventListener("click", closeDrawer);
  $("#overlay").addEventListener("click", () => { closeDrawer(); $("#sidebar").classList.remove("open"); $("#overlay").classList.remove("show"); });
  $("#menuBtn").addEventListener("click", () => { $("#sidebar").classList.add("open"); $("#overlay").classList.add("show"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  $("#saveSettings").addEventListener("click", () => {
    writeSettings({ ...readSettings(), name: $("#wsName").value.trim() });
    render(); toast("Settings saved");
  });
  $("#exportData").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(readStudio(), null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "nexa-studio-backup.json" });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Backup downloaded");
  });
  $("#resetData").addEventListener("click", () => {
    if (!confirm("Delete all chats, tasks and saved items from Nexa Studio? This cannot be undone.")) return;
    try { localStorage.removeItem(STUDIO_KEY); } catch {}
    closeDrawer(); render(); go("overview"); toast("All Studio data deleted");
  });

  // Theme
  function applyTheme(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem("agent-console-theme", t); } catch {} }
  applyTheme("dark"); // dark only

  // Live sync: Studio open in another tab writes to the same storage.
  addEventListener("storage", (e) => { if (e.key === STUDIO_KEY || e.key === SETTINGS_KEY || e.key === null) render(); });
  setInterval(render, 30000); // keep "x minutes ago" and Active/Idle fresh

  // ---------- Init ----------
  render();
  let startView = "overview";
  try { startView = localStorage.getItem("nexa-console-view") || "overview"; } catch {}
  go($("#view-" + startView) ? startView : "overview");
})();

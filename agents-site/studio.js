// Nexa Studio — chat UI, workspace and command menu. Runs fully in the browser.
(() => {
  "use strict";
  const E = window.NexaEngine;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const numWord = (n) => (n >= 0 && n < WORDS.length ? WORDS[n] : "many");

  // ---------- Agents ----------
  const AGENTS = {
    scout: { name: "Scout", tag: "Research agent", icon: "scout", color: "rgba(139,123,255,.22)", svg: "scout", grad: "linear-gradient(135deg,#4cc3d4,#1b6e85)", hello: "I research topics and turn long text into clear key points.",
      sug: [["Research a topic", "Electric bikes for city commuters", "Research electric bikes for city commuters"], ["Summarize your text", "Attach a TXT file or paste it", "How do I share an article or notes with you?"], ["Map a market", "Plant based snacks", "Research the market for plant based snacks"], ["Study competitors", "Project management apps", "Research competitors in project management apps"]],
      cmds: [["/research", "Research brief on a topic", "Research "], ["/summarize", "Paste text to summarize", ""]] },
    quill: { name: "Quill", tag: "Writing agent", icon: "quill", color: "rgba(255,111,181,.22)", svg: "quill", grad: "linear-gradient(135deg,#f2b45a,#b36a28)", hello: "I write tweets, emails, captions and headlines, and I polish your drafts.",
      sug: [["Write a tweet", "About remote work", "Write a tweet about remote work"], ["Draft an email", "Formal, about new pricing", "Write a formal email about our new pricing"], ["Instagram caption", "Tentang kopi susu", "Buatin caption tentang kopi susu"], ["Polish my text", "Cut the filler words", "Polish: i really think this is just very good and we basically should launch it next week"]],
      cmds: [["/tweet", "Tweet options", "Write a tweet about "], ["/email", "Email draft", "Write an email about "], ["/caption", "Social captions", "Write a caption about "], ["/headline", "Headline ideas", "Give me headlines about "], ["/announce", "Launch announcement", "Write an announcement about "], ["/linkedin", "LinkedIn post", "Write a LinkedIn post about "], ["/polish", "Polish a draft", "Polish: "]] },
    atlas: { name: "Atlas", tag: "Operations agent", icon: "atlas", color: "rgba(54,224,200,.22)", svg: "atlas", grad: "linear-gradient(135deg,#46e3a6,#138a66)", hello: "Give me your tasks or a goal and I will turn it into a plan, then add it to your Tasks.",
      sug: [["Plan my week", "Sorted by priority", "Plan my week: finish report, call client urgent, gym, fix website bug, prepare pitch deck"], ["Plan a project", "Launch for a bakery", "Plan a launch for my bakery"], ["Organize chores", "Home and errands", "Organize: groceries, laundry, pay bills, call mom, clean the desk"], ["Plan an event", "Team offsite", "Plan a team offsite"]],
      cmds: [["/week", "Schedule a list of tasks", "Plan my week: "], ["/plan", "Phase plan for a goal", "Plan "]] },
    sage: { name: "Sage", tag: "Analyst agent", icon: "sage", color: "rgba(251,191,36,.2)", svg: "sage", grad: "linear-gradient(135deg,#93b6dc,#456b98)", hello: "Paste data as label and value pairs and I will find the trend, the outliers and what to do next.",
      sug: [["Analyze a CSV file", "Attach it with the paperclip", "How do I send you a CSV file?"], ["How to paste data", "The format I understand", "How should I paste my data?"]],
      cmds: [["/data", "Paste your own data", ""]] },
    echo: { name: "Echo", tag: "Support agent", icon: "echo", color: "rgba(96,165,250,.22)", svg: "echo", grad: "linear-gradient(135deg,#a191f2,#5a49b5)", hello: "Paste a customer message and I will read the mood, set the priority and draft the reply.",
      sug: [["Angry customer", "Charged twice", "This is RIDICULOUS!! I was charged twice for my order and nobody answers my emails!!"], ["Pesan Bahasa Indonesia", "Paket belum sampai", "Halo kak, paket saya belum sampai juga padahal udah lama banget, kenapa ya? Tolong dicek dong"], ["Triage a pile", "Several tickets at once", "My package is late again and I need it for a gift\nI was charged twice this month, please fix this ASAP\nI cannot log in to my account since yesterday\nJust wanted to say I love the new update, thank you!\nWhere can I download my invoice?"], ["Bug report", "App keeps crashing", "Your app keeps crashing every time I open the camera. Please help."]],
      cmds: [["/reply", "Draft a reply", ""], ["/triage", "Paste tickets, one per line", ""]] },
    nova: { name: "Nova", tag: "Creative agent", icon: "nova", color: "rgba(163,230,53,.2)", svg: "nova", grad: "linear-gradient(135deg,#e597ad,#9a4a66)", hello: "I brainstorm names, slogans, campaigns and logo ideas whenever you feel stuck.",
      sug: [["Name my brand", "Coffee subscription", "Name my coffee subscription brand"], ["Campaign ideas", "For a fitness app", "Campaign ideas for a fitness app"], ["Slogans", "For a cozy bakery", "Slogan ideas for a cozy bakery"], ["Design a logo", "Made as a real image", "Design a minimalist logo for a travel app called Wander"]],
      cmds: [["/names", "Name ideas", "Name ideas for "], ["/slogan", "Slogan ideas", "Slogan ideas for "], ["/campaign", "Campaign concepts", "Campaign ideas for "], ["/logo", "Logo concepts", "Logo ideas for "]] },
  };
  // SVG icon from the sprite in agents.html
  function icon(name, cls = "") { return `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`; }
  const avatar = (a, cls = "av") => a.svg
    ? `<span class="${cls} av-svg" style="background:${a.grad || a.color}">${icon(a.svg)}</span>`
    : `<span class="${cls} av-svg" style="background:${a.color}">${icon(iconName(a.icon))}</span>`;
  const BUILTIN_IDS = Object.keys(AGENTS);

  // ---------- State ----------
  const KEY = "nexa-studio-v1";
  const DEFAULT = { agent: "scout", view: "chat", chats: {}, history: [], conv: {}, profile: { about: "" }, saved: [], tasks: [], ws: innerWidth > 1180, wsTab: "saved", paused: {}, custom: [] };
  let state;
  try { state = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { state = { ...DEFAULT }; }
  syncCustom();
  if (!AGENTS[state.agent]) state.agent = "scout";
  // Cloud account state (filled in by initCloud when the server has Supabase configured).
  const Cloud = { cfg: null, sb: null, user: null, status: "off", pushTimer: null, applying: false, token: async () => null };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} onSaved(); };
  const chat = (id = state.agent) => (state.chats[id] = state.chats[id] || []);

  const params = new URLSearchParams(location.search);
  if (AGENTS[params.get("agent")]) { state.agent = params.get("agent"); state.view = "chat"; }
  state.view = "chat";

  let busy = false, stopFlag = false;
  const ATTACH = new Map(); // PDFs and images by message id, in memory only (never stored)
  let pendingAttach = null; // a PDF or image waiting in the composer
  const AI = { on: false, label: "AI" }; // set by checkAI() from the server's /api/health

  // ---------- Markdown ----------
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\bhttps?:\/\/[^\s<"']+[^\s<"'.,;:!?)\]]/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}${u.length > 70 ? "…" : ""}</a>`);
  function md(src) {
    let html = "", list = false, quote = null, para = [], table = null;
    const isSep = (l) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l);
    const flushTable = () => {
      if (!table) return;
      const rows = table.filter((r) => !isSep(r)).map((r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      if (rows.length) html += `<div class="tbl"><table><thead><tr>${rows[0].map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      table = null;
    };
    const flushPara = () => { if (para.length) { html += `<p>${para.map(inline).join("<br>")}</p>`; para = []; } };
    const flushQuote = () => { if (quote) { html += `<blockquote>${quote.map(inline).join("<br>")}</blockquote>`; quote = null; } };
    const closeList = () => { if (list) { html += "</ul>"; list = false; } };
    for (const raw of src.split("\n")) {
      const line = raw.replace(/\s+$/, "");
      if (/^\s*\|.*\|$/.test(line)) { flushPara(); flushQuote(); closeList(); (table = table || []).push(line); continue; }
      flushTable();
      if (/^>/.test(line)) { flushPara(); closeList(); (quote = quote || []).push(line.replace(/^>\s?/, "")); continue; }
      flushQuote();
      if (/^\s*- /.test(line)) { flushPara(); if (!list) { html += "<ul>"; list = true; } html += `<li>${inline(line.replace(/^\s*- /, ""))}</li>`; continue; }
      if (list && /^\s{2,}\S/.test(line)) { html = html.replace(/<\/li>$/, `<br><span style="color:var(--muted)">${inline(line.trim())}</span></li>`); continue; }
      closeList();
      if (!line.trim()) { flushPara(); continue; }
      if (/^\*\*[^*]+\*\*:?$/.test(line.trim())) { flushPara(); html += `<div class="h">${inline(line.trim().replace(/^\*\*|\*\*:?$/g, ""))}</div>`; continue; }
      para.push(line);
    }
    flushPara(); flushQuote(); closeList(); flushTable();
    return html;
  }
  const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^>\s?/gm, "");
  // The AI ends replies with hidden lines: [[next: a | b | c]] and sometimes [[remember: ...]].
  const META_LINE = /^[ \t]*\[\[(next|remember):.*$/gim; // the whole line, also when the model writes several blocks on it
  const hideMeta = (t) => t.replace(META_LINE, "").replace(/\[\[[^\]\n]*$/, "").replace(/\n{3,}/g, "\n\n").trimEnd();
  function parseReplyMeta(raw) {
    const next = [];
    // Tolerates sloppy output such as "[[next: a, [[next: b, [[next: c" on one line
    for (const m of raw.matchAll(/^[ \t]*\[\[next:(.*)$/gim)) for (const q of m[1].split(/\||\[\[next:|\]\]/i)) { const s = q.trim().replace(/[,;]+$/, "").trim().replace(/^["']|["']$/g, ""); if (s && s.length <= 90 && !next.includes(s)) next.push(s); }
    const rm = raw.match(/\[\[remember:\s*([^\]\n]+)\]\]/i);
    const remember = rm ? rm[1].trim().replace(/^["']|["']$/g, "").slice(0, 160) : null;
    return { text: hideMeta(raw).trim(), next: next.slice(0, 3), remember };
  }
  // Images Nova made: only our storage or inline JPEG/PNG data are shown
  const safeImg = (u) => typeof u === "string" && (/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/nexa-images\//i.test(u) || /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(u));
  function genImgHtml(list) {
    const ok = (list || []).filter((x) => x && safeImg(x.url)).slice(0, 4);
    if (!ok.length) return "";
    return `<div class="gen-imgs">${ok.map((x) => `<figure class="gen-img"><img src="${x.url}" alt="${esc((x.prompt || "Image made by Nova").slice(0, 140))}" loading="lazy"><figcaption><button class="act" data-imgdl="${esc(x.url)}">${icon("download")}<span>Download</span></button><a class="act" href="${esc(x.url)}" target="_blank" rel="noopener">${icon("image")}<span>Open full size</span></a></figcaption></figure>`).join("")}</div>`;
  }
  async function downloadImage(u) {
    try {
      const blob = await (await fetch(u)).blob();
      const href = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href, download: "nexa-nova-image.jpg" });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 1500);
    } catch { window.open(u, "_blank", "noopener"); }
  }
  const aboutHas = (fact) => { const a = ((state.profile && state.profile.about) || "").toLowerCase(); return !!a && a.includes(fact.toLowerCase().slice(0, 40)); };
  const chartHtml = (data) => {
    if (!data || !data.length) return "";
    const max = Math.max(...data.map((d) => d.value), 1);
    const top = data.findIndex((d) => d.value === max);
    return `<div class="chart">${data.map((d, i) => `<div class="col"><div class="bar-v ${i === top ? "top" : ""}" style="height:${Math.max(4, (d.value / max) * 100)}%;animation-delay:${i * 60}ms" title="${esc(d.label)}"></div><div class="lb">${esc(d.label)}</div></div>`).join("")}</div>`;
  };
  function when(ts) {
    const d = Date.now() - ts;
    if (d < 60e3) return "just now";
    if (d < 3600e3) return "a few minutes ago";
    if (new Date(ts).toDateString() === new Date().toDateString()) return "earlier today";
    if (d < 2 * 864e5) return "yesterday";
    return "a while ago";
  }

  // ---------- Toast ----------
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2000); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch {} ta.remove(); }
    toast("Copied to clipboard");
  }
  // Publishes a finished report as a read-only page at /r/<code> and hands the link to the user.
  async function shareReport(m, btn) {
    const handOver = async (url) => {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: reportTitle(m.text), url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
      await copy(url); toast("Link copied. Anyone with it can read this report");
    };
    if (m.shared) return handOver(location.origin + "/r/" + m.shared);
    if (btn.disabled) return;
    btn.disabled = true; const label = btn.querySelector("span"); if (label) label.textContent = "Sharing";
    try {
      const token = await Cloud.token();
      const r = await fetch("/api/report-share", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text: hideMeta(m.text), goal: (m.task && m.task.goal) || "", mode: (m.task && m.task.mode) || "task", agent: AGENTS[state.agent].name, sources: (m.task && m.task.sources) || [] }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.code) throw new Error(j.error || "Could not share this report right now.");
      m.shared = j.code; save();
      if (label) label.textContent = "Copy link";
      await handOver(location.origin + "/r/" + j.code);
    } catch (e) {
      if (label) label.textContent = "Share";
      toast(e.message || "Could not share this report right now.");
    } finally { btn.disabled = false; }
  }
  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- Sidebar ----------
  function navItem(id, a) {
    return `<button class="agent-item ${state.view === "chat" && state.agent === id ? "active" : ""}" data-agent="${id}">
        ${avatar(a)}<span class="meta"><span class="nm">${esc(a.name)}<i class="dot ${isPaused(id) ? "paused" : ""}"></i>${a.custom ? `<span class="custom-tag">Custom</span>` : ""}</span><span class="tg">${isPaused(id) ? "Paused" : esc(a.tag)}</span></span>
        ${a.custom ? `<span class="edit" data-edit="${id}" title="Edit agent">${icon("edit")}</span>` : ""}
      </button>`;
  }
  function renderNav() {
    const builtins = BUILTIN_IDS.map((id) => navItem(id, AGENTS[id])).join("");
    const mine = state.custom.map((c) => navItem(c.id, AGENTS[c.id])).join("");
    $("#agentNav").innerHTML = builtins +
      `<div class="side-label mine">My agents</div>${mine}<button class="new-agent" id="newAgentBtn"><span class="plus">${icon("plus")}</span>Create an agent</button>`;
  }

  function renderBar() {
    const a = AGENTS[state.agent];
    const paused = isPaused(state.agent);
    $("#barTitle").innerHTML = `${avatar(a)}<div style="min-width:0"><h2>${esc(a.name)}</h2><p>${esc(a.tag)} · ${paused ? "paused" : AI.on ? `online · ${AI.label}` : "offline brain"}</p></div>` +
      (a.custom ? `<button class="icon-btn bar-edit" data-edit="${state.agent}" title="Edit agent">${icon("edit")}<span class="hide-mobile">Edit</span></button><button class="icon-btn bar-edit" data-share="${state.agent}" title="Share agent">${icon("share")}<span class="hide-mobile">Share</span></button>` : "");
    $("#pausedBar").hidden = !paused;
    if (paused) $("#pausedBar").innerHTML = `<span>${icon("pause")}${esc(a.name)} is paused from the dashboard.</span><button type="button" id="resumeBtn">Resume</button>`;
    $("#composer").classList.toggle("off", paused);
  }

  function setView(view, agent) {
    stopSpeaking();
    if (agent) state.agent = agent;
    state.view = view;
    $("#chatView").hidden = view !== "chat";
    $("#app").classList.remove("side-open");
    renderNav(); renderBar();
    renderThread(); syncTaskUI(); if (innerWidth > 820) $("#input").focus();
    save();
  }

  // ---------- Chat thread ----------
  // True while a PDF or image from this session is part of the chat (questions go to the file, not the web).
  function chatHasFile(agentId = state.agent) { return chat(agentId).some((m) => ATTACH.has(m.id)); }
  function followUps(agentId, last) {
    if (last === "\u0000file") return ["Summarize it in three bullet points", "What are the action items?", "Explain it in simpler words"];
    // After a stock question, suggest the next things an investor usually asks.
    if (/\$[A-Za-z]{1,6}\b|\b(stocks?|shares?|valuation|earnings|dividends?|market cap|overvalued|undervalued|saham)\b/i.test(last || "")) return ["Compare it with its main competitors", "What are the biggest risks?", "Summarize the latest news"];
    const t = E.topicOf(last || "", "");
    const f = {
      scout: t ? [`Research competitors in ${t}`, "How do I share an article with you?"] : ["Research a new market"],
      quill: t ? [`Write a caption about ${t}`, `Give me headlines about ${t}`, `Write a formal email about ${t}`] : [],
      atlas: ["Plan a team offsite", "Plan my week: emails, design review, write proposal, gym"],
      sage: ["How should I paste my data?", "How do I send you a CSV file?"],
      echo: ["Draft a reply in Bahasa Indonesia", "Triage several tickets"],
      nova: t ? [`Name ideas for ${t}`, `Slogan ideas for ${t}`, `Campaign ideas for ${t}`] : [],
    }[agentId] || [];
    return f.filter((x) => x.toLowerCase() !== (last || "").toLowerCase()).slice(0, 3);
  }
  const FOLLOW_MAP = { "Draft a reply in Bahasa Indonesia": AGENTS.echo.sug[1][2], "Triage several tickets": AGENTS.echo.sug[2][2] };

  function stepsHtml(steps, collapsed = true) {
    return `<div class="steps ${collapsed ? "collapsed" : ""}"><button class="steps-head" data-toggle-steps><span class="ic ok">${icon("check")}</span>Worked through ${numWord(steps.length)} step${steps.length === 1 ? "" : "s"}<span class="chev">${icon("chevron")}</span></button>
      <ul class="steps-list">${steps.map((s) => `<li class="done"><span class="ic ok">${icon("check")}</span>${esc(s)}</li>`).join("")}</ul></div>`;
  }

  function botHtml(m, a, isLast, lastUser) {
    return `<div class="msg bot" data-id="${m.id}">${avatar(a)}<div class="body">
      <div class="who">${esc(a.name)}<span>· ${when(m.ts)}${m.ai ? ` · ${icon("sparkle")} ${esc(m.ai)}` : ""}</span></div>
      ${m.task ? taskSumHtml(m) : m.steps && m.steps.length ? stepsHtml(m.steps) : ""}
      ${m.market ? (m.brief ? briefRowsHtml(m.market) : marketCardsHtml(m.market)) : ""}${m.earnings ? earningsHtml(m.earnings) : ""}${m.snapshot ? snapshotHtml(m.snapshot) : ""}${m.images ? genImgHtml(m.images) : ""}<div class="md">${md(m.text)}</div>${chartHtml(m.chart)}${m.refs && m.refs.length ? `<div class="doc-refs"><span class="dr-l">From your documents</span>${m.refs.slice(0, 4).map((r) => `<span class="dr">${icon("file")}${esc(r)}</span>`).join("")}</div>` : ""}
      <div class="actions">
        <button class="act" data-act="copy">${icon("copy")}<span>Copy</span></button>
        <button class="act" data-act="listen" aria-label="Read this reply aloud">${icon("volume")}<span>Listen</span></button>
        <button class="act" data-act="save">${icon("star")}<span>Save</span></button>
        <button class="act" data-act="image">${icon("image")}<span>Image</span></button>
        ${m.task ? `<button class="act act-track" data-act="track">${icon("refresh")}<span>${(state.topics || []).some((x) => x.goal === m.task.goal) ? "Tracking" : "Track"}</span></button>` : ""}${m.task ? `<button class="act act-share" data-act="sharerep">${icon("share")}<span>${m.shared ? "Copy link" : "Share"}</span></button><button class="act" data-act="pdf">${icon("download")}<span>PDF</span></button><button class="act" data-act="report">${icon("edit")}<span>Markdown</span></button>${tableRows(m.text).length ? `<button class="act" data-act="csv">${icon("grid")}<span>CSV</span></button>` : ""}` : ""}
        ${isLast ? `<button class="act" data-act="regen">${icon("refresh")}<span>Regenerate</span></button>` : ""}
      </div>
      ${m.remember ? `<div class="mem-chip" data-mid="${m.id}"><span class="mc-ic">${icon("sparkle")}</span><span class="mc-t"><b>Remember this?</b> ${esc(m.remember)}</span><button class="mc-save" data-mem="save">Save</button><button class="mc-x" data-mem="skip" aria-label="Not now">${icon("x")}</button></div>` : ""}
      ${isLast ? `<div class="follow">${(m.next && m.next.length ? m.next : followUps(skillOf(state.agent), chatHasFile() ? "\u0000file" : lastUser)).map((f) => `<button data-follow="${esc(f)}">${esc(f)}</button>`).join("")}</div>` : ""}
    </div></div>`;
  }

  function renderThread() {
    const a = AGENTS[state.agent], msgs = chat();
    if (!msgs.length) {
      $("#thread").innerHTML = `<div class="empty">
        ${avatar(a, "big-av")}
        <h1>Hi, I'm ${esc(a.name)}</h1><p>${esc(a.hello)}</p>
        <div class="suggest">${a.sug.map((s, i) => `<button class="sug" data-sug="${i}"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></button>`).join("")}</div>
        ${AI.on ? `<div class="task-ideas"><button class="task-idea" data-task-idea="task"><span class="ico-t">${icon("target")}</span><span><b>Try an autonomous task</b><small>${esc(taskIdea(state.agent, "task"))}</small></span>${icon("arrow-right")}</button><button class="task-idea deep" data-task-idea="deep"><span class="ico-t">${icon("layers")}</span><span><b>Try deep research</b><small>${esc(taskIdea(state.agent, "deep"))}</small></span>${icon("arrow-right")}</button></div>` : ""}
      </div>`;
      return;
    }
    let lastUser = "";
    const lastBot = msgs.map((m) => m.role).lastIndexOf("bot");
    const lastUserIdx = msgs.map((m) => m.role).lastIndexOf("user");
    // Re-renders show messages instantly; only the newest user message slides in.
    const firstPaint = !$("#thread").querySelector(".msg");
    $("#thread").classList.toggle("settled", !firstPaint);
    $("#thread").innerHTML = msgs.map((m, i) => {
      if (m.role === "user" && m.file && (m.file.kind === "pdf" || m.file.kind === "image")) { lastUser = "\u0000file"; const th = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.file.thumb || "") ? m.file.thumb : ""; return `<div class="msg user"><div class="bubble att"><div class="att-file">${th ? `<img class="att-img" src="${th}" alt="" />` : `<span class="att-ico">${icon(m.file.kind === "pdf" ? "file" : "image")}</span>`}<span><b>${esc(m.file.name)}</b><small>${m.file.kind === "pdf" ? "PDF document" : "Image"}</small></span></div>${m.text ? `<div class="att-q">${esc(m.text)}</div>` : ""}</div></div>`; }
      if (m.role === "user" && m.file) { lastUser = ""; return `<div class="msg user"><div class="bubble file"><span class="fi">${icon(m.file.kind === "data" ? "grid" : "file")}</span><span><b>${esc(m.file.name)}</b><small>${m.file.kind === "data" ? "Data file" : "Text file"}</small></span></div></div>`; }
      if (m.role === "user" && m.task) { lastUser = ""; return `<div class="msg user"><div class="bubble task-goal"><span class="tg">${icon(m.mode === "deep" ? "layers" : "target")} ${m.update ? "Topic update" : m.mode === "deep" ? "Deep research" : "Task"}</span>${esc(m.text)}</div></div>`; }
      if (m.role === "user") { lastUser = m.text; const canEdit = i === lastUserIdx && !busy && !m.task; return `<div class="msg user" data-id="${m.id}">${canEdit ? `<button class="u-edit" data-uedit title="Edit and resend" aria-label="Edit your message">${icon("edit")}</button>` : ""}<div class="bubble">${esc(m.text)}</div></div>`; }
      return botHtml(m, a, i === lastBot && !busy, lastUser);
    }).join("");
    scrollDown(true);
    applySpeakUI();
  }
  function scrollDown(instant) { const s = $("#scroll"); if (instant) { s.style.scrollBehavior = "auto"; s.scrollTop = s.scrollHeight; s.style.scrollBehavior = ""; } else s.scrollTop = s.scrollHeight; }

  function setBusy(b) {
    busy = b;
    const btn = $("#sendBtn");
    btn.classList.toggle("stop", b);
    btn.innerHTML = b ? icon("stop") : icon("arrow-up");
    btn.setAttribute("aria-label", b ? "Stop" : "Send");
    updateSend();
  }
  function updateSend() { $("#sendBtn").disabled = !busy && !$("#input").value.trim() && !pendingAttach; }

  async function send(text, { regen = false, file = null, attach = null } = {}) {
    text = text.trim();
    if (!text || busy) return;
    if (isPaused(state.agent)) { toast(`${AGENTS[state.agent].name} is paused. Resume it to keep chatting.`); return; }
    const agentId = state.agent, a = AGENTS[agentId], msgs = chat(agentId);
    if (attach && !AI.on) { toast("Reading PDFs and images needs the live AI, which is not available right now."); return; }
    if (!regen) {
      const um = { id: uid(), role: "user", text, ts: Date.now(), ...(file ? { file: { name: file.name, kind: file.kind }, input: file.content } : {}), ...(attach ? { file: { name: attach.name, kind: attach.kind, thumb: attach.thumb || "" } } : {}) };
      msgs.push(um);
      if (attach) ATTACH.set(um.id, { mime: attach.mime, data: attach.data });
    }
    save();
    renderThread();
    setBusy(true); stopFlag = false;

    const local = file ? runFile(agentId, file) : runAgent(agentId, text);
    // Real AI answers when the server has it. Exceptions that stay local because they are exact:
    // data files (math + chart) and answers taken word for word from a custom agent's knowledge.
    const knowledgeHit = (local.steps || []).includes("Found a matching answer");
    // With accounts on, AI replies need a sign-in (the server enforces this too).
    const needsSignIn = false; // the live AI works without an account
    const useAI = (AI.on && !needsSignIn && !(file && file.kind === "data") && !knowledgeHit) || !!attach;
    if (needsSignIn && !AI.nudged) { AI.nudged = true; setTimeout(() => toast(`Sign in (bottom left) to get ${AI.label} replies. Using the offline brain for now.`), 1200); }
    const result = useAI
      ? { ...local, steps: [...(file || attach ? [`Reading ${(file || attach).name}`] : []), "Understanding your request", ...(a.custom && a.def && (a.def.docs || []).length ? ["Searching your documents"] : []), ...(AI.search && skillOf(agentId) === "scout" && !(a.custom && a.def && (a.def.docs || []).length) && !file && !attach && !chatHasFile(agentId) && text.length < 1500 ? ["Searching the web"] : []), `Thinking with ${AI.label}`], chart: null }
      : local;
    const wrap = document.createElement("div");
    wrap.className = "msg bot fresh";
    wrap.innerHTML = `${avatar(a)}<div class="body"><div class="who">${esc(a.name)}<span>· working</span></div>
      <div class="steps"><div class="steps-head"><span class="ic spin"></span><span class="st-label">Thinking</span></div><ul class="steps-list"></ul></div>
      <div class="md"><span class="thinking"><i></i><i></i><i></i></span></div></div>`;
    $("#thread").appendChild(wrap);
    scrollDown();

    const list = $(".steps-list", wrap), label = $(".st-label", wrap);
    for (const step of result.steps) {
      if (stopFlag) break;
      const li = document.createElement("li");
      li.innerHTML = `<span class="ic spin"></span>${esc(step)}`;
      list.appendChild(li); label.textContent = step; scrollDown();
      await sleep(useAI ? 160 : 320 + Math.random() * 380);
      li.classList.add("done"); li.querySelector(".ic").className = "ic ok"; li.querySelector(".ic").innerHTML = icon("check");
    }
    $(".steps", wrap).classList.add("collapsed");
    $(".steps-head", wrap).innerHTML = `<span class="ic ok">${icon("check")}</span>Worked through ${numWord(result.steps.length)} steps<span class="chev">${icon("chevron")}</span>`;

    const body = $(".md", wrap);
    let aiText = null, aiStopped = false, aiNext = null, aiRemember = null, genImages = [];
    if (useAI && !stopFlag) {
      try {
        const toolLis = {};
        genImages = [];
        const out = await streamAI(agentId, body, (e) => {
          if (!e.done) {
            const li = document.createElement("li");
            li.innerHTML = `<span class="ic spin"></span>${esc(e.label)}${e.detail ? `: <span class="st-d">${esc(e.detail)}</span>` : ""}`;
            list.appendChild(li); toolLis[e.id] = li;
            result.steps.push(e.label + (e.detail ? ": " + e.detail : ""));
            $(".steps", wrap).classList.remove("collapsed");
            $(".steps-head", wrap).innerHTML = `<span class="ic spin"></span><span class="st-label">${esc(e.label)}</span>`;
            scrollDown();
          } else {
            const li = toolLis[e.id];
            if (li) { const ic = li.querySelector(".ic"); ic.className = "ic ok"; ic.innerHTML = icon(e.ok ? "check" : "x"); li.classList.add("done"); }
            if (e.image) { genImages.push({ url: e.image, prompt: e.prompt || "" }); body.insertAdjacentHTML("beforebegin", genImgHtml([{ url: e.image, prompt: e.prompt || "" }])); scrollDown(); }
            if (e.market) { AI.lastMarket = (AI.lastMarket || []).concat(e.market).slice(0, 2); body.insertAdjacentHTML("beforebegin", marketCardsHtml([e.market])); }
            if (Object.values(toolLis).every((x) => x.classList.contains("done"))) {
              $(".steps", wrap).classList.add("collapsed");
              $(".steps-head", wrap).innerHTML = `<span class="ic ok">${icon("check")}</span>Worked through ${numWord(result.steps.length)} steps<span class="chev">${icon("chevron")}</span>`;
            }
          }
        });
        aiText = out.text; aiStopped = out.aborted; aiNext = out.next || null; aiRemember = out.remember || null;
        $(".who span", wrap).textContent = `· ${AI.label}`;
      } catch (err) {
        if (err.blocked) { result.text = "I can't help with that one. Try asking me something else."; result.steps = [...result.steps, "Request declined"]; }
        else {
          if (attach) { result.text = "I could not read the file right now because the AI is busy. Try again in a moment."; result.chart = null; }
          else { result.text = local.text; result.chart = local.chart; result.steps = local.steps; }
          toast(err.code === "daily_limit" ? `You used today's free ${AI.label} replies. ${a.name} uses the offline brain until tomorrow.`
            : err.code === "login_required" ? `Please sign in again to get ${AI.label} replies.`
            : `${AI.label} is busy right now, so ${a.name} answered with the offline brain`);
          if (err.code === "daily_limit") AI.left = 0;
        }
      }
    }
    const parts = aiText !== null ? [] : result.text.split(/(\s+)/);
    let shown = aiText !== null ? aiText : "";
    for (let i = 0; i < parts.length; i++) {
      if (stopFlag) break;
      shown += parts[i];
      if (i % 3 === 0 || i === parts.length - 1) {
        body.innerHTML = md(shown); body.classList.add("cursor");
        if ($("#scroll").scrollHeight - $("#scroll").scrollTop - $("#scroll").clientHeight < 160) scrollDown(true);
        await sleep(16);
      }
    }
    body.classList.remove("cursor");
    const finished = aiText !== null ? !aiStopped : !stopFlag;
    const finalText = aiText !== null ? (aiStopped ? aiText + "\n\n(stopped)" : aiText) : finished ? result.text : shown + "\n\n(stopped)";
    // Source chips only for documents the answer really cites, like "(from menu.pdf)".
    const refs = (aiText !== null ? (AI.lastRefs || []).filter((r) => finalText.toLowerCase().includes(r.toLowerCase())) : result.refs) || [];
    const market = aiText !== null ? AI.lastMarket : null; AI.lastMarket = null;
    const earningsData = aiText !== null ? AI.lastEarnings : null; AI.lastEarnings = null;
    const snapData = aiText !== null ? AI.lastSnap : null; AI.lastSnap = null;
    msgs.push({ id: uid(), role: "bot", text: finalText, steps: result.steps, chart: finished ? result.chart : null, ts: Date.now(), ...(aiText !== null ? { ai: AI.label } : {}), ...(refs && refs.length ? { refs } : {}), ...(market ? { market } : {}), ...(earningsData ? { earnings: earningsData } : {}), ...(snapData ? { snapshot: snapData[0] } : {}), ...(genImages.length ? { images: genImages } : {}), ...(aiNext && aiNext.length ? { next: aiNext } : {}), ...(aiRemember && !aboutHas(aiRemember) ? { remember: aiRemember } : {}) });

    // Tasks come from the user's own list (parsed locally), so they are added the same way with or without AI.
    if (finished && local.tasks && local.tasks.length) {
      const have = new Set(state.tasks.map((t) => t.text.toLowerCase()));
      let added = 0;
      for (const t of local.tasks) if (!have.has(t.toLowerCase())) { state.tasks.unshift({ id: uid(), text: t, done: false, agent: agentId, ts: Date.now() }); added++; }
      if (added) { $("#pipTasks").classList.toggle("show", !(state.ws && state.wsTab === "tasks")); toast(`Added ${numWord(added)} task${added > 1 ? "s" : ""} to your workspace`); renderWs(); }
    }
    setBusy(false);
    save();
    if (state.agent === agentId && state.view === "chat") renderThread();
    // Auto read is opt-in (off by default): nothing is spoken unless the user switched it on.
    if (finished && VS.auto && state.agent === agentId) { const last = chat(agentId).filter((x) => x.role === "bot").pop(); if (last) speakMsg(last, agentId); }
  }

  function saveItem(agentKey, text, chart, title) {
    const firstLine = plain(text).split("\n").find((l) => l.trim()) || "Saved item";
    state.saved.unshift({ id: uid(), agent: agentKey, title: title || firstLine.replace(/:$/, "").slice(0, 70), text, chart: chart || null, ts: Date.now() });
    $("#pipSaved").classList.toggle("show", !(state.ws && state.wsTab === "saved"));
    save(); renderWs(); toast("Saved to your workspace");
  }

  // Thread clicks
  $("#thread").addEventListener("click", (e) => {
    const dl = e.target.closest("[data-imgdl]");
    if (dl) { if (safeImg(dl.dataset.imgdl)) downloadImage(dl.dataset.imgdl); return; }
    // "Remember this?" chip: save the fact to About you, or dismiss it
    const mem = e.target.closest("[data-mem]");
    if (mem) {
      const mm = chat().find((x) => x.id === mem.closest(".mem-chip").dataset.mid);
      if (mm && mm.remember) {
        if (mem.dataset.mem === "save") {
          const cur = ((state.profile && state.profile.about) || "").trim();
          state.profile = { ...(state.profile || {}), about: (cur ? cur + "\n" : "") + mm.remember };
          state.profile.about = state.profile.about.slice(-800);
          toast("Saved to About you. Every agent now knows this");
        }
        delete mm.remember; save();
        const chip = mem.closest(".mem-chip"); chip.classList.add("out"); setTimeout(() => chip.remove(), 300);
      }
      return;
    }
    // Edit your last message: put it back in the composer and drop it with its reply
    if (e.target.closest("[data-uedit]")) {
      if (busy) return;
      const msgs = chat(), idx = msgs.findIndex((x) => x.id === e.target.closest(".msg").dataset.id);
      if (idx < 0) return;
      const t = msgs[idx].text;
      msgs.splice(idx); save(); renderThread();
      input.value = t; autosize(); updateSend(); input.focus(); input.setSelectionRange(t.length, t.length);
      return toast("Edit your message and send it again");
    }
    const sug = e.target.closest("[data-sug]");
    if (sug) { const s = AGENTS[state.agent].sug[+sug.dataset.sug]; return send(s[2]); }
    const fol = e.target.closest("[data-follow]");
    if (fol) return send(FOLLOW_MAP[fol.dataset.follow] || fol.dataset.follow);
    const idea = e.target.closest("[data-task-idea]");
    if (idea) { const k = idea.dataset.taskIdea === "deep" ? "deep" : "task"; setTaskMode(k); return runTaskGoal(taskIdea(state.agent, k), { mode: k }); }
    const toc = e.target.closest("[data-toc]");
    if (toc) { const h = $$(".md .h", toc.closest(".msg"))[+toc.dataset.toc]; if (h) h.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const tog = e.target.closest("[data-toggle-steps]");
    if (tog) return tog.parentElement.classList.toggle("collapsed");
    const act = e.target.closest("[data-act]");
    if (!act) return;
    const id = act.closest(".msg").dataset.id, msgs = chat(), m = msgs.find((x) => x.id === id);
    if (!m) return;
    if (act.dataset.act === "copy") copy(plain(m.text));
    if (act.dataset.act === "save") saveItem(state.agent, m.text, m.chart);
    if (act.dataset.act === "image") openCard(m, state.agent);
    if (act.dataset.act === "listen") speakMsg(m, state.agent);
    if (act.dataset.act === "sharerep") shareReport(m, act);
    if (act.dataset.act === "track") trackTopic(m);
    if (act.dataset.act === "pdf") printReport(m);
    if (act.dataset.act === "report") download(`nexa-report-${slug(reportTitle(m.text))}.md`, reportMarkdown(m));
    if (act.dataset.act === "csv") downloadCsv(`nexa-table-${slug(reportTitle(m.text))}.csv`, m.text);
    if (act.dataset.act === "regen") {
      const idx = msgs.indexOf(m);
      const prevUser = msgs.slice(0, idx).reverse().find((x) => x.role === "user");
      msgs.splice(idx, 1);
      if (prevUser && prevUser.task) { save(); renderThread(); return runTaskGoal(prevUser.text, { regen: true, mode: prevUser.mode || "task" }); }
      const bin = prevUser && prevUser.file && (prevUser.file.kind === "pdf" || prevUser.file.kind === "image");
      if (prevUser) send(prevUser.text, { regen: true, file: prevUser.file && !bin ? { ...prevUser.file, content: prevUser.input || "" } : null, attach: bin && ATTACH.has(prevUser.id) ? { ...ATTACH.get(prevUser.id), name: prevUser.file.name, kind: prevUser.file.kind } : null });
    }
  });

  // ---------- Autonomous tasks + Deep research ----------
  // The agent plans, searches the web, reads pages and does the math on the server, streaming
  // its progress (and then the report itself) here as it goes.
  //   task: quick autonomous task, a focused report
  //   deep: many sources, cross-checked, a long report with chapters
  function taskIdea(id, mode = "task") {
    const IDEAS = {
      task: {
        scout: "Compare the pricing and free plans of Notion, Obsidian and Evernote",
        quill: "Research what makes launch posts work, then write three launch posts for a note app",
        atlas: "Plan a long weekend in Lisbon with neighbourhoods, a day by day schedule and a rough budget",
        sage: "Find the latest data on global electric car sales and explain the main trends",
        echo: "Research how leading software companies handle refund requests and draft a fair refund policy",
        nova: "Study current packaging trends for coffee brands and pitch three fresh concepts",
      },
      deep: {
        scout: "Is the market for AI note taking apps growing, who leads it, and where is the opening for a newcomer?",
        quill: "How do the best newsletters grow their audience? Study real examples and turn them into a playbook",
        atlas: "What does it take to launch an online store for handmade goods in Europe: platforms, costs, rules and a launch plan",
        sage: "How is remote work changing demand for office space? Gather the data and explain the trends",
        echo: "What do customers expect from support chat today? Benchmarks, best practices and a playbook for a small team",
        nova: "Which brand identity trends define consumer startups right now, with examples worth learning from",
      },
    };
    const set = IDEAS[mode] || IDEAS.task;
    return set[skillOf(id)] || set.scout;
  }
  const MODES = {
    chat: { icon: "echo", label: "Chat", title: "Chat", desc: "Quick answers in a conversation" },
    task: { icon: "target", label: "Task", title: "Autonomous task", desc: "Plans, searches, reads pages and reports back" },
    deep: { icon: "layers", label: "Deep", title: "Deep research", desc: "Many sources, cross-checked, a long report with chapters" },
  };
  const curMode = () => (state.taskMode === true ? "task" : MODES[state.taskMode] ? state.taskMode : "chat");
  function syncTaskUI() {
    const mode = curMode(), name = AGENTS[state.agent].name, info = MODES[mode];
    $("#composer").classList.toggle("task-on", mode !== "chat");
    $("#composer").classList.toggle("deep-on", mode === "deep");
    const btn = $("#taskBtn");
    btn.setAttribute("aria-pressed", String(mode !== "chat"));
    btn.dataset.mode = mode;
    btn.innerHTML = `${icon(info.icon)}<span>${info.label}</span>${icon("chevron", "cv")}`;
    $("#input").placeholder = mode === "deep" ? `What should ${name} research in depth?` : mode === "task" ? `Give ${name} a goal. It plans, searches, reads and reports back…` : `Message ${name}…`;
    $("#hint").innerHTML = mode === "deep" ? `<b>Deep research</b> · ${esc(name)} reads many sources and writes a long report. Takes a minute or two`
      : mode === "task" ? `<b>Task mode</b> · ${esc(name)} works on its own: plans, searches the web, reads pages and does the math`
      : "Enter to send · Shift + Enter for a new line · type <b>/</b> for shortcuts";
    $$("#modeMenu [data-mode]").forEach((b) => b.classList.toggle("sel", b.dataset.mode === mode));
  }
  function setTaskMode(mode) {
    if (mode === true) mode = "task";
    if (!MODES[mode]) mode = "chat";
    const changed = curMode() !== mode;
    state.taskMode = mode === "chat" ? false : mode; save(); syncTaskUI();
    if (changed && mode !== "chat") toast(mode === "deep" ? "Deep research on: ask a big question" : "Task mode on: give the agent a goal");
  }
  // Mode menu above the composer
  const modeMenu = document.createElement("div");
  modeMenu.className = "mode-menu"; modeMenu.id = "modeMenu"; modeMenu.hidden = true; modeMenu.setAttribute("role", "menu");
  modeMenu.innerHTML = Object.entries(MODES).map(([k, v]) => `<button type="button" role="menuitem" data-mode="${k}" class="mm-${k}"><span class="mi">${icon(v.icon)}</span><span><b>${v.title}</b><small>${v.desc}</small></span></button>`).join("");
  $("#composer").appendChild(modeMenu);
  const closeModeMenu = () => { modeMenu.hidden = true; $("#taskBtn").setAttribute("aria-expanded", "false"); };
  $("#taskBtn").setAttribute("aria-haspopup", "menu");
  $("#taskBtn").addEventListener("click", (e) => { e.stopPropagation(); modeMenu.hidden = !modeMenu.hidden; $("#taskBtn").setAttribute("aria-expanded", String(!modeMenu.hidden)); syncTaskUI(); });
  modeMenu.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (!b) return; setTaskMode(b.dataset.mode); closeModeMenu(); $("#input").focus(); });
  document.addEventListener("click", (e) => { if (!modeMenu.hidden && !e.target.closest("#modeMenu")) closeModeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modeMenu.hidden) closeModeMenu(); });

  const slug = (t) => (t || "report").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "report";
  const reportTitle = (text) => ((text.split("\n").find((l) => l.trim()) || "Report").replace(/\*\*/g, "").replace(/:$/, "").trim());
  const noDigits = (t) => String(t || "").replace(/\d+/g, "").replace(/\s{2,}/g, " ").trim();
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
  const isHeading = (l) => /^\*\*[^*]+\*\*:?$/.test(l.trim());
  function tableRows(text) {
    const lines = String(text).split("\n").map((l) => l.trim());
    const start = lines.findIndex((l) => /^\|.*\|$/.test(l));
    if (start < 0) return [];
    const rows = [];
    for (let i = start; i < lines.length && /^\|.*\|$/.test(lines[i]); i++) {
      if (/^\|?\s*:?-{3,}/.test(lines[i])) continue;
      rows.push(lines[i].replace(/^\||\|$/g, "").split("|").map((c) => c.trim().replace(/\*\*/g, "")));
    }
    return rows;
  }
  function downloadCsv(name, text) {
    const csv = tableRows(text).map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function reportMarkdown(m) {
    const t = m.task || {};
    const lines = m.text.split("\n");
    const first = lines.findIndex((l) => l.trim());
    const out = lines.map((l, i) => {
      const h = l.trim().match(/^\*\*([^*]+)\*\*:?$/);
      return h ? (i === first ? "# " : "## ") + h[1] : l;
    }).join("\n");
    return out + (t.goal ? `\n\n---\nGoal: ${t.goal}\nMade with Nexa ${t.mode === "deep" ? "deep research" : "autonomous tasks"}\n` : "\n");
  }
  // Prints the report on a clean page; the browser's print dialog saves it as a PDF.
  function printReport(m) {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(f);
    const d = f.contentDocument;
    d.open();
    d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(reportTitle(m.text))}</title><style>
      @page { margin: 18mm 16mm; }
      body { font: 11.5pt/1.6 Georgia, "Times New Roman", serif; color: #14181d; }
      .meta { font: 9pt Arial, sans-serif; color: #5b6570; border-bottom: 2px solid #3ee6a8; padding-bottom: 8pt; margin-bottom: 16pt; }
      .h { font: 700 13.5pt/1.3 Arial, sans-serif; color: #0b5d45; margin: 18pt 0 6pt; page-break-after: avoid; }
      .h:first-of-type { font-size: 21pt; color: #14181d; margin-top: 0; }
      p { margin: 0 0 8pt; } ul { margin: 0 0 9pt 16pt; padding: 0; } li { margin: 2pt 0; }
      blockquote { border-left: 3px solid #3ee6a8; margin: 8pt 0; padding-left: 10pt; color: #333; }
      table { border-collapse: collapse; width: 100%; font: 9pt/1.4 Arial, sans-serif; margin: 8pt 0 12pt; }
      th, td { border: 1px solid #cfd6dc; padding: 5pt 6pt; text-align: left; vertical-align: top; }
      th { background: #e8f8f1; } tr { page-break-inside: avoid; }
      a { color: #0b5d45; text-decoration: none; word-break: break-all; }
      code { font-family: Consolas, monospace; }
    </style></head><body><div class="meta">${m.task && m.task.mode === "deep" ? "Deep research" : "Autonomous task"} · ${esc(AGENTS[state.agent].name)} · Nexa${m.task && m.task.goal ? `<br>Goal: ${esc(m.task.goal)}` : ""}</div>${md(m.text)}</body></html>`);
    d.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch {} setTimeout(() => f.remove(), 60000); }, 350);
  }
  function tocHtml(m) {
    const heads = m.text.split("\n").filter(isHeading).map((l) => l.trim().replace(/^\*\*|\*\*:?$/g, ""));
    const items = heads.map((h, i) => [h, i]).filter(([h, i]) => i > 0 && !/^sources$/i.test(h));
    if (items.length < 3) return "";
    return `<div class="toc"><span class="toc-l">${icon("menu")} Contents</span>${items.map(([h, i]) => `<button data-toc="${i}">${esc(h)}</button>`).join("")}</div>`;
  }
  function taskSumHtml(m) {
    const log = m.steps || [], count = (k) => log.filter((x) => x.startsWith(k)).length;
    const s = count("Searched"), r = count("Read"), deep = m.task && m.task.mode === "deep";
    const bits = [s ? "searched " + (s === 1 ? "once" : numWord(s) + " times") : "", r ? "read " + numWord(r) + " page" + (r === 1 ? "" : "s") : ""].filter(Boolean).join(", ");
    return `<div class="steps collapsed task-sum ${deep ? "deep" : ""}"><button class="steps-head" data-toggle-steps><span class="tb-badge">${icon(deep ? "layers" : "target")} ${deep ? "Deep research" : "Autonomous task"}</span>${bits ? bits[0].toUpperCase() + bits.slice(1) : "Done"}<span class="chev">${icon("chevron")}</span></button>
      <ul class="steps-list">${((m.task && m.task.plan) || []).map((p) => `<li class="done plan-li"><span class="ic ok">${icon("check")}</span>${esc(p)}</li>`).join("")}${log.map((x) => `<li class="done log-li"><span class="ic ok">${icon("check")}</span>${esc(x)}</li>`).join("")}</ul></div>${deep ? tocHtml(m) : ""}`;
  }

  const TOOL_ICON = { web_search: "search", read_page: "globe", calculate: "calc", market_data: "sage", write: "edit" };
  async function runTaskGoal(goal, { regen = false, mode = curMode(), track = null } = {}) {
    goal = goal.trim();
    if (mode === "chat") mode = "task";
    if (!goal || busy) return;
    const agentId = state.agent, a = AGENTS[agentId], deep = mode === "deep";
    const kind = deep ? "deep research" : "autonomous tasks";
    if (isPaused(agentId)) { toast(`${a.name} is paused. Resume it to run tasks.`); return; }
    if (!AI.on) { toast(`The ${kind} need the live AI, which is not available right now.`); return; }
    const msgs = chat(agentId);
    if (!regen) msgs.push({ id: uid(), role: "user", text: goal, task: true, mode, ts: Date.now(), ...(track ? { update: true } : {}) });
    save(); renderThread();
    setBusy(true); stopFlag = false;

    const wrap = document.createElement("div");
    wrap.className = "msg bot fresh task-live";
    wrap.innerHTML = `${avatar(a)}<div class="body"><div class="who">${esc(a.name)}<span>· ${deep ? "researching in depth" : "working on its own"}</span></div>
      <div class="tboard ${deep ? "deep" : ""}"><div class="tb-top"><span class="tb-badge">${icon(deep ? "layers" : "target")} ${deep ? "Deep research" : "Autonomous task"}</span><span class="tb-status">Making a plan</span><span class="tb-count"></span></div>
        <div class="tb-scan"><i></i>${deep ? "<i></i>" : ""}</div>
        <ul class="tb-plan"><li class="ghost"></li><li class="ghost"></li><li class="ghost"></li></ul>
        <ul class="tb-log"></ul></div>
      <div class="md"></div></div>`;
    $("#thread").appendChild(wrap);
    scrollDown();
    const board = $(".tboard", wrap), body = $(".md", wrap), status = (t) => { $(".tb-status", wrap).textContent = t; };
    const nearBottom = () => $("#scroll").scrollHeight - $("#scroll").scrollTop - $("#scroll").clientHeight < 220;
    let plan = [], final = null, errCode = null, streamed = "", paint = 0, readCount = 0;
    const log = [];
    const markPlan = (n) => $$(".tb-plan li", wrap).forEach((li, i) => { li.classList.toggle("done", i < n - 1); li.classList.toggle("now", i === n - 1); });
    const addLog = (cls, id, title, detail) => {
      const li = document.createElement("li");
      li.className = "tl run " + cls; if (id) li.dataset.id = id;
      li.innerHTML = `<span class="ti">${icon(TOOL_ICON[cls] || "sparkle")}</span><span><b>${esc(title)}</b>${detail ? `<span class="td">${esc(detail)}</span>` : ""}</span>`;
      const stick = nearBottom(); $(".tb-log", wrap).appendChild(li); if (stick) scrollDown();
      return li;
    };
    const paintReport = () => {
      paint = 0;
      const stick = nearBottom();
      body.innerHTML = md(streamed); body.classList.add("cursor");
      if (stick) scrollDown(true);
    };
    const handle = (e) => {
      if (e.type === "plan") {
        plan = (e.steps || []).map(noDigits).filter(Boolean);
        $(".tb-plan", wrap).innerHTML = plan.map((p) => `<li>${esc(p)}</li>`).join("");
        markPlan(1); status(deep ? "Researching" : "Working through the plan");
      } else if (e.type === "tool") {
        const detail = e.name === "read_page" ? hostOf(e.url) || noDigits(e.detail) : e.name === "calculate" ? "" : noDigits(e.detail);
        addLog(e.name, e.id, e.label, detail);
        log.push(e.name === "web_search" ? "Searched: " + detail : e.name === "read_page" ? "Read: " + detail : e.name === "market_data" ? "Checked market data: " + detail : "Calculated");
        if (Number.isInteger(e.step) && e.step > 0 && e.step <= plan.length) markPlan(e.step);
        status(e.label);
      } else if (e.type === "tool_done") {
        const li = $(`.tl[data-id="${CSS.escape(e.id)}"]`, wrap);
        if (!li) return;
        li.classList.remove("run"); li.classList.add(e.ok ? "done" : "fail");
        const found = (e.found || []).map((f) => hostOf(f.url)).filter(Boolean);
        const isRead = li.classList.contains("read_page");
        if (isRead && e.ok) { readCount++; const c = $(".tb-count", wrap); c.textContent = `${numWord(readCount)} source${readCount === 1 ? "" : "s"} read`; c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
        if (e.market) { li.lastElementChild.insertAdjacentHTML("beforeend", `<div class="mk-mini ${(e.market.changePct || 0) >= 0 ? "up" : "down"}"><b>${esc(e.market.symbol)}</b> ${fmtMoney(e.market.price, e.market.currency)}${typeof e.market.changePct === "number" ? ` <span>${e.market.changePct >= 0 ? "+" : ""}${e.market.changePct.toFixed(2)}%</span>` : ""}</div>`); return; }
        const note = found.length ? "Found " + numWord(found.length) + " result" + (found.length === 1 ? "" : "s") : e.ok ? (isRead ? "Read the page" : "Done") : noDigits(e.summary || "Did not work");
        li.lastElementChild.insertAdjacentHTML("beforeend", `<small>${esc(note)}</small>${found.length ? `<div class="chips">${[...new Set(found)].slice(0, 6).map((h) => `<span>${esc(h)}</span>`).join("")}</div>` : ""}`);
      } else if (e.type === "writing") {
        markPlan(plan.length || 1); status("Writing the report");
        board.classList.add("writing");
        $$(".tl.run", wrap).forEach((li) => { li.classList.remove("run"); li.classList.add("done"); });
        addLog("write", "write", "Writing the report", deep ? "Turning every source into chapters" : "Putting the findings together");
      } else if (e.type === "delta") {
        streamed += e.text || "";
        if (!paint) paint = requestAnimationFrame(paintReport);
      } else if (e.type === "final") final = e;
      else if (e.type === "error") errCode = e.error;
    };

    const ctrl = new AbortController();
    aiCtrl = ctrl;
    try {
      const token = await Cloud.token();
      const about = aboutText();
      const prev = track && track.lastText ? { previous: track.lastText.slice(0, 6000), previousAt: new Date(track.lastAt || Date.now()).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" }) } : {};
      const payload = a.custom ? { agentId: "custom", agent: sanitizeAgent(a.def), goal, mode, ...prev, ...(about ? { about } : {}) } : { agentId, goal, mode, ...prev, ...(about ? { about } : {}) };
      const r = await fetch("/api/task", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(payload), signal: ctrl.signal });
      if ((r.headers.get("content-type") || "").includes("application/json")) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.error || "failed"), { code: j.error || "unavailable" }); }
      if (!r.ok || !r.body) throw Object.assign(new Error("failed"), { code: "unavailable" });
      const reader = r.body.getReader(), dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
          if (!line) continue;
          try { handle(JSON.parse(line)); } catch {}
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") errCode = err.code || "unavailable";
    } finally { if (aiCtrl === ctrl) aiCtrl = null; }

    if (paint) { cancelAnimationFrame(paint); paint = 0; }
    board.classList.add("done");
    body.classList.remove("cursor");
    $$(".tl.run", wrap).forEach((li) => { li.classList.remove("run"); li.classList.add("done"); });
    let text;
    if (final && final.text) {
      $$(".tb-plan li", wrap).forEach((li) => { li.classList.remove("now"); li.classList.add("done"); });
      status("Done");
      text = final.text;
      body.innerHTML = md(text);
      if (!streamed) body.classList.add("report-in");
      await sleep(400);
    } else if (stopFlag) {
      status("Stopped");
      text = streamed.trim() ? streamed.trim() + "\n\n(stopped)" : "Task stopped before the report was ready.";
    } else {
      status("Could not finish");
      text = errCode === "blocked" ? "I can't help with that one. Try a different goal."
        : errCode === "daily_limit" ? `You have used today's ${kind}. More are available tomorrow, and normal chat still works.`
        : errCode === "login_required" ? `Please sign in again to use ${kind}.`
        : streamed.trim() ? streamed.trim() + "\n\n(The connection dropped before the report was finished.)"
        : "I could not finish this because the AI is busy right now. Try again in a moment.";
    }
    const botMsg = { id: uid(), role: "bot", text, ts: Date.now(), steps: log.concat(final ? ["Wrote the report"] : []), ...(final ? { task: { goal, plan, mode, sources: final.sources || [] }, ai: AI.label } : {}), ...(track && final ? { topic: track.id } : {}) };
    msgs.push(botMsg);
    if (track && final) { const tp = (state.topics || []).find((x) => x.id === track.id); if (tp) { tp.lastText = hideMeta(text).slice(0, 6000); tp.lastAt = Date.now(); tp.runs = (tp.runs || 1) + 1; } }
    setBusy(false);
    save();
    if (state.agent === agentId && state.view === "chat") renderThread();
    if (final) toast(deep ? "Deep research finished. Your report is ready" : "Task finished. The report is ready");
  }

  // ---------- Composer + slash menu ----------
  const input = $("#input");
  const GLOBAL_CMDS = [["/new", "Start a new chat", null, () => newChat()], ["/build", "Create your own agent", null, () => openBuilder()],["/save", "Save the last reply", null, () => { const m = chat().filter((x) => x.role === "bot").pop(); if (m) saveItem(state.agent, m.text, m.chart); else toast("Nothing to save yet"); }]];
  let slashSel = 0, slashItems = [];
  function autosize() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 200) + "px"; }
  function renderSlash() {
    const v = input.value;
    if (!v.startsWith("/") || /\s/.test(v)) { $("#slash").hidden = true; slashItems = []; return; }
    const all = [...AGENTS[state.agent].cmds.map((c) => [c[0], c[1], c[2], null]), ...GLOBAL_CMDS];
    slashItems = all.filter((c) => c[0].startsWith(v.toLowerCase()));
    if (!slashItems.length) { $("#slash").hidden = true; return; }
    slashSel = Math.min(slashSel, slashItems.length - 1);
    $("#slash").innerHTML = slashItems.map((c, i) => `<button type="button" class="slash-item ${i === slashSel ? "sel" : ""}" data-i="${i}"><code>${c[0]}</code><span>${c[1]}</span></button>`).join("");
    $("#slash").hidden = false;
  }
  function useSlash(i) {
    const c = slashItems[i]; if (!c) return;
    $("#slash").hidden = true;
    if (c[3]) { input.value = ""; autosize(); updateSend(); return c[3](); }
    if (c[2] && !/\s$/.test(c[2])) { input.value = ""; autosize(); return send(c[2]); }
    input.value = c[2]; autosize(); updateSend(); input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
  input.addEventListener("input", () => { autosize(); updateSend(); slashSel = 0; renderSlash(); });
  input.addEventListener("keydown", (e) => {
    if (!$("#slash").hidden && slashItems.length) {
      if (e.key === "ArrowDown") { e.preventDefault(); slashSel = (slashSel + 1) % slashItems.length; return renderSlash(); }
      if (e.key === "ArrowUp") { e.preventDefault(); slashSel = (slashSel - 1 + slashItems.length) % slashItems.length; return renderSlash(); }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); return useSlash(slashSel); }
      if (e.key === "Escape") { $("#slash").hidden = true; return; }
    }
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#composer").requestSubmit(); }
  });
  $("#slash").addEventListener("mousedown", (e) => { const b = e.target.closest("[data-i]"); if (b) { e.preventDefault(); useSlash(+b.dataset.i); } });
  // Send button ripple
  $("#sendBtn").addEventListener("pointerdown", () => { const r = document.createElement("span"); r.className = "ripple"; $("#sendBtn").appendChild(r); setTimeout(() => r.remove(), 650); });
  $("#composer").addEventListener("submit", (e) => {
    e.preventDefault();
    if (busy) { stopFlag = true; if (aiCtrl) aiCtrl.abort(); return; }
    const v = input.value;
    if (!v.trim() && !pendingAttach) return;
    input.value = ""; autosize(); $("#slash").hidden = true;
    if (pendingAttach) { const at = pendingAttach; clearAttach(); return send(v.trim() || defaultAsk(at), { attach: at }); }
    if (curMode() !== "chat" && !v.trim().startsWith("/")) runTaskGoal(v, { mode: curMode() }); else send(v);
  });

  function newChat() {
    if (busy) return;
    if (!chat().length) { toast("This chat is already empty"); return; }
    archiveChat(state.agent); save(); renderThread(); renderWs();
    toast("New chat started. The last one is in History");
  }

  // ---------- Chat history ----------
  // "New chat" keeps the old conversation here instead of deleting it. Reopen, search or remove.
  const HISTORY_MAX = 40;
  function convTitle(msgs) {
    const u = msgs.find((m) => m.role === "user");
    const t = u ? (u.text && !/^(\u{1F4CE}|Attached )/u.test(u.text) ? u.text : (u.file && u.file.name) || u.text || "") : "";
    return (t.replace(/\s+/g, " ").trim() || "Conversation").slice(0, 80);
  }
  function archiveChat(agentId) {
    const msgs = chat(agentId);
    if (!msgs.length) return false;
    state.conv = state.conv || {};
    const id = state.conv[agentId] || uid();
    state.history = (state.history || []).filter((h) => h.id !== id);
    state.history.unshift({ id, agent: agentId, title: convTitle(msgs), ts: msgs[msgs.length - 1].ts || Date.now(), msgs });
    state.history.sort((a, b) => b.ts - a.ts);
    if (state.history.length > HISTORY_MAX) state.history.length = HISTORY_MAX;
    state.chats[agentId] = [];
    delete state.conv[agentId];
    return true;
  }
  function openConversation(hid) {
    if (busy) return toast("Wait for the current reply to finish");
    const h = (state.history || []).find((x) => x.id === hid);
    if (!h) return;
    if (!AGENTS[h.agent]) return toast("That agent no longer exists");
    archiveChat(h.agent);
    state.history = state.history.filter((x) => x.id !== hid);
    state.chats[h.agent] = h.msgs;
    state.conv = state.conv || {}; state.conv[h.agent] = h.id;
    save();
    setView("chat", h.agent);
    if (innerWidth <= 1180) setWs(false);
    toast("Conversation reopened");
  }
  function historyListHtml(q) {
    q = (q || "").trim().toLowerCase();
    const list = (state.history || []).filter((h) => AGENTS[h.agent] && (!q || (h.title + " " + h.msgs.map((m) => m.text || "").join(" ")).toLowerCase().includes(q)));
    if (!list.length) return `<div class="ws-empty"><span class="e">${icon("search")}</span>${q ? "No chats match your search." : "When you start a new chat, the previous one is kept here so you can reopen it."}</div>`;
    let group = "";
    return list.map((h) => {
      const a = AGENTS[h.agent], g = when(h.ts);
      const head = g !== group ? `<div class="hist-group">${esc(g.charAt(0).toUpperCase() + g.slice(1))}</div>` : "";
      group = g;
      const n = h.msgs.filter((m) => m.role === "user").length;
      const kind = h.msgs.some((m) => m.task) ? (h.msgs.some((m) => m.mode === "deep") ? " · deep research" : " · task") : "";
      return `${head}<div class="hist" data-hid="${h.id}"><button class="hist-open" data-hopen>${avatar(a)}<span><b>${esc(h.title)}</b><small>${esc(a.name)} · ${numWord(n)} message${n === 1 ? "" : "s"}${kind}</small></span></button><button class="x" data-hdel aria-label="Delete this chat">${icon("x")}</button></div>`;
    }).join("");
  }
  function openHistory() { state.wsTab = "history"; setWs(true); save(); renderWs(); setTimeout(() => $("#histQ") && $("#histQ").focus(), 60); }

  // ---------- About you (memory every agent uses) ----------
  function openAbout() {
    closePal();
    const m = $("#aboutModal"); m.hidden = false;
    const ta = $("#aboutText"); ta.value = (state.profile && state.profile.about) || "";
    $("#aboutCount").textContent = ta.value.length > 700 ? "Almost full" : "";
    setTimeout(() => ta.focus(), 60);
  }
  $("#aboutText").addEventListener("input", (e) => { $("#aboutCount").textContent = e.target.value.length > 700 ? "Almost full" : ""; });
  $("#aboutSave").addEventListener("click", () => {
    state.profile = { ...(state.profile || {}), about: $("#aboutText").value.trim().slice(0, 800) };
    save(); $("#aboutModal").hidden = true;
    toast(state.profile.about ? "Saved. Every agent now knows this about you" : "Memory cleared");
  });
  $("#aboutBtn").addEventListener("click", openAbout);
  $$("[data-about-ex]").forEach((b) => b.addEventListener("click", () => { const ta = $("#aboutText"); ta.value = (ta.value ? ta.value.trim() + "\n" : "") + b.dataset.aboutEx; ta.focus(); }));

  // ---------- Workspace ----------
  function renderWs() {
    $$(".ws-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === state.wsTab));
    const body = $("#wsBody");
    if (state.wsTab === "saved") {
      body.innerHTML = state.saved.length ? state.saved.map((s) => {
        const a = AGENTS[s.agent] || AGENTS.scout;
        return `<div class="saved" data-sid="${s.id}"><button class="saved-head" data-open>${avatar(a)}<b>${esc(s.title)}</b><span style="color:var(--dim);font-size:11px">${when(s.ts)}</span></button>
          <div class="saved-body"><div class="md">${md(s.text)}</div>${chartHtml(s.chart)}<button class="act" data-s="copy">${icon("copy")}<span>Copy</span></button><button class="act" data-s="del">${icon("x")}<span>Remove</span></button></div></div>`;
      }).join("") : `<div class="ws-empty"><span class="e">${icon("star")}</span>Save any reply and it will live here.</div>`;
    } else if (state.wsTab === "topics") {
      const list = state.topics || [];
      body.innerHTML = `<p class="watch-intro">Topics you follow. <b>Refresh</b> researches the question again from fresh sources and starts with <b>what is different</b> from your last report.</p>
        ${list.length ? list.map((tp) => { const a = AGENTS[tp.agent] || AGENTS.scout; return `<div class="topic" data-tpid="${tp.id}"><div class="tp-head">${avatar(a)}<div class="tp-meta"><b>${esc(tp.goal)}</b><small>${tp.mode === "deep" ? "Deep research" : "Task"} · updated ${when(tp.lastAt)}</small></div></div><div class="tp-actions"><button type="button" class="watch-go tp-go" data-tprun ${busy ? "disabled" : ""}>${icon("refresh")}<span>Refresh</span></button><button type="button" class="tp-x" data-tpdel aria-label="Stop tracking">${icon("x")}</button></div></div>`; }).join("")
        : `<div class="ws-empty"><span class="e">${icon("refresh")}</span>Run a task or deep research, then tap <b>Track</b> under the report. It will live here, ready to refresh.</div>`}`;
    } else if (state.wsTab === "watch") {
      const list = state.watchlist || [];
      body.innerHTML = `<p class="watch-intro">Follow the stocks you care about. <b>Brief me</b> pulls live prices and the latest headlines for each one, and Scout sums them up with sources. Tap a ticker for its company snapshot.</p>
        <form class="task-add" id="watchForm"><input id="watchInput" placeholder="Add a ticker, like NVDA" autocomplete="off" autocapitalize="characters" maxlength="10" /><button>Add</button></form>
        ${list.length ? `<div class="watch-list">${list.map((t) => `<span class="watch-chip" data-sym="${esc(t)}"><button type="button" class="watch-snap" data-wsnap title="Open the company snapshot" aria-label="Company snapshot for ${esc(t)}"><b>${esc(t)}</b></button><button type="button" data-wdel aria-label="Remove ${esc(t)}">${icon("x")}</button></span>`).join("")}</div>
        <button type="button" class="watch-go" id="briefBtn" ${busy ? "disabled" : ""}>${icon("sparkle")}<span>Brief me</span></button>
        <div class="earn-up" id="earnUp"><span class="eu-title">Upcoming earnings</span><span class="eu-load">Checking report dates…</span></div>
        <p class="watch-note">Live data from Finnhub. Information, not financial advice.</p>` : `<div class="ws-empty"><span class="e">${icon("sage")}</span>Add up to eight US tickers, then tap Brief me for a quick update on all of them.</div>`}`;
      if (list.length) loadUpcomingEarnings(list);
    } else if (state.wsTab === "history") {
      body.innerHTML = `<label class="hist-search">${icon("search")}<input id="histQ" type="search" placeholder="Search your chats…" autocomplete="off" /></label><div id="histList">${historyListHtml("")}</div>`;
    } else {
      const done = state.tasks.filter((t) => t.done).length, total = state.tasks.length;
      body.innerHTML = `<form class="task-add" id="taskForm"><input id="taskInput" placeholder="Add a task…" autocomplete="off" /><button>Add</button></form>
        ${total ? `<div class="progress"><i style="width:${(done / total) * 100}%"></i></div>` : ""}
        ${total ? state.tasks.map((t) => `<label class="task ${t.done ? "done" : ""}" data-tid="${t.id}"><input type="checkbox" ${t.done ? "checked" : ""} /><span>${esc(t.text)}</span><button type="button" class="x" data-del aria-label="Delete task">${icon("x")}</button></label>`).join("") : `<div class="ws-empty"><span class="e">${icon("check")}</span>Ask Atlas to plan your week and tasks will appear here.</div>`}
        ${total ? `<div class="task-foot"><span>${cap(numWord(done))} of ${numWord(total)} done</span>${done ? `<button type="button" data-clear>Clear completed</button>` : ""}</div>` : ""}`;
    }
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  $(".ws-tabs").addEventListener("click", (e) => {
    const t = e.target.closest(".ws-tab"); if (!t) return;
    state.wsTab = t.dataset.tab; $(t.dataset.tab === "saved" ? "#pipSaved" : "#pipTasks").classList.remove("show");
    save(); renderWs();
  });
  $("#wsBody").addEventListener("input", (e) => { if (e.target.id === "histQ") $("#histList").innerHTML = historyListHtml(e.target.value); });
  $("#wsBody").addEventListener("click", (e) => {
    const hi = e.target.closest(".hist");
    if (hi) {
      if (e.target.closest("[data-hdel]")) { state.history = (state.history || []).filter((h) => h.id !== hi.dataset.hid); save(); $("#histList").innerHTML = historyListHtml($("#histQ") ? $("#histQ").value : ""); toast("Chat deleted"); return; }
      if (e.target.closest("[data-hopen]")) openConversation(hi.dataset.hid);
      return;
    }
    const sv = e.target.closest(".saved");
    if (sv) {
      const s = state.saved.find((x) => x.id === sv.dataset.sid);
      if (e.target.closest("[data-open]")) return sv.classList.toggle("open");
      const b = e.target.closest("[data-s]");
      if (b && s && b.dataset.s === "copy") copy(plain(s.text));
      if (b && s && b.dataset.s === "del") { state.saved = state.saved.filter((x) => x.id !== s.id); save(); renderWs(); toast("Removed"); }
      return;
    }
    const tpEl = e.target.closest(".topic");
    if (tpEl) {
      const tp = (state.topics || []).find((x) => x.id === tpEl.dataset.tpid); if (!tp) return;
      if (e.target.closest("[data-tpdel]")) { state.topics = state.topics.filter((x) => x.id !== tp.id); save(); renderWs(); toast("Stopped tracking"); return; }
      if (e.target.closest("[data-tprun]")) return refreshTopic(tp);
      return;
    }
    const wdel = e.target.closest("[data-wdel]");
    if (wdel) { const sym = wdel.closest(".watch-chip").dataset.sym; state.watchlist = (state.watchlist || []).filter((x) => x !== sym); save(); return renderWs(); }
    if (e.target.closest("#briefBtn")) return runBrief();
    const wsnap = e.target.closest("[data-wsnap]");
    if (wsnap) {
      const sym = wsnap.closest(".watch-chip").dataset.sym;
      if (busy) { toast("Wait for the current reply to finish."); return; }
      if (state.agent !== "scout" || state.view !== "chat") setView("chat", "scout");
      if (innerWidth <= 1180) setWs(false); // on small screens the drawer covers the chat
      return send("Show me " + sym + " fundamentals");
    }
    const del = e.target.closest("[data-del]");
    if (del) { e.preventDefault(); const id = del.closest(".task").dataset.tid; state.tasks = state.tasks.filter((t) => t.id !== id); save(); return renderWs(); }
    if (e.target.closest("[data-clear]")) { state.tasks = state.tasks.filter((t) => !t.done); save(); renderWs(); }
  });
  $("#wsBody").addEventListener("change", (e) => {
    const row = e.target.closest(".task"); if (!row) return;
    const t = state.tasks.find((x) => x.id === row.dataset.tid); if (!t) return;
    t.done = e.target.checked; t.doneAt = t.done ? Date.now() : null; save(); renderWs();
    if (t.done && state.tasks.every((x) => x.done)) toast("Everything done. Nice work!");
  });
  $("#wsBody").addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "watchForm") {
      const t = $("#watchInput").value.trim().toUpperCase().replace(/^\$/, "");
      if (!/^[A-Z][A-Z0-9.\-]{0,9}$/.test(t)) { toast("Use a ticker symbol, like AAPL or MSFT"); return; }
      const list = state.watchlist || (state.watchlist = []);
      if (list.includes(t)) { toast(`${t} is already on your watchlist`); return; }
      if (list.length >= 8) { toast("Your watchlist holds up to eight tickers"); return; }
      list.push(t); save(); renderWs(); $("#watchInput").focus(); return;
    }
    const v = $("#taskInput").value.trim(); if (!v) return;
    state.tasks.unshift({ id: uid(), text: v, done: false, agent: "you", ts: Date.now() }); save(); renderWs(); $("#taskInput").focus();
  });
  // Tracked topics: save a report's question, then re-run it later and see what changed.
  function trackTopic(m) {
    if (!m.task || !m.task.goal) return;
    const list = state.topics || (state.topics = []);
    const have = list.find((x) => x.goal === m.task.goal);
    if (have) { state.wsTab = "topics"; setWs(true); renderWs(); toast("Already tracking this topic"); return; }
    if (list.length >= 12) { toast("You can track up to twelve topics. Remove one first."); return; }
    list.unshift({ id: uid(), goal: m.task.goal, mode: m.task.mode === "deep" ? "deep" : "task", agent: state.agent, lastText: hideMeta(m.text).slice(0, 6000), lastAt: m.ts || Date.now(), runs: 1 });
    save(); renderThread(); state.wsTab = "topics"; setWs(true); renderWs();
    toast("Tracking. Refresh it any time from Topics");
  }
  async function refreshTopic(tp) {
    if (busy) return;
    if (!AGENTS[tp.agent]) tp.agent = "scout";
    if (state.agent !== tp.agent || state.view !== "chat") setView("chat", tp.agent);
    await runTaskGoal(tp.goal, { mode: tp.mode, track: tp });
    save(); renderWs();
  }
  // Upcoming earnings for the watchlist, cached for ten minutes per set of tickers.
  const earnCache = { key: "", at: 0, list: null };
  async function loadUpcomingEarnings(list) {
    const key = list.slice().sort().join(","), box = () => $("#earnUp");
    const paint = (rows) => { const b = box(); if (!b) return;
      const up = (rows || []).filter((e) => e.next).sort((a, c) => a.next.date.localeCompare(c.next.date));
      b.innerHTML = `<span class="eu-title">Upcoming earnings</span>` + (up.length ? up.map((e) => `<div class="eu-row"><b>${esc(e.symbol)}</b><span>${esc(fmtDate(e.next.date))}</span><small>${esc(e.next.hour || "time not set")}</small></div>`).join("") : `<span class="eu-load">No reports scheduled in the next few months.</span>`); };
    if (earnCache.key === key && Date.now() - earnCache.at < 600000 && earnCache.list) return paint(earnCache.list);
    try { const r = await fetch("/api/earnings?symbols=" + encodeURIComponent(key)); const j = await r.json(); if (!r.ok) throw new Error(j.error); earnCache.key = key; earnCache.at = Date.now(); earnCache.list = j.earnings || []; paint(earnCache.list); }
    catch { const b = box(); if (b) b.innerHTML = `<span class="eu-title">Upcoming earnings</span><span class="eu-load">Report dates are not available right now.</span>`; }
  }
  // Watchlist brief: live quotes and headlines for every ticker, summed up by Scout as a normal chat reply.
  async function runBrief() {
    const list = (state.watchlist || []).slice(0, 8);
    if (!list.length || busy) return;
    if (!AI.on) { toast("The brief needs the live AI, which is not available right now."); return; }
    if (state.agent !== "scout" || state.view !== "chat") setView("chat", "scout");
    const a = AGENTS.scout, msgs = chat("scout");
    msgs.push({ id: uid(), role: "user", text: "Brief me on my watchlist: " + list.join(", "), ts: Date.now() });
    save(); renderThread(); setBusy(true); stopFlag = false; renderWs();
    const wrap = document.createElement("div");
    wrap.className = "msg bot fresh";
    wrap.innerHTML = `${avatar(a)}<div class="body"><div class="who">${esc(a.name)}<span>· checking live market data</span></div><div class="mk-slot"></div><div class="md cursor"></div></div>`;
    $("#thread").appendChild(wrap); scrollDown();
    const body = $(".md", wrap);
    let text = "", cards = [], missing = [];
    const ctrl = new AbortController(); aiCtrl = ctrl;
    try {
      const r = await fetch("/api/brief", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symbols: list }), signal: ctrl.signal });
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "The brief is not available right now."); }
      try { cards = JSON.parse(decodeURIComponent(escape(atob(r.headers.get("X-Market") || "")))) || []; } catch { cards = []; }
      missing = (r.headers.get("X-Missing") || "").split(",").filter(Boolean);
      if (cards.length) { $(".mk-slot", wrap).innerHTML = briefRowsHtml(cards); $(".who span", wrap).textContent = "· writing your brief"; }
      const reader = r.body.getReader(), dec = new TextDecoder();
      for (;;) { const { value, done } = await reader.read(); if (done) break; text += dec.decode(value, { stream: true }); body.innerHTML = md(text); scrollDown(); }
    } catch (e) {
      if (e.name !== "AbortError") text = e.message || "The brief is not available right now.";
    } finally { if (aiCtrl === ctrl) aiCtrl = null; }
    if (missing.length) text += `\n\n(Not found: ${missing.join(", ")}. Check the ticker symbols.)`;
    msgs.push({ id: uid(), role: "bot", text: text.trim() || "No brief this time. Try again in a moment.", ts: Date.now(), ai: AI.label, ...(cards.length ? { market: cards, brief: true } : {}), steps: cards.map((c) => "Checked market data: " + c.symbol) });
    setBusy(false); save(); renderThread(); renderWs();
  }
  function setWs(open) {
    state.ws = open; $("#app").classList.toggle("ws-closed", !open); $("#wsToggle").classList.toggle("on", open);
    if (open) $(state.wsTab === "saved" ? "#pipSaved" : "#pipTasks").classList.remove("show");
    save();
  }
  $("#wsToggle").addEventListener("click", () => setWs(!state.ws));
  $("#wsClose").addEventListener("click", () => setWs(false));
  $("#scrim").addEventListener("click", () => { $("#app").classList.remove("side-open"); if (innerWidth <= 1180) setWs(false); });
  $("#sideToggle").addEventListener("click", () => $("#app").classList.add("side-open"));

  // ---------- Header buttons ----------
  $("#clearBtn").addEventListener("click", newChat);
  $("#exportBtn").addEventListener("click", () => {
    const a = AGENTS[state.agent], msgs = chat();
    if (!msgs.length) return toast("Nothing to export yet");
    download(`nexa-${(a.name || "agent").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "agent"}-chat.md`, `# Chat with ${a.name}\n\n` + msgs.map((m) => `**${m.role === "user" ? "You" : a.name}:**\n\n${m.text}`).join("\n\n---\n\n"));
    toast("Chat downloaded");
  });
  $("#agentNav").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-edit]");
    if (ed) { e.stopPropagation(); return openBuilder(ed.dataset.edit); }
    if (e.target.closest("#newAgentBtn")) return openBuilder();
    const b = e.target.closest("[data-agent]"); if (b) setView("chat", b.dataset.agent);
  });
  $("#barTitle").addEventListener("click", (e) => { const ed = e.target.closest("[data-edit]"); if (ed) openBuilder(ed.dataset.edit); });

  // ---------- Command palette ----------
  function palItems() {
    return [
      ...Object.entries(AGENTS).map(([id, a]) => ({ group: "Agents", label: `Chat with ${a.name}`, hint: a.tag, icon: a, run: () => setView("chat", id) })),
      { group: "Actions", label: "Create an agent", hint: "Open the Agent Builder", icon: { svg: "plus", grad: "linear-gradient(135deg,#46e3a6,#138a66)" }, run: () => openBuilder() },
      ...(AGENTS[state.agent].custom ? [{ group: "Actions", label: `Edit ${AGENTS[state.agent].name}`, hint: "Change skill, tone and knowledge", icon: { svg: "edit", grad: "linear-gradient(135deg,#93b6dc,#456b98)" }, run: () => openBuilder(state.agent) }] : []),
      { group: "Actions", label: curMode() === "task" ? "Back to chat" : "Run an autonomous task", hint: "Plans, searches, reads and reports", icon: { svg: "target", grad: "linear-gradient(135deg,#46e3a6,#138a66)" }, run: () => { setTaskMode(curMode() === "task" ? "chat" : "task"); $("#input").focus(); } },
      { group: "Actions", label: curMode() === "deep" ? "Back to chat" : "Start deep research", hint: "Many sources, a long report", icon: { svg: "layers", grad: "linear-gradient(135deg,#a191f2,#5a49b5)" }, run: () => { setTaskMode(curMode() === "deep" ? "chat" : "deep"); $("#input").focus(); } },
      { group: "Actions", label: "New chat", hint: "Clear the current chat", icon: { svg: "plus", grad: "linear-gradient(135deg,#46e3a6,#138a66)" }, run: () => { setView("chat"); newChat(); } },
      ...(AGENTS[state.agent].custom ? [{ group: "Actions", label: `Share ${AGENTS[state.agent].name}`, hint: "Get a link or a file", icon: { svg: "share", grad: "linear-gradient(135deg,#f2b45a,#b36a28)" }, run: () => openShare(state.agent) }] : []),
      { group: "Actions", label: "Import an agent", hint: "From a shared file", icon: { svg: "upload", grad: "linear-gradient(135deg,#a191f2,#5a49b5)" }, run: () => $("#importFile").click() },
      { group: "Actions", label: "About you", hint: "What every agent should know about you", icon: { svg: "sparkle", grad: "linear-gradient(135deg,#46e3a6,#138a66)" }, run: () => openAbout() },
      { group: "Actions", label: "Chat history", hint: "Reopen or search past chats", icon: { svg: "search", grad: "linear-gradient(135deg,#4cc3d4,#1b6e85)" }, run: () => openHistory() },
      { group: "Actions", label: "Toggle workspace", hint: "Saved items and tasks", icon: { svg: "panel", grad: "linear-gradient(135deg,#93b6dc,#456b98)" }, run: () => setWs(!state.ws) },
      { group: "Actions", label: "Voice settings", hint: "Voices, speed and auto read", icon: { svg: "volume", grad: "linear-gradient(135deg,#4cc3d4,#1b6e85)" }, run: () => openVoice() },
      ...(speaking ? [{ group: "Actions", label: "Stop reading", hint: "Silence the current reply", icon: { svg: "stop", grad: "linear-gradient(135deg,#fb7185,#e11d48)" }, run: () => stopSpeaking() }] : []),
      { group: "Actions", label: "Take the tour", hint: "A quick walkthrough", icon: { svg: "sparkle", grad: "linear-gradient(135deg,#a191f2,#5a49b5)" }, run: () => startTour() },
      { group: "Actions", label: "Open tasks", hint: "Your task list", icon: { svg: "check", grad: "linear-gradient(135deg,#f2b45a,#b36a28)" }, run: () => { state.wsTab = "tasks"; setWs(true); renderWs(); } },
      { group: "Actions", label: "Export", hint: "Download as Markdown", icon: { svg: "download", grad: "linear-gradient(135deg,#94a3b8,#64748b)" }, run: () => $("#exportBtn").click() },
      { group: "Go to", label: "Dashboard", hint: "Agent Console", icon: { svg: "grid", grad: "linear-gradient(135deg,#46e3a6,#138a66)" }, run: () => (location.href = "dashboard/") },
      { group: "Go to", label: "Website", hint: "Landing page", icon: { svg: "arrow-left", grad: "linear-gradient(135deg,#94a3b8,#475569)" }, run: () => (location.href = "/") },
    ];
  }
  let palSel = 0, palList = [];
  function renderPal() {
    const q = $("#palInput").value.trim().toLowerCase();
    palList = palItems().filter((i) => !q || (i.label + " " + i.hint).toLowerCase().includes(q));
    palSel = Math.min(palSel, Math.max(0, palList.length - 1));
    let g = "";
    $("#palList").innerHTML = palList.map((i, idx) => {
      const head = i.group !== g ? `<div class="pal-group">${(g = i.group)}</div>` : "";
      return `${head}<button class="pal-item ${idx === palSel ? "sel" : ""}" data-p="${idx}">${avatar(i.icon)}${esc(i.label)}<small>${esc(i.hint)}</small></button>`;
    }).join("") || `<div class="ws-empty">No results</div>`;
    const sel = $(".pal-item.sel"); if (sel) sel.scrollIntoView({ block: "nearest" });
  }
  function openPal() { $("#palette").classList.add("show"); $("#overlay").classList.add("show"); $("#palInput").value = ""; palSel = 0; renderPal(); $("#palInput").focus(); }
  function closePal() { $("#palette").classList.remove("show"); $("#overlay").classList.remove("show"); }
  function runPal(i) { const it = palList[i]; closePal(); if (it) it.run(); }
  $("#palInput").addEventListener("input", () => { palSel = 0; renderPal(); });
  $("#palInput").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); palSel = (palSel + 1) % Math.max(1, palList.length); renderPal(); }
    if (e.key === "ArrowUp") { e.preventDefault(); palSel = (palSel - 1 + palList.length) % Math.max(1, palList.length); renderPal(); }
    if (e.key === "Enter") { e.preventDefault(); runPal(palSel); }
  });
  $("#palList").addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (b) runPal(+b.dataset.p); });
  $("#overlay").addEventListener("click", closePal);
  $("#paletteBtn").addEventListener("click", openPal);
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) $("#kbdHint").textContent = "⌘ K";
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#palette").classList.contains("show") ? closePal() : openPal(); }
    if (e.key === "Escape") { closePal(); $("#app").classList.remove("side-open"); }
  });

  // ---------- Custom agents (Agent Builder) ----------
  // A custom agent = one of the six built-in brains + its own name, look, tone, focus and knowledge.
  const SKILL_INFO = {
    scout: "Research and summaries", quill: "Writing and copy", atlas: "Plans and schedules",
    sage: "Data analysis", echo: "Customer replies", nova: "Ideas and names",
  };
  const ICONS = ["sparkle", "scout", "quill", "atlas", "sage", "echo", "nova", "target", "layers", "globe", "calc", "file", "search", "star", "image", "cloud", "grid", "command", "share", "edit"];
  const iconName = (v) => (ICONS.includes(v) ? v : "sparkle");
  const COLORS = ["#46e3a6", "#4cc3d4", "#a191f2", "#f2b45a", "#93b6dc", "#e597ad", "#9cc58a", "#d98b5f"];
  const TONES = { friendly: "Friendly", professional: "Professional", playful: "Playful", bold: "Bold" };
  const TONE_OPENERS = {
    friendly: ["Happy to help!", "Sure thing!", "Of course, here you go."],
    professional: ["Certainly.", "Here is what I prepared.", "Please find the details below."],
    playful: ["Ooh, fun one!", "Love this!", "Let's go!"],
    bold: ["Here's the move.", "No fluff. Here it is.", "Straight to it."],
  };
  const TEMPLATES = [
    { label: "Coffee shop helper", name: "Coffee Corner", tag: "Answers customer questions", icon: "echo", color: "#d98b5f", skill: "echo", tone: "friendly", focus: "our coffee shop", signature: "The Coffee Corner team",
      greeting: "Hi! Ask me about our menu, opening hours or your order.", starters: ["What time do you open?", "Do you have oat milk?", "My order was wrong and I am upset!!"],
      knowledge: [{ q: "open opening hours time close buka jam tutup", a: "We are open every day from early morning until late in the evening. On weekends we open a little later." }, { q: "oat milk vegan dairy free almond soy susu", a: "Yes! We have oat, almond and soy milk, and switching is free." }, { q: "wifi internet work laptop", a: "Free wifi for everyone, plus plenty of power outlets by the window seats." }] },
    { label: "Study buddy", name: "Study Buddy", tag: "Summarizes your notes", icon: "file", color: "#93b6dc", skill: "scout", tone: "playful", focus: "my biology class", signature: "",
      greeting: "Paste your notes and I will turn them into key points you can actually remember.", starters: ["Research photosynthesis", "Research the human immune system"], knowledge: [{ q: "exam tips study how to learn", a: "Study in short focused blocks, test yourself instead of rereading, and sleep well before the exam. Your brain saves memories while you sleep." }] },
    { label: "Social media manager", name: "Hype", tag: "Posts that get noticed", icon: "quill", color: "#e597ad", skill: "quill", tone: "bold", focus: "our new menu", signature: "",
      greeting: "Tell me what you are launching and I will write posts people actually stop for.", starters: ["Write a tweet about our new menu", "Write a caption about weekend vibes", "Give me headlines about our summer sale"], knowledge: [] },
    { label: "Fitness coach", name: "Coach Kai", tag: "Plans your training week", icon: "target", color: "#9cc58a", skill: "atlas", tone: "friendly", focus: "my fitness routine", signature: "Coach Kai",
      greeting: "Give me your workouts for the week and I will build you a balanced plan.", starters: ["Plan my week: run, yoga, strength training, rest, swim", "Plan a beginner workout routine"], knowledge: [{ q: "rest day recovery sore muscles", a: "Rest days are when you actually get stronger. Sleep well, stretch lightly and keep moving a little." }] },
    { label: "Trading plan coach", name: "Trade Mentor", tag: "Checks trades against your own plan", icon: "sage", color: "#46e3a6", skill: "sage", tone: "professional", focus: "my trading plan", signature: "",
      greeting: "Add your trading plan, risk rules and journal as documents. I check trade ideas against your own rules and review your trades. I never give buy or sell signals.",
      starters: ["Does this trade follow my plan?", "What is my maximum risk per trade?", "Review the trades in my journal", "Which mistakes do I repeat most?"],
      knowledge: [{ q: "signal buy sell should i buy tip prediction", a: "I do not give buy or sell signals or price predictions. Tell me the setup you are looking at and I will check it against the rules in your own trading plan." },
        { q: "revenge trading tilt losing streak angry", a: "Your plan should have a stop rule for bad days. If you feel the urge to win it back, step away, write down what happened, and come back to the plan before the next trade." }] },
  ];

  function hexBg(hex) { return /^#[0-9a-f]{6}$/i.test(hex) ? hex + "38" : "rgba(139,123,255,.22)"; }
  function skillInfo(id) { return ({ scout: "Research and summaries", quill: "Writing and copy", atlas: "Plans and schedules", sage: "Data analysis", echo: "Customer replies", nova: "Ideas and names" })[id]; }
  function skillOf(id) { const a = AGENTS[id]; return a && a.custom ? a.skill : id; }
  function buildAgent(c) {
    const base = AGENTS[c.skill] || AGENTS.scout;
    const starters = (c.starters || []).filter(Boolean);
    return {
      custom: true, id: c.id, skill: base === AGENTS[c.skill] ? c.skill : "scout",
      name: c.name, tag: c.tag || skillInfo(c.skill) || "Custom agent", icon: iconName(c.icon), color: hexBg(c.color), solid: c.color,
      hello: c.greeting || `I'm ${c.name}. ${base.hello}`,
      sug: starters.length ? starters.slice(0, 4).map((s) => [s.length > 34 ? s.slice(0, 33) + "…" : s, "Starter prompt", s]) : base.sug,
      cmds: base.cmds, def: c,
    };
  }
  function syncCustom() {
    for (const id of Object.keys(AGENTS)) if (AGENTS[id].custom) delete AGENTS[id];
    state.custom = Array.isArray(state.custom) ? state.custom : [];
    for (const c of state.custom) AGENTS[c.id] = buildAgent(c);
  }

  const KSTOP = new Set("the a an and or of to in on for with about is are do does you your we our i me my it this that what when where how can please kak ya dong apa kapan dimana gimana ada yang di ke".split(" "));
  const ktok = (s) => (s.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => w.length > 1 && !KSTOP.has(w));
  function matchKnowledge(list, text) {
    const words = new Set(ktok(text));
    let best = null, bestScore = 0;
    for (const k of list || []) {
      if (!k.q || !k.a) continue;
      const keys = ktok(k.q);
      if (!keys.length) continue;
      const hits = keys.filter((w) => words.has(w) || [...words].some((x) => x.length > 3 && (x.startsWith(w) || w.startsWith(x)))).length;
      const score = hits / Math.min(keys.length, 3);
      if (hits && score > bestScore) { best = k; bestScore = score; }
    }
    return bestScore >= 0.34 ? best : null;
  }
  const stripEmoji = (s) => s.replace(/[\p{Extended_Pictographic}️]/gu, "").replace(/ {2,}/g, " ");
  function applyTone(text, c) {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    let out = `${pick(TONE_OPENERS[c.tone] || TONE_OPENERS.friendly)}\n\n${text}`;
    if (c.tone === "professional") out = stripEmoji(out);
    if (c.signature) {
      // Echo drafts already end with a sign-off: put the custom signature there instead of adding a second one.
      if (/The Support Team|Tim Support/.test(out)) out = out.replace(/The Support Team|Tim Support/, c.signature);
      else out += `\n\n— ${c.signature}`;
    }
    return out;
  }
  function runAgent(id, text) {
    const a = AGENTS[id];
    if (!a || !a.custom) return E.run(id, text);
    const c = a.def;
    const k = matchKnowledge(c.knowledge, text);
    if (k) return { steps: [`Checking ${c.name}'s knowledge`, "Found a matching answer", "Writing the reply"], text: applyTone(k.a, c) };
    const dp = pickDocs(c, text);
    if (dp && dp.top && dp.top.s > 1.2) {
      const ex = dp.top.c.text.replace(/\s+/g, " ").trim();
      return { steps: ["Searching your documents", "Found a matching passage", "Writing the reply"], refs: [dp.top.c.doc], text: applyTone(`Here is what **${dp.top.c.doc}** says about that:\n\n> ${ex.slice(0, 600)}${ex.length > 600 ? "…" : ""}`, c) };
    }
    // A greeting or "what can you do?" gets the agent's own introduction and its starter questions.
    if (/^\s*(hi|hello|hey|hai|halo|hola|yo|good (morning|afternoon|evening))\b|what (can|do) you do|who are you|how can you help|^\s*help\s*[?!.]*\s*$|bisa apa|kamu siapa|apa yang bisa/i.test(text)) {
      const tries = (c.starters || []).slice(0, 4);
      const intro = `${a.hello}${c.tag ? `\n\nI'm here as your **${c.tag.toLowerCase()}**${c.focus ? `, focused on ${c.focus}` : ""}.` : ""}`;
      return { steps: ["Reading your message", "Writing the reply"], text: applyTone(`${intro}${tries.length ? `\n\n**Try asking me**\n${tries.map((t) => `- ${t}`).join("\n")}` : ""}`, c) };
    }
    let input = text;
    if (c.focus && !E.topicOf(text, "")) input = `${text} about ${c.focus}`;
    const r = E.run(a.skill, input);
    const steps = (c.knowledge || []).length ? [`Checking ${c.name}'s knowledge`, ...r.steps] : r.steps;
    return { ...r, steps, text: applyTone(r.text, c) };
  }

  // ---------- Knowledge agents: documents ----------
  // Documents are read into text once (PDFs and photos by the AI, text files right here), stored with the
  // agent, and searched for every question. Only the best matching passages are sent to the AI.
  const DOC_MAX_CHARS = 150_000, AGENT_DOC_MAX = 250_000, ALL_DOCS_MAX = 1_000_000, DOCS_PER_AGENT = 8;
  const DOC_CHUNKS = new Map();
  function docChunks(d) {
    const key = d.id + ":" + d.chars;
    if (DOC_CHUNKS.has(key)) return DOC_CHUNKS.get(key);
    const out = []; let cur = "";
    for (const p of String(d.text || "").split(/\n{2,}/)) {
      if (cur && (cur.length + p.length) > 1400) { out.push(cur); cur = ""; }
      cur = cur ? cur + "\n\n" + p : p;
      while (cur.length > 2000) { out.push(cur.slice(0, 1600)); cur = cur.slice(1600); }
    }
    if (cur.trim()) out.push(cur);
    const chunks = out.map((t, i) => ({ doc: d.name, i, text: t.trim(), toks: ktok(t) })).filter((c) => c.text);
    DOC_CHUNKS.set(key, chunks);
    return chunks;
  }
  const near = (t, w) => t === w || (t.length > 4 && w.length > 4 && (t.startsWith(w) || w.startsWith(t)));
  // Keyword search (BM25 style) over every passage of the agent's documents.
  function pickDocs(def, query) {
    const docs = (def && Array.isArray(def.docs)) ? def.docs : [];
    if (!docs.length) return null;
    const all = docs.flatMap(docChunks);
    const q = [...new Set(ktok(query))].slice(0, 24);
    const N = all.length || 1, avg = all.reduce((s, c) => s + c.toks.length, 0) / N || 1;
    const df = Object.fromEntries(q.map((w) => [w, all.filter((c) => c.toks.some((t) => near(t, w))).length]));
    const scored = all.map((c) => {
      let s = 0;
      for (const w of q) {
        const tf = c.toks.filter((t) => near(t, w)).length;
        if (!tf) continue;
        const idf = Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5));
        s += idf * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * c.toks.length / avg));
      }
      return { c, s };
    }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
    const hit = scored.length > 0;
    const picked = hit ? scored.slice(0, 10).map((x) => x.c) : docs.map((d) => docChunks(d)[0]).filter(Boolean).slice(0, 4);
    let budget = 24000; const items = [];
    for (const c of picked) { if (budget <= 200) break; const t = c.text.slice(0, Math.min(2400, budget)); items.push({ doc: c.doc, text: t }); budget -= t.length; }
    return { items, hit, refs: hit ? [...new Set(items.map((x) => x.doc))].slice(0, 4) : [], top: scored[0] || null };
  }

  let docBusy = 0;
  const docSize = (n) => (n < 4000 ? "Short" : n < 30000 ? "Medium length" : "Long");
  function renderDocs() {
    const box = $("#bDocs"); if (!box) return;
    const docs = (draft && draft.docs) || [];
    const total = docs.reduce((s, d) => s + (d.chars || 0), 0);
    box.innerHTML = docs.map((d, i) => `<div class="doc-item" data-doc="${i}"><span class="doc-ico">${icon("file")}</span><span class="doc-meta"><b>${esc(d.name)}</b><small>${docSize(d.chars || 0)} document${d.truncated ? " · only the first part fits" : ""}</small></span><button type="button" class="doc-del" data-docdel="${i}" aria-label="Remove document">${icon("x")}</button></div>`).join("")
      + Array.from({ length: docBusy }, () => `<div class="doc-item reading"><span class="doc-ico">${icon("file")}</span><span class="doc-meta"><b>Reading your document…</b><small class="doc-bar"><i></i></small></span></div>`).join("")
      + (!docs.length && !docBusy ? `<div class="b-empty-k">No documents yet. Add a menu, price list, FAQ, policy or class notes, and your agent will answer from them.</div>` : "")
      + (docs.length ? `<div class="doc-cap" title="Document space used"><i style="width:${Math.min(100, Math.round((total / AGENT_DOC_MAX) * 100))}%"></i></div>` : "");
  }
  async function addDocFiles(files) {
    const target = draft;
    if (!target) return;
    target.docs = Array.isArray(target.docs) ? target.docs : [];
    for (const file of files) {
      if (target.docs.length + docBusy >= DOCS_PER_AGENT) { toast("An agent can hold up to eight documents"); break; }
      const isText = /\.(txt|md|markdown|csv)$/i.test(file.name) || /^text\//.test(file.type);
      const isBin = !isText && isBinaryFile(file);
      if (!isText && !isBin) { toast(`${file.name}: use a PDF, TXT, MD or a photo of a page`); continue; }
      if (isBin && !AI.on) { toast("Reading PDFs needs the live AI, which is not available right now. TXT and MD files still work."); continue; }
      docBusy++; renderDocs();
      try {
        let text = "", truncated = false;
        if (isText) {
          if (file.size > 2 * 1024 * 1024) throw new Error("that text file is too big");
          text = await file.text();
        } else {
          const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
          if (file.size > (isPdf ? MAX_PDF : MAX_IMG)) throw new Error("that file is too big. Try one under seven megabytes");
          const prep = isPdf ? { mime: "application/pdf", data: await readB64(file) } : await prepImage(file);
          const token = await Cloud.token();
          const r = await fetch("/api/extract", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ file: { mime: prep.mime, data: prep.data } }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error === "daily_limit" ? "you used today's free AI allowance" : j.error === "login_required" ? "please sign in again" : (j.error || "could not read it").replace(/\.$/, "").toLowerCase());
          text = j.text || ""; truncated = !!j.truncated;
        }
        text = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
        if (text.length < 20) throw new Error("no readable text was found");
        if (text.length > DOC_MAX_CHARS) { text = text.slice(0, DOC_MAX_CHARS); truncated = true; }
        const used = target.docs.reduce((s, d) => s + (d.chars || 0), 0);
        const usedAll = (state.custom || []).filter((c) => c.id !== editingId).reduce((s, c) => s + (c.docs || []).reduce((x, d) => x + (d.chars || 0), 0), 0);
        const room = Math.min(AGENT_DOC_MAX - used, ALL_DOCS_MAX - usedAll - used);
        if (room < 200) throw new Error("the document space is full. Remove a document first");
        if (text.length > room) { text = text.slice(0, room); truncated = true; }
        target.docs.push({ id: uid(), name: file.name.slice(0, 80), chars: text.length, text, truncated, ts: Date.now() });
        toast(`${file.name.slice(0, 40)} added to your agent`);
      } catch (err) {
        toast(`${file.name.slice(0, 40)}: ${err.message}`);
      } finally {
        docBusy--;
        if (draft === target) { renderDocs(); renderPreview(); }
      }
    }
  }

  // ---------- Builder UI ----------
  let draft = null, editingId = null;
  const blank = () => ({ name: "", tag: "", icon: "sparkle", color: COLORS[0], skill: "echo", tone: "friendly", focus: "", greeting: "", signature: "", starters: [], knowledge: [], docs: [] });
  const F = () => $("#bForm");

  function openBuilder(id) {
    const existing = id && state.custom.find((c) => c.id === id);
    editingId = existing ? id : null;
    draft = existing ? JSON.parse(JSON.stringify(existing)) : blank();
    $("#bTitle").textContent = existing ? `Edit ${existing.name}` : "Create an agent";
    $("#bSave").innerHTML = existing ? "Save changes" : "Create agent " + icon("sparkle");
    $("#bDelete").hidden = !existing;
    $("#bShare").hidden = !existing;
    $("#bTemplates").innerHTML = existing ? "" : `<span class="lbl">Start from</span>` + TEMPLATES.map((t, i) => `<button type="button" data-tpl="${i}">${t.label}</button>`).join("") + `<button type="button" data-import-file>${icon("upload", "sm")} Import a file</button>`;
    fillForm();
    $("#builder").hidden = false;
    $("#app").classList.remove("side-open");
    closePal();
    setTimeout(() => F().name.focus(), 50);
  }
  function closeBuilder() { clearTimeout(previewTimer); $("#builder").hidden = true; draft = null; }

  function fillForm() {
    const f = F();
    f.name.value = draft.name; f.tag.value = draft.tag; f.focus.value = draft.focus; f.signature.value = draft.signature;
    f.greeting.value = draft.greeting; f.starters.value = (draft.starters || []).join("\n");
    renderPickers(); renderKnowledge(); renderDocs(); renderPreview();
  }
  function renderPickers() {
    $("#bIcons").innerHTML = ICONS.map((i) => `<button type="button" class="${draft.icon === i ? "sel" : ""}" data-icon="${i}" aria-label="${i} icon">${icon(i)}</button>`).join("");
    $("#bColors").innerHTML = COLORS.map((c) => `<button type="button" class="${draft.color === c ? "sel" : ""}" data-color="${c}" style="background:${c};color:${c}" aria-label="Color"></button>`).join("");
    $("#bSkills").innerHTML = BUILTIN_IDS.map((id) => `<button type="button" class="b-skill ${draft.skill === id ? "sel" : ""}" data-skill="${id}">${avatar(AGENTS[id])}<span><b>Like ${AGENTS[id].name}</b><small>${SKILL_INFO[id]}</small></span></button>`).join("");
    $("#bTones").innerHTML = Object.entries(TONES).map(([k, v]) => `<button type="button" class="${draft.tone === k ? "sel" : ""}" data-tone="${k}">${v}</button>`).join("");
  }
  function renderKnowledge() {
    $("#bKnowledge").innerHTML = draft.knowledge.length ? draft.knowledge.map((k, i) => `
      <div class="k-item" data-k="${i}">
        <input data-kf="q" value="${esc(k.q)}" placeholder="Keywords, e.g. opening hours, wifi" />
        <textarea data-kf="a" rows="2" placeholder="The answer your agent should give">${esc(k.a)}</textarea>
        <button type="button" class="k-del" data-kdel="${i}" aria-label="Remove">${icon("x")}</button>
      </div>`).join("") : `<div class="b-empty-k">No knowledge yet. Add facts like opening hours, prices or policies.</div>`;
  }
  function readForm() {
    const f = F();
    Object.assign(draft, {
      name: f.name.value.trim(), tag: f.tag.value.trim(), focus: f.focus.value.trim(), signature: f.signature.value.trim(),
      greeting: f.greeting.value.trim(), starters: f.starters.value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 6),
    });
    draft.knowledge = $$(".k-item").map((el) => ({ q: $('[data-kf="q"]', el).value.trim(), a: $('[data-kf="a"]', el).value.trim() }));
  }
  let previewTimer;
  function renderPreview(testMsg) {
    const c = { ...draft, id: "preview", name: draft.name || "Your agent" };
    const a = buildAgent(c);
    $("#pvCard").innerHTML = `<div class="big av-svg" style="background:${a.color}">${icon(iconName(a.icon))}</div><h3>${esc(a.name)}</h3><p>${esc(a.tag)}</p>
      <div class="pv-meta"><span>Brain: ${AGENTS[c.skill].name}</span><span>${TONES[c.tone]}</span>${(c.knowledge || []).filter((k) => k.q && k.a).length ? `<span>Has knowledge</span>` : ""}${(c.docs || []).length ? `<span>${cap(numWord(c.docs.length))} document${c.docs.length === 1 ? "" : "s"}</span>` : ""}</div>`;
    let html = `<div class="pv-bubble">${esc(a.hello)}</div><div class="pv-starters">${a.sug.slice(0, 3).map((s) => `<button type="button" data-pvtry="${esc(s[2])}">${esc(s[0])}</button>`).join("")}</div>`;
    if (testMsg) {
      AGENTS.preview = a;
      const r = runAgent("preview", testMsg);
      delete AGENTS.preview;
      html += `<div class="pv-bubble me">${esc(testMsg)}</div><div class="pv-bubble"><div class="md">${md(r.text)}</div></div>`;
    }
    $("#pvChat").innerHTML = html;
  }

  $("#bForm").addEventListener("input", () => { readForm(); clearTimeout(previewTimer); previewTimer = setTimeout(() => { if (draft) renderPreview(); }, 120); });
  $("#bForm").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tpl]");
    if (t) { const tpl = TEMPLATES[+t.dataset.tpl]; draft = { ...blank(), ...JSON.parse(JSON.stringify(tpl)) }; delete draft.label; fillForm(); return toast(`Template loaded: ${tpl.name}`); }
    const ic = e.target.closest("[data-icon]"); if (ic) { draft.icon = ic.dataset.icon; renderPickers(); return renderPreview(); }
    const co = e.target.closest("[data-color]"); if (co) { draft.color = co.dataset.color; renderPickers(); return renderPreview(); }
    const sk = e.target.closest("[data-skill]"); if (sk) { draft.skill = sk.dataset.skill; renderPickers(); return renderPreview(); }
    const to = e.target.closest("[data-tone]"); if (to) { draft.tone = to.dataset.tone; renderPickers(); return renderPreview(); }
    const kd = e.target.closest("[data-kdel]"); if (kd) { readForm(); draft.knowledge.splice(+kd.dataset.kdel, 1); renderKnowledge(); return renderPreview(); }
  });
  $("#bAddDoc").addEventListener("click", () => $("#bDocFile").click());
  $("#bDocFile").addEventListener("change", (e) => { const files = [...e.target.files]; e.target.value = ""; addDocFiles(files); });
  $("#bDocs").addEventListener("click", (e) => { const d = e.target.closest("[data-docdel]"); if (!d || !draft) return; draft.docs.splice(+d.dataset.docdel, 1); renderDocs(); renderPreview(); toast("Document removed"); });
  const docDrop = $("#bDocs").parentElement;
  docDrop.addEventListener("dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); docDrop.classList.add("drag"); } });
  docDrop.addEventListener("dragleave", (e) => { if (!docDrop.contains(e.relatedTarget)) docDrop.classList.remove("drag"); });
  docDrop.addEventListener("drop", (e) => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); e.stopPropagation(); docDrop.classList.remove("drag"); addDocFiles([...e.dataTransfer.files]); });
  $("#bAddK").addEventListener("click", () => {
    readForm(); draft.knowledge.push({ q: "", a: "" }); renderKnowledge();
    const items = $$(".k-item"); $('[data-kf="q"]', items[items.length - 1]).focus();
  });
  function tryPreview(msg) { if (!msg.trim()) return; readForm(); renderPreview(msg.trim()); $("#pvInput").value = ""; }
  $("#pvSend").addEventListener("click", () => tryPreview($("#pvInput").value));
  $("#pvInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tryPreview($("#pvInput").value); } });
  $("#pvChat").addEventListener("click", (e) => { const b = e.target.closest("[data-pvtry]"); if (b) tryPreview(b.dataset.pvtry); });

  $("#bForm").addEventListener("submit", (e) => {
    e.preventDefault();
    readForm();
    if (docBusy) return toast("Wait a moment, your documents are still being read");
    if (!draft.name) { F().name.focus(); return toast("Give your agent a name"); }
    draft.knowledge = draft.knowledge.filter((k) => k.q && k.a);
    if (editingId) {
      const i = state.custom.findIndex((c) => c.id === editingId);
      state.custom[i] = { ...draft, id: editingId, ts: state.custom[i].ts, updated: Date.now() };
      toast(`${draft.name} updated`);
    } else {
      const id = "c_" + uid();
      state.custom.push({ ...draft, id, ts: Date.now() });
      editingId = id;
      toast(`${draft.name} is ready. Say hi!`);
    }
    const id = editingId;
    syncCustom(); save(); closeBuilder(); setView("chat", id);
  });
  $("#bDelete").addEventListener("click", () => {
    const c = state.custom.find((x) => x.id === editingId); if (!c) return;
    if (!confirm(`Delete ${c.name}? Its chat history will be removed too.`)) return;
    state.custom = state.custom.filter((x) => x.id !== c.id);
    delete state.chats[c.id]; if (state.paused) delete state.paused[c.id];
    syncCustom();
    if (state.agent === c.id) state.agent = "scout";
    save(); closeBuilder(); setView("chat"); toast(`${c.name} deleted`);
  });
  $("#bClose").addEventListener("click", closeBuilder);
  $("#bCancel").addEventListener("click", closeBuilder);
  $("#builder").addEventListener("mousedown", (e) => { if (e.target.id === "builder") closeBuilder(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#builder").hidden) closeBuilder(); });

  // ---------- Real AI (through our server) ----------
  // The API key stays on the server. The page only learns whether AI is available.
  let aiCtrl = null;
  function checkAI() {
    if (!location.protocol.startsWith("http")) return;
    fetch("/api/health", { cache: "no-store" }).then((r) => r.json()).then((j) => {
      AI.on = !!j.ai; AI.label = j.provider || "AI"; AI.search = !!j.search;
      initCloud(j.cloud);
      renderBar();
      if (!chat().length) renderThread();
    }).catch(() => { AI.on = false; renderBar(); });
  }
  // ---------- Live market card ----------
  const fmtMoney = (v, cur) => { if (typeof v !== "number" || !isFinite(v)) return "—"; try { return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD", maximumFractionDigits: v >= 100 ? 2 : 4 }).format(v); } catch { return v.toFixed(2); } };
  const fmtBig = (v, cur) => { if (typeof v !== "number" || !isFinite(v)) return "—"; try { return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD", notation: "compact", maximumFractionDigits: 2 }).format(v); } catch { return String(Math.round(v)); } };
  // Compact live rows for a watchlist brief: one line per ticker.
  function briefRowsHtml(list) {
    const ok = (Array.isArray(list) ? list : []).filter((x) => x && typeof x.price === "number" && typeof x.symbol === "string").slice(0, 8);
    if (!ok.length) return "";
    return `<div class="brief-rows">${ok.map((x, i) => { const up = (x.changePct || 0) >= 0, cur = /^[A-Z]{3}$/.test(x.currency || "") ? x.currency : "USD";
      return `<div class="br ${up ? "up" : "down"}" style="animation-delay:${i * 60}ms"><b>${esc(x.symbol)}</b><span class="br-n">${esc(String(x.name || "").slice(0, 34))}</span><span class="br-p">${fmtMoney(x.price, cur)}</span>${typeof x.changePct === "number" ? `<span class="br-c">${up ? "+" : ""}${x.changePct.toFixed(2)}%</span>` : ""}</div>`; }).join("")}<div class="br-foot"><span class="mk-live">Live</span> Finnhub data, information not advice</div></div>`;
  }
  // Two stocks side by side, straight from the live data. The year-high gap is computed here from the same numbers.
  function compareHtml(pair) {
    const [a, b] = pair, cur = (x) => (/^[A-Z]{3}$/.test(x.currency || "") ? x.currency : "USD");
    const pct = (v) => (typeof v === "number" ? `<span class="${v >= 0 ? "up" : "down"}">${v >= 0 ? "+" : ""}${v.toFixed(2)}%</span>` : "—");
    const gap = (x) => (typeof x.week52High === "number" && x.week52High > 0 ? ((x.price / x.week52High) - 1) * 100 : null);
    const rows = [
      ["Price", (x) => fmtMoney(x.price, cur(x))],
      ["Today", (x) => pct(x.changePct)],
      ["Day range", (x) => (typeof x.low === "number" ? `${fmtMoney(x.low, cur(x))} – ${fmtMoney(x.high, cur(x))}` : "—")],
      ["Year range", (x) => (typeof x.week52Low === "number" ? `${fmtMoney(x.week52Low, cur(x))} – ${fmtMoney(x.week52High, cur(x))}` : "—")],
      ["From year high", (x) => pct(gap(x))],
      ["Market cap", (x) => fmtBig(x.marketCap, cur(x))],
      ["P/E", (x) => (typeof x.pe === "number" ? x.pe.toFixed(1) : "—")],
    ];
    return `<div class="cmp"><div class="cmp-head"><span class="mk-live">Live</span><b>${esc(a.symbol)}</b><span class="cmp-vs">vs</span><b>${esc(b.symbol)}</b></div>
      <table><thead><tr><th></th><th>${esc(String(a.name || a.symbol).slice(0, 28))}</th><th>${esc(String(b.name || b.symbol).slice(0, 28))}</th></tr></thead>
      <tbody>${rows.map(([l, fn]) => `<tr><td>${l}</td><td>${fn(a)}</td><td>${fn(b)}</td></tr>`).join("")}</tbody></table>
      <div class="cmp-foot">Finnhub data, information not advice</div></div>`;
  }
  function marketCardsHtml(list) {
    const ok = (Array.isArray(list) ? list : []).filter((s) => s && typeof s.price === "number" && typeof s.symbol === "string").slice(0, 2);
    if (!ok.length) return "";
    if (ok.length === 2 && ok[0].symbol !== ok[1].symbol) return compareHtml(ok);
    return `<div class="mk-cards">${ok.map((s, i) => {
      const up = (s.changePct || 0) >= 0, cur = /^[A-Z]{3}$/.test(s.currency || "") ? s.currency : "USD";
      const hasRange = typeof s.week52High === "number" && typeof s.week52Low === "number" && s.week52High > s.week52Low;
      const pos = hasRange ? Math.max(0, Math.min(100, ((s.price - s.week52Low) / (s.week52High - s.week52Low)) * 100)) : 50;
      return `<div class="mk ${up ? "up" : "down"}" style="animation-delay:${i * 90}ms">
        <div class="mk-top"><span class="mk-sym">${esc(s.symbol)}</span><span class="mk-name">${esc(String(s.name || "").slice(0, 40))}</span><span class="mk-live">Live</span></div>
        <div class="mk-price"><b>${fmtMoney(s.price, cur)}</b>${typeof s.changePct === "number" ? `<span class="mk-chg">${icon("arrow-up")}${up ? "+" : ""}${s.changePct.toFixed(2)}%</span>` : ""}</div>
        ${hasRange ? `<div class="mk-range"><span class="mk-l">Year range</span><div class="mk-bar"><i style="left:${pos.toFixed(1)}%"></i></div><small><span>${fmtMoney(s.week52Low, cur)}</span><span>${fmtMoney(s.week52High, cur)}</span></small></div>` : ""}
        <div class="mk-stats"><span><small>Market cap</small>${fmtBig(s.marketCap, cur)}</span><span><small>P/E</small>${typeof s.pe === "number" ? s.pe.toFixed(1) : "—"}</span><span><small>Today</small>${fmtMoney(s.low, cur)} – ${fmtMoney(s.high, cur)}</span></div>
        <div class="mk-foot">Live market data · not financial advice</div></div>`;
    }).join("")}</div>`;
  }
  // Company snapshot: last reported fundamentals and up to three peers, from Finnhub
  function snapshotHtml(s) {
    if (!s || typeof s.symbol !== "string" || !s.metrics) return "";
    const M = s.metrics, f = (v, u) => (typeof v === "number" ? (u === "%" ? (v > 0 ? "+" : "") + v.toFixed(1) + "%" : v.toFixed(u === "x" ? 1 : 2) + (u === "x" ? "x" : "")) : "—");
    const tone = (v, u) => (u === "%" && typeof v === "number" ? (v >= 0 ? "up" : "down") : "");
    const G = [["Growth", [["Revenue, 12 months", "revenueGrowthTTMYoy", "%"], ["Revenue, last quarter", "revenueGrowthQuarterlyYoy", "%"], ["EPS, 12 months", "epsGrowthTTMYoy", "%"]]],
      ["Profitability", [["Gross margin", "grossMarginTTM", "m"], ["Operating margin", "operatingMarginTTM", "m"], ["Net margin", "netProfitMarginTTM", "m"], ["Return on equity", "roeTTM", "m"]]],
      ["Valuation", [["P/E, 12 months", "peTTM", "x"], ["Forward P/E", "forwardPE", "x"], ["Price to sales", "psTTM", "x"]]],
      ["Balance sheet and risk", [["Debt to equity", "totalDebt/totalEquityQuarterly", "r"], ["Current ratio", "currentRatioQuarterly", "r"], ["Beta", "beta", "r"], ["Price, 52 weeks", "52WeekPriceReturnDaily", "%"]]]];
    const cell = (v, u) => u === "m" ? (typeof v === "number" ? v.toFixed(1) + "%" : "—") : u === "r" ? (typeof v === "number" ? v.toFixed(2) : "—") : f(v, u);
    const groups = G.map(([title, rows]) => { const items = rows.filter(([, k]) => typeof M[k] === "number"); return items.length ? `<div class="snap-g"><span class="snap-gt">${title}</span>${items.map(([l, k, u]) => `<div class="snap-row"><span>${l}</span><b class="${tone(M[k], u)}">${cell(M[k], u)}</b></div>`).join("")}</div>` : ""; }).join("");
    const peers = (s.peers || []).filter((p) => p && typeof p.symbol === "string");
    const pt = peers.length ? `<table class="snap-peers"><thead><tr><th>Peers</th><th>Revenue growth</th><th>Net margin</th><th>P/E</th></tr></thead><tbody>${[{ symbol: s.symbol, revenueGrowth: M.revenueGrowthTTMYoy, netMargin: M.netProfitMarginTTM, pe: M.peTTM, me: 1 }, ...peers].map((p) => `<tr${p.me ? ' class="me"' : ""}><td>${esc(p.symbol)}</td><td class="${tone(p.revenueGrowth, "%")}">${f(p.revenueGrowth, "%")}</td><td>${typeof p.netMargin === "number" ? p.netMargin.toFixed(1) + "%" : "—"}</td><td>${typeof p.pe === "number" ? p.pe.toFixed(1) : "—"}</td></tr>`).join("")}</tbody></table>` : "";
    return `<div class="snap"><div class="earn-head"><span class="mk-live">Snapshot</span><b>${esc(s.symbol)}</b><span class="earn-next">Latest reported figures, growth year over year</span></div><div class="snap-grid">${groups}</div>${pt}<div class="cmp-foot">Finnhub data, information not advice</div></div>`;
  }
  function readJsonHeader(r, name) {
    const raw = r.headers.get(name); if (!raw) return null;
    try { const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)); const v = JSON.parse(new TextDecoder().decode(bytes)); return Array.isArray(v) && v.length ? v.slice(0, 2) : null; } catch { return null; }
  }
  const fmtDate = (d) => { try { return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }); } catch { return d; } };
  // Earnings: the last four quarters (actual vs estimate) and the next report date, straight from Finnhub.
  function earningsHtml(list) {
    const ok = (Array.isArray(list) ? list : []).filter((e) => e && typeof e.symbol === "string").slice(0, 2);
    if (!ok.length) return "";
    const n = (v) => (typeof v === "number" ? v.toFixed(2) : "—");
    return ok.map((e) => `<div class="earn"><div class="earn-head"><span class="mk-live">Earnings</span><b>${esc(e.symbol)}</b>${e.next ? `<span class="earn-next">Next report ${esc(fmtDate(e.next.date))}${e.next.hour ? " · " + esc(e.next.hour) : ""}${typeof e.next.epsEstimate === "number" ? " · EPS est. " + n(e.next.epsEstimate) : ""}</span>` : ""}</div>
      ${(e.history || []).length ? `<table><thead><tr><th>Quarter</th><th>Estimate</th><th>Actual</th><th>Result</th></tr></thead><tbody>${e.history.map((q) => { const beat = typeof q.actual === "number" && typeof q.estimate === "number" ? q.actual >= q.estimate : null; return `<tr><td>Q${esc(String(q.quarter))} ${esc(String(q.year))}</td><td>${n(q.estimate)}</td><td>${n(q.actual)}</td><td>${beat === null ? "—" : `<span class="${beat ? "up" : "down"}">${beat ? "Beat" : "Miss"}${typeof q.surprisePct === "number" ? " " + (q.surprisePct >= 0 ? "+" : "") + q.surprisePct.toFixed(1) + "%" : ""}</span>`}</td></tr>`; }).join("")}</tbody></table>` : ""}
      <div class="cmp-foot">Finnhub data, EPS per share, information not advice</div></div>`).join("");
  }
  function readMarketHeader(r) {
    const raw = r.headers.get("x-market");
    if (!raw) return null;
    try { const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)); const list = JSON.parse(new TextDecoder().decode(bytes)); return Array.isArray(list) ? list.slice(0, 2) : null; } catch { return null; }
  }

  const aboutText = () => (state.profile && typeof state.profile.about === "string" ? state.profile.about.trim().slice(0, 800) : "");
  async function streamAI(agentId, body, onTool = () => {}) {
    const a = AGENTS[agentId];
    const recent = chat(agentId).slice(-14);
    const withFile = [...recent].reverse().find((m) => ATTACH.has(m.id));
    const history = recent.map((m) => {
      const bin = m.role === "user" && m.file && (m.file.kind === "pdf" || m.file.kind === "image");
      const content = bin ? `${m.text}\n\n(${m.file.kind === "pdf" ? "PDF" : "Image"} attached: ${m.file.name}${ATTACH.has(m.id) ? "" : ", no longer available to read again"})`
        : m.role === "user" && m.file ? `The user shared the file "${m.file.name}":\n\n${m.input || ""}` : m.text;
      return { role: m.role === "user" ? "user" : "assistant", content: content.slice(0, 12000), ...(m === withFile ? { attachment: ATTACH.get(m.id) } : {}) };
    });
    const users = recent.filter((m) => m.role === "user");
    const picked = a.custom ? pickDocs(a.def, users.slice(-2).map((m) => m.text || "").join(" ")) : null;
    AI.lastRefs = picked ? picked.refs : null;
    const about = aboutText();
    const payload = a.custom ? { agentId: "custom", agent: sanitizeAgent(a.def), messages: history, ...(picked ? { docs: picked.items } : {}), ...(about ? { about } : {}) } : { agentId, messages: history, ...(about ? { about } : {}) };
    aiCtrl = new AbortController();
    let text = "";
    try {
      const token = await Cloud.token();
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(payload), signal: aiCtrl.signal });
      const left = r.headers.get("x-quota-remaining");
      if (left !== null) AI.left = Number(left);
      AI.lastMarket = readMarketHeader(r);
      if (AI.lastMarket) body.insertAdjacentHTML("beforebegin", marketCardsHtml(AI.lastMarket));
      AI.lastSnap = readJsonHeader(r, "x-snapshot");
      AI.lastEarnings = readJsonHeader(r, "x-earnings");
      if (AI.lastEarnings) body.insertAdjacentHTML("beforebegin", earningsHtml(AI.lastEarnings));
      if (AI.lastSnap) body.insertAdjacentHTML("beforebegin", snapshotHtml(AI.lastSnap[0]));
      const type = r.headers.get("content-type") || "";
      if (type.includes("application/json")) {
        const j = await r.json().catch(() => ({}));
        throw Object.assign(new Error(j.error || "AI request failed"), { blocked: j.error === "blocked", code: j.error });
      }
      if (!r.ok || !r.body) throw new Error("AI request failed");
      const reader = r.body.getReader(), dec = new TextDecoder();
      const CTRL = "\u001e"; let pend = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        pend += dec.decode(value, { stream: true });
        // Split answer text from tool step lines ("\u001e" + JSON + newline)
        for (;;) {
          const i = pend.indexOf(CTRL);
          if (i < 0) { text += pend; pend = ""; break; }
          text += pend.slice(0, i);
          const nl = pend.indexOf("\n", i);
          if (nl < 0) { pend = pend.slice(i); break; }
          try { onTool(JSON.parse(pend.slice(i + 1, nl))); } catch {}
          pend = pend.slice(nl + 1);
        }
        body.innerHTML = md(hideMeta(text)); body.classList.add("cursor");
        if ($("#scroll").scrollHeight - $("#scroll").scrollTop - $("#scroll").clientHeight < 160) scrollDown(true);
      }
      body.classList.remove("cursor");
      const meta = parseReplyMeta(text);
      body.innerHTML = md(meta.text);
      if (!meta.text) throw new Error("Empty reply");
      return { text: meta.text, aborted: false, next: meta.next, remember: meta.remember };
    } catch (err) {
      body.classList.remove("cursor");
      if (err.name === "AbortError" && text.trim()) return { text: parseReplyMeta(text).text || "(stopped)", aborted: true };
      if (err.name === "AbortError") return { text: "(stopped)", aborted: true };
      throw err;
    } finally { aiCtrl = null; }
  }

  // ---------- Cloud account + sync (Supabase) ----------
  // Signed-in users get their chats, saved items, tasks, custom agents and pauses on every device.
  // Each user can only read and write their own row (enforced by the database, not just the page).
  const SYNC_KEYS = ["chats", "history", "conv", "profile", "saved", "tasks", "custom", "paused"];
  const META_KEY = "nexa-sync-meta";
  const readMeta = () => { try { return JSON.parse(localStorage.getItem(META_KEY) || "{}") || {}; } catch { return {}; } };
  const writeMeta = (m) => { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch {} };
  const cloudData = () => Object.fromEntries(SYNC_KEYS.map((k) => [k, state[k]]));

  function initCloud(cfg) {
    if (!cfg || Cloud.sb) return;
    if (!window.supabase || !window.supabase.createClient) return; // script blocked or offline: stay local
    Cloud.cfg = cfg;
    Cloud.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    Cloud.token = async () => { try { const { data } = await Cloud.sb.auth.getSession(); return data.session?.access_token || null; } catch { return null; } };
    $("#accountBtn").hidden = false;
    Cloud.sb.auth.onAuthStateChange((event, session) => {
      const user = session?.user || null;
      const changed = (user && user.id) !== (Cloud.user && Cloud.user.id);
      Cloud.user = user;
      if (!user) setSync("off");
      renderAccount();
      renderBar(); // header switches between "sign in for AI" and "online"
      if (event === "PASSWORD_RECOVERY") return openAccount("newpass");
      if (user && changed) setTimeout(() => pullAndMerge(), 0);
    });
  }

  function updateAccBtn() {
    const s = Cloud.status;
    $("#accDot").className = "acc-dot " + (Cloud.user ? s : "");
    $("#accLabel").textContent = !Cloud.user ? "Sign in to sync"
      : s === "syncing" ? "Syncing…" : s === "error" ? "Sync paused · retrying" : (Cloud.user.email || "Signed in");
  }
  function setSync(status) {
    Cloud.status = status;
    updateAccBtn();
    if (!$("#accountModal").hidden && Cloud.user && accMode === "account") renderAccount();
  }

  // Union of two copies: nothing is lost when a device syncs for the first time.
  const newer = (x, y) => ((y.updated || y.doneAt || y.ts || 0) > (x.updated || x.doneAt || x.ts || 0) ? y : x);
  function mergeLists(a = [], b = []) {
    const map = new Map();
    for (const item of [...a, ...b]) if (item && item.id) map.set(item.id, map.has(item.id) ? newer(map.get(item.id), item) : item);
    return [...map.values()];
  }
  function mergeStates(a, b) {
    const chats = { ...(b.chats || {}) };
    for (const [id, msgs] of Object.entries(a.chats || {})) chats[id] = mergeLists(chats[id], msgs).sort((x, y) => (x.ts || 0) - (y.ts || 0));
    return {
      chats,
      saved: mergeLists(a.saved, b.saved).sort((x, y) => (y.ts || 0) - (x.ts || 0)),
      tasks: mergeLists(a.tasks, b.tasks).sort((x, y) => (y.ts || 0) - (x.ts || 0)),
      custom: mergeLists(a.custom, b.custom).sort((x, y) => (x.ts || 0) - (y.ts || 0)),
      paused: { ...(b.paused || {}), ...(a.paused || {}) },
    };
  }
  function applyCloud(d) {
    Cloud.applying = true;
    for (const k of SYNC_KEYS) state[k] = d && d[k] !== undefined ? d[k] : JSON.parse(JSON.stringify(DEFAULT[k]));
    syncCustom();
    if (!AGENTS[state.agent]) state.agent = "scout";
    save();
    Cloud.applying = false;
    if (!busy) { renderNav(); renderBar(); renderThread(); renderWs(); }
  }

  async function push() {
    if (!Cloud.user || busy) { if (Cloud.user) { clearTimeout(Cloud.pushTimer); Cloud.pushTimer = setTimeout(push, 1500); } return; }
    clearTimeout(Cloud.pushTimer);
    setSync("syncing");
    const now = new Date().toISOString();
    const { error } = await Cloud.sb.from("user_state").upsert({ user_id: Cloud.user.id, data: cloudData(), updated_at: now });
    if (error) { console.warn("[sync] push", error.message); setSync("error"); Cloud.pushTimer = setTimeout(push, 15000); return; }
    writeMeta({ userId: Cloud.user.id, syncedAt: Date.parse(now), dirty: false });
    setSync("synced");
  }
  function onSaved() {
    if (Cloud.applying || !Cloud.user) return;
    writeMeta({ ...readMeta(), dirty: true });
    clearTimeout(Cloud.pushTimer);
    Cloud.pushTimer = setTimeout(push, 1500);
  }
  async function pullAndMerge() {
    if (!Cloud.user || busy) return;
    setSync("syncing");
    const { data, error } = await Cloud.sb.from("user_state").select("data, updated_at").eq("user_id", Cloud.user.id).maybeSingle();
    if (error) { console.warn("[sync] pull", error.message); return setSync("error"); }
    const meta = readMeta();
    if (!data) return push(); // first sign-in anywhere: upload what this device has
    const cloudAt = Date.parse(data.updated_at) || 0;
    if (meta.userId !== Cloud.user.id) {
      // This device has never synced with this account: merge both sides, then upload the result.
      applyCloud(mergeStates(cloudData(), data.data || {}));
      toast("Signed in. Your data is now synced");
      return push();
    }
    if (cloudAt > (meta.syncedAt || 0) + 500) {
      // Another device saved newer data.
      if (meta.dirty) { applyCloud(mergeStates(cloudData(), data.data || {})); return push(); }
      applyCloud(data.data || {});
      writeMeta({ userId: Cloud.user.id, syncedAt: cloudAt, dirty: false });
      return setSync("synced");
    }
    return meta.dirty ? push() : setSync("synced");
  }
  // Pick up changes from other devices when coming back to the tab, and once a minute.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Cloud.user) pullAndMerge(); });
  setInterval(() => { if (Cloud.user && document.visibilityState === "visible") pullAndMerge(); }, 60000);

  // Account dialog
  let accMode = "signin", accMsg = null;
  function openAccount(mode) {
    accMode = mode || (Cloud.user ? "account" : "signin"); accMsg = null;
    closePal(); $("#accountModal").hidden = false; renderAccount();
    setTimeout(() => { const i = $("#accBody input"); if (i) i.focus(); }, 50);
  }
  function renderAccount() {
    if ($("#accountModal").hidden && accMode !== "newpass") { updateAccBtn(); return; }
    const msg = accMsg ? `<div class="acc-msg ${accMsg.ok ? "ok" : "err"}">${esc(accMsg.text)}</div>` : "";
    const box = $("#accBody");
    if (Cloud.user && accMode !== "newpass") {
      const u = Cloud.user, meta = readMeta();
      const st = Cloud.status === "synced" ? `Synced ${when(meta.syncedAt || Date.now())}` : Cloud.status === "syncing" ? "Syncing now…" : Cloud.status === "error" ? "Could not reach the cloud. Retrying soon." : "Ready";
      $("#accTitle").textContent = "Your account";
      box.innerHTML = `<div class="acc-card"><div class="big">${esc((u.email || "?")[0].toUpperCase())}</div><div style="min-width:0"><b>${esc(u.email || "")}</b><small>${icon("cloud", "sm")} ${esc(st)}</small></div></div>
        <ul class="acc-points"><li>${esc(AI.label)} replies included every day${typeof AI.left === "number" ? ` · <b>${AI.left > 12 ? "plenty" : AI.left === 0 ? "none" : numWord(AI.left)}</b> left today` : ""}</li><li>Chats, saved items, tasks and custom agents follow you to every device</li><li>Only you can read your data</li></ul>${msg}
        <div class="lite-actions"><button type="button" class="icon-btn" data-acc="signout">Sign out</button><button type="button" class="b-save" data-acc="syncnow">${icon("cloud")} Sync now</button></div>
        <details class="acc-danger"><summary>Delete my account</summary>
          <p>This permanently deletes your account, your synced chats, tasks, saved items, custom agents and the share links you made. It cannot be undone.</p>
          <label class="acc-check"><input type="checkbox" id="accWipeLocal" checked /> Also remove my data from this device</label>
          <label class="acc-form" style="gap:6px">Type <b style="text-transform:none">delete</b> to confirm<input id="accDelConfirm" autocomplete="off" /></label>
          <button type="button" class="acc-del" data-acc="delete">Delete account forever</button>
        </details>
        <p class="acc-legal"><a href="privacy.html" target="_blank">Privacy Policy</a> · <a href="terms.html" target="_blank">Terms</a></p>`;
      return updateAccBtn();
    }
    const tabs = accMode === "signin" || accMode === "signup"
      ? `<div class="acc-tabs"><button type="button" class="${accMode === "signin" ? "sel" : ""}" data-acc-mode="signin">Sign in</button><button type="button" class="${accMode === "signup" ? "sel" : ""}" data-acc-mode="signup">Create account</button></div>` : "";
    const forms = {
      signin: `<label>Email<input name="email" type="email" autocomplete="email" required /></label><label>Password<input name="password" type="password" autocomplete="current-password" required /></label>${msg}<button class="b-save" type="submit">Sign in</button><button type="button" class="acc-link" data-acc-mode="forgot">Forgot your password?</button>`,
      signup: `<label>Email<input name="email" type="email" autocomplete="email" required /></label><label>Password <span style="text-transform:none;letter-spacing:0;font-weight:400">· at least eight characters</span><input name="password" type="password" autocomplete="new-password" minlength="8" required /></label>${msg}<p class="acc-agree">By creating an account you agree to the <a href="terms.html" target="_blank">Terms</a> and <a href="privacy.html" target="_blank">Privacy Policy</a>. Messages you send to the AI are processed by Google Gemini.</p><button class="b-save" type="submit">Create account</button>`,
      forgot: `<p class="lite-sub" style="margin:0">Enter your email and we will send you a link to set a new password.</p><label>Email<input name="email" type="email" autocomplete="email" required /></label>${msg}<button class="b-save" type="submit">Send reset link</button><button type="button" class="acc-link" data-acc-mode="signin">Back to sign in</button>`,
      newpass: `<p class="lite-sub" style="margin:0">Choose a new password for your account.</p><label>New password<input name="password" type="password" autocomplete="new-password" minlength="8" required /></label>${msg}<button class="b-save" type="submit">Save new password</button>`,
    };
    $("#accTitle").textContent = { signin: "Sign in to sync", signup: "Create your account", forgot: "Reset your password", newpass: "Set a new password" }[accMode];
    box.innerHTML = `${tabs}${accMode === "signin" || accMode === "signup" ? `<p class="lite-sub" style="margin:0 0 12px">Keep your chats, agents and tasks in sync on every device.</p>` : ""}<form class="acc-form" id="accForm" novalidate>${forms[accMode]}</form>`;
    if (accMode === "newpass") $("#accountModal").hidden = false;
  }
  const friendly = (e) => {
    const m = (e && e.message) || "";
    if (/invalid login credentials/i.test(m)) return "That email and password do not match. Try again or reset your password.";
    if (/email not confirmed/i.test(m)) return "Please confirm your email first. Check your inbox (and spam folder) for the link.";
    if (/already registered|already exists/i.test(m)) return "There is already an account with this email. Sign in instead.";
    if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a little and try again.";
    if (/password/i.test(m) && /(short|least|weak)/i.test(m)) return "Please choose a longer, stronger password.";
    if (/fetch|network/i.test(m)) return "Could not reach the server. Check your connection.";
    return m || "Something went wrong. Please try again.";
  };
  $("#accountBtn").addEventListener("click", () => openAccount());
  $("#accBody").addEventListener("click", async (e) => {
    const m = e.target.closest("[data-acc-mode]");
    if (m) { accMode = m.dataset.accMode; accMsg = null; renderAccount(); const i = $("#accBody input"); if (i) i.focus(); return; }
    const a = e.target.closest("[data-acc]");
    if (!a) return;
    if (a.dataset.acc === "syncnow") { await pullAndMerge(); return; }
    if (a.dataset.acc === "delete") {
      if (($("#accDelConfirm").value || "").trim().toLowerCase() !== "delete") { accMsg = { ok: false, text: 'Type "delete" in the box to confirm.' }; return renderAccount(); }
      const wipe = $("#accWipeLocal").checked;
      a.disabled = true; a.textContent = "Deleting…";
      const token = await Cloud.token();
      const r = await fetch("/api/account/delete", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
      const j = r ? await r.json().catch(() => ({})) : {};
      if (!r || !r.ok) { accMsg = { ok: false, text: j.error || "Could not delete the account. Check your connection." }; return renderAccount(); }
      await Cloud.sb.auth.signOut().catch(() => {});
      writeMeta({});
      if (wipe) { Cloud.applying = true; applyCloud({}); Cloud.applying = false; }
      accMode = "signin"; accMsg = { ok: true, text: "Your account and its cloud data are deleted." }; renderAccount();
      return;
    }
    if (a.dataset.acc === "signout") {
      await Cloud.sb.auth.signOut();
      writeMeta({});
      accMode = "signin"; accMsg = { ok: true, text: "Signed out. Your data stays on this device too." }; renderAccount();
    }
  });
  $("#accBody").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("button[type=submit]");
    const email = f.email ? f.email.value.trim() : "", password = f.password ? f.password.value : "";
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { accMsg = { ok: false, text: "Please enter a valid email." }; return renderAccount(); }
    if ((accMode === "signup" || accMode === "newpass") && password.length < 8) { accMsg = { ok: false, text: "Use at least eight characters for your password." }; return renderAccount(); }
    btn.disabled = true; btn.textContent = "Please wait…";
    const back = `${location.origin}/agents.html`;
    let res;
    if (accMode === "signin") res = await Cloud.sb.auth.signInWithPassword({ email, password });
    else if (accMode === "signup") res = await Cloud.sb.auth.signUp({ email, password, options: { emailRedirectTo: back } });
    else if (accMode === "forgot") res = await Cloud.sb.auth.resetPasswordForEmail(email, { redirectTo: back });
    else res = await Cloud.sb.auth.updateUser({ password });
    if (res.error) { accMsg = { ok: false, text: friendly(res.error) }; return renderAccount(); }
    if (accMode === "signin") { accMode = "account"; accMsg = null; renderAccount(); toast("Signed in"); return; }
    if (accMode === "signup") {
      if (res.data.session) { accMode = "account"; accMsg = null; renderAccount(); return; }
      accMode = "signin"; accMsg = { ok: true, text: `Almost done! We sent a confirmation link to ${email}. Open it, then sign in here.` }; return renderAccount();
    }
    if (accMode === "forgot") { accMode = "signin"; accMsg = { ok: true, text: `If an account exists for ${email}, a reset link is on its way.` }; return renderAccount(); }
    accMode = "account"; accMsg = { ok: true, text: "Your new password is saved." }; renderAccount();
  });

  // ---------- Files: attach or drag & drop ----------
  const MAX_FILE = 1024 * 1024;
  const TEXT_EXT = /\.(txt|md|markdown)$/i, DATA_EXT = /\.(csv|tsv)$/i;
  function parseNumber(raw, delim) {
    let v = String(raw).trim().replace(/^"|"$/g, "").replace(/[^\d,.\-]/g, "");
    if (!/\d/.test(v)) return NaN;
    const lastDot = v.lastIndexOf("."), lastComma = v.lastIndexOf(",");
    if (lastDot > -1 && lastComma > -1) v = lastComma > lastDot ? v.replace(/\./g, "").replace(",", ".") : v.replace(/,/g, "");
    else if (lastComma > -1) v = delim !== "," && /,\d{1,2}$/.test(v) ? v.replace(",", ".") : v.replace(/,/g, "");
    else if ((v.match(/\./g) || []).length > 1) v = v.replace(/\./g, "");
    return parseFloat(v);
  }
  function splitRow(line, delim) {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === delim && !q) { out.push(cur); cur = ""; }
      else cur += ch;
    }
    out.push(cur);
    return out.map((c) => c.trim());
  }
  // Finds a label column and a number column in CSV/TSV text.
  function csvPairs(text) {
    const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
    if (lines.length < 2) return { pairs: [] };
    const first = lines[0];
    const delim = ["\t", ";", ","].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = lines.map((l) => splitRow(l, delim));
    const cols = Math.max(...rows.map((r) => r.length));
    const isNum = (v) => Number.isFinite(parseNumber(v, delim)) && /^[\s"$€£¥₹Rp.,\d%-]+$/i.test(String(v).replace(/rp/i, ""));
    const headerRow = rows[0].some((c, i) => c && !isNum(c) && rows.slice(1, 6).some((r) => isNum(r[i] || "")));
    const body = headerRow ? rows.slice(1) : rows;
    const ratio = (i) => body.filter((r) => isNum(r[i] || "")).length / body.length;
    let valueCol = -1, labelCol = -1;
    for (let i = 0; i < cols; i++) if (valueCol < 0 && ratio(i) >= 0.7 && !(i === 0 && cols > 1 && ratio(1) >= 0.7 && headerRow && /year|tahun|id|no/i.test(rows[0][0]))) valueCol = i;
    for (let i = 0; i < cols; i++) if (i !== valueCol && labelCol < 0 && ratio(i) < 0.7) labelCol = i;
    if (valueCol < 0) return { pairs: [] };
    if (labelCol < 0) labelCol = valueCol === 0 ? 1 : 0;
    const pairs = body.map((r, i) => [String(r[labelCol] ?? "").replace(/^"|"$/g, "").slice(0, 24) || `Row ${E.numWord(i + 1)}`, parseNumber(r[valueCol] || "", delim)])
      .filter((p) => Number.isFinite(p[1]));
    return { pairs, rows: body.length, header: headerRow ? [rows[0][labelCol], rows[0][valueCol]] : null };
  }
  const looksLikeData = (text) => (text.match(/^[^\n:]{1,30}[:=,;\t]\s*-?[\d.,]+\s*$/gm) || []).length >= 3;

  function runFile(agentId, f) {
    const a = AGENTS[agentId], skill = skillOf(agentId), name = f.name;
    const custom = a && a.custom ? a.def : null;
    const tone = (r) => (custom ? { ...r, text: applyTone(r.text, custom) } : r);
    if (skill === "sage") {
      const p = DATA_EXT.test(name) ? csvPairs(f.content) : { pairs: [] };
      const pairs = p.pairs.length >= 3 ? p.pairs : csvPairs(f.content.replace(/[:=]/g, ",")).pairs;
      if (pairs.length < 3) return tone({ steps: [`Reading ${name}`, "Looking for a number column"], text: `I opened **${name}** but could not find a column of labels and a column of numbers.\n\n**Tip:** export your spreadsheet as CSV with a label column (like months or products) and a number column (like sales).` });
      const shown = pairs.slice(0, 24);
      const what = p.header && p.header[1] ? ` of **${p.header[1]}**${p.header[0] ? ` by ${p.header[0]}` : ""}` : "";
      const intro = `Analyzed **${name}**: ${E.numWord(Math.min(pairs.length, 13)) === "many" ? "many" : E.numWord(pairs.length)} rows${what}.${pairs.length > 24 ? " The chart shows the first part of the file." : ""}`;
      return tone(E.analyze(shown, intro, [`Reading ${name}`, "Detecting the columns", "Calculating the trend", "Checking for outliers", "Writing the insights"]));
    }
    const text = f.content.slice(0, 20000);
    const mapped = { scout: text, atlas: "Plan my week:\n" + text.split("\n").filter((l) => l.trim()).slice(0, 10).join("\n"), quill: "Polish: " + text.slice(0, 3000), echo: text, nova: text }[skill] || text;
    const r = custom ? runAgent(agentId, mapped) : E.run(skill, mapped);
    return { ...r, steps: [`Reading ${name}`, ...r.steps] };
  }

  // ---------- PDFs and images (read by the live AI) ----------
  // The file goes to the AI with the user's question. It is kept in memory only (never stored),
  // so follow-up questions in the same session can still see it.
  const MAX_PDF = 7 * 1024 * 1024, MAX_IMG = 25 * 1024 * 1024;
  const isBinaryFile = (f) => /\.(pdf|png|jpe?g|webp|heic|heif)$/i.test(f.name) || f.type === "application/pdf" || /^image\/(png|jpeg|webp|heic|heif)$/.test(f.type);
  const readB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(blob); });
  function loadImage(file) {
    return new Promise((res, rej) => { const url = URL.createObjectURL(file); const img = new Image(); img.onload = () => { URL.revokeObjectURL(url); res(img); }; img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("decode")); }; img.src = url; });
  }
  function drawScaled(img, max, quality) {
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
    const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  }
  async function prepImage(file) {
    try {
      const img = await loadImage(file);
      const big = drawScaled(img, 1600, 0.86);
      return { mime: "image/jpeg", data: big.split(",")[1], thumb: drawScaled(img, 220, 0.72) };
    } catch {
      // Formats the browser cannot draw (for example HEIC on most browsers) go as they are.
      const mime = /heif$/i.test(file.name) || file.type === "image/heif" ? "image/heif" : /heic$/i.test(file.name) || file.type === "image/heic" ? "image/heic" : file.type;
      if (!/^image\/(png|jpeg|webp|heic|heif)$/.test(mime)) throw new Error("type");
      return { mime, data: await readB64(file), thumb: "" };
    }
  }
  const defaultAsk = (at) => at.kind === "pdf" ? "Summarize this document: what it is about, the key points, and anything I should act on." : "What is in this image? Describe it and point out anything important.";
  function renderAttachChip() {
    const el = $("#attChip");
    if (!pendingAttach) { el.hidden = true; el.innerHTML = ""; updateSend(); return; }
    const at = pendingAttach;
    el.innerHTML = `${at.thumb ? `<img src="${at.thumb}" alt="" />` : `<span class="ac-ico">${icon(at.kind === "pdf" ? "file" : "image")}</span>`}<span class="ac-meta"><b>${esc(at.name)}</b><small>${at.kind === "pdf" ? "PDF · ask anything about it" : "Image · ask anything about it"}</small></span><button type="button" class="ac-x" aria-label="Remove file">${icon("x")}</button>`;
    el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
    updateSend();
  }
  function clearAttach() { pendingAttach = null; renderAttachChip(); }
  $("#attChip").addEventListener("click", (e) => { if (e.target.closest(".ac-x")) clearAttach(); });
  async function handleBinary(file) {
    const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
    if (!AI.on) return toast("Reading PDFs and images needs the live AI, which is not available right now.");
    if (isPaused(state.agent)) return toast(`${AGENTS[state.agent].name} is paused. Resume it first.`);
    if (file.size > (isPdf ? MAX_PDF : MAX_IMG)) return toast(isPdf ? "That PDF is too big. Try one under seven megabytes." : "That image is too big.");
    let prepared;
    try { prepared = isPdf ? { mime: "application/pdf", data: await readB64(file), thumb: "" } : await prepImage(file); }
    catch { return toast("Could not read that file. Try a PDF, PNG, JPG or WEBP."); }
    if (prepared.data.length > 9_800_000) return toast("That file is too big after encoding. Try a smaller one.");
    pendingAttach = { name: file.name.slice(0, 80), kind: isPdf ? "pdf" : "image", ...prepared };
    if (curMode() !== "chat") setTaskMode("chat"); // tasks take a goal; files go through chat
    renderAttachChip();
    $("#input").focus();
  }

  async function handleFile(file) {
    if (!file) return;
    if (busy) return toast("Wait for the current reply to finish");
    if (isBinaryFile(file)) return handleBinary(file);
    if (!TEXT_EXT.test(file.name) && !DATA_EXT.test(file.name) && !/^text\//.test(file.type)) return toast("I can read PDF, images, CSV, TSV, TXT and MD files. Save spreadsheets as CSV first.");
    if (file.size > MAX_FILE) return toast("That file is too big. Try one under a megabyte.");
    let content = "";
    try { content = await file.text(); } catch { return toast("Could not read that file"); }
    if (!content.trim()) return toast("That file is empty");
    const kind = DATA_EXT.test(file.name) || looksLikeData(content) ? "data" : "text";
    const skill = skillOf(state.agent);
    if (isPaused(state.agent)) return toast(`${AGENTS[state.agent].name} is paused. Resume it first.`);
    if (kind === "data" && skill !== "sage") { setView("chat", "sage"); toast("Data files go to Sage, so I switched you over"); }
    else if (kind === "text" && skill === "sage") { setView("chat", "scout"); toast("Switched to Scout to read your text"); }
    send(`Attached ${file.name}`, { file: { name: file.name.slice(0, 80), kind, content: content.slice(0, 50000) } });
  }
  $("#attachBtn").addEventListener("click", () => $("#attachFile").click());
  $("#attachFile").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; handleFile(f); });
  let dragDepth = 0;
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
  $("#chatView").addEventListener("dragenter", (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; $("#dropzone").hidden = false; });
  $("#chatView").addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); });
  $("#chatView").addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; $("#dropzone").hidden = true; } });
  $("#chatView").addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); dragDepth = 0; $("#dropzone").hidden = true;
    handleFile(e.dataTransfer.files[0]);
  });
  addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); }); // never navigate away on a missed drop
  addEventListener("drop", (e) => { if (hasFiles(e)) e.preventDefault(); });

  // ---------- Share a reply as an image ----------
  const SOLID = { scout: "#4cc3d4", quill: "#f2b45a", atlas: "#46e3a6", sage: "#93b6dc", echo: "#a191f2", nova: "#e597ad" };
  const CARD_STYLES = {
    aurora: { bg: "#0b0b14", text: "#f2f3f8", muted: "#a7adc2", line: "rgba(255,255,255,.12)", bar: ["#46e3a6", "#a191f2"] },
    midnight: { bg: "#0e1017", text: "#eceef5", muted: "#8b92a8", line: "#262b3b", bar: ["#a191f2", "#5a49b5"] },
    paper: { bg: "#f6f3ee", text: "#14130f", muted: "#6b665c", line: "#e2dcd1", bar: ["#ff5b2e", "#ff9a6b"] },
  };
  let cardMsg = null, cardAgent = null, cardFmt = "square", cardSty = "aurora";
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  }
  async function drawCard() {
    const cv = $("#cardCanvas"), ctx = cv.getContext("2d");
    const W = 1080, H = cardFmt === "story" ? 1920 : 1080, P = 84, S = CARD_STYLES[cardSty];
    cv.width = W; cv.height = H;
    try { await Promise.all(['600 44px "Space Grotesk"', '400 32px Inter', '600 32px Inter'].map((f) => document.fonts.load(f))); } catch {}
    // Background
    ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
    if (cardSty === "aurora") {
      [["rgba(139,123,255,.55)", W * .15, H * .1, W * .7], ["rgba(54,224,200,.35)", W * .95, H * .45, W * .6], ["rgba(255,111,181,.30)", W * .3, H * 1.05, W * .7]].forEach(([c, x, y, r]) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
    } else if (cardSty === "midnight") {
      ctx.strokeStyle = "rgba(255,255,255,.04)"; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 54) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }
    // Header
    const a = cardAgent;
    const color = a.custom ? (a.solid || "#46e3a6") : SOLID[cardAgent.id] || "#46e3a6";
    roundRect(ctx, P, P, 104, 104, 28); ctx.fillStyle = color + "40"; ctx.fill();
    ctx.font = '700 54px "Space Grotesk", Inter, sans-serif'; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText((a.name || "N").charAt(0).toUpperCase(), P + 52, P + 56);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = S.text; ctx.font = '600 46px "Space Grotesk", Inter, sans-serif'; ctx.fillText(a.name, P + 132, P + 48);
    ctx.fillStyle = S.muted; ctx.font = "400 28px Inter, sans-serif"; ctx.fillText(a.tag, P + 132, P + 90);
    // Body
    const chart = cardMsg.chart && cardMsg.chart.length ? cardMsg.chart : null;
    const square = cardFmt === "square", chartH = square ? 150 : 220;
    const footerY = H - P - 10, bottomLimit = footerY - 60 - (chart ? chartH + 70 : 0);
    let y = P + 190; const maxW = W - P * 2;
    const k = square ? (chart ? 0.78 : 1) : 1.2; // body text scale: tighter on square cards with charts, bigger on stories
    const px = (n) => Math.round(n * k);
    const blocks = cardMsg.text.split("\n");
    let cut = false;
    for (const raw of blocks) {
      if (y > bottomLimit) { cut = true; break; }
      const line = raw.trim();
      if (!line) { y += px(18); continue; }
      let font = `400 ${px(34)}px Inter, sans-serif`, color2 = S.text, indent = 0, lh = px(50), prefix = "", quote = false;
      let txt = line.replace(/\*\*(.+?)\*\*/g, "$1");
      if (/^\*\*[^*]+\*\*:?$/.test(line)) { font = `600 ${px(40)}px "Space Grotesk", Inter, sans-serif`; lh = px(56); y += 8; }
      else if (/^- /.test(line)) { txt = txt.slice(2); prefix = "•"; indent = px(40); }
      else if (/^>/.test(line)) { txt = txt.replace(/^>\s?/, ""); quote = true; indent = px(34); if (!txt) { y += 14; continue; } }
      ctx.font = font; ctx.fillStyle = color2;
      const lines = wrap(ctx, txt, maxW - indent);
      for (let i = 0; i < lines.length; i++) {
        if (y > bottomLimit) { cut = true; break; }
        if (prefix && i === 0) { ctx.fillStyle = color; ctx.fillText(prefix, P + 6, y); ctx.fillStyle = color2; }
        if (quote) { ctx.fillStyle = color; ctx.fillRect(P, y - px(36), 6, lh); ctx.fillStyle = color2; }
        ctx.fillText(lines[i], P + indent, y); y += lh;
      }
      if (cut) break;
    }
    if (cut) { ctx.fillStyle = S.muted; ctx.font = "400 30px Inter, sans-serif"; ctx.fillText("…", P, Math.min(y, bottomLimit + 40)); }
    // Chart
    if (chart) {
      const top = square ? footerY - 70 - chartH - 40 : Math.min(y + 60, footerY - 70 - chartH - 40), h = chartH, n = chart.length, gap = 14, bw = (maxW - gap * (n - 1)) / n;
      const max = Math.max(...chart.map((d) => d.value), 1);
      chart.forEach((d, i) => {
        const bh = Math.max(6, (d.value / max) * h), x = P + i * (bw + gap);
        const g = ctx.createLinearGradient(0, top + h - bh, 0, top + h); g.addColorStop(0, S.bar[0]); g.addColorStop(1, S.bar[1]);
        roundRect(ctx, x, top + h - bh, bw, bh, Math.min(10, bw / 3)); ctx.fillStyle = d.value === max ? color : g; ctx.fill();
        if (n <= 12) { ctx.fillStyle = S.muted; ctx.font = "400 22px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(d.label).slice(0, 8), x + bw / 2, top + h + 36); ctx.textAlign = "left"; }
      });
    }
    // Footer
    ctx.fillStyle = S.line; ctx.fillRect(P, footerY - 44, maxW, 2);
    ctx.fillStyle = S.muted; ctx.font = "500 26px Inter, sans-serif"; ctx.fillText("Made with Nexa Studio", P, footerY);
    ctx.textAlign = "right"; ctx.fillStyle = color; ctx.font = '600 30px "Space Grotesk", Inter, sans-serif'; ctx.fillText("Nexa", W - P, footerY); ctx.textAlign = "left";
  }
  function openCard(m, agentId) {
    cardMsg = m; cardAgent = { ...AGENTS[agentId], id: agentId };
    $("#cardModal").hidden = false; drawCard();
  }
  const cardBlob = () => new Promise((r) => $("#cardCanvas").toBlob(r, "image/png"));
  $("#cardFormat").addEventListener("click", (e) => { const b = e.target.closest("[data-fmt]"); if (!b) return; cardFmt = b.dataset.fmt; $$("#cardFormat button").forEach((x) => x.classList.toggle("sel", x === b)); drawCard(); });
  $("#cardStyle").addEventListener("click", (e) => { const b = e.target.closest("[data-sty]"); if (!b) return; cardSty = b.dataset.sty; $$("#cardStyle button").forEach((x) => x.classList.toggle("sel", x === b)); drawCard(); });
  $("#cardDownload").addEventListener("click", async () => {
    const blob = await cardBlob(); if (!blob) return toast("Could not create the image");
    const url = URL.createObjectURL(blob);
    const slug = cardAgent.name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "nexa";
    const el = Object.assign(document.createElement("a"), { href: url, download: `nexa-${slug}-${cardFmt}.png` });
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Image downloaded");
  });
  $("#cardCopy").addEventListener("click", async () => {
    try { const blob = await cardBlob(); await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); toast("Image copied. Paste it anywhere!"); }
    catch { toast("Your browser blocked copying images. Use Download instead."); }
  });

  // ---------- Install as an app ----------
  let installPrompt = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt = e; $("#installBtn").hidden = false; });
  addEventListener("appinstalled", () => { installPrompt = null; $("#installBtn").hidden = true; toast("Nexa is installed. Find it with your other apps"); });
  $("#installBtn").addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice && choice.outcome === "accepted") $("#installBtn").hidden = true;
    installPrompt = null;
  });

  // ---------- Read aloud (only when the user asks) ----------
  // Turns a reply into clean sentences, detects English or Indonesian per line,
  // and speaks one sentence at a time so long replies never get cut off.
  const VKEY = "nexa-voice";
  let VS = { rate: 1, auto: false, en: "", id: "" };
  try { VS = { ...VS, ...JSON.parse(localStorage.getItem(VKEY) || "{}") }; } catch {}
  const saveVS = () => { try { localStorage.setItem(VKEY, JSON.stringify(VS)); } catch {} };
  const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  const ID_WORDS = new Set("yang dan untuk dengan tidak sudah belum akan kami kamu saya aku kita ini itu ada bisa mau kalau karena terima kasih mohon maaf segera pesanan kirim dikirim barang uang tagihan halo salam hangat tim sampai selesai kawal benar benar sedang periksa kembali banget nggak gak kok ya dong juga masuk lagi coba".split(" "));
  function langOf(line) {
    const w = line.toLowerCase().match(/[a-z]+/g) || [];
    if (!w.length) return "en";
    const hits = w.filter((x) => ID_WORDS.has(x)).length;
    return hits >= 2 && hits / w.length >= 0.18 ? "id" : "en";
  }
  // Markdown + emoji -> what a person would actually say.
  function speakable(text) {
    const segs = [];
    let block = 0, inQuote = false;
    for (const raw of String(text).split("\n")) {
      let line = raw.trim();
      const isQuote = /^>/.test(line);
      if (isQuote && !inQuote) block++;
      inQuote = isQuote;
      if (!line) continue;
      const heading = /^\*\*[^*]+\*\*:?$/.test(line);
      const quoteBlock = isQuote ? block : 0;
      line = line
        .replace(/^>\s?/, "").replace(/^[-*•]\s+/, "")
        .replace(/\*\*(.+?)\*\*/g, "$1").replace(/\x60([^\x60]+)\x60/g, "$1")
        .replace(/\p{Extended_Pictographic}\uFE0F?/gu, "")
        .replace(/(^|\s)#([A-Za-zÀ-ÿ][\wÀ-ÿ]*)/g, "$1hashtag $2")
        .replace(/\[your name\]/gi, "your name")
        .replace(/https?:\/\/\S+/g, "a link")
        .replace(/\s*·\s*/g, ", ")
        .replace(/\s+[—–]\s+/g, ", ").replace(/^[—–]\s*/, "")
        .replace(/[\u2190-\u21FF\u2900-\u297F\u2605\u2606\u2713\u2715\u2726\u25BE\u25B8\u258D\u25A0\u29C9]/g, "")
        .replace(/[\p{Extended_Pictographic}️‍]/gu, "")
        .replace(/[_*]/g, " ")
        .replace(/\s+([,.!?;:])/g, "$1").replace(/,\s*,/g, ",")
        .replace(/\s{2,}/g, " ").replace(/^[,;\s]+/, "").trim();
      if (!line || !/[\p{L}\p{N}]/u.test(line)) continue;
      line = line.replace(/:$/, ".");
      if (!/[.!?;,]$/.test(line)) line += ".";
      const lang = langOf(line);
      // Split into sentences: punctuation, a space, then a capital letter or quote. Keeps "a.m." and decimals intact.
      for (const sentence of line.split(/(?<=[.!?])\s+(?=[\p{Lu}"“'(])/u)) {
        const t = sentence.trim();
        if (t) segs.push({ text: t, lang, heading, quoteBlock });
      }
    }
    // A quoted reply is one message: short lines like "Halo," follow the language of the whole block.
    const blocks = new Map();
    for (const sg of segs) if (sg.quoteBlock) { const b = blocks.get(sg.quoteBlock) || { id: 0, en: 0 }; b[sg.lang]++; blocks.set(sg.quoteBlock, b); }
    for (const sg of segs) if (sg.quoteBlock) { const b = blocks.get(sg.quoteBlock); sg.lang = b.id > b.en ? "id" : sg.lang; }
    return segs;
  }

  let voices = [];
  function loadVoices() { voices = canSpeak ? speechSynthesis.getVoices() : []; if (!$("#voiceModal").hidden) fillVoiceSelects(); }
  if (canSpeak) { loadVoices(); speechSynthesis.addEventListener?.("voiceschanged", loadVoices); }
  function pickVoice(lang) {
    const chosen = voices.find((v) => v.voiceURI === VS[lang]);
    if (chosen) return chosen;
    const want = lang === "id" ? /^id/i : /^en/i;
    const list = voices.filter((v) => want.test(v.lang));
    return list.find((v) => v.localService && /en-US|id-ID/i.test(v.lang)) || list.find((v) => v.localService) || list.find((v) => v.default) || list[0] || null;
  }
  const PITCH = { scout: 0.96, quill: 1.04, atlas: 1, sage: 0.94, echo: 1.04, nova: 1.1 };
  const TONE_PITCH = { friendly: 1.04, professional: 0.96, playful: 1.1, bold: 0.92 };
  const pitchFor = (id) => { const a = AGENTS[id]; return a && a.custom ? TONE_PITCH[a.def.tone] || 1 : PITCH[id] || 1; };

  let speaking = null, speakToken = 0, warnedNoId = false;
  function stopSpeaking() {
    speakToken++;
    const was = speaking; speaking = null;
    if (canSpeak) speechSynthesis.cancel();
    if (was) applySpeakUI();
  }
  function speakMsg(m, agentId) {
    if (!canSpeak) return toast("This browser cannot read aloud. Try Chrome or Edge.");
    if (speaking && speaking.msgId === m.id) return stopSpeaking();
    stopSpeaking();
    const segs = speakable(m.text);
    if (!segs.length) return toast("Nothing to read in this reply");
    if (segs.some((x) => x.lang === "id") && !voices.some((v) => /^id/i.test(v.lang)) && !warnedNoId) {
      warnedNoId = true; toast("No Indonesian voice is installed, so Indonesian lines use the default voice.");
    }
    speaking = { msgId: m.id, agentId, segs, i: 0 };
    const token = ++speakToken;
    applySpeakUI();
    speakNext(token);
  }
  function speakNext(token) {
    if (token !== speakToken || !speaking) return;
    if (speaking.i >= speaking.segs.length) { speaking = null; applySpeakUI(); return; }
    const seg = speaking.segs[speaking.i];
    const u = new SpeechSynthesisUtterance(seg.text);
    u.lang = seg.lang === "id" ? "id-ID" : "en-US";
    const v = pickVoice(seg.lang); if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = Math.min(1.3, Math.max(0.7, VS.rate || 1));
    u.pitch = pitchFor(speaking.agentId);
    const advance = () => { if (token !== speakToken || !speaking) return; speaking.i++; setTimeout(() => speakNext(token), seg.heading ? 220 : 60); };
    u.onend = advance;
    u.onerror = (e) => {
      if (token !== speakToken) return;
      if (e.error === "interrupted" || e.error === "canceled") return;
      if (e.error === "not-allowed") { stopSpeaking(); return toast("Your browser blocked audio. Click Listen again."); }
      advance(); // skip a sentence the voice could not handle instead of stopping
    };
    applySpeakUI();
    speechSynthesis.speak(u);
  }
  function applySpeakUI() {
    $$(".msg.bot[data-id]").forEach((el) => {
      const on = speaking && speaking.msgId === el.dataset.id && speaking.agentId === state.agent;
      const btn = $('[data-act="listen"]', el);
      if (btn) { btn.classList.toggle("speaking", !!on); btn.innerHTML = on ? icon("stop") + "<span>Stop</span>" : icon("volume") + "<span>Listen</span>"; }
      let strip = $(".speak-strip", el);
      if (!on) { if (strip) strip.remove(); return; }
      if (!strip) { strip = document.createElement("div"); strip.className = "speak-strip"; $(".actions", el).after(strip); }
      const { segs, i } = speaking, seg = segs[Math.min(i, segs.length - 1)];
      strip.innerHTML = '<div class="speak-top"><span class="wave"><i></i><i></i><i></i><i></i></span>' +
        "Reading sentence " + numWord(Math.min(i + 1, segs.length)) + " of " + numWord(segs.length) +
        '<span class="lang">' + (seg.lang === "id" ? "Bahasa Indonesia" : "English") + "</span>" +
        '<button type="button" data-voice-settings>Voice settings</button><button type="button" data-voice-stop>Stop</button></div>' +
        '<div class="speak-now">' + esc(seg.text) + "</div>" +
        '<div class="speak-bar"><i style="width:' + ((i / segs.length) * 100).toFixed(1) + '%"></i></div>';
    });
  }
  $("#thread").addEventListener("click", (e) => {
    if (e.target.closest("[data-voice-stop]")) stopSpeaking();
    if (e.target.closest("[data-voice-settings]")) openVoice();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && speaking && $("#voiceModal").hidden && $("#builder").hidden) stopSpeaking(); });
  addEventListener("pagehide", () => { if (canSpeak) speechSynthesis.cancel(); });

  // Voice settings
  function fillVoiceSelects() {
    const opts = (re, cur) => {
      const list = voices.filter((v) => re.test(v.lang));
      const auto = '<option value="">Automatic (best available)</option>';
      return auto + list.map((v) => '<option value="' + esc(v.voiceURI) + '"' + (v.voiceURI === cur ? " selected" : "") + ">" + esc(v.name.replace(/\d+/g, "").trim()) + (v.localService ? "" : " · online") + "</option>").join("");
    };
    $("#vEn").innerHTML = opts(/^en/i, VS.en);
    $("#vId").innerHTML = voices.some((v) => /^id/i.test(v.lang)) ? opts(/^id/i, VS.id) : '<option value="">No Indonesian voice installed</option>';
    $$("#vRate button").forEach((b) => b.classList.toggle("sel", Math.abs(+b.dataset.rate - (VS.rate || 1)) < 0.01));
    $("#vAuto").checked = !!VS.auto;
  }
  function openVoice() {
    if (!canSpeak) return toast("This browser cannot read aloud. Try Chrome or Edge.");
    closePal(); loadVoices(); fillVoiceSelects(); $("#voiceModal").hidden = false;
  }
  $("#vEn").addEventListener("change", (e) => { VS.en = e.target.value; saveVS(); });
  $("#vId").addEventListener("change", (e) => { VS.id = e.target.value; saveVS(); });
  $("#vRate").addEventListener("click", (e) => { const b = e.target.closest("[data-rate]"); if (!b) return; VS.rate = +b.dataset.rate; saveVS(); fillVoiceSelects(); });
  $("#vAuto").addEventListener("change", (e) => { VS.auto = e.target.checked; saveVS(); toast(VS.auto ? "New replies will be read aloud" : "Auto read is off"); });
  const sample = (text) => speakMsg({ id: "sample-" + Date.now(), text }, state.agent);
  $("#vSample").addEventListener("click", () => sample("**Hi, I am " + AGENTS[state.agent].name + ".**\nThis is how I sound when I read a reply to you."));
  $("#vSampleId").addEventListener("click", () => sample("Halo, terima kasih sudah mencoba Nexa. Kami siap bantu kapan saja."));

  // Test hook: lets automated checks verify the text that would be spoken.
  window.NexaSpeech = { speakable };

  // ---------- Share & import agents ----------
  // A shared agent travels as JSON inside the link (#share=...) or as a .json file.
  // Everything coming in is untrusted: only known fields survive, with types and lengths checked.
  const str = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
  function sanitizeAgent(raw) {
    if (!raw || typeof raw !== "object") return null;
    const src = raw.agent && typeof raw.agent === "object" ? raw.agent : raw;
    const name = str(src.name, 24);
    if (!name) return null;
    return {
      name, tag: str(src.tag, 40),
      icon: iconName(src.icon),
      color: /^#[0-9a-f]{6}$/i.test(src.color || "") ? src.color : COLORS[0],
      skill: BUILTIN_IDS.includes(src.skill) ? src.skill : "scout",
      tone: TONES[src.tone] ? src.tone : "friendly",
      focus: str(src.focus, 40), greeting: str(src.greeting, 140), signature: str(src.signature, 60),
      starters: (Array.isArray(src.starters) ? src.starters : []).map((s) => str(s, 140)).filter(Boolean).slice(0, 6),
      knowledge: (Array.isArray(src.knowledge) ? src.knowledge : []).slice(0, 30)
        .map((k) => ({ q: str(k && k.q, 120), a: str(k && k.a, 600) })).filter((k) => k.q && k.a),
    };
  }
  const packAgent = (c) => ({ type: "nexa-agent", agent: sanitizeAgent(c) });
  function encodeShare(c) {
    const bytes = new TextEncoder().encode(JSON.stringify(packAgent(c)));
    let bin = ""; bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeShare(code) {
    try {
      const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
      return sanitizeAgent(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)))));
    } catch { return null; }
  }
  function shareCardHtml(c) {
    const a = buildAgent({ ...c, id: "card" });
    return `<div class="big av-svg" style="background:${a.color}">${icon(iconName(a.icon))}</div><div style="min-width:0"><h4>${esc(a.name)}</h4><p>${esc(a.tag)}</p>
      <div class="chips"><span>Brain: ${AGENTS[c.skill].name}</span><span>${TONES[c.tone]}</span>${c.knowledge.length ? `<span>Has knowledge</span>` : ""}${c.starters.length ? `<span>Starter prompts</span>` : ""}</div>
      <div class="greet">“${esc(a.hello)}”</div></div>`;
  }
  let sharing = null, importing = null;
  function openShare(id) {
    const c = state.custom.find((x) => x.id === id); if (!c) return;
    sharing = c;
    const url = `${location.origin}${location.pathname}#share=${encodeShare(c)}`;
    $("#shareTitle").textContent = `Share ${c.name}`;
    $("#shareCard").innerHTML = shareCardHtml(sanitizeAgent(c));
    $("#shareLink").value = url;
    closePal(); $("#shareModal").hidden = false;
    setTimeout(() => $("#shareLink").select(), 50);
    // With the cloud database, swap the long link for a short one like /a/k3x9qzm.
    if (Cloud.cfg && location.protocol.startsWith("http")) {
      $("#shareLink").value = "Creating a short link…";
      Cloud.token().then((token) => fetch("/api/share", {
        method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ agent: sanitizeAgent(c) }),
      })).then((r) => r.json()).then((j) => {
        if (sharing !== c) return;
        $("#shareLink").value = j.code ? `${location.origin}/a/${j.code}` : url;
        $("#shareLink").select();
      }).catch(() => { if (sharing === c) $("#shareLink").value = url; });
    }
  }
  function openImport(def) {
    importing = def;
    $("#importCard").innerHTML = shareCardHtml(def);
    $("#importModal").hidden = false;
  }
  function addImported(def) {
    let name = def.name, n = 2;
    const taken = new Set(Object.values(AGENTS).map((a) => a.name.toLowerCase()));
    while (taken.has(name.toLowerCase())) name = `${def.name} (copy${n > 2 ? " " + numWord(n - 1) : ""})`, n++;
    const id = "c_" + uid();
    state.custom.push({ ...def, name: name.slice(0, 40), id, ts: Date.now(), imported: true });
    syncCustom(); save(); setView("chat", id);
    toast(`${name} was added to your agents`);
  }
  $("#copyLink").addEventListener("click", () => copy($("#shareLink").value));
  $("#downloadAgent").addEventListener("click", () => {
    if (!sharing) return;
    const slug = sharing.name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "agent";
    const url = URL.createObjectURL(new Blob([JSON.stringify(packAgent(sharing), null, 2)], { type: "application/json" }));
    const el = Object.assign(document.createElement("a"), { href: url, download: `${slug}.nexa-agent.json` });
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Agent file downloaded");
  });
  $("#importConfirm").addEventListener("click", () => { if (importing) addImported(importing); importing = null; $("#importModal").hidden = true; });
  $$("[data-close-lite]").forEach((b) => b.addEventListener("click", () => { b.closest(".lite").hidden = true; }));
  $$(".lite").forEach((m) => m.addEventListener("mousedown", (e) => { if (e.target === m) m.hidden = true; }));
  $("#importFile").addEventListener("change", async (e) => {
    const file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    if (file.size > 200 * 1024) return toast("That file is too big to be an agent");
    let def = null;
    try { def = sanitizeAgent(JSON.parse(await file.text())); } catch {}
    if (!def) return toast("This file does not look like a Nexa agent");
    closeBuilder(); openImport(def);
  });
  $("#bShare").addEventListener("click", () => { const id = editingId; closeBuilder(); openShare(id); });
  $("#bTemplates").addEventListener("click", (e) => { if (e.target.closest("[data-import-file]")) $("#importFile").click(); });
  $("#barTitle").addEventListener("click", (e) => { const sh = e.target.closest("[data-share]"); if (sh) openShare(sh.dataset.share); });
  function handleShareHash() {
    const m = location.hash.match(/^#share=([A-Za-z0-9_-]+)$/);
    if (!m) return false;
    history.replaceState(null, "", location.pathname + location.search);
    const def = decodeShare(m[1]);
    if (!def) { toast("This share link is broken or incomplete"); return false; }
    openImport(def); return true;
  }

  // ---------- Theme ----------
  document.documentElement.dataset.theme = "dark"; // dark only

  // ---------- First visit tour ----------
  const TOUR = [
    ["#agentNav", "Pick an agent", "Each agent is a specialist. Click one to start a chat."],
    ["#composer", "Ask for anything", "Type a request, or press slash for shortcuts. Every reply shows the steps the agent took."],
    ["#wsToggle", "Your workspace", "Saved replies and the tasks Atlas plans for you live here."],
    ["#newAgentBtn", "Build your own", "Create a custom agent with its own skill, tone and knowledge, then share it with a link."],
    ["#paletteBtn", "Move fast", "Press Ctrl K anywhere to jump between agents and actions."],
  ];
  let tourStep = 0;
  const tourDone = () => { try { return localStorage.getItem("nexa-tour-done") === "yes"; } catch { return true; } };
  function endTour() { $("#tour").hidden = true; try { localStorage.setItem("nexa-tour-done", "yes"); } catch {} removeEventListener("resize", placeTour); }
  function placeTour() {
    const [sel, title, text] = TOUR[tourStep];
    const el = $(sel);
    const r = el && el.getBoundingClientRect();
    if (!r || !r.width) { tourStep++; return tourStep < TOUR.length ? placeTour() : endTour(); }
    const pad = 6;
    Object.assign($("#tourHole").style, { top: r.top - pad + "px", left: r.left - pad + "px", width: r.width + pad * 2 + "px", height: Math.min(r.height, innerHeight - 40) + pad * 2 + "px" });
    const card = $("#tourCard");
    const last = tourStep === TOUR.length - 1;
    card.innerHTML = `<div class="step">Step ${numWord(tourStep + 1)} of ${numWord(TOUR.length)}</div><h4>${title}</h4><p>${text}</p>
      <div class="row"><div class="dots">${TOUR.map((_, i) => `<i class="${i === tourStep ? "on" : ""}"></i>`).join("")}</div>
      ${last ? "" : `<button class="skip" data-tour="skip">Skip</button>`}<button class="next" data-tour="next">${last ? "Let's go" : "Next"}</button></div>`;
    const cw = card.offsetWidth || 320, ch = card.offsetHeight || 180;
    let left, top;
    if (r.right + 16 + cw < innerWidth) { left = r.right + 16; top = r.top + Math.min(r.height, 300) / 2 - ch / 2; }
    else if (r.left - 16 - cw > 0) { left = r.left - 16 - cw; top = r.top + Math.min(r.height, 300) / 2 - ch / 2; }
    else { left = r.left + r.width / 2 - cw / 2; top = r.top - ch - 16 > 0 ? r.top - ch - 16 : r.bottom + 16; }
    card.style.left = Math.max(16, Math.min(left, innerWidth - cw - 16)) + "px";
    card.style.top = Math.max(16, Math.min(top, innerHeight - ch - 16)) + "px";
    card.querySelector(".next").focus();
  }
  function startTour() {
    if (innerWidth <= 820) return;
    tourStep = 0; $("#tour").hidden = false; placeTour(); addEventListener("resize", placeTour);
  }
  $("#tourCard").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tour]"); if (!b) return;
    if (b.dataset.tour === "skip") return endTour();
    tourStep++; tourStep < TOUR.length ? placeTour() : endTour();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#tour").hidden) endTour(); });

  // ---------- Pause + sync with the dashboard (same browser storage) ----------
  function isPaused(id) { return !!(state.paused && state.paused[id]); }
  $("#pausedBar").addEventListener("click", (e) => {
    if (!e.target.closest("#resumeBtn")) return;
    state.paused = { ...state.paused, [state.agent]: false }; save();
    renderNav(); renderBar(); toast(`${AGENTS[state.agent].name} resumed`);
  });
  addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue) return;
    let fresh; try { fresh = JSON.parse(e.newValue); } catch { return; }
    if (busy) { state.paused = fresh.paused || {}; renderNav(); renderBar(); return; }
    const keep = { agent: state.agent, view: state.view, ws: state.ws, wsTab: state.wsTab };
    state = Object.assign({}, DEFAULT, fresh, keep);
    syncCustom();
    if (!AGENTS[state.agent]) state.agent = "scout";
    renderNav(); renderBar(); renderThread(); renderWs();
  });

  syncTaskUI();
  // ---------- Init ----------
  if (innerWidth <= 1180) state.ws = false; // on small screens the workspace is a drawer: start closed
  $("#app").classList.toggle("ws-closed", !state.ws);
  $("#wsToggle").classList.toggle("on", state.ws);
  renderWs();
  setView(state.view);
  checkAI();
  // Short share link (/a/<code> redirects here with ?import=<code>)
  if (/^[a-z2-9]{7}$/.test(params.get("import") || "")) {
    const code = params.get("import");
    history.replaceState(null, "", location.pathname);
    fetch(`/api/share/${code}`).then((r) => r.json()).then((j) => {
      const def = sanitizeAgent(j.agent);
      if (def) openImport(def); else toast(j.error || "This share link does not exist");
    }).catch(() => toast("Could not load the shared agent. Check your connection."));
  }
  const prefill = (params.get("q") || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 300);
  if (prefill && state.view === "chat") { const el = document.querySelector("#input"); if (el) { el.value = prefill; el.dispatchEvent(new Event("input", { bubbles: true })); setTimeout(() => el.focus(), 300); } }
  if (params.get("new") !== null) openBuilder();
  else if (params.get("edit") && AGENTS[params.get("edit")]?.custom) openBuilder(params.get("edit"));
  else if (!handleShareHash() && !tourDone() && !Object.values(state.chats).some((c) => c && c.length)) setTimeout(startTour, 700);
  addEventListener("hashchange", handleShareHash);
  updateSend();
})();

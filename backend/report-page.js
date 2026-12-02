// Shared reports: validation of what Studio sends, and the public read-only page at /r/<code>.
// The page is rendered on the server so anyone (and any link preview) can read it without scripts.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clip = (s, n) => (typeof s === "string" ? s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n) : "");
const isHttp = (u) => { try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:"; } catch { return false; } };

/** Keeps only what the page needs, with sane limits. Returns null when the report is not usable. */
export function cleanReport(body) {
  if (!body || typeof body !== "object") return null;
  const text = clip(body.text, 80_000).replace(/^[ \t]*\[\[(next|remember):[^\]\n]*\]\][ \t]*$/gim, "").trim();
  if (text.length < 80) return null;
  const sources = (Array.isArray(body.sources) ? body.sources : []).slice(0, 40)
    .map((s) => ({ url: clip(s && s.url, 600), title: clip(s && s.title, 200) }))
    .filter((s) => isHttp(s.url));
  return {
    type: "report",
    mode: body.mode === "deep" ? "deep" : "task",
    goal: clip(body.goal, 600),
    agent: clip(body.agent, 40) || "Nexa",
    text,
    sources,
    createdAt: new Date().toISOString(),
  };
}

// ---------- markdown, same rules as Studio ----------
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\bhttps?:\/\/[^\s<"']+[^\s<"'.,;:!?)\]]/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}${u.length > 70 ? "…" : ""}</a>`);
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
    if (list && /^\s{2,}\S/.test(line)) { html = html.replace(/<\/li>$/, `<br><span class="sub">${inline(line.trim())}</span></li>`); continue; }
    closeList();
    if (!line.trim()) { flushPara(); continue; }
    if (/^\*\*[^*]+\*\*:?$/.test(line.trim())) { flushPara(); html += `<h2>${inline(line.trim().replace(/^\*\*|\*\*:?$/g, ""))}</h2>`; continue; }
    if (/^#{1,4}\s+/.test(line)) { flushPara(); html += `<h2>${inline(line.replace(/^#{1,4}\s+/, "").replace(/\*\*/g, ""))}</h2>`; continue; }
    para.push(line);
  }
  flushPara(); flushQuote(); closeList(); flushTable();
  return html;
}
const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/[#>|`]/g, " ").replace(/\s+/g, " ").trim();
function titleOf(r) {
  const first = r.text.split("\n").map((l) => l.trim()).find((l) => /^\*\*[^*]+\*\*:?$/.test(l) || /^#{1,4}\s+\S/.test(l));
  const t = first ? first.replace(/^\*\*|\*\*:?$/g, "").replace(/^#{1,4}\s+/, "") : r.goal || "Research report";
  return t.length > 110 ? t.slice(0, 107) + "…" : t;
}
// The page already shows the title as its headline, so a matching first heading in the text is dropped.
function withoutTitle(text, title) {
  const lines = text.split("\n"), i = lines.findIndex((l) => l.trim());
  if (i < 0) return text;
  const head = lines[i].trim().replace(/^\*\*|\*\*:?$/g, "").replace(/^#{1,4}\s+/, "");
  return head === title ? lines.slice(i + 1).join("\n") : text;
}
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const countWord = (n) => { const w = WORDS[n] || "many"; return w[0].toUpperCase() + w.slice(1); };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

/** Full HTML for a shared report. `origin` is used for absolute links in the preview tags. */
export function reportPage(r, code, origin = "https://nexaagents.dev") {
  const title = titleOf(r), deep = r.mode === "deep";
  const firstPara = plain(r.text.split(/\n\s*\n/).find((p) => p.trim() && !/^\s*(\*\*[^*]+\*\*:?|#{1,4}\s)/.test(p.trim())) || r.goal || "");
  const desc = (firstPara.length > 200 ? firstPara.slice(0, 197) + "…" : firstPara) || "A research report made with Nexa.";
  const date = new Date(r.createdAt || Date.now()).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
  const url = `${origin}/r/${code}`;
  const sources = r.sources.length ? `<section class="sources"><h3>Sources</h3><ol>${r.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(s.title || host(s.url))}</a><span>${esc(host(s.url))}</span></li>`).join("")}</ol></section>` : "";
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Nexa report</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Nexa">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${origin}/og-image.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@nexaagentsdev">
<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${origin}/og-image.jpg">
<link rel="icon" href="/icons/favicon-48.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
:root { --bg: #04070a; --ink: #eef2f5; --muted: #95a3b0; --line: rgba(255,255,255,.09); --mint: #3ee6a8; --card: rgba(12,17,22,.82); }
* { box-sizing: border-box; }
html { background: var(--bg); }
body { margin: 0; color: var(--ink); font: 400 17px/1.7 Inter, system-ui, sans-serif; background: radial-gradient(1200px 600px at 15% -10%, rgba(46,214,150,.16), transparent 60%), radial-gradient(900px 500px at 100% 0%, rgba(124,108,240,.12), transparent 60%), var(--bg); min-height: 100vh; overflow-x: hidden; }
a { color: var(--mint); }
.top { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 12px; padding: 14px 20px; background: rgba(4,7,10,.82); backdrop-filter: blur(16px); border-bottom: 1px solid var(--line); }
.brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; font-weight: 700; font-size: 18px; }
.brand img { width: 30px; height: 30px; filter: drop-shadow(0 0 10px rgba(62,230,168,.3)); }
.top .sp { flex: 1; }
.btn { display: inline-flex; align-items: center; gap: 8px; border-radius: 999px; padding: 10px 16px; font: 600 14px Inter, sans-serif; text-decoration: none; border: 1px solid var(--line); color: var(--ink); background: rgba(255,255,255,.04); cursor: pointer; white-space: nowrap; }
.btn.accent { background: var(--mint); border-color: var(--mint); color: #03140d; }
main { max-width: 820px; margin: 0 auto; padding: 48px 20px 40px; }
.badge { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--mint); background: rgba(62,230,168,.1); border: 1px solid rgba(62,230,168,.3); padding: 6px 12px; border-radius: 999px; }
.badge.deep { color: #b9adff; background: rgba(124,108,240,.12); border-color: rgba(124,108,240,.35); }
h1 { font: 400 clamp(36px, 6vw, 56px)/1.08 'Instrument Serif', Georgia, serif; letter-spacing: -.01em; margin: 18px 0 14px; }
.meta { color: var(--muted); font-size: 14px; display: flex; flex-wrap: wrap; gap: 6px 16px; }
.goal { margin: 26px 0 8px; padding: 16px 18px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); color: #cfd8df; font-size: 15px; }
.goal b { display: block; font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin-bottom: 4px; }
article { margin-top: 30px; }
article h2 { font: 700 22px/1.3 Inter, sans-serif; margin: 34px 0 10px; letter-spacing: -.01em; }
article p { margin: 0 0 16px; color: #dbe2e7; }
article ul { padding-left: 22px; margin: 0 0 18px; } article li { margin: 6px 0; color: #dbe2e7; } article li::marker { color: var(--mint); }
article .sub { color: var(--muted); }
article blockquote { margin: 0 0 18px; padding: 10px 16px; border-left: 3px solid var(--mint); background: rgba(62,230,168,.06); border-radius: 0 12px 12px 0; color: #cfd8df; }
article code { font: 14px ui-monospace, Menlo, Consolas, monospace; background: rgba(255,255,255,.06); padding: 2px 6px; border-radius: 6px; }
article a { overflow-wrap: anywhere; }
.tbl { overflow-x: auto; margin: 0 0 20px; border: 1px solid var(--line); border-radius: 14px; }
table { border-collapse: collapse; width: 100%; font-size: 15px; } th, td { text-align: left; padding: 10px 14px; border-bottom: 1px solid var(--line); vertical-align: top; } th { color: var(--ink); background: rgba(255,255,255,.03); } tr:last-child td { border-bottom: 0; }
.sources { margin-top: 40px; padding: 22px 24px; border-radius: 18px; background: var(--card); border: 1px solid var(--line); }
.sources h3 { margin: 0 0 12px; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.sources ol { margin: 0; padding-left: 22px; } .sources li { margin: 8px 0; } .sources li a { color: var(--ink); text-decoration: none; font-weight: 500; } .sources li a:hover { color: var(--mint); } .sources li span { display: block; color: var(--muted); font-size: 13px; }
.cta { margin: 44px 0 10px; padding: 28px; border-radius: 22px; text-align: center; background: linear-gradient(160deg, rgba(62,230,168,.14), rgba(124,108,240,.08)); border: 1px solid rgba(62,230,168,.3); }
.cta h3 { font: 400 32px/1.15 'Instrument Serif', Georgia, serif; margin: 0 0 8px; }
.cta p { color: var(--muted); margin: 0 0 18px; }
footer { text-align: center; color: var(--muted); font-size: 13px; padding: 10px 20px 40px; }
.note { color: var(--muted); font-size: 13px; margin-top: 22px; }
@media (max-width: 600px) { body { font-size: 16px; } main { padding-top: 32px; } .top .hide-sm { display: none; } }
</style></head>
<body>
<header class="top"><a class="brand" href="/"><img src="/icons/logo-knot.png?v=2" alt="" width="30" height="30">Nexa</a><span class="sp"></span><button class="btn hide-sm" id="copyLink" type="button">Copy link</button><a class="btn accent" href="/agents.html">Try Nexa free</a></header>
<main>
  <span class="badge${deep ? " deep" : ""}">${deep ? "Deep research" : "Task report"}</span>
  <h1>${esc(title)}</h1>
  <div class="meta"><span>By ${esc(r.agent)} in Nexa</span><span>${esc(date)}</span>${r.sources.length ? `<span>${countWord(r.sources.length)} source${r.sources.length === 1 ? "" : "s"}</span>` : ""}</div>
  ${r.goal ? `<div class="goal"><b>The question</b>${esc(r.goal)}</div>` : ""}
  <article>${md(withoutTitle(r.text, title))}</article>
  ${sources}
  <p class="note">Written by an AI agent from the sources above. Check important facts before you rely on them. Not financial advice.</p>
  <section class="cta"><h3>Ask your own question.</h3><p>Nexa plans the research, reads the sources and writes a report like this one. Free in your browser, no account needed.</p><a class="btn accent" href="/agents.html">Open Nexa Studio</a></section>
</main>
<footer>Shared from <a href="/">nexaagents.dev</a></footer>
<script>(function(){var b=document.getElementById("copyLink");if(!b)return;b.addEventListener("click",function(){var u=location.href;var done=function(){b.textContent="Link copied";setTimeout(function(){b.textContent="Copy link";},1600);};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(done,function(){});}});})();</script>
</body></html>`;
}

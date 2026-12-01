// Agentic chat: the reply streams live, and the model may call tools first (search the web,
// read a link, calculate, look up a stock). Tool calls are reported through onTool so the
// page can show each step while it happens.

import { geminiModels } from "./gemini.js";
import { webSearch, searchEnabled } from "./search.js";
import { readPage, calculate } from "./tasks.js";
import { marketEnabled, findSymbols, snapshot, marketLines, cardData } from "./market.js";

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const RETRYABLE = new Set([404, 408, 429, 500, 502, 503, 504]);
const MAX_TURNS = 4;
const BUDGET = { web_search: 2, read_page: 2, calculate: 6, market_data: 3, generate_image: 2 };

function toolDecls({ search, images }) {
  const d = [];
  if (images) d.push({ name: "generate_image", description: "Create an image (logo, social post visual, poster, product mockup, illustration, banner). Write a detailed prompt in English: subject, style, composition, colors, lighting and background. Keep any text inside the image to one or two short words.", parameters: { type: "object", properties: { prompt: { type: "string" } }, required: ["prompt"] } });
  if (search) d.push({ name: "web_search", description: "Search the live web for fresh facts, news, prices or anything you are not sure about. Returns titles, URLs and excerpts.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } });
  d.push({ name: "read_page", description: "Open a public web page (for example a link the user shared) and return its main text.", parameters: { type: "object", properties: { url: { type: "string" } }, required: ["url"] } });
  d.push({ name: "calculate", description: "Evaluate an arithmetic expression exactly, e.g. (1250 - 980) / 980 * 100. Supports + - * / ^ ( ), %, sqrt, abs, round, min, max, pow, log.", parameters: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] } });
  if (marketEnabled()) d.push({ name: "market_data", description: "Live stock or ETF data: price, change today, valuation, year range and recent headlines. Pass a ticker or a company name.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } });
  return [{ functionDeclarations: d }];
}

const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

// One streamed model turn. Text parts are forwarded live; function calls are collected.
async function streamTurn(model, body, { signal, onText, firstMs }) {
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  let timer = setTimeout(() => ctrl.abort(), firstMs);
  const parts = []; let text = "", got = false, finishReason = "";
  try {
    const res = await fetch(`${API}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: ctrl.signal,
    });
    if (!res.ok) {
      const info = await res.json().catch(() => ({}));
      const msg = info?.error?.message || res.statusText;
      const code = res.status === 401 || res.status === 403 || (res.status === 400 && /api key/i.test(msg)) ? "bad_key" : RETRYABLE.has(res.status) ? "retry" : "bad_request";
      throw Object.assign(new Error(`${model}: ${res.status} ${msg}`), { code });
    }
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        let evt; try { evt = JSON.parse(line.slice(5)); } catch { continue; }
        const cand = evt.candidates?.[0];
        if (cand?.finishReason) finishReason = cand.finishReason;
        if (evt.promptFeedback?.blockReason) finishReason = "SAFETY";
        for (const p of cand?.content?.parts || []) {
          parts.push(p);
          if (!got && (p.functionCall || (typeof p.text === "string" && p.text && !p.thought))) { got = true; clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), 120_000); }
          if (!p.thought && typeof p.text === "string" && p.text) { text += p.text; onText(p.text); }
        }
      }
    }
    return { parts, text, finishReason, calls: parts.filter((p) => p.functionCall) };
  } catch (err) {
    if (signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
    if (text) return { parts, text, finishReason: "interrupted", calls: [] };
    if (err.name === "AbortError") throw Object.assign(new Error(`${model}: too slow to start`), { code: "retry" });
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * Runs one chat reply with tools.
 * canSearch(): async, returns true when the user's search allowance allows one more web search.
 * Resolves { model, text, finishReason, used: [tool names] }.
 */
export async function agentChat({ system, messages, temperature = 0.7, onText, onTool, signal, canSearch, allowSearch = true, firstMs = 20_000, market = [], makeImage = null }) {
  if (!process.env.GEMINI_API_KEY) throw Object.assign(new Error("no key"), { code: "no_key" });
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: m.attachment ? [{ inlineData: { mimeType: m.attachment.mime, data: m.attachment.data } }, { text: m.content }] : [{ text: m.content }],
  }));
  const tools = toolDecls({ search: allowSearch && searchEnabled(), images: !!makeImage });
  const used = { web_search: 0, read_page: 0, calculate: 0, market_data: 0, generate_image: 0 };
  let model = null, text = "", finishReason = "", sawText = false;
  const emit = (t) => { sawText = true; onText(t); };

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const last = turn === MAX_TURNS - 1;
    const body = {
      systemInstruction: { parts: [{ text: system }] }, contents, tools,
      toolConfig: { functionCallingConfig: { mode: last ? "NONE" : "AUTO" } },
      generationConfig: { temperature, maxOutputTokens: 4096 },
    };
    let out, lastErr;
    const order = model ? [model, model] : geminiModels();
    for (const m of order) {
      try { out = await streamTurn(m, body, { signal, onText: emit, firstMs }); model = m; break; }
      catch (err) {
        lastErr = err;
        if (err.code === "aborted" || err.code === "bad_key" || sawText) throw err;
        if (model) await new Promise((r) => setTimeout(r, 1200));
        console.warn("[chat] skip", String(err.message).slice(0, 140));
      }
    }
    if (!out) throw Object.assign(lastErr || new Error("No Gemini model answered"), { code: lastErr?.code === "bad_key" ? "bad_key" : "unavailable" });
    text += out.text; finishReason = out.finishReason;
    if (!out.calls.length) {
      if (!out.text && (finishReason === "SAFETY" || finishReason === "PROHIBITED_CONTENT")) throw Object.assign(new Error("blocked"), { code: "blocked" });
      break;
    }
    contents.push({ role: "model", parts: out.parts });
    const responses = await Promise.all(out.calls.map(async (p, i) => {
      const { name, args = {}, id } = p.functionCall;
      const tid = `${turn}-${i}`;
      let response;
      if (!(name in used)) response = { error: `Unknown tool ${name}.` };
      else if (used[name] >= BUDGET[name]) response = { error: "Tool budget for this message is used up. Answer with what you have." };
      else {
        used[name]++;
        if (name === "web_search") {
          const q = String(args.query || "").slice(0, 200).trim();
          if (!(await canSearch())) response = { error: "The daily web search allowance is used up. Answer from general knowledge and say it may not include the latest news." };
          else {
            onTool({ id: tid, name, label: "Searching the web", detail: q });
            const { results, error } = await webSearch(q, { max: 5, signal });
            onTool({ id: tid, done: true, ok: results.length > 0, found: results.slice(0, 5).map((r) => hostOf(r.url)) });
            response = results.length ? { results: results.map((r) => ({ title: r.title, url: r.url, excerpt: r.content, published: r.date || undefined })) } : { error: `No results (${error || "empty"}).` };
          }
        } else if (name === "read_page") {
          const url = String(args.url || "");
          onTool({ id: tid, name, label: "Reading", detail: hostOf(url) });
          const page = await readPage(url, signal);
          onTool({ id: tid, done: true, ok: !!page.text });
          response = page.text ? { url: page.url, title: page.title, text: page.text.slice(0, 7000) } : { error: page.error };
        } else if (name === "calculate") {
          const expr = String(args.expression || "").slice(0, 300);
          onTool({ id: tid, name, label: "Calculating", detail: "" });
          response = calculate(expr);
          onTool({ id: tid, done: true, ok: !response.error });
        } else if (name === "generate_image") {
          const prompt = String(args.prompt || "").slice(0, 1500).trim();
          onTool({ id: tid, name, label: "Creating an image", detail: "" });
          try {
            const url = await makeImage(prompt);
            onTool({ id: tid, done: true, ok: true, image: url, prompt });
            response = { ok: true, note: "The image is now shown to the user above your reply. Describe it briefly and offer one or two ways to refine it. Do not paste the URL." };
          } catch (err) {
            onTool({ id: tid, done: true, ok: false });
            response = { error: err.code === "daily_limit" ? "The daily image allowance is used up. Describe the design in words instead." : err.code === "blocked" ? "That image could not be created. Suggest a different direction." : "The image service is busy. Describe the design in words and suggest trying again." };
          }
        } else if (name === "market_data") {
          const q = String(args.query || "").replace(/[^\w .&$-]/g, "").trim().slice(0, 60);
          onTool({ id: tid, name, label: "Checking market data", detail: q });
          const syms = /^\$?[A-Z]{1,5}(\.[A-Z]{1,2})?$/.test(q) ? [q.replace("$", "")] : await findSymbols(q.replace(/\b[a-z]/g, (c) => c.toUpperCase()), 1);
          const snap = syms[0] ? await snapshot(syms[0]) : null;
          if (snap) market.push(cardData(snap));
          onTool({ id: tid, done: true, ok: !!snap, market: snap ? cardData(snap) : null });
          response = snap ? { figures: marketLines(snap), note: "Live data from Finnhub. Quote figures exactly and cite (Finnhub). Never give buy or sell advice." } : { error: "No stock or ETF listing found. Try the ticker symbol." };
        }
      }
      return { functionResponse: { name, response, ...(id ? { id } : {}) } };
    }));
    contents.push({ role: "user", parts: responses });
    // Keep the answer readable when text came before a tool call
    if (out.text && !out.text.endsWith("\n")) emit("\n\n");
  }
  return { model, text, finishReason, used: Object.keys(used).filter((k) => used[k]) };
}

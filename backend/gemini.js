// Gemini API client (plain fetch, no SDK): streams a reply and falls back across models
// when one is overloaded, rate limited, retired or too slow to start answering.

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODELS = ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"];
const FIRST_TOKEN_TIMEOUT_MS = 20_000;

export function geminiModels() {
  const fromEnv = (process.env.GEMINI_MODELS || process.env.GEMINI_MODEL || "").split(",").map((s) => s.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

const RETRYABLE = new Set([404, 408, 429, 500, 502, 503, 504]);

/**
 * Streams a reply. Calls onText(delta) for every chunk.
 * Resolves { model, text, finishReason }. Rejects only if no model produced any text.
 * `signal` aborts everything (e.g. the visitor closed the page).
 */
export async function streamGemini({ system, messages, onText, signal, maxOutputTokens = 1500, firstTokenMs = FIRST_TOKEN_TIMEOUT_MS }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error("GEMINI_API_KEY is not set"), { code: "no_key" });

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: m.attachment ? [{ inlineData: { mimeType: m.attachment.mime, data: m.attachment.data } }, { text: m.content }] : [{ text: m.content }],
    })),
    generationConfig: { maxOutputTokens, temperature: 0.8 },
  });

  let lastErr;
  for (const model of geminiModels()) {
    if (signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    const timer = setTimeout(() => ctrl.abort(), firstTokenMs);
    let text = "", finishReason = "";
    try {
      const res = await fetch(`${API}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body, signal: ctrl.signal,
      });
      if (!res.ok) {
        const info = await res.json().catch(() => ({}));
        const msg = info?.error?.message || res.statusText;
        lastErr = Object.assign(new Error(`${model}: ${res.status} ${msg}`), { status: res.status });
        if (res.status === 400 && /api key/i.test(msg)) throw Object.assign(lastErr, { code: "bad_key" });
        if (res.status === 401 || res.status === 403) throw Object.assign(lastErr, { code: "bad_key" });
        if (RETRYABLE.has(res.status)) { console.warn("[gemini] skip", lastErr.message.slice(0, 140)); continue; }
        throw lastErr;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line.startsWith("data:")) continue;
          let evt;
          try { evt = JSON.parse(line.slice(5)); } catch { continue; }
          const cand = evt.candidates?.[0];
          if (cand?.finishReason) finishReason = cand.finishReason;
          for (const p of cand?.content?.parts || []) {
            if (p.thought || typeof p.text !== "string" || !p.text) continue;
            if (!text) clearTimeout(timer); // first token arrived: no more timeout
            text += p.text;
            onText(p.text);
          }
        }
      }
      clearTimeout(timer);
      if (text) return { model, text, finishReason };
      lastErr = Object.assign(new Error(`${model}: empty reply (${finishReason || "no reason"})`), { finishReason });
      if (finishReason === "SAFETY" || finishReason === "PROHIBITED_CONTENT") throw Object.assign(lastErr, { code: "blocked" });
    } catch (err) {
      clearTimeout(timer);
      if (signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
      if (text) return { model, text, finishReason: "interrupted" }; // keep what we already streamed
      if (err.code === "bad_key" || err.code === "blocked") throw err;
      lastErr = err.name === "AbortError" ? new Error(`${model}: too slow to start`) : err;
      console.warn("[gemini] skip", String(lastErr.message).slice(0, 140));
    } finally {
      signal?.removeEventListener("abort", onAbort);
    }
  }
  throw Object.assign(lastErr || new Error("No Gemini model answered"), { code: "unavailable" });
}

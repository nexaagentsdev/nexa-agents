// Image generation for Nova with Cloudflare Workers AI (FLUX, free daily allowance).
// Finished images go to a public Supabase Storage bucket so chats stay light and sync across devices.

import crypto from "node:crypto";

const MODEL = "@cf/black-forest-labs/flux-1-schnell";
export const imagesEnabled = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);

/** Returns { mime, bytes } or throws { code }. */
export async function generateImage(prompt, { signal } = {}) {
  if (!imagesEnabled()) throw Object.assign(new Error("images off"), { code: "off" });
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID)}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: String(prompt).slice(0, 2000), steps: 8 }),
      signal: ctrl.signal,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j?.result?.image) {
      const msg = (j?.errors && j.errors[0] && j.errors[0].message) || res.statusText;
      const code = res.status === 401 || res.status === 403 ? "bad_key" : res.status === 429 ? "limit" : /nsfw|safety|flagged/i.test(msg) ? "blocked" : "failed";
      throw Object.assign(new Error(`cloudflare ${res.status} ${String(msg).slice(0, 120)}`), { code });
    }
    return { mime: "image/jpeg", bytes: Buffer.from(j.result.image, "base64") };
  } catch (err) {
    if (signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
    if (err.name === "AbortError") throw Object.assign(new Error("timeout"), { code: "timeout" });
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// ---------- storage ----------
const BUCKET = "nexa-images";
const sbUrl = () => (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const sbKey = () => process.env.SUPABASE_SECRET_KEY || "";
const sbHeaders = (extra = {}) => { const k = sbKey(); return { apikey: k, ...(k.startsWith("eyJ") ? { Authorization: `Bearer ${k}` } : {}), ...extra }; };
let bucketReady = false;
async function ensureBucket() {
  if (bucketReady) return;
  const r = await fetch(`${sbUrl()}/storage/v1/bucket/${BUCKET}`, { headers: sbHeaders() });
  if (!r.ok) {
    const c = await fetch(`${sbUrl()}/storage/v1/bucket`, { method: "POST", headers: sbHeaders({ "Content-Type": "application/json" }), body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true, file_size_limit: 5 * 1024 * 1024, allowed_mime_types: ["image/jpeg", "image/png"] }) });
    if (!c.ok && c.status !== 409) throw new Error("bucket " + c.status + " " + (await c.text()).slice(0, 120));
  }
  bucketReady = true;
}

/** Stores the image and returns its public URL. Without cloud storage it returns a data URL. */
export async function storeImage(userId, { mime, bytes }) {
  if (!sbUrl() || !sbKey() || !userId) return `data:${mime};base64,${bytes.toString("base64")}`;
  await ensureBucket();
  const path = `${userId}/${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.jpg`;
  const r = await fetch(`${sbUrl()}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: sbHeaders({ "Content-Type": mime, "x-upsert": "false" }), body: bytes });
  if (!r.ok) throw new Error("upload " + r.status + " " + (await r.text()).slice(0, 120));
  return `${sbUrl()}/storage/v1/object/public/${BUCKET}/${path}`;
}

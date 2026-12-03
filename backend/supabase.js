// Server-side Supabase access through the REST API with the SECRET key.
// The secret key never leaves the server. The browser only gets the URL and the publishable key.

import crypto from "node:crypto";

const url = () => (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const secret = () => process.env.SUPABASE_SECRET_KEY || "";
export const cloudEnabled = () => !!(url() && secret() && process.env.SUPABASE_PUBLISHABLE_KEY);

/** What the browser needs to sign people in. Both values are public by design. */
export function publicConfig() {
  return cloudEnabled() ? { supabaseUrl: url(), supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY } : null;
}

function headers(extra = {}) {
  const key = secret();
  return { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}), "Content-Type": "application/json", ...extra };
}

async function rest(path, init = {}) {
  const res = await fetch(`${url()}/rest/v1/${path}`, { ...init, headers: headers(init.headers) });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!res.ok) throw Object.assign(new Error(`Supabase ${res.status}: ${body?.message || text}`.slice(0, 200)), { status: res.status, code: body?.code });
  return body;
}

/** Adds an email to the waitlist. Returns true when it was new. */
export async function addToWaitlist(email) {
  const rows = await rest("waitlist?on_conflict=email", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ email }),
  });
  return Array.isArray(rows) && rows.length > 0;
}

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no look-alikes (l, o, 0, 1)
function newCode(len = 7) {
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Stores an agent definition and returns its short code. */
export async function createShare(agent, userId = null) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newCode();
    try {
      await rest("shared_agents", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ code, agent, created_by: userId }) });
      return code;
    } catch (err) {
      if (err.code === "23505") continue; // code already taken: try another one
      throw err;
    }
  }
  throw new Error("Could not create a share code");
}

export async function getShare(code) {
  const rows = await rest(`shared_agents?code=eq.${encodeURIComponent(code)}&select=agent&limit=1`);
  return Array.isArray(rows) && rows[0] ? rows[0].agent : null;
}

/**
 * Uses one unit of today's quota for a user. Returns what is left (>= 0), -1 when the limit is reached,
 * or null when the quota table is not reachable (callers treat that as "not allowed").
 */
export async function useQuota(userId, kind, limit) {
  try {
    const left = await rest("rpc/use_quota", { method: "POST", body: JSON.stringify({ p_user: userId, p_kind: kind, p_limit: limit }) });
    return typeof left === "number" ? left : null;
  } catch (err) {
    console.warn("[quota]", err.message);
    return null;
  }
}

/** Gives one use back (today's row for this kind) when the AI failed. Never throws. */
export async function refundQuota(userId, kind) {
  try {
    const rows = await rest(`usage_daily?user_id=eq.${encodeURIComponent(userId)}&kind=eq.${encodeURIComponent(kind)}&select=day,count&order=day.desc&limit=1`);
    const row = Array.isArray(rows) && rows[0];
    if (!row || !(row.count > 0)) return;
    await rest(`usage_daily?user_id=eq.${encodeURIComponent(userId)}&kind=eq.${encodeURIComponent(kind)}&day=eq.${encodeURIComponent(row.day)}`, { method: "PATCH", body: JSON.stringify({ count: row.count - 1 }), headers: { Prefer: "return=minimal" } });
  } catch (err) { console.warn("[quota] refund", err.message); }
}

/** Deletes a user and everything they own (their synced data goes with them through the database cascade). */
export async function deleteUser(userId) {
  await rest(`shared_agents?created_by=eq.${encodeURIComponent(userId)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  const res = await fetch(`${url()}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { method: "DELETE", headers: headers() });
  if (!res.ok) throw new Error(`Could not delete the account (${res.status})`);
}

/** Checks a signed-in user's access token and returns their id, or null. */
export async function userFromToken(token) {
  if (!token || !cloudEnabled()) return null;
  try {
    const res = await fetch(`${url()}/auth/v1/user`, { headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const user = await res.json();
    return user?.id || null;
  } catch { return null; }
}

// ---------- public usage stats (anonymous counters, no personal data) ----------
/** Adds one to a named counter. Never throws: stats must not break the product. */
export async function bumpStat(kind) {
  if (!cloudEnabled()) return;
  try { await rest("rpc/bump_stat", { method: "POST", body: JSON.stringify({ k: kind }) }); }
  catch (err) { if (!bumpStat.warned) { console.warn("[stats]", err.message); bumpStat.warned = true; } }
}
/** All counters, plus the number of shared reports. Missing pieces come back as null. */
export async function readStats() {
  const out = { counters: null, reports: null };
  try { const rows = await rest("stats?select=kind,count"); out.counters = Object.fromEntries((rows || []).map((r) => [r.kind, Number(r.count) || 0])); } catch {}
  try {
    const res = await fetch(`${url()}/rest/v1/shared_agents?select=code&agent->>type=eq.report`, { method: "HEAD", headers: headers({ Prefer: "count=exact", Range: "0-0" }) });
    const total = (res.headers.get("content-range") || "").split("/")[1];
    if (res.ok && total && total !== "*") out.reports = Number(total);
  } catch {}
  return out;
}

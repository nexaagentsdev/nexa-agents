# API reference

All endpoints live on the same origin as the app. Endpoints that use the AI need a Supabase access token:

```
Authorization: Bearer <supabase access token>
```

Errors are JSON: `{ "error": "<code or message>" }`. Common codes: `login_required` (401), `daily_limit` (429), `quota_unavailable` (503), `blocked` (the model declined).

---

## `GET /api/health`

Reports what is switched on.

```json
{
  "ok": true,
  "ai": true,
  "provider": "Gemini",
  "search": true,
  "market": true,
  "images": false,
  "cloud": { "supabaseUrl": "https://…supabase.co", "supabaseKey": "sb_publishable_…" },
  "model": "gemini-flash-lite-latest"
}
```

## `POST /api/chat`

Streams an agent reply as `text/plain`.

```json
{
  "agentId": "scout",
  "messages": [{ "role": "user", "content": "How is Nvidia stock doing today?" }],
  "about": "I run a small coffee brand in Lisbon.",
  "agent": { "name": "Trade Mentor", "skill": "sage", "tone": "professional" },
  "docs": [{ "doc": "trading-plan.pdf", "text": "Maximum risk per trade: 1%…" }]
}
```

| Field | Notes |
| --- | --- |
| `agentId` | `scout`, `quill`, `atlas`, `sage`, `echo`, `nova`, or `custom` |
| `messages` | Recent history, oldest first, ending with a user message. One message may carry `attachment: { mime, data }` (PDF or image, base64) |
| `about` | Optional memory written by the user |
| `agent` | Required for `custom`: the agent definition |
| `docs` | Optional document passages for custom agents |

The stream mixes answer text with tool step lines. A step line starts with the record separator character `\u001e`, then JSON, then a newline:

```json
{ "id": "0-0", "name": "calculate", "label": "Calculating", "detail": "" }
{ "id": "0-0", "done": true, "ok": true }
```

Answers end with hidden lines the app turns into buttons:

```
[[next: Compare it with its main competitors | What are the biggest risks? | Summarize the latest news]]
[[remember: I run a small coffee brand in Lisbon.]]
```

Headers: `X-Quota-Remaining`, and `X-Market` (base64 JSON of market cards) when a stock was detected up front.

## `POST /api/task`

Runs an autonomous task or deep research and streams newline-delimited JSON.

```json
{ "agentId": "scout", "goal": "Compare the pricing of Notion, Obsidian and Evernote", "mode": "task" }
```

`mode` is `task` or `deep`. Events:

| Event | Payload |
| --- | --- |
| `plan` | `steps`: the plan or research questions |
| `tool` | `id`, `name`, `label`, `detail`, `step` |
| `tool_done` | `id`, `ok`, `found` (search hits), `market` (card) |
| `writing` | the report is being written |
| `delta` | `text`: a piece of the report |
| `final` | `text`, `model`, `mode`, `sources` |
| `error` | `error`: `blocked`, `bad_key` or `unavailable` |
| `ping` | keep-alive |

Tracked topics send two optional fields with `POST /api/task`: `previous` (the earlier report, up to six thousand characters) and `previousAt` (its date). The new report then starts with how it differs from that report.

## `GET /api/earnings?symbols=NVDA,AAPL`

Up to eight US tickers. Returns `{ "earnings": [{ "symbol", "next": { "date", "hour", "quarter", "year", "epsEstimate", "revenueEstimate" } | null, "history": [{ "quarter", "year", "actual", "estimate", "surprisePct" }] }] }` from Finnhub. Stock chats that mention earnings or results get the same data in an `X-Earnings` header (base64 JSON) and as a card in Studio.

## `GET /api/snapshot?symbol=NVDA`

One US ticker. Returns `{ "snapshot": { "symbol", "metrics": { "revenueGrowthTTMYoy", "grossMarginTTM", "netProfitMarginTTM", "peTTM", "forwardPE", … }, "peers": [{ "symbol", "revenueGrowth", "netMargin", "pe" }] } }` from Finnhub (latest reported figures). Stock chats about fundamentals, valuation or peers get the same data in an `X-Snapshot` header (base64 JSON) and as a card in Studio.

## `POST /api/extract`

Turns a PDF or a photo of a page into plain text for a knowledge agent.

```json
{ "file": { "mime": "application/pdf", "data": "<base64>" } }
```

Response: `{ "text": "…", "truncated": false }`. Uses one AI allowance, refunded on failure.

## Share links

| Endpoint | Purpose |
| --- | --- |
| `POST /api/share` | Body `{ "agent": { … } }` (signed in). Returns `{ "code", "path" }` |
| `GET /api/share/:code` | Returns `{ "agent": { … } }` |
| `GET /a/:code` | Redirects to Studio, which offers to add the agent |

Only the agent definition is shared. Chats and documents never are.

### Shared reports

| Endpoint | Purpose |
| --- | --- |
| `POST /api/report-share` | Body `{ "text", "goal", "mode": "task" \| "deep", "agent", "sources": [{ "url", "title" }] }`. No account needed. Returns `{ "code", "path" }` |
| `GET /r/:code` | The report as a public, read-only page, rendered on the server with its sources |

Only the finished report is published, never the rest of the chat. Text is escaped and only `http` and `https` links are kept. Example: [nexaagents.dev/r/v6rwnjh](https://nexaagents.dev/r/v6rwnjh)

## Account and waitlist

| Endpoint | Purpose |
| --- | --- |
| `POST /api/account/delete` | Deletes the signed-in user and everything they own |
| `POST /api/waitlist` | Body `{ "email": "…" }` |

## Limits

Daily per user (reset at midnight Jakarta time), configurable through environment variables:

| Kind | Variable | Default |
| --- | --- | --- |
| Chat replies | `AI_DAILY_LIMIT` | 40 |
| Web searches | `SEARCH_DAILY_LIMIT` | 10 |
| Autonomous tasks | `TASK_DAILY_LIMIT` | 5 |
| Deep research | `DEEP_DAILY_LIMIT` | 3 |
| Images | `IMAGE_DAILY_LIMIT` | 10 |

Per address rate limits also protect every route.

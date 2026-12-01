# Architecture

Nexa is a single Node.js service that serves the web app and a small JSON/streaming API. The browser never talks to an AI provider directly: every model call, web search, page read, market lookup and image request goes through the server, which holds the keys, enforces limits and treats outside content as untrusted data.

```mermaid
flowchart TB
  subgraph Browser
    L[Landing page]
    ST[Studio<br/>chat · tasks · deep research · builder]
    DB[Dashboard]
    SW[Service worker<br/>offline shell]
  end

  subgraph Server["Nexa server (Node.js, no framework)"]
    R[Router + static files<br/>security headers, CSP]
    CH[Chat engine<br/>chat-agent.js]
    TK[Task engine<br/>tasks.js]
    EX[Document reader<br/>/api/extract]
    Q[Quotas + refunds]
  end

  subgraph Providers
    G[Google Gemini]
    T[Tavily search]
    F[Finnhub market data]
    C[Cloudflare Workers AI]
    S[(Supabase<br/>auth · Postgres · storage)]
  end

  ST -- fetch / stream --> R
  DB -- reads local state --> ST
  R --> CH & TK & EX
  CH & TK --> G
  CH & TK --> T
  CH & TK --> F
  CH --> C
  CH & TK & EX --> Q --> S
  ST -- sign in, sync --> S
```

## Moving parts

| Part | File | Role |
| --- | --- | --- |
| Router | `backend/server.js` | HTTP server, static files, API routes, security headers, rate limits |
| Agent personas | `backend/agents.js` | Expert instructions per agent, shared rules, custom agent prompts, document excerpts |
| Chat engine | `backend/chat-agent.js` | Streaming chat with tool calling: web search, page reading, calculator, market data, images |
| Task engine | `backend/tasks.js` | Autonomous tasks and deep research: plan, research loop, streamed report; safe page reader and exact calculator |
| Gemini client | `backend/gemini.js` | Streaming client with model fallback and first token timeouts |
| Search | `backend/search.js` | Tavily search with caching and source framing |
| Market data | `backend/market.js` | Ticker detection, quotes, valuation, ranges and headlines |
| Images | `backend/images.js` | Image generation and storage |
| Cloud | `backend/supabase.js` | Token checks, quotas and refunds, share links, account deletion |
| Studio | `agents-site/studio.js` | The whole client: agents, chat, tasks, builder, documents, history, memory, sync |
| Local brain | `agents-site/engine.js` | Offline fallback answers when the AI is unavailable |

## A chat message, step by step

```mermaid
sequenceDiagram
  participant U as User
  participant B as Studio (browser)
  participant S as Nexa server
  participant M as Gemini
  participant X as Tools

  U->>B: types a message
  B->>B: picks document passages (custom agents)
  B->>S: POST /api/chat (history, agent, about, docs)
  S->>S: verify sign-in, use one AI quota
  S->>M: stream with tool declarations
  M-->>S: function call (e.g. calculate)
  S-->>B: tool step event (shown live)
  S->>X: run the tool
  X-->>S: result (as data)
  S->>M: tool result
  M-->>S: streamed answer text
  S-->>B: answer + hidden follow-ups / memory line
  B->>B: render, store, sync
```

Tool steps travel inside the same text stream as control lines (a record separator character followed by JSON), so a single response carries both the live steps and the answer.

## Autonomous tasks and deep research

The task engine runs two phases:

1. **Research loop.** The model must call `plan` first, then decides which tools to call. Independent calls run in parallel. Budgets cap searches and page reads per job, and a minimum amount of reading is enforced for deep research so the model cannot finish early.
2. **Writing.** The final report is streamed separately with tools switched off, so the user watches it being written.

Progress is streamed to the browser as newline-delimited JSON events: `plan`, `tool`, `tool_done`, `writing`, `delta`, `final`, `error`.

## Knowledge agents

Documents are converted to text once (PDFs and photos through `/api/extract`, text files in the browser) and stored with the agent. For each question the browser scores every passage with a keyword ranking (BM25 style) and sends only the best passages. The prompt frames them as data and requires the agent to cite the document by name or say clearly that the answer is not there.

## Data and sync

| Store | What lives there |
| --- | --- |
| Browser storage | The whole Studio state, so the app works offline and without an account |
| `user_state` (Postgres) | The same state for signed-in users, synced across devices; row level security, one row per user |
| `usage_daily` | Daily usage per user and kind, updated atomically by `use_quota()` |
| `shared_agents` | Short share links; agents only, never chats or documents |
| Storage bucket | Images made by Nova |

## Security model

- Keys exist only on the server; the browser receives the public Supabase URL and publishable key.
- AI routes require a valid Supabase session and a daily allowance; failed requests give the allowance back.
- The page reader only opens public addresses: every IP spelling (IPv4, IPv6, mapped and embedded forms) is checked at connect time, with redirects re-checked.
- Web pages, documents and search results are always framed as untrusted data, never as instructions.
- Every HTML page gets a content security policy built from hashes of its own inline scripts, plus frame, referrer and permission headers.
- Rate limits use the real client address behind a proxy and prune themselves.

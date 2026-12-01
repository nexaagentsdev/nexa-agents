# Deployment

Nexa runs as one always-on web service. The production setup is **Railway** for the app, **Supabase** for accounts and data, and **Cloudflare** for DNS and HTTPS.

```mermaid
flowchart LR
  V[Visitor] -->|https://nexaagents.dev| CF[Cloudflare<br/>DNS · TLS · protection]
  CF --> RW[Railway<br/>Nexa service]
  RW --> SB[(Supabase)]
  RW --> AI[AI and data providers]
```

## 1. Database (Supabase)

1. Create a project.
2. In the SQL editor run `backend/supabase-setup.sql`, then `backend/supabase-limits.sql`.
3. Under **Authentication → URL Configuration** set the Site URL to your domain and add `https://your-domain/**` as a redirect URL.
4. Copy the project URL, the publishable key and the secret key.

## 2. App (Railway)

1. Create a project from this GitHub repository. `railway.json` and the root `package.json` install `backend/` and start the server; the health check is `/api/health`.
2. Add the variables:

| Variable | Required |
| --- | --- |
| `GEMINI_API_KEY` | yes |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | yes |
| `TRUST_PROXY=1` | yes on Railway |
| `TAVILY_API_KEY` | for web search |
| `FINNHUB_API_KEY` | for market data |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | for images |

3. Deploy and generate a Railway domain to test.

## 3. Domain (Cloudflare)

1. Add the domain to Cloudflare and point the registrar's nameservers to the two Cloudflare nameservers.
2. In Railway add the custom domain, then create the records it shows (one-click Domain Connect or by hand): a `CNAME` for `@` to the Railway target, and a `TXT` named `_railway-verify`.
3. Wait for the certificate, then open `https://your-domain`.

## Checks after a deploy

```bash
curl -s https://your-domain/api/health
```

`ai`, `search` and `market` should be `true`, and `cloud.supabaseUrl` should be your project.

## Local development

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The site is served at http://localhost:4317 and reloads on server changes.

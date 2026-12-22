# Changelog

## A clearer homepage

- New headline: research any stock in plain words
- **Try it live** in the hero: type or pick a US ticker and see revenue growth, net margin, P/E, the 52 week move, the last quarter against its estimate, the next report date and peers, straight from `/api/snapshot` and `/api/earnings`, with no account
- The Live data section adds a **Company snapshot** card
- In the Watchlist, tap a ticker to open its company snapshot in chat

## Company snapshot

- Ask about a company's fundamentals, margins, valuation or peers and the reply opens with a **Snapshot** card from Finnhub: growth, profitability, valuation, balance sheet and risk, plus a table against up to three peers
- Peer rankings are computed on the server, so comparisons in the reply always match the figures
- New endpoint: `GET /api/snapshot?symbol=NVDA`

## Earnings radar

- Ask about a company's earnings or results and the reply opens with an **Earnings** card from Finnhub: the last four quarters, EPS actual against the estimate, beat or miss with the surprise, and the next report date with its EPS estimate
- The **Watchlist** tab lists **Upcoming earnings** for every ticker you follow, sorted by date, with before the open or after the close
- Agents lead with the most recent reported quarter and trust the company data over older web results
- New endpoint: `GET /api/earnings?symbols=NVDA,AAPL`

## Track a topic and compare stocks

- **Track a topic**: tap Track under any task or deep research report. It lives in the new Topics tab, and Refresh researches the question again from fresh sources, starting with **What is different from your last report**
- **Compare stocks**: ask about two companies, such as NVDA vs AMD, and get a live side by side table from Finnhub: price, today, day and year range, distance from the year high, market cap and P/E
- Fixed: tickers written on their own (like NVDA) were not recognised as stock questions
- Echo writes the whole reply, greeting included, in the customer's language

## Watchlist briefs

- New **Watchlist** tab in the Studio workspace: add up to eight US tickers, then **Brief me** pulls live prices and the latest headlines for each and Scout sums them up, with one live row per ticker
- Sage keeps every figure it writes tied to a calculator result and no longer adds units the user did not use
- Market data no longer mistakes a capitalised word at the start of a sentence (like "Growth") for a company
- Anonymous usage counters (no personal data) behind a new `GET /api/stats`

## Shareable reports

- Every finished task and deep research report has a **Share** button that publishes it as a clean, read-only page at `/r/<code>`, with its sources and a preview card for X and chat apps
- No account needed to share; only the report is published, never the rest of the chat
- Every agent works without an account; the Agent Console menu on phones responds to every tap

## Live on nexaagents.dev

- Production on Railway with Cloudflare DNS and HTTPS, accounts on Supabase
- Tutorial video, brand banner and full documentation

## Smarter agents

- Agents call tools during a normal chat: web search, page reading, calculator, market data
- Expert instructions per agent, each with its own creativity level
- **About you** memory used by every agent, and **Remember this?** suggestions
- Follow-up suggestions written by the AI for each conversation
- Edit and resend your last message
- Nova creates images

## Knowledge agents and markets

- Documents in the Agent Builder: PDFs, photos of pages, text and Markdown
- Passage ranking per question, citations by document name, honest "not in the documents" answers
- Trading plan coach template
- Live market cards and a market data tool for tasks and deep research

## Tasks and research

- Autonomous tasks with a live plan and tool log
- Deep research with research questions, enforced reading, a streamed report, contents and PDF export
- Chat history with search, and reading PDFs and images in chat

## Foundations

- Six agents, Agent Builder, share links, accounts and sync, daily limits
- Night aurora design, dashboard, installable app with offline support
- Security headers, safe page reader, quota refunds

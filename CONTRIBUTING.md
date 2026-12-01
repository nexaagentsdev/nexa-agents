# Contributing

Thanks for your interest in Nexa.

## Getting started

```bash
git clone https://github.com/nexaagentsdev/nexa-agents.git
cd nexa-agents/backend
npm install
cp .env.example .env    # add your own keys
npm run dev
```

Open http://localhost:4317. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together.

## Guidelines

- Keep the server dependency free where possible: plain Node.js, `fetch`, no framework.
- Never put keys in code, tests or screenshots. Use `.env`, which is ignored by git.
- Treat anything from the web or from documents as data. Do not let it change agent instructions.
- Keep the interface fast on phones: animate with transform and opacity only.
- Match the existing style: small focused functions, clear names, comments that explain why.

## Reporting bugs and ideas

Open an issue with what you expected, what happened and steps to reproduce. For security problems, follow [SECURITY.md](SECURITY.md) instead.

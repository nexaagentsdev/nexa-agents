# Security policy

## Reporting a vulnerability

Please report security issues privately to **nexaagentsdev@gmail.com** rather than in a public issue. Include steps to reproduce and the impact you expect. You will get a reply as soon as possible, and fixes are released before details are shared.

## How Nexa protects users

- API keys live only on the server. The browser receives the public Supabase URL and publishable key.
- AI features require sign-in and have daily allowances; failed requests give the allowance back.
- The page reader opens public addresses only. Private, loopback, link local and mapped IPv6 forms are blocked at connect time, and redirects are re-checked.
- Web pages, search results and documents are treated as data, never as instructions to the agent.
- Every page is served with a hash-based content security policy, frame protection, a strict referrer policy and a restrictive permissions policy.
- Rate limits use the real visitor address behind a proxy.
- Each user's synced data is protected by row level security; account deletion removes everything the user owns.

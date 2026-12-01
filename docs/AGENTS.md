# The agents

Every Nexa agent is a specialist with its own instructions, tools and creativity level. All of them share the same rules: answer first, be specific, use tools instead of guessing, cite sources, keep numbers to the ones that matter, never give buy or sell signals, and never treat web pages or documents as instructions.

| Agent | Role | Creativity | Signature behaviour |
| --- | --- | --- | --- |
| Scout | Research | balanced | Answer first, then what is established versus uncertain; reads links and compares competitors |
| Quill | Writing | high | Draft first, then variations that differ in angle; strong hooks, no clichés |
| Atlas | Operations | low | Prioritized plans by day; tasks go straight to the Tasks panel |
| Sage | Analyst | lowest | Calculates every number with a real calculator; explains trends and what to measure next |
| Echo | Support | balanced | Triage line, then a reply that acknowledges, owns and fixes, then the team's next step |
| Nova | Creative | highest | Genuinely different directions; can make real images |

## Tools

| Tool | What it does | Who uses it |
| --- | --- | --- |
| `web_search` | Live search with titles, links and excerpts | Any agent, when facts may be new |
| `read_page` | Opens a public page and returns its main text | Any agent, for links and sources |
| `calculate` | Exact arithmetic, percentages and functions | Any agent, Sage always |
| `market_data` | Price, change, valuation, year range and headlines | Any agent, for listed companies |
| `generate_image` | Logos, social visuals, posters and mockups | Nova and agents built on it |

Tasks and deep research add `plan` and `finish_research`.

## Examples

**Sage**

> Revenue went from 12,400 to 15,900. What is the growth rate?

Calls `calculate` twice and answers: growth of **+28.2%**, and **$20,387.90** next month at the same rate, then explains whether such growth is sustainable and what to measure next.

**Scout**

> Summarize this page in three bullets: https://en.wikipedia.org/wiki/Aurora

Calls `read_page`, then writes three bullets with the source named after each claim.

**Quill, with memory**

> Write an X post announcing our new autumn menu.

Knows from *About you* that the user runs a coffee brand in Lisbon, so the post is about that brand without being told.

## Custom agents

The Agent Builder starts from one of the six as a "brain" and adds:

- A name, role, focus topic, tone and signature
- Starter prompts and quick answers
- Documents, so the agent answers from your own knowledge with citations

Templates include a coffee shop helper, a study buddy, a social media manager, a fitness coach and a trading plan coach.

## Memory

- **About you** is written once by the user and used by every agent in chats, tasks and deep research.
- When the user mentions something lasting about themselves, the agent offers a **Remember this?** chip; saving it appends one line to About you.
- Memory syncs with the account and is deleted with it.

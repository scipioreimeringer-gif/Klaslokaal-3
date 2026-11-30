# Claude Code setup for TeachyRooms

Prepared in the repo (no website code changed):
- `CLAUDE.md` — compact project memory (architecture, roles, learning lines, classroom, AI, design, test/deploy rules).
- `.claude/agents/` — six subagents: `teachy-frontend`, `teachy-supabase`, `teachy-tester`, `teachy-classroom`, `teachy-ai`,
  `teachy-didactics` (read-only reviewer). Used only when a task clearly needs that specialist.
- `.claude/skills/` — `/teachy-test`, `/teachy-deploy`, `/teachy-security`, `/teachy-design`, `/teachy-ai`, `/teachy-optimize`,
  `/teachy-classroom`, `/teachy-homework`.
- `docs/regression-tests.md` — Playwright proposal (test project, fictional accounts, stubs).

Currently installed plugins on the claude.ai account: **none**. This session already has a built-in `/code-review` and
`/security-review`, so those need no plugin.

## Plugin assessment
| Plugin | Useful for TeachyRooms? | Account / cost | Risk | Advice |
|---|---|---|---|---|
| Frontend Design | Yes: UI polish guidance (skill only) | none | low (instructions only) | Install |
| Playwright (MCP) | Yes: real browser checks, future e2e | none; runs a local browser | medium: can click anything in sites you're signed in to → use a test project/preview | Install; point at test env |
| Context7 (MCP) | Yes: current Next.js 15 / Supabase / React 19 docs → fewer wrong APIs | free tier, optional key | low: sends library names/queries, no project data | Install |
| Vercel (MCP) | Partly: deployment status, build/runtime logs | Vercel login (OAuth) | medium: may change env vars or deploy | Optional; read-only use, ask before any change |
| Supabase (MCP) | Partly: schema and log inspection | Supabase personal access token | **high**: can run SQL on production | Only with `--read-only` and a **test** project ref; never production write access |
| Sentry | Later: runtime error tracking | Sentry account; free dev tier, paid beyond; needs an SDK in the app (code + dependency change) | low–medium (error data incl. URLs leaves the app) | Not now; decide separately |
| Code Review | Already built in (`/code-review`) | uses Claude tokens | low | Not needed |
| Superpowers | Limited: heavy multi-step workflows (brainstorm/plan/TDD, many subagents) | none; community-maintained | medium: more tokens, third-party prompts | Skip (conflicts with "minimise tokens") |

## What you do yourself (Claude Code in a terminal; these dialogs are not available in this desktop session)
Check the current install commands in each provider's docs; typical forms:
- Frontend Design: `/plugin` → official Anthropic marketplace → install `frontend-design`.
- Playwright: `claude mcp add playwright -- npx @playwright/mcp@latest`
- Context7: `claude mcp add --transport http context7 https://mcp.context7.com/mcp`
- Supabase (test project, read-only): create a **separate** Supabase project, then
  `claude mcp add supabase -- npx -y @supabase/mcp-server-supabase@latest --read-only --project-ref=<TEST_PROJECT_REF>`
  with the access token in an environment variable on your machine (never in the repo or in chat).
- Vercel (optional): `claude mcp add --transport http vercel https://mcp.vercel.com` and sign in when asked.
Tell me before giving any integration access to production data; I will not connect one myself.

## Note
`.claude/launch.json` points to a Node binary in a temporary session folder; on another machine use `npm run dev`.

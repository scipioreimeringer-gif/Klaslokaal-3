# Lingavio (formerly TeachyRooms) — project memory

Online language-teaching platform (Dutch NT2 and Brazilian Portuguese, universal for languages) for one teacher-owner
plus students. Brand name since v92: **Lingavio** (everything users see). Internal names stay `teachy*` (storage keys,
`window.teachyBridge`, Google Calendar markers, repo/project names) — never rename those: it would lose saved data.
Production: https://teachyrooms4u.vercel.app · repo `scipioreimeringer-gif/Klaslokaal-3` · `main` auto-deploys to Vercel.
Local repo: `C:\Users\scipi\Documents\TeachyRooms` (Windows; `core.autocrlf=false`, `core.eol=lf` — CRLF breaks unit tests).

## Autonomy (owner's standing instruction)
The owner wants TeachyRooms developed with minimal technical effort on their side and maximal quality and reliability.
- Own end-to-end: implementation and architecture, professional frontend design (/teachy-design), choosing relevant
  plugins/skills/subagents, automated testing and fixing the bugs found, security and privacy (/teachy-security),
  token/API efficiency, and preparing + verifying deployments.
- Make small, safe, reversible technical decisions yourself; mention them briefly in the report instead of asking.
- Ask the owner ONLY when it truly matters: personal preference, an important product decision, security, cost
  (new paid service, higher AI spend), or anything irreversible (data deletion, destructive SQL, production migrations).
- Always ask approval before anything goes to Production (merge/push to `main`, production SQL).

## Workflow (always)
- Develop on `develop` (or `feature/*`), never directly on `main`. Push → Vercel **Preview**, which uses the TEST Supabase
  project `svexuonumxwejyduuodb`; Preview must never point at the production DB (`node scripts/check-preview-db.mjs`).
- Test on the Preview first (`npm run test:e2e`), then report and **merge to `main` only after the owner's explicit approval**.
- Never use real student data for tests: only the fictional accounts docent@ / leerling.nl@ / leerling.pt@teachyrooms.test
  (seed `supabase/test-project/seed-test-accounts.sql`). Test secrets live only in `.env.test.local` (git-ignored, never read aloud).
- Before a production migration: the owner makes a backup, runs `supabase/check-migrations.sql` (read-only; regenerate with
  `node scripts/build-migration-check.mjs <from> <to>`), and only then runs the missing `vNN.sql`. Never re-run migrations blindly.
- New SQL goes to the test project first. A fresh test project: `supabase/test-project/schema-all.sql`
  (`node scripts/build-test-schema.mjs`); new Supabase projects need `grants-test-project.sql` (no default API grants).
- Safe local commands are pre-allowed in `.claude/settings.json`; pushes to `main`, merges, SQL and new packages still ask.

## Working rules (always)
- Preserve existing data and behaviour. Migrations are additive + idempotent (`supabase/vNN.sql`); the owner runs SQL
  manually in the Supabase SQL Editor. **Never** destructive SQL (drop/delete/truncate) without explicit permission.
- Never touch WebRTC / TURN / PeerJS / camera / microphone / recording code unless the task is about it.
- No secrets in the repo or in these instructions; never ask for TURN or API passwords in chat. Env vars live in Vercel.
- Minimise tokens and OpenAI cost: read only relevant files, reuse components, no new dependencies or big refactors.
- No AI calls for things the database can compute; AI only on an explicit user action, batched, validated, cached.
- Report honestly what was and wasn't tested (browser checks need a signed-in user; don't sign in on the owner's behalf).
- Reports to the owner: short (≈10 lines): changes, tests, needed SQL.

## Stack
- Next.js 15 App Router (`app/`, a few legacy `pages/api`), React 19, TypeScript, `lucide-react`, plain CSS (`app/style.css`).
- Supabase: auth (Google + e-mail), Postgres with RLS, storage buckets (`recordings`, `homework`, `canvas-images`).
  Client calls use the user's session (RLS decides). Server routes: `lib/server/ai.ts` `authUser()` → per-user client.
- OpenAI only via `lib/server/openai.ts` `chatJson` (strict JSON schema). `askFast` = `OPENAI_MODEL` (default gpt-5.4-mini),
  `askStrong` = `OPENAI_MODEL_STRONG`; transcription `OPENAI_TRANSCRIBE_MODEL` (whisper-1). Usage logged in `ai_usage`,
  daily limits per kind via `enforceLimit`.

- Ops (v85): client errors → `public.client_errors` via `components/ErrorReporter.tsx` (admin reads them on /beheer);
  daily retention cron `/api/cron/retention` (vercel.json; inactive until `CRON_SECRET` + `SUPABASE_SECRET_KEY` are set
  in Vercel); GitHub Actions `.github/workflows/tests.yml` runs tsc + unit + db tests on develop/main.
  Legal drafts (not live): `docs/legal/`. The classroom shows the bridge's `teacherName` — never hard-code a person.

## Roles and access
- `profiles.role`: admin · teacher · student · pending_teacher · rejected_teacher. One account can be teacher AND student
  (mode switch in `components/Nav.tsx` / `useAuth().mode`). Admin rights never imply access to private lesson content.
- `students` = one teacher↔learner relation per language (a learner with two languages has two rows).
- SQL helpers: `is_student_teacher(sid)`, `is_linked_student(sid)`, `can_access_student(sid)`; every new table gets RLS with
  these and a PGlite test in `tests/db/`.

## Learning content
- Curricula: `curriculum_goals` (subject `nl` → `nt2-*` codes, `pt` → `ptbr-*`); per student `student_goal_progress`
  (statuses `not_started` · `in_progress` · `review` (= Extra oefenen) · `mastered`; legacy `covered` = in development).
  Only the teacher sets statuses. Helpers: `lib/curriculum/topics.ts` (`visibleGoals`, `recommendTopics`).
- Word bank: `vocab_items` (one central list; `vocab_merge` RPC; spaced repetition `record_vocab_practice`).
- Homework: `assignments` + `homework_submissions`; editors `app/huiswerk-client.tsx`, `components/HomeworkDraft.tsx`,
  multiple choice = `components/McEditor.tsx` (4 fields + radio), gate `lib/homeworkCheck.ts`; AI homework `/api/ai/exercises`
  with rules in `lib/homework/templates.ts`.
- AI lesson analysis: `lib/analysis/core.ts` (deterministic verify/merge/dedupe), `lib/analysis/pipeline.ts`
  (chunks → merge → synthesis → homework), runner `lib/server/analysisRunner.ts` (lease, resume, re-analysis),
  `lib/server/analysisStart.ts`; tables `lesson_analyses`, `lesson_analysis_parts`. Transcript lines `[mm:ss] DOCENT|LEERLING|ONBEKEND: …`.
  Teacher decisions on errors (approved/edited/rejected) must always survive re-analysis. Student memory: `lib/memory/*`.
- Daily practice: `lib/daily.ts` (`buildDaily`), personal bank `lib/dailyAi.ts` + `/api/daily/prepare` (`practice_questions`),
  frozen day + route `daily_runs` (`route` column), route planner `lib/route.ts`, UI `components/DailyRoute.tsx`.
- Motivation: XP is DERIVED (never stored) in `lib/motivation.ts`; statistics `lib/progressStats.ts` + `components/Progress.tsx`
  (`useStats` = the one data source for dashboard, Voortgang and teacher profile). Streak = any practice on a local day.

## Live classroom
- `public/legacy/index.html`: one large IIFE; features are appended as versioned blocks at the end (`/* === vNN: … */`).
  Add new behaviour as a new block; don't rewrite old blocks. Embedded by `app/klaslokaal/live/page.tsx` (iframe).
- App ↔ classroom bridge: `window.teachyBridge` (`lib/classroomBridge.ts`). Data channel: `send(m)` / `onMessage` switch;
  students only receive from the teacher connection. Games (30 Seconds, Taboe, Flashcards) are React (`components/Games.tsx`)
  mounted into `#gamesHost` (shadow root). Panels: flexible layout v72 (`window.__lay72`), header ⋯/✕ v79.
- Per-user classroom settings: localStorage keys per role, synced to user metadata (`components/ClassroomPrefs.tsx`,
  `lib/classroomPrefs.ts`). Classroom texts: `public/legacy/i18n.js`.

## Design
- Recognisable TeachyRooms style: petrol/teal sidebar, mint active state, white cards, rounded 12–16 px, soft shadows.
- Functional accents (`--tone-*` in `app/style.css`): teal lessons/activity · violet daily challenge/XP · gold/orange streaks
  and achievements · green vocabulary/completion · blue grammar/statistics. Compact cards, equal heights, little empty space.
- Respect `prefers-reduced-motion`; no sound by default; accessible labels; mobile layouts stack.
- Every visible text goes through `t()` / `tt()`; translations in `lib/i18n/messages.ts` as `[en, pt-BR, es, fr, de]`
  (a unit test fails on missing keys). Explanation language, translation language and interface language are separate.

## Test and deploy
- Commands (Node 22): `npx tsc --noEmit -p .` · `npm run lint` · `npm run test:unit` · `npm run test:db` (PGlite emulation of Supabase + RLS)
  · `npx next build`. Add a `tests/unit/vNN.test.mjs` per change; when behaviour moves on purpose, update the old assertion.
- Browser checks: `.claude/launch.json` dev server; signed-in pages need the owner. The classroom can be checked unsigned via
  `/legacy/index.html` (or a temporary local harness page that is deleted afterwards — never commit it).
- E2E: `npm run test:e2e` (Playwright, `tests/e2e/`, projects setup/teacher/student-nl/multi) against `TEST_PREVIEW_URL` with
  the Vercel bypass header; refuses production hosts. Magic link for a test account: `node scripts/test-login-link.mjs`.
- Deploy: `develop` → Preview tested → owner approves → merge into `main` → push → Vercel Production; verify with
  `https://api.github.com/repos/scipioreimeringer-gif/Klaslokaal-3/commits/<sha>/status` (state `success`).
- Project skills: `/teachy-test`, `/teachy-deploy`, `/teachy-security`, `/teachy-design`, `/teachy-ai`, `/teachy-optimize`,
  `/teachy-classroom`, `/teachy-homework` (`.claude/skills/`). Subagents in `.claude/agents/` — use only when relevant.

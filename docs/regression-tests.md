# TeachyRooms — proposal: compact end-to-end regression set (Playwright)

Status (2026-11-30): **implemented** in `tests/e2e/` (privacy, teacher core, student core, two-browser classroom) with the
fictional accounts `docent@ / leerling.nl@ / leerling.pt@teachyrooms.test` on the test Supabase project; run with
`npm run test:e2e` against the develop Preview (14 passed, 1 skipped: peer connection). The plan below is the original proposal;
admin/dual-role/homework specs are still to add. Existing safety net stays: `npm run test:unit` (≈390 pure/source tests)
and `npm run test:db` (PGlite emulation of Supabase + RLS). This adds a small browser layer on top.

## Principles
- Runs against a **separate Supabase test project** (never production) + `next dev`/preview URL. Env via `.env.test.local` (git-ignored).
- Fictional accounts only, created by a seed script with the **test** project's service key on the test machine (never in the repo):
  `teacher@test.teachy`, `student-nl@test.teachy`, `student-pt@test.teachy`, `dual@test.teachy` (teacher + student),
  `admin@test.teachy`. Sign-in via Supabase e-mail OTP/password **on the test project** (Playwright `storageState` per role).
- No real recordings, students, payments, invitations e-mails or Google Calendar writes. Mail/Calendar/OpenAI are stubbed:
  `page.route('**/api/ai/**', …)` returns fixed JSON; calendar export tests only check generated links/ICS.
- Media: Chromium flags `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`; two browser contexts
  (teacher + student) for classroom tests. TURN not required on localhost.
- Each spec cleans up its own rows (by a `test_run_id` tag) — still never in production.

## Specs (≈12 files, ~10 min)
| Spec | Checks |
|---|---|
| `auth.spec` | sign-in per role; signed-out user is redirected; pending teacher sees request status |
| `roles.spec` | teacher nav groups; student 6 items; dual account mode switch keeps the agenda; admin sees Beheer only |
| `privacy.spec` | student A cannot open student B's profile/report URLs; teacher B sees nothing of teacher A (expect empty / 403) |
| `classroom.spec` | two contexts join the same room; video tiles present; panels open/close; ⋯ menu maximise/reset; layout local only |
| `games.spec` | teacher opens Spelletjes → menu visible (mount width > 0); start Flashcards/30 Seconds/Taboe; student sees same round; close restores layout |
| `screenshare.spec` | `getDisplayMedia` stubbed with a canvas stream; Scherm delen → student sees video; Stop delen resets |
| `canvas-board.spec` | typing on Canvas and a stroke on Bord arrive at the other context |
| `reactions.spec` | teacher reaction appears in both contexts; student has no button; cooldown respected |
| `homework.spec` | create MC item with 4 fields + radio; publish blocked when invalid; student answers; teacher sees score; NL and PT items |
| `daily-route.spec` | `/api/daily/prepare` stubbed; start route → 10 questions → next rounds open existing games; refresh resumes same round/position; second completion gives no extra daily XP |
| `progress.spec` | XP/level and streak on Overzicht equal Voortgang for seeded practice sessions; week goal change persists |
| `agenda.spec` | teacher plans a lesson in the test project; student sees it in own time zone; booking form opens via `/agenda?boeken=1` (no e-mail sent) |

## Setup (when approved)
1. `npm i -D @playwright/test` and `npx playwright install chromium` (one dev dependency, no runtime impact).
2. `playwright.config.ts` with projects `teacher`, `student`, `dual`, `admin` (storageState from a global setup that signs in).
3. `tests/e2e/seed.ts` (test project only) + `tests/e2e/*.spec.ts` as above; script `npm run test:e2e`.
4. Optional later: run on Vercel Preview deployments in CI before merging to `main`.

## What stays manual
Real WebRTC over TURN between two networks, real microphone talk-time estimates, real OpenAI quality (sampled review with
`teachy-didactics`), and recordings/transcription on permitted test audio.

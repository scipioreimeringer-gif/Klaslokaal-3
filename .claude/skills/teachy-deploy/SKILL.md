---
name: teachy-deploy
description: Ship a TeachyRooms change - develop → Vercel Preview (test DB) → owner approval → main (Production). Use after /teachy-test passed.
---
Flow: work on `develop` (or `feature/*`), never directly on `main`.
1. Confirm /teachy-test passed in this session (typecheck, unit, build; DB tests if SQL changed).
2. `git status --short` — no temporary files (e.g. `public/zz-*.html`), no `.env*`, no `tests/e2e/.auth`, no secrets.
3. Commit on `develop` with `vNN: <summary>` + short body (cause, change); write the message to a file and use `git commit -F`.
4. `git push origin develop` (via the terminal tab if the shell lacks credentials) → Vercel builds a Preview that uses the TEST
   Supabase project (svexuonumxwejyduuodb), never production.
5. Verify the Preview: `node scripts/check-preview-db.mjs` (must say test project), then `npm run test:e2e` (fictional accounts).
   New SQL: run it in the TEST project first.
6. Report (≤10 lines) and ASK the owner for approval to merge. Do not merge without an explicit yes.
7. After approval: production SQL? → the owner first makes a backup (Supabase → Database → Backups, or export), then runs
   `supabase/check-migrations.sql` (read-only) to see what is already there, then runs only the missing `supabase/vNN.sql`.
8. Merge `develop` into `main`, push, poll once after ~2 min:
   `https://api.github.com/repos/scipioreimeringer-gif/Klaslokaal-3/commits/<sha>/status` → `success`.
Never run SQL against production yourself; never force-push; never re-run migrations blindly.

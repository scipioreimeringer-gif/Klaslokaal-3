---
name: teachy-deploy
description: Ship a finished TeachyRooms change to Vercel Production via main. Use only after /teachy-test passed and the owner asked to deploy.
---
1. Confirm /teachy-test passed in this session (typecheck, unit, build; DB tests if SQL changed).
2. `git status --short` — no temporary files (e.g. `public/zz-*.html`), no `.env*`, no secrets.
3. Commit to `main` with a message `vNN: <summary>` + short body (cause, change). Write the message to a file and use `git commit -F`.
4. `git push origin main` (via the terminal tab if the shell lacks credentials).
5. Poll once after ~2 min: `https://api.github.com/repos/scipioreimeringer-gif/Klaslokaal-3/commits/<sha>/status` → `success`.
6. Report (≤10 lines): commit, what changed, tests, needed SQL (`supabase/vNN.sql`, which the owner runs manually), untested parts.
Never run SQL against production; never force-push.

---
name: teachy-test
description: Run TeachyRooms' checks (typecheck, unit tests, PGlite DB tests, build) and summarise. Use before any deploy or when asked to test.
---
1. `npx tsc --noEmit -p .` — must be clean.
2. `npm run test:unit` — report `# tests / # pass / # fail`; show only failing test names + first error line.
3. If `supabase/*.sql` or RLS changed: `npm run test:db` (PGlite emulation; add the new vNN test to the `test:db` script).
4. `npx next build` — exit code 0.
5. For an intentional behaviour change, update the old assertion with a `// vNN:` note; never delete a test to make it pass.
6. Add `tests/unit/vNN.test.mjs` for new behaviour. Use fictional data only; never create real lessons, payments or invitations.
Report: one line per step (pass counts) + what could not be tested (e.g. signed-in browser flows).

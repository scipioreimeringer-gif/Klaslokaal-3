---
name: teachy-test
description: Run TeachyRooms' checks (typecheck, unit tests, PGlite DB tests, build, e2e on Preview) and summarise. Use before any merge or when asked to test.
---
1. `npx tsc --noEmit -p .` — must be clean.
2. `npm run test:unit` — report `# tests / # pass / # fail`; show only failing test names + first error line.
3. If `supabase/*.sql` or RLS changed: `npm run test:db` (PGlite emulation; add the new vNN test to the `test:db` script).
4. `npx next build` — exit code 0.
5. After pushing to `develop`: `npm run test:e2e` (Playwright against the Vercel Preview + test Supabase project, fictional
   accounts docent@ / leerling.nl@ / leerling.pt@teachyrooms.test; config in `.env.test.local`, never commit it).
   The env guard refuses production hosts. Peer-to-peer classroom steps may skip on networks without a connection.
6. For an intentional behaviour change, update the old assertion with a `// vNN:` note; never delete a test to make it pass.
7. Add `tests/unit/vNN.test.mjs` for new behaviour (and an e2e step for key flows). Fictional data only; never real
   student data, lessons, payments or invitations.
Report: one line per step (pass counts) + what could not be tested.

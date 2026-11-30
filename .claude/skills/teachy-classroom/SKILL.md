---
name: teachy-classroom
description: Change or debug the live classroom (public/legacy/index.html) without breaking calls, recording or sync.
---
1. Find the relevant versioned block by its `/* === vNN:` header (grep), read only that block.
2. Add the change as a NEW block at the end of the IIFE, before the final `})();</script>`; patch older blocks only for a tiny, necessary hook.
3. Never recreate video elements, tracks, PeerJS calls or the recorder; layout changes are CSS/positions only.
4. Events: small objects via `send()`; handle in `onMessage`; teacher-only events are ignored when `isT`.
5. Strings in public/legacy/i18n.js; per-user settings as role-specific localStorage keys added to lib/classroomPrefs.ts.
6. Verify unsigned at /legacy/index.html or with a temporary harness page in public/ (delete before commit); check the console.
7. State honestly that two-person flows (WebRTC, sharing, games sync, recording) still need a real lesson test.

---
name: teachy-security
description: Security and privacy review of a TeachyRooms change: RLS, server-side authorisation, secrets, data separation between teachers/students/admin, AI data minimisation.
---
Check the diff (or named files) for:
- New tables/RPCs/buckets: RLS enabled; policies via is_student_teacher / is_linked_student / can_access_student; admin no backdoor.
- API routes: `authUser(req)` first; access via `studentAccess` / role checks before reading or writing; inputs validated (uuid, lengths).
- No service-role key, API keys, TURN credentials or passwords in code, tests, CLAUDE.md or skills.
- Classroom events: only the teacher may send teacher-only events; receivers ignore others.
- AI: only compact, necessary learner data; no private teacher notes to students; usage limits enforced.
- SQL: additive and idempotent only; flag anything destructive and ask the owner.
Output: findings ranked by severity with file:line and a concrete fix; say explicitly when nothing was found.

---
name: teachy-homework
description: Work on TeachyRooms homework (manual and AI homework, editors, multiple choice, publishing, making and reviewing).
---
- Editors: app/huiswerk-client.tsx (DraftEditor, publish), components/HomeworkDraft.tsx (AI draft), components/McEditor.tsx (4 fields + radio).
- Quality gate: lib/homeworkCheck.ts (`itemIssues`, `setIssues`) before publishing; publish only after a successful save; keep input on errors.
- Generation: /api/ai/exercises with rules in lib/homework/templates.ts (`itemProblem`: exactly four options, one correct, answer not visible).
- Player: ExercisePlayer in components/Learning.tsx (auto-check via checkText; open tasks get one AI feedback call).
- Submissions: homework_submissions; teacher feedback via save_homework_review.
- Test with fictional Dutch AND Portuguese items (tests/unit, e.g. v77.test.mjs); never publish to a real student while testing.

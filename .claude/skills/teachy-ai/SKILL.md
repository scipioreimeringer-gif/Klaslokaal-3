---
name: teachy-ai
description: Build or change an AI feature in TeachyRooms cost-efficiently and safely (OpenAI via chatJson, schemas, validation, caching).
---
1. Can the database compute it? Then no AI.
2. Trigger only on an explicit user action; never on page open/refresh; batch requests.
3. Use `askFast` (or `askStrong` only for quality-critical synthesis) with a strict zod schema and a bounded maxTokens; `enforceLimit(db, userId, kind)`.
4. Compact context: ids/aliases instead of long texts, top-N items, no full transcripts unless required.
5. Validate every item in code (pure function in lib/, unit-tested); drop invalid items instead of guessing; cache valid results in a table with RLS.
6. Explanation language ≠ translation language ≠ interface language; target-language sentences stay in the target language.
7. Never invent learner errors; only certain, teacher-kept errors; teacher decisions are never overwritten.

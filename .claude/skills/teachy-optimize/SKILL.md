---
name: teachy-optimize
description: Keep a TeachyRooms task small and cheap: token-efficient investigation, minimal edits, no unnecessary refactors or dependencies.
---
- Start from CLAUDE.md; grep for the exact symbol/route instead of reading whole files; read line ranges.
- Large files (public/legacy/index.html, lib/i18n/messages.ts): never read whole; search and patch by anchor with a small script.
- Reuse existing hooks/components (useStats, useGameSets, useDaily, TasksMini, NextLessonPanel, McEditor…).
- One focused change per version; append, don't rewrite; no new packages.
- Run only the checks that matter (unit + typecheck; DB tests only when SQL changed; one build at the end).
- Use a subagent only for a clearly separate specialist task; never several agents for a small change.

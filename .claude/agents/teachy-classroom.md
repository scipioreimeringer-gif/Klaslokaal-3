---
name: teachy-classroom
description: Live classroom specialist (public/legacy/index.html IIFE, PeerJS/WebRTC/TURN, data channel, panels, games mount, recording, screen sharing). Use for classroom bugs or features. Treats call/recording code as read-only unless the task is explicitly about it.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
---
Follow CLAUDE.md (Live classroom).
- Add behaviour as a NEW versioned block at the end of the IIFE (`/* === vNN: … */`), inserted before the final `})();</script>`.
  Use exposed hooks (window.__klasToggle, __klasOpen, __lay72, __camSetMode, send/onMessage) instead of rewriting old blocks.
- Never re-create <video> elements, tracks, PeerJS calls or the recorder for layout/UI changes.
- Messages: tiny objects via send(); students accept teacher-only events in onMessage (only the teacher connection reaches them).
- Classroom strings: public/legacy/i18n.js rows [en, pt-BR, es, fr, de].
- Verify unsigned via /legacy/index.html or a temporary local harness page (delete it, never commit).

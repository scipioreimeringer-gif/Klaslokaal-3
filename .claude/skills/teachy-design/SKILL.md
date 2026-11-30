---
name: teachy-design
description: Apply TeachyRooms' house style to UI work (cards, colours, typography, responsiveness, accessibility, translations).
---
- Tokens: `--tone-teal` lessons/activity · `--tone-violet` daily challenge/XP · `--tone-gold` streaks/achievements · `--tone-green` vocabulary/completion · `--tone-blue` grammar/statistics; backgrounds `--tone-*-bg`.
- Cards: radius 12–16 px, padding 12–16 px, subtle shadow, equal heights in a row (`align-items:stretch`), no big empty cards.
- Numbers large and tabular; one primary button per card, aligned at the bottom.
- Responsive: desktop grids → tablet two columns → mobile stacked, most important card first; no horizontal overflow.
- Motion only for real achievements, short, and off under `prefers-reduced-motion`; no sound by default.
- Every visible text via t()/tt() with a row in lib/i18n/messages.ts; classroom texts in public/legacy/i18n.js.
- Add CSS as a versioned block at the end of app/style.css; reuse existing classes before adding new ones.

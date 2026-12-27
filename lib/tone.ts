// v115: a fixed, friendly colour per person (from the name or id), so a student is recognisable everywhere
// (student cards, classroom chooser). Uses the functional tones of app/style.css; same input → same colour.
export const TONES = ['teal', 'violet', 'gold', 'blue', 'green', 'coral'] as const;
export type Tone = (typeof TONES)[number];
export function toneOf(key: string): Tone {
  let h = 0; for (const c of String(key || '')) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return TONES[h % TONES.length];
}

/** v178: a student's colour is the level (A0–C2), the same on every card, chip and header; no level = neutral grey. */
export const levelOf = (level?: string | null) => { const l = String(level || '').trim().toUpperCase(); return /^(A[0-2]|B[12]|C[12])$/.test(l) ? l : ''; };
export const levelClass = (level?: string | null) => 'lvl-' + (levelOf(level).toLowerCase() || 'none');

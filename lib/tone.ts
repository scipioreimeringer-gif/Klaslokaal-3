// v115: a fixed, friendly colour per person (from the name or id), so a student is recognisable everywhere
// (student cards, classroom chooser). Uses the functional tones of app/style.css; same input → same colour.
export const TONES = ['teal', 'violet', 'gold', 'blue', 'green', 'coral'] as const;
export type Tone = (typeof TONES)[number];
export function toneOf(key: string): Tone {
  let h = 0; for (const c of String(key || '')) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return TONES[h % TONES.length];
}

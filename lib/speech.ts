// v211: read a word or sentence aloud with the voice that is already on the phone or computer. No AI and no costs.
export type Voice = {lang: string; name: string; localService: boolean; default?: boolean};
/** Best first. Portuguese is Brazilian only: a Portuguese voice from Portugal would teach another pronunciation. */
const ACCENTS: Record<string, string[]> = {nl: ['nl-NL', 'nl-BE', 'nl'], pt: ['pt-BR'], en: ['en-GB', 'en-US', 'en'], es: ['es-ES', 'es-MX', 'es-US', 'es'], fr: ['fr-FR', 'fr-CA', 'fr'], de: ['de-DE', 'de-AT', 'de'], it: ['it-IT', 'it']};
const tag = (s: string) => s.replace('_', '-').toLowerCase();   // older Android phones write nl_NL

/** The voice for a language, or null: then there is no button, because another language's voice only confuses. A voice on the device itself goes first. */
export function pickVoice<V extends Voice>(voices: V[], lang: string): V | null {
  for (const a of ACCENTS[lang] || []) { const l = voices.filter(v => tag(v.lang) === a.toLowerCase()); if (l.length) return l.find(v => v.localService) || l[0]; }
  return null;
}
/** What is read: no brackets, and two forms ("liep / liepen") with a pause in between. */
export const spoken = (text: string) => text.replace(/\([^)]*\)/g, ' ').replace(/\s*[/·]\s*/g, ', ').replace(/_{2,}|…/g, ' ').replace(/\s+/g, ' ').trim();

// v93: public facts about who runs Lingavio — used by the landing page, /privacy, /terms and /contact.
// Change them here only (one place). No secrets belong in this file: everything here is shown publicly.
export const SITE = {
  name: 'Lingavio',
  url: 'https://www.lingavio.com',
  owner: 'Scipio Reimeringer',
  country: {nl: 'Portugal', en: 'Portugal'},
  email: 'scipio.reimeringer@gmail.com',
  /** Date of the current privacy policy and terms (ISO). */
  updated: '2026-12-02',
};

/** Pages that anyone can open without an account (AuthGate lets them through; robots/sitemap list them). */
export const PUBLIC_PATHS = ['/privacy', '/terms', '/contact'];

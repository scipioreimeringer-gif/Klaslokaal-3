// v93: structure of the public legal pages (privacy policy, terms, contact). Content is data (not UI strings): the
// full text exists in English and Dutch and is rendered by components/LegalPage.tsx. URLs and e-mail addresses in the
// text become links automatically.
export type LegalLang = 'en' | 'nl';
export type LegalSection = {id?: string; h: string; p?: string[]; list?: string[]; table?: {head: string[]; rows: string[][]}; after?: string[]};
export type LegalDoc = {title: string; intro: string[]; sections: LegalSection[]};

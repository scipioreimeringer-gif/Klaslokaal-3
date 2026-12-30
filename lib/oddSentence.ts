// v234 (owner, 30 December 2026): "Quero me ver" was said in a lesson. "Eigenlijk moet de AI eruit halen dat het een slechte zin is,
// en dat dit niet zo op deze manier wordt geoefend." The analysis marks such a mistake (odd); reports made before that are checked
// here, without AI, for the clear cases only. The mistake still counts for the grammar that is practised, with other sentences.
// A sentence that the teacher corrected (edited) is always used.
import {normAnswer} from './answers.ts';
import {aboutSelf} from './tidyFill.ts';

const sets = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new Set(v.split(' '))]));
/** The same small word twice is stammering. Not: je je (je je baan), dat dat, die die, nous nous, that that, sie sie. */
const TWICE = sets({nl: 'ik de een van in op naar en', pt: 'eu você ele ela de do da em no na para o um uma que e com', en: 'i he she we they the a an to of in and', es: 'yo tú él de del en el un una que y con para', fr: 'je de du le la un une et à que', de: 'ich du er wir ein eine und zu in mit'});
/** A sentence never ends with these: the learner stopped halfway. */
const OPEN = sets({nl: 'de en omdat want mijn', pt: 'de do da dos das em no na com e mas o os', en: 'the a an and because my your their', es: 'de del en con el y para', fr: 'de du et mon ma un', de: 'und weil mein dem'});

type M = {original: string; corrected: string; said?: string; odd?: boolean; edited?: boolean};
/** Is this sentence no good to practise with, even when the mistake in it is corrected? said = only when the learner sees it too. */
export function oddSentence(m: M, language: string): boolean {
  if (m.edited) return false;
  if (m.odd) return true;
  const lang = String(language || '').slice(0, 2), at = m.said ? m.said.toLowerCase().indexOf(m.original.toLowerCase()) : -1;
  const full = at < 0 ? m.corrected : m.said!.slice(0, at) + m.corrected + m.said!.slice(at + m.original.length), w = normAnswer(full).split(' ').filter(Boolean);
  return aboutSelf(full, lang) || w.some((x, i) => i > 0 && x === w[i - 1] && !!TWICE[lang]?.has(x)) || !!OPEN[lang]?.has(w[w.length - 1]);
}

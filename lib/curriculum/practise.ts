// v255: which practice topics (lib/wordex/topics.ts) belong to a point of the learning line, for all six languages. "a2-01 participle aux"
// = nt2-a2-01 (Perfectum) is practised with nl-participle and nl-aux; the first one is the main one. A point that is not here (pronunciation,
// irony, regional variation) has no fixed sentences. Written by hand; the unit test checks every code. No AI, no database.
import {dailyTopic} from '../topicPick.ts';
import {TOPICS, type TopicCode} from '../wordex/topics.ts';
import {BY_CODE, CURRICULUM, PREFIX} from './registry.ts';

const ROWS: Record<string, string> = {
  nl: `a1-02 personal; a1-03 present; a1-04 present; a1-05 article; a1-06 plural; a1-07 inversion; a1-08 question ask; a1-09 negation; a1-10 pronoun; a1-11 demonstrative; a1-12 modal; a1-13 clock; a1-14 er; a1-15 adjective; a1-16 going; a1-17 gladly; a1-18 conjunction;
a2-01 participle aux; a2-02 separable; a2-03 past; a2-04 subclause; a2-05 reflexive; a2-06 infinitive; a2-07 comparison; a2-08 imperative; a2-09 placeorder; a2-10 going conditional; a2-11 diminutive; a2-12 preposition; a2-13 modalpast; a2-14 er; a2-15 pronoun;
b1-01 subclause conjunction timeconj; b1-02 relative relprep; b1-03 passive passiveperf; b1-04 er preppron; b1-05 conditional; b1-06 pluperfect; b1-07 progressive infinitive; b1-08 letting; b1-09 needing; b1-10 indirect; b1-11 verbprep preppron; b1-12 wordform; b1-13 doubleinf subclause; b1-14 signal; b1-15 doubleinf; b1-16 indefinite;
b2-01 reduced subclause; b2-02 participial; b2-03 nominal; b2-04 particle; b2-05 register; b2-06 passivemodal passiveperf; b2-07 reference; b2-08 collocation; b2-09 irrealis; b2-10 midfield; b2-11 dtspelling; b2-12 passivemodal; b2-13 relwhat; b2-14 supposition;
c1-02 linking; c1-06 article particle; c1-07 focus; c1-08 modalperf; c1-09 reduced; c1-10 pairs agreement; dl-01 article; dl-02 verbprep; dl-03 past participle; dl-05 inversion subclause placeorder; dl-06 er`,
  pt: `a1-02 pronoun; a1-03 serestar; a1-04 ter; a1-05 present; a1-06 irregular; a1-07 article plural; a1-08 article adjective; a1-09 question negation; a1-10 contraction preposition; a1-11 possessive; a1-12 demonstrative; a1-13 adjective; a1-14 time; a1-15 modal; a1-16 future; a1-17 gerund;
a2-01 perfect; a2-02 perfect; a2-03 imperfect; a2-04 pastchoice; a2-05 reflexive; a2-06 comparison superlative; a2-07 object; a2-08 imperative; a2-09 futuresimple future; a2-10 porpara; a2-11 timeword; a2-12 conjunction; a2-13 negation much; a2-14 prepphrase;
b1-01 subjunctive; b1-02 futuresubj; b1-03 imperfectsubj; b1-04 conditional; b1-05 ifclause; b1-06 relative; b1-07 object clitic; b1-08 personalinf; b1-09 passive sepassive; b1-10 reported; b1-11 pluperfect; b1-12 verbprep; b1-13 linking; b1-14 aspect;
b2-01 compsubj; b2-02 thirdcond; b2-03 personalinf; b2-04 clitic; b2-05 concession relprep; b2-06 wordform; b2-08 regency; b2-09 crase; b2-10 agreement; b2-11 idiom; b2-12 connadv; b2-13 relative subjunctive; b2-14 personalinf subjunctive; b2-15 sepassive; b2-16 conditional; b2-17 reduced;
c1-02 subtle; c1-03 concadv; c1-06 idiom; c1-07 academic; c1-08 reduced; c1-09 regadv; dl-02 irregular; dl-03 serestar; dl-04 article adjective; dl-05 preposition verbprep; dl-06 porpara; dl-07 pastchoice; dl-08 subjunctive`,
  en: `a1-01 be; a1-02 present; a1-03 ask dont; a1-04 article; a1-05 plural; a1-06 possessive; a1-07 demonstrative; a1-08 thereis; a1-09 can; a1-11 continuous; a1-12 question; a1-13 frequency; a1-14 placetime; a1-15 howmuch; a1-16 comparison; a1-17 future past;
a2-01 past; a2-02 didnt; a2-03 pastcont; a2-04 perfect; a2-05 forsince; a2-06 future; a2-07 comparison; a2-08 howmuch; a2-09 obligation; a2-10 geruinf; a2-11 objectpron; a2-12 relative; a2-13 firstcond; a2-14 phrasal; a2-15 connector; a2-16 can;
b1-01 perfectpast; b1-02 perfectcont; b1-03 pastperfect; b1-04 futureperf; b1-05 secondcond; b1-06 thirdcond; b1-07 passive; b1-08 reported; b1-09 deduction; b1-10 obligation; b1-11 usedto; b1-12 relative; b1-13 geruinf; b1-14 tags indirect; b1-15 phrasal verbprep; b1-16 connector linking;
b2-01 thirdcond; b2-02 futureperf; b2-03 pastperfect pastcont; b2-04 passiveadv; b2-05 pastmodal; b2-06 wish; b2-07 causative; b2-08 relative; b2-09 participle; b2-10 reporting; b2-11 geruinf; b2-12 linking; b2-13 cleft; b2-15 collocation wordform phrasal;
c1-01 inversion; c1-02 condadv; c1-03 cleft; c1-05 perfinf; c1-07 subjunctive; c1-08 nounprep; c1-09 participle; c1-10 condadv linking; c1-13 collocation nounprep`,
  es: `a1-02 present; a1-03 irregular stemchange; a1-04 serestar hay; a1-05 article plural; a1-06 adjective; a1-07 possessive demonstrative; a1-08 question negation; a1-09 gustar; a1-10 reflexive; a1-11 preposition; a1-12 modal; a1-13 future; a1-14 gerund; a1-15 much comparison; a1-16 imperative;
a2-01 perfect; a2-02 past; a2-03 pastirreg; a2-04 imperfect; a2-05 pastchoice; a2-06 object; a2-07 indirect; a2-08 pronplace; a2-09 imperative negimperative; a2-10 porpara; a2-11 comparison; a2-12 indefinite; a2-13 relative; a2-14 periphrasis; a2-15 futuresimple conditional; a2-16 connector timeword;
b1-01 pastchoice perfect; b1-02 pluperfect; b1-03 futuresimple; b1-04 conditional; b1-05 subjunctive; b1-06 subjunctive; b1-07 subjdoubt; b1-08 subjtime; b1-09 negimperative pronplace; b1-10 imperfectsubj; b1-11 ifclause; b1-12 reported; b1-13 impersonal; b1-14 relprep; b1-15 meaningchange; b1-16 linking;
b2-01 imperfectsubj; b2-02 perfectsubj; b2-03 thirdcond; b2-04 thirdcond; b2-05 condconn; b2-06 relsubj; b2-07 condconn; b2-08 passive impersonal; b2-09 sevalues; b2-10 cuyo; b2-11 aspect; b2-12 reported; b2-13 neuterlo; b2-14 focus;
c1-01 mood; c1-04 condconn; c1-05 relprep cuyo; c1-06 nonfinite; c1-07 pronplace; c1-08 focus; c1-09 wordform; c1-10 connadv; c1-11 collocation verbprep`,
  fr: `a1-01 etreavoir; a1-02 present; a1-03 irregular; a1-04 article; a1-05 adjective plural; a1-06 possessive demonstrative; a1-07 ask question; a1-08 negation; a1-09 cest; a1-10 preposition contraction; a1-11 partitive; a1-12 reflexive; a1-13 modal; a1-14 nearfuture; a1-15 imperative; a1-16 perfect;
a2-01 perfect perfectetre; a2-02 perfectetre; a2-03 imperfect; a2-04 pastchoice; a2-05 future; a2-06 polite; a2-07 object; a2-08 yen; a2-09 comparison; a2-10 morenegation; a2-11 relative; a2-12 adverb; a2-13 partitive indefinite; a2-14 imperative object; a2-15 connector; a2-16 forsince;
b1-01 pluperfect; b1-02 pastchoice pluperfect; b1-03 conditional ifclause; b1-04 thirdcond; b1-05 subjunctive; b1-06 subjchoice subjunctive; b1-07 dont; b1-08 twopronouns; b1-09 partagreement; b1-10 passive; b1-11 reported; b1-12 gerund; b1-13 celui; b1-14 concession connector; b1-15 cequi;
b2-01 futureperf; b2-02 thirdcond; b2-03 subjpast; b2-04 subjchoice; b2-05 subjconj; b2-06 lequel; b2-07 cequi; b2-08 twopronouns; b2-09 partagreement; b2-10 reported; b2-11 participle gerund; b2-12 causative passive; b2-13 wordform; b2-14 linking;
c1-01 subjchoice; c1-02 literary; c1-03 hypothesis; c1-04 reported; c1-05 lequel dont; c1-06 nesubtle; c1-07 inversion; c1-08 partagreement twopronouns; c1-09 wordform; c1-10 participle; c1-11 linking; c1-12 register collocation`,
  de: `a1-01 be; a1-02 present; a1-03 strong; a1-04 article; a1-05 plural; a1-06 accusative; a1-07 negation; a1-08 possessive demonstrative; a1-09 question ask; a1-10 inversion; a1-11 separable; a1-12 modal; a1-13 dativeprep dative; a1-14 timeprep direction; a1-15 imperative polite; a1-16 perfect;
a2-01 aux perfect; a2-02 perfect; a2-03 pastbe; a2-04 dative dativepron pronoun; a2-05 twoway; a2-06 adjective; a2-07 comparison; a2-08 reflexive; a2-09 subclause; a2-10 subclause; a2-11 connector; a2-12 infinitive; a2-13 polite; a2-14 future; a2-15 verbprep; a2-16 indirect;
b1-01 past; b1-02 pluperfect; b1-03 timeconj; b1-04 relative; b1-05 relprep; b1-06 genitive; b1-07 adjbare; b1-08 secondcond; b1-09 passive; b1-10 purpose; b1-11 dacompound; b1-12 verbprep dacompound; b1-13 ndecl; b1-14 although; b1-15 pairs;
b2-01 pastcond; b2-02 reported; b2-03 modalguess; b2-04 modalguess future; b2-05 passivestate; b2-06 passivealt; b2-07 participle; b2-08 nominal; b2-09 genitive; b2-10 relwhat; b2-11 linking; b2-12 midfield; b2-13 nounverb; b2-14 nounprep verbprep;
c1-01 reported secondcond; c1-02 modalguess; c1-03 condadv although; c1-04 nominal; c1-05 participle; c1-06 gerundive passivealt; c1-07 inversion midfield; c1-08 linking dacompound; c1-09 particle; c1-10 nounverb collocation; c1-11 purpose infinitive; c1-12 formal`,
};
const MAP = new Map<string, TopicCode[]>(Object.entries(ROWS).flatMap(([lang, rows]) => rows.split(';').map(r => { const [code, ...topics] = r.trim().split(' '); return [PREFIX[lang] + code, topics.map(t => `${lang}-${t}` as TopicCode)] as [string, TopicCode[]]; })));
export const MAPPED = [...MAP.keys()];
/** The practice topics of one point of the learning line; [] = nothing to practise here. */
export const topicsOfPoint = (code: string | null | undefined): TopicCode[] => MAP.get(String(code || '')) || [];
const same = (a: string | undefined, b: string) => !!a && a.trim().toLowerCase() === b.trim().toLowerCase();
/** The same for a name, in any language of the screen: a point of the learning line, a topic of the exercises, or a name from homework or a lesson. */
export function topicsNamed(title: string, lang: string): TopicCode[] {
  const own = TOPICS.find(t => t.lang === lang && t.ready && same(t.title, title)); if (own) return [own.code];
  const point = BY_CODE.get(title) || CURRICULUM.find(t => t.subject === lang && Object.values(t.titles).some(x => same(x, title))), found = topicsOfPoint(point?.code); if (found.length || point) return found;
  const c = dailyTopic(title, lang); return c ? [c] : [];
}
export const linePath = (studentId: string, topics: string[]) => '/oefenen/leerlijn?student=' + encodeURIComponent(studentId) + (topics.length ? '&punt=' + topics.join(',') : '');

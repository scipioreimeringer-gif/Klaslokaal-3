// v220: the teacher puts recommended grammar in the daily exercises.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dailyTopic, suggestDaily, topicLevel} from '../../lib/topicPick.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';

const S = (topic, wrong, answered) => ({key: topic, topic, goal: null, word: false, answered, wrong, pct: Math.round((answered - wrong) / answered * 100), enough: answered >= 5, often: []});
test('a name from homework or the learning line finds its topic, always in the same language', () => {
  assert.equal(dailyTopic('de of het', 'nl'), 'nl-article'); assert.equal(dailyTopic('Hoofdzin: werkwoord op plaats 2', 'nl'), 'nl-inversion'); assert.equal(dailyTopic('Lidwoorden: de, het, een', 'nl'), 'nl-article');
  assert.equal(dailyTopic('Genrekennis', 'nl'), null); assert.equal(dailyTopic('De of het', 'fr'), null);
  for (const x of TOPICS.filter(x => x.ready)) assert.equal(TOPICS.find(y => y.code === dailyTopic(x.title, x.lang)).title, x.title);
});
test('there is always something to recommend, in all six languages and at every level', () => {
  for (const lang of ['nl', 'pt', 'en', 'es', 'de', 'fr']) for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', null]) {
    const r = suggestDaily({lang, level, active: [], focus: [], scores: []});
    assert.equal(r.length, 3, lang + level); assert.ok(r.every(x => TOPICS.some(y => y.code === x.id && y.lang === lang && y.level === topicLevel(level))));
  }
});
test('mistakes from the lessons first; nothing that is on, already recommended or already known', () => {
  const f = (topic, count) => ({topic, count, original: 'de huis', corrected: 'het huis'}), base = {lang: 'nl', level: 'A1', scores: []};
  const r = suggestDaily({...base, active: ['nl-plural'], focus: [f('nl-article', 2), f('nl-plural', 5), f('en-past', 3)], skip: ['nl-present']});
  assert.deepEqual(r[0], {id: 'nl-article', count: 2, original: 'de huis', corrected: 'het huis'}); assert.equal(r.length, 3); assert.ok(!r.some(x => ['nl-plural', 'nl-present', 'en-past'].includes(x.id))); assert.equal(new Set(r.map(x => x.id)).size, 3);
  assert.ok(suggestDaily({...base, active: [], focus: []}).some(x => x.id === 'nl-present')); assert.ok(!suggestDaily({...base, active: [], focus: [], scores: [S('Tegenwoordige tijd', 1, 10)]}).some(x => x.id === 'nl-present'), 'known already');
  assert.equal(suggestDaily({...base, active: [], focus: []}, 0).length, 0);
});
test('levels as teachers write them', () => { assert.deepEqual(['A2+', 'b1', 'C2', '', null].map(topicLevel), ['A2', 'B1', 'C1', 'A1', 'A1']); });
test('the card uses no AI', () => assert.doesNotMatch(readFileSync(new URL('../../components/TopicAdvice.tsx', import.meta.url), 'utf8'), /\/api\//));

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {glossItem, needsGloss} from '../../lib/gloss.ts';
import {follow, PULL} from '../../lib/pull.ts';
test('v245: refreshing also asks again what was loaded a moment ago', async () => {
  const {expire, recent} = await import('../../lib/keep.ts'), at = Date.now() - 1000; assert.equal(recent(at, 60e3), true); expire(); assert.equal(recent(at, 60e3), false); assert.equal(recent(Date.now() + 1, 60e3), true);
  for (const f of ['Progress', 'OpenHomework', 'Tasks']) assert.match(read(`components/${f}.tsx`), /recent\(c/, f);
});
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('v245: a word that was asked gets something stored, so the AI is not asked for it again', () => {
  const o = {tl: 'en', beginner: false, english: false, keep: false}, w = {id: 'a', term: 'het hotel', translation: '', gloss: {}};
  const after = x => ({...w.gloss, ...(x.def ? {def: x.def} : {}), ...(x.tr ? {['tr_' + x.lang]: x.tr} : {})});
  const same = glossItem(w, {tr: 'hotel', def: ''}, o); assert.equal(same.tr, 'hotel', 'the same word in both languages is a translation'); assert.equal(needsGloss(after(same), 'B1', 'en'), false);
  const english = glossItem(w, {tr: 'hotel', def: 'a place that people sleep in'}, {...o, english: true}); assert.equal(english.def, 'hotel', 'never an English meaning as if it were Dutch'); assert.equal(needsGloss(after(english), 'B1', 'en'), false);
  assert.equal(glossItem(w, {tr: 'hotel', def: 'een huis voor gasten'}, o).def, 'een huis voor gasten');
  assert.equal(glossItem(w, {tr: 'hotel', def: 'x'}, {...o, beginner: true}).def, ''); assert.equal(glossItem(w, {tr: 'hotel', def: 'x'}, {...o, keep: true}).def, '', 'an existing meaning stays');
  assert.equal(glossItem({...w, term: 'de fiets', translation: 'the bike'}, {tr: 'fiets'}, o).tr, 'the bike', 'the word itself is not a translation when there is a real one');
  assert.equal(glossItem({...w, translation: 'inn'}, {}, o).tr, 'inn', 'left out by the AI: the translation of the list');
});
test('v245: today\'s questions ask the AI once, also after a failure', () => {
  const r = read('app/api/daily/prepare/route.ts');
  assert.match(r, /attempts'\)\.eq\('student_id', sid\)\.eq\('day', day\)[^\n]+> 1 : false/); assert.match(r, /if \(!again && need && /);
});
test('v245: refreshing only starts the page again: no reload of the site, no AI, not while practising', () => {
  const nav = read('components/Nav.tsx'), pull = read('components/PullRefresh.tsx') + read('lib/pull.ts');
  assert.match(nav, /<PullRefresh key=\{path\} off=\{focus\}/); assert.match(nav, /<Fragment key=\{turn\}>\{children\}<\/Fragment>/);
  assert.doesNotMatch(pull, /location\.reload|\/api\/|sessionStorage|localStorage/);
  assert.ok(follow(PULL) < 84 && follow(-5) === 0 && follow(999) === 84);
});

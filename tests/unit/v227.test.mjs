// v227: Oefenen is simple: the daily exercises and the exercises that are ready; all tiles equally wide.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('v227: no recommendations and no own exercises on Oefenen, a topic link still opens them alone', () => {
  const o = read('app/oefenen/page.tsx'), split = o.indexOf('className="pr-bar"');
  assert.doesNotMatch(o, /ForYou/);
  assert.match(o.slice(0, split), /rel&&onderwerp\?/); assert.ok(o.slice(0, split).includes('<SelfPractice')); assert.ok(!o.slice(split).includes('<SelfPractice'));
  assert.ok(o.slice(split).includes('<RouteCard') && o.slice(split).includes('<VocabGames') && o.slice(split).includes('<OpenHomeworkCard'));
});
test('v227: a last tile that stands alone does not fill the row', () => {
  const css = read('app/style.css'); assert.doesNotMatch(css, /\.game-tile:last-child:nth-child\(odd\)/);
  assert.match(css, /\.oef-choose \.game-grid\{grid-template-columns:repeat\(auto-fill,/);
});

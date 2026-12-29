// v223: the daily exercises have the whole screen, one arrow back that asks first, and the previous answer to look at.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('v223: the practice page hides the menu, the top bar and the bar at the bottom', () => {
  assert.match(read('app/oefenen/dagelijks/page.tsx'), /<Nav focus>/);
  assert.match(read('components/Nav.tsx'), /focus&&!choose\?' is-focus'/); // choosing a child still has the menu
  const css = read('app/style.css'); for (const x of ['.side', '.bottomnav', '.main>.topbar']) assert.ok(css.includes('.shell.is-focus>' + x), x);
});
test('v223: going back asks first and says what happens to the progress', () => {
  const s = read('components/PracticeMode.tsx'), r = read('components/DailyRoute.tsx');
  assert.match(s, /\(ask \? setOpen\('back'\) : back\(\)\)/); assert.match(s, /Wil je echt teruggaan\?/);
  assert.match(r, /Je voortgang blijft bewaard/); assert.match(r, /Deze oefening begint dan de volgende keer opnieuw/);
});
test('v223: every kind of exercise hands over its answer, and looking back changes nothing', () => {
  assert.match(read('components/Learning.tsx'), /function recordItem[\s\S]{0,700}ctx\.onSeen\?\.\(/);
  assert.equal(read('components/WordExercises.tsx').match(/ keep\((m === 'correct'|false), /g).length, 3);
  assert.match(read('components/DailyPractice.tsx'), /keep\(q, ok, /);
  const s = read('components/PracticeMode.tsx'); assert.doesNotMatch(s, /supabase|logPractice/);
});
test('v223: fields on the practice screen are 16px or more, so an iPhone does not zoom in', () => {
  assert.match(read('app/style.css'), /\.is-focus \.route-in input,[^{]*\{font-size:max\(17px,1em\)\}/);
});

// v40 phase 6: the compact workspace navigation.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('navigation (v44): five main tabs per role, the rest under "Meer"; old routes still lead somewhere', () => {
  const ws = read('components/StudentData.tsx');
  assert.match(ws, /main:\[\['overzicht','Home',House\],\['lessen','Lessen',History\],\['woorden','Woorden',Languages\],\['huiswerk','Huiswerk',ClipboardList\],\['doelen','Leerlijn',Route\]\]/); // v64: Leerpad → Leerlijn
  assert.match(ws, /more:\[\['resultaten','Oefenresultaten',Dumbbell\],\['stats','Statistieken',TrendingUp\],\['geheugen','AI-geheugen',Brain\],\['bord','Bord',PenLine\],\['opnames','Opnames',Mic\],\['prive','Privé',Lock\]\]/); // v60: + AI-geheugen
  assert.match(ws, /main:\[\['overzicht','Home',House\],\['woorden','Woorden',Languages\],\['huiswerk','Huiswerk',ClipboardList\]\]/); // v180: Voortgang and Oefenen are pages; v231: the lessons are in the agenda
  assert.match(ws, /more:\[\['bord','Bord',PenLine\],\['opnames','Opnames',Mic\]\]/);
  assert.match(ws, /aria-haspopup="menu"/);
  const css = read('app/style.css');
  assert.match(css, /\.compact-ws \.tabs button\{[^}]*min-height:34px/);
});

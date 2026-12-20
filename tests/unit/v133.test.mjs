// v133: short appointments take half the height in the agenda.
import test from 'node:test'; import assert from 'node:assert/strict';
import {isShort} from '../../lib/agenda.ts';
const i = m => ({starts_at: '2026-12-19T11:30:00Z', ends_at: new Date(Date.parse('2026-12-19T11:30:00Z') + m * 60e3).toISOString()});
test('up to 30 minutes is short', () => { assert.deepEqual([15, 25, 30, 31, 45, 50].map(m => isShort(i(m))), [true, true, true, false, false, false]); });

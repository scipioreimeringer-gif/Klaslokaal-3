// Local TEST settings for the end-to-end tests (from .env.test.local; never committed, never printed).
import {readFileSync, existsSync} from 'node:fs';

const file = '.env.test.local';
const raw = existsSync(file) ? readFileSync(file, 'utf8') : '';
export const env: Record<string, string> = Object.fromEntries(raw.split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l))
  .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));

export const TEST_REF = 'svexuonumxwejyduuodb';
export const PRODUCTION_HOSTS = ['teachyrooms4u.vercel.app'];
/** Where the tests run: TEST_BASE_URL (e.g. http://localhost:3123) or the develop Preview. Never Production. */
export const baseURL = (process.env.TEST_BASE_URL || env.TEST_PREVIEW_URL || 'http://localhost:3123').replace(/\/$/, '');
if (PRODUCTION_HOSTS.some(h => baseURL.includes(h))) throw new Error('Refusing to run end-to-end tests against Production.');
if (env.TEST_SUPABASE_URL && !env.TEST_SUPABASE_URL.includes(TEST_REF)) throw new Error('TEST_SUPABASE_URL is not the test project.');

export const ACCOUNTS = {
  teacher: {email: 'docent@teachyrooms.test', password: env.TEST_TEACHER_PASSWORD},
  studentNl: {email: 'leerling.nl@teachyrooms.test', password: env.TEST_STUDENT_NL_PASSWORD},
  studentPt: {email: 'leerling.pt@teachyrooms.test', password: env.TEST_STUDENT_PT_PASSWORD},
} as const;
export type Role = keyof typeof ACCOUNTS;
export const statePath = (r: Role) => `tests/e2e/.auth/${r}.json`;

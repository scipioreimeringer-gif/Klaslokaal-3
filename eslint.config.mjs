// ESLint (development only): Next.js + TypeScript rules. `npm run lint` must be free of errors.
import {dirname} from 'path';
import {fileURLToPath} from 'url';
import {FlatCompat} from '@eslint/eslintrc';
const compat = new FlatCompat({baseDirectory: dirname(fileURLToPath(import.meta.url))});
const config = [
  {ignores: ['node_modules/**', '.next/**', 'out/**', 'next-env.d.ts', 'public/**', 'tests/.build/**', 'test-results/**', 'playwright-report/**', 'mobile/**']},
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {files: ['lib/turn.ts'], rules: {'prefer-const': 'warn'}},   // call connection code is only touched when a task is about it
];
export default config;

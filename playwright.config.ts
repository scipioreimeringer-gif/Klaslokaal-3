// End-to-end tests (Playwright) — only against the develop Preview or a local dev server on the TEST project.
// Run: npm run test:e2e   (local: set TEST_BASE_URL=http://localhost:3123 and start `npm run dev -- -p 3123`)
import {defineConfig, devices} from '@playwright/test';
import {env, baseURL, statePath} from './tests/e2e/env';

const bypass = env.VERCEL_AUTOMATION_BYPASS_SECRET ? {'x-vercel-protection-bypass': env.VERCEL_AUTOMATION_BYPASS_SECRET, 'x-vercel-set-bypass-cookie': 'true'} : undefined;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL,
    extraHTTPHeaders: bypass,
    trace: 'retain-on-failure',
    // fake camera, microphone and screen: no real devices are used
    launchOptions: {args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']},
    permissions: ['camera', 'microphone'],
  },
  projects: [
    {name: 'setup', testMatch: /auth\.setup\.ts/},
    {name: 'teacher', use: {...devices['Desktop Chrome'], storageState: statePath('teacher')}, dependencies: ['setup'], testMatch: /teacher\..*spec\.ts/},
    {name: 'student-nl', use: {...devices['Desktop Chrome'], storageState: statePath('studentNl')}, dependencies: ['setup'], testMatch: /student\..*spec\.ts/},
    {name: 'multi', use: {...devices['Desktop Chrome']}, dependencies: ['setup'], testMatch: /multi\..*spec\.ts/},
  ],
});

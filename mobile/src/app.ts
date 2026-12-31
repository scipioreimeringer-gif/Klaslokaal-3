// Runs in the app before the page itself: puts window.LingavioApp there (type: lib/native.ts of the website).
import {App} from '@capacitor/app';
import {Browser} from '@capacitor/browser';
import {LocalNotifications} from '@capacitor/local-notifications';
import {PushNotifications} from '@capacitor/push-notifications';
import {SplashScreen} from '@capacitor/splash-screen';

// v225: the pages run on behind the clock; app/style.css keeps the content free of it (.in-app).
document.documentElement.classList.add('in-app');

// v238: the iPhone's own opening picture stays until the page has drawn the same logo in the same place (components/Splash.tsx), so there is
// no empty moment in between. On a slow phone that can take a while: an earlier end
// gave an empty screen. Asked more than once, because the plugin ignores a call that comes before its picture is up.
document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => requestAnimationFrame(() => {
  for (const ms of [0, 400, 1500, 4000]) setTimeout(() => void SplashScreen.hide().catch(() => {}), ms);
})));

const SITE = 'https://www.lingavio.com', LOGIN = 'lingavio://login';

// The pages are in the app; the server routes stay on the website.
const webFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => webFetch(typeof input === 'string' && input.startsWith('/api/') ? SITE + input : input, init);

// Back from signing in (browser sheet or link in an e-mail): only a page of the app and the one-time code, nothing else. The code
// works only together with the secret this phone kept (PKCE).
void App.addListener('appUrlOpen', ({url}) => {
  if (!url.startsWith(LOGIN)) return;
  void Browser.close().catch(() => {});
  const m = /^lingavio:\/\/login(\/[a-z/-]*)?\?(.*)$/.exec(url.split('#')[0]!), code = m && new URLSearchParams(m[2]).get('code');
  if (code) window.location.replace((m![1] || '/') + '?code=' + encodeURIComponent(code));
  else window.location.replace('/login');
});

// A tapped message opens its page: only the two pages the messages are about.
void LocalNotifications.addListener('localNotificationActionPerformed', ({notification}) => {
  const path = (notification.extra as {path?: string} | undefined)?.path;
  if (path === '/agenda' || path === '/oefenen') window.location.assign(path);
});

// v256: a tapped push message: only pages that a notification can be about, on the side (teacher or learner) that it is for.
void PushNotifications.addListener('pushNotificationActionPerformed', ({notification}) => {
  const {path, mode} = (notification.data || {}) as {path?: string; mode?: string};
  if (typeof path !== 'string' || !/^\/(agenda|leerlingen|mijn-profiel)?\?[\w%&=.~!*'()-]*$/.test(path)) return;
  if (mode === 'teacher' || mode === 'student') try { localStorage.setItem('teachyrooms-mode', mode); } catch { /* the page opens on the side that was open */ }
  window.location.assign(path);
});
let asking: ((token: string | null) => void)[] = [];
const answer = (token: string | null) => { const all = asking; asking = []; all.forEach(f => f(token)); };
void PushNotifications.addListener('registration', ({value}) => answer(value));
void PushNotifications.addListener('registrationError', () => answer(null));

let planning: Promise<void> = Promise.resolve();
window.LingavioApp = {
  site: SITE, login: LOGIN,
  open: url => Browser.open({url, presentationStyle: 'popover'}),
  notices: {
    async allowed(ask) { const now = (await LocalNotifications.checkPermissions()).display; return (ask && now !== 'granted' ? (await LocalNotifications.requestPermissions()).display : now) === 'granted'; },
    // one after the other: two at the same time would leave messages of both
    plan(list) { return planning = planning.catch(() => {}).then(async () => {
      const {notifications} = await LocalNotifications.getPending();
      if (notifications.length) await LocalNotifications.cancel({notifications: notifications.map(n => ({id: n.id}))});
      if (list.length) await LocalNotifications.schedule({notifications: list.map((n, i) => ({id: i + 1, title: n.title, body: n.body, schedule: {at: new Date(n.at)}, extra: {path: n.path}}))});
    }); },
  },
  push: {token: () => new Promise(done => { asking.push(done); setTimeout(() => answer(null), 15000); void PushNotifications.register().catch(() => answer(null)); })},
};

// Runs in the app before the page itself: puts window.LingavioApp there (type: lib/native.ts of the website).
import {App} from '@capacitor/app';
import {Browser} from '@capacitor/browser';
import {LocalNotifications} from '@capacitor/local-notifications';

const SITE = 'https://www.lingavio.com', LOGIN = 'lingavio://login', REMINDER = 1, KEY = 'lingavio-reminder';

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

window.LingavioApp = {
  site: SITE, login: LOGIN,
  open: url => Browser.open({url, presentationStyle: 'popover'}),
  reminder: {
    async get() { const {notifications} = await LocalNotifications.getPending(); return notifications.some(n => n.id === REMINDER) ? localStorage.getItem(KEY) : null; },
    async set(time, title, body) {
      await LocalNotifications.cancel({notifications: [{id: REMINDER}]});
      if (!time) { localStorage.removeItem(KEY); return true; }
      if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false;
      const [hour, minute] = time.split(':').map(Number);
      await LocalNotifications.schedule({notifications: [{id: REMINDER, title, body, schedule: {on: {hour, minute}, repeats: true}}]});
      localStorage.setItem(KEY, time); return true;
    },
  },
};

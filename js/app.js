import * as S from './store.js'; import * as U from './ui.js';
import { todayView, setDay, nowMin } from './views/today.js'; import { habitsView } from './views/habits.js'; import { tasksView, goalsView } from './views/tasks.js'; import { moneyView } from './views/money.js';
import { quranView } from './views/quran.js'; import { workView } from './views/work.js'; import { healthView } from './views/health.js'; import { homeView } from './views/home.js'; import { selfView } from './views/self.js'; import { statsView } from './views/stats.js';
import { VERSION } from './version.js'; import { moreView, settingsView, startView, shown, SECTIONS } from './views/more.js';

const V = { today: todayView, habits: habitsView, tasks: tasksView, goals: goalsView, money: moneyView, quran: quranView, work: workView, health: healthView, home: homeView, self: selfView, stats: statsView, more: moreView, settings: settingsView };
const TABS = [['today', 'اليوم', 'sun'], ['habits', 'العادات', 'table'], ['tasks', 'المهام', 'list-checks'], ['money', 'الفلوس', 'wallet'], ['more', 'الأقسام', 'layout-grid']];
const main = document.getElementById('main'), nav = document.getElementById('nav'), fab = document.getElementById('fab');
let last = null; const scrolls = {};
const route = () => { const m = location.hash.slice(1).match(/^([a-z]+)(?:-(.+))?$/); return m && V[m[1]] ? [m[1], m[2]] : ['today']; };

function draw() {
  const root = document.documentElement, th = S.st.settings.theme; if (th === 'auto') delete root.dataset.theme; else root.dataset.theme = th;
  if (!S.st.meta.ready) { nav.hidden = fab.hidden = true; root.classList.remove('on-today'); const y = scrollY; main.innerHTML = startView(); scrollTo(0, y); return; }
  nav.hidden = fab.hidden = false;
  const [r, arg] = route(), key = location.hash || '#today', keep = {}, focus = document.activeElement?.closest?.('#main [data-a]'), fk = focus && JSON.stringify({ ...focus.dataset });
  fab.hidden = r !== 'today' && r !== 'more'; // the other pages have their own add buttons
  main.querySelectorAll('[data-keep]').forEach((e) => { keep[e.dataset.keep] = e.scrollLeft; });
  const y = scrollY; root.classList.toggle('on-today', r === 'today');
  try { main.innerHTML = V[r](arg); } catch (e) { console.error(e); main.innerHTML = `${U.head('صار خطأ في هذه الصفحة')}<p class="empty">بياناتك محفوظة. ارجع للصفحة السابقة، أو احفظ نسخة من الإعدادات.</p>${U.add('go', 'الإعدادات', 'data-to="settings"')}`; }
  const cur = TABS.some((t) => t[0] === r) ? r : 'more', wide = matchMedia('(min-width:900px)').matches;
  nav.innerHTML = (wide ? [...TABS.slice(0, 4), ...shown().filter(([k]) => k !== 'tasks').map(([k, l, i]) => [k, l, i])] : TABS).map(([k, l, i]) => `<a href="#${k}" ${k === (wide ? r : cur) ? 'aria-current="page"' : ''}>${U.ico(i)}<span>${l}</span></a>`).join('');
  if (last === key) { main.querySelectorAll('[data-keep]').forEach((e) => { if (keep[e.dataset.keep] !== undefined) e.scrollLeft = keep[e.dataset.keep]; }); scrollTo(0, y); if (fk) [...main.querySelectorAll('[data-a]')].find((e) => JSON.stringify({ ...e.dataset }) === fk)?.focus({ preventScroll: true }); }
  else { scrollTo(0, 0); const g = main.querySelector('.grid[data-now]'), t = g?.querySelector('th.t'); if (t) g.scrollLeft = 0, g.scrollLeft = t.getBoundingClientRect().left - g.getBoundingClientRect().left - 60; main.querySelector('.tabs [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  last = key; document.title = `جدولي، ${SECTIONS.concat(TABS).find((x) => x[0] === r)?.[1] || ''}`;
}
U.setRender(draw);
let depth = 0;
U.on({ go: ({ to }) => { U.closeAll(); if (location.hash === '#' + to) draw(); else location.hash = '#' + to; }, back: () => { if (depth > 0) history.back(); else location.hash = '#more'; } });
addEventListener('hashchange', (e) => { depth++; U.closeAll(); draw(); });
nav.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a?.hash === '#today') { setDay(U.today()); if (location.hash === '#today') { draw(); scrollTo(0, 0); } } });
matchMedia('(min-width:900px)').addEventListener('change', draw);

/* The sky, the clock and the day change on their own while the app is open. */
let mark = U.today() + nowMin();
const tickNow = () => { const m = U.today() + nowMin(); if (m === mark || document.hidden) return; const newDay = !m.startsWith(mark.slice(0, 10)); mark = m; if (document.querySelector('.sheet.in') && !newDay) return; if (newDay || route()[0] === 'today') draw(); };
setInterval(tickNow, 5000); document.addEventListener('visibilitychange', tickNow);
/* Two open windows: show what the other one saved. */
addEventListener('storage', async (e) => { if (e.key?.startsWith('jadwali') && e.newValue) { await S.load(); draw(); } });

await S.load();
if (new URLSearchParams(location.search).has('demo') && S.isNew) { try { S.restore((await import('../demo.js')).demo()); } catch (e) { console.info('no demo data here'); } }
draw();
if (S.updated && S.st.meta.ready) U.toast(`تحدث جدولي إلى ${VERSION}`);
/* Updates arrive by themselves. The page reloads only when no form is open, so nothing being typed is lost. */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const sw = navigator.serviceWorker, had = !!sw.controller; let asked = Date.now();
  const swap = () => (document.querySelector('.sheet') || document.getElementById('toast').matches('.show') ? setTimeout(swap, 1500) : location.reload());
  sw.register('sw.js').catch(console.error); sw.addEventListener('controllerchange', () => { if (had) swap(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 36e5) { asked = Date.now(); sw.getRegistration().then((r) => r?.update()).catch(() => {}); } });
}

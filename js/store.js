// State: one JSON object, kept in localStorage with a second copy in IndexedDB.
import { ymd, migrate, DATA_V } from './logic.js';
import { VERSION } from './version.js';
const DEMO = new URLSearchParams(location.search).has('demo');
const KEY = DEMO ? 'jadwali.demo' : 'jadwali.v1';

export const blank = () => ({
  v: DATA_V,
  meta: { app: VERSION, created: ymd(new Date()), backup: null, updated: null, ready: false },
  settings: { name: '', city: 'مسقط', lat: 23.588, lon: 58.3829, adj: {}, hijriAdj: 0, weekFirst: 0, theme: 'auto', prayers: true, limit: 0, restMax: 4, water: 8, sleepGoal: 7.5, hide: [] },
  habits: [], log: {}, tasks: [], events: [], jobs: [], goals: [],
  tx: [], budgets: {}, savings: [], debts: [], bills: [], zakat: {},
  quran: { page: 0, start: ymd(new Date()), target: 4, due: null, log: {}, done: [], hifz: [] },
  fasts: {}, qada: 0,
  workouts: [], weights: [], challenge: null,
  shopping: [], chores: [], occasions: [], menu: {},
  books: [], subjects: [], sessions: [], timer: null,
  reviews: {},
});
const fill = (base, s) => { for (const k in base) { if (s[k] === undefined) s[k] = base[k]; else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) fill(base[k], s[k]); } return s; };

function idb(mode, fn) {
  return new Promise((ok, no) => {
    const r = indexedDB.open('jadwali', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('s', mode), q = fn(t.objectStore('s')); t.oncomplete = () => { r.result.close(); ok(q?.result); }; t.onerror = () => no(t.error); };
  });
}
export let st = blank();
export let isNew = true;
/** The copy taken by itself before the last update: { from, at, raw }. */
export let before = null;
export let updated = false;
export async function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (!raw) { try { raw = await idb('readonly', (s) => s.get(KEY)); } catch {} }
  try { before = (await idb('readonly', (s) => s.get(KEY + '.before'))) || null; } catch {}
  if (raw) { try {
    const old = JSON.parse(raw), from = old.meta?.app || '1.0';
    updated = from !== VERSION;
    if (updated && old.meta?.ready) { const copy = { from, at: ymd(new Date()), raw }; try { await idb('readwrite', (s) => s.put(copy, KEY + '.before')); before = copy; } catch (e) { console.error(e); } }
    st = fill(blank(), migrate(old)); st.meta.app = VERSION; isNew = false; if (updated) save();
  } catch (e) { console.error('unreadable saved data', e); try { await idb('readwrite', (s) => s.put(raw, KEY + '.broken.' + Date.now())); } catch {} } }
  navigator.storage?.persist?.().catch(() => {});
  return st;
}
export let saveError = false;
export function save() {
  st.meta.updated = new Date().toISOString();
  const raw = JSON.stringify(st);
  let ok = false;
  try { localStorage.setItem(KEY, raw); ok = true; } catch (e) { console.error(e); }
  idb('readwrite', (s) => s.put(raw, KEY)).then(() => { saveError = false; }, () => { saveError = !ok; });
}
export const snapshot = () => JSON.stringify(st);
export function restore(raw) { st = fill(blank(), migrate(typeof raw === 'string' ? JSON.parse(raw) : raw)); st.meta.app = VERSION; save(); }
/** Checks an imported file before it may replace anything. */
export function readBackup(text) {
  const o = JSON.parse(text);
  if (o?.app !== 'jadwali' || !o.data?.meta || !Array.isArray(o.data.habits) || typeof o.data.log !== 'object') throw new Error('not a backup');
  return o.data;
}
export const makeBackup = () => JSON.stringify({ app: 'jadwali', saved: new Date().toISOString(), data: st });
export const day = (s) => (st.log[s] ??= {});
/** Today, or the first counted day while it is still ahead. */
export const begin = () => { const t = ymd(new Date()), c = st.meta.created; return c > t ? c : t; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

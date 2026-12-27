// Pure calculations. No DOM, no storage. Tested in test/logic.test.mjs.

/* ---------- dates: everything is a local 'YYYY-MM-DD' string ---------- */
const p2 = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const dow = (s) => toDate(s).getDay();
export const monthOf = (s) => s.slice(0, 7);
export const daysInMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1, 12); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
export const monthDays = (ym) => Array.from({ length: daysInMonth(ym) }, (_, i) => `${ym}-${p2(i + 1)}`);
export const weekStart = (s, first = 0) => addDays(s, -((dow(s) - first + 7) % 7));
export const weekDays = (s, first = 0) => { const a = weekStart(s, first); return Array.from({ length: 7 }, (_, i) => addDays(a, i)); };
/* Arabic counting: يوم، يومين، 3 أيام، 11 يوم. `u` may be any form of the noun; an unknown noun is kept as typed. */
const NOUNS = [['يوم', 'يومين', 'أيام'], ['ليلة', 'ليلتين', 'ليالي'], ['أسبوع', 'أسبوعين', 'أسابيع'], ['شهر', 'شهرين', 'أشهر'], ['سنة', 'سنتين', 'سنوات'], ['دقيقة', 'دقيقتين', 'دقائق'], ['ساعة', 'ساعتين', 'ساعات'], ['مرة', 'مرتين', 'مرات'], ['صفحة', 'صفحتين', 'صفحات'], ['جزء', 'جزئين', 'أجزاء'], ['ركعة', 'ركعتين', 'ركعات'], ['كوب', 'كوبين', 'أكواب'], ['خطوة', 'خطوتين', 'خطوات'], ['تمرين', 'تمرينين', 'تمارين'], ['عادة', 'عادتين', 'عادات'], ['مهمة', 'مهمتين', 'مهام'], ['هدف', 'هدفين', 'أهداف'], ['نقطة', 'نقطتين', 'نقاط'], ['غرض', 'غرضين', 'أغراض'], ['سعرة', 'سعرتين', 'سعرات'], ['درس', 'درسين', 'دروس']];
export function count(n, u) {
  const w = NOUNS.find((x) => x.includes(u)), t = Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }), r = Math.abs(n) % 100;
  return !w ? `${t} ${u || ''}`.trim() : +n === 1 ? w[0] : +n === 2 ? w[1] : `${t} ${Number.isInteger(+n) && r >= 3 && r <= 10 ? w[2] : w[0]}`;
}
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const DAYS1 = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const HMONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
export const fmtDay = (s) => `${DAYS[dow(s)]} ${toDate(s).getDate()} ${MONTHS[toDate(s).getMonth()]}`;
export const fmtShort = (s) => `${toDate(s).getDate()} ${MONTHS[toDate(s).getMonth()]}`;
export const fmtFull = (s) => `${fmtDay(s)} ${s.slice(0, 4)}`;
export const fmtMonth = (ym) => `${MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;

/* ---------- Hijri (Umm al-Qura, with a manual day shift) ---------- */
const HF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
export function hijri(s, adj = 0) {
  const o = {};
  for (const p of HF.formatToParts(toDate(addDays(s, adj)))) o[p.type] = parseInt(p.value, 10);
  return { d: o.day, m: o.month, y: o.year };
}
export const fmtHijri = (s, adj = 0) => { const h = hijri(s, adj); return `${h.d} ${HMONTHS[h.m - 1]} ${h.y}`; };
/** Next date on or after s whose Hijri day/month match. */
export function nextHijri(s, d, m, adj = 0) {
  for (let i = 0; i < 400; i++) { const x = addDays(s, i); const h = hijri(x, adj); if (h.d === d && h.m === m) return x; }
  return null;
}

/* ---------- prayer times (standard solar formulas) ---------- */
const R = Math.PI / 180;
const sin = (x) => Math.sin(x * R), cos = (x) => Math.cos(x * R), tan = (x) => Math.tan(x * R);
const asin = (x) => Math.asin(x) / R, acos = (x) => Math.acos(x) / R, atan2 = (y, x) => Math.atan2(y, x) / R;
const fix = (a, b) => ((a % b) + b) % b;
function sunPos(jd) {
  const D = jd - 2451545, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
  const ra = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
  let eq = q / 15 - ra; if (eq > 12) eq -= 24; if (eq < -12) eq += 24;
  return { dec: asin(sin(e) * sin(L)), eq };
}
export const PRAYERS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
/** Minutes after local midnight for each time. */
export function prayerTimes(s, { lat, lon, tz = 4, fajr = 18, isha = 18, adj = {} }) {
  const [y0, m0, d] = s.split('-').map(Number);
  let y = y0, m = m0; if (m <= 2) { y--; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 - lon / 360;
  const noon = (t) => 12 - sunPos(jd + t).eq;
  const at = (angle, t, ccw) => {
    const { dec } = sunPos(jd + t);
    const v = acos((-sin(angle) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat))) / 15;
    return noon(t) + (ccw ? -v : v);
  };
  const asrAngle = (t) => { const { dec } = sunPos(jd + t); return -(atan2(1, 1 + tan(Math.abs(lat - dec)))); };
  const raw = {
    fajr: at(fajr, 5 / 24, true), sunrise: at(0.833, 6 / 24, true), dhuhr: noon(0.5),
    asr: at(asrAngle(13 / 24), 13 / 24), maghrib: at(0.833, 18 / 24), isha: at(isha, 18 / 24),
  };
  const out = {};
  for (const k in raw) out[k] = Math.round((raw[k] + tz - lon / 15) * 60) + (adj[k] || 0);
  return out;
}
export const hm = (min) => { const m = fix(Math.round(min), 1440); return `${Math.floor(m / 60) % 12 || 12}:${p2(m % 60)}`; };
export const hmap = (min) => `${hm(min)} ${fix(Math.round(min), 1440) < 720 ? 'ص' : 'م'}`;
export const toMin = (t) => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fmtDur = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? `${h} س ${m} د` : `${h} س`) : `${m} د`; };
export function sleepMin(sl) { if (!sl?.bed || !sl?.wake) return null; return fix(toMin(sl.wake) - toMin(sl.bed), 1440); }

/* ---------- habits ---------- */
export const habitVal = (h, log, s) => log[s]?.h?.[h.id] || 0;
export const habitFrac = (h, v) => (h.kind === 'count' ? Math.min(1, v / (h.target || 1)) : v ? 1 : 0);
export const habitDone = (h, log, s) => habitFrac(h, habitVal(h, log, s)) >= 1;
const alive = (h, s) => (!h.start || s >= h.start) && (!h.end || s < h.end);
const weekCount = (h, log, s, first, upto) => weekDays(s, first).filter((x) => (!upto || x <= upto) && habitDone(h, log, x)).length;
/** Does this habit count toward the score of day s? */
export function habitDue(h, log, s, first = 0) {
  if (!alive(h, s)) return false;
  if (h.sched === 'days') return (h.days || []).includes(dow(s));
  if (h.sched === 'weekly') {
    if (habitDone(h, log, s)) return true;
    const before = weekDays(s, first).filter((x) => x < s && habitDone(h, log, x)).length;
    const left = 7 - ((dow(s) - first + 7) % 7), span = h.start ? weekDays(s, first).filter((x) => x >= h.start).length : 7;
    return Math.round((h.times || 1) * span / 7) - before >= left; // a week that begins late asks for its share only
  }
  return true;
}
/** Shown on the day's list: due, or a weekly habit whose target is still open. */
export function habitShown(h, log, s, first = 0) {
  if (!alive(h, s)) return false;
  if (h.sched === 'weekly') return habitDone(h, log, s) || weekCount(h, log, s, first) < (h.times || 1);
  return habitDue(h, log, s, first);
}
export function streak(h, log, today, first = 0) {
  let n = 0;
  if (h.sched === 'weekly') {
    let w = weekStart(today, first);
    if (weekCount(h, log, w, first) >= (h.times || 1)) n++;
    for (let i = 0; i < 520; i++) {
      w = addDays(w, -7);
      if (h.start && addDays(w, 6) < h.start) break;
      if (weekCount(h, log, w, first) >= (h.times || 1)) n++; else if (weekDays(w, first).some((x) => log[x]?.rest)) continue; else break;
    }
    return n;
  }
  for (let i = 0, s = today; i < 3660; i++, s = addDays(s, -1)) {
    if (h.start && s < h.start) break;
    if (habitDone(h, log, s)) { n++; continue; }
    if (s === today || log[s]?.rest || !habitDue(h, log, s, first)) continue;
    break;
  }
  return n;
}
export function bestStreak(h, log, today, first = 0) {
  if (h.sched === 'weekly') return streak(h, log, today, first);
  let best = 0, n = 0;
  const from = h.start || Object.keys(log).sort()[0] || today;
  for (let s = from; s <= today; s = addDays(s, 1)) {
    if (habitDone(h, log, s)) { n++; if (n > best) best = n; }
    else if (s === today || log[s]?.rest || !habitDue(h, log, s, first)) continue;
    else n = 0;
  }
  return best;
}
/** 0..1 over the inclusive range, or null when nothing was due. */
export function habitRate(h, log, from, to, first = 0) {
  if (h.sched === 'weekly') {
    let got = 0, need = 0;
    for (let w = weekStart(from, first); w <= to; w = addDays(w, 7)) {
      const ds = weekDays(w, first).filter((x) => x >= from && x <= to && alive(h, x));
      if (!ds.length) continue;
      const want = (h.times || 1) * ds.length / 7;
      need += want; got += Math.min(want, ds.filter((x) => habitDone(h, log, x)).length);
    }
    return need ? got / need : null;
  }
  let got = 0, need = 0;
  for (let s = from; s <= to; s = addDays(s, 1)) {
    if (!habitDue(h, log, s, first)) continue;
    const v = habitFrac(h, habitVal(h, log, s));
    if (log[s]?.rest && !v) continue;
    need++; got += v;
  }
  return need ? got / need : null;
}
export const prayersDone = (log, s) => PRAYERS.filter(([k]) => log[s]?.p?.[k]).length;
/** Score of one day, 0..1, or null for a rest day, a day before the start, or a day with nothing due. */
export function dayScore(st, s) {
  const { log, habits, settings } = st, first = settings.weekFirst ?? 0;
  if (st.meta?.created && s < st.meta.created) return null;
  let got = 0, need = 0;
  if (log[s]?.rest) return null;
  for (const h of habits) if (habitDue(h, log, s, first)) { need++; got += habitFrac(h, habitVal(h, log, s)); }
  if (settings.prayers !== false) { need += 5; got += prayersDone(log, s); }
  return need ? got / need : null;
}
export function avgScore(st, from, to) {
  const a = [];
  const begin = st.meta?.created && st.meta.created > from ? st.meta.created : from;
  for (let s = begin; s <= to; s = addDays(s, 1)) { const v = dayScore(st, s); if (v !== null) a.push(v); }
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
}
export function prayerRate(st, from, to) {
  let got = 0, need = 0;
  const begin = st.meta?.created && st.meta.created > from ? st.meta.created : from;
  for (let s = begin; s <= to; s = addDays(s, 1)) { need += 5; got += prayersDone(st.log, s); }
  return need ? got / need : null;
}

/* ---------- saved data across updates ---------- */
export const DATA_V = 1;
/** STEPS[1] would turn version 1 data into version 2. A step may add or rename, never drop what was logged. */
const STEPS = {};
export function migrate(s, steps = STEPS, to = DATA_V) { for (let v = s.v || 1; v < to; v++) { steps[v]?.(s); s.v = v + 1; } return s; }

/* ---------- the day counting begins (meta.created) ---------- */
/** In December the count waits for the new year; otherwise it begins today. */
export const defaultStart = (today) => (today.slice(5, 7) === '12' ? `${+today.slice(0, 4) + 1}-01-01` : today);
export function startChoices(today) {
  const m = +today.slice(5, 7), y = +today.slice(0, 4), a = [];
  if (m === 12 || (m === 1 && today.slice(8) !== '01')) a.push({ v: `${m === 12 ? y + 1 : y}-01-01`, l: 'بداية السنة' });
  a.push({ v: today, l: 'اليوم' });
  if (m !== 12) a.push({ v: addMonths(monthOf(today), 1) + '-01', l: 'أول الشهر الجاي' });
  return a;
}
/** Moves the start. Nothing logged is deleted; days before it are just not counted. */
export function moveStart(st, to) {
  const old = st.meta.created;
  for (const h of st.habits) if (!(h.end && h.end <= to) && (!h.start || h.start === old || h.start < to)) h.start = to;
  if (!st.quran.page) st.quran.start = to;
  st.meta.created = to;
}

/* ---------- tasks and events ---------- */
export const PRIO = { 1: 'عاجل', 2: 'مهم', 3: 'عادي' };
export function nextRepeat(rep, s) {
  if (rep === 'daily') return addDays(s, 1);
  if (rep === 'weekly') return addDays(s, 7);
  if (rep === 'monthly') { const ym = addMonths(monthOf(s), 1); return `${ym}-${p2(Math.min(+s.slice(8), daysInMonth(ym)))}`; }
  return null;
}
export function eventOn(e, s) {
  if (e.repeat === 'weekly') return (e.days || []).includes(dow(s)) && (!e.date || s >= e.date) && (!e.until || s <= e.until);
  return e.date === s;
}
export function timeline(st, s) {
  const items = [];
  for (const e of st.events) if (eventOn(e, s)) items.push({ src: 'event', id: e.id, title: e.title, t: toMin(e.time), end: toMin(e.end), sub: e.place || '', kind: e.kind });
  for (const w of st.jobs) if (w.date === s) items.push({ src: 'job', id: w.id, title: w.title || w.client, t: toMin(w.time), end: toMin(w.end), sub: [w.title ? w.client : '', w.place].filter(Boolean).join('، '), kind: w.type, done: w.stage === 'منتهي' });
  for (const w of st.jobs) if (w.due === s && w.stage !== 'منتهي') items.push({ src: 'job', id: w.id, title: `تسليم: ${w.title || w.client}`, t: null, sub: w.title ? w.client : '', kind: 'تسليم' });
  for (const t of st.tasks) if (t.date === s && t.time) items.push({ src: 'task', id: t.id, title: t.title, t: toMin(t.time), sub: '', done: !!t.done, prio: t.prio });
  return items.sort((a, b) => (a.t ?? -1) - (b.t ?? -1));
}

/* ---------- money ---------- */
export const r3 = (n) => Math.round((n + Number.EPSILON) * 1000) / 1000;
export const sum = (a) => r3(a.reduce((x, y) => x + (+y || 0), 0));
export function monthMoney(st, ym) {
  const tx = st.tx.filter((t) => monthOf(t.date) === ym);
  const out = tx.filter((t) => t.type === 'out'), cats = {};
  for (const t of out) cats[t.cat] = r3((cats[t.cat] || 0) + t.amount);
  const spent = sum(out.map((t) => t.amount)), income = sum(tx.filter((t) => t.type === 'in').map((t) => t.amount));
  return { spent, income, net: r3(income - spent), cats, count: tx.length };
}
/** Personal limit: what is left, and what that allows per remaining day (today included). */
export function limitLeft(limit, spent, ym, today) {
  const left = r3(limit - spent);
  const days = ym === monthOf(today) ? daysInMonth(ym) - +today.slice(8) + 1 : ym > monthOf(today) ? daysInMonth(ym) : 0;
  return { left, days, perDay: days && left > 0 ? r3(left / days) : 0, pct: limit ? spent / limit : 0 };
}
export function savingPlan(g, today) {
  const saved = sum((g.adds || []).map((a) => a.amount)), left = Math.max(0, r3(g.target - saved));
  let months = null, perMonth = null;
  if (g.due) { months = Math.max(1, Math.ceil(diffDays(today, g.due) / 30.44)); perMonth = r3(left / months); }
  return { saved, left, months, perMonth, pct: g.target ? Math.min(1, saved / g.target) : 0 };
}
export function debtLeft(d) { const paid = sum((d.pays || []).map((p) => p.amount)); return { paid, left: Math.max(0, r3(d.amount - paid)), pct: d.amount ? Math.min(1, paid / d.amount) : 0 }; }
/** The bill's current period and its due date, moving on once it is paid. */
export function billNext(b, today) {
  const step = b.cycle === 'yearly' ? 12 : b.cycle === 'quarterly' ? 3 : 1;
  const mk = (ym) => `${ym}-${p2(Math.min(b.day, daysInMonth(ym)))}`;
  let ym = b.cycle === 'monthly' ? monthOf(today) : `${today.slice(0, 4)}-${p2(b.month || 1)}`;
  while (step > 1 && addMonths(ym, -step) >= monthOf(today)) ym = addMonths(ym, -step);
  while (step > 1 && ym < monthOf(today)) ym = addMonths(ym, step);
  while (b.paid?.[ym]) ym = addMonths(ym, step);
  const date = mk(ym);
  return { ym, date, inDays: diffDays(today, date) };
}
export const billMonthly = (b) => r3(b.amount / (b.cycle === 'yearly' ? 12 : b.cycle === 'quarterly' ? 3 : 1));
export function zakat({ cash = 0, goldG = 0, goldPrice = 0, silverG = 0, silverPrice = 0, trade = 0, owedToMe = 0, debts = 0, nisabBy = 'gold', year = 'hijri' }) {
  const total = r3(cash + goldG * goldPrice + silverG * silverPrice + trade + owedToMe - debts);
  const nisab = r3(nisabBy === 'silver' ? 595 * silverPrice : 85 * goldPrice);
  const rate = year === 'hijri' ? 0.025 : 0.02577;
  const due = nisab > 0 && total >= nisab;
  return { total, nisab, due, amount: due ? r3(total * rate) : 0, rate };
}

/* ---------- Quran and fasting ---------- */
export const PAGES = 604;
export function khatma(q, now) {
  const today = q.start && q.start > now ? q.start : now; // a plan that has not begun is counted from its first day
  const page = q.page || 0, left = PAGES - page;
  const days = Math.max(1, diffDays(q.start || today, today) + 1);
  const pace = page / days, perDay = q.target || 0;
  const by = (n) => (n > 0 ? addDays(today, Math.ceil(left / n)) : null);
  return { page, left, pct: page / PAGES, juz: Math.min(30, Math.floor(Math.max(0, page - 2) / 20) + 1), pace: Math.round(pace * 10) / 10, finish: by(perDay || pace),
    needed: q.due ? Math.ceil(left / Math.max(1, diffDays(today, q.due) + 1)) : null };
}
export const REVIEW = [1, 3, 7, 14, 30, 60];
export const reviewDue = (x) => (x.last ? addDays(x.last, REVIEW[Math.min(x.level || 0, REVIEW.length - 1)]) : null);
/** What fasting day s is, or null. type 'no' = fasting is not allowed. */
export function fastDay(s, adj = 0) {
  const h = hijri(s, adj), w = dow(s);
  if (h.m === 10 && h.d === 1) return { type: 'no', name: 'عيد الفطر' };
  if (h.m === 12 && h.d === 10) return { type: 'no', name: 'عيد الأضحى' };
  if (h.m === 12 && h.d >= 11 && h.d <= 13) return { type: 'no', name: 'أيام التشريق' };
  if (h.m === 9) return { type: 'ramadan', name: `رمضان، يوم ${h.d}` };
  if (h.m === 12 && h.d === 9) return { type: 'sunnah', name: 'يوم عرفة' };
  if (h.m === 1 && h.d === 10) return { type: 'sunnah', name: 'عاشوراء' };
  if (h.m === 1 && h.d === 9) return { type: 'sunnah', name: 'تاسوعاء' };
  if (h.d >= 13 && h.d <= 15) return { type: 'sunnah', name: 'الأيام البيض' };
  if (w === 1 || w === 4) return { type: 'sunnah', name: w === 1 ? 'صيام الاثنين' : 'صيام الخميس' };
  return null;
}

/* ---------- home ---------- */
export function occasionNext(o, today) {
  let y = +today.slice(0, 4);
  const mk = (yy) => { const ym = `${yy}-${p2(o.month)}`; return `${ym}-${p2(Math.min(o.day, daysInMonth(ym)))}`; };
  if (mk(y) < today) y++;
  const date = mk(y);
  return { date, inDays: diffDays(today, date), years: o.year ? y - o.year : null };
}
export const choreNext = (c, today) => (c.last ? { date: addDays(c.last, c.every), inDays: diffDays(today, addDays(c.last, c.every)) } : { date: today, inDays: 0 });
export function challenge(c, today) {
  const day = diffDays(c.start, today) + 1, done = Object.keys(c.done || {}).filter((d) => d >= c.start && diffDays(c.start, d) < c.days).length;
  return { day: Math.max(0, Math.min(day, c.days)), done, pct: done / c.days, over: day > c.days, missed: Math.max(0, Math.min(day - 1, c.days) - Object.keys(c.done || {}).filter((d) => d >= c.start && d < today && diffDays(c.start, d) < c.days).length) };
}

/* ---------- calendar file (.ics) with alarms ---------- */
const icsEsc = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** items: {uid,title,date,time,end,place,days,until,alarm(min before)} */
export function makeICS(items, stamp = '20260101T000000Z') {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jadwali//AR', 'CALSCALE:GREGORIAN'];
  for (const e of items) {
    let date = e.date;
    if (e.days?.length) while (!e.days.includes(dow(date))) date = addDays(date, 1);
    const d = date.replace(/-/g, ''), t = (x) => `${d}T${x.replace(':', '')}00`;
    L.push('BEGIN:VEVENT', `UID:${e.uid}@jadwali`, `DTSTAMP:${stamp}`, `SUMMARY:${icsEsc(e.title)}`);
    if (e.time) {
      L.push(`DTSTART:${t(e.time)}`);
      const end = e.end && toMin(e.end) > toMin(e.time) ? e.end : null;
      L.push(end ? `DTEND:${t(end)}` : 'DURATION:PT15M');
    } else L.push(`DTSTART;VALUE=DATE:${d}`);
    if (e.place) L.push(`LOCATION:${icsEsc(e.place)}`);
    if (e.days?.length) L.push(`RRULE:FREQ=WEEKLY;BYDAY=${e.days.map((x) => BYDAY[x]).join(',')}`);
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.title)}`, `TRIGGER:-PT${e.alarm || 0}M`, 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  // Lines are folded at 73 bytes, never inside a character.
  const enc = new TextEncoder();
  return L.map((l) => { let out = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; }).join('\r\n') + '\r\n';
}

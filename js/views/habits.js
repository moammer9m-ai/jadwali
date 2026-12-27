import * as L from '../logic.js'; import * as S from '../store.js'; import * as U from '../ui.js';
import { lineChart } from '../chart.js';
const { esc, ico, sec, group, add } = U;

export const AREAS = ['الدين', 'الصحة', 'الشغل', 'الفلوس', 'النفس', 'التعليم', 'البيت', 'العائلة', 'العلاقات', 'السفر'];
export const areaC = (a) => `a${Math.max(0, AREAS.indexOf(a)) + 1}`;
const D = { kind: 'check', sched: 'daily' }, C = (target, unit, step = 1) => ({ kind: 'count', sched: 'daily', target, unit, step }), W = (times) => ({ kind: 'check', sched: 'weekly', times });
export const TEMPLATES = [
  ['ورد القرآن', 'book-open', 'الدين', C(4, 'صفحات')], ['أذكار الصباح', 'sunrise', 'الدين', D], ['أذكار المساء', 'moon', 'الدين', D], ['صلاة الوتر', 'star', 'الدين', D], ['صلاة الضحى', 'sun', 'الدين', D], ['قيام الليل', 'moon', 'الدين', W(2)], ['صدقة', 'hand-heart', 'الدين', W(1)],
  ['رياضة', 'dumbbell', 'الصحة', W(4)], ['مشي', 'footprints', 'الصحة', C(8000, 'خطوة', 1000)], ['شرب الماء', 'droplet', 'الصحة', C(8, 'أكواب')], ['نوم قبل 12', 'bed', 'الصحة', D], ['أكل صحي', 'salad', 'الصحة', D], ['بدون سكر', 'candy-off', 'الصحة', D], ['بدون تدخين', 'cigarette-off', 'الصحة', D],
  ['نشر محتوى', 'megaphone', 'الشغل', W(3)], ['ساعتين تركيز', 'timer', 'الشغل', { ...D, sched: 'days', days: [0, 1, 2, 3, 4] }], ['ترتيب مهام بكرة', 'list-checks', 'الشغل', D], ['نسخ الكروت على القرص', 'folder', 'الشغل', { ...D, sched: 'days', days: [0, 1, 2, 3, 4] }], ['متابعة العملاء', 'smartphone', 'الشغل', { ...D, sched: 'days', days: [0, 1, 2, 3, 4] }],
  ['تسجيل المصاريف', 'receipt', 'الفلوس', D], ['يوم بدون صرف', 'piggy-bank', 'الفلوس', W(2)],
  ['قراءة', 'book-open', 'التعليم', C(10, 'صفحات', 5)], ['تعلم مهارة', 'graduation-cap', 'التعليم', C(30, 'دقيقة', 10)], ['لغة إنجليزية', 'languages', 'التعليم', C(15, 'دقيقة', 5)],
  ['كتابة 3 أسطر', 'pen-line', 'النفس', D], ['بدون جوال قبل النوم', 'phone-off', 'النفس', D], ['نص ساعة لنفسي', 'coffee', 'النفس', D],
  ['ترتيب المكان', 'brush-cleaning', 'البيت', D], ['اتصال بالأهل', 'heart', 'العائلة', W(3)], ['جلسة مع العائلة', 'users', 'العائلة', W(2)],
].map(([name, icon, area, o]) => ({ name, icon, area, ...o }));
export const HICONS = 'book-open moon sun sunrise star hand-heart droplet dumbbell footprints bike waves bed salad apple candy-off cigarette-off pill heart-pulse brain smile leaf pen-line phone-off monitor-off coffee timer list-checks briefcase camera video clapperboard mic megaphone code receipt piggy-bank coins graduation-cap languages book-marked house brush-cleaning utensils heart users baby car plane flame target trophy'.split(' ');
export const schedText = (h) => (h.sched === 'weekly' ? `${L.count(h.times, 'مرة')} في الأسبوع` : h.sched === 'days' ? (h.days || []).map((d) => L.DAYS1[d]).join('، ') : 'كل يوم');

export function habitRow(h, s) {
  const st = S.st, v = L.habitVal(h, st.log, s), ok = L.habitDone(h, st.log, s), sk = L.streak(h, st.log, U.today(), st.settings.weekFirst);
  const wk = h.sched === 'weekly' ? L.weekDays(s, st.settings.weekFirst).filter((x) => L.habitDone(h, st.log, x)).length : 0;
  const sub = [h.kind === 'count' ? `${U.num(v)} من ${esc(L.count(h.target, h.unit))}` : '', h.sched === 'weekly' ? `${wk} من ${h.times} هذا الأسبوع` : ''].filter(Boolean).join('، ');
  return `<div class="row habit ${areaC(h.area)} ${ok ? 'done' : ''}"><button class="hmain" data-a="habitOpen" data-id="${h.id}">${ico(h.icon)}<span>${esc(h.name)}${sub ? `<small>${sub}</small>` : ''}</span>${sk > 1 ? `<em aria-label="سلسلة ${sk}">${ico('flame')}<bdi>${sk}</bdi></em>` : ''}</button>${h.kind === 'count' ? `<span class="pm">${v ? `<button data-a="habitAdd" data-id="${h.id}" data-d="-1" aria-label="أنقص ${esc(h.name)}">${ico('minus')}</button>` : ''}<button data-a="habitAdd" data-id="${h.id}" data-d="1" aria-label="زد ${esc(h.name)}" class="${ok ? 'full' : ''}">${ico(ok ? 'check' : 'plus')}</button></span>` : U.tick(ok, 'habitTog', `data-id="${h.id}" data-s="${s}" aria-label="${esc(h.name)}"`)}</div>`;
}

let ym = null, tab = 'month';
const curM = () => ym || L.monthOf(S.begin());
export function habitsView(id) {
  if (id) return habitPage(id);
  const st = S.st, m = curM(), T = U.today(), days = L.monthDays(m), first = st.settings.weekFirst;
  const hs = st.habits.filter((h) => (!h.end || h.end > days[0]) && (!h.start || h.start <= days.at(-1)));
  if (!st.habits.length) return `${U.head('العادات', '', false)}${U.empty('ما عندك عادات إلى الآن. اختر من القائمة الجاهزة، أو اكتب عادتك بنفسك.')}${add('habitPickMany', 'اختر من الجاهز')}${add('habitNew', 'عادة جديدة بنفسي')}`;
  const cell = (h, d) => {
    const v = L.habitFrac(h, L.habitVal(h, st.log, d)), rest = st.log[d]?.rest, due = h.sched === 'weekly' ? (!h.start || d >= h.start) : L.habitDue(h, st.log, d, first);
    const prev = v >= 1 && +d.slice(8) > 1 && L.habitDone(h, st.log, L.addDays(d, -1)), nxt = v >= 1 && d !== days.at(-1) && L.habitDone(h, st.log, L.addDays(d, 1));
    const cls = [v >= 1 ? 'f' : v > 0 ? 'p' : rest ? 'r' : !due ? 'x' : d < T ? 'm' : '', prev ? 'cp' : '', nxt ? 'cn' : '', d === T ? 't' : ''].join(' ');
    return `<td class="${cls}"><button ${d > T ? 'disabled' : ''} data-a="cell" data-id="${h.id}" data-s="${d}" aria-label="${esc(h.name)} ${L.fmtShort(d)}${v >= 1 ? ' تم' : ''}"${v > 0 && v < 1 ? ` style="--p:${v}"` : ''}></button></td>`;
  };
  const prow = st.settings.prayers === false ? '' : `<tr class="a1"><th scope="row"><button data-a="go" data-to="stats">${ico('landmark')}<span>الصلوات<small>${U.pct(L.prayerRate(st, days[0], days.at(-1) < T ? days.at(-1) : T))}</small></span></button></th>${days.map((d) => { const n = L.prayersDone(st.log, d); return `<td class="${n === 5 ? 'f' : n ? 'p' : d < T && d >= st.meta.created ? 'm' : ''} ${d === T ? 't' : ''}"><button data-a="day2" data-s="${d}" ${d > T ? 'disabled' : ''} aria-label="صلوات ${L.fmtShort(d)}: ${n} من 5" style="--p:${n / 5}"></button></td>`; }).join('')}</tr>`;
  const end = days.at(-1) < T ? days.at(-1) : T;
  const grid = `<div class="grid" data-keep="grid" ${m === L.monthOf(T) ? 'data-now' : ''}><table><thead><tr><th scope="col">العادة</th>${days.map((d) => `<th scope="col" class="${d === T ? 't' : ''}"><small>${L.DAYS1[L.dow(d)].slice(0, 2)}</small>${+d.slice(8)}</th>`).join('')}</tr></thead><tbody>${prow}${hs.map((h) => { const r = L.habitRate(h, st.log, days[0], end, first), sk = L.streak(h, st.log, T, first); return `<tr class="${areaC(h.area)}"><th scope="row"><button data-a="habitOpen" data-id="${h.id}">${ico(h.icon)}<span>${esc(h.name)}<small>${r === null ? 'لم تبدأ' : U.pct(r)}${sk > 1 ? ` <i>${ico('flame')}${sk}</i>` : ''}</small></span></button></th>${days.map((d) => cell(h, d)).join('')}</tr>`; }).join('')}</tbody><tfoot><tr><th scope="row">اليوم كامل</th>${days.map((d) => { const v = d <= T && d >= st.meta.created ? L.dayScore(st, d) : null; return `<td>${v === null ? '' : Math.round(v * 100)}</td>`; }).join('')}</tr></tfoot></table></div>`;
  const avg = L.avgScore(st, days[0], end);
  return `${U.head('العادات', avg === null ? (T < st.meta.created ? `يبدأ الحساب ${L.fmtFull(st.meta.created)}` : '') : `التزامك هذا الشهر ${U.pct(avg)}`, false, `<button class="lnk strong" data-a="habitMenu">${ico('plus')}أضف</button>`)}
  ${U.stepper('hMonth', L.fmtMonth(m))}${grid}
  <p class="legend"><span><i class="k f"></i>تم</span><span><i class="k p"></i>جزء منه</span><span><i class="k m"></i>فاتك</span><span><i class="k x"></i>غير مجدول</span></p>
  ${T < st.meta.created ? '' : sec('ترتيب العادات هذا الشهر', group(hs.map((h) => [h, L.habitRate(h, st.log, days[0], end, first)]).filter((x) => x[1] !== null).sort((a, b) => b[1] - a[1]).map(([h, r]) => `<button class="row rank ${areaC(h.area)}" data-a="habitOpen" data-id="${h.id}"><span>${esc(h.name)}</span>${U.bar(r, '', h.name)}<b>${U.pct(r)}</b></button>`)))}
  ${st.habits.some((h) => h.end) ? sec('عادات متوقفة', group(st.habits.filter((h) => h.end).map((h) => `<div class="row">${ico(h.icon)}<span>${esc(h.name)}<small>توقفت ${L.fmtShort(h.end)}</small></span>${U.link('habitResume', 'رجّعها', `data-id="${h.id}"`)}</div>`))) : ''}`;
}
function habitPage(id) {
  const st = S.st, h = st.habits.find((x) => x.id === id); if (!h) return U.head('العادة غير موجودة');
  const T = U.today(), first = st.settings.weekFirst, sk = L.streak(h, st.log, T, first), best = Math.max(sk, L.bestStreak(h, st.log, T, first));
  const start = h.start || st.meta.created, unit = h.sched === 'weekly' ? 'أسبوع' : 'يوم';
  const ser = Array.from({ length: 12 }, (_, i) => { const e = L.addDays(T, -7 * (11 - i)), a = L.addDays(e, -6); return { x: e, l: `أسبوع ${L.fmtShort(a)}`, y: e < start ? null : L.habitRate(h, st.log, a, e, first) }; });
  const wd = [0, 1, 2, 3, 4, 5, 6].map((d) => { let g = 0, n = 0; for (let s = L.addDays(T, -83); s < T; s = L.addDays(s, 1)) if (s >= start && L.dow(s) === d && !st.log[s]?.rest && (h.sched === 'weekly' || L.habitDue(h, st.log, s, first))) { n++; g += L.habitFrac(h, L.habitVal(h, st.log, s)); } return { d, r: n ? g / n : null }; });
  return `<div class="${areaC(h.area)}">${U.head(esc(h.name), `${schedText(h)}${h.kind === 'count' ? `، ${esc(L.count(h.target, h.unit))}` : ''}`, true, U.link('habitEdit', 'عدّل', `data-id="${h.id}"`))}
  <div class="figs"><div><b>${sk}</b><span>السلسلة الحالية (${unit})</span></div><div><b>${best}</b><span>أطول سلسلة</span></div><div><b>${U.pct(L.habitRate(h, st.log, L.addDays(T, -29) < start ? start : L.addDays(T, -29), T, first))}</b><span>آخر 30 يوم</span></div></div>
  ${sec('آخر 12 أسبوع', lineChart(ser, { fmt: (v) => Math.round(v * 100) + '%', max: 1, label: 'التزام العادة بالأسبوع' }))}
  ${h.sched === 'weekly' ? '' : sec('أي يوم تطيح منك؟', group(wd.map((x) => `<div class="row rank"><span>${L.DAYS[x.d]}</span>${x.r === null ? '<span class="ph">لا يوجد</span>' : U.bar(x.r, '', L.DAYS[x.d]) + `<b>${U.pct(x.r)}</b>`}</div>`)))}
  ${sec('التذكير', group([`<button class="row" data-a="habitRemind" data-id="${h.id}">${ico('alarm-clock')}<span>أضفها لتقويم الآيفون بمنبّه</span>${ico('chevron-left', 'go')}</button>`]))}</div>`;
}
export function habitForm(h = {}) {
  const isNew = !h.id;
  U.form({ title: isNew ? 'عادة جديدة' : 'تعديل العادة', v: { area: 'النفس', icon: 'star', kind: 'check', sched: 'daily', ...h }, fields: (v) => [
    { k: 'name', l: 'العادة', t: 'pick', req: true, opts: TEMPLATES.map((t) => ({ v: t.name, l: t.name, i: t.icon })), after: (x, n) => { const t = TEMPLATES.find((y) => y.name === n); if (t && isNew) Object.assign(x, t); } },
    { k: 'area', l: 'المجال', t: 'pick', opts: AREAS, other: false }, { k: 'icon', l: 'الأيقونة', t: 'icon', opts: HICONS },
    { k: 'kind', l: 'كيف تسجلها؟', t: 'seg', opts: [['check', 'تم أو لا'], ['count', 'عدد']] },
    v.kind === 'count' && { k: 'target', l: 'الهدف في اليوم', t: 'num', req: true, unit: v.unit, opts: [1, 2, 3, 5, 8, 10, 15, 20, 30, 60, 8000, 10000] }, v.kind === 'count' && { k: 'unit', l: 'الوحدة', t: 'pick', opts: ['صفحات', 'دقيقة', 'أكواب', 'خطوة', 'مرات', 'كيلو', 'ساعات'] }, v.kind === 'count' && { k: 'step', l: 'كل ضغطة تزيد', t: 'num', opts: [1, 2, 5, 10, 15, 30, 500, 1000] },
    { k: 'sched', l: 'متى؟', t: 'seg', opts: [['daily', 'كل يوم'], ['days', 'أيام محددة'], ['weekly', 'عدد بالأسبوع']] },
    v.sched === 'days' && { k: 'days', l: 'الأيام', t: 'days', req: true }, v.sched === 'weekly' && { k: 'times', l: 'كم مرة في الأسبوع', t: 'num', req: true, opts: [1, 2, 3, 4, 5, 6] },
  ], save: (v) => { if (v.kind === 'count') v.step = v.step || 1; if (v.sched === 'weekly') v.times = Math.max(1, Math.min(7, Math.round(v.times))); U.upsert('habits', v, { start: S.begin() }); }, del: isNew ? null : () => { U.commitUndo('توقفت العادة، وسجلها محفوظ', () => { S.st.habits.find((x) => x.id === h.id).end = U.today(); }); location.hash = '#habits'; } });
}
const find = (id) => S.st.habits.find((h) => h.id === id);
export function setHabit(id, s, v) { U.commit(() => { const d = S.day(s); d.h ??= {}; if (v > 0) d.h[id] = v; else delete d.h[id]; }); }
U.on({
  habitTog: ({ id, s }) => { if (s > U.today()) return U.toast('هذا يوم قادم'); setHabit(id, s, L.habitVal(find(id), S.st.log, s) ? 0 : 1); },
  habitAdd: async ({ id, d }) => { const { curDay } = await import('./today.js'); const s = curDay(); if (s > U.today()) return U.toast('هذا يوم قادم'); const h = find(id); setHabit(id, s, Math.max(0, L.r3(L.habitVal(h, S.st.log, s) + +d * (h.step || 1)))); },
  cell: ({ id, s }) => { const h = find(id), v = L.habitVal(h, S.st.log, s); if (h.kind === 'count') return U.pick({ title: `${h.name}، ${L.fmtShort(s)}`, type: 'number', unit: h.unit, v: v || undefined, opts: [{ v: 0, l: '0' }, ...[0.25, 0.5, 1].map((f) => Math.round(h.target * f)).filter((x, i, a) => x && a.indexOf(x) === i).map((x) => ({ v: x, l: U.num(x) }))], cb: (x) => setHabit(id, s, +x) }); setHabit(id, s, v ? 0 : 1); },
  day2: async ({ s }) => { (await import('./today.js')).setDay(s); location.hash = '#today'; },
  hMonth: ({ d }) => { ym = L.addMonths(curM(), +d); U.render(); },
  habitOpen: ({ id }) => { location.hash = `#habits-${id}`; }, habitEdit: ({ id }) => habitForm(find(id)), habitNew: () => { U.closeAll(); habitForm(); },
  habitResume: ({ id }) => U.commit(() => { delete find(id).end; }),
  habitMenu: () => U.sheet({ title: 'أضف عادة', body: add('habitPickMany', 'اختر من الجاهز') + add('habitNew', 'اكتبها بنفسك') }),
  habitPickMany: () => { U.closeAll(); const have = new Set(S.st.habits.filter((h) => !h.end).map((h) => h.name)); U.pick({ title: 'اختر عاداتك', multi: true, other: true, v: [], opts: TEMPLATES.filter((t) => !have.has(t.name)).map((t) => ({ v: t.name, l: t.name, s: `${t.area}، ${schedText(t)}`, i: t.icon })), cb: (a) => addTemplates(a) }); },
  habitRemind: ({ id }) => { const h = find(id); U.form({ title: 'تذكير بالعادة', v: { time: '20:00' }, saveLabel: 'أضف للتقويم', fields: () => [{ k: 'time', l: 'الساعة', t: 'time', req: true }], save: (v) => U.giveFile('تذكير.ics', L.makeICS([{ uid: 'h-' + h.id, title: h.name, date: h.start > U.today() ? h.start : U.today(), time: v.time, days: h.sched === 'days' ? h.days : [0, 1, 2, 3, 4, 5, 6], alarm: 0 }], new Date().toISOString().replace(/[-:]|\.\d+/g, '')), 'text/calendar') }); },
});
export function addTemplates(names) { if (!names.length) return; U.commit((st) => { for (const n of names) st.habits.push({ id: S.uid(), start: S.begin(), ...(TEMPLATES.find((t) => t.name === n) || { name: n, icon: 'star', area: 'النفس', kind: 'check', sched: 'daily' }) }); }); }

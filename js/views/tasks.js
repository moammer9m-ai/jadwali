import * as L from '../logic.js'; import * as S from '../store.js'; import * as U from '../ui.js';
import { AREAS, areaC } from './habits.js';
const { esc, ico, sec, group, add } = U;

export function taskRow(t, late) {
  const sub = [late ? `متأخرة من ${L.fmtShort(t.date)}` : '', t.time ? L.hmap(L.toMin(t.time)) : '', t.repeat ? { daily: 'كل يوم', weekly: 'كل أسبوع', monthly: 'كل شهر' }[t.repeat] : '', t.note || ''].filter(Boolean);
  return `<div class="row task p${t.prio || 3} ${t.done ? 'done' : ''} ${late ? 'late' : ''}"><button class="hmain" data-a="taskOpen" data-id="${t.id}"><span>${esc(t.title)}${sub.length ? `<small class="clip">${esc(sub.join('، '))}</small>` : ''}</span>${!t.done && (t.prio || 3) < 3 ? `<em>${L.PRIO[t.prio]}</em>` : ''}</button>${U.tick(t.done, 'taskDone', `data-id="${t.id}" aria-label="${esc(t.title)}"`)}</div>`;
}
export function taskForm(t = {}) {
  U.form({ title: t.id ? 'تعديل المهمة' : 'مهمة جديدة', v: { prio: 3, repeat: '', ...t }, fields: (v) => [
    { k: 'title', l: 'المهمة', t: 'pick', req: true, ph: 'اكتب المهمة', opts: U.history(S.st.tasks, 'title', ['اتصال بعميل', 'إرسال عرض سعر', 'مونتاج', 'تسليم ملفات', 'مراجعة الحساب', 'شراء أغراض', 'موعد مستشفى', 'تجديد وثيقة'], 14) },
    { k: 'date', l: 'التاريخ', t: 'date', ph: 'بدون موعد' }, v.date && { k: 'time', l: 'الساعة', t: 'time', ph: 'أي وقت' },
    { k: 'prio', l: 'الأهمية', t: 'seg', opts: [[1, 'عاجل'], [2, 'مهم'], [3, 'عادي']] },
    v.date && { k: 'repeat', l: 'تتكرر؟', t: 'seg', opts: [['', 'لا'], ['daily', 'يومي'], ['weekly', 'أسبوعي'], ['monthly', 'شهري']] },
    { k: 'area', l: 'المجال', t: 'pick', opts: AREAS, other: false }, { k: 'note', l: 'ملاحظة', t: 'note' },
  ], save: (v) => { if (!v.date) { v.time = null; v.repeat = ''; } U.upsert('tasks', v); }, del: t.id ? () => U.removeFrom('tasks', t.id, 'انحذفت المهمة') : null });
}
export function eventForm(e = {}) {
  U.form({ title: e.id ? 'تعديل الموعد' : 'موعد جديد', v: { repeat: '', kind: 'موعد', ...e }, fields: (v) => [
    { k: 'title', l: 'الموعد', t: 'pick', req: true, ph: 'اكتب الموعد', opts: U.history(S.st.events, 'title', ['دوام', 'اجتماع', 'نادي', 'مونتاج', 'موعد مستشفى', 'زيارة الأهل', 'دراسة', 'سفر'], 14) },
    { k: 'repeat', l: 'النوع', t: 'seg', opts: [['', 'مرة وحدة'], ['weekly', 'ثابت كل أسبوع']] },
    v.repeat ? { k: 'days', l: 'الأيام', t: 'days', req: true } : { k: 'date', l: 'التاريخ', t: 'date', req: true },
    { k: 'time', l: 'يبدأ', t: 'time', req: true }, { k: 'end', l: 'ينتهي', t: 'time' }, { k: 'place', l: 'المكان', t: 'pick', opts: U.history([...S.st.events, ...S.st.jobs], 'place', ['المكتب', 'البيت', 'أونلاين', 'مسقط', 'السيب', 'بوشر', 'صحار', 'نزوى', 'صلالة']) },
    v.repeat && { k: 'until', l: 'آخر يوم', t: 'date', ph: 'مستمر' },
    { k: 'cal', l: 'أضفه لتقويم الآيفون', hint: 'ينبهك قبله بنص ساعة', t: 'toggle' },
  ], save: (v) => { const cal = v.cal; delete v.cal; if (v.repeat && !v.date) v.date = U.today(); v.id ??= S.uid(); const i = S.st.events.findIndex((x) => x.id === v.id); U.commit((st) => { if (i >= 0) st.events[i] = v; else st.events.push(v); }); if (cal) toCal([{ uid: 'e-' + v.id, title: v.title, date: v.date, time: v.time, end: v.end, place: v.place, days: v.repeat ? v.days : null, alarm: 30 }]); }, del: e.id ? () => U.removeFrom('events', e.id, 'انحذف الموعد') : null });
}
export const toCal = (items) => U.giveFile('موعد.ics', L.makeICS(items, new Date().toISOString().replace(/[-:]|\.\d+/g, '')), 'text/calendar');

let wk = 0;
export function tasksView() {
  const st = S.st, T = U.today(), f = st.settings.weekFirst, days = L.weekDays(L.addDays(T, wk * 7), f), inW = st.tasks.filter((t) => t.date >= days[0] && t.date <= days[6]), done = inW.filter((t) => t.done).length;
  const old = wk === 0 ? st.tasks.filter((t) => !t.done && t.date && t.date < days[0]) : [], free = st.tasks.filter((t) => !t.date && !t.done);
  const ord = (a, b) => !!a.done - !!b.done || (a.prio || 3) - (b.prio || 3) || (a.time || '99').localeCompare(b.time || '99');
  return `${U.head('المهام', '', false, `<button class="lnk strong" data-a="addTask" data-s="${wk === 0 ? T : days[0]}">${ico('plus')}مهمة</button>`)}
  ${U.stepper('tWeek', `${wk === 0 ? 'هذا الأسبوع' : wk === 1 ? 'الأسبوع القادم' : wk === -1 ? 'الأسبوع الماضي' : ''}<small>${L.fmtShort(days[0])} إلى ${L.fmtShort(days[6])}</small>`)}
  ${inW.length ? `<div class="wkbar">${U.bar(done / inW.length, '', 'إنجاز الأسبوع')}<b>${done} من ${inW.length}</b></div>` : ''}
  ${old.length ? sec('باقية من قبل', `<div class="group">${old.sort(ord).map((t) => taskRow(t, true)).join('')}</div>`, U.link('taskPull', 'انقلها لليوم')) : ''}
  ${days.map((d) => { const a = inW.filter((t) => t.date === d).sort(ord); return `<section class="sec dayb ${d === T ? 'now' : ''}"><header><h2>${d === T ? 'اليوم، ' : ''}${L.DAYS[L.dow(d)]}<small>${L.fmtShort(d)}</small></h2><button class="lnk" data-a="addTask" data-s="${d}" aria-label="أضف مهمة في ${L.fmtDay(d)}">${ico('plus')}</button></header>${a.length ? `<div class="group">${a.map((t) => taskRow(t, !t.done && t.date < T)).join('')}</div>` : ''}</section>`; }).join('')}
  ${sec('بدون موعد', group(free.sort(ord).map((t) => taskRow(t))) + add('addTask0', 'مهمة بدون موعد'))}
  ${sec('الجدول الأسبوعي الثابت', weekTable() + add('addFixed', 'أضف وقت ثابت'))}`;
}
function weekTable() {
  const ev = S.st.events.filter((e) => e.repeat === 'weekly' && (!e.until || e.until >= U.today())); if (!ev.length) return U.empty('الدوام والنادي والدراسة، أي وقت ثابت كل أسبوع يظهر هنا ويدخل في جدول يومك.');
  const f = S.st.settings.weekFirst, ds = Array.from({ length: 7 }, (_, i) => (i + f) % 7), a = Math.min(...ev.map((e) => L.toMin(e.time))), b = Math.max(...ev.map((e) => (e.end && L.toMin(e.end) > L.toMin(e.time) ? L.toMin(e.end) : L.toMin(e.time) + 60))), h0 = Math.floor(a / 60), h1 = Math.ceil(b / 60), n = Math.max(1, h1 - h0);
  return `<div class="wt" style="--n:${n}"><div class="wh"><span></span>${ds.map((d) => `<b class="${d === L.dow(U.today()) ? 't' : ''}">${L.DAYS1[d]}</b>`).join('')}</div><div class="wb"><div class="hrs">${Array.from({ length: n }, (_, i) => `<span>${L.hm((h0 + i) * 60)}</span>`).join('')}</div>${ds.map((d) => `<div class="wc">${ev.filter((e) => e.days?.includes(d)).map((e, i) => { const s = L.toMin(e.time), z = e.end && L.toMin(e.end) > s ? L.toMin(e.end) : s + 60; return `<button data-a="tlOpen" data-src="event" data-id="${e.id}" class="a${(ev.indexOf(e) % 8) + 1}" style="top:${((s - h0 * 60) / (n * 60)) * 100}%;height:${((z - s) / (n * 60)) * 100}%">${esc(e.title)}</button>`; }).join('')}</div>`).join('')}</div></div>`;
}
U.on({
  tWeek: ({ d }) => { wk += +d; U.render(); }, taskOpen: ({ id }) => taskForm(S.st.tasks.find((t) => t.id === id)), addTask0: () => taskForm({}), addFixed: () => eventForm({ repeat: 'weekly', days: [] }),
  taskPull: () => U.commitUndo('انتقلت لليوم', (st) => { const w = L.weekStart(U.today(), st.settings.weekFirst); for (const t of st.tasks) if (!t.done && t.date && t.date < w) t.date = U.today(); }),
  taskDone: ({ id }) => U.commit((st) => { const t = st.tasks.find((x) => x.id === id); if (t.done) { t.done = null; if (t.next) { st.tasks = st.tasks.filter((x) => x.id !== t.next || x.done); t.next = null; } } else { t.done = U.today(); if (t.repeat && t.date) { let d = L.nextRepeat(t.repeat, t.date); while (d <= U.today() && t.date < U.today()) d = L.nextRepeat(t.repeat, d); const nt = { ...t, id: S.uid(), date: d, done: null, next: null }; t.next = nt.id; st.tasks.push(nt); } } }),
});

/* ---------- goals ---------- */
export const goalPct = (g) => (g.done ? 1 : g.steps?.length ? g.steps.filter((s) => s.done).length / g.steps.length : 0);
export function goalsView() {
  const st = S.st, T = U.today(), live = st.goals.filter((g) => !g.done), dn = st.goals.filter((g) => g.done);
  return `${U.head('الأهداف', live.length ? `${live.length} شغالة، ${dn.length} تحققت` : '', true, `<button class="lnk strong" data-a="goalNew">${ico('plus')}هدف</button>`)}
  ${st.goals.length ? '' : U.empty('اكتب هدف، وقسمه على 3 خطوات صغيرة. كل خطوة تعلّمها ترفع النسبة.') + add('goalNew', 'أول هدف')}
  ${AREAS.map((a) => { const gs = live.filter((g) => g.area === a); return gs.length ? sec(a, gs.map((g) => goalCard(g, T)).join('')) : ''; }).join('')}
  ${dn.length ? sec('تحققت', group(dn.map((g) => `<button class="row done" data-a="goalOpen" data-id="${g.id}">${ico('trophy')}<span>${esc(g.title)}<small>${L.fmtShort(g.done)}</small></span></button>`))) : ''}`;
}
function goalCard(g, T) {
  const p = goalPct(g), n = g.due ? L.diffDays(T, g.due) : null;
  return `<div class="group goal ${areaC(g.area)}"><button class="row" data-a="goalOpen" data-id="${g.id}">${U.ring(p, 46, Math.round(p * 100) + '%')}<span>${esc(g.title)}${n === null ? '' : `<small>${n < 0 ? `فات موعده من ${L.count(-n, 'يوم')}` : n === 0 ? 'موعده اليوم' : `باقي ${L.count(n, 'يوم')}`}</small>`}${g.why ? `<small>${esc(g.why)}</small>` : ''}</span>${ico('chevron-left', 'go')}</button>${(g.steps || []).map((s, i) => `<div class="row step ${s.done ? 'done' : ''}"><span>${esc(s.t)}</span>${U.tick(s.done, 'goalStep', `data-id="${g.id}" data-i="${i}" aria-label="${esc(s.t)}"`)}</div>`).join('')}${p === 1 ? `<button class="addrow" data-a="goalDone" data-id="${g.id}">${ico('trophy')}<span>تحقق الهدف</span></button>` : ''}</div>`;
}
function goalForm(g = {}) {
  const v = { area: 'الشغل', ...g }; (g.steps || []).forEach((s, i) => { v['s' + i] = s.t; });
  U.form({ title: g.id ? 'تعديل الهدف' : 'هدف جديد', v, fields: (x) => { let n = 2; for (let i = 0; i < 10; i++) if (x['s' + i]) n = Math.max(n, i + 1); n = Math.min(9, n); return [
    { k: 'title', l: 'الهدف', t: 'pick', req: true, ph: 'اكتب الهدف', opts: ['أختم القرآن', 'أنزل 5 كيلو', 'أوفر 1000 ريال', 'أقرأ 12 كتاب', 'أزيد عملاء الشركة', 'أتعلم لغة', 'أسافر مع العائلة'] },
    { k: 'area', l: 'المجال', t: 'pick', opts: AREAS, other: false }, { k: 'due', l: 'الموعد', t: 'date', ph: 'بدون موعد' }, { k: 'why', l: 'ليش يهمك؟', t: 'note' },
    ...Array.from({ length: n + 1 }, (_, i) => ({ k: 's' + i, l: `الخطوة ${i + 1}`, t: 'pick', ph: 'اكتب الخطوة', opts: [] })),
  ]; }, save: (x) => { const steps = []; for (let i = 0; i < 10; i++) { if (x['s' + i]) steps.push({ t: x['s' + i], done: g.steps?.[i]?.done || null }); delete x['s' + i]; } x.steps = steps; U.upsert('goals', x); }, del: g.id ? () => U.removeFrom('goals', g.id, 'انحذف الهدف') : null });
}
U.on({ goalNew: () => { U.closeAll(); goalForm(); }, goalOpen: ({ id }) => { const g = S.st.goals.find((x) => x.id === id); if (g.done) return U.commitUndo('رجع الهدف شغال', () => { g.done = null; }); goalForm(g); }, goalStep: ({ id, i }) => U.commit((st) => { const s = st.goals.find((g) => g.id === id).steps[+i]; s.done = s.done ? null : U.today(); }), goalDone: ({ id }) => U.commitUndo('مبروك، تحقق الهدف', (st) => { st.goals.find((g) => g.id === id).done = U.today(); }) });

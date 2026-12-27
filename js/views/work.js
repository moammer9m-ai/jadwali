import * as L from '../logic.js'; import * as S from '../store.js'; import * as U from '../ui.js';
import { toCal } from './tasks.js';
const { esc, ico, sec, group, add, omr } = U;
const STAGES = ['محجوز', 'تصوير', 'مونتاج', 'مراجعة العميل', 'تسليم', 'منتهي'];
const TYPES = [['تصوير', 'camera'], ['مونتاج', 'clapperboard'], ['اجتماع', 'users'], ['معاينة', 'map-pin'], ['تصميم', 'pen-line'], ['تسليم', 'package']];
const GEAR = ['الكاميرا', 'العدسات', 'البطاريات مشحونة', 'الكروت فاضية', 'المايك', 'الإضاءة', 'الترايبود', 'الدرون وبطارياته', 'القرص الخارجي', 'الشواحن'];
const PLACES = ['المكتب', 'مسقط', 'السيب', 'بوشر', 'الموج', 'غلا', 'مطرح', 'صحار', 'نزوى', 'صور', 'صلالة'];
export function jobForm(j = {}) {
  U.form({ title: j.id ? 'تعديل الشغل' : 'شغل جديد', v: { type: 'تصوير', stage: 'محجوز', ...j }, fields: (v) => [
    { k: 'client', l: 'العميل', t: 'pick', req: true, ph: 'مين؟', opts: U.history(S.st.jobs, 'client') }, { k: 'title', l: 'الشغل', t: 'pick', ph: 'وش المطلوب؟', opts: U.history(S.st.jobs, 'title', ['فيديو قصير', 'تصوير فعالية', 'تصوير منتجات', 'فيلم تعريفي', 'مقابلة', 'بودكاست', 'تصوير عقار', 'هوية بصرية']) },
    { k: 'type', l: 'النوع', t: 'pick', other: false, opts: TYPES.map(([l, i]) => ({ v: l, l, i })) }, { k: 'date', l: 'يوم الشغل', t: 'date' }, v.date && { k: 'time', l: 'يبدأ', t: 'time' }, v.date && v.time && { k: 'end', l: 'ينتهي', t: 'time' }, { k: 'place', l: 'المكان', t: 'pick', opts: U.history(S.st.jobs, 'place', PLACES) },
    { k: 'due', l: 'موعد التسليم', t: 'date' }, { k: 'stage', l: 'وصل وين؟', t: 'pick', other: false, opts: STAGES }, { k: 'amount', l: 'المبلغ', t: 'num', unit: 'ريال', ph: 'اختياري', opts: [40, 50, 100, 150, 200, 300, 500, 1000] }, v.amount && { k: 'pay', l: 'الدفع', t: 'seg', opts: [['', 'لم يدفع'], ['part', 'دفعة أولى'], ['paid', 'مدفوع']] }, { k: 'note', l: 'ملاحظة', t: 'note' },
  ], save: (v) => { v.pay ??= ''; U.upsert('jobs', v, { gear: {} }); }, del: j.id ? () => { U.removeFrom('jobs', j.id, 'انحذف الشغل'); if (location.hash.startsWith('#work-')) location.hash = '#work'; } : null });
}
export function workView(id) {
  if (id) return jobPage(id);
  const a = S.st.jobs, T = U.today(), live = a.filter((j) => j.stage !== 'منتهي'), due = live.filter((j) => j.due).sort((x, y) => x.due.localeCompare(y.due)), un = L.sum(a.filter((j) => j.amount && j.pay !== 'paid').map((j) => j.amount));
  return `${U.head('الشغل والتصوير', live.length ? `المفتوح ${live.length}` : '', true, `<button class="lnk strong" data-a="jobNew">${ico('plus')}شغل</button>`)}
  ${a.length ? '' : U.empty('كل تصوير أو مونتاج أو اجتماع مع عميل. يظهر في جدول يومك، ومعه قائمة العدة وموعد التسليم.') + add('jobNew', 'أول شغل')}
  ${due.length ? sec('أقرب تسليم', group(due.slice(0, 4).map((j) => { const n = L.diffDays(T, j.due); return `<button class="row ${n < 0 ? 'late' : ''}" data-a="jobOpen" data-id="${j.id}">${ico('package')}<span>${esc(j.title || j.client)}<small>${n < 0 ? `متأخر ${L.count(-n, 'يوم')}` : n === 0 ? 'اليوم' : n === 1 ? 'بكرة' : `بعد ${L.count(n, 'يوم')}`}، ${L.fmtDay(j.due)}</small></span></button>`; }))) : ''}
  ${STAGES.map((s) => { const x = a.filter((j) => j.stage === s).sort((p, q) => (s === 'منتهي' ? (q.date || '').localeCompare(p.date || '') : (p.date || '9').localeCompare(q.date || '9'))); return x.length ? sec(s, group(x.slice(0, s === 'منتهي' ? 10 : 99).map((j) => `<div class="row"><button class="hmain" data-a="jobOpen" data-id="${j.id}">${ico(TYPES.find((t) => t[0] === j.type)?.[1] || 'briefcase')}<span>${esc(j.title || j.client)}<small>${[j.title ? esc(j.client) : '', j.date ? L.fmtShort(j.date) : '', j.amount ? omr(j.amount) + (j.pay === 'paid' ? ' مدفوع' : j.pay === 'part' ? ' دفعة أولى' : '') : ''].filter(Boolean).join('، ')}</small></span></button>${s === 'منتهي' ? '' : `<button class="pay" data-a="jobNext" data-id="${j.id}">${STAGES[STAGES.indexOf(s) + 1]}${ico('chevron-left')}</button>`}</div>`)), `<span class="cnt">${x.length}</span>`) : ''; }).join('')}
  ${un ? `<p class="hint">باقي لك عند العملاء حتى ${omr(un)}. الدفعات الأولى ما انخصمت من هذا الرقم.</p>` : ''}`;
}
function jobPage(id) {
  const j = S.st.jobs.find((x) => x.id === id); if (!j) return U.head('الشغل غير موجود');
  const g = [...GEAR, ...(j.extra || [])], ok = g.filter((x) => j.gear?.[x]).length;
  return `${U.head(esc(j.title || j.client), j.title ? esc(j.client) : '', true, U.link('jobEdit', 'عدّل', `data-id="${id}"`))}
  <div class="stages">${STAGES.map((s) => `<button data-a="jobStage" data-id="${id}" data-s="${s}" aria-pressed="${s === j.stage}">${s}</button>`).join('')}</div>
  ${group([j.date ? `<div class="row">${ico('calendar')}<span>${L.fmtDay(j.date)}${j.time ? `<small>${L.hmap(L.toMin(j.time))}${j.end ? ` إلى ${L.hmap(L.toMin(j.end))}` : ''}</small>` : ''}</span>${j.time ? U.link('jobCal', 'أضفه للتقويم', `data-id="${id}"`) : ''}</div>` : '', j.place ? `<a class="row" target="_blank" rel="noopener" href="https://maps.apple.com/?q=${encodeURIComponent(j.place)}">${ico('map-pin')}<span>${esc(j.place)}<small>افتح في الخرائط</small></span>${ico('chevron-left', 'go')}</a>` : '', j.due ? `<div class="row">${ico('package')}<span>التسليم<small>${L.fmtDay(j.due)}</small></span></div>` : '', j.amount ? `<div class="row">${ico('coins')}<span>${j.pay === 'paid' ? 'مدفوع' : j.pay === 'part' ? 'دفعة أولى' : 'لم يدفع'}</span><b>${omr(j.amount)}</b></div>` : '', j.note ? `<div class="row"><span class="pre">${esc(j.note)}</span></div>` : ''])}
  ${j.type === 'تصوير' ? sec('العدة', group(g.map((x) => `<div class="row ${j.gear?.[x] ? 'done' : ''}"><span>${esc(x)}</span>${U.tick(j.gear?.[x], 'gear', `data-id="${id}" data-g="${esc(x)}" aria-label="${esc(x)}"`)}</div>`)) + add('gearAdd', 'غرض ثاني', `data-id="${id}"`), `<span class="cnt">${ok} من ${g.length}</span>`) : ''}`;
}
const find = (id) => S.st.jobs.find((x) => x.id === id);
U.on({
  jobNew: () => { U.closeAll(); jobForm({ date: U.today() }); }, jobOpen: ({ id }) => { location.hash = `#work-${id}`; }, jobEdit: ({ id }) => jobForm(find(id)),
  jobNext: ({ id }) => { const j = find(id), n = STAGES[STAGES.indexOf(j.stage) + 1]; U.commitUndo(`انتقل إلى: ${n}`, () => { find(id).stage = n; }); }, jobStage: ({ id, s }) => U.commit(() => { find(id).stage = s; }),
  gear: ({ id, g }) => U.commit(() => { const j = find(id); j.gear ??= {}; if (j.gear[g]) delete j.gear[g]; else j.gear[g] = 1; }), gearAdd: ({ id }) => U.pick({ title: 'غرض للعدة', opts: ['جمبل', 'مايك لاسلكي', 'شاشة خارجية', 'فلاتر ND', 'خلفية', 'ستيكرات', 'ماء'], cb: (x) => U.commit(() => { const j = find(id); j.extra = [...new Set([...(j.extra || []), x])]; }) }),
  jobCal: ({ id }) => { const j = find(id); toCal([{ uid: 'j-' + id, title: [j.type, j.title || '', j.client].filter(Boolean).join('، '), date: j.date, time: j.time, end: j.end, place: j.place, alarm: 60 }]); },
});

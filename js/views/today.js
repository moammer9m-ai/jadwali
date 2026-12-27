import * as L from '../logic.js'; import * as S from '../store.js'; import * as U from '../ui.js';
import { habitRow } from './habits.js'; import { taskRow, taskForm, eventForm } from './tasks.js'; import { jobForm } from './work.js'; import { txForm } from './money.js'; import { timerBanner } from './self.js';
const { esc, ico, sec, group, add } = U;

export let cur = null; // the day being shown
export const curDay = () => cur || U.today();
export const setDay = (s) => { cur = s === U.today() ? null : s; };
export const times = (s) => { return L.prayerTimes(s, S.st.settings); };
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

function phase(t, n) {
  if (n < t.fajr || n >= t.isha) return 'night';
  if (n < t.sunrise + 20) return 'dawn';
  if (n < t.asr) return 'day';
  if (n < t.maghrib - 25) return 'late';
  return 'dusk';
}
function moon(d) { // d = Hijri day, drawn as seen from Oman: waxing light is on the right
  const f = ((d - 1) % 30) / 29.5, k = Math.cos(2 * Math.PI * f), wax = f < 0.5, r = 20;
  const outer = wax ? `M24 4a${r} ${r} 0 0 1 0 40` : `M24 44a${r} ${r} 0 0 1 0-40`;
  const sweep = k > 0 ? (wax ? 0 : 0) : 1;
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" class="md"/><path class="ml" d="${outer}${wax ? `A${Math.abs(k) * r} ${r} 0 0 ${sweep} 24 4` : `A${Math.abs(k) * r} ${r} 0 0 ${sweep} 24 44`}Z"/></svg>`;
}
export function nextPrayer(s = U.today()) {
  const t = times(s), n = nowMin();
  for (const [k, l] of L.PRAYERS) if (t[k] > n) return { k, l, at: t[k], in: t[k] - n };
  const t2 = times(L.addDays(s, 1)); return { k: 'fajr', l: 'الفجر', at: t2.fajr, in: t2.fajr + 1440 - n, tomorrow: true };
}
function sky(s) {
  const st = S.st, isT = s === U.today(), t = times(s), n = isT ? nowMin() : 12 * 60, ph = phase(t, n), h = L.hijri(s, st.settings.hijriAdj);
  const isDay = n >= t.sunrise && n < t.maghrib;
  const f = isDay ? (n - t.sunrise) / (t.maghrib - t.sunrise) : (n >= t.maghrib ? n - t.maghrib : n + 1440 - t.maghrib) / (1440 - t.maghrib + t.sunrise);
  const x = 92 - 84 * f, y = 66 - 38 * Math.sin(Math.PI * f), sc = L.dayScore(st, s), pre = s < st.meta.created, wait = pre && isT ? L.count(L.diffDays(s, st.meta.created), 'يوم') : '', done = st.log[s]?.p || {}, nx = isT ? nextPrayer() : null;
  return `<div class="sky ${ph}">
    <div class="orb ${isDay ? 'sun' : 'moon'}" style="left:${x}%;top:${y}%">${isDay ? '' : moon(h.d)}</div>
    <svg class="ridge" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path class="far" d="M0 62 26 40l22 12 40-38 28 24 34-30 26 22 38-32 30 34 38-20 36 30 32-22 50 28v72H0Z"/><path class="near" d="M0 96 38 76l36 14 40-30 46 28 48-22 42 30 52-26 42 24 56-20v46H0Z"/></svg>
    <div class="skytop"><div><h1>${esc(L.fmtDay(s))}</h1><p>${esc(L.fmtHijri(s, st.settings.hijriAdj))}</p></div>
      <button class="score" data-a="go" data-to="stats" aria-label="${pre ? (isT ? `باقي ${wait} على البداية` : 'قبل بداية الحساب') : `إنجاز اليوم ${sc === null ? 'راحة' : Math.round(sc * 100) + '%'}`}، افتح الإحصائيات">${U.ring(sc || 0, 58, pre ? wait : sc === null ? 'راحة' : `${Math.round(sc * 100)}%`)}</button></div>
    ${st.settings.prayers === false ? '<div class="ground bare"></div>' : `<div class="ground"><div class="pr">${L.PRAYERS.map(([k, l]) => `<button data-a="pray" data-k="${k}" aria-pressed="${!!done[k]}" class="${done[k] === 3 ? 'late' : ''} ${nx && !nx.tomorrow && nx.k === k ? 'next' : ''}"><i>${ico('check')}</i><b>${l}</b><bdi>${L.hm(t[k])}</bdi></button>`).join('')}</div>
      <div class="prfoot"><span>${nx ? `${nx.l} بعد ${L.fmtDur(nx.in)}` : `${L.prayersDone(st.log, s)} من 5`}</span><button data-a="prayMore">تفاصيل الصلاة</button></div></div>`}
  </div>`;
}
function strip(s) {
  const f = S.st.settings.weekFirst;
  return `<nav class="strip" aria-label="أيام الأسبوع"><button class="arr" data-a="week" data-d="-7" aria-label="الأسبوع السابق">${ico('chevron-right')}</button>${L.weekDays(s, f).map((d) => { const v = d <= U.today() ? L.dayScore(S.st, d) : null, r = S.st.log[d]?.rest; return `<button data-a="day" data-s="${d}" ${d === s ? 'aria-current="date"' : ''} class="${d > U.today() ? 'fut' : ''}" aria-label="${L.fmtDay(d)}"><small>${L.DAYS1[L.dow(d)]}</small>${U.ring(d >= S.st.meta.created ? v || 0 : 0, 36, r ? ico('palmtree') : +d.slice(8))}</button>`; }).join('')}<button class="arr" data-a="week" data-d="7" aria-label="الأسبوع التالي">${ico('chevron-left')}</button></nav>`;
}
const KICON = { 'تصوير': 'camera', 'مونتاج': 'clapperboard', 'تسليم': 'package', 'اجتماع': 'users', 'معاينة': 'map-pin', 'تصميم': 'pen-line' };
function plan(s) {
  const it = L.timeline(S.st, s), t = times(s), isT = s === U.today(), n = nowMin();
  const rows = it.map((x) => ({ t: x.t ?? -1, h: `<div class="tl ${x.done ? 'done' : ''} ${isT && x.t !== null && x.end && n >= x.t && n < x.end ? 'live' : ''}"><time>${x.t === null ? 'اليوم' : `${L.hm(x.t)}<small>${x.t < 720 ? 'ص' : 'م'}</small>`}</time><button data-a="tlOpen" data-src="${x.src}" data-id="${x.id}">${ico(x.src === 'task' ? 'list-checks' : KICON[x.kind] || 'calendar')}<span>${esc(x.title)}${x.sub || x.end ? `<small>${esc(x.sub)}${x.end ? `${x.sub ? '، ' : ''}إلى ${L.hm(x.end)}` : ''}</small>` : ''}</span></button>${x.src === 'task' ? U.tick(x.done, 'taskDone', `data-id="${x.id}" aria-label="${esc(x.title)}"`) : ''}</div>` }));
  if (rows.length && S.st.settings.prayers !== false) for (const [k, l] of L.PRAYERS) rows.push({ t: t[k] - 0.5, h: `<div class="tlp"><time>${L.hm(t[k])}</time><span>${l}</span></div>` });
  rows.sort((a, b) => a.t - b.t);
  if (isT && rows.length) { const i = rows.findIndex((r) => r.t > n); rows.splice(i < 0 ? rows.length : i, 0, { t: n, h: `<div class="tln" aria-label="الوقت الحين"><time>${L.hm(n)}</time><i></i></div>` }); }
  return sec(isT ? 'جدول اليوم' : 'الجدول', (rows.length ? `<div class="group timeline">${rows.map((r) => r.h).join('')}</div>` : '') + (rows.length ? '' : U.empty('ما فيه مواعيد في هذا اليوم.')), U.link('addEvent', 'أضف موعد'));
}
function remind(s) {
  if (s !== U.today()) return '';
  const st = S.st, r = [], row = (i, t, sub, to) => r.push(`<button class="row" data-a="go" data-to="${to}">${ico(i)}<span>${t}${sub ? `<small>${sub}</small>` : ''}</span>${ico('chevron-left', 'go')}</button>`);
  const inD = (n) => (n < 0 ? `متأخر ${L.count(-n, 'يوم')}` : n === 0 ? 'اليوم' : n === 1 ? 'بكرة' : `بعد ${L.count(n, 'يوم')}`);
  for (const b of st.bills) { const n = L.billNext(b, s); if (n.inDays <= 3) row('receipt', `${esc(b.name)}، ${U.omr(b.amount)}`, inD(n.inDays), 'money-bills'); }
  for (const d of st.debts) if (d.due && L.debtLeft(d).left > 0) { const n = L.diffDays(s, d.due); if (n <= 7) row('hand-coins', `${d.dir === 'me' ? 'سدد ' : 'لك عند '}${esc(d.name)}، ${U.omr(L.debtLeft(d).left)}`, inD(n), 'money-debts'); }
  for (const o of st.occasions) { const n = L.occasionNext(o, s); if (n.inDays <= 7) row('gift', esc(o.name), inD(n.inDays), 'home'); }
  const ch = st.chores.filter((c) => L.choreNext(c, s).inDays <= 0); if (ch.length) row('brush-cleaning', ch.length === 1 ? esc(ch[0].name) : `${ch.length} أعمال بيت مستحقة`, ch.length > 1 ? esc(ch.map((c) => c.name).join('، ')) : '', 'home');
  const rv = st.quran.hifz.filter((x) => { const d = L.reviewDue(x); return d && d <= s; }); if (rv.length) row('book-marked', `مراجعة: ${esc(rv.map((x) => x.surah).slice(0, 3).join('، '))}`, rv.length > 3 ? `و${rv.length - 3} غيرها` : '', 'quran');
  const f = L.fastDay(L.addDays(s, 1), st.settings.hijriAdj); if (f?.type === 'sunnah' && nowMin() >= 12 * 60 && !st.settings.hide.includes('quran')) row('moon', `بكرة ${f.name}`, '', 'quran');
  const d9 = L.nextHijri(s, 1, 9, st.settings.hijriAdj), rd = d9 ? L.diffDays(s, d9) : null; if (rd > 0 && rd <= 45 && !st.settings.hide.includes('quran')) row('moon', `رمضان بعد ${L.count(rd, 'يوم')}`, st.qada ? `باقي عليك قضاء ${L.count(st.qada, 'يوم')}` : 'بالحساب، والهلال يثبته', 'quran');
  const bk = st.meta.backup ? L.diffDays(st.meta.backup, s) : L.diffDays(st.meta.created, s); if (bk >= 7) row('download', 'احفظ نسخة احتياطية', st.meta.backup ? `آخر نسخة قبل ${L.count(bk, 'يوم')}` : 'ما حفظت نسخة إلى الآن', 'settings');
  return r.length ? sec('لا تنسَ', group(r)) : '';
}
const MOODS = [[1, 'تعبان'], [2, 'ضعيف'], [3, 'عادي'], [4, 'زين'], [5, 'ممتاز']];
export function todayView() {
  const st = S.st, s = curDay(), log = st.log[s] || {}, first = st.settings.weekFirst, hide = st.settings.hide;
  const hs = st.habits.filter((h) => L.habitShown(h, st.log, s, first)), left = hs.filter((h) => !L.habitDone(h, st.log, s)).length;
  const late = s === U.today() ? st.tasks.filter((t) => !t.done && t.date && t.date < s) : [], tk = st.tasks.filter((t) => t.date === s && !t.time);
  const sm = L.sleepMin(log.sleep), w = log.water || 0, ym = L.monthOf(s), mm = L.monthMoney(st, ym), spentDay = L.sum(st.tx.filter((t) => t.date === s && t.type === 'out').map((t) => t.amount));
  const lim = st.settings.limit, ll = L.limitLeft(lim, L.r3(mm.spent - (mm.cats['صدقة وزكاة'] || 0)), ym, U.today()), fd = L.fastDay(s, st.settings.hijriAdj);
  return `<div class="today">${sky(s)}${strip(s)}
  <div class="cols"><div>
  ${st.timer ? timerBanner() : ''}
  ${s !== U.today() ? `<div class="note">${ico('calendar')}<span>${s < U.today() ? 'تعدّل يوم سابق' : 'يوم قادم'}</span>${U.link('day', 'ارجع لليوم', `data-s="${U.today()}"`)}</div>` : ''}
  ${s === U.today() && s < st.meta.created ? `<div class="note">${ico('calendar')}<span>يبدأ الحساب ${L.fmtFull(st.meta.created)}<small>جهّز عاداتك ومواعيدك الحين، واللي تعلّمه قبله ما يدخل في النسبة.</small></span>${U.link('sStart', 'غيّر')}</div>` : ''}
  ${log.rest ? `<div class="note">${ico('palmtree')}<span>يوم راحة. سلاسلك محفوظة.</span>${U.link('rest', 'ألغِ الراحة')}</div>` : ''}
  ${remind(s)}
  ${plan(s)}
  ${sec('المهام', (late.length || tk.length ? `<div class="group">${late.map((t) => taskRow(t, true)).join('')}${tk.map((t) => taskRow(t)).join('')}</div>` : '') + add('addTask', 'مهمة جديدة', `data-s="${s}"`))}
  </div><div>
  ${sec('العادات', hs.length ? `<div class="group">${hs.map((h) => habitRow(h, s)).join('')}</div>` : (st.habits.length ? (s < st.meta.created ? `${U.empty(`عاداتك (${st.habits.filter((h) => !h.end).length}) تبدأ ${L.fmtDay(st.meta.created)}.`)}${U.link('day', 'شوف أول يوم', `data-s="${st.meta.created}"`)}` : U.empty('ما فيه عادات مجدولة في هذا اليوم.')) : add('go', 'اختر عاداتك', 'data-to="habits"')), hs.length ? `<span class="cnt">${left ? `باقي ${left}` : 'كلها تمت'}</span>` : '')}
  ${sec('يومك', group([
    `<button class="row" data-a="sleep">${ico('bed')}<span>النوم</span><b>${sm === null ? '<span class="ph">سجّل</span>' : L.fmtDur(sm)}</b>${ico('chevron-left', 'go')}</button>`,
    `<div class="row wrap">${ico('smile')}<span>المزاج</span>${U.seg('mood', MOODS, log.mood)}</div>`,
    hide.includes('health') ? '' : `<div class="row">${ico('droplet')}<span>الماء<small>${w} من ${L.count(st.settings.water, 'كوب')}</small></span><span class="pm"><button data-a="water" data-d="-1" aria-label="أنقص كوب" ${w ? '' : 'disabled'}>${ico('minus')}</button><button data-a="water" data-d="1" aria-label="زد كوب">${ico('plus')}</button></span></div>`,
    hide.includes('quran') || !fd || fd.type === 'no' ? '' : `<button class="row" data-a="fast" data-s="${s}" data-n="${esc(fd.name)}" aria-pressed="${!!st.fasts[s]}">${ico('moon')}<span>${esc(fd.name)}<small>${st.fasts[s] ? 'صايم' : 'اضغط إذا صايم'}</small></span><i class="tick ${st.fasts[s] ? 'on' : ''}">${ico('check')}</i></button>`,
    `<button class="row" data-a="dayNote">${ico('pen-line')}<span>كلمة عن يومك${log.note ? `<small class="clip">${esc(log.note)}</small>` : ''}</span>${ico('chevron-left', 'go')}</button>`,
    log.rest || s > U.today() || s < st.meta.created ? '' : `<button class="row" data-a="rest">${ico('palmtree')}<span>خذ يوم راحة<small>ما يقطع سلاسلك، استخدمت ${restUsed(ym)} من ${st.settings.restMax} هذا الشهر</small></span></button>`,
  ]))}
  ${sec('الفلوس', group([
    `<button class="row" data-a="go" data-to="money">${ico('wallet')}<span>صرفت اليوم<small>${lim ? (ll.left >= 0 ? `باقي ${U.omr(ll.left)} من حد الشهر${ll.perDay && ym === L.monthOf(U.today()) ? `، ${U.omr(ll.perDay)} لليوم` : ''}` : `تعديت حد الشهر بـ ${U.omr(-ll.left)}`) : `هذا الشهر ${U.omr(mm.spent)}`}</small></span><b>${U.omr(spentDay)}</b></button>`,
  ]) + add('addTx', 'سجّل مصروف', `data-s="${s}"`))}
  </div></div></div>`;
}
const restUsed = (ym) => L.monthDays(ym).filter((d) => S.st.log[d]?.rest).length;
const HOW = [[1, 'في وقتها'], [2, 'جماعة'], [3, 'قضاء'], [0, 'لا']];
function praySheet() {
  const s = curDay(), body = () => { const p = S.st.log[s]?.p || {}, sn = S.st.log[s]?.sunnah || 0; return `<div class="group">${L.PRAYERS.map(([k, l]) => `<div class="row wrap"><span>${l}</span>${U.seg('prayHow', HOW, p[k] || 0, `data-k="${k}"`)}</div>`).join('')}<div class="row"><span>ركعات السنن الرواتب<small>${sn} من 12</small></span><span class="pm"><button data-a="sunnah" data-d="-2" aria-label="أنقص ركعتين" ${sn ? '' : 'disabled'}>${ico('minus')}</button><button data-a="sunnah" data-d="2" aria-label="زد ركعتين" ${sn >= 12 ? 'disabled' : ''}>${ico('plus')}</button></span></div></div>${U.link('go', 'اضبط الأوقات على مسجدك', 'data-to="settings"')}`; };
  const d = U.sheet({ title: 'صلوات ' + L.fmtDay(s), body: body() });
  praySheet.redraw = () => { if (d.isConnected) d.querySelector('.body').innerHTML = body(); };
}
const setP = (k, v) => U.commit(() => { const d = S.day(curDay()); d.p ??= {}; if (v) d.p[k] = v; else delete d.p[k]; });
U.on({
  day: ({ s }) => { setDay(s); U.render(); }, week: ({ d }) => { setDay(L.addDays(curDay(), +d)); U.render(); },
  pray: ({ k }) => { if (curDay() > U.today()) return U.toast('هذا يوم قادم'); setP(k, S.st.log[curDay()]?.p?.[k] ? 0 : 1); },
  prayMore: praySheet, prayHow: ({ k, v }) => { setP(k, +v); praySheet.redraw(); },
  sunnah: ({ d }) => { U.commit(() => { const x = S.day(curDay()); x.sunnah = Math.max(0, Math.min(12, (x.sunnah || 0) + +d)); }); praySheet.redraw(); },
  mood: ({ v }) => U.commit(() => { const d = S.day(curDay()); d.mood = d.mood === +v ? undefined : +v; }),
  water: ({ d }) => U.commit(() => { const x = S.day(curDay()); x.water = Math.max(0, (x.water || 0) + +d); }),
  rest: () => { const s = curDay(), was = S.st.log[s]?.rest; if (!was && restUsed(L.monthOf(s)) >= S.st.settings.restMax) return U.toast('خلصت أيام الراحة لهذا الشهر'); U.commitUndo(was ? 'رجع يوم عادي' : 'يوم راحة', () => { const d = S.day(s); if (was) delete d.rest; else d.rest = true; }); },
  sleep: () => { const s = curDay(), v = S.st.log[s]?.sleep || {}; U.form({ title: 'نوم ليلة ' + L.fmtDay(s), v: { bed: v.bed, wake: v.wake }, fields: () => [{ k: 'bed', l: 'نمت الساعة', t: 'time', req: true }, { k: 'wake', l: 'قمت الساعة', t: 'time', req: true }], save: (x) => U.commit(() => { S.day(s).sleep = { bed: x.bed, wake: x.wake }; }), del: v.bed ? () => U.commitUndo('انحذف النوم', () => { delete S.day(s).sleep; }) : null }); },
  dayNote: () => { const s = curDay(); U.form({ title: L.fmtDay(s), v: { note: S.st.log[s]?.note, g: S.st.log[s]?.grat }, fields: () => [{ k: 'note', l: 'وش صار اليوم؟', t: 'note' }, { k: 'g', l: 'شي تحمد الله عليه', t: 'note' }], save: (x) => U.commit(() => { const d = S.day(s); d.note = x.note; d.grat = x.g; }) }); },
  fast: ({ s, n }) => U.commit((st) => { if (st.fasts[s]) delete st.fasts[s]; else st.fasts[s] = n; }),
  tlOpen: ({ src, id }) => ({ event: eventForm, job: jobForm, task: taskForm }[src])(S.st[src === 'event' ? 'events' : src + 's'].find((x) => x.id === id)),
  addEvent: () => { U.closeAll(); eventForm({ date: curDay() }); }, addTask: ({ s }) => { U.closeAll(); taskForm({ date: s || U.today() }); }, addTx: ({ s }) => { U.closeAll(); txForm({ date: s && s <= U.today() ? s : U.today() }); },
});

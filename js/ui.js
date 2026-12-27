// Small UI kit: markup helpers, actions, sheets, choice lists and forms.
import { ICONS } from './icons.js';
import * as S from './store.js';
import { fmtDay, addDays, DAYS1, ymd } from './logic.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ico = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.circle}</svg>`;
export const today = () => ymd(new Date());
export const num = (n, d = 0) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
export const omr = (n) => `<span class="omr"><bdi>${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</bdi><svg viewBox="0 0 741 415" role="img" aria-label="ريال"><use href="#omr"/></svg></span>`;
/** Whole amounts without the zeros, for tight places. */
export const omrS = (n) => `<span class="omr"><bdi>${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 })}</bdi><svg viewBox="0 0 741 415" role="img" aria-label="ريال"><use href="#omr"/></svg></span>`;
export const pct = (x) => (x === null || x === undefined ? 'لا يوجد' : `<bdi>${Math.round(x * 100)}%</bdi>`);
export const bar = (x, c = '', label = '') => `<div class="bar ${c}" role="progressbar" aria-valuenow="${Math.round(Math.min(1, x || 0) * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label || 'التقدم')}"><i style="width:${Math.max(0, Math.min(100, (x || 0) * 100))}%"></i></div>`;
export const ring = (x, size = 34, inner = '') => { const r = 15.5, c = 2 * Math.PI * r; return `<span class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${r}"/>${x > 0 ? `<circle class="v" cx="18" cy="18" r="${r}" stroke-dasharray="${c * Math.min(1, x)} ${c}"/>` : ''}</svg><b>${inner}</b></span>`; };
export const sec = (title, body, act = '') => `<section class="sec"><header><h2>${title}</h2>${act}</header>${body}</section>`;
export const group = (rows) => { const r = Array.isArray(rows) ? rows.filter(Boolean).join('') : rows; return r ? `<div class="group">${r}</div>` : ''; };
export const add = (a, label, attrs = '') => `<button class="addrow" data-a="${a}" ${attrs}>${ico('plus')}<span>${label}</span></button>`;
export const link = (a, label, attrs = '') => `<button class="lnk" data-a="${a}" ${attrs}>${label}</button>`;
export const empty = (t) => `<p class="empty">${t}</p>`;
export const tick = (on, a, attrs = '', c = '') => `<button class="tick ${on ? 'on' : ''} ${c}" data-a="${a}" ${attrs} aria-pressed="${!!on}">${ico('check')}</button>`;
export const seg = (a, opts, v, attrs = '') => `<div class="seg" role="group">${opts.map(([k, l]) => `<button data-a="${a}" data-v="${esc(k)}" ${attrs} aria-pressed="${String(k) === String(v)}">${l}</button>`).join('')}</div>`;
export const head = (title, sub = '', back = true, act = '') => `<header class="top">${back ? `<button class="back" data-a="back" aria-label="رجوع">${ico('chevron-right')}</button>` : ''}<div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${act}</header>`;
export const stepper = (a, label, attrs = '') => `<div class="stepper"><button data-a="${a}" data-d="-1" ${attrs} aria-label="السابق">${ico('chevron-right')}</button><b>${label}</b><button data-a="${a}" data-d="1" ${attrs} aria-label="التالي">${ico('chevron-left')}</button></div>`;

/* ---------- actions and rendering ---------- */
const ACT = {};
export const on = (o) => Object.assign(ACT, o);
let renderFn = () => {};
export const setRender = (f) => { renderFn = f; };
export const render = () => renderFn();
export function commit(fn) { const t = document.getElementById('toast'); if (t.querySelector('button')) t.classList.remove('show'); /* a later change must not be lost by an old undo */ fn(S.st); S.save(); render(); }
/** Change that can be undone from the toast. */
export function commitUndo(msg, fn) { const b = S.snapshot(); fn(S.st); S.save(); render(); toast(msg, () => { S.restore(b); render(); }); }
export const removeFrom = (key, id, msg = 'انحذف') => commitUndo(msg, (s) => { s[key] = s[key].filter((x) => x.id !== id); });
export const upsert = (key, v, extra = {}) => commit((s) => { const i = s[key].findIndex((x) => x.id === v.id); if (i >= 0) s[key][i] = { ...s[key][i], ...v }; else s[key].push({ id: S.uid(), ...extra, ...v }); });

let toastT;
export function toast(msg, undo) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>تراجع</button>' : ''}`;
  t.classList.add('show'); clearTimeout(toastT);
  if (undo) t.querySelector('button').onclick = () => { undo(); t.classList.remove('show'); };
  toastT = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 2600);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return;
  const f = ACT[el.dataset.a];
  if (f) { e.preventDefault(); f(el.dataset, el, e); }
});
document.addEventListener('change', (e) => { const el = e.target.closest('[data-ch]'); if (el) ACT[el.dataset.ch]?.(el.dataset, el, e); });

/* ---------- sheets (stacked) ---------- */
const stack = [];
export function sheet({ title, body, foot = '', cls = '', onClose, action = '' }) {
  const d = document.createElement('div');
  d.className = 'sheet ' + cls;
  d.innerHTML = `<div class="scrim" data-a="close"></div><div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><header><button class="lnk" data-a="close">إغلاق</button><h2>${esc(title)}</h2><span class="act">${action}</span></header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  document.getElementById('sheets').append(d);
  const prev = document.activeElement;
  stack.push({ d, onClose, prev });
  document.documentElement.classList.add('locked');
  void d.offsetHeight; d.classList.add('in'); d.querySelector('.panel').focus({ preventScroll: true }); // the reading of the height starts the slide
  return d;
}
export function closeSheet() {
  const s = stack.pop(); if (!s) return;
  s.d.classList.remove('in'); s.d.inert = true; setTimeout(() => s.d.remove(), 240);
  if (!stack.length) document.documentElement.classList.remove('locked');
  s.onClose?.(); s.prev?.isConnected && s.prev.focus?.({ preventScroll: true });
}
export const closeAll = () => { while (stack.length) closeSheet(); };
on({ close: () => closeSheet() });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

/** Choice list. opts: ['x'] or [{v,l,s,i}]. other: allow free typing. */
export function pick({ title, opts, v, other = true, type = 'text', multi = false, unit = '', cb, grid = false }) {
  const list = opts.map((o) => (typeof o === 'object' ? o : { v: o, l: o }));
  let sel = new Set(multi ? v || [] : []);
  const item = (o) => { const isOn = multi ? sel.has(o.v) : String(o.v) === String(v); return `<button class="opt" data-k="${list.indexOf(o)}" aria-pressed="${isOn}">${o.i ? ico(o.i) : ''}<span>${esc(o.l)}${o.s ? `<small>${esc(o.s)}</small>` : ''}</span>${isOn ? ico('check', 'ok') : ''}</button>`; };
  const mode = type === 'number' ? 'decimal' : 'text';
  const free = other ? `<form class="other"><label for="oth">${list.length ? 'أخرى، اكتب بنفسك' : 'اكتب هنا'}</label><div><input id="oth" type="text" inputmode="${mode}" autocomplete="off" enterkeyhint="done" value="${v !== undefined && v !== null && !multi && !list.some((o) => String(o.v) === String(v)) ? esc(v) : ''}">${unit ? `<span>${esc(unit)}</span>` : ''}<button type="submit">تم</button></div><p class="err" hidden>اكتب رقم صحيح</p></form>` : '';
  const d = sheet({ title, cls: 'pick' + (grid ? ' gridpick' : ''), body: `${list.length > 12 && !grid ? `<input class="find" type="search" placeholder="ابحث" aria-label="ابحث في الخيارات">` : ''}<div class="opts ${type === 'number' ? 'chips' : ''}">${list.map(item).join('')}</div>${free}`, action: multi ? '<button class="lnk strong" data-done>تم</button>' : '' });
  const done = (x) => { closeSheet(); cb(x); };
  const wire = () => d.querySelectorAll('.opt').forEach((b) => { b.onclick = () => { const o = list[+b.dataset.k]; if (!multi) return done(o.v); sel.has(o.v) ? sel.delete(o.v) : sel.add(o.v); b.outerHTML = item(o); wire(); }; });
  wire();
  const f = d.querySelector('.find');
  if (f) f.oninput = () => d.querySelectorAll('.opt').forEach((b) => { b.hidden = !list[+b.dataset.k].l.includes(f.value.trim()); });
  if (multi) d.querySelector('[data-done]').onclick = () => done([...sel]);
  const form = d.querySelector('form.other');
  if (form) {
    form.onsubmit = (e) => { e.preventDefault(); let x = form.querySelector('input').value.trim(); if (!x) return; if (type === 'number') { x = parseNum(x); if (x === null) { form.querySelector('.err').hidden = false; return; } } if (multi) { list.push({ v: x, l: x }); sel.add(x); return done([...sel]); } done(x); };
    if (!list.length) setTimeout(() => form.querySelector('input').focus(), 60);
  }
}
/** Accepts Arabic-Indic digits and either decimal mark. */
export function parseNum(x) {
  const s = String(x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٫]/g, '.').replace(/[٬,\s]/g, '');
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : null;
}

/* ---------- forms: every field is a named row ---------- */
let F = null;
/** fields(v) returns [{k,l,t,opts,other,req,unit,hint}] where t: pick|multi|num|date|time|days|seg|toggle|note|icon */
export function form({ title, v = {}, fields, save, del, saveLabel = 'حفظ' }) {
  F = { title, v: { ...v }, fields, save, del, saveLabel, err: null, up: F };
  F.d = sheet({ title, body: '', cls: 'formsheet', foot: ' ', onClose: () => { F = F?.up || null; } });
  drawForm();
}
const show = (f, x) => {
  if (x === undefined || x === null || x === '' || (Array.isArray(x) && !x.length)) return `<span class="ph">${f.ph || 'اختر'}</span>`;
  if (f.t === 'date') return esc(x === today() ? 'اليوم' : x === addDays(today(), 1) ? 'بكرة' : fmtDay(x) + (x.slice(0, 4) !== today().slice(0, 4) ? ' ' + x.slice(0, 4) : ''));
  if (f.t === 'num') return `<bdi>${esc(num(x, 3))}</bdi>${f.unit ? ' ' + esc(f.unit) : ''}`;
  if (f.t === 'icon') return ico(x);
  if (Array.isArray(x)) return esc(x.join('، '));
  const o = (f.opts || []).find?.((y) => typeof y === 'object' && String(y.v) === String(x));
  return esc(o ? o.l : x);
};
function drawForm() {
  const { d, v } = F, fs = F.fields(v).filter(Boolean);
  F.fs = fs;
  const y = d.querySelector('.body').scrollTop;
  d.querySelector('.body').innerHTML = `<div class="group fields">${fs.map((f, i) => {
    const bad = F.err === f.k ? ' bad' : '';
    if (f.t === 'note') return `<div class="fld col${bad}"><label for="f${i}">${f.l}</label><textarea id="f${i}" data-ch="fNote" data-i="${i}" rows="3">${esc(v[f.k])}</textarea></div>`;
    if (f.t === 'days') return `<div class="fld col${bad}"><span>${f.l}</span><div class="days">${DAYS1.map((n, k) => `<button data-a="fDay" data-i="${i}" data-v="${k}" aria-pressed="${(v[f.k] || []).includes(k)}">${n}</button>`).join('')}</div></div>`;
    if (f.t === 'seg') return `<div class="fld col${bad}"><span>${f.l}</span>${seg('fSeg', f.opts, v[f.k], `data-i="${i}"`)}</div>`;
    if (f.t === 'toggle') return `<button class="fld" role="switch" aria-checked="${!!v[f.k]}" data-a="fTog" data-i="${i}"><span>${f.l}${f.hint ? `<small>${f.hint}</small>` : ''}</span><i class="sw"></i></button>`;
    if (f.t === 'date' || f.t === 'time') return `<div class="fld${bad}"><span>${f.l}</span><b>${show(f, v[f.k])}</b><input class="over" type="${f.t}" aria-label="${esc(f.l)}" data-ch="fDate" data-i="${i}" value="${esc(v[f.k] || '')}">${v[f.k] && !f.req ? `<button class="clr" data-a="fClr" data-i="${i}" aria-label="امسح ${esc(f.l)}">${ico('x')}</button>` : ''}</div>`;
    return `<button class="fld${bad}" data-a="fPick" data-i="${i}"><span>${f.l}${f.hint ? `<small>${f.hint}</small>` : ''}</span><b>${show(f, v[f.k])}</b>${ico('chevron-left', 'go')}</button>`;
  }).join('')}</div>${F.err ? `<p class="err" role="alert">ناقص: ${esc(fs.find((f) => f.k === F.err)?.l || '')}</p>` : ''}${F.del ? `<button class="danger" data-a="fDel">${ico('trash-2')}احذف</button>` : ''}`;
  d.querySelector('.body').scrollTop = y;
  d.querySelector('footer').innerHTML = `<button class="cta" data-a="fSave">${F.saveLabel}</button>`;
}
const setF = (k, x) => { F.v[k] = x; if (F.err === k) F.err = null; drawForm(); };
on({
  fPick: ({ i }) => {
    const f = F.fs[+i];
    if (f.t === 'icon') return pick({ title: f.l, opts: f.opts.map((n) => ({ v: n, l: '', i: n })), v: F.v[f.k], other: false, grid: true, cb: (x) => setF(f.k, x) });
    pick({ title: f.l, opts: typeof f.opts === 'function' ? f.opts() : f.opts || [], v: F.v[f.k], other: f.other !== false, type: f.t === 'num' ? 'number' : 'text', unit: f.unit, multi: f.t === 'multi', cb: (x) => { setF(f.k, x); f.after?.(F.v, x); drawForm(); } });
  },
  fDay: ({ i, v }) => { const f = F.fs[+i], a = new Set(F.v[f.k] || []); a.has(+v) ? a.delete(+v) : a.add(+v); setF(f.k, [...a].sort()); },
  fSeg: ({ i, v }) => { const f = F.fs[+i], o = f.opts.find((x) => String(x[0]) === v); setF(f.k, o[0]); },
  fTog: ({ i }) => { const f = F.fs[+i]; setF(f.k, !F.v[f.k]); },
  fClr: ({ i }) => setF(F.fs[+i].k, null),
  fDate: ({ i }, el) => setF(F.fs[+i].k, el.value || null),
  fNote: ({ i }, el) => { F.v[F.fs[+i].k] = el.value.trim(); },
  fSave: () => {
    F.d.querySelectorAll('textarea').forEach((t) => { F.v[F.fs[+t.dataset.i].k] = t.value.trim(); });
    const miss = F.fs.find((f) => f.req && (F.v[f.k] === undefined || F.v[f.k] === null || F.v[f.k] === '' || (Array.isArray(F.v[f.k]) && !F.v[f.k].length)));
    if (miss) { F.err = miss.k; return drawForm(); }
    const { save, v } = F; closeSheet(); save(v);
  },
  fDel: () => { const { del } = F; closeSheet(); del(); },
});
/* Desktop browsers open the native date list only from its small icon. */
document.addEventListener('click', (e) => { if (e.target.matches?.('input.over')) { try { e.target.showPicker?.(); } catch {} } });
/** Past values of a field, most used first, then the presets. */
export function history(list, key, presets = [], max = 30) {
  const c = new Map(); for (const x of list) if (x[key]) c.set(x[key], (c.get(x[key]) || 0) + 1);
  return [...new Set([...[...c].sort((a, b) => b[1] - a[1]).map((x) => x[0]), ...presets])].slice(0, max);
}
/** Send a file to the share sheet on the phone, or download it on a computer. */
export async function giveFile(name, text, type) {
  const file = new File([text], name, { type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}

// Life world: calendar (day/week/month/year), tasks, habits, routines, countdowns, conflicts, free time.
import { $, $$, esc, uid, today, addDays, parseD, ymd, daysUntil, hm2m, m2hm, L, fmtD, dayName, ic, WORLDS, wName, S, save, logAct, toast, modal, formBox, confirmBox, bindActions } from './core.js';

export function occursOn(e, d) {
  if (e.date === d) return true;
  if (!e.repeat || d < e.date || (e.until && d > e.until) || (e.skip || []).includes(d)) return false;
  const a = parseD(e.date), b = parseD(d), wd = b.getDay();
  if (e.repeat === 'daily') return true;
  if (e.repeat === 'weekdays') return wd <= 4;
  if (e.repeat === 'weekly') return a.getDay() === wd;
  if (e.repeat === 'monthly') return a.getDate() === b.getDate();
  if (e.repeat === 'yearly') return a.getDate() === b.getDate() && a.getMonth() === b.getMonth();
  return false;
}
export const eventsOn = d => S.events.filter(e => occursOn(e, d)).map(e => ({ ...e, on: d })).sort((a, b) => a.start.localeCompare(b.start));
export function freeSlots(d, from = 7 * 60, to = 22 * 60) {
  const busy = eventsOn(d).map(e => [hm2m(e.start), hm2m(e.end)]).sort((a, b) => a[0] - b[0]); const out = []; let cur = from;
  for (const [s, e] of busy) { if (s > cur + 29) out.push({ from: m2hm(cur), to: m2hm(Math.min(s, to)) }); cur = Math.max(cur, e); }
  if (to > cur + 29) out.push({ from: m2hm(cur), to: m2hm(to) }); return out;
}
export function conflicts(d) { const ev = eventsOn(d), out = []; for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length; j++) if (hm2m(ev[j].start) < hm2m(ev[i].end)) out.push([ev[i], ev[j]]); return out; }

const COLORS = ['#a9d1ff', '#c9b8ff', '#ffc2dc', '#bfe8d9', '#ffd9b8', '#ffe3a3', '#d8c6ff', '#ffb3c7'];
export async function eventForm(ev = {}, onDone) {
  const isNew = !ev.id;
  const r = await formBox(isNew ? L('אירוע חדש', 'New event') : L('עריכת אירוע', 'Edit event'), [
    { k: 'title', label: L('כותרת', 'Title'), full: true }, { k: 'date', label: L('תאריך', 'Date'), type: 'date', value: today() },
    { k: 'start', label: L('התחלה', 'Start'), type: 'time', value: '16:00' }, { k: 'end', label: L('סיום', 'End'), type: 'time', value: '17:00' },
    { k: 'world', label: L('עולם', 'World'), type: 'select', options: WORLDS.slice(0, 13).map(w => [w.id, wName(w)]), value: 'life' },
    { k: 'repeat', label: L('חזרה', 'Repeat'), type: 'select', options: [['', L('ללא', 'None')], ['daily', L('כל יום', 'Daily')], ['weekdays', L('ימי לימודים (א-ה)', 'School days')], ['weekly', L('כל שבוע', 'Weekly')], ['monthly', L('כל חודש', 'Monthly')], ['yearly', L('כל שנה', 'Yearly')]] },
    { k: 'color', label: L('צבע', 'Colour'), type: 'color' }, { k: 'place', label: L('מקום', 'Place') },
    { k: 'travel', label: L('דקות נסיעה', 'Travel minutes'), type: 'number' }, { k: 'cost', label: L('עלות ₪', 'Cost ₪'), type: 'number' },
    { k: 'pack', label: L('מה לארוז (מופרד בפסיק)', 'What to pack (comma separated)'), full: true }, { k: 'notes', label: L('הערות', 'Notes'), type: 'textarea' },
  ], { ...ev, color: ev.color || WORLDS.find(w => w.id === ev.world)?.c || COLORS[1] }, { del: !isNew });
  if (!r) return;
  if (r === '__delete') {
    if (ev.repeat && ev.on && ev.on !== ev.date && await confirmBox(L('למחוק רק את המופע הזה?', 'Delete only this occurrence?'), L('רק את זה', 'Only this'))) { const o = S.events.find(x => x.id === ev.id); (o.skip ??= []).push(ev.on); }
    else S.events = S.events.filter(x => x.id !== ev.id);
    save('events'); onDone?.(); return;
  }
  if (!r.title) return toast(L('צריך כותרת', 'Title needed'));
  if (hm2m(r.end) <= hm2m(r.start)) r.end = m2hm(hm2m(r.start) + 60);
  if (isNew) { const e = { id: uid(), ...r }; S.events.push(e); logAct('event', L('אירוע חדש: ', 'New event: ') + r.title, 'life'); }
  else Object.assign(S.events.find(x => x.id === ev.id), r);
  save('events');
  const c = conflicts(r.date); if (c.length) toast(L('שימו לב: יש חפיפה עם ', 'Heads up: overlaps with ') + c[0].map(e => e.title).join(' / '));
  onDone?.();
}

let view = 'month', cur = today(), tab = 'cal';
export function lifeView(main, ctx) {
  const draw = () => { main.querySelector('#lifebody')?.remove(); main.insertAdjacentHTML('beforeend', `<div id="lifebody">${body()}</div>`); wire(); };
  const tabs = [['cal', L('יומן', 'Calendar')], ['tasks', L('משימות', 'Tasks')], ['habits', L('הרגלים', 'Habits')], ['routine', L('שגרות', 'Routines')], ['plan', L('תכנון חכם', 'Smart planning')], ['lists', L('רשימות אריזה', 'Packing lists')]];
  const body = () => `<div class="tabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-a="tab" data-id="${k}">${l}</button>`).join('')}</div>` + ({ cal, tasks, habits, routine, plan, lists }[tab])();
  function cal() {
    const d0 = parseD(cur);
    const head = `<div class="row" style="margin-bottom:12px"><button class="ib" data-a="prev" aria-label="${L('הקודם', 'Previous')}">${ic(S.profile.lang === 'en' ? 'left' : 'right')}</button><button class="btn s" data-a="today">${L('היום', 'Today')}</button><button class="ib" data-a="next" aria-label="${L('הבא', 'Next')}">${ic(S.profile.lang === 'en' ? 'right' : 'left')}</button>
      <b style="margin-inline:8px">${view === 'year' ? d0.getFullYear() : d0.toLocaleDateString(S.profile.lang === 'en' ? 'en' : 'he', { month: 'long', year: 'numeric', ...(view === 'day' ? { day: 'numeric' } : {}) })}</b><span class="sp"></span>
      <div class="tabs" style="margin:0">${[['day', L('יום', 'Day')], ['week', L('שבוע', 'Week')], ['month', L('חודש', 'Month')], ['year', L('שנה', 'Year')]].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-a="view" data-id="${k}">${l}</button>`).join('')}</div>
      <button class="btn p s" data-a="add">${ic('plus')}${L('אירוע', 'Event')}</button></div>`;
    if (view === 'month') {
      const first = new Date(d0.getFullYear(), d0.getMonth(), 1); const start = addDays(ymd(first), -first.getDay());
      const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
      return head + `<div class="cal">${Array.from({ length: 7 }, (_, i) => `<div class="h">${dayName(i)}</div>`).join('')}${cells.map(c => { const ev = eventsOn(c); return `<div class="d ${parseD(c).getMonth() !== d0.getMonth() ? 'o' : ''} ${c === today() ? 't' : ''}" data-a="day" data-id="${c}" data-drop="${c}"><b>${parseD(c).getDate()}</b>${ev.slice(0, 3).map(e => `<div class="ev" draggable="true" data-ev="${e.id}" style="--c:${e.color}">${esc(e.start)} ${esc(e.title)}</div>`).join('')}${ev.length > 3 ? `<span class="small muted">+${ev.length - 3}</span>` : ''}</div>`; }).join('')}</div><p class="small muted" style="margin-top:8px">${L('גררו אירוע ליום אחר כדי להזיז אותו. הקישו על יום כדי לראות אותו.', 'Drag an event to another day to move it. Tap a day to open it.')}</p>`;
    }
    if (view === 'week') {
      const s = addDays(cur, -d0.getDay()); const days = Array.from({ length: 7 }, (_, i) => addDays(s, i)); const H0 = 7, H1 = 22;
      return head + `<div class="scroll"><div class="week" style="min-width:640px"><div></div>${days.map(dd => `<div class="h" style="text-align:center;${dd === today() ? 'color:var(--acc);font-weight:700' : ''}">${dayName(parseD(dd).getDay())} ${parseD(dd).getDate()}</div>`).join('')}
        <div>${Array.from({ length: H1 - H0 }, (_, i) => `<div class="hr">${H0 + i}:00</div>`).join('')}</div>
        ${days.map(dd => `<div class="col" data-wcol="${dd}">${Array.from({ length: H1 - H0 }, (_, i) => `<div class="slot" data-a="slot" data-id="${dd}|${H0 + i}"></div>`).join('')}${eventsOn(dd).map(e => { const t = (hm2m(e.start) - H0 * 60) / 60 * 44, h = Math.max(20, (hm2m(e.end) - hm2m(e.start)) / 60 * 44); return `<div class="evb" style="top:${t}px;height:${h}px;--c:${e.color}" data-a="edit" data-id="${e.id}|${dd}">${esc(e.title)}<br>${e.start}</div>`; }).join('')}</div>`).join('')}</div></div>`;
    }
    if (view === 'year') {
      const y = d0.getFullYear();
      return head + `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${Array.from({ length: 12 }, (_, m) => { const f = new Date(y, m, 1), st = addDays(ymd(f), -f.getDay()); return `<div class="card" style="padding:12px"><b class="small">${f.toLocaleDateString(S.profile.lang === 'en' ? 'en' : 'he', { month: 'long' })}</b><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-top:6px;font-size:11px;text-align:center">${Array.from({ length: 42 }, (_, i) => { const c = addDays(st, i), dd = parseD(c); const n = dd.getMonth() === m ? eventsOn(c).filter(e => !e.repeat || e.repeat === 'yearly').length : 0; return `<span data-a="day" data-id="${c}" style="cursor:pointer;padding:2px 0;border-radius:6px;${dd.getMonth() !== m ? 'opacity:0' : ''};${n ? 'background:var(--a2);color:#2a2540' : ''};${c === today() ? 'outline:1px solid var(--acc)' : ''}">${dd.getDate()}</span>`; }).join('')}</div></div>`; }).join('')}</div>`;
    }
    // day
    const ev = eventsOn(cur), tk = S.tasks.filter(t => t.due === cur), cf = conflicts(cur), fr = freeSlots(cur);
    return head + `<div class="grid"><div class="card"><h3>${ic('life')}${fmtD(cur)}</h3>${ev.map(e => `<div class="li" data-a="edit" data-id="${e.id}|${cur}" style="cursor:pointer"><span class="dot" style="--c:${e.color}"></span><span class="t">${esc(e.title)}${e.place ? `<br><span class="small muted">${esc(e.place)}</span>` : ''}</span><span class="muted">${e.start}–${e.end}</span></div>`).join('') || `<div class="empty">${L('אין אירועים', 'No events')}</div>`}
      ${cf.length ? `<p class="small" style="color:#c62d5b;margin-top:8px">${L('חפיפה', 'Conflict')}: ${cf.map(c => c.map(e => esc(e.title)).join(' ↔ ')).join(', ')}</p>` : ''}</div>
      <div class="card"><h3>${ic('clock')}${L('זמן פנוי', 'Free time')}</h3>${fr.map(f => `<div class="li"><span class="t">${f.from}–${f.to}</span><button class="btn s" data-a="slot" data-id="${cur}|${f.from.split(':')[0]}">${ic('plus')}</button></div>`).join('')}</div>
      <div class="card"><h3>${ic('check')}${L('משימות ליום', 'Tasks')}</h3>${tk.map(taskRow).join('') || `<div class="empty">${L('אין משימות', 'No tasks')}</div>`}</div></div>`;
  }
  const taskRow = t => `<div class="li ${t.done ? 'done' : ''}"><button class="chk ${t.done ? 'on' : ''}" data-a="tdone" data-id="${t.id}">${t.done ? ic('check') : ''}</button><span class="t">${esc(t.title)}${t.time ? ` · ${t.time}` : ''}<br><span class="small muted">${fmtD(t.due)}${t.subs?.length ? ` · ${t.subs.filter(s => s.done).length}/${t.subs.length}` : ''}</span>${(t.subs || []).map((s, i) => `<div class="row small" style="margin-top:4px"><button class="chk ${s.done ? 'on' : ''}" style="width:18px;height:18px" data-a="sub" data-id="${t.id}|${i}">${s.done ? ic('check') : ''}</button>${esc(s.t)}</div>`).join('')}</span><button class="ib" data-a="tedit" data-id="${t.id}" aria-label="${L('עריכה', 'Edit')}">${ic('edit')}</button></div>`;
  function tasks() {
    const open = S.tasks.filter(t => !t.done).sort((a, b) => (a.due || '').localeCompare(b.due || '')), done = S.tasks.filter(t => t.done).slice(-10);
    return `<div class="grid"><div class="card"><h3>${ic('check')}${L('לעשות', 'To do')}<span class="sp"></span><button class="btn s p" data-a="tadd">${ic('plus')}${L('משימה', 'Task')}</button></h3>${open.map(taskRow).join('') || `<div class="empty">${L('הכול בוצע!', 'All done!')}</div>`}</div><div class="card"><h3>${L('בוצע לאחרונה', 'Recently done')}</h3>${done.map(taskRow).join('') || `<div class="empty">—</div>`}</div></div>`;
  }
  function habits() {
    const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
    return `<div class="card"><h3>${ic('check')}${L('מעקב הרגלים – 14 יום', 'Habit tracker – 14 days')}<span class="sp"></span><button class="btn s p" data-a="hadd">${ic('plus')}${L('הרגל', 'Habit')}</button></h3><div class="scroll"><table><tr><th></th>${days.map(dd => `<th class="small" style="text-align:center">${parseD(dd).getDate()}</th>`).join('')}<th></th></tr>${S.habits.map(h => `<tr><td>${esc(h.name)}</td>${days.map(dd => `<td style="text-align:center"><button class="chk ${h.log[dd] ? 'on' : ''}" style="width:22px;height:22px" data-a="hlog" data-id="${h.id}|${dd}">${h.log[dd] ? ic('check') : ''}</button></td>`).join('')}<td><button class="ib" data-a="hdel" data-id="${h.id}">${ic('trash')}</button></td></tr>`).join('')}</table></div></div>`;
  }
  function routine() {
    const R = S.w.life?.routines || { morning: ['לקום ולשתות מים', 'להתלבש', 'לבדוק את התיק', 'ארוחת בוקר'], evening: ['להכין תיק למחר', 'לבחור בגדים למחר', 'מסכים כבויים 22:30', 'לקרוא קצת'] };
    const st = S.w.life?.routineLog?.[today()] || {};
    return `<div class="grid">${[['morning', L('שגרת בוקר', 'Morning routine'), 'sun'], ['evening', L('שגרת ערב', 'Evening routine'), 'moon']].map(([k, t, i]) => `<div class="card"><h3>${ic(i)}${t}<span class="sp"></span><button class="btn s" data-a="redit" data-id="${k}">${ic('edit')}</button></h3>${R[k].map((x, j) => `<div class="li ${st[k + j] ? 'done' : ''}"><button class="chk ${st[k + j] ? 'on' : ''}" data-a="rchk" data-id="${k}|${j}">${st[k + j] ? ic('check') : ''}</button><span class="t">${esc(x)}</span></div>`).join('')}<div class="bar" style="margin-top:10px"><i style="width:${R[k].filter((_, j) => st[k + j]).length / Math.max(1, R[k].length) * 100}%"></i></div></div>`).join('')}</div>`;
  }
  function plan() {
    const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i));
    const openTasks = S.tasks.filter(t => !t.done && !t.time);
    const sugg = []; let k = 0;
    for (const dd of week) for (const f of freeSlots(dd, 15 * 60, 21 * 60)) { if (k >= openTasks.length) break; if (hm2m(f.to) - hm2m(f.from) >= 45) { sugg.push({ t: openTasks[k++], d: dd, at: f.from }); } }
    const cf = week.flatMap(dd => conflicts(dd).map(c => [dd, c]));
    return `<div class="grid"><div class="card"><h3>${ic('wand')}${L('הצעות שיבוץ אוטומטי', 'Auto-scheduling suggestions')}</h3>${sugg.map((s, i) => `<div class="li"><span class="t">${esc(s.t.title)}<br><span class="small muted">${fmtD(s.d)} ${s.at}</span></span><button class="btn s" data-a="sched" data-id="${s.t.id}|${s.d}|${s.at}">${L('שבצי', 'Schedule')}</button></div>`).join('') || `<div class="empty">${L('אין משימות לשיבוץ', 'Nothing to schedule')}</div>`}</div>
    <div class="card"><h3>${ic('flag')}${L('התנגשויות השבוע', 'Conflicts this week')}</h3>${cf.map(([dd, c]) => `<div class="li"><span class="t small">${fmtD(dd)}: ${esc(c[0].title)} ↔ ${esc(c[1].title)}</span><button class="btn s" data-a="edit" data-id="${c[1].id}|${dd}">${L('תיקון', 'Fix')}</button></div>`).join('') || `<div class="empty">${L('אין התנגשויות', 'No conflicts')}</div>`}</div>
    <div class="card"><h3>${ic('clock')}${L('זמן פנוי השבוע', 'Free time this week')}</h3>${week.map(dd => { const f = freeSlots(dd, 14 * 60, 21 * 60); const mins = f.reduce((a, x) => a + hm2m(x.to) - hm2m(x.from), 0); return `<div class="li"><span class="t">${fmtD(dd)}</span><div class="bar" style="width:40%"><i style="width:${mins / 420 * 100}%"></i></div><span class="small muted">${Math.round(mins / 60 * 10) / 10}h</span></div>`; }).join('')}<p class="small muted">${L('אחרי 14:00 ועד 21:00', 'Between 14:00 and 21:00')}</p></div>
    <div class="card"><h3>${ic('gift')}${L('ימי הולדת קרובים', 'Upcoming birthdays')}</h3>${S.friends.filter(f => f.bday).map(f => { const n = nb(f.bday); return [n, f]; }).sort((a, b) => a[0].localeCompare(b[0])).map(([n, f]) => `<div class="li"><span class="t">${esc(f.name)}</span><span class="tag">${fmtD(n)} · ${daysUntil(n)} ${L('ימים', 'days')}</span></div>`).join('') || `<div class="empty">—</div>`}</div></div>`;
  }
  const nb = b => { const t = today(); let s = t.slice(0, 4) + b.slice(4); if (s < t) s = (+t.slice(0, 4) + 1) + b.slice(4); return s; };
  function lists() {
    const P = S.w.life?.packing || [{ id: 'pk1', title: 'טיול שנתי', items: [{ t: 'כובע', done: false }, { t: 'בקבוק מים', done: true }, { t: 'קרם הגנה', done: false }] }];
    return `<div class="row" style="margin-bottom:12px"><button class="btn p s" data-a="padd">${ic('plus')}${L('רשימה חדשה', 'New list')}</button></div><div class="grid">${P.map(p => `<div class="card"><h3>${ic('bag')}${esc(p.title)}<span class="sp"></span><button class="ib" data-a="pdel" data-id="${p.id}">${ic('trash')}</button></h3>${p.items.map((x, i) => `<div class="li ${x.done ? 'done' : ''}"><button class="chk ${x.done ? 'on' : ''}" data-a="pchk" data-id="${p.id}|${i}">${x.done ? ic('check') : ''}</button><span class="t">${esc(x.t)}</span></div>`).join('')}<form class="row" data-padd="${p.id}" style="margin-top:8px"><input type="text" placeholder="${L('פריט חדש', 'New item')}" style="flex:1"><button class="btn s">${ic('plus')}</button></form></div>`).join('')}</div>`;
  }
  const life = () => (S.w.life ??= {});
  function wire() {
    const root = $('#lifebody');
    bindActions(root, {
      tab: id => { tab = id; draw(); }, view: id => { view = id; draw(); }, today: () => { cur = today(); draw(); },
      prev: () => { cur = view === 'month' ? ymd(new Date(parseD(cur).getFullYear(), parseD(cur).getMonth() - 1, 1)) : view === 'year' ? addDays(cur, -365) : addDays(cur, view === 'week' ? -7 : -1); draw(); },
      next: () => { cur = view === 'month' ? ymd(new Date(parseD(cur).getFullYear(), parseD(cur).getMonth() + 1, 1)) : view === 'year' ? addDays(cur, 365) : addDays(cur, view === 'week' ? 7 : 1); draw(); },
      add: () => eventForm({ date: cur }, draw),
      day: (id, el, e) => { const evEl = e.target.closest('[data-ev]'); if (evEl) { const ev = S.events.find(x => x.id === evEl.dataset.ev); return eventForm({ ...ev, on: id }, draw); } cur = id; view = 'day'; draw(); },
      edit: id => { const [eid, on] = id.split('|'); const ev = S.events.find(x => x.id === eid); if (ev) eventForm({ ...ev, on }, draw); },
      slot: id => { const [dd, h] = id.split('|'); eventForm({ date: dd, start: `${String(h).padStart(2, '0')}:00`, end: `${String(+h + 1).padStart(2, '0')}:00` }, draw); },
      tdone: id => { const t = S.tasks.find(x => x.id === id); t.done = !t.done; if (t.done) logAct('task', L('משימה: ', 'Task: ') + t.title, 'life'); save('tasks'); draw(); },
      sub: id => { const [tid, i] = id.split('|'); const t = S.tasks.find(x => x.id === tid); t.subs[i].done = !t.subs[i].done; save('tasks'); draw(); },
      tadd: () => taskForm(), tedit: id => taskForm(S.tasks.find(x => x.id === id)),
      hadd: async () => { const r = await formBox(L('הרגל חדש', 'New habit'), [{ k: 'name', label: L('שם', 'Name') }]); if (r?.name) { S.habits.push({ id: uid(), name: r.name, log: {} }); save('habits'); draw(); } },
      hlog: id => { const [hid, dd] = id.split('|'); const h = S.habits.find(x => x.id === hid); h.log[dd] ? delete h.log[dd] : (h.log[dd] = true); save('habits'); draw(); },
      hdel: async id => { if (await confirmBox(L('למחוק את ההרגל?', 'Delete habit?'))) { S.habits = S.habits.filter(h => h.id !== id); save('habits'); draw(); } },
      rchk: id => { const [k, j] = id.split('|'); const lg = (life().routineLog ??= {}); const st = (lg[today()] ??= {}); st[k + j] = !st[k + j]; save('w'); draw(); },
      redit: async k => { const R = life().routines ||= { morning: ['לקום ולשתות מים', 'להתלבש', 'לבדוק את התיק', 'ארוחת בוקר'], evening: ['להכין תיק למחר', 'לבחור בגדים למחר', 'מסכים כבויים 22:30', 'לקרוא קצת'] }; const r = await formBox(L('עריכת שגרה', 'Edit routine'), [{ k: 'v', label: L('שלב בכל שורה', 'One step per line'), type: 'textarea' }], { v: R[k].join('\n') }); if (r) { R[k] = r.v.split('\n').map(s => s.trim()).filter(Boolean); save('w'); draw(); } },
      sched: id => { const [tid, dd, at] = id.split('|'); const t = S.tasks.find(x => x.id === tid); t.due = dd; t.time = at; save('tasks'); toast(L('שובץ', 'Scheduled')); draw(); },
      padd: async () => { const r = await formBox(L('רשימת אריזה', 'Packing list'), [{ k: 't', label: L('שם', 'Name') }, { k: 'i', label: L('פריטים (מופרדים בפסיק)', 'Items (comma separated)'), full: true }]); if (r?.t) { (life().packing ??= [...(S.w.life?.packing || [])]).push({ id: uid(), title: r.t, items: r.i.split(',').map(s => s.trim()).filter(Boolean).map(t => ({ t, done: false })) }); save('w'); draw(); } },
      pchk: id => { const [pid, i] = id.split('|'); const p = packs().find(x => x.id === pid); p.items[i].done = !p.items[i].done; save('w'); draw(); },
      pdel: id => { life().packing = packs().filter(p => p.id !== id); save('w'); draw(); },
    });
    root.addEventListener('submit', e => { const f = e.target.closest('[data-padd]'); if (!f) return; e.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return; packs().find(x => x.id === f.dataset.padd).items.push({ t: v, done: false }); save('w'); draw(); });
    // drag & drop (month)
    let dragId;
    root.addEventListener('dragstart', e => { dragId = e.target.closest('[data-ev]')?.dataset.ev; });
    root.addEventListener('dragover', e => { if (e.target.closest('[data-drop]')) e.preventDefault(); });
    root.addEventListener('drop', e => { const c = e.target.closest('[data-drop]'); if (!c || !dragId) return; e.preventDefault(); const ev = S.events.find(x => x.id === dragId); if (ev.repeat) { toast(L('אירוע חוזר: עורכים דרך הטופס', 'Recurring: edit via the form')); return; } ev.date = c.dataset.drop; save('events'); toast(L('הוזז ל', 'Moved to ') + fmtD(ev.date)); draw(); });
  }
  const packs = () => { const l = life(); if (!l.packing) l.packing = [{ id: 'pk1', title: 'טיול שנתי', items: [{ t: 'כובע', done: false }, { t: 'בקבוק מים', done: true }, { t: 'קרם הגנה', done: false }] }]; return l.packing; };
  async function taskForm(t = {}) {
    const r = await formBox(t.id ? L('עריכת משימה', 'Edit task') : L('משימה חדשה', 'New task'), [{ k: 'title', label: L('משימה', 'Task'), full: true }, { k: 'due', label: L('עד', 'Due'), type: 'date', value: today() }, { k: 'time', label: L('שעה', 'Time'), type: 'time' }, { k: 'world', label: L('עולם', 'World'), type: 'select', options: WORLDS.slice(0, 13).map(w => [w.id, wName(w)]), value: 'life' }, { k: 'subs', label: L('תתי-משימות (שורה לכל אחת)', 'Subtasks (one per line)'), type: 'textarea' }], { ...t, subs: (t.subs || []).map(s => s.t).join('\n') }, { del: !!t.id });
    if (!r) return; if (r === '__delete') { S.tasks = S.tasks.filter(x => x.id !== t.id); save('tasks'); return draw(); }
    const subs = r.subs.split('\n').map(s => s.trim()).filter(Boolean).map(s => ({ t: s, done: (t.subs || []).find(x => x.t === s)?.done || false }));
    if (t.id) Object.assign(S.tasks.find(x => x.id === t.id), { ...r, subs }); else S.tasks.push({ id: uid(), ...r, subs, done: false });
    save('tasks'); draw();
  }
  draw();
}

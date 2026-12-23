// Orbit core: helpers, icons, data store (IndexedDB + optional Supabase / Claude db sync), AI, UI primitives.
import * as CL from './cloud.js';
export { CL };

// File saving and dictation that work both inside Claude and on a normal website.
export async function getDownloads() {
  const d = await window.claude?.use?.('downloads')?.catch?.(() => null); if (d) return d;
  return { save: async ({ filename, data }) => { const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); } };
}
export function webDictation(lang) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
  const h = { partial: [], final: [], state: [] }; let rec = null;
  return {
    onPartial: f => h.partial.push(f), onFinal: f => h.final.push(f), onState: f => h.state.push(f),
    start: async () => { rec = new R(); rec.lang = lang; rec.interimResults = true; rec.continuous = true;
      rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; (r.isFinal ? h.final : h.partial).forEach(f => f({ text: r[0].transcript })); } };
      rec.onstart = () => h.state.forEach(f => f({ state: 'listening' })); rec.onend = () => h.state.forEach(f => f({ state: 'idle' })); rec.start(); },
    stop: () => rec?.stop(),
  };
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
export const daysUntil = s => Math.round((parseD(s) - parseD(today())) / 864e5);
export const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const hm2m = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const m2hm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const L = (he, en) => (S.profile?.lang === 'en' ? (en ?? he) : he);
export const ils = n => `₪${(Math.round((+n || 0) * 100) / 100).toLocaleString('he-IL')}`;
export const DAYS_HE = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dayName = i => L(DAYS_HE[i], DAYS_EN[i]);
export const fmtD = s => { if (!s) return ''; const d = parseD(s); return `${dayName(d.getDay())} ${d.getDate()}/${d.getMonth() + 1}`; };

// ---------- icons (simple stroke icons, 24px grid) ----------
const P = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  school: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  style: 'M8 3l4 3 4-3 5 4-3 4-2-1v11H8V10l-2 1-3-4z',
  dance: 'M13 4a2 2 0 1 0 0-.01M10 21l2-6-3-3 2-5 4 3 3 1M9 12l-4 1M12 15l4 6',
  life: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
  social: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M17 14c2.5 0 4 1.8 4 4.5',
  go: 'M5 17h14V8a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3zM5 12h14M8 20v-3M16 20v-3M8 14.5h.01M16 14.5h.01',
  discover: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  money: 'M3 7h18v12H3zM3 11h18M7 15h3M16 4H6',
  me: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11',
  surprise: 'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7c-2-4-6-4-6-1s6 1 6 1c2-4 6-4 6-1s-6 1-6 1',
  ent: 'M3 6h18v12H3zM8 3l4 3 4-3M10 10l4 2-4 2z',
  bucket: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  brain: 'M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1',
  shot: 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  builder: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7',
  creative: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1-1-1.3-1-2.3 0-.8.7-1.2 1.5-1.2H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8M7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
  island: 'M3 18c3 2 15 2 18 0M7 17c0-3 2-5 5-5s5 2 5 5M12 12V5M12 5c-2-1-4 0-5 1M12 5c2-1 4 0 5 1M12 5c-1-1-1-2 0-3',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5 9-10',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-5-5', menu: 'M4 7h16M4 12h16M4 17h16',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v1l-2 1 1 3 2-.5 1.5 1.5-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  pen: 'M3 21l3-1 12-12-2-2L4 18zM15 5l2-2 4 4-2 2', marker: 'M9 15l-5 5h6l2-2M9 15l7-9 3 3-7 9z',
  eraser: 'M8 20h12M5 15l9-10 6 6-7 8H8z', lasso: 'M12 4c5 0 9 2.5 9 6s-4 6-9 6-9-2.7-9-6 4-6 9-6M7 15c-1 2 0 4 2 5 0 1-1 2-2 2',
  text: 'M5 6V4h14v2M12 4v16M9 20h6', shape: 'M4 4h8v8H4zM17 13a4 4 0 1 1 0 8 4 4 0 0 1 0-8', ruler: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3M5 11a7 7 0 0 0 14 0M12 18v3',
  send: 'M4 12l16-8-6 16-2-7z', sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  play: 'M7 4l13 8-13 8z', pause: 'M7 4h4v16H7zM14 4h4v16h-4z', star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  heart: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11', shirt: 'M8 3l4 3 4-3 5 4-3 4-2-1v11H8V10l-2 1-3-4z',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2', bus: 'M5 17h14V8a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3zM5 12h14M8 20v-3M16 20v-3',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10M12 1v2M12 21v2M4 4l1.5 1.5M18.5 18.5L20 20M1 12h2M21 12h2M4 20l1.5-1.5M18.5 5.5L20 4',
  gift: 'M4 11h16v10H4zM2 7h20v4H2zM12 7v14', flag: 'M5 21V4h11l-2 4 2 4H5', book: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-1 .2',
  calc: 'M6 3h12v18H6zM9 7h6M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01',
  wand: 'M4 20L16 8M14 4v2M18 6h2M18 10h2M14 10l2-2', mirror: 'M12 3v18M8 7L4 12l4 5M16 7l4 5-4 5', down: 'M12 4v12M6 11l6 6 6-6M5 20h14',
  up: 'M12 20V8M6 13l6-6 6 6M5 4h14', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4', bookmark: 'M6 3h12v18l-6-4-6 4z', zoomin: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-5-5M8 11h6M11 8v6', zoomout: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-5-5M8 11h6',
  hand: 'M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V3.5a1.5 1.5 0 0 1 3 0V10M14 10V5a1.5 1.5 0 0 1 3 0v8c0 5-3 8-7 8-3 0-5-2-6-5l-1.5-4a1.5 1.5 0 0 1 2.8-1L8 13',
  wind: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7', moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10',
};
export const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.sparkle}"/></svg>`;

// ---------- worlds catalogue ----------
export const WORLDS = [
  { id: 'school', he: 'בית ספר', en: 'School', icon: 'school', c: '#a9d1ff' },
  { id: 'style', he: 'סטייל', en: 'Style', icon: 'style', c: '#ffc2dc' },
  { id: 'dance', he: 'ריקוד', en: 'Dance', icon: 'dance', c: '#d8c6ff' },
  { id: 'life', he: 'חיים ולו"ז', en: 'Life', icon: 'life', c: '#bfe8d9' },
  { id: 'social', he: 'חברים', en: 'Social', icon: 'social', c: '#ffd9b8' },
  { id: 'go', he: 'תחבורה', en: 'Go', icon: 'go', c: '#b8e2ff' },
  { id: 'discover', he: 'קניות וגילויים', en: 'Discover', icon: 'discover', c: '#ffe3a3' },
  { id: 'music', he: 'מוזיקה', en: 'Music', icon: 'music', c: '#e6c8ff' },
  { id: 'money', he: 'כסף', en: 'Money', icon: 'money', c: '#c8f0c8' },
  { id: 'me', he: 'אני', en: 'Me', icon: 'me', c: '#ffcfd8' },
  { id: 'surprise', he: 'תפתיעו אותי', en: 'Surprise me', icon: 'surprise', c: '#ffd0ef' },
  { id: 'ent', he: 'סרטים וסדרות', en: 'Entertainment', icon: 'ent', c: '#c9d4ff' },
  { id: 'bucket', he: 'רשימת חלומות', en: 'Bucket list', icon: 'bucket', c: '#fff0b3' },
  { id: 'brain', he: 'פריקת מחשבות', en: 'Brain dump', icon: 'brain', c: '#d6f0ff' },
  { id: 'shot', he: 'צילום מסך לפעולה', en: 'Screenshot to life', icon: 'shot', c: '#f0d6ff' },
  { id: 'creative', he: 'סטודיו יצירתי', en: 'Creative studio', icon: 'creative', c: '#ffd6c8' },
  { id: 'builder', he: 'בונה עולמות', en: 'World builder', icon: 'builder', c: '#dfe6ee' },
];
export const wName = w => L(w.he, w.en);

// ---------- store ----------
export const S = {};
const T = {}; // key -> last-write timestamp
export const KEYS = ['profile', 'settings', 'events', 'tasks', 'habits', 'exams', 'homework', 'grades', 'cards', 'timetable', 'notebooks', 'wardrobe', 'outfits', 'money', 'budget', 'savings', 'owe', 'diary', 'w', 'custom', 'chat', 'island', 'friends', 'rides', 'gifts', 'log'];
let idbP;
function idb() {
  if (!idbP) idbP = new Promise((res, rej) => { try { const r = indexedDB.open('orbit', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  return idbP;
}
async function idbAll() {
  try {
    const db = await idb();
    return await new Promise(res => { const out = {}; const rq = db.transaction('kv').objectStore('kv').openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); }; rq.onerror = () => res(out); });
  } catch { try { return JSON.parse(localStorage.getItem('orbit') || '{}'); } catch { return {}; } }
}
async function idbPut(k, v) {
  try { const db = await idb(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); }
  catch { try { const all = JSON.parse(localStorage.getItem('orbit') || '{}'); all[k] = v; localStorage.setItem('orbit', JSON.stringify(all)); } catch { } }
}
async function idbDel(k) { try { const db = await idb(); db.transaction('kv', 'readwrite').objectStore('kv').delete(k); } catch { } }

export async function load(defaults) {
  const raw = await idbAll();
  for (const [k, rec] of Object.entries(raw)) if (rec && 'v' in rec) { S[k] = rec.v; T[k] = rec.t || 0; }
  for (const k of KEYS) if (S[k] === undefined) S[k] = structuredClone(defaults[k]);
  for (const k of Object.keys(defaults.settings)) if (S.settings[k] === undefined) S.settings[k] = structuredClone(defaults.settings[k]);
}
const dirty = new Set(); let flushT;
export function save(...keys) {
  const t = Date.now();
  for (const k of keys) { T[k] = t; idbPut(k, { v: S[k], t }); dirty.add(k); }
  clearTimeout(flushT); flushT = setTimeout(flush, 1500);
  document.dispatchEvent(new CustomEvent('orbit-saved', { detail: keys }));
}
export const getPage = async id => { const raw = await idbAll(); return raw['pg_' + id]?.v || null; };
export function savePage(id, data) { S['pg_' + id] = data; save('pg_' + id); }
export function dropPage(id) { delete S['pg_' + id]; idbDel('pg_' + id); if (CL.cloud.user) CL.drop('pg_' + id).catch(() => { }); else if (rdb && ruid) rdb.doc(`data/users/${ruid}/pg_${id}`).delete().catch(() => { }); }

// remote sync: Supabase when configured and signed in, otherwise the Claude artifact db.
// Photos stored as data: URLs stay on this device only.
let rdb = null, ruid = null; export const sync = { on: false, state: 'local' };
const strip = (k, v) => typeof v === 'string' && v.startsWith('data:') && v.length > 4000 ? null : v;
async function flush() {
  if (CL.cloud.user) {
    for (const k of [...dirty]) { dirty.delete(k); if (S[k] === undefined) continue; try { await CL.push(k, JSON.parse(JSON.stringify(S[k], strip)), T[k]); sync.state = 'synced'; } catch { sync.state = 'error'; dirty.add(k); } }
    return;
  }
  if (!rdb || !ruid) return;
  for (const k of [...dirty]) {
    dirty.delete(k);
    if (S[k] === undefined) continue;
    try { await rdb.doc(`data/users/${ruid}/${k}`).set({ v: JSON.stringify(S[k], strip), t: T[k] }); sync.state = 'synced'; }
    catch (e) { sync.state = 'error'; }
  }
}
export async function initRemote(onChange) {
  if (CL.configured) {
    try {
      if (!await CL.currentUser()) return;
      const rows = await CL.pullAll(); let changed = false; const remote = new Set();
      for (const x of rows) { const k = x.key; remote.add(k); if ((x.t || 0) > (T[k] || 0)) { S[k] = x.v; T[k] = x.t; idbPut(k, { v: S[k], t: x.t }); changed = true; } else if ((x.t || 0) < (T[k] || 0)) dirty.add(k); }
      for (const k of Object.keys(T)) if (!remote.has(k)) dirty.add(k);
      sync.on = true; sync.state = 'synced'; flush();
      if (changed) onChange?.();
    } catch { sync.state = 'offline'; }
    return;
  }
  try {
    if (!window.claude?.use) return;
    const user = await window.claude.use('user'); rdb = await window.claude.use('db');
    if (!rdb || !user) return;
    ruid = await user.id(); if (!ruid) return;
    const snap = await rdb.collection('data/users/' + ruid).get();
    if (snap.metadata?.fromCache) { sync.state = 'offline'; }
    let changed = false; const remote = new Set();
    for (const d of snap.docs) {
      const k = d.id ?? d.ref?.id; const x = d.data(); if (!k || !x) continue; remote.add(k);
      if ((x.t || 0) > (T[k] || 0)) { try { S[k] = JSON.parse(x.v); T[k] = x.t; idbPut(k, { v: S[k], t: x.t }); changed = true; } catch { } }
      else if ((x.t || 0) < (T[k] || 0)) dirty.add(k);
    }
    if (!snap.metadata?.fromCache) for (const k of Object.keys(T)) if (!remote.has(k)) dirty.add(k);
    sync.on = true; sync.state = 'synced'; flush();
    if (changed) onChange?.();
  } catch { sync.state = 'local'; }
}
export async function wipeAll() { if (CL.cloud.user) await CL.wipeRemote().catch(() => { }); try { const db = await idb(); db.transaction('kv', 'readwrite').objectStore('kv').clear(); } catch { } try { localStorage.removeItem('orbit'); } catch { } if (rdb && ruid) { try { const s = await rdb.collection('data/users/' + ruid).get(); for (const d of s.docs) await rdb.doc(`data/users/${ruid}/${d.id ?? d.ref?.id}`).delete(); } catch { } } }
export function exportJSON() { const o = {}; for (const k of KEYS) o[k] = S[k]; for (const k of Object.keys(S)) if (k.startsWith('pg_')) o[k] = S[k]; return JSON.stringify(o); }

// activity log for Time Machine / Wrapped / Island xp
export function logAct(type, text, world) { S.log.unshift({ id: uid(), d: today(), t: Date.now(), type, text, world }); if (S.log.length > 2000) S.log.length = 2000; S.island.xp = (S.island.xp || 0) + 5; save('log', 'island'); }

// ---------- photos ----------
let assetsP;
export async function savePhoto(file, max = 640) {
  const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  if (CL.cloud.user) { const u = await CL.uploadPhoto(blob).catch(() => null); if (u) return u; }
  try {
    if (assetsP === undefined) assetsP = window.claude?.use ? window.claude.use('assets').catch(() => null) : Promise.resolve(null);
    const assets = await Promise.race([assetsP, new Promise(r => setTimeout(() => r(null), 4000))]);
    if (assets) { const a = await assets.upload(blob); if (a?.url) return a.url; }
  } catch { }
  return c.toDataURL('image/jpeg', .8);
}
export const fileBlob = async src => { const r = await fetch(src); return r.blob(); };

// ---------- AI ----------
let sampleP;
export async function getAI() {
  if (CL.configured) return CL.cloud.user || await CL.currentUser() ? CL.cloudSampler() : null;
  if (sampleP === undefined) sampleP = window.claude?.use ? Promise.race([window.claude.use('sample').catch(() => null), new Promise(r => setTimeout(() => r(null), 8000))]) : Promise.resolve(null);
  return sampleP;
}
export async function aiOK() { return !!(await getAI()); }
export async function ask(prompt, opts = {}) {
  const s = await getAI(); if (!s) throw { code: 'demo' };
  return s(prompt, { modelTier: 'default', ...opts });
}
export async function askJSON(prompt, opts = {}) {
  const s = await getAI(); if (!s) throw { code: 'demo' };
  return s.json(prompt, { modelTier: 'default', ...opts });
}
export const aiErr = e => e?.code === 'demo' && CL.configured ? L('העוזר החכם עובד אחרי התחברות לחשבון (הגדרות > חשבון).', 'Sign in to use the AI (Settings > Account).') : e?.code === 'no_function' ? L('העוזר עוד לא הוגדר בשרת (פונקציית ai חסרה).', 'The AI server function is not set up yet.') : e?.code === 'server_key' ? L('מפתח ה-API בשרת לא תקין.', 'The server API key is invalid.') : e?.code === 'demo' ? L('מצב הדגמה: העוזר החכם זמין כשפותחים את Orbit דרך הקישור שלו ב-Claude.', 'Demo mode: the AI works when Orbit is opened from its Claude link.') : e?.code === 'rate_limited' ? L('העוזר עמוס כרגע, נסו שוב בעוד רגע.', 'The assistant is busy, try again soon.') : e?.code === 'not_granted' ? L('לא ניתן אישור לעוזר החכם.', 'AI access was not granted.') : L('משהו השתבש. נסו שוב.', 'Something went wrong. Try again.');

// ---------- UI primitives ----------
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); }
export function modal(html, { wide = false, onClose } = {}) {
  const m = $('#modal'); m.innerHTML = `<div class="box ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; onClose?.(); };
  m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) close(); };
  m._close = close; setTimeout(() => m.querySelector('input,textarea,select')?.focus(), 50);
  return m.firstElementChild;
}
export const closeModal = () => $('#modal')._close?.();
export function confirmBox(text, yes = L('כן', 'Yes')) {
  return new Promise(res => { const b = modal(`<h3>${esc(text)}</h3><div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn" data-close>${L('ביטול', 'Cancel')}</button><button class="btn p" id="cfy">${esc(yes)}</button></div>`, { onClose: () => res(false) }); b.querySelector('#cfy').onclick = () => { $('#modal').onclick = null; $('#modal').hidden = true; res(true); }; });
}
// generic form: fields [{k, label, type, options, value}]
export function formBox(title, fields, values = {}, { del } = {}) {
  return new Promise(res => {
    const f = fields.map(x => {
      const v = values[x.k] ?? x.value ?? '';
      const id = 'ff_' + x.k;
      let inp;
      if (x.type === 'select') inp = `<select id="${id}">${x.options.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
      else if (x.type === 'textarea') inp = `<textarea id="${id}">${esc(v)}</textarea>`;
      else if (x.type === 'check') inp = `<input type="checkbox" id="${id}" ${v ? 'checked' : ''} style="width:24px;height:24px">`;
      else if (x.type === 'color') inp = `<input type="color" id="${id}" value="${esc(v || '#c9b8ff')}" style="width:60px;height:44px;border:0;background:none">`;
      else if (x.type === 'file') inp = `<input type="file" id="${id}" accept="${x.accept || 'image/*'}">`;
      else inp = `<input type="${x.type || 'text'}" id="${id}" value="${esc(v)}" ${x.type === 'number' ? 'step="any" inputmode="decimal"' : ''} placeholder="${esc(x.ph || '')}">`;
      return `<label class="f" style="${x.type === 'textarea' || x.full ? 'grid-column:1/-1' : ''}">${esc(x.label)}${inp}</label>`;
    }).join('');
    const b = modal(`<h2 style="margin-bottom:14px">${esc(title)}</h2><form class="fg" id="fbx">${f}<div class="row" style="grid-column:1/-1;margin-top:6px">${del ? `<button type="button" class="btn d" id="fdel">${ic('trash')}${L('מחיקה', 'Delete')}</button>` : ''}<span class="sp"></span><button type="button" class="btn" data-close>${L('ביטול', 'Cancel')}</button><button class="btn p">${L('שמירה', 'Save')}</button></div></form>`, { onClose: () => res(null) });
    b.querySelector('#fbx').onsubmit = async e => {
      e.preventDefault(); const out = {};
      for (const x of fields) { const el = b.querySelector('#ff_' + x.k); out[x.k] = x.type === 'check' ? el.checked : x.type === 'number' ? (el.value === '' ? '' : +el.value) : x.type === 'file' ? el.files[0] || null : el.value.trim(); }
      $('#modal').onclick = null; $('#modal').hidden = true; res(out);
    };
    if (del) b.querySelector('#fdel').onclick = () => { $('#modal').hidden = true; $('#modal').onclick = null; res('__delete'); };
  });
}
export function bindActions(root, handlers) {
  root.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || !root.contains(el)) return; const h = handlers[el.dataset.a]; if (h) { e.preventDefault(); h(el.dataset.id, el, e); } });
}

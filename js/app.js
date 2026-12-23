// Orbit shell: defaults, router, navigation, onboarding, dashboard, assistant, settings, search, time machine, wrapped.
import { $, $$, esc, uid, today, addDays, parseD, daysUntil, nowHM, hm2m, m2hm, L, ils, fmtD, dayName, DAYS_HE, ic, WORLDS, wName, S, load, save, initRemote, sync, logAct, toast, modal, closeModal, formBox, confirmBox, bindActions, ask, askJSON, aiOK, aiErr, getAI, wipeAll, exportJSON, savePhoto, webDictation, CL } from './core.js';
import { signInView, accountCard, wireAccount, familyPage, startLive, isParent, publishBusy } from './family.js';
import { schoolView, bookText } from './school.js';
import { styleView, suggestOutfit } from './style.js';
import { lifeView, eventsOn, freeSlots, eventForm } from './life.js';
import { worldViews, decideTool, parallelMe, fixMyDay, beforeYouLeave } from './worlds.js';

// ---------- defaults & realistic sample content ----------
const D = today(), d = n => addDays(D, n);
const DEF = {
  profile: { name: '', lang: 'he', interests: [], hobbies: [], subjects: [], style: '', routine: '', transport: [], goals: '', onboarded: false, birthday: '' },
  settings: { theme: 'blossom', dark: 'auto', font: 'Rubik', bg: 'aurora', anim: true, aiName: 'נובה', aiPersona: 'חמה ומעודדת', side: 'full',
    order: WORLDS.map(w => w.id), active: Object.fromEntries(WORLDS.map(w => [w.id, false])),
    aiAccess: Object.fromEntries(WORLDS.map(w => [w.id, w.id !== 'me'])), memory: true, meLock: '', mode: 'school', autoMode: true,
    widgets: [['greet', 'l'], ['ai', 'm'], ['today', 'm'], ['homework', 'm'], ['exams', 's'], ['outfit', 's'], ['leave', 'm'], ['transport', 's'], ['money', 's'], ['song', 's'], ['habits', 'm'], ['countdown', 's'], ['notebooks', 'm'], ['weather', 's'], ['worlds', 'xl']],
    modes: {
      school: { he: 'בית ספר', en: 'School', w: ['greet', 'today', 'homework', 'exams', 'leave', 'outfit', 'transport', 'notebooks', 'ai', 'worlds'] },
      dance: { he: 'ריקוד', en: 'Dance', w: ['greet', 'today', 'leave', 'outfit', 'countdown', 'song', 'transport', 'worlds'] },
      shopping: { he: 'קניות', en: 'Shopping', w: ['greet', 'money', 'transport', 'ai', 'today', 'worlds'] },
      vacation: { he: 'חופש', en: 'Vacation', w: ['greet', 'ai', 'song', 'countdown', 'habits', 'money', 'worlds'] },
      bedtime: { he: 'לפני השינה', en: 'Bedtime', w: ['greet', 'habits', 'today', 'outfit', 'song', 'worlds'] },
      all: { he: 'הכול', en: 'Everything', w: null },
    } },
  events: [
    { id: 'e1', title: 'בית ספר', date: D, start: '08:00', end: '14:30', world: 'school', color: '#a9d1ff', repeat: 'weekdays' },
    { id: 'e2', title: 'שיעור בלט', date: D, start: '17:00', end: '18:30', world: 'dance', color: '#d8c6ff', repeat: 'weekly', place: 'סטודיו "פואנט", רחוב הרצל 12', travel: 20, cost: 0 },
    { id: 'e3', title: 'מבחן במתמטיקה', date: d(3), start: '08:15', end: '09:45', world: 'school', color: '#ffb3c7' },
    { id: 'e4', title: 'יום הולדת לנועה', date: d(5), start: '19:00', end: '22:00', world: 'social', color: '#ffd9b8', place: 'אצל נועה', cost: 40 },
    { id: 'e5', title: 'הופעת סוף שנה – ריקוד', date: d(12), start: '18:00', end: '20:30', world: 'dance', color: '#d8c6ff', place: 'היכל התרבות' },
    { id: 'e6', title: 'חוג ציור', date: d(1), start: '16:00', end: '17:15', world: 'creative', color: '#ffd6c8', repeat: 'weekly' },
  ],
  tasks: [
    { id: 't1', title: 'להחזיר ספר לספרייה', due: d(1), world: 'school', done: false, subs: [] },
    { id: 't2', title: 'לקנות מתנה לנועה', due: d(4), world: 'social', done: false, subs: [{ t: 'לבחור רעיון', done: true }, { t: 'לקנות', done: false }] },
    { id: 't3', title: 'לסדר את הארון', due: d(2), world: 'style', done: false, subs: [] },
  ],
  habits: [{ id: 'h1', name: 'לשתות 8 כוסות מים', log: {} }, { id: 'h2', name: 'מתיחות 10 דקות', log: {} }, { id: 'h3', name: 'לקרוא 20 דקות', log: {} }],
  exams: [{ id: 'x1', subject: 'מתמטיקה', date: d(3), topic: 'משוואות ריבועיות ופרבולות' }, { id: 'x2', subject: 'אנגלית', date: d(9), topic: 'Unseen + Past Simple' }],
  homework: [
    { id: 'hw1', subject: 'מתמטיקה', title: 'עמ׳ 84 תרגילים 1-10', due: d(1), done: false },
    { id: 'hw2', subject: 'תנ"ך', title: 'לקרוא פרק ו׳ בשמואל א׳ ולענות על השאלות', due: d(2), done: false },
    { id: 'hw3', subject: 'אנגלית', title: 'Vocabulary unit 5', due: d(4), done: true },
  ],
  grades: [
    { id: 'g1', subject: 'מתמטיקה', score: 88, weight: 30, date: d(-40), name: 'מבחן אלגברה' }, { id: 'g2', subject: 'מתמטיקה', score: 94, weight: 10, date: d(-20), name: 'בוחן' },
    { id: 'g3', subject: 'אנגלית', score: 91, weight: 25, date: d(-30), name: 'Unseen' }, { id: 'g4', subject: 'היסטוריה', score: 79, weight: 30, date: d(-25), name: 'מבחן' },
    { id: 'g5', subject: 'ביולוגיה', score: 96, weight: 20, date: d(-12), name: 'עבודה' }, { id: 'g6', subject: 'תנ"ך', score: 85, weight: 30, date: d(-8), name: 'מבחן' },
  ],
  cards: [
    { id: 'c1', deck: 'מתמטיקה', q: 'נוסחת השורשים של ax²+bx+c=0', a: 'x = (-b ± √(b²-4ac)) / 2a', box: 1 },
    { id: 'c2', deck: 'מתמטיקה', q: 'מה הקודקוד של y=x²-4x+3?', a: '(2, -1)', box: 1 },
    { id: 'c3', deck: 'אנגלית', q: 'Past simple of "go"', a: 'went', box: 1 },
    { id: 'c4', deck: 'אנגלית', q: 'ambitious', a: 'שאפתני', box: 1 },
    { id: 'c5', deck: 'ביולוגיה', q: 'מהו האברון שבו מתרחשת הנשימה התאית?', a: 'המיטוכונדריה', box: 1 },
  ],
  timetable: { 0: ['מתמטיקה', 'אנגלית', 'תנ"ך', 'ספורט', 'ביולוגיה'], 1: ['היסטוריה', 'מתמטיקה', 'ספרות', 'אנגלית'], 2: ['ביולוגיה', 'לשון', 'מתמטיקה', 'אומנות'], 3: ['אנגלית', 'תנ"ך', 'ספורט', 'היסטוריה', 'מחשבים'], 4: ['מתמטיקה', 'ספרות', 'לשון', 'חינוך'], 5: [] },
  notebooks: [
    { id: 'n1', title: 'מתמטיקה', color: '#a9d1ff', subject: 'מתמטיקה', chapters: ['אלגברה', 'גאומטריה'], pages: [{ id: 'p1', title: 'פרבולות', paper: 'grid', chapter: 'אלגברה', bm: true, d: d(-2) }, { id: 'p2', title: 'משוואות', paper: 'grid', chapter: 'אלגברה', d: d(-5) }] },
    { id: 'n2', title: 'אנגלית', color: '#ffc2dc', subject: 'אנגלית', chapters: ['Grammar'], pages: [{ id: 'p3', title: 'Past Simple', paper: 'lined', chapter: 'Grammar', d: d(-3) }] },
    { id: 'n3', title: 'סקיצות', color: '#d8c6ff', subject: '', chapters: [], pages: [{ id: 'p4', title: 'רעיונות לתלבושות', paper: 'blank', d: d(-1) }] },
  ],
  wardrobe: [
    { id: 'i1', name: 'טי-שירט לבנה', cat: 'חולצה', color: '#ffffff', brand: 'Castro', size: 'S', style: 'בייסיק', season: 'כל השנה', occ: ['בית ספר', 'יומיומי'], loc: 'מדף 2', status: 'clean', worn: [d(-6)] },
    { id: 'i2', name: 'חולצה שחורה מכופתרת', cat: 'חולצה', color: '#222222', brand: 'Zara', size: 'S', style: 'אלגנטי', season: 'כל השנה', occ: ['מסיבה', 'הופעה'], loc: 'תלוי', status: 'laundry', worn: [d(-2)] },
    { id: 'i3', name: 'ג׳ינס כחול רחב', cat: 'מכנסיים', color: '#5b7fb5', brand: 'Pull&Bear', size: '34', style: 'קז׳ואל', season: 'כל השנה', occ: ['בית ספר', 'יומיומי', 'בילוי'], loc: 'מגירה 1', status: 'clean', worn: [d(-1), d(-8)] },
    { id: 'i4', name: 'סוודר לילך', cat: 'סוודר', color: '#c9b8ff', brand: 'H&M', size: 'M', style: 'רך', season: 'חורף', occ: ['בית ספר', 'יומיומי'], loc: 'מדף 3', status: 'clean', worn: [] },
    { id: 'i5', name: 'חצאית סאטן ורודה', cat: 'חצאית', color: '#ffc2dc', brand: 'Mango', size: 'S', style: 'אלגנטי', season: 'קיץ', occ: ['מסיבה', 'בילוי'], loc: 'תלוי', status: 'clean', worn: [] },
    { id: 'i6', name: 'סניקרס לבנות', cat: 'נעליים', color: '#f3f3f3', brand: 'Nike', size: '38', style: 'ספורטיבי', season: 'כל השנה', occ: ['בית ספר', 'יומיומי', 'ספורט'], loc: 'ארון נעליים', status: 'clean', worn: [d(-1)] },
    { id: 'i7', name: 'בגד גוף שחור לבלט', cat: 'בגדי ריקוד', color: '#1d1d1d', brand: 'Capezio', size: 'S', style: 'ריקוד', season: 'כל השנה', occ: ['ריקוד'], loc: 'תיק ריקוד', status: 'worn', worn: [d(-7)] },
    { id: 'i8', name: 'טייץ ורוד לבלט', cat: 'בגדי ריקוד', color: '#f6c6cf', brand: 'Bloch', size: 'S', style: 'ריקוד', season: 'כל השנה', occ: ['ריקוד'], loc: 'תיק ריקוד', status: 'clean', worn: [] },
    { id: 'i9', name: 'תיק צד קטן', cat: 'תיק', color: '#e9d7a6', brand: '', size: '', style: 'קז׳ואל', season: 'כל השנה', occ: ['בילוי', 'מסיבה'], loc: 'וו בדלת', status: 'clean', worn: [] },
    { id: 'i10', name: 'ז׳קט ג׳ינס', cat: 'מעיל', color: '#7d9cc9', brand: 'Levi\'s', size: 'S', style: 'קז׳ואל', season: 'מעבר', occ: ['יומיומי', 'בית ספר', 'בילוי'], loc: 'תלוי', status: 'borrowed', worn: [], note: 'אצל מאיה' },
  ],
  outfits: [], money: [
    { id: 'm1', type: 'in', amount: 150, cat: 'דמי כיס', date: d(-10), note: 'דמי כיס חודשיים' },
    { id: 'm2', type: 'out', amount: 32, cat: 'אוכל', date: d(-6), note: 'פיצה עם החברות' },
    { id: 'm3', type: 'out', amount: 59.9, cat: 'בגדים', date: d(-4), note: 'חולצה' },
    { id: 'm4', type: 'in', amount: 80, cat: 'בייביסיטר', date: d(-2), note: 'שמרטפות אצל השכנים' },
    { id: 'm5', type: 'out', amount: 18, cat: 'תחבורה', date: d(-1), note: 'טעינת רב-קו' },
  ],
  budget: { 'בגדים': 150, 'אוכל': 120, 'בילויים': 100, 'תחבורה': 60, 'מתנות': 80 },
  savings: [{ id: 's1', name: 'אוזניות חדשות', target: 450, saved: 180 }, { id: 's2', name: 'טיול שנתי', target: 300, saved: 120 }],
  owe: [{ id: 'o1', who: 'מאיה', amount: 20, dir: 'i_owe', note: 'כרטיס לסרט' }],
  diary: [{ id: 'dy1', date: d(-1), mood: 4, text: 'היה יום טוב. הצלחתי סוף סוף את הפירואט הכפול!', grat: 'החברות שלי, המורה לריקוד' }],
  w: {}, custom: [], chat: [], island: { xp: 40, placed: [{ k: 'tree', x: 40, y: 58 }, { k: 'house', x: 55, y: 52 }] },
  friends: [{ id: 'f1', name: 'נועה', code: 'NOA-4821', bday: d(5), interests: 'ציור, טיילור סוויפט, ספרים', budget: 50, free: [0, 2, 4] }, { id: 'f2', name: 'מאיה', code: 'MAY-1930', bday: d(64), interests: 'כדורעף, איפור, קפה קר', budget: 70, free: [1, 2, 4] }, { id: 'f3', name: 'תמר', code: 'TAM-5512', bday: d(130), interests: 'ריקוד, אנימה, בישול', budget: 60, free: [2, 3, 4] }],
  rides: [{ id: 'r1', date: D, time: '16:35', from: 'בית', to: 'שיעור בלט', driver: 'אמא', status: 'approved', back: '18:30 – אבא אוסף' }],
  gifts: [{ id: 'gf1', friend: 'f1', idea: 'סט צבעי אקריליק', price: 45, status: 'idea' }],
  log: [],
};
// Orbit starts empty: only what you add yourself appears. (The examples above stay only as a reference
// for the data shapes; they are never loaded.)
const SAMPLE_TT = JSON.stringify(DEF.timetable), SAMPLE_BUDGET = JSON.stringify(DEF.budget);
for (const k of ['events', 'tasks', 'habits', 'exams', 'homework', 'grades', 'cards', 'notebooks', 'wardrobe', 'money', 'savings', 'owe', 'diary', 'friends', 'rides', 'gifts']) DEF[k] = [];
DEF.timetable = {}; DEF.budget = {}; DEF.island = { xp: 0, placed: [] };
const SAMPLE_ID = /^(e|t|h|x|hw|g|c|n|i|m|s|o|dy|f|r|gf)\d+$/;
// Remove the example content that earlier versions put in, once, keeping everything the user added.
function removeOldSamples() {
  if (S.settings.sampleCleared) return;
  for (const k of ['events', 'tasks', 'habits', 'exams', 'homework', 'grades', 'cards', 'wardrobe', 'money', 'savings', 'owe', 'diary', 'friends', 'rides', 'gifts']) if (Array.isArray(S[k])) S[k] = S[k].filter(x => !SAMPLE_ID.test(x.id));
  // sample notebooks go only if nothing was written in them
  S.notebooks = (S.notebooks || []).filter(n => !SAMPLE_ID.test(n.id) || n.pages.some(p => !/^p\d+$/.test(p.id) || S['pg_' + p.id]));
  if (JSON.stringify(S.timetable) === SAMPLE_TT) S.timetable = {};
  if (JSON.stringify(S.budget) === SAMPLE_BUDGET) S.budget = {};
  if ((S.island?.placed || []).length === 2 && S.island.placed[0]?.k === 'tree' && S.island.placed[1]?.k === 'house') S.island.placed = [];
  S.settings.sampleCleared = true;
  save('events', 'tasks', 'habits', 'exams', 'homework', 'grades', 'cards', 'notebooks', 'wardrobe', 'money', 'savings', 'owe', 'diary', 'friends', 'rides', 'gifts', 'timetable', 'budget', 'island', 'settings');
}

// ---------- theme ----------
const THEMES = {
  blossom: ['#a9d1ff', '#c9b8ff', '#ffc2dc', '#fff4e2', '#7a5cff', '#ff6fa8'],
  ocean: ['#9fe0ff', '#a9c4ff', '#b8fff0', '#f2fbff', '#2f7fd8', '#22b8b0'],
  peach: ['#ffd2b8', '#ffc2dc', '#fff0b3', '#fff8ef', '#ff7a59', '#e8558f'],
  mint: ['#bff0dc', '#c8e6ff', '#e7ffc4', '#f6fff9', '#1c9e74', '#3a86d8'],
  lilac: ['#e6d4ff', '#ffd6f2', '#d4e4ff', '#fbf7ff', '#8a4fe0', '#d649a8'],
};
export function applyTheme() {
  const st = S.settings, r = document.documentElement, t = THEMES[st.theme] || THEMES.blossom;
  ['--a1', '--a2', '--a3', '--a4', '--acc', '--acc2'].forEach((v, i) => r.style.setProperty(v, (i === 4 && st.accent) ? st.accent : t[i]));
  r.style.setProperty('--font', `"${st.font}",system-ui,sans-serif`);
  const prefDark = matchMedia('(prefers-color-scheme: dark)').matches || r.dataset.theme === 'dark';
  r.classList.toggle('dark', st.dark === 'dark' || (st.dark === 'auto' && prefDark && r.dataset.theme !== 'light'));
  r.classList.toggle('noanim', !st.anim); r.classList.toggle('bg-plain', st.bg === 'plain');
  r.lang = S.profile.lang === 'en' ? 'en' : 'he'; r.dir = S.profile.lang === 'en' ? 'ltr' : 'rtl';
}

// ---------- router ----------
const app = $('#app');
let route = 'home';
export function go(r) { if (location.hash.slice(1) !== r) location.hash = r; else render(); }
addEventListener('hashchange', () => render());
export function render() {
  route = location.hash.slice(1) || 'home';
  applyTheme();
  if (CL.configured && !CL.cloud.user && !S.settings.localOnly) return signInView(app, () => render());
  if (!S.profile.onboarded && !isParent()) return onboarding();
  if (isParent() && (route === 'home' || route === 'w-school' || route === 'w-style')) route = 'family';
  const wv = route.startsWith('w-') ? route.slice(2) : null;
  const world = WORLDS.find(w => w.id === wv) || S.custom.find(c => c.id === wv);
  app.innerHTML = shell();
  const main = $('main', app);
  const titleEl = $('#ptitle');
  try {
    if (route === 'home') { titleEl.textContent = ''; home(main); }
    else if (route === 'worlds') { titleEl.textContent = L('העולמות שלי', 'My worlds'); worldsPage(main); }
    else if (route === 'prefs') { titleEl.textContent = L('התאמה אישית', 'Customize'); prefs(main); }
    else if (route === 'find') { titleEl.textContent = L('חיפוש', 'Search'); searchPage(main); }
    else if (route === 'timemachine') { titleEl.textContent = L('מכונת הזמן', 'Time machine'); timeMachine(main); }
    else if (route === 'wrapped') { titleEl.textContent = 'Orbit Wrapped'; wrapped(main); }
    else if (route === 'parallel') { titleEl.textContent = L('אני המקבילה – סימולטור', 'Parallel me'); parallelMe(main, ctx); }
    else if (route === 'family') { titleEl.textContent = L('משפחה והסעות', 'Family and rides'); familyPage(main); }
    else if (route === 'island') { titleEl.textContent = L('האי שלי', 'Orbit Island'); worldViews.island(main, ctx); }
    else if (world) {
      titleEl.textContent = wName(world) || world.name;
      const fn = { school: schoolView, style: styleView, life: lifeView }[world.id] || worldViews[world.id] || worldViews.customWorld;
      if (world.id === 'me' && S.settings.meLock && !sessionStorage.getItem('meOpen')) return lockScreen(main);
      fn(main, ctx, world);
    } else { location.hash = 'home'; }
  } catch (e) { console.error(e); main.insertAdjacentHTML('beforeend', `<div class="card">${L('שגיאה בתצוגה', 'View error')}: ${esc(e.message)}</div>`); }
}
const ctx = { go, render, applyActions, describeAction, openAssistant: q => openAssistant(q), refresh: () => render() };

function navList() { return S.settings.order.map(id => WORLDS.find(w => w.id === id)).filter(w => w && S.settings.active[w.id]); }
function shell() {
  const mini = S.settings.side === 'mini';
  const nv = (r, icon, label, c) => `<button class="nav ${route === r ? 'on' : ''}" data-go="${r}" title="${esc(label)}"><span class="ic" style="--wc:${c || 'var(--glass2)'}">${ic(icon)}</span><span class="lbl">${esc(label)}</span></button>`;
  return `<nav class="side ${mini ? 'mini' : ''}" aria-label="${L('ניווט', 'Navigation')}">
    <div class="brand"><button class="ib" id="sidetog" aria-label="${L('כיווץ תפריט', 'Collapse menu')}">${ic('menu')}</button><b>Orbit</b></div>
    ${nv('home', 'home', L('בית', 'Home'), 'linear-gradient(135deg,var(--a1),var(--a3))')}
    ${nv('find', 'search', L('חיפוש', 'Search'))}${nv('timemachine', 'clock', L('מכונת הזמן', 'Time machine'))}${nv('island', 'island', L('האי שלי', 'My island'))}${CL.configured ? nv('family', 'heart', L('משפחה והסעות', 'Family and rides')) : ''}
    <hr>${navList().map(w => nv('w-' + w.id, w.icon, wName(w), w.c)).join('')}
    ${S.custom.filter(c => !c.archived).map(c => nv('w-' + c.id, c.icon || 'builder', c.name, c.color)).join('')}
    <hr>${nv('worlds', 'builder', L('כל העולמות', 'All worlds'))}${nv('wrapped', 'star', 'Wrapped')}${nv('parallel', 'wand', L('אני המקבילה', 'Parallel me'))}${nv('prefs', 'gear', L('התאמה אישית', 'Customize'))}
  </nav>
  <main id="main"><div class="top"><h1 id="ptitle"></h1><label class="search">${ic('search')}<input id="qs" type="search" placeholder="${L('חיפוש בכל העולמות…', 'Search all worlds…')}" aria-label="${L('חיפוש', 'Search')}"></label>
  <button class="ib" data-go="prefs" aria-label="${L('התאמה אישית', 'Customize')}">${ic('gear')}</button></div></main>
  <nav class="bnav">${[['home', 'home', L('בית', 'Home')], ...navList().slice(0, 3).map(w => ['w-' + w.id, w.icon, wName(w)]), ['worlds', 'builder', L('עולמות', 'Worlds')]].map(([r, i, l]) => `<button class="${route === r ? 'on' : ''}" data-go="${r}">${ic(i)}<span>${l}</span></button>`).join('')}</nav>
  <button class="orbbtn" id="orb" aria-label="${L('לדבר עם', 'Talk to')} ${esc(S.settings.aiName)}"><div class="orb"></div></button>`;
}
app.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  if (e.target.closest('#orb')) openAssistant();
  if (e.target.closest('#sidetog')) { S.settings.side = S.settings.side === 'mini' ? 'full' : 'mini'; save('settings'); $('.side').classList.toggle('mini'); }
});
app.addEventListener('keydown', e => { if (e.target.id === 'qs' && e.key === 'Enter') { sessionStorage.setItem('q', e.target.value); go('find'); if (route === 'find') render(); } });

// ---------- onboarding ----------
let ob = 0;
function onboarding() {
  const P = S.profile;
  const chips = (key, opts) => `<div class="chips">${opts.map(o => `<button class="chip ${P[key].includes(o) ? 'on' : ''}" data-ch="${key}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}<button class="chip" data-add="${key}">+ ${L('אחר', 'Other')}</button></div>`;
  const steps = [
    () => `<div style="text-align:center"><div class="orb big" style="margin:0 auto 18px"></div><h1>${L('ברוכים הבאים ל-Orbit', 'Welcome to Orbit')}</h1><p class="muted">${L('היקום הדיגיטלי האישי שלך. כמה שאלות קצרות ונתאים הכול בשבילך. אפשר לדלג על כל שאלה ולשנות הכול אחר כך.', 'Your personal digital universe. A few quick questions and we will tailor everything. Skip anything, change it all later.')}</p>
      <div class="row" style="justify-content:center;margin-top:14px"><button class="chip ${P.lang === 'he' ? 'on' : ''}" data-lang="he">עברית</button><button class="chip ${P.lang === 'en' ? 'on' : ''}" data-lang="en">English</button></div></div>`,
    () => `<h2>${L('איך לקרוא לך?', 'What should we call you?')}</h2><input type="text" id="obname" value="${esc(P.name)}" placeholder="${L('השם שלך', 'Your name')}" style="margin-top:12px"><label class="f" style="margin-top:12px">${L('יום הולדת (לא חובה)', 'Birthday (optional)')}<input type="date" id="obbday" value="${esc(P.birthday)}"></label>`,
    () => `<h2>${L('מה מעניין אותך?', 'What are you into?')}</h2><p class="muted">${L('תחומי עניין ותחביבים', 'Interests and hobbies')}</p>${chips('interests', ['אופנה', 'ריקוד', 'מוזיקה', 'ציור', 'ספורט', 'ספרים', 'סדרות', 'בישול', 'טכנולוגיה', 'צילום', 'טבע', 'איפור', 'גיימינג', 'תיאטרון'])}`,
    () => `<h2>${L('מקצועות בבית הספר', 'School subjects')}</h2>${chips('subjects', ['מתמטיקה', 'אנגלית', 'עברית/לשון', 'תנ"ך', 'היסטוריה', 'ספרות', 'ביולוגיה', 'פיזיקה', 'כימיה', 'מחשבים', 'אומנות', 'ספורט', 'ערבית', 'אזרחות'])}`,
    () => `<h2>${L('הסגנון שלך', 'Your style')}</h2>${chipsSingle('style', ['קז׳ואל', 'ספורטיבי', 'רומנטי', 'מינימליסטי', 'סטריט', 'וינטג׳', 'אלגנטי', 'צבעוני'])}<h3 style="margin-top:18px">${L('איך את/ה מתנייד/ת?', 'How do you get around?')}</h3>${chips('transport', ['אוטובוס', 'רכבת', 'הליכה', 'אופניים', 'הסעות מההורים', 'מונית'])}`,
    () => `<h2>${L('שגרה ומטרות', 'Routine and goals')}</h2><label class="f" style="margin-top:10px">${L('איך נראה יום רגיל?', 'What does a usual day look like?')}<textarea id="obroutine" placeholder="${L('למשל: קמה ב-7, בית ספר עד 14:30, בלט בימי ראשון ורביעי', 'e.g. up at 7, school till 2:30, ballet Sun & Wed')}">${esc(P.routine)}</textarea></label><label class="f" style="margin-top:10px">${L('מטרות שלך השנה', 'Your goals this year')}<textarea id="obgoals" placeholder="${L('למשל: ממוצע 90, לחסוך לאוזניות, ללמוד היפ-הופ', 'e.g. 90 average, save for headphones')}">${esc(P.goals)}</textarea></label>`,
    () => `<h2>${L('העיצוב שלך', 'Your look')}</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr));margin-top:12px">${Object.entries(THEMES).map(([k, t]) => `<button class="card" data-theme="${k}" style="padding:10px;cursor:pointer;${S.settings.theme === k ? 'outline:3px solid var(--acc)' : ''}"><div style="height:60px;border-radius:14px;background:linear-gradient(135deg,${t[0]},${t[1]},${t[2]})"></div><div class="small" style="margin-top:6px">${themeName(k)}</div></button>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="chip ${S.settings.dark === 'light' ? 'on' : ''}" data-dark="light">${L('בהיר', 'Light')}</button><button class="chip ${S.settings.dark === 'dark' ? 'on' : ''}" data-dark="dark">${L('כהה', 'Dark')}</button><button class="chip ${S.settings.dark === 'auto' ? 'on' : ''}" data-dark="auto">${L('לפי המכשיר', 'Auto')}</button></div>`,
    () => `<h2>${L('אילו עולמות להפעיל?', 'Which worlds to turn on?')}</h2><div class="chips" style="margin-top:12px">${WORLDS.map(w => `<button class="chip ${S.settings.active[w.id] ? 'on' : ''}" data-world="${w.id}">${esc(wName(w))}</button>`).join('')}</div>
      <label class="f" style="margin-top:16px">${L('איך לקרוא לעוזר האישי?', 'Name your assistant')}<input type="text" id="obai" value="${esc(S.settings.aiName)}"></label>
      <label class="row small" style="margin-top:12px"><input type="checkbox" id="obsample" checked style="width:22px;height:22px"> ${L('להשאיר תוכן לדוגמה (אפשר למחוק בכל רגע)', 'Keep sample content (delete any time)')}</label>`,
  ];
  ob = Math.min(ob, steps.length - 1);
  app.innerHTML = `<div class="ob"><div class="steps">${steps.map((_, i) => `<i class="${i <= ob ? 'on' : ''}"></i>`).join('')}</div><div class="card">${steps[ob]()}
    <div class="row" style="margin-top:22px">${ob ? `<button class="btn g" id="obback">${L('חזרה', 'Back')}</button>` : ''}<span class="sp"></span>${ob && ob < steps.length - 1 ? `<button class="btn g" id="obskip">${L('דילוג', 'Skip')}</button>` : ''}<button class="btn p" id="obnext">${ob === steps.length - 1 ? L('יוצאים לדרך', 'Let\'s go') : L('המשך', 'Next')}</button></div></div></div>`;
  const grab = () => { const v = id => $('#' + id)?.value; if (v('obname') !== undefined) P.name = v('obname').trim(); if (v('obbday') !== undefined) P.birthday = v('obbday'); if (v('obroutine') !== undefined) P.routine = v('obroutine'); if (v('obgoals') !== undefined) P.goals = v('obgoals'); if (v('obai') !== undefined) S.settings.aiName = v('obai').trim() || 'נובה'; };
  app.onclick = async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.lang) { P.lang = t.dataset.lang; applyTheme(); onboarding(); }
    else if (t.dataset.ch) { const a = P[t.dataset.ch]; const i = a.indexOf(t.dataset.v); i < 0 ? a.push(t.dataset.v) : a.splice(i, 1); t.classList.toggle('on'); }
    else if (t.dataset.one) { P[t.dataset.one] = t.dataset.v; $$('[data-one]').forEach(b => b.classList.toggle('on', b === t)); }
    else if (t.dataset.add) { grab(); const r = await formBox(L('להוסיף', 'Add'), [{ k: 'v', label: L('מה להוסיף?', 'What to add?') }]); if (r?.v) { P[t.dataset.add].push(r.v); } onboarding(); }
    else if (t.dataset.theme) { S.settings.theme = t.dataset.theme; applyTheme(); grab(); onboarding(); }
    else if (t.dataset.dark) { S.settings.dark = t.dataset.dark; applyTheme(); grab(); onboarding(); }
    else if (t.dataset.world) { S.settings.active[t.dataset.world] = !S.settings.active[t.dataset.world]; t.classList.toggle('on'); }
    else if (t.id === 'obback') { grab(); ob--; onboarding(); }
    else if (t.id === 'obskip') { ob++; onboarding(); }
    else if (t.id === 'obnext') {
      grab();
      if (ob < steps.length - 1) { ob++; onboarding(); return; }
      if (!$('#obsample').checked) { for (const k of ['events', 'tasks', 'exams', 'homework', 'grades', 'cards', 'wardrobe', 'money', 'savings', 'owe', 'diary', 'friends', 'rides', 'gifts']) S[k] = []; S.notebooks = [{ id: uid(), title: L('המחברת הראשונה שלי', 'My first notebook'), color: '#a9d1ff', subject: '', chapters: [], pages: [{ id: uid(), title: L('עמוד 1', 'Page 1'), paper: 'lined', d: today() }] }]; }
      if (P.subjects.length) S.settings.subjects = P.subjects;
      P.onboarded = true; app.onclick = null; save(...Object.keys(DEF)); logAct('start', L('הצטרפות ל-Orbit', 'Joined Orbit'));
      location.hash = 'home'; render();
    }
  };
}
const chipsSingle = (key, opts) => `<div class="chips" style="margin-top:10px">${opts.map(o => `<button class="chip ${S.profile[key] === o ? 'on' : ''}" data-one="${key}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
const themeName = k => ({ blossom: L('פריחה', 'Blossom'), ocean: L('אוקיינוס', 'Ocean'), peach: L('אפרסק', 'Peach'), mint: L('מנטה', 'Mint'), lilac: L('לילך', 'Lilac') }[k]);

function lockScreen(main) {
  main.insertAdjacentHTML('beforeend', `<div class="card" style="max-width:380px;margin:40px auto;text-align:center"><div style="width:48px;margin:auto">${ic('lock')}</div><h2>${L('העולם הזה נעול', 'This world is locked')}</h2><input type="password" id="pin" inputmode="numeric" placeholder="${L('קוד', 'PIN')}" style="margin:14px 0"><button class="btn p" id="unl">${L('פתיחה', 'Unlock')}</button></div>`);
  const tryU = () => { if ($('#pin').value === S.settings.meLock) { sessionStorage.setItem('meOpen', '1'); render(); } else toast(L('קוד שגוי', 'Wrong PIN')); };
  $('#unl').onclick = tryU; $('#pin').onkeydown = e => e.key === 'Enter' && tryU();
}

// ---------- modes ----------
function currentMode() {
  const st = S.settings;
  if (st.autoMode) {
    const h = new Date().getHours(), now = hm2m(nowHM());
    const ev = eventsOn(today()).find(e => hm2m(e.start) - 60 <= now && now <= hm2m(e.end));
    if (h >= 21 || h < 5) return 'bedtime';
    if (ev?.world === 'dance') return 'dance';
    if (ev?.world === 'discover') return 'shopping';
    if (ev?.world === 'school' || (new Date().getDay() < 5 && h < 15)) return 'school';
  }
  return st.mode;
}

// ---------- dashboard ----------
const WIDGETS = {
  greet: () => { const h = new Date().getHours(); const g = h < 12 ? L('בוקר טוב', 'Good morning') : h < 17 ? L('צהריים טובים', 'Good afternoon') : h < 21 ? L('ערב טוב', 'Good evening') : L('לילה טוב', 'Good night'); const evs = eventsOn(today()); const hw = S.homework.filter(x => !x.done && daysUntil(x.due) <= 1).length;
    return `<div class="card greet" style="height:100%"><p class="small">${fmtD(today())}</p><h1>${g}${S.profile.name ? ', ' + esc(S.profile.name) : ''}</h1><p>${!evs.length && !hw ? L('עוד אין כאן כלום. אפשר להתחיל מהיומן, מבית ספר או מהארון, או לספר לי הכול בפריקת מחשבות.', 'Nothing here yet. Start with your calendar, school or wardrobe, or tell me everything in a brain dump.') : L(`היום יש לך ${evs.length} אירועים ו-${hw} שיעורי בית להגשה קרובה.`, `Today: ${evs.length} events and ${hw} homework due soon.`)}</p>
    <div class="row" style="margin-top:12px"><button class="btn s" data-a="fixday">${ic('wand')}${L('תקני לי את היום', 'Fix my day')}</button><button class="btn s" data-a="brain">${ic('brain')}${L('פריקת מחשבות', 'Brain dump')}</button><button class="btn s" data-a="decide">${ic('sparkle')}${L('תחליטי בשבילי', 'Decide for me')}</button></div></div>`; },
  today: () => { const evs = eventsOn(today()); const free = freeSlots(today()); return card(L('הלו"ז של היום', "Today's schedule"), 'life', evs.length ? evs.map(e => `<div class="li"><span class="dot" style="--c:${e.color || 'var(--a2)'}"></span><span class="t">${esc(e.title)}</span><span class="muted">${e.start}–${e.end}</span></div>`).join('') + (free[0] ? `<p class="small muted" style="margin-top:6px">${L('זמן פנוי', 'Free time')}: ${free.slice(0, 2).map(f => `${f.from}–${f.to}`).join(', ')}</p>` : '') : empty(L('יום פנוי לגמרי', 'A totally free day')), 'w-life'); },
  homework: () => { const hw = S.homework.filter(x => !x.done).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5); return card(L('שיעורי בית', 'Homework'), 'school', hw.length ? hw.map(x => `<div class="li"><button class="chk" data-a="hwdone" data-id="${x.id}" aria-label="${L('סימון', 'Done')}"></button><span class="t">${esc(x.title)}<br><span class="muted small">${esc(x.subject)} · ${fmtD(x.due)}</span></span></div>`).join('') : empty(L('אין שיעורי בית פתוחים', 'No open homework')), 'w-school'); },
  exams: () => { const ex = S.exams.filter(x => daysUntil(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3); return card(L('מבחנים קרובים', 'Upcoming exams'), 'flag', ex.length ? ex.map(x => `<div class="li"><span class="t">${esc(x.subject)}<br><span class="muted small">${esc(x.topic || '')}</span></span><span class="tag">${daysUntil(x.date) === 0 ? L('היום', 'Today') : L(`בעוד ${daysUntil(x.date)} ימים`, `in ${daysUntil(x.date)}d`)}</span></div>`).join('') : empty(L('אין מבחנים קרובים', 'No exams soon')), 'w-school'); },
  outfit: () => { const o = S.outfits.find(o => o.date === today()) || null; const items = o ? o.items.map(id => S.wardrobe.find(i => i.id === id)).filter(Boolean) : suggestOutfit('בית ספר').items; return card(L('התלבושת של היום', "Today's outfit"), 'style', items.length ? `<div class="outfit">${items.map(i => `<div class="item"><div class="ph" style="--c:${i.color}">${i.photo ? `<img src="${esc(i.photo)}" alt="">` : ic('shirt')}</div><div class="nm small">${esc(i.name)}</div></div>`).join('')}</div><p class="small muted" style="margin-top:6px">${o ? L('נבחרה על ידך', 'Picked by you') : L('הצעה מבגדים נקיים בלבד', 'Suggested from clean clothes only')}</p>` : empty(L('הוסיפו בגדים לארון', 'Add clothes to your wardrobe')), 'w-style'); },
  transport: () => { const r = S.rides.filter(r => r.date >= today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]; return card(L('תחבורה', 'Transport'), 'go', r ? `<p><b>${esc(r.to)}</b> · ${fmtD(r.date)} ${esc(r.time)}</p><p class="small">${esc(r.driver || '')} · ${r.status === 'approved' ? L('אושר', 'Approved') : r.status === 'declined' ? L('נדחה', 'Declined') : L('ממתין לאישור', 'Waiting')}</p>${r.back ? `<p class="small muted">${L('חזרה', 'Return')}: ${esc(r.back)}</p>` : ''}` : empty(L('אין נסיעות מתוכננות', 'No rides planned')), 'w-go'); },
  money: () => { const m = monthMoney(); return card(L('כסף החודש', 'Money this month'), 'money', `<div class="kpi">${ils(m.bal)}</div><p class="small muted">${L('יתרה', 'Balance')} · ${L('הוצאות החודש', 'Spent this month')} ${ils(m.out)}</p><div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, m.out / Math.max(1, m.budget) * 100)}%"></i></div><p class="small muted">${L('מתוך תקציב', 'of budget')} ${ils(m.budget)}</p>`, 'w-money'); },
  song: () => { const s = dailySong(); return card(L('השיר של היום', 'Song of the day'), 'music', s ? `<p><b>${esc(s.title)}</b></p><p class="muted small">${esc(s.artist || '')}</p>` : empty(L('הוסיפו שירים בעולם המוזיקה', 'Add songs in Music')), 'w-music'); },
  habits: () => card(L('הרגלים', 'Habits'), 'check', S.habits.map(h => `<div class="li"><button class="chk ${h.log[today()] ? 'on' : ''}" data-a="habit" data-id="${h.id}">${h.log[today()] ? ic('check') : ''}</button><span class="t">${esc(h.name)}</span><span class="muted small">${streak(h)} ${L('ימים ברצף', 'day streak')}</span></div>`).join('') || empty(L('אין הרגלים', 'No habits')), 'w-life'),
  countdown: () => { const ev = [...S.events].filter(e => daysUntil(e.date) > 0 && !e.repeat).sort((a, b) => a.date.localeCompare(b.date))[0]; return card(L('ספירה לאחור', 'Countdown'), 'clock', ev ? `<div class="count">${daysUntil(ev.date)}</div><p>${L('ימים עד', 'days until')} <b>${esc(ev.title)}</b></p>` : empty(L('אין אירועים קרובים', 'Nothing coming up')), 'w-life'); },
  notebooks: () => card(L('מחברות אחרונות', 'Recent notebooks'), 'book', `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:10px">${S.notebooks.slice(0, 4).map(n => `<button class="cover" data-go="w-school" style="background:linear-gradient(135deg,${n.color},#fff)">${esc(n.title)}</button>`).join('')}</div>`, 'w-school'),
  weather: () => card(L('מזג אוויר', 'Weather'), 'sun', `<p class="small">${L('שירות מזג אוויר לא מחובר עדיין, לכן לא מוצגת תחזית. אפשר לכתוב את התחזית ידנית והיא תשמש להצעות תלבושת.', 'No weather service connected yet, so no forecast is shown. Enter it manually to tune outfit ideas.')}</p><div class="row" style="margin-top:8px"><select id="wxsel" aria-label="${L('מזג אוויר', 'Weather')}">${[['', L('לא ידוע', 'Unknown')], ['hot', L('חם', 'Hot')], ['mild', L('נעים', 'Mild')], ['cold', L('קר', 'Cold')], ['rain', L('גשום', 'Rainy')]].map(([v, l]) => `<option value="${v}" ${S.settings.wx === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`),
  ai: () => card(L('הצעות חכמות', 'Smart suggestions'), 'sparkle', suggestions().map(s => `<div class="li"><span class="t small">${esc(s.text)}</span>${s.a ? `<button class="btn s" data-a="${s.a}" data-id="${esc(s.id || '')}">${esc(s.btn)}</button>` : ''}</div>`).join('') || empty(L('הכול מסודר!', 'All set!'))),
  leave: () => { const b = beforeYouLeave(); return card(L('לפני שיוצאים', 'Before you leave'), 'bag', b ? b.html : empty(L('אין יציאות קרובות היום', 'No trips coming up today'))); },
  worlds: () => `<div class="card"><h3>${L('העולמות שלי', 'My worlds')}<span class="sp"></span><button class="btn s g" data-go="worlds">${L('הכול', 'All')}</button></h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px">${navList().map(w => `<button class="card wtile" data-go="w-${w.id}" style="padding:12px;--wc:${w.c}"><span class="ic">${ic(w.icon)}</span><b class="small">${esc(wName(w))}</b></button>`).join('')}</div></div>`,
};
const card = (title, icon, body, goTo) => `<div class="card" style="height:100%"><h3>${ic(icon)}${esc(title)}<span class="sp"></span>${goTo ? `<button class="ib" data-go="${goTo}" aria-label="${L('פתיחה', 'Open')}">${ic(S.profile.lang === 'en' ? 'right' : 'left')}</button>` : ''}</h3>${body}</div>`;
const empty = t => `<div class="empty">${esc(t)}</div>`;
export function streak(h) { let n = 0, dd = today(); if (!h.log[dd]) dd = addDays(dd, -1); while (h.log[dd]) { n++; dd = addDays(dd, -1); } return n; }
export function monthMoney() { const m = today().slice(0, 7); let bal = 0, out = 0; for (const x of S.money) { bal += x.type === 'in' ? +x.amount : -x.amount; if (x.type === 'out' && x.date.startsWith(m)) out += +x.amount; } return { bal, out, budget: Object.values(S.budget).reduce((a, b) => a + +b, 0) }; }
function dailySong() { const s = S.w.music?.songs || []; if (!s.length) return null; const n = parseD(today()).getTime() / 864e5 | 0; return s[n % s.length]; }

function suggestions() {
  const out = [];
  const free = freeSlots(today()).filter(f => hm2m(f.to) - hm2m(f.from) >= 120 && hm2m(f.to) > hm2m(nowHM()));
  if (free[0]) out.push({ text: L(`יש לך זמן פנוי היום ${free[0].from}–${free[0].to}. רוצה שאתכנן משהו?`, `You are free today ${free[0].from}–${free[0].to}. Plan something?`), a: 'opportunity', btn: L('תכנני', 'Plan') });
  for (const x of S.exams.filter(x => daysUntil(x.date) >= 0 && daysUntil(x.date) <= 7)) if (!S.tasks.some(t => t.examId === x.id)) out.push({ text: L(`מבחן ב${x.subject} בעוד ${daysUntil(x.date)} ימים ואין עדיין תוכנית למידה.`, `${x.subject} exam in ${daysUntil(x.date)} days, no study plan yet.`), a: 'studyplan', id: x.id, btn: L('ליצור תוכנית', 'Make plan') });
  for (const e of S.events.filter(e => daysUntil(e.date) >= 0 && daysUntil(e.date) <= 7 && ['dance', 'social'].includes(e.world))) {
    const need = e.world === 'dance' ? S.wardrobe.filter(i => i.cat === 'בגדי ריקוד' && ['laundry', 'worn', 'drying'].includes(i.status)) : [];
    for (const i of need) out.push({ text: L(`"${i.name}" ${i.status === 'laundry' ? 'בכביסה' : 'לא נקי'} ויש לך "${e.title}" ב${fmtD(e.date)}. כדאי לכבס עד אז.`, `"${i.name}" is not clean and you have "${e.title}" on ${fmtD(e.date)}.`), a: 'wash', id: i.id, btn: L('לכביסה', 'Wash') });
  }
  for (const f of S.friends.filter(f => f.bday && daysUntil(nextBday(f.bday)) <= 14)) if (!S.gifts.some(g => g.friend === f.id && g.status === 'bought')) out.push({ text: L(`יום ההולדת של ${f.name} בעוד ${daysUntil(nextBday(f.bday))} ימים.`, `${f.name}'s birthday in ${daysUntil(nextBday(f.bday))} days.`), a: 'gift', id: f.id, btn: L('רעיונות למתנה', 'Gift ideas') });
  const m = monthMoney(); if (m.out > m.budget * .8 && m.budget) out.push({ text: L('הוצאת כבר יותר מ-80% מהתקציב החודשי.', 'Over 80% of the monthly budget is spent.') });
  for (const o of S.owe.filter(o => o.dir === 'i_owe')) out.push({ text: L(`עוד לא החזרת ל${o.who} ${ils(o.amount)}.`, `You still owe ${o.who} ${ils(o.amount)}.`), a: 'paid', id: o.id, btn: L('החזרתי', 'Paid') });
  return out.slice(0, 5);
}
export const nextBday = b => { const t = today(); let y = +t.slice(0, 4); let s = `${y}${b.slice(4)}`; if (s < t) s = `${y + 1}${b.slice(4)}`; return s; };

let editDash = false;
function home(main) {
  const mode = currentMode(); const st = S.settings; const allowed = st.modes[mode]?.w;
  // a widget shows only when its world is turned on
  const WW = { homework: 'school', exams: 'school', notebooks: 'school', outfit: 'style', transport: 'go', money: 'money', song: 'music', habits: 'life', countdown: 'life', today: 'life', leave: 'life' };
  const ws = st.widgets.filter(([k]) => WIDGETS[k] && (!allowed || allowed.includes(k)) && (!WW[k] || st.active[WW[k]]) && !(k === 'worlds' && !navList().length));
  if (!navList().length) main.insertAdjacentHTML('beforeend', `<div class="card" style="margin-bottom:16px;text-align:center"><h3 style="justify-content:center">${ic('builder')}${L('עוד אין לך עולמות', 'No worlds yet')}</h3><p class="muted">${L('בוחרים אילו עולמות להפעיל, וכל עולם שמפעילים מופיע כאן במסך הבית ובתפריט.', 'Choose which worlds to turn on. Each one appears here and in the menu.')}</p><button class="btn p" data-go="worlds" style="margin-top:8px">${ic('plus')}${L('בחירת עולמות', 'Choose worlds')}</button></div>`);
  main.insertAdjacentHTML('beforeend', `<div class="row" style="margin-bottom:14px"><div class="pill-row" style="flex:1">${Object.entries(st.modes).map(([k, m]) => `<button class="chip ${mode === k ? 'on' : ''}" data-a="mode" data-id="${k}">${esc(L(m.he, m.en))}</button>`).join('')}</div>
    <button class="btn s ${editDash ? 'p' : ''}" data-a="editdash">${ic('grip')}${editDash ? L('סיום עריכה', 'Done') : L('עריכת מסך', 'Edit layout')}</button></div>
    ${st.autoMode ? `<p class="small muted" style="margin:-6px 0 12px">${L('מצב אוטומטי לפי היומן והשעה', 'Mode switches automatically from your calendar')}</p>` : ''}
    <div class="grid dash" id="dash">${ws.map(([k, sz]) => `<div class="w-${sz}" data-w="${k}" ${editDash ? 'draggable="true"' : ''}>${editDash ? `<div class="row" style="margin-bottom:4px"><span class="handle">${ic('grip')}</span><button class="btn s" data-a="wup" data-id="${k}" aria-label="${L('למעלה', 'Up')}">${ic('up')}</button><button class="btn s" data-a="wdn" data-id="${k}" aria-label="${L('למטה', 'Down')}">${ic('down')}</button><select data-size="${k}" aria-label="${L('גודל', 'Size')}" style="width:auto;min-height:36px">${['s', 'm', 'l', 'xl'].map(z => `<option ${z === sz ? 'selected' : ''} value="${z}">${{ s: L('קטן', 'Small'), m: L('בינוני', 'Medium'), l: L('גדול', 'Large'), xl: L('רוחב מלא', 'Full') }[z]}</option>`).join('')}</select><button class="btn s d" data-a="whide" data-id="${k}">${ic('x')}</button></div>` : ''}${WIDGETS[k]()}</div>`).join('')}</div>
    ${editDash ? `<div class="card" style="margin-top:16px"><h3>${L('להוסיף ווידג׳טים', 'Add widgets')}</h3><div class="chips">${Object.keys(WIDGETS).filter(k => !st.widgets.some(w => w[0] === k)).map(k => `<button class="chip" data-a="wadd" data-id="${k}">+ ${k}</button>`).join('') || `<span class="muted small">${L('כל הווידג׳טים מוצגים', 'All widgets shown')}</span>`}</div></div>` : ''}`);
  const dash = $('#dash');
  bindActions(main, {
    mode: id => { st.mode = id; st.autoMode = false; save('settings'); render(); },
    editdash: () => { editDash = !editDash; render(); },
    wup: id => { const i = st.widgets.findIndex(w => w[0] === id); if (i > 0) { [st.widgets[i - 1], st.widgets[i]] = [st.widgets[i], st.widgets[i - 1]]; save('settings'); render(); } },
    wdn: id => { const i = st.widgets.findIndex(w => w[0] === id); if (i < st.widgets.length - 1) { [st.widgets[i + 1], st.widgets[i]] = [st.widgets[i], st.widgets[i + 1]]; save('settings'); render(); } },
    whide: id => { st.widgets = st.widgets.filter(w => w[0] !== id); save('settings'); render(); },
    wadd: id => { st.widgets.push([id, 'm']); save('settings'); render(); },
    hwdone: id => { const h = S.homework.find(x => x.id === id); h.done = true; save('homework'); logAct('homework', L('הגשת: ', 'Done: ') + h.title, 'school'); toast(L('כל הכבוד!', 'Nice!')); render(); },
    habit: id => { const h = S.habits.find(x => x.id === id); h.log[today()] = !h.log[today()]; if (!h.log[today()]) delete h.log[today()]; else logAct('habit', h.name, 'life'); save('habits'); render(); },
    fixday: () => fixMyDay(ctx), brain: () => go('w-brain'), decide: () => decideTool(ctx),
    opportunity: () => openAssistant(L('יש לי זמן פנוי היום. תציעי לי משהו שמתאים לתחומי העניין, לתקציב וללו"ז שלי, כולל איך להגיע.', 'I have free time today. Suggest something that fits my interests, budget and schedule, including how to get there.')),
    studyplan: id => { const x = S.exams.find(e => e.id === id); applyActions([{ type: 'studyplan', examId: id, subject: x.subject, date: x.date }]); render(); },
    wash: id => { const i = S.wardrobe.find(x => x.id === id); i.status = 'laundry'; i.washBy = today(); save('wardrobe'); applyActions([{ type: 'task', title: L(`לכבס: ${i.name}`, `Wash: ${i.name}`), due: today(), world: 'style' }]); render(); },
    gift: () => go('w-social'), paid: id => { S.owe = S.owe.filter(o => o.id !== id); save('owe'); toast(L('עודכן', 'Updated')); render(); },
  });
  main.addEventListener('change', e => { if (e.target.dataset.size) { const w = st.widgets.find(w => w[0] === e.target.dataset.size); w[1] = e.target.value; save('settings'); render(); } if (e.target.id === 'wxsel') { st.wx = e.target.value; save('settings'); render(); } });
  if (editDash) {
    let src;
    dash.addEventListener('dragstart', e => { src = e.target.closest('[data-w]')?.dataset.w; });
    dash.addEventListener('dragover', e => { e.preventDefault(); $$('.drag-over', dash).forEach(x => x.classList.remove('drag-over')); e.target.closest('[data-w]')?.classList.add('drag-over'); });
    dash.addEventListener('drop', e => { e.preventDefault(); const dst = e.target.closest('[data-w]')?.dataset.w; if (!src || !dst || src === dst) return; const a = st.widgets, i = a.findIndex(w => w[0] === src), j = a.findIndex(w => w[0] === dst); const [m] = a.splice(i, 1); a.splice(j, 0, m); save('settings'); render(); });
  }
}

// ---------- all worlds page (order, activate) ----------
function worldsPage(main) {
  const st = S.settings;
  main.insertAdjacentHTML('beforeend', `<p class="muted" style="margin-bottom:12px">${L('גררו לשינוי הסדר, או השתמשו בחיצים. כבו עולמות שלא צריך.', 'Drag or use arrows to reorder. Turn off worlds you do not need.')}</p>
  <div class="grid" id="wl">${st.order.map(id => WORLDS.find(w => w.id === id)).filter(Boolean).map(w => `<div class="card wtile" draggable="true" data-wid="${w.id}" style="--wc:${w.c};${st.active[w.id] ? '' : 'opacity:.5'}"><div class="row" style="width:100%"><span class="ic">${ic(w.icon)}</span><span class="sp"></span><button class="ib" data-a="up" data-id="${w.id}" aria-label="${L('הקדמה', 'Move up')}">${ic('up')}</button><button class="ib" data-a="dn" data-id="${w.id}" aria-label="${L('הזזה אחורה', 'Move down')}">${ic('down')}</button></div><b>${esc(wName(w))}</b><div class="row" style="width:100%"><button class="btn s p" data-go="w-${w.id}" ${st.active[w.id] ? '' : 'disabled'}>${L('כניסה', 'Open')}</button><button class="btn s" data-a="tog" data-id="${w.id}">${st.active[w.id] ? L('כיבוי', 'Turn off') : L('הפעלה', 'Turn on')}</button></div></div>`).join('')}
  ${S.custom.map(c => `<div class="card wtile" style="--wc:${c.color}"><span class="ic">${ic(c.icon || 'builder')}</span><b>${esc(c.name)}</b><span class="small muted">${c.archived ? L('בארכיון', 'Archived') : L('עולם אישי', 'Custom world')}</span><button class="btn s p" data-go="w-${c.id}">${L('כניסה', 'Open')}</button></div>`).join('')}</div>`);
  bindActions(main, {
    tog: id => { st.active[id] = !st.active[id]; save('settings'); toast(st.active[id] ? L('העולם נוסף למסך הבית ולתפריט', 'World added to your home and menu') : L('העולם הוסר מהמסך. המידע שבו נשמר', 'World removed. Its data is kept')); render(); },
    up: id => { const i = st.order.indexOf(id); if (i > 0) { st.order.splice(i, 1); st.order.splice(i - 1, 0, id); save('settings'); render(); } },
    dn: id => { const i = st.order.indexOf(id); if (i < st.order.length - 1) { st.order.splice(i, 1); st.order.splice(i + 1, 0, id); save('settings'); render(); } },
  });
  let src; const wl = $('#wl');
  wl.addEventListener('dragstart', e => src = e.target.closest('[data-wid]')?.dataset.wid);
  wl.addEventListener('dragover', e => e.preventDefault());
  wl.addEventListener('drop', e => { const dst = e.target.closest('[data-wid]')?.dataset.wid; if (!src || !dst || src === dst) return; const o = st.order; o.splice(o.indexOf(src), 1); o.splice(o.indexOf(dst), 0, src); save('settings'); render(); });
}

// ---------- settings ----------
function prefs(main) {
  const st = S.settings, P = S.profile;
  const sel = (id, opts, v) => `<select id="${id}">${opts.map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  main.insertAdjacentHTML('beforeend', `<div class="grid">
  ${accountCard()}
  <div class="card"><h3>${ic('creative')}${L('עיצוב', 'Design')}</h3><div class="col">
    <div class="chips">${Object.entries(THEMES).map(([k, t]) => `<button class="chip ${st.theme === k ? 'on' : ''}" data-a="theme" data-id="${k}" style="background:linear-gradient(135deg,${t[0]},${t[2]});color:#2a2540">${themeName(k)}</button>`).join('')}</div>
    <label class="f">${L('צבע הדגשה', 'Accent colour')}<input type="color" id="pacc" value="${st.accent || THEMES[st.theme][4]}" style="width:70px;height:44px;border:0;background:none"></label>
    <label class="f">${L('מצב תצוגה', 'Appearance')}${sel('pdark', [['auto', L('לפי המכשיר', 'Auto')], ['light', L('בהיר', 'Light')], ['dark', L('כהה', 'Dark')]], st.dark)}</label>
    <label class="f">${L('גופן', 'Font')}${sel('pfont', [['Rubik', 'Rubik'], ['Heebo', 'Heebo'], ['Assistant', 'Assistant'], ['Varela Round', 'Varela Round'], ['Secular One', 'Secular One']], st.font)}</label>
    <label class="f">${L('רקע', 'Background')}${sel('pbg', [['aurora', L('הילה מונפשת', 'Animated aurora')], ['plain', L('שיפוע פשוט', 'Plain gradient')]], st.bg)}</label>
    <label class="row"><input type="checkbox" id="panim" ${st.anim ? 'checked' : ''} style="width:22px;height:22px">${L('אנימציות', 'Animations')}</label></div></div>
  <div class="card"><h3>${ic('sparkle')}${L('העוזר האישי', 'Assistant')}</h3><div class="col">
    <label class="f">${L('שם', 'Name')}<input type="text" id="painame" value="${esc(st.aiName)}"></label>
    <label class="f">${L('אישיות', 'Personality')}${sel('paip', [['חמה ומעודדת', L('חמה ומעודדת', 'Warm and encouraging')], ['מצחיקה וקלילה', L('מצחיקה וקלילה', 'Funny and light')], ['עניינית וקצרה', L('עניינית וקצרה', 'Brief and to the point')], ['מאמנת עם מוטיבציה', L('מאמנת עם מוטיבציה', 'Motivating coach')]], st.aiPersona)}</label>
    <label class="row"><input type="checkbox" id="pmem" ${st.memory ? 'checked' : ''} style="width:22px;height:22px">${L('לזכור העדפות שלי בשיחות', 'Remember my preferences')}</label>
    <p class="small muted">${L('לאילו עולמות לעוזר יש גישה:', 'Worlds the assistant may read:')}</p>
    <div class="chips">${WORLDS.map(w => `<button class="chip ${st.aiAccess[w.id] ? 'on' : ''}" data-a="acc" data-id="${w.id}">${esc(wName(w))}</button>`).join('')}</div>
    <p class="small muted">${L('עולם "אני" (יומן אישי) כבוי כברירת מחדל ונשאר פרטי.', 'The Me world (diary) is off by default and stays private.')}</p></div></div>
  <div class="card"><h3>${ic('me')}${L('פרופיל ושפה', 'Profile and language')}</h3><div class="col">
    <label class="f">${L('שם', 'Name')}<input type="text" id="pname" value="${esc(P.name)}"></label>
    <label class="f">${L('שפה', 'Language')}${sel('plang', [['he', 'עברית'], ['en', 'English']], P.lang)}</label>
    <label class="f">${L('תחומי עניין (מופרדים בפסיק)', 'Interests (comma separated)')}<input type="text" id="pint" value="${esc(P.interests.join(', '))}"></label>
    <label class="f">${L('סגנון', 'Style')}<input type="text" id="pstyle" value="${esc(P.style)}"></label>
    <label class="f">${L('קוד לנעילת עולם "אני" (ריק = ללא נעילה)', 'PIN for the Me world (empty = none)')}<input type="password" id="ppin" inputmode="numeric" value="${esc(st.meLock)}"></label>
    <button class="btn" data-a="reob">${L('להתחיל שוב את ההיכרות', 'Redo onboarding')}</button></div></div>
  <div class="card"><h3>${ic('grip')}${L('מצבים וווידג׳טים', 'Modes and widgets')}</h3><div class="col">
    <label class="row"><input type="checkbox" id="pauto" ${st.autoMode ? 'checked' : ''} style="width:22px;height:22px">${L('מעבר אוטומטי בין מצבים לפי היומן', 'Switch modes automatically from the calendar')}</label>
    ${Object.entries(st.modes).filter(([k]) => k !== 'all').map(([k, m]) => `<div><b class="small">${esc(L(m.he, m.en))}</b><div class="chips" style="margin-top:4px">${Object.keys(WIDGETS).map(w => `<button class="chip small ${m.w.includes(w) ? 'on' : ''}" style="min-height:32px;padding:4px 10px" data-a="mw" data-id="${k}|${w}">${w}</button>`).join('')}</div></div>`).join('')}
    <button class="btn" data-a="newmode">${ic('plus')}${L('מצב חדש', 'New mode')}</button>
    <p class="small muted">${L('ווידג׳טים למסך הבית של הטלפון: דפדפנים לא מאפשרים לאתר ליצור ווידג׳ט מקורי. אפשר להוסיף את Orbit למסך הבית (שיתוף ← הוספה למסך הבית) ולהשתמש בווידג׳טים שבתוך האפליקציה.', 'Native phone widgets are not available to web apps. Add Orbit to your home screen (Share → Add to Home Screen) and use the in-app widgets.')}</p></div></div>
  <div class="card"><h3>${ic('lock')}${L('פרטיות ונתונים', 'Privacy and data')}</h3><div class="col">
    <p class="small">${sync.on ? L('הנתונים שמורים במכשיר ומסונכרנים לחשבון Claude שלך באופן פרטי.', 'Data is saved on this device and synced privately to your Claude account.') : L('הנתונים שמורים במכשיר הזה (גם בלי אינטרנט).', 'Data is saved on this device (works offline).')}</p>
    <p class="small muted">${L('אף הודעה לא נשלחת, אף רכישה לא מתבצעת ושום מיקום לא משותף בלי אישור שלך.', 'No messages, purchases or location sharing ever happen without your approval.')}</p>
    <button class="btn" data-a="export">${ic('copy')}${L('העתקת גיבוי של כל הנתונים', 'Copy a backup of all data')}</button>
    <button class="btn" data-a="import">${ic('down')}${L('שחזור מגיבוי', 'Restore from backup')}</button>
    <button class="btn" data-a="clearsample">${L('מחיקת התוכן לדוגמה', 'Remove sample content')}</button>
    <button class="btn d" data-a="wipe">${ic('trash')}${L('מחיקת כל הנתונים', 'Delete all data')}</button></div></div>
  </div>`);
  const ch = (id, fn) => $('#' + id).addEventListener('change', e => { fn(e.target); save('settings', 'profile'); applyTheme(); });
  ch('pacc', t => st.accent = t.value); ch('pdark', t => st.dark = t.value); ch('pfont', t => st.font = t.value); ch('pbg', t => st.bg = t.value); ch('panim', t => st.anim = t.checked);
  ch('painame', t => st.aiName = t.value || 'נובה'); ch('paip', t => st.aiPersona = t.value); ch('pmem', t => st.memory = t.checked); ch('pname', t => P.name = t.value); ch('plang', t => { P.lang = t.value; render(); });
  ch('pint', t => P.interests = t.value.split(',').map(s => s.trim()).filter(Boolean)); ch('pstyle', t => P.style = t.value); ch('ppin', t => st.meLock = t.value); ch('pauto', t => st.autoMode = t.checked);
  bindActions(main, {
    ...wireAccount(main, () => render()),
    theme: id => { st.theme = id; st.accent = ''; save('settings'); render(); },
    acc: (id, el) => { st.aiAccess[id] = !st.aiAccess[id]; el.classList.toggle('on'); save('settings'); },
    mw: (id, el) => { const [m, w] = id.split('|'); const a = st.modes[m].w; const i = a.indexOf(w); i < 0 ? a.push(w) : a.splice(i, 1); el.classList.toggle('on'); save('settings'); },
    newmode: async () => { const r = await formBox(L('מצב חדש', 'New mode'), [{ k: 'n', label: L('שם המצב', 'Mode name') }]); if (r?.n) { st.modes['m' + uid()] = { he: r.n, en: r.n, w: ['greet', 'today', 'worlds'] }; save('settings'); render(); } },
    reob: () => { P.onboarded = false; ob = 0; save('profile'); render(); },
    export: async () => { try { await navigator.clipboard.writeText(exportJSON()); toast(L('הגיבוי הועתק. הדביקו אותו בקובץ או בהערה שמורה.', 'Backup copied. Paste it somewhere safe.')); } catch { modal(`<h3>${L('גיבוי', 'Backup')}</h3><textarea style="height:300px">${esc(exportJSON())}</textarea><button class="btn" data-close>${L('סגירה', 'Close')}</button>`); } },
    import: async () => { const r = await formBox(L('שחזור מגיבוי', 'Restore'), [{ k: 'j', label: L('הדביקו כאן את הגיבוי', 'Paste the backup here'), type: 'textarea' }]); if (!r?.j) return; try { const o = JSON.parse(r.j); for (const [k, v] of Object.entries(o)) { S[k] = v; save(k); } toast(L('שוחזר', 'Restored')); render(); } catch { toast(L('הגיבוי לא תקין', 'Invalid backup')); } },
    clearsample: async () => { if (!await confirmBox(L('למחוק את כל התוכן לדוגמה (אירועים, בגדים, ציונים, כסף ועוד)?', 'Remove all sample content?'), L('מחיקה', 'Remove'))) return; for (const k of ['events', 'tasks', 'exams', 'homework', 'grades', 'cards', 'wardrobe', 'money', 'savings', 'owe', 'diary', 'friends', 'rides', 'gifts']) { S[k] = S[k].filter(x => !/^(e|t|x|hw|g|c|i|m|s|o|dy|f|r|gf)\d+$/.test(x.id)); save(k); } toast(L('נמחק', 'Removed')); render(); },
    wipe: async () => { if (!await confirmBox(L('למחוק לצמיתות את כל הנתונים ב-Orbit? אי אפשר לבטל.', 'Permanently delete all Orbit data? This cannot be undone.'), L('מחיקה לצמיתות', 'Delete forever'))) return; await wipeAll(); location.hash = ''; location.reload(); },
  });
}

// ---------- universal search ----------
export function searchAll(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const ok = () => true; const hit = s => String(s || '').toLowerCase().includes(q); const R = [];
  if (ok('life')) { S.events.filter(e => hit(e.title) || hit(e.place)).forEach(e => R.push(['life', e.title, fmtD(e.date) + ' ' + e.start, 'w-life'])); S.tasks.filter(t => hit(t.title)).forEach(t => R.push(['life', t.title, L('משימה', 'Task'), 'w-life'])); }
  if (ok('school')) { S.homework.filter(h => hit(h.title) || hit(h.subject)).forEach(h => R.push(['school', h.title, h.subject, 'w-school'])); S.exams.filter(x => hit(x.subject) || hit(x.topic)).forEach(x => R.push(['school', L('מבחן: ', 'Exam: ') + x.subject, fmtD(x.date), 'w-school'])); S.notebooks.forEach(n => { if (hit(n.title)) R.push(['school', n.title, L('מחברת', 'Notebook'), 'w-school']); n.pages.forEach(p => { if (hit(p.title) || hit(S['pg_' + p.id]?.text)) R.push(['school', p.title, n.title, 'w-school']); }); }); S.cards.filter(c => hit(c.q) || hit(c.a)).forEach(c => R.push(['school', c.q, L('כרטיסייה', 'Flashcard'), 'w-school'])); }
  if (ok('style')) S.wardrobe.filter(i => hit(i.name) || hit(i.cat) || hit(i.brand)).forEach(i => R.push(['style', i.name, i.cat, 'w-style']));
  if (ok('money')) S.money.filter(m => hit(m.note) || hit(m.cat)).forEach(m => R.push(['money', m.note || m.cat, ils(m.amount) + ' · ' + fmtD(m.date), 'w-money']));
  if (ok('social')) S.friends.filter(f => hit(f.name)).forEach(f => R.push(['social', f.name, L('חברה', 'Friend'), 'w-social']));
  if (ok('me') && !S.settings.meLock) S.diary.filter(x => hit(x.text)).forEach(x => R.push(['me', x.text.slice(0, 60), fmtD(x.date), 'w-me']));
  for (const [wid, secs] of Object.entries(S.w)) if (ok(wid)) for (const [sec, items] of Object.entries(secs)) if (Array.isArray(items)) items.forEach(it => { const txt = Object.values(it).filter(v => typeof v === 'string' && !v.startsWith('data:')).join(' '); if (hit(txt)) R.push([wid, it.title || it.name || it.text || txt.slice(0, 50), sec, 'w-' + wid]); });
  return R;
}
function searchPage(main) {
  const q0 = sessionStorage.getItem('q') || '';
  main.insertAdjacentHTML('beforeend', `<input type="search" id="sq" value="${esc(q0)}" placeholder="${L('מה לחפש?', 'Search for…')}"><div id="sr" class="card" style="margin-top:14px"></div>`);
  const run = () => { const q = $('#sq').value; sessionStorage.setItem('q', q); const R = searchAll(q); $('#sr').innerHTML = q ? (R.length ? R.map(([w, t, s, g]) => { const W = WORLDS.find(x => x.id === w); return `<button class="li" data-go="${g}" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);cursor:pointer;text-align:start"><span class="tag" style="background:${W?.c || 'var(--a2)'};color:#2a2540">${esc(W ? wName(W) : w)}</span><span class="t">${esc(t)}</span><span class="muted small">${esc(s)}</span></button>`; }).join('') : empty(L('לא נמצא כלום', 'Nothing found'))) : empty(L('חיפוש באירועים, שיעורי בית, מחברות, בגדים, כסף, חברים ועוד', 'Search events, homework, notebooks, clothes, money, friends and more')); };
  $('#sq').oninput = run; run(); $('#sq').focus();
}

// ---------- time machine ----------
function timeMachine(main) {
  const day = sessionStorage.getItem('tm') || addDays(today(), -1);
  const evs = eventsOn(day), logs = S.log.filter(l => l.d === day), outfit = S.outfits.find(o => o.date === day), money = S.money.filter(m => m.date === day);
  const pages = S.notebooks.flatMap(n => n.pages.filter(p => p.d === day).map(p => ({ ...p, nb: n.title })));
  const worn = S.wardrobe.filter(i => i.worn?.includes(day)); const diary = S.settings.meLock ? [] : S.diary.filter(x => x.date === day);
  const habits = S.habits.filter(h => h.log[day]); const memories = (S.w.me?.memories || []).filter(m => m.date === day); const songs = (S.w.music?.journal || []).filter(m => m.date === day);
  const sec = (t, i, body) => body ? `<div class="card"><h3>${ic(i)}${t}</h3>${body}</div>` : '';
  main.insertAdjacentHTML('beforeend', `<div class="row" style="margin-bottom:14px"><button class="ib" data-a="prev" aria-label="${L('יום קודם', 'Previous day')}">${ic(S.profile.lang === 'en' ? 'left' : 'right')}</button><input type="date" id="tmd" value="${day}" style="max-width:200px"><button class="ib" data-a="next" aria-label="${L('יום הבא', 'Next day')}">${ic(S.profile.lang === 'en' ? 'right' : 'left')}</button><h2 style="margin-inline-start:8px">${fmtD(day)}</h2></div>
  <div class="grid">${sec(L('פעילויות', 'Activities'), 'life', evs.map(e => `<div class="li"><span class="dot" style="--c:${e.color}"></span><span class="t">${esc(e.title)}</span><span class="muted small">${e.start}</span></div>`).join(''))}
  ${sec(L('מה לבשתי', 'What I wore'), 'style', (outfit ? outfit.items.map(id => S.wardrobe.find(i => i.id === id)).filter(Boolean) : worn).map(i => `<span class="tag" style="margin:2px">${esc(i.name)}</span>`).join(''))}
  ${sec(L('מחברות', 'Notes'), 'book', pages.map(p => `<div class="li"><span class="t">${esc(p.title)}</span><span class="muted small">${esc(p.nb)}</span></div>`).join(''))}
  ${sec(L('כסף', 'Money'), 'money', money.map(m => `<div class="li"><span class="t">${esc(m.note || m.cat)}</span><span>${m.type === 'in' ? '+' : '-'}${ils(m.amount)}</span></div>`).join(''))}
  ${sec(L('הרגלים שהושלמו', 'Habits done'), 'check', habits.map(h => `<span class="tag" style="margin:2px">${esc(h.name)}</span>`).join(''))}
  ${sec(L('יומן וזיכרונות', 'Diary and memories'), 'me', [...diary.map(x => `<p>${esc(x.text)}</p>`), ...memories.map(m => `<p>${esc(m.title || m.text)}</p>`)].join(''))}
  ${sec(L('מוזיקה', 'Music'), 'music', songs.map(s => `<p>${esc(s.title)}</p>`).join(''))}
  ${sec(L('מה עשיתי', 'What I did'), 'star', logs.map(l => `<div class="li"><span class="t small">${esc(l.text)}</span></div>`).join(''))}</div>
  ${!evs.length && !logs.length && !worn.length && !pages.length && !money.length ? empty(L('לא נשמר מידע ביום הזה', 'Nothing was saved on this day')) : ''}`);
  const set = v => { sessionStorage.setItem('tm', v); render(); };
  $('#tmd').onchange = e => set(e.target.value);
  bindActions(main, { prev: () => set(addDays(day, -1)), next: () => set(addDays(day, 1)) });
}

// ---------- wrapped ----------
function wrapped(main) {
  const per = sessionStorage.getItem('wrap') || 'week'; const n = { week: 7, month: 30, year: 365 }[per]; const from = addDays(today(), -n + 1);
  const inR = x => x >= from && x <= today();
  const logs = S.log.filter(l => inR(l.d)); const ev = S.events.filter(e => inR(e.date)); const spent = S.money.filter(m => m.type === 'out' && inR(m.date)).reduce((a, m) => a + +m.amount, 0);
  const wornCount = {}; S.wardrobe.forEach(i => (i.worn || []).filter(inR).forEach(() => wornCount[i.id] = (wornCount[i.id] || 0) + 1));
  const fav = Object.entries(wornCount).sort((a, b) => b[1] - a[1])[0]; const favItem = fav && S.wardrobe.find(i => i.id === fav[0]);
  const hw = logs.filter(l => l.type === 'homework').length, hab = S.habits.reduce((a, h) => a + Object.keys(h.log).filter(inR).length, 0);
  const pages = S.notebooks.reduce((a, nb) => a + nb.pages.filter(p => inR(p.d)).length, 0);
  const goalsDone = (S.w.bucket?.goals || []).filter(g => g.done && inR(g.doneAt || '')).length;
  const slides = [[L('פעולות ב-Orbit', 'Things you did'), logs.length, 'star'], [L('אירועים ביומן', 'Events'), ev.length, 'life'], [L('שיעורי בית שהוגשו', 'Homework done'), hw, 'school'], [L('עמודי מחברת', 'Notebook pages'), pages, 'book'], [L('ימי הרגלים', 'Habit check-ins'), hab, 'check'], [L('הוצאות', 'Spent'), ils(spent), 'money'], [L('הפריט האהוב', 'Favourite piece'), favItem ? favItem.name : '—', 'style'], [L('חלומות שהוגשמו', 'Dreams achieved'), goalsDone, 'bucket']];
  main.insertAdjacentHTML('beforeend', `<div class="tabs">${[['week', L('שבוע', 'Week')], ['month', L('חודש', 'Month')], ['year', L('שנה', 'Year')]].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-a="per" data-id="${k}">${l}</button>`).join('')}</div>
  <div style="display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px" id="wrs">${slides.map(([t, v, i]) => `<div class="card wrap-slide" style="flex:0 0 min(320px,85%);scroll-snap-align:center"><div style="width:40px">${ic(i)}</div><div class="kpi">${esc(String(v))}</div><p>${esc(t)}</p></div>`).join('')}</div>
  <div class="row"><button class="btn" data-a="pv">${ic(S.profile.lang === 'en' ? 'left' : 'right')}</button><button class="btn" data-a="nx">${ic(S.profile.lang === 'en' ? 'right' : 'left')}</button><span class="sp"></span><button class="btn p" data-a="aiw">${ic('sparkle')}${L('סיכום אישי מ', 'Personal recap from ')}${esc(S.settings.aiName)}</button></div><div id="aiwout" class="card" style="margin-top:14px" hidden></div>`);
  const wrs = $('#wrs'); const step = dir => wrs.scrollBy({ left: dir * 330 * (S.profile.lang === 'en' ? 1 : -1), behavior: 'smooth' });
  bindActions(main, { per: id => { sessionStorage.setItem('wrap', id); render(); }, pv: () => step(-1), nx: () => step(1),
    aiw: async () => { const o = $('#aiwout'); o.hidden = false; o.textContent = '…'; try { const r = await ask(`${persona()}\nכתבי סיכום ${per === 'week' ? 'שבועי' : per === 'month' ? 'חודשי' : 'שנתי'} קצר, חם ומעודד (5-7 שורות) לנערה על סמך הנתונים: ${JSON.stringify(slides.map(s => [s[0], s[1]]))}. יומן פעולות: ${logs.slice(0, 40).map(l => l.text).join('; ')}`, { onText: ({ text }) => o.textContent = text }); o.textContent = r.text; } catch (e) { o.textContent = aiErr(e); } } });
}

// ---------- assistant ----------
export const persona = () => `את ${S.settings.aiName}, העוזרת האישית באפליקציית Orbit של ${S.profile.name || 'המשתמשת'}, נערה. סגנון: ${S.settings.aiPersona}. עני ב${S.profile.lang === 'en' ? 'אנגלית' : 'עברית'}, בקצרה וברורה. אל תמציאי מחירים, שעות פתיחה, מלאי או לוחות זמנים של תחבורה ציבורית: אם אין לך מידע מאומת, אמרי זאת והציעי לבדוק. אל תשלחי הודעות, אל תבצעי רכישות ואל תשתפי מיקום: רק הציעי.`;
export function ctxText() {
  const a = S.settings.aiAccess, out = [`היום: ${today()} (יום ${dayName(new Date().getDay())}), שעה ${nowHM()}.`];
  const P = S.profile; if (S.settings.memory) out.push(`פרופיל: תחומי עניין ${P.interests.join(', ')}; סגנון ${P.style}; תחבורה ${P.transport.join(', ')}; שגרה: ${P.routine}; מטרות: ${P.goals}.`);
  if (a.life) out.push('יומן 14 יום: ' + Array.from({ length: 14 }, (_, i) => addDays(today(), i)).map(dd => { const e = eventsOn(dd); return e.length ? `${dd}: ${e.map(x => `${x.title} ${x.start}-${x.end}`).join(', ')}` : ''; }).filter(Boolean).join(' | '));
  if (a.life) out.push('משימות פתוחות: ' + S.tasks.filter(t => !t.done).map(t => `${t.title} (עד ${t.due})`).join(', '));
  if (a.school) out.push('מבחנים: ' + S.exams.map(x => `${x.subject} ${x.date} ${x.topic}`).join(', ') + '. שיעורי בית: ' + S.homework.filter(h => !h.done).map(h => `${h.subject}: ${h.title} עד ${h.due}`).join(', ') + '. מערכת שעות: ' + JSON.stringify(S.timetable));
  if (a.school && bookText()) out.push(bookText());
  if (a.style) out.push('ארון (רק זמינים): ' + S.wardrobe.filter(i => i.status === 'clean' || i.status === 'worn').map(i => `${i.name} [${i.cat}]`).join(', ') + '. לא זמינים: ' + S.wardrobe.filter(i => !['clean', 'worn'].includes(i.status)).map(i => `${i.name} (${i.status})`).join(', '));
  if (a.money) { const m = monthMoney(); out.push(`כסף: יתרה ${m.bal}₪, הוצאות החודש ${m.out}₪ מתוך תקציב ${m.budget}₪. חובות: ${S.owe.map(o => `${o.dir === 'i_owe' ? 'אני חייבת ל' : 'חייבים לי '}${o.who} ${o.amount}₪`).join(', ')}. חסכונות: ${S.savings.map(s => `${s.name} ${s.saved}/${s.target}`).join(', ')}`); }
  if (a.social) out.push('חברות: ' + S.friends.map(f => `${f.name} (תחומי עניין: ${f.interests}; תקציב ${f.budget}; ימים פנויים ${(f.free || []).map(i => DAYS_HE_(i)).join('/')}; יום הולדת ${f.bday})`).join('; '));
  if (a.go) out.push('הסעות: ' + S.rides.map(r => `${r.date} ${r.time} ${r.to} ${r.driver} ${r.status}`).join(', '));
  if (a.dance) out.push('ריקוד: ' + JSON.stringify((S.w.dance?.goals || []).map(g => g.title)));
  if (a.me && S.settings.aiAccess.me) out.push('יומן אישי אחרון: ' + S.diary.slice(0, 3).map(x => x.text).join(' | '));
  return out.join('\n');
}
const DAYS_HE_ = i => ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'][i];
export const ACTION_SCHEMA = `כל פעולה היא אובייקט עם type ואחד מהמבנים:
event {title,date:"YYYY-MM-DD",start:"HH:MM",end:"HH:MM",world:"school|dance|life|social|discover|creative",place?}
exam {subject,date,topic?} (יוצר גם תוכנית למידה)
homework {subject,title,due}
task {title,due?,world?}
wish {title,price?,note?} (רשימת משאלות/קניות)
owe {who,amount,dir:"i_owe"|"owes_me",note?}
expense {amount,cat,note,date?}
ride {date,time,to,from?,note?} (בקשת הסעה מההורים, ממתינה לאישורם)
laundry {itemName} (להכניס פריט לכביסה)
note {text} (הערה כללית)
studyplan {subject,date}`;

export function describeAction(a) {
  const t = { event: L('אירוע ביומן', 'Calendar event'), exam: L('מבחן + תוכנית למידה', 'Exam + study plan'), homework: L('שיעורי בית', 'Homework'), task: L('משימה', 'Task'), wish: L('רשימת משאלות', 'Wishlist'), owe: L('תזכורת כסף', 'Money reminder'), expense: L('הוצאה', 'Expense'), ride: L('בקשת הסעה', 'Ride request'), laundry: L('כביסה', 'Laundry'), note: L('הערה', 'Note'), studyplan: L('תוכנית למידה', 'Study plan') }[a.type] || a.type;
  const body = a.type === 'event' ? `${a.title} · ${fmtD(a.date)} ${a.start || ''}` : a.type === 'exam' ? `${a.subject} · ${fmtD(a.date)}` : a.type === 'homework' ? `${a.subject}: ${a.title}` : a.type === 'owe' ? `${a.dir === 'i_owe' ? L('להחזיר ל', 'Pay back ') : L('לקבל מ', 'Collect from ')}${a.who} ${ils(a.amount)}` : a.type === 'expense' ? `${a.note || a.cat} ${ils(a.amount)}` : a.type === 'ride' ? `${a.to} · ${fmtD(a.date)} ${a.time || ''}${a.note ? ' · ' + a.note : ''}` : a.type === 'laundry' ? a.itemName : a.type === 'studyplan' ? `${a.subject} ${fmtD(a.date)}` : (a.title || a.text || '');
  return [t, body];
}
export function applyActions(list) {
  let n = 0;
  for (const a of list) {
    try {
      if (a.type === 'event') { S.events.push({ id: uid(), title: a.title, date: a.date || today(), start: a.start || '16:00', end: a.end || m2hm(hm2m(a.start || '16:00') + 60), world: a.world || 'life', color: WORLDS.find(w => w.id === a.world)?.c || '#c9b8ff', place: a.place || '' }); save('events'); }
      else if (a.type === 'exam') { const id = uid(); S.exams.push({ id, subject: a.subject, date: a.date, topic: a.topic || '' }); S.events.push({ id: uid(), title: L('מבחן ב', 'Exam: ') + a.subject, date: a.date, start: '08:00', end: '09:30', world: 'school', color: '#ffb3c7' }); save('exams', 'events'); applyActions([{ type: 'studyplan', examId: id, subject: a.subject, date: a.date }]); }
      else if (a.type === 'studyplan') { const days = Math.max(1, Math.min(5, daysUntil(a.date))); for (let i = days; i >= 1; i--) { const dd = addDays(a.date, -i); if (dd < today()) continue; const slot = freeSlots(dd).find(f => hm2m(f.to) - hm2m(f.from) >= 60 && hm2m(f.from) >= 15 * 60) || { from: '17:00' }; S.tasks.push({ id: uid(), title: L(`ללמוד ${a.subject} (${days - i + 1}/${days})`, `Study ${a.subject} (${days - i + 1}/${days})`), due: dd, time: slot.from, world: 'school', done: false, subs: [], examId: a.examId }); } save('tasks'); }
      else if (a.type === 'homework') { S.homework.push({ id: uid(), subject: a.subject || '', title: a.title, due: a.due || addDays(today(), 1), done: false }); save('homework'); }
      else if (a.type === 'task') { S.tasks.push({ id: uid(), title: a.title, due: a.due || today(), world: a.world || 'life', done: false, subs: [] }); save('tasks'); }
      else if (a.type === 'wish') { S.w.discover ??= {}; (S.w.discover.wish ??= []).push({ id: uid(), title: a.title, price: a.price || '', note: a.note || '', d: today() }); save('w'); }
      else if (a.type === 'owe') { S.owe.push({ id: uid(), who: a.who, amount: +a.amount || 0, dir: a.dir || 'i_owe', note: a.note || '' }); save('owe'); }
      else if (a.type === 'expense') { S.money.push({ id: uid(), type: 'out', amount: +a.amount || 0, cat: a.cat || 'אחר', note: a.note || '', date: a.date || today() }); save('money'); }
      else if (a.type === 'ride') { S.rides.push({ id: uid(), date: a.date || today(), time: a.time || '', to: a.to || '', from: a.from || L('בית', 'Home'), driver: '', status: 'pending', note: a.note || '' }); save('rides'); }
      else if (a.type === 'laundry') { const it = S.wardrobe.find(i => i.name.includes(a.itemName) || a.itemName.includes(i.name)); if (it) { it.status = 'laundry'; save('wardrobe'); } }
      else if (a.type === 'note') { S.w.brain ??= {}; (S.w.brain.notes ??= []).unshift({ id: uid(), text: a.text, d: today() }); save('w'); }
      else continue;
      n++;
    } catch (e) { console.warn(e); }
  }
  if (n) { logAct('ai', L(`${n} שינויים אושרו והוחלו`, `${n} changes applied`)); toast(L(`${n} שינויים נשמרו`, `${n} changes saved`)); }
  return n;
}
export function proposalHTML(acts, key) {
  return `<div class="prop" data-prop="${key}"><b class="small">${L('שינויים מוצעים – לאישורך', 'Proposed changes – for your approval')}</b>${acts.map((a, i) => { const [t, b] = describeAction(a); return `<label class="li"><input type="checkbox" checked data-pi="${i}" style="width:20px;height:20px"><span class="t small"><b>${esc(t)}</b> · ${esc(b)}</span></label>`; }).join('')}<div class="row"><button class="btn s p" data-apply="${key}">${L('אישור והחלה', 'Approve & apply')}</button><button class="btn s g" data-reject="${key}">${L('לא עכשיו', 'Not now')}</button></div></div>`;
}
export function wireProposals(root, store) {
  root.addEventListener('click', e => {
    const ap = e.target.closest('[data-apply]'), rj = e.target.closest('[data-reject]');
    if (ap) { const k = ap.dataset.apply, box = ap.closest('[data-prop]'); const acts = store[k] || []; const pick = $$('[data-pi]', box).filter(c => c.checked).map(c => acts[+c.dataset.pi]); applyActions(pick); box.innerHTML = `<span class="small">${L('✓ הוחל', '✓ Applied')} (${pick.length})</span>`; delete store[k]; }
    if (rj) { rj.closest('[data-prop]').innerHTML = `<span class="small muted">${L('בוטל', 'Dismissed')}</span>`; delete store[rj.dataset.reject]; }
  });
}

const pending = {}; let chatAbort; let imgBlob = null;
export async function openAssistant(prefill) {
  const sh = $('#sheet'); sh.hidden = false;
  const ok = await Promise.race([aiOK(), new Promise(r => setTimeout(() => r(null), 300))]);
  sh.innerHTML = `<div class="pane"><div class="row"><div class="orb" style="width:40px;height:40px"></div><div><b>${esc(S.settings.aiName)}</b><div class="small muted" id="aist">${ok === false ? `<span class="demo">${L('מצב הדגמה', 'Demo mode')}</span>` : L('העוזרת האישית שלך', 'Your assistant')}</div></div><span class="sp"></span><button class="ib" id="aiclear" title="${L('ניקוי שיחה', 'Clear chat')}">${ic('trash')}</button><button class="ib" id="aix" aria-label="${L('סגירה', 'Close')}">${ic('x')}</button></div>
  <div class="msgs" id="msgs"></div>
  <div class="chips small" id="qa" style="margin:6px 0">${[L('מה יש לי מחר?', 'What do I have tomorrow?'), L('מה ללבוש היום?', 'What should I wear today?'), L('תכנני לי שבוע למידה למבחן', 'Plan a study week for my exam'), L('אני רוצה להיפגש עם 3 חברות השבוע בתקציב 70 ₪ לאחת', 'Meet 3 friends this week, ₪70 each')].map(q => `<button class="chip" style="min-height:34px;padding:4px 12px">${esc(q)}</button>`).join('')}</div>
  <div class="small muted" id="imgnote" hidden></div>
  <div class="composer"><label class="ib" title="${L('תמונה', 'Image')}">${ic('image')}<input type="file" id="aiimg" accept="image/*" hidden></label><button class="ib" id="aimic" hidden title="${L('הקלטה', 'Dictate')}">${ic('mic')}</button><textarea id="aiin" placeholder="${L('כתבי לי הכול…', 'Tell me anything…')}" rows="1"></textarea><button class="btn p" id="aisend" aria-label="${L('שליחה', 'Send')}">${ic('send')}</button></div></div>`;
  const msgs = $('#msgs'); const drawMsgs = () => { msgs.innerHTML = S.chat.map((m, i) => `<div class="msg ${m.r === 'user' ? 'u' : 'a'}">${esc(m.c)}</div>${m.acts && pending['c' + i] ? proposalHTML(m.acts, 'c' + i) : ''}`).join('') || `<div class="empty">${L(`היי! אני ${S.settings.aiName}. אפשר לספר לי מה קורה, לשאול על הלו"ז, לבקש תלבושת, תוכנית למידה או תוכנית למפגש עם חברות. כל שינוי יחכה לאישור שלך.`, `Hi! I'm ${S.settings.aiName}. Ask me anything. Every change waits for your approval.`)}</div>`; msgs.scrollTop = 1e9; };
  drawMsgs(); wireProposals(msgs, pending);
  const close = () => { sh.hidden = true; sh.innerHTML = ''; chatAbort?.abort(); };
  $('#aix').onclick = close; sh.onclick = e => { if (e.target === sh) close(); };
  $('#aiclear').onclick = () => { S.chat = []; save('chat'); drawMsgs(); };
  $('#qa').onclick = e => { const b = e.target.closest('button'); if (b) { $('#aiin').value = b.textContent; sendMsg(); } };
  $('#aiimg').onchange = e => { imgBlob = e.target.files[0] || null; const n = $('#imgnote'); n.hidden = !imgBlob; n.textContent = imgBlob ? L('תמונה מצורפת: ', 'Image attached: ') + imgBlob.name : ''; };
  const inp = $('#aiin'); inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } };
  $('#aisend').onclick = sendMsg;
  setupDictation($('#aimic'), inp);
  if (prefill) { inp.value = prefill; sendMsg(); } else inp.focus();
  async function sendMsg() {
    const text = inp.value.trim(); if (!text) return; inp.value = '';
    S.chat.push({ r: 'user', c: text }); const ai = { r: 'assistant', c: '…' }; S.chat.push(ai); drawMsgs();
    const bubble = msgs.querySelectorAll('.msg.a'); const last = bubble[bubble.length - 1];
    let proposed = [];
    try {
      chatAbort = new AbortController();
      const hist = S.chat.slice(-12, -1).map(m => ({ role: m.r, content: m.c }));
      hist[hist.length - 1] = { role: 'user', content: `${persona()}\n\nהמידע שלי ב-Orbit:\n${ctxText()}\n\nכשמתאים, הציעי שינויים (אירועים, משימות, מבחנים, הסעות, משאלות, תזכורות כסף) דרך הכלי propose_changes. הם יוצגו לי לאישור ולא יוחלו בלי אישור. אל תכתבי שעשית שינוי: כתבי שהכנת הצעה לאישור.\n\nההודעה שלי: ${text}` };
      const opts = { signal: chatAbort.signal, cache: false, onText: ({ text }) => { ai.c = text; if (last) last.textContent = text; msgs.scrollTop = 1e9; },
        tools: [{ name: 'propose_changes', description: 'הצעת שינויים בעולמות של Orbit לאישור המשתמשת. ' + ACTION_SCHEMA, inputSchema: { type: 'object', properties: { actions: { type: 'array', items: { type: 'object' } } }, required: ['actions'] }, execute: inp => { proposed = proposed.concat(inp.actions || []); return { shown_to_user_for_approval: proposed.length }; } }] };
      if (imgBlob) { opts.images = [imgBlob]; delete opts.tools; }
      const r = await ask(hist, opts); ai.c = r.text || ai.c;
    } catch (e) { ai.c = e?.code === 'demo' ? demoReply(text, p => proposed = p) : aiErr(e); }
    imgBlob = null; $('#imgnote').hidden = true;
    if (proposed.length) { ai.acts = proposed; pending['c' + (S.chat.length - 1)] = proposed; }
    if (S.chat.length > 60) S.chat.splice(0, S.chat.length - 60);
    save('chat'); drawMsgs();
  }
}
// Demo mode: a small local parser, clearly labelled, so approvals can be tried without AI.
export function localParse(text) {
  const acts = [], T = today(); const dayIdx = s => { const m = s.match(/(?:ב?יום\s)?(ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)/); if (!m) return null; const i = DAYS_HE.indexOf(m[1]); let n = (i - new Date().getDay() + 7) % 7; return addDays(T, n || 7); };
  const parts = text.split(/[,.،\n]|(?:\sו(?=אני|יש|צריך|רוצה|אמא|אבא))/).map(s => s.trim()).filter(Boolean);
  for (const p of parts) {
    const dd = /מחר/.test(p) ? addDays(T, 1) : dayIdx(p) || T;
    let m;
    if (/מבחן|בוחן|test|exam/i.test(p)) { m = p.match(/(?:מבחן|בוחן)\s+(?:ב)?([^\s]+)/); acts.push({ type: 'exam', subject: m ? m[1].replace(/^ב/, '') : L('מקצוע', 'Subject'), date: dd }); }
    else if (/(לא יכול|לא יכולה|can't drive|לא תוכל)/.test(p) && /(להסיע|לקחת|drive)/.test(p)) { acts.push({ type: 'ride', date: dd, time: '', to: L('צריך הסעה חלופית', 'Need another ride'), note: p }); }
    else if (/חייבת|חייב|owe/.test(p) && (m = p.match(/(\d+)/))) { const who = (p.match(/ל(\S+)\s/) || p.match(/לחברה|לחבר/) || [, L('חבר/ה', 'friend')])[1]; acts.push({ type: 'owe', who: who || L('חבר/ה', 'friend'), amount: +m[1], dir: 'i_owe' }); }
    else if (/רוצה|צריכה לקנות|need to buy|want/.test(p)) { acts.push({ type: 'wish', title: p.replace(/^(אני\s)?(רוצה|צריכה לקנות)\s?/, '') }); }
    else if (/שיעורי בית|להגיש|homework/.test(p)) acts.push({ type: 'homework', subject: '', title: p, due: dd });
    else if (/הופעה|חזרה|מסיבה|יום הולדת|פגישה|performance|party/.test(p)) acts.push({ type: 'event', title: p.replace(/^(יש לי|יש)\s/, ''), date: dd, start: '18:00', end: '20:00', world: /הופעה|חזרה/.test(p) ? 'dance' : 'social' });
    else if (p.length > 3) acts.push({ type: 'task', title: p, due: dd });
  }
  return acts;
}
function demoReply(text, setP) {
  const acts = localParse(text); setP(acts);
  return `${L('[מצב הדגמה – העוזר החכם לא מחובר בתצוגה הזו]', '[Demo mode – AI not connected in this view]')}\n${acts.length ? L('זיהיתי כמה דברים והכנתי הצעות לאישורך:', 'I spotted a few things and prepared proposals:') : L('לא זיהיתי פעולות. כשפותחים את Orbit מהקישור שלו ב-Claude, אני עונה באמת.', 'No actions found. Open Orbit from its Claude link for real answers.')}`;
}
export async function setupDictation(btn, target) {
  try {
    const d = (window.claude?.use ? await Promise.race([window.claude.use('dictation').catch(() => null), new Promise(r => setTimeout(() => r(null), 3000))]) : null) || webDictation(S.profile.lang === 'en' ? 'en-US' : 'he-IL'); if (!d) return;
    btn.hidden = false; let on = false, base = '';
    d.onPartial(({ text }) => target.value = base + text); d.onFinal(({ text }) => { base += text + ' '; target.value = base; });
    d.onState(({ state }) => { on = state === 'listening'; btn.classList.toggle('on', on); btn.style.color = on ? 'var(--acc2)' : ''; });
    btn.onclick = () => { if (on) d.stop(); else { base = target.value ? target.value + ' ' : ''; d.start().catch(() => { }); } };
  } catch { }
}

// ---------- boot ----------
(async () => {
  await load(DEF);
  if (!S.settings.worldsReset) { for (const k of Object.keys(S.settings.active)) S.settings.active[k] = false; S.settings.worldsReset = true; save('settings'); }
  removeOldSamples();
  applyTheme(); render();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  initRemote(() => render()).then(() => { startLive(); if (CL.cloud.user) render(); });
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') initRemote(() => render()); });
  document.addEventListener('orbit-saved', e => { if (e.detail.includes('events')) publishBusy(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => { });
})();

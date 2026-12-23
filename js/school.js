// School world: notebooks (stylus canvas), Study Buddy, homework, exam center, flashcards, games, grades, school bag, missed class, focus.
import { $, $$, esc, uid, today, addDays, daysUntil, L, fmtD, dayName, parseD, ic, S, save, savePage, getPage, dropPage, logAct, toast, modal, closeModal, formBox, confirmBox, bindActions, ask, askJSON, aiErr, savePhoto, getAI, fileBlob } from './core.js';
import { eventsOn } from './life.js';

let tab = 'notes', openNb = null, openPg = null;
export function schoolView(main, ctx) {
  const tabs = [['notes', L('מחברות', 'Notebooks')], ['books', L('ספרי הלימוד שלי', 'My textbooks')], ['hw', L('שיעורי בית', 'Homework')], ['exams', L('מרכז מבחנים', 'Exam center')], ['cards', L('כרטיסיות', 'Flashcards')], ['games', L('משחקי למידה', 'Study games')], ['grades', L('ציונים', 'Grades')], ['bag', L('תיק חכם', 'Smart bag')], ['missed', L('פספסתי שיעור', 'Missed class')], ['focus', L('מצב פוקוס', 'Focus')], ['tt', L('מערכת שעות', 'Timetable')], ['mashov', L('ייבוא ממשוב', 'Import from Mashov')]];
  const draw = () => { $('#sbody')?.remove(); main.insertAdjacentHTML('beforeend', `<div id="sbody"><div class="tabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div><div id="sv"></div></div>`); $('#sbody .tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; openPg = null; draw(); } }; const v = $('#sv'); ({ notes, books, hw, exams, cards, games, grades, bag, missed, focus, tt, mashov }[tab])(v, draw, ctx); };
  draw();
}

// ---------------- notebooks ----------------
function notes(v, draw, ctx) {
  if (openPg) return editor(v, draw, ctx);
  if (openNb) {
    const nb = S.notebooks.find(n => n.id === openNb); if (!nb) { openNb = null; return draw(); }
    const q = (v._q || '').toLowerCase();
    const chapters = ['', ...nb.chapters];
    v.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn s" data-a="back">${ic(S.profile.lang === 'en' ? 'left' : 'right')}${L('כל המחברות', 'All notebooks')}</button><h2 style="flex:1">${esc(nb.title)}</h2><button class="btn s" data-a="nbedit">${ic('edit')}</button><button class="btn s" data-a="chap">${ic('plus')}${L('פרק', 'Chapter')}</button><button class="btn s p" data-a="pgadd">${ic('plus')}${L('עמוד', 'Page')}</button></div>
    ${chapters.map(c => { const pgs = nb.pages.filter(p => (p.chapter || '') === c); if (!pgs.length && !c) return ''; return `<h3 style="margin:14px 0 8px">${c ? esc(c) : L('ללא פרק', 'No chapter')}</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${pgs.map(p => `<button class="card" data-a="pg" data-id="${p.id}" style="cursor:pointer;text-align:start;padding:12px;min-height:110px;background-image:${paperCSS(p.paper)}"><b>${p.bm ? '★ ' : ''}${esc(p.title)}</b><div class="small muted">${fmtD(p.d)} · ${paperName(p.paper)}</div></button>`).join('')}</div>`; }).join('')}`;
    bindActions(v, {
      back: () => { openNb = null; draw(); }, pg: id => { openPg = id; draw(); },
      pgadd: async () => { const r = await formBox(L('עמוד חדש', 'New page'), [{ k: 'title', label: L('כותרת', 'Title'), value: L('עמוד ', 'Page ') + (nb.pages.length + 1) }, { k: 'paper', label: L('נייר', 'Paper'), type: 'select', options: PAPERS() }, { k: 'size', label: L('גודל', 'Size'), type: 'select', options: [['a4', 'A4'], ['a5', 'A5'], ['long', L('ארוך', 'Long scroll')]] }, { k: 'chapter', label: L('פרק', 'Chapter'), type: 'select', options: chapters.map(c => [c, c || '—']) }]); if (r) { const p = { id: uid(), ...r, d: today() }; nb.pages.push(p); save('notebooks'); openPg = p.id; logAct('page', L('עמוד חדש: ', 'New page: ') + r.title, 'school'); draw(); } },
      chap: async () => { const r = await formBox(L('פרק חדש', 'New chapter'), [{ k: 'n', label: L('שם', 'Name') }]); if (r?.n) { nb.chapters.push(r.n); save('notebooks'); draw(); } },
      nbedit: () => nbForm(nb, draw),
    });
    return;
  }
  const q = v._q || '';
  v.innerHTML = `<div class="row" style="margin-bottom:14px"><input type="search" id="nbq" placeholder="${L('חיפוש בתוך המחברות…', 'Search inside notes…')}" value="${esc(q)}" style="flex:1"><button class="btn p" data-a="nbadd">${ic('plus')}${L('מחברת חדשה', 'New notebook')}</button><label class="btn">${ic('down')}${L('ייבוא PDF/תמונה', 'Import PDF/image')}<input type="file" id="pdfin" accept="application/pdf,image/*" hidden></label></div>
  <div id="nbres"></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${S.notebooks.map(n => `<button class="cover" data-a="nb" data-id="${n.id}" style="background:linear-gradient(150deg,${n.color},#ffffff 140%)">${n.cover ? `<img src="${esc(n.cover)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;opacity:.85">` : ''}<span style="position:relative;font-size:18px">${esc(n.title)}</span><span class="small" style="position:relative;opacity:.7">${n.pages.length} ${L('עמודים', 'pages')}${n.subject ? ' · ' + esc(n.subject) : ''}</span></button>`).join('')}</div>
  <div class="card" style="margin-top:16px"><h3>${ic('bookmark')}${L('סימניות', 'Bookmarks')}</h3>${S.notebooks.flatMap(n => n.pages.filter(p => p.bm).map(p => `<button class="li" data-a="open" data-id="${n.id}|${p.id}" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);cursor:pointer;text-align:start"><span class="t">${esc(p.title)}</span><span class="muted small">${esc(n.title)}</span></button>`)).join('') || `<div class="empty">${L('סמנו עמוד בכוכב כדי לראות אותו כאן', 'Star a page to see it here')}</div>`}</div>`;
  const search = () => { const s = $('#nbq').value.trim().toLowerCase(); v._q = s; const R = !s ? [] : S.notebooks.flatMap(n => n.pages.filter(p => p.title.toLowerCase().includes(s) || (S['pg_' + p.id]?.text || '').toLowerCase().includes(s)).map(p => [n, p])); $('#nbres').innerHTML = s ? `<div class="card" style="margin-bottom:14px">${R.map(([n, p]) => `<button class="li" data-a="open" data-id="${n.id}|${p.id}" style="width:100%;background:none;border:0;cursor:pointer;text-align:start"><span class="t">${esc(p.title)}</span><span class="muted small">${esc(n.title)}</span></button>`).join('') || `<div class="empty">${L('לא נמצא. החיפוש כולל כותרות, טקסט מוקלד וזיהוי כתב יד ששמרתם.', 'Nothing found. Search covers titles, typed text and saved handwriting recognition.')}</div>`}</div>` : ''; };
  // make page text searchable: preload pages
  Promise.all(S.notebooks.flatMap(n => n.pages.map(async p => { if (!S['pg_' + p.id]) { const d = await getPage(p.id); if (d) S['pg_' + p.id] = d; } }))).then(() => q && search());
  $('#nbq').oninput = search; if (q) search();
  $('#pdfin').onchange = e => importFile(e.target.files[0], draw);
  bindActions(v, { nb: id => { openNb = id; draw(); }, nbadd: () => nbForm(null, draw), open: id => { const [n, p] = id.split('|'); openNb = n; openPg = p; draw(); } });
}
const PAPERS = () => [['lined', L('שורות', 'Lined')], ['grid', L('משבצות', 'Squared')], ['dots', L('נקודות', 'Dotted')], ['blank', L('חלק', 'Blank')]];
const paperName = p => Object.fromEntries(PAPERS())[p] || '';
const paperCSS = p => p === 'lined' ? 'repeating-linear-gradient(transparent 0 23px,rgba(120,150,220,.25) 23px 24px)' : p === 'grid' ? 'linear-gradient(rgba(120,150,220,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(120,150,220,.18) 1px,transparent 1px)' : p === 'dots' ? 'radial-gradient(rgba(120,150,220,.4) 1px,transparent 1.5px)' : 'none';
async function nbForm(nb, draw) {
  const r = await formBox(nb ? L('עריכת מחברת', 'Edit notebook') : L('מחברת חדשה', 'New notebook'), [{ k: 'title', label: L('שם', 'Name') }, { k: 'subject', label: L('מקצוע / תיקייה', 'Subject / folder') }, { k: 'color', label: L('צבע כריכה', 'Cover colour'), type: 'color' }, { k: 'cover', label: L('תמונת כריכה (לא חובה)', 'Cover image (optional)'), type: 'file' }], nb || { color: '#c9b8ff' }, { del: !!nb });
  if (!r) return;
  if (r === '__delete') { if (await confirmBox(L('למחוק את המחברת וכל העמודים שבה?', 'Delete notebook and all its pages?'), L('מחיקה', 'Delete'))) { nb.pages.forEach(p => dropPage(p.id)); S.notebooks = S.notebooks.filter(n => n.id !== nb.id); openNb = null; save('notebooks'); draw(); } return; }
  const cover = r.cover ? await savePhoto(r.cover, 500) : nb?.cover; delete r.cover;
  if (nb) Object.assign(nb, r, { cover }); else S.notebooks.unshift({ id: uid(), ...r, cover, chapters: [], pages: [{ id: uid(), title: L('עמוד 1', 'Page 1'), paper: 'lined', d: today() }] });
  save('notebooks'); draw();
}
async function importFile(file, draw) {
  if (!file) return;
  let nb = S.notebooks.find(n => n.title === L('ייבוא', 'Imports')); if (!nb) { nb = { id: uid(), title: L('ייבוא', 'Imports'), color: '#ffe3a3', subject: '', chapters: [], pages: [] }; S.notebooks.push(nb); }
  const imgs = [];
  if (file.type === 'application/pdf') {
    toast(L('טוען PDF…', 'Loading PDF…'));
    try {
      if (!window.pdfjsLib) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= Math.min(pdf.numPages, 30); i++) { const pg = await pdf.getPage(i); const vp = pg.getViewport({ scale: 1.4 }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; imgs.push(c.toDataURL('image/jpeg', .8)); }
    } catch (e) { return toast(L('לא הצלחתי לפתוח את ה-PDF', 'Could not open the PDF')); }
  } else imgs.push(await savePhoto(file, 1400));
  imgs.forEach((src, i) => { const id = uid(); nb.pages.push({ id, title: `${file.name.replace(/\.\w+$/, '')}${imgs.length > 1 ? ' ' + (i + 1) : ''}`, paper: 'blank', d: today() }); savePage(id, { strokes: [], texts: [], bg: src }); });
  save('notebooks'); openNb = nb.id; toast(L(`יובאו ${imgs.length} עמודים. אפשר לכתוב ולסמן עליהם.`, `Imported ${imgs.length} pages. Annotate away.`)); draw();
}

// ---- canvas editor ----
const PENS = { pen: { w: 2.5, a: 1 }, pencil: { w: 1.6, a: .75 }, marker: { w: 16, a: .32 }, eraser: { w: 18 } };
function editor(v, draw, ctx) {
  const nb = S.notebooks.find(n => n.id === openNb), pg = nb?.pages.find(p => p.id === openPg); if (!pg) { openPg = null; return draw(); }
  const st = { tool: 'pen', color: '#2a2540', size: 1, zoom: 1, px: 0, py: 0, shape: 'rect' };
  let data = { strokes: [], texts: [], images: [] }, undo = [], redo = [], sel = null, imSel = null, imDrag = null;
  const sw = ['#2a2540', '#3b6fd8', '#d8345f', '#1c9e74', '#8a4fe0', '#f5a623', '#ffe14d', '#ff9ccf'];
  v.innerHTML = `<div class="nbwrap"><div class="row"><button class="btn s" data-a="close">${ic(S.profile.lang === 'en' ? 'left' : 'right')}${esc(nb.title)}</button><input type="text" id="pgt" value="${esc(pg.title)}" style="flex:1;max-width:340px"><button class="ib ${pg.bm ? 'on' : ''}" data-a="bm" title="${L('סימנייה', 'Bookmark')}">${ic('bookmark')}</button>
    <select id="pgpaper" style="width:auto">${PAPERS().map(([k, l]) => `<option value="${k}" ${pg.paper === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn s" data-a="export">${ic('down')}${L('ייצוא', 'Export')}</button><button class="btn s d" data-a="pdel">${ic('trash')}</button></div>
  <div class="tool" id="tb">${[['pen', 'pen', L('עט', 'Pen')], ['pencil', 'edit', L('עיפרון', 'Pencil')], ['marker', 'marker', L('מרקר', 'Highlighter')], ['eraser', 'eraser', L('מחק', 'Eraser')], ['lasso', 'lasso', L('לאסו', 'Lasso')], ['shape', 'shape', L('צורות', 'Shapes')], ['ruler', 'ruler', L('סרגל', 'Ruler')], ['text', 'text', L('טקסט', 'Text')], ['hand', 'hand', L('הזזה', 'Pan')]].map(([k, i, l]) => `<button class="ib ${st.tool === k ? 'on' : ''}" data-tool="${k}" title="${l}" aria-label="${l}">${ic(i)}</button>`).join('')}
    <span style="width:1px;height:28px;background:var(--line)"></span>${sw.map(c => `<button class="sw ${c === st.color ? 'on' : ''}" data-col="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" id="colx" value="#2a2540" style="width:34px;height:34px;border:0;background:none;padding:0" aria-label="${L('צבע', 'Colour')}">
    <input type="range" id="sz" min=".5" max="4" step=".25" value="1" style="width:90px" aria-label="${L('עובי', 'Thickness')}">
    <select id="shp" style="width:auto;min-height:36px" hidden><option value="rect">▭</option><option value="ellipse">◯</option><option value="line">／</option><option value="arrow">→</option></select>
    <span class="sp"></span><button class="ib" data-a="undo" title="${L('ביטול', 'Undo')}">${ic('undo')}</button><button class="ib" data-a="redo" title="${L('חזרה', 'Redo')}">${ic('redo')}</button><button class="ib" data-a="zin">${ic('zoomin')}</button><button class="ib" data-a="zout">${ic('zoomout')}</button>
    <label class="ib" title="${L('תמונה', 'Image')}">${ic('image')}<input type="file" id="imgin" accept="image/*" hidden></label><button class="ib" data-a="sticker" title="${L('מדבקות', 'Stickers')}">${ic('star')}</button><button class="ib" data-a="ocr" title="${L('זיהוי כתב יד', 'Handwriting recognition')}">${ic('text')}</button><button class="btn s p" data-a="buddy">${ic('sparkle')}${L('חברותא', 'Study buddy')}</button></div>
  <div class="paper" id="paper" style="${pg.size === 'a5' ? 'max-width:560px;margin-inline:auto;' : ''}${pg.size === 'long' ? 'height:150vh;' : ''}"><canvas id="cv"></canvas></div>
  <p class="small muted">${L('נשמר אוטומטית במכשיר, גם בלי אינטרנט. עט מגע: כתיבה; אצבע במצב עט: גם כתיבה; שתי אצבעות: הזזה. בחרו לאסו כדי לסמן אזור ולהזיז אותו או לשאול את חברותא.', 'Autosaves on device, works offline. Lasso a region to move it or ask the study buddy.')}</p></div>`;
  const paper = $('#paper'), cv = $('#cv'), g = cv.getContext('2d');
  let W = 0, H = 0; const DPR = Math.min(2, devicePixelRatio || 1);
  const imgCache = {};
  function size() { const r = paper.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * DPR; cv.height = H * DPR; paint(); }
  const toPage = (x, y) => [(x - st.px) / st.zoom, (y - st.py) / st.zoom];
  function bgPattern() {
    const p = pg.paper, step = 28; g.save(); g.strokeStyle = 'rgba(120,150,220,.28)'; g.fillStyle = 'rgba(120,150,220,.45)'; g.lineWidth = 1 / st.zoom;
    const [x0, y0] = toPage(0, 0), [x1, y1] = toPage(W, H);
    if (p === 'lined') for (let y = Math.floor(y0 / step) * step; y < y1; y += step) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    if (p === 'grid') { for (let y = Math.floor(y0 / 24) * 24; y < y1; y += 24) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } for (let x = Math.floor(x0 / 24) * 24; x < x1; x += 24) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); } }
    if (p === 'dots') for (let y = Math.floor(y0 / 24) * 24; y < y1; y += 24) for (let x = Math.floor(x0 / 24) * 24; x < x1; x += 24) { g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); }
    g.restore();
  }
  const img = src => { if (!imgCache[src]) { const i = new Image(); i.onload = () => paint(); i.src = src; imgCache[src] = i; } return imgCache[src]; };
  function drawStroke(s) {
    g.save(); g.globalAlpha = s.a ?? 1; g.strokeStyle = s.c; g.fillStyle = s.c; g.lineWidth = s.w; g.lineCap = 'round'; g.lineJoin = 'round';
    if (s.k === 'marker') g.globalCompositeOperation = 'multiply';
    const P = s.p; const dx = s.dx || 0, dy = s.dy || 0; g.translate(dx, dy);
    if (s.shape) { const [a, b] = [P[0], P[P.length - 1]]; g.beginPath(); if (s.shape === 'rect') g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); else if (s.shape === 'ellipse') { g.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7); g.stroke(); } else { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); if (s.shape === 'arrow') { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), L2 = 12 + s.w * 2; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] - L2 * Math.cos(an - .45), b[1] - L2 * Math.sin(an - .45)); g.moveTo(b[0], b[1]); g.lineTo(b[0] - L2 * Math.cos(an + .45), b[1] - L2 * Math.sin(an + .45)); g.stroke(); } } }
    else if (P.length === 1) { g.beginPath(); g.arc(P[0][0], P[0][1], s.w / 2, 0, 7); g.fill(); }
    else { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; const pw = P[i][2]; if (pw && s.k === 'pen') g.lineWidth = s.w * (.5 + pw); g.quadraticCurveTo(P[i][0], P[i][1], mx, my); } g.lineTo(P[P.length - 1][0], P[P.length - 1][1]); g.stroke(); }
    g.restore();
  }
  function paint(live) {
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(DPR * st.zoom, 0, 0, DPR * st.zoom, DPR * st.px, DPR * st.py);
    if (data.bg) { const i = img(data.bg); if (i.complete && i.naturalWidth) { const k = Math.min(1, (W / st.zoom) / i.naturalWidth); g.drawImage(i, 0, 0, i.naturalWidth * k, i.naturalHeight * k); } }
    bgPattern();
    for (const im of data.images || []) { const i = img(im.src); if (i.complete && i.naturalWidth) g.drawImage(i, im.x, im.y, im.w, im.h); }
    for (const s of data.strokes) drawStroke(s);
    for (const t of data.texts || []) { g.save(); g.fillStyle = t.c || '#2a2540'; g.font = `${t.s || 20}px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = S.profile.lang === 'en' ? 'left' : 'right'; g.direction = S.profile.lang === 'en' ? 'ltr' : 'rtl'; t.v.split('\n').forEach((ln, i) => g.fillText(ln, t.x, t.y + i * (t.s || 20) * 1.3)); g.restore(); }
    if (live) drawStroke(live);
    const si = data.images?.[imSel];
    if (si) { const R = 13 / st.zoom; g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#7a5cff'; g.lineWidth = 2 / st.zoom; g.strokeRect(si.x, si.y, si.w, si.h); g.setLineDash([]);
      g.fillStyle = '#7a5cff'; g.beginPath(); g.arc(si.x + si.w, si.y + si.h, R, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(si.x + si.w - R * .45, si.y + si.h - R * .45); g.lineTo(si.x + si.w + R * .45, si.y + si.h + R * .45); g.stroke();
      g.fillStyle = '#e0435f'; g.beginPath(); g.arc(si.x, si.y, R, 0, 7); g.fill(); g.beginPath(); g.moveTo(si.x - R * .4, si.y - R * .4); g.lineTo(si.x + R * .4, si.y + R * .4); g.moveTo(si.x + R * .4, si.y - R * .4); g.lineTo(si.x - R * .4, si.y + R * .4); g.stroke(); g.restore(); }
    if (sel?.box) { const b = sel.box; g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#7a5cff'; g.lineWidth = 1.5 / st.zoom; g.strokeRect(b[0] + (sel.dx || 0), b[1] + (sel.dy || 0), b[2] - b[0], b[3] - b[1]); g.restore(); }
    if (sel?.path) { g.save(); g.setLineDash([5, 4]); g.strokeStyle = '#7a5cff'; g.lineWidth = 1.5 / st.zoom; g.beginPath(); sel.path.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore(); }
  }
  let saveT; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { savePage(pg.id, data); pg.d = pg.d || today(); }, 600); };
  const snapshot = () => { undo.push(JSON.stringify(data)); if (undo.length > 60) undo.shift(); redo = []; };
  getPage(pg.id).then(d => { if (d) data = { strokes: [], texts: [], images: [], ...d }; size(); });
  new ResizeObserver(size).observe(paper);

  // pointer handling
  let cur = null, pts = new Map(), pinch = null, panStart = null, lastPenTime = 0;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (e.pointerType === 'pen') lastPenTime = Date.now();
    if (e.pointerType === 'touch' && Date.now() - lastPenTime < 1500) return; // palm rejection while using stylus
    if (pts.size === 2) { cur = null; const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: st.zoom, px: st.px, py: st.py, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 }; paint(); return; }
    const [x, y] = toPage(e.offsetX, e.offsetY);
    // pictures: drag to move, purple corner to resize, red corner to delete
    const near = (px, py) => Math.hypot(x - px, y - py) < 20 / st.zoom;
    const si = data.images?.[imSel];
    if (si) {
      if (near(si.x, si.y)) { snapshot(); data.images.splice(imSel, 1); imSel = null; persist(); paint(); return; }
      if (near(si.x + si.w, si.y + si.h)) { snapshot(); imDrag = { r: true }; return; }
      if (x > si.x && x < si.x + si.w && y > si.y && y < si.y + si.h) { snapshot(); imDrag = { ox: x - si.x, oy: y - si.y }; return; }
      imSel = null; paint();
    }
    if (st.tool === 'hand' || st.tool === 'lasso') { const hit = (data.images || []).findLastIndex(m => x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h); if (hit >= 0) { imSel = hit; paint(); return; } }
    if (st.tool === 'hand') { panStart = [e.offsetX, e.offsetY, st.px, st.py]; return; }
    if (st.tool === 'text') { addText(x, y); return; }
    if (st.tool === 'lasso') {
      if (sel?.box && x > sel.box[0] && x < sel.box[2] && y > sel.box[1] && y < sel.box[3]) { sel.drag = [x, y]; snapshot(); return; }
      sel = { path: [[x, y]] }; hideMenu(); return;
    }
    if (st.tool === 'eraser') { snapshot(); cur = { erase: true }; eraseAt(x, y); return; }
    const base = PENS[st.tool] || PENS.pen;
    cur = { k: st.tool === 'shape' || st.tool === 'ruler' ? 'pen' : st.tool, c: st.color, w: (st.tool === 'ruler' ? 2.5 : base.w) * st.size, a: base.a ?? 1, p: [[r1(x), r1(y), e.pressure && e.pointerType === 'pen' ? +e.pressure.toFixed(2) : 0]] };
    if (st.tool === 'shape') cur.shape = st.shape; if (st.tool === 'ruler') cur.shape = 'line';
  });
  const r1 = n => Math.round(n * 10) / 10;
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const z = Math.max(.4, Math.min(4, pinch.z * d / pinch.d)); const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; st.zoom = z; st.px = cx - (pinch.cx - pinch.px) * z / pinch.z; st.py = cy - (pinch.cy - pinch.py) * z / pinch.z; paint(); return; }
    if (panStart) { st.px = panStart[2] + e.offsetX - panStart[0]; st.py = panStart[3] + e.offsetY - panStart[1]; paint(); return; }
    const [x, y] = toPage(e.offsetX, e.offsetY);
    if (imDrag && data.images?.[imSel]) { const m = data.images[imSel]; if (imDrag.r) { const ratio = m.h / m.w; m.w = Math.max(40, x - m.x); m.h = m.w * ratio; } else { m.x = x - imDrag.ox; m.y = y - imDrag.oy; } paint(); return; }
    if (st.tool === 'lasso' && sel) { if (sel.drag) { sel.dx = x - sel.drag[0]; sel.dy = y - sel.drag[1]; sel.items.forEach(s => { s.dx = (s._dx || 0) + sel.dx; s.dy = (s._dy || 0) + sel.dy; }); paint(); } else if (sel.path) { sel.path.push([x, y]); paint(); } return; }
    if (!cur) return;
    if (cur.erase) { eraseAt(x, y); return; }
    let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!evs.length) evs = [e];
    if (cur.shape) cur.p[1] = [r1(x), r1(y)]; else for (const ce of evs) { const [cx, cy] = toPage(ce.offsetX, ce.offsetY); cur.p.push([r1(cx), r1(cy), ce.pressure && ce.pointerType === 'pen' ? +ce.pressure.toFixed(2) : 0]); }
    paint(cur);
  });
  const end = e => {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null; panStart = null;
    if (imDrag) { imDrag = null; persist(); paint(); return; }
    if (st.tool === 'lasso' && sel) {
      if (sel.drag) { sel.items.forEach(s => { s._dx = s.dx; s._dy = s.dy; }); sel.drag = null; sel.box = sel.box.map((v, i) => v + (i % 2 ? sel.dy : sel.dx)); sel.dx = sel.dy = 0; persist(); paint(); showMenu(); return; }
      if (sel.path && sel.path.length > 3) { const P = sel.path; const inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
        const items = data.strokes.filter(s => s.p.some(p => inside(p[0] + (s.dx || 0), p[1] + (s.dy || 0))));
        if (!items.length) { sel = null; paint(); return; }
        let b = [1e9, 1e9, -1e9, -1e9]; items.forEach(s => s.p.forEach(p => { const x = p[0] + (s.dx || 0), y = p[1] + (s.dy || 0); b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }));
        items.forEach(s => { s._dx = s.dx || 0; s._dy = s.dy || 0; }); sel = { items, box: [b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8] }; paint(); showMenu(); }
      return;
    }
    if (cur && !cur.erase) { snapshot(); data.strokes.push(cur); persist(); }
    if (cur?.erase) persist();
    cur = null; paint();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) { const z = Math.max(.4, Math.min(4, st.zoom * (e.deltaY < 0 ? 1.1 : .9))); st.px = e.offsetX - (e.offsetX - st.px) * z / st.zoom; st.py = e.offsetY - (e.offsetY - st.py) * z / st.zoom; st.zoom = z; } else { st.px -= e.deltaX; st.py -= e.deltaY; } paint(); }, { passive: false });
  function eraseAt(x, y) { const r = 10 * st.size / st.zoom; const n = data.strokes.length; data.strokes = data.strokes.filter(s => !s.p.some(p => Math.hypot(p[0] + (s.dx || 0) - x, p[1] + (s.dy || 0) - y) < r + s.w / 2)); if (data.strokes.length !== n) paint(); }
  async function addText(x, y, val = '') { const r = await formBox(L('טקסט', 'Text'), [{ k: 'v', label: L('הקלידו', 'Type'), type: 'textarea' }, { k: 's', label: L('גודל', 'Size'), type: 'number', value: 20 }], { v: val }); if (r?.v) { snapshot(); (data.texts ??= []).push({ x, y, v: r.v, s: +r.s || 20, c: st.color }); data.text = (data.texts || []).map(t => t.v).join('\n') + '\n' + (data.ocr || ''); persist(); paint(); } }
  // lasso menu
  let menu;
  function hideMenu() { menu?.remove(); menu = null; }
  function showMenu() {
    hideMenu(); if (!sel?.box) return;
    const b = sel.box, x = b[0] * st.zoom + st.px, y = b[3] * st.zoom + st.py + 8;
    menu = document.createElement('div'); menu.className = 'lasso-menu'; menu.style.top = Math.min(y, H - 120) + 'px'; menu.style.left = Math.max(4, Math.min(x, W - 320)) + 'px';
    const acts = [['explain', L('תסביר לי', 'Explain this')], ['example', L('תן דוגמה', 'Example')], ['hint', L('רמז', 'Hint')], ['check', L('בדוק את התשובה שלי', 'Check my answer')], ['summary', L('סכם', 'Summarize')], ['translate', L('תרגם', 'Translate')], ['test', L('תבחן אותי', 'Test me')]];
    menu.innerHTML = acts.map(([k, l]) => `<button class="btn s" data-q="${k}">${esc(l)}</button>`).join('') + `<button class="btn s" data-q="color">${L('צבע', 'Colour')}</button><button class="btn s" data-q="big">${L('הגדלה', 'Bigger')}</button><button class="btn s" data-q="small">${L('הקטנה', 'Smaller')}</button><button class="btn s" data-q="dup">${L('שכפול', 'Duplicate')}</button><button class="btn s d" data-q="del">${ic('trash')}</button>`;
    paper.appendChild(menu);
    menu.onclick = e => { const k = e.target.closest('[data-q]')?.dataset.q; if (!k) return;
      if (k === 'del') { snapshot(); data.strokes = data.strokes.filter(s => !sel.items.includes(s)); sel = null; hideMenu(); persist(); paint(); return; }
      if (k === 'color') { snapshot(); sel.items.forEach(s => s.c = st.color); persist(); paint(); return; }
      if (k === 'dup') { snapshot(); const cp = sel.items.map(s => ({ ...JSON.parse(JSON.stringify(s)), dx: (s.dx || 0) + 20, dy: (s.dy || 0) + 20 })); data.strokes.push(...cp); persist(); paint(); return; }
      if (k === 'big' || k === 'small') { snapshot(); const f = k === 'big' ? 1.2 : 1 / 1.2, cx = (sel.box[0] + sel.box[2]) / 2, cy = (sel.box[1] + sel.box[3]) / 2; sel.items.forEach(s => { s.p = s.p.map(p => [(p[0] + (s.dx || 0) - cx) * f + cx - (s.dx || 0), (p[1] + (s.dy || 0) - cy) * f + cy - (s.dy || 0), p[2]]); s.w *= f; }); sel.box = [cx + (sel.box[0] - cx) * f, cy + (sel.box[1] - cy) * f, cx + (sel.box[2] - cx) * f, cy + (sel.box[3] - cy) * f]; persist(); paint(); showMenu(); return; }
      studyBuddy(k, regionBlob(sel.box));
    };
  }
  function regionBlob(b) {
    const c = document.createElement('canvas'); const pad = 10; const w = (b ? b[2] - b[0] : W / st.zoom) + pad * 2, h = (b ? b[3] - b[1] : H / st.zoom) + pad * 2; const k = Math.min(2, 1200 / Math.max(w, h));
    c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.translate(-(b ? b[0] : 0) + pad, -(b ? b[1] : 0) + pad);
    if (data.bg && imgCache[data.bg]?.naturalWidth) { const i = imgCache[data.bg]; const kk = Math.min(1, (W / st.zoom) / i.naturalWidth); x.drawImage(i, 0, 0, i.naturalWidth * kk, i.naturalHeight * kk); }
    const g0 = g; const tmp = { g: x }; data.strokes.forEach(s => { x.save(); x.globalAlpha = s.a ?? 1; x.strokeStyle = s.c; x.lineWidth = s.w; x.lineCap = 'round'; x.lineJoin = 'round'; x.translate(s.dx || 0, s.dy || 0); x.beginPath(); s.p.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); x.restore(); });
    (data.texts || []).forEach(t => { x.fillStyle = t.c || '#222'; x.font = `${t.s || 20}px sans-serif`; x.textAlign = 'right'; t.v.split('\n').forEach((ln, i) => x.fillText(ln, t.x, t.y + i * (t.s || 20) * 1.3)); });
    return new Promise(r => c.toBlob(r, 'image/png'));
  }
  async function studyBuddy(kind, blobP) {
    const P = { explain: 'הסבירי בפשטות את מה שמופיע בקטע', example: 'תני דוגמה נוספת דומה למה שמופיע בקטע, עם פתרון', hint: 'תני רמז אחד בלבד (לא את הפתרון) לשאלה שבקטע', check: 'בדקי את התשובה שכתבתי בקטע. אם יש טעות, הראי איפה בלי לפתור הכול', summary: 'סכמי את הקטע בנקודות קצרות', translate: 'תרגמי את הקטע (לעברית אם הוא באנגלית, לאנגלית אם הוא בעברית)', test: 'כתבי 3 שאלות תרגול על הנושא שבקטע, ואת התשובות בסוף' }[kind] || kind;
    const box = modal(`<div class="row"><div class="orb" style="width:36px;height:36px"></div><h3 style="flex:1">${L('חברותא', 'Study buddy')}</h3><button class="ib" data-close>${ic('x')}</button></div><div id="sbout" style="white-space:pre-wrap;margin-top:12px;min-height:80px">…</div><div id="sbref" class="small muted" style="margin-top:10px"></div><div class="row" style="margin-top:12px"><input type="text" id="sbq" placeholder="${L('שאלת המשך…', 'Follow-up…')}" style="flex:1"><button class="btn p" id="sbgo">${ic('send')}</button></div>`, { wide: true });
    const out = box.querySelector('#sbout');
    const related = S.notebooks.flatMap(n => n.pages.filter(p => p.id !== pg.id && n.subject && n.subject === nb.subject).map(p => `${n.title} › ${p.title}`)).slice(0, 8);
    box.querySelector('#sbref').textContent = related.length ? L('עמודים קשורים: ', 'Related pages: ') + related.join(' · ') : '';
    const hist = [];
    const run = async q => {
      try {
        const blob = await blobP; const s = await (await import('./core.js')).getAI(); const lim = s?.limits ? await s.limits() : {};
        const prompt = `את חברותא ללמידה של נערה בכיתה בבית ספר בישראל. ${bookText(nb.subject)} מחברת: ${nb.title} (${nb.subject || ''}), עמוד: ${pg.title}. טקסט מוקלד/מזוהה בעמוד: ${(data.text || '').slice(0, 1500)}. עמודים אחרים באותו מקצוע: ${related.join(', ')}. אם משהו מתאים לעמוד אחר, צייני את שם העמוד. ${q}. עני בעברית ברורה ובקצרה. ${lim?.images ? 'מצורפת תמונה של הקטע שסומן בלאסו.' : 'אין תמונה, עבדי לפי הטקסט.'}`;
        hist.push({ role: 'user', content: prompt });
        const r = await ask(hist, { cache: false, ...(lim?.images ? { images: [blob] } : {}), onText: ({ text }) => out.textContent = text });
        out.textContent = r.text; hist.push({ role: 'assistant', content: r.text });
      } catch (e) { out.textContent = aiErr(e); }
    };
    run(P);
    box.querySelector('#sbgo').onclick = () => { const q = box.querySelector('#sbq').value.trim(); if (q) { box.querySelector('#sbq').value = ''; out.textContent = '…'; run(q); } };
  }
  // toolbar
  const tb = $('#tb');
  tb.addEventListener('click', async e => {
    const t = e.target.closest('[data-tool]'), c = e.target.closest('[data-col]'), a = e.target.closest('[data-a]');
    if (t) { st.tool = t.dataset.tool; $$('[data-tool]', tb).forEach(b => b.classList.toggle('on', b === t)); $('#shp').hidden = st.tool !== 'shape'; if (st.tool !== 'lasso') { sel = null; hideMenu(); paint(); } }
    if (c) { st.color = c.dataset.col; $$('[data-col]', tb).forEach(b => b.classList.toggle('on', b === c)); }
    if (!a) return; const k = a.dataset.a;
    if (k === 'undo' && undo.length) { redo.push(JSON.stringify(data)); data = JSON.parse(undo.pop()); sel = null; hideMenu(); persist(); paint(); }
    if (k === 'redo' && redo.length) { undo.push(JSON.stringify(data)); data = JSON.parse(redo.pop()); persist(); paint(); }
    if (k === 'zin' || k === 'zout') { const z = Math.max(.4, Math.min(4, st.zoom * (k === 'zin' ? 1.25 : .8))); st.px = W / 2 - (W / 2 - st.px) * z / st.zoom; st.py = H / 2 - (H / 2 - st.py) * z / st.zoom; st.zoom = z; paint(); hideMenu(); }
    if (k === 'buddy') { if (!sel?.box) toast(L('טיפ: סמנו קטע בלאסו כדי לשאול רק עליו. עכשיו אשאל על כל העמוד.', 'Tip: lasso a part to ask about it. Asking about the whole page.')); const choice = await formBox(L('חברותא', 'Study buddy'), [{ k: 'k', label: L('מה לעשות?', 'What should I do?'), type: 'select', options: [['explain', L('תסביר לי', 'Explain')], ['example', L('תן דוגמה', 'Example')], ['hint', L('רמז', 'Hint')], ['check', L('בדוק את התשובה שלי', 'Check my answer')], ['summary', L('סכם', 'Summarize')], ['translate', L('תרגם', 'Translate')], ['test', L('תבחן אותי', 'Test me')]] }]); if (choice) studyBuddy(choice.k, regionBlob(sel?.box)); }
    if (k === 'sticker') { const ST = ['⭐', '💜', '✔️', '❗', '🌸', '📌', '💡', '🎯', '😊', '🔥', '✨', '🩰']; const b = modal(`<h3>${L('מדבקות', 'Stickers')}</h3><div class="chips" style="font-size:28px;margin-top:10px">${ST.map(s => `<button class="chip" data-st="${s}" style="font-size:26px">${s}</button>`).join('')}</div>`); b.onclick = ev => { const s = ev.target.closest('[data-st]')?.dataset.st; if (!s) return; closeModal(); snapshot(); const [x, y] = toPage(W / 2, H / 3); (data.texts ??= []).push({ x, y, v: s, s: 40 }); persist(); paint(); }; }
    if (k === 'ocr') { out(); }
  });
  async function out() {
    const b = modal(`<h3>${L('זיהוי כתב יד', 'Handwriting recognition')}</h3><div id="ocro" style="white-space:pre-wrap;margin:10px 0">…</div><div class="row"><button class="btn" data-close>${L('סגירה', 'Close')}</button><button class="btn p" id="ocrsave" disabled>${L('שמירה לחיפוש', 'Save for search')}</button></div>`);
    try { const s = await (await import('./core.js')).getAI(); if (!s) throw { code: 'demo' }; const lim = await s.limits(); if (!lim.images) throw { code: 'noimg' };
      const r = await ask('תעתיקי את כל הכתב (בכתב יד או מודפס) שבתמונה, כמו שהוא, בלי הסברים. אם אין טקסט, כתבי "אין טקסט".', { images: [await regionBlob(sel?.box)] }); b.querySelector('#ocro').textContent = r.text; const sv = b.querySelector('#ocrsave'); sv.disabled = false; sv.onclick = () => { data.ocr = r.text; data.text = (data.texts || []).map(t => t.v).join('\n') + '\n' + r.text; persist(); closeModal(); toast(L('נשמר. עכשיו אפשר למצוא את העמוד בחיפוש.', 'Saved. The page is now searchable.')); }; }
    catch (e) { b.querySelector('#ocro').textContent = e?.code === 'noimg' ? L('זיהוי תמונה לא זמין בתצוגה הזו.', 'Image recognition unavailable here.') : aiErr(e); }
  }
  $('#colx').oninput = e => st.color = e.target.value; $('#sz').oninput = e => st.size = +e.target.value; $('#shp').onchange = e => st.shape = e.target.value;
  $('#imgin').onchange = async e => { const f = e.target.files[0]; if (!f) return; const src = await savePhoto(f, 900); const i = new Image(); i.onload = () => { snapshot(); const w = Math.min(i.width, W / st.zoom * .4, 260), h = i.height * w / i.width; const [cx, cy] = toPage(W / 2, Math.min(H, innerHeight) / 3); (data.images ??= []).push({ src, x: cx - w / 2, y: Math.max(0, cy - h / 2), w, h }); imSel = data.images.length - 1; persist(); paint(); toast(L('גררי את התמונה כדי להזיז. העיגול הסגול בפינה משנה גודל, ה-× האדום מוחק. כדי לבחור אותה שוב: כלי היד או הלאסו.', 'Drag to move. Purple corner resizes, red × deletes. To select it again, use the hand or lasso tool.')); }; i.src = src; e.target.value = ''; };
  $('#pgt').onchange = e => { pg.title = e.target.value; save('notebooks'); };
  $('#pgpaper').onchange = e => { pg.paper = e.target.value; save('notebooks'); paint(); };
  bindActions(v.querySelector('.row'), {
    close: () => { savePage(pg.id, data); openPg = null; draw(); },
    bm: (_, el) => { pg.bm = !pg.bm; el.classList.toggle('on'); save('notebooks'); },
    pdel: async () => { if (await confirmBox(L('למחוק את העמוד?', 'Delete this page?'), L('מחיקה', 'Delete'))) { nb.pages = nb.pages.filter(p => p.id !== pg.id); dropPage(pg.id); save('notebooks'); openPg = null; draw(); } },
    export: async () => { const blob = await regionBlob(null); const url = URL.createObjectURL(blob); const dl = await (await import('./core.js')).getDownloads(); modal(`<h3>${L('ייצוא העמוד', 'Export page')}</h3><img src="${url}" alt="" style="width:100%;border-radius:12px;margin:10px 0;background:#fff"><div class="row">${dl ? `<button class="btn p" id="dlpng">${ic('down')}PNG</button><button class="btn" id="dlpdf">${ic('down')}PDF</button>` : `<span class="small muted">${L('לחיצה ארוכה על התמונה כדי לשמור אותה', 'Long-press the image to save it')}</span>`}<span class="sp"></span><button class="btn" data-close>${L('סגירה', 'Close')}</button></div>`, { wide: true });
      if (dl) { $('#dlpng').onclick = async () => { try { await dl.save({ filename: pg.title + '.png', data: blob }); } catch { } }; $('#dlpdf').onclick = async () => { try { await dl.save({ filename: pg.title + '.pdf', data: await toPDF(blob) }); } catch { toast(L('הייצוא בוטל', 'Export cancelled')); } }; } },
  });
}
// minimal single-image PDF writer
async function toPDF(pngBlob) {
  const bmp = await createImageBitmap(pngBlob); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0);
  const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer());
  const W = 595, H = Math.round(595 * c.height / c.width); const enc = new TextEncoder(); const parts = []; const offs = []; let len = 0;
  const push = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
  push('%PDF-1.4\n'); const obj = (n, s, bin) => { offs[n] = len; push(`${n} 0 obj\n${s}`); if (bin) { push(bin); push('\nendstream'); } push('\nendobj\n'); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg);
  const cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`; obj(5, `<< /Length ${cs.length} >>\nstream\n`, enc.encode(cs));
  const xref = len; push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

// ---------------- homework ----------------
function hw(v, draw) {
  const open = S.homework.filter(h => !h.done).sort((a, b) => a.due.localeCompare(b.due)), done = S.homework.filter(h => h.done);
  const row = h => `<div class="li ${h.done ? 'done' : ''}"><button class="chk ${h.done ? 'on' : ''}" data-a="tg" data-id="${h.id}">${h.done ? ic('check') : ''}</button><span class="t">${esc(h.title)}<br><span class="small muted">${esc(h.subject)} · ${fmtD(h.due)}${!h.done && daysUntil(h.due) < 0 ? ' · ' + L('באיחור', 'late') : ''}</span></span><button class="ib" data-a="ed" data-id="${h.id}">${ic('edit')}</button></div>`;
  v.innerHTML = `<div class="grid"><div class="card"><h3>${ic('school')}${L('לביצוע', 'To do')}<span class="sp"></span><button class="btn s p" data-a="add">${ic('plus')}${L('הוספה', 'Add')}</button></h3>${open.map(row).join('') || `<div class="empty">${L('אין שיעורי בית!', 'No homework!')}</div>`}</div><div class="card"><h3>${L('הוגש', 'Done')}</h3>${done.map(row).join('') || '<div class="empty">—</div>'}</div></div>`;
  const form = async h => { const r = await formBox(h ? L('עריכה', 'Edit') : L('שיעורי בית', 'Homework'), [{ k: 'subject', label: L('מקצוע', 'Subject') }, { k: 'due', label: L('להגשה עד', 'Due'), type: 'date', value: addDays(today(), 1) }, { k: 'title', label: L('מה צריך לעשות', 'What to do'), type: 'textarea' }], h || {}, { del: !!h }); if (!r) return; if (r === '__delete') S.homework = S.homework.filter(x => x.id !== h.id); else if (h) Object.assign(h, r); else S.homework.push({ id: uid(), ...r, done: false }); save('homework'); draw(); };
  bindActions(v, { add: () => form(), ed: id => form(S.homework.find(x => x.id === id)), tg: id => { const h = S.homework.find(x => x.id === id); h.done = !h.done; if (h.done) logAct('homework', L('הגשת: ', 'Done: ') + h.title, 'school'); save('homework'); draw(); } });
}

// ---------------- exam center ----------------
function exams(v, draw, ctx) {
  const up = S.exams.sort((a, b) => a.date.localeCompare(b.date));
  const mistakes = S.w.school?.mistakes || [];
  const weak = {}; mistakes.forEach(m => weak[m.deck] = (weak[m.deck] || 0) + 1);
  v.innerHTML = `<div class="grid"><div class="card"><h3>${ic('flag')}${L('לוח מבחנים', 'Exam calendar')}<span class="sp"></span><button class="btn s p" data-a="add">${ic('plus')}${L('מבחן', 'Exam')}</button></h3>${up.map(x => { const plan = S.tasks.filter(t => t.examId === x.id); const pd = plan.filter(t => t.done).length; return `<div class="li"><span class="t"><b>${esc(x.subject)}</b> · ${fmtD(x.date)}<br><span class="small muted">${esc(x.topic || '')}</span>${plan.length ? `<div class="bar" style="margin-top:6px"><i style="width:${pd / plan.length * 100}%"></i></div><span class="small muted">${L('תוכנית למידה', 'Study plan')} ${pd}/${plan.length}</span>` : ''}</span><div class="col" style="gap:4px">${!plan.length ? `<button class="btn s" data-a="plan" data-id="${x.id}">${L('תוכנית', 'Plan')}</button>` : ''}<button class="btn s" data-a="prac" data-id="${x.id}">${L('מבחן תרגול', 'Practice')}</button><button class="btn s g" data-a="ed" data-id="${x.id}">${ic('edit')}</button></div></div>`; }).join('') || `<div class="empty">${L('אין מבחנים', 'No exams')}</div>`}</div>
  <div class="card"><h3>${ic('star')}${L('זיהוי חולשות', 'Weak spots')}</h3>${Object.keys(weak).length ? Object.entries(weak).sort((a, b) => b[1] - a[1]).map(([d, n]) => `<div class="li"><span class="t">${esc(d)}</span><span class="tag">${n} ${L('טעויות', 'mistakes')}</span><button class="btn s" data-a="rev" data-id="${esc(d)}">${L('חזרה', 'Review')}</button></div>`).join('') : `<div class="empty">${L('אחרי תרגול בכרטיסיות ובמשחקים, כאן יופיעו נושאים לחיזוק', 'After practice, weak topics will show here')}</div>`}
  <h3 style="margin-top:14px">${ic('check')}${L('התקדמות', 'Progress')}</h3>${decks().map(d => { const cs = S.cards.filter(c => c.deck === d); const m = cs.filter(c => c.box >= 3).length; return `<div class="li"><span class="t small">${esc(d)}</span><div class="bar" style="width:50%"><i style="width:${m / Math.max(1, cs.length) * 100}%"></i></div><span class="small muted">${m}/${cs.length}</span></div>`; }).join('')}</div>
  <div class="card"><h3>${ic('sparkle')}${L('סיכום אוטומטי ממחברת', 'Auto summary from notebook')}</h3><select id="sumnb">${S.notebooks.map(n => `<option value="${n.id}">${esc(n.title)}</option>`).join('')}</select><button class="btn p" data-a="sum" style="margin-top:10px">${L('סכמי לי', 'Summarize')}</button><div id="sumout" class="small" style="white-space:pre-wrap;margin-top:10px"></div></div></div>`;
  const form = async x => { const r = await formBox(L('מבחן', 'Exam'), [{ k: 'subject', label: L('מקצוע', 'Subject') }, { k: 'date', label: L('תאריך', 'Date'), type: 'date', value: addDays(today(), 7) }, { k: 'topic', label: L('חומר', 'Topics'), type: 'textarea' }], x || {}, { del: !!x }); if (!r) return; if (r === '__delete') { S.exams = S.exams.filter(e => e.id !== x.id); S.tasks = S.tasks.filter(t => t.examId !== x.id); save('exams', 'tasks'); return draw(); } if (x) { Object.assign(x, r); save('exams'); } else ctx.applyActions([{ type: 'exam', ...r }]); draw(); };
  bindActions(v, {
    add: () => form(), ed: id => form(S.exams.find(x => x.id === id)),
    plan: id => { const x = S.exams.find(e => e.id === id); ctx.applyActions([{ type: 'studyplan', examId: id, subject: x.subject, date: x.date }]); draw(); },
    rev: d => { tab = 'cards'; v._deck = d; draw(); },
    prac: async id => { const x = S.exams.find(e => e.id === id); const box = modal(`<h3>${L('מבחן תרגול', 'Practice exam')}: ${esc(x.subject)}</h3><div id="pxo" style="margin-top:10px">…</div>`, { wide: true });
      const mis = (S.w.school?.mistakes || []).filter(m => m.deck === x.subject).map(m => m.q).slice(0, 10);
      try { const r = await askJSON(`צרי מבחן תרגול ב${x.subject} לנערה בחטיבת ביניים/תיכון בישראל. ${bookText(x.subject)} חומר: ${x.topic}. שאלות שטעתה בהן בעבר: ${mis.join('; ')}. החזירי JSON בלבד: {"questions":[{"q":"שאלה","options":["א","ב","ג","ד"],"answer":0,"why":"הסבר קצר"}]} עם 6 שאלות.`);
        const Q = r.questions || []; let score = 0, done = 0;
        box.querySelector('#pxo').innerHTML = Q.map((q, i) => `<div class="card" style="margin-bottom:10px" data-qi="${i}"><b>${i + 1}. ${esc(q.q)}</b><div class="col" style="margin-top:8px">${q.options.map((o, j) => `<button class="btn" data-o="${j}" style="justify-content:flex-start">${esc(o)}</button>`).join('')}</div><p class="small" hidden></p></div>`).join('') + `<p id="pxs"></p>`;
        box.querySelector('#pxo').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const c = b.closest('[data-qi]'); if (c.dataset.done) return; c.dataset.done = 1; const q = Q[c.dataset.qi]; const ok = +b.dataset.o === q.answer; if (ok) score++; else { S.w.school ??= {}; (S.w.school.mistakes ??= []).push({ deck: x.subject, q: q.q, d: today() }); save('w'); } done++; b.style.background = ok ? '#bff0dc' : '#ffc2d0'; c.querySelector('p').hidden = false; c.querySelector('p').textContent = (ok ? '✓ ' : '✗ ') + q.why; if (done === Q.length) { box.querySelector('#pxs').innerHTML = `<b>${L('ציון', 'Score')}: ${Math.round(score / Q.length * 100)}</b>`; logAct('practice', L(`מבחן תרגול ב${x.subject}: ${score}/${Q.length}`, `Practice ${x.subject}: ${score}/${Q.length}`), 'school'); } };
      } catch (e) { box.querySelector('#pxo').textContent = aiErr(e); } },
    sum: async () => { const nb = S.notebooks.find(n => n.id === $('#sumnb').value); const o = $('#sumout'); o.textContent = '…'; const texts = (await Promise.all(nb.pages.map(async p => (await getPage(p.id))?.text || ''))).join('\n'); try { const r = await ask(`סכמי לקראת מבחן את חומרי המחברת "${nb.title}" (${nb.subject}). כותרות העמודים: ${nb.pages.map(p => p.title).join(', ')}. טקסט מזוהה: ${texts.slice(0, 4000) || 'אין טקסט מזוהה, סכמי לפי הכותרות והנושאים בלבד ואמרי זאת'}. כתבי סיכום בנקודות + 3 שאלות לבדיקה עצמית.`, { onText: ({ text }) => o.textContent = text }); o.textContent = r.text; } catch (e) { o.textContent = aiErr(e); } },
  });
}
const decks = () => [...new Set(S.cards.map(c => c.deck))];

// ---------------- flashcards (Leitner) ----------------
function cards(v, draw) {
  const deck = v._deck || decks()[0] || '';
  const list = S.cards.filter(c => c.deck === deck).sort((a, b) => a.box - b.box);
  let i = 0, flip = false;
  v.innerHTML = `<div class="row" style="margin-bottom:12px"><select id="deck" style="max-width:240px">${decks().map(d => `<option ${d === deck ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select><span class="sp"></span><button class="btn s" data-a="ai">${ic('sparkle')}${L('יצירה עם AI', 'Generate with AI')}</button><button class="btn s p" data-a="add">${ic('plus')}${L('כרטיסייה', 'Card')}</button></div>
  <div class="card flash" id="fc"></div><div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-a="no">${L('עוד לא', 'Not yet')}</button><button class="btn p" data-a="yes">${L('ידעתי!', 'Got it!')}</button></div>
  <div class="card" style="margin-top:14px"><h3>${L('כל הכרטיסיות', 'All cards')}</h3>${list.map(c => `<div class="li"><span class="t small">${esc(c.q)} → ${esc(c.a)}</span><span class="tag">${L('קופסה', 'Box')} ${c.box}</span><button class="ib" data-a="ed" data-id="${c.id}">${ic('edit')}</button></div>`).join('') || '<div class="empty">—</div>'}</div>`;
  const fc = $('#fc'); const show = () => { const c = list[i]; fc.innerHTML = c ? `<div><div class="small muted">${flip ? L('תשובה', 'Answer') : L('שאלה – הקישו להפוך', 'Question – tap to flip')} · ${i + 1}/${list.length}</div><div style="margin-top:10px">${esc(flip ? c.a : c.q)}</div></div>` : `<div class="muted">${L('אין כרטיסיות בחפיסה', 'No cards in this deck')}</div>`; };
  fc.onclick = () => { flip = !flip; show(); }; show();
  $('#deck').onchange = e => { v._deck = e.target.value; draw(); };
  const form = async c => { const r = await formBox(L('כרטיסייה', 'Card'), [{ k: 'deck', label: L('חפיסה', 'Deck'), value: deck }, { k: 'q', label: L('שאלה', 'Question'), type: 'textarea' }, { k: 'a', label: L('תשובה', 'Answer'), type: 'textarea' }], c || {}, { del: !!c }); if (!r) return; if (r === '__delete') S.cards = S.cards.filter(x => x.id !== c.id); else if (c) Object.assign(c, r); else S.cards.push({ id: uid(), ...r, box: 1 }); save('cards'); draw(); };
  bindActions(v, {
    yes: () => { const c = list[i]; if (!c) return; c.box = Math.min(5, c.box + 1); save('cards'); i = (i + 1) % list.length; flip = false; show(); },
    no: () => { const c = list[i]; if (!c) return; c.box = 1; S.w.school ??= {}; (S.w.school.mistakes ??= []).push({ deck: c.deck, q: c.q, d: today() }); save('cards', 'w'); i = (i + 1) % list.length; flip = false; show(); },
    add: () => form(), ed: id => form(S.cards.find(c => c.id === id)),
    ai: async () => { const r = await formBox(L('כרטיסיות עם AI', 'AI flashcards'), [{ k: 'deck', label: L('מקצוע / חפיסה', 'Deck'), value: deck }, { k: 't', label: L('נושא או טקסט מהמחברת', 'Topic or notes'), type: 'textarea' }]); if (!r?.t) return; toast(L('יוצרת כרטיסיות…', 'Generating…')); try { const j = await askJSON(`צרי 8 כרטיסיות למידה (שאלה קצרה ותשובה קצרה) בעברית על: ${r.t}. JSON בלבד: {"cards":[{"q":"","a":""}]}`); (j.cards || []).forEach(c => S.cards.push({ id: uid(), deck: r.deck, q: c.q, a: c.a, box: 1 })); save('cards'); v._deck = r.deck; draw(); } catch (e) { toast(aiErr(e)); } },
  });
}

// ---------------- games ----------------
function games(v, draw) {
  const pool = S.cards.length ? S.cards : [{ q: '2+2', a: '4' }];
  v.innerHTML = `<div class="grid">${[['trivia', L('טריוויה', 'Trivia'), 'star'], ['memory', L('משחק זיכרון', 'Memory'), 'grip'], ['tf', L('נכון או לא נכון', 'True or false'), 'check'], ['match', L('התאמות', 'Matching'), 'copy'], ['timed', L('אתגר נגד השעון', 'Timed challenge'), 'clock'], ['escape', L('חדר בריחה לימודי', 'Escape room'), 'lock'], ['multi', L('חידון עם חברות', 'Quiz with friends'), 'social']].map(([k, l, i]) => `<button class="card wtile" data-g="${k}" style="--wc:var(--a2)"><span class="ic">${ic(i)}</span><b>${l}</b></button>`).join('')}</div><div id="game" style="margin-top:16px"></div>`;
  const G = $('#game'); const shuf = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const finish = (n, of, name) => { G.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:10px;text-align:center"><div class="kpi">${n}/${of}</div><p>${L('כל הכבוד!', 'Well done!')}</p></div>`); logAct('game', `${name}: ${n}/${of}`, 'school'); };
  v.querySelector('.grid').onclick = e => {
    const k = e.target.closest('[data-g]')?.dataset.g; if (!k) return;
    if (k === 'trivia' || k === 'timed') {
      const qs = shuf(pool).slice(0, 8); let i = 0, sc = 0, t0 = Date.now(); let tm;
      const step = () => { if (i >= qs.length || (k === 'timed' && Date.now() - t0 > 60000)) { clearInterval(tm); return finish(sc, qs.length, k); } const q = qs[i]; const opts = shuf([q.a, ...shuf(pool.filter(x => x.a !== q.a)).slice(0, 3).map(x => x.a)]); G.innerHTML = `<div class="card">${k === 'timed' ? `<div class="count" id="tt">60</div>` : ''}<p class="small muted">${i + 1}/${qs.length}</p><h3>${esc(q.q)}</h3><div class="col">${opts.map(o => `<button class="btn" data-o="${esc(o)}" style="justify-content:flex-start">${esc(o)}</button>`).join('')}</div></div>`; G.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const ok = b.dataset.o === q.a; if (ok) sc++; b.style.background = ok ? '#bff0dc' : '#ffc2d0'; setTimeout(() => { i++; step(); }, 500); }); };
      if (k === 'timed') tm = setInterval(() => { const el = $('#tt'); if (!el) return clearInterval(tm); const left = 60 - Math.floor((Date.now() - t0) / 1000); el.textContent = Math.max(0, left); if (left <= 0) { clearInterval(tm); finish(sc, qs.length, k); } }, 250);
      step();
    }
    if (k === 'tf') { const qs = shuf(pool).slice(0, 8); let i = 0, sc = 0; const step = () => { if (i >= qs.length) return finish(sc, qs.length, 'tf'); const q = qs[i]; const truth = Math.random() > .5; const shown = truth ? q.a : (shuf(pool.filter(x => x.a !== q.a))[0]?.a || q.a + '?'); G.innerHTML = `<div class="card"><h3>${esc(q.q)}</h3><p style="font-size:20px">${esc(shown)}</p><div class="row"><button class="btn p" data-v="1">${L('נכון', 'True')}</button><button class="btn" data-v="0">${L('לא נכון', 'False')}</button></div></div>`; G.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if ((b.dataset.v === '1') === (shown === q.a)) sc++; i++; step(); }); }; step(); }
    if (k === 'memory' || k === 'match') {
      const qs = shuf(pool).slice(0, 6); const tiles = shuf(qs.flatMap((q, n) => [{ n, t: q.q }, { n, t: q.a }])); let open = [], got = 0, moves = 0;
      G.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${tiles.map((t, i) => `<button class="card" data-i="${i}" style="min-height:90px;cursor:pointer;font-size:14px">${k === 'match' ? esc(t.t) : '?'}</button>`).join('')}</div>`;
      G.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || b.dataset.ok || open.includes(b)) return; if (k === 'memory') b.textContent = tiles[b.dataset.i].t; b.style.outline = '3px solid var(--acc)'; open.push(b); if (open.length === 2) { moves++; const [a, c] = open; if (tiles[a.dataset.i].n === tiles[c.dataset.i].n) { a.dataset.ok = c.dataset.ok = 1; a.style.background = c.style.background = '#bff0dc'; got++; open = []; if (got === qs.length) { G.onclick = null; finish(qs.length, moves, k); } } else setTimeout(() => { open.forEach(x => { x.style.outline = ''; if (k === 'memory') x.textContent = '?'; }); open = []; }, 700); } };
    }
    if (k === 'escape') { const qs = shuf(pool).slice(0, 4); let i = 0; const step = () => { if (i >= qs.length) { G.innerHTML = `<div class="card" style="text-align:center"><div style="width:60px;margin:auto">${ic('lock')}</div><h2>${L('ברחת מהחדר!', 'You escaped!')}</h2></div>`; logAct('game', L('חדר בריחה הושלם', 'Escape room done'), 'school'); return; } const q = qs[i]; G.innerHTML = `<div class="card"><p class="small muted">${L('מנעול', 'Lock')} ${i + 1}/${qs.length}</p><h3>${esc(q.q)}</h3><div class="row"><input type="text" id="esc" placeholder="${L('הקוד הוא התשובה', 'The code is the answer')}" style="flex:1"><button class="btn p" id="escgo">${L('פתיחה', 'Unlock')}</button></div><p class="small muted" id="eh"></p></div>`; $('#escgo').onclick = () => { const a = $('#esc').value.trim().toLowerCase(), r = q.a.toLowerCase(); if (a && (r.includes(a) || a.includes(r))) { i++; step(); } else $('#eh').textContent = L('רמז: מתחיל ב-', 'Hint: starts with ') + q.a.slice(0, 2); }; }; step(); }
    if (k === 'multi') { G.innerHTML = `<div class="card"><h3>${L('חידון עם חברות', 'Quiz with friends')}</h3><p>${L('שחקו על מכשיר אחד: כל אחת עונה בתורה, Orbit סופר נקודות. משחק מרחוק בזמן אמת יגיע בשלב הבא.', 'Pass-and-play on one device; Orbit keeps score. Live remote play comes in a later stage.')}</p><input type="text" id="pl" placeholder="${L('שמות השחקניות, מופרדים בפסיק', 'Player names, comma separated')}"><button class="btn p" id="plgo" style="margin-top:10px">${L('מתחילות', 'Start')}</button></div>`; $('#plgo').onclick = () => { const P = $('#pl').value.split(',').map(s => s.trim()).filter(Boolean); if (!P.length) return; const sc = Object.fromEntries(P.map(p => [p, 0])); const qs = shuf(pool).slice(0, P.length * 3); let i = 0; const step = () => { if (i >= qs.length) { G.innerHTML = `<div class="card"><h3>${L('תוצאות', 'Results')}</h3>${Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([p, s]) => `<div class="li"><span class="t">${esc(p)}</span><b>${s}</b></div>`).join('')}</div>`; return; } const pl = P[i % P.length], q = qs[i]; const opts = shuf([q.a, ...shuf(pool.filter(x => x.a !== q.a)).slice(0, 3).map(x => x.a)]); G.innerHTML = `<div class="card"><p>${L('התור של', 'Turn')}: <b>${esc(pl)}</b></p><h3>${esc(q.q)}</h3><div class="col">${opts.map(o => `<button class="btn" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`; G.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { if (b.dataset.o === q.a) sc[pl]++; i++; step(); }); }; step(); }; }
  };
}

// ---------------- grades ----------------
export function gradeStats() {
  const by = {}; S.grades.forEach(g => { (by[g.subject] ??= []).push(g); });
  const avg = gs => { const w = gs.reduce((a, g) => a + (+g.weight || 1), 0); return w ? gs.reduce((a, g) => a + g.score * (+g.weight || 1), 0) / w : 0; };
  const subj = Object.entries(by).map(([s, gs]) => [s, avg(gs), gs]); const all = subj.length ? subj.reduce((a, x) => a + x[1], 0) / subj.length : 0;
  return { subj, all, avg };
}
function grades(v, draw) {
  const { subj, all, avg } = gradeStats(); const sorted = [...S.grades].sort((a, b) => a.date.localeCompare(b.date));
  v.innerHTML = `<div class="grid"><div class="card"><h3>${ic('star')}${L('ממוצע כללי', 'Overall average')}</h3><div class="kpi">${all.toFixed(1)}</div><div class="chart" style="margin-top:14px">${sorted.slice(-10).map(g => `<div style="height:${g.score}%" title="${esc(g.subject)}"><span>${g.score}</span></div>`).join('')}</div><p class="small muted">${L('10 הציונים האחרונים', 'Last 10 grades')}</p></div>
  <div class="card"><h3>${L('לפי מקצוע (ממוצע משוקלל)', 'By subject (weighted)')}</h3>${subj.map(([s, a]) => `<div class="li"><span class="t">${esc(s)}</span><div class="bar" style="width:40%"><i style="width:${a}%"></i></div><b>${a.toFixed(1)}</b></div>`).join('') || '<div class="empty">—</div>'}</div>
  <div class="card"><h3>${ic('calc')}${L('מחשבון יעד', 'Goal calculator')}</h3><div class="fg"><label class="f">${L('מקצוע', 'Subject')}<select id="gs">${subj.map(([s]) => `<option>${esc(s)}</option>`).join('')}</select></label><label class="f">${L('ממוצע יעד', 'Target')}<input type="number" id="gt" value="90"></label><label class="f">${L('משקל המבחן הבא', 'Next weight')}<input type="number" id="gw" value="30"></label></div><p id="gout" style="margin-top:10px"></p></div>
  <div class="card" style="grid-column:1/-1"><h3>${L('כל הציונים', 'All grades')}<span class="sp"></span><button class="btn s p" data-a="add">${ic('plus')}${L('ציון', 'Grade')}</button></h3><div class="scroll"><table><tr><th>${L('מקצוע', 'Subject')}</th><th>${L('מטלה', 'Item')}</th><th>${L('ציון', 'Score')}</th><th>${L('משקל', 'Weight')}</th><th>${L('תאריך', 'Date')}</th><th></th></tr>${sorted.reverse().map(g => `<tr><td>${esc(g.subject)}</td><td>${esc(g.name || '')}</td><td><b>${g.score}</b></td><td>${g.weight}%</td><td>${fmtD(g.date)}</td><td><button class="ib" data-a="ed" data-id="${g.id}">${ic('edit')}</button></td></tr>`).join('')}</table></div></div></div>`;
  const calc = () => { const s = $('#gs')?.value; const gs = S.grades.filter(g => g.subject === s); const W = gs.reduce((a, g) => a + (+g.weight || 1), 0), cur = gs.reduce((a, g) => a + g.score * (+g.weight || 1), 0); const t = +$('#gt').value, w = +$('#gw').value; const need = (t * (W + w) - cur) / w; $('#gout').innerHTML = s ? (need > 100 ? L(`כדי להגיע ל-${t} צריך ${need.toFixed(0)}, וזה מעל 100. אפשר לכוון ליעד אחר.`, `You'd need ${need.toFixed(0)} – above 100.`) : need <= 0 ? L('כבר הגעת ליעד!', 'Already there!') : L(`צריך לקבל לפחות <b>${need.toFixed(0)}</b> במבחן הבא.`, `You need at least <b>${need.toFixed(0)}</b>.`)) : ''; };
  ['gs', 'gt', 'gw'].forEach(id => $('#' + id) && ($('#' + id).oninput = calc)); calc();
  const form = async g => { const r = await formBox(L('ציון', 'Grade'), [{ k: 'subject', label: L('מקצוע', 'Subject') }, { k: 'name', label: L('מטלה', 'Item') }, { k: 'score', label: L('ציון', 'Score'), type: 'number' }, { k: 'weight', label: L('משקל %', 'Weight %'), type: 'number', value: 20 }, { k: 'date', label: L('תאריך', 'Date'), type: 'date', value: today() }], g || {}, { del: !!g }); if (!r) return; if (r === '__delete') S.grades = S.grades.filter(x => x.id !== g.id); else if (g) Object.assign(g, r); else { S.grades.push({ id: uid(), ...r }); logAct('grade', `${r.subject}: ${r.score}`, 'school'); } save('grades'); draw(); };
  bindActions(v, { add: () => form(), ed: id => form(S.grades.find(g => g.id === id)) });
}

// ---------------- smart school bag ----------------
function bag(v, draw) {
  const tm = addDays(today(), 1), wd = parseD(tm).getDay(); const classes = S.timetable[wd] || [];
  const B = S.w.school?.bagRules || { 'ספורט': ['בגדי ספורט', 'בקבוק מים', 'נעלי ספורט'], 'אומנות': ['צבעים', 'מחברת סקיצות'], 'מחשבים': ['אוזניות'], 'ביולוגיה': ['חלוק מעבדה'] };
  const items = new Set(['קלמר', 'מטען', 'בקבוק מים', 'אוכל לבית הספר']);
  classes.forEach(c => { items.add(L(`ספר ומחברת ${c}`, `${c} book & notebook`)); (B[c] || []).forEach(x => items.add(x)); });
  S.homework.filter(h => !h.done && h.due === tm).forEach(h => items.add(L(`להגיש: ${h.title}`, `Hand in: ${h.title}`)));
  eventsOn(tm).filter(e => e.world === 'dance').forEach(e => { items.add(L('תיק ריקוד', 'Dance bag')); S.wardrobe.filter(i => i.cat === 'בגדי ריקוד').forEach(i => items.add(i.name + (i.status !== 'clean' ? L(' (לא נקי!)', ' (not clean!)') : ''))); });
  eventsOn(tm).forEach(e => (e.pack || '').split(',').map(s => s.trim()).filter(Boolean).forEach(x => items.add(x)));
  const chk = S.w.school?.bag?.[tm] || {};
  v.innerHTML = `<div class="grid"><div class="card"><h3>${ic('bag')}${L('מה לארוז למחר', 'Pack for tomorrow')} · ${fmtD(tm)}</h3><p class="small muted">${L('לפי המערכת:', 'From timetable:')} ${classes.map(esc).join(', ') || L('אין לימודים', 'No school')}</p>${[...items].map(x => `<div class="li ${chk[x] ? 'done' : ''}"><button class="chk ${chk[x] ? 'on' : ''}" data-a="c" data-id="${esc(x)}">${chk[x] ? ic('check') : ''}</button><span class="t">${esc(x)}</span></div>`).join('')}</div>
  <div class="card"><h3>${L('כללים: מקצוע ← מה להביא', 'Rules: subject → items')}<span class="sp"></span><button class="btn s" data-a="rule">${ic('edit')}</button></h3>${Object.entries(B).map(([k, a]) => `<div class="li"><b class="small">${esc(k)}</b><span class="t small">${a.map(esc).join(', ')}</span></div>`).join('')}</div></div>`;
  bindActions(v, { c: id => { S.w.school ??= {}; const b = (S.w.school.bag ??= {}); const d = (b[tm] ??= {}); d[id] = !d[id]; save('w'); draw(); },
    rule: async () => { const r = await formBox(L('כללי אריזה', 'Packing rules'), [{ k: 'v', label: L('שורה לכל מקצוע: מקצוע: פריט, פריט', 'One line each: subject: item, item'), type: 'textarea' }], { v: Object.entries(B).map(([k, a]) => `${k}: ${a.join(', ')}`).join('\n') }); if (!r) return; S.w.school ??= {}; S.w.school.bagRules = Object.fromEntries(r.v.split('\n').filter(l => l.includes(':')).map(l => { const [k, ...rest] = l.split(':'); return [k.trim(), rest.join(':').split(',').map(s => s.trim()).filter(Boolean)]; })); save('w'); draw(); } });
}

// ---------------- missed class ----------------
function missed(v, draw) {
  const M = (S.w.school ??= {}).missed ??= [];
  v.innerHTML = `<div class="grid"><div class="card"><h3>${ic('life')}${L('יום שפספסתי', 'A day I missed')}</h3><label class="f">${L('תאריך', 'Date')}<input type="date" id="md" value="${addDays(today(), -1)}"></label><p class="small muted" id="mcl" style="margin-top:8px"></p><button class="btn p" data-a="new" style="margin-top:10px">${L('פתיחת תיק השלמות', 'Start catch-up')}</button></div>
  ${M.map(m => `<div class="card"><h3>${fmtD(m.date)}<span class="sp"></span><button class="ib" data-a="del" data-id="${m.id}">${ic('trash')}</button></h3>${m.classes.map((c, i) => `<div class="li ${c.got ? 'done' : ''}"><button class="chk ${c.got ? 'on' : ''}" data-a="got" data-id="${m.id}|${i}">${c.got ? ic('check') : ''}</button><span class="t">${esc(c.s)}${c.from ? `<br><span class="small muted">${L('חומר מ', 'From ')}${esc(c.from)}</span>` : ''}</span><button class="btn s" data-a="req" data-id="${m.id}|${i}">${L('לבקש מחברה', 'Ask a friend')}</button></div>`).join('')}
    <label class="btn s" style="margin-top:8px">${ic('image')}${L('הוספת צילום חומר', 'Add a photo of notes')}<input type="file" accept="image/*" data-mup="${m.id}" hidden></label><div class="row" style="margin-top:8px">${(m.files || []).map(f => `<img src="${esc(f)}" alt="" style="width:70px;height:70px;object-fit:cover;border-radius:10px">`).join('')}</div>
    <button class="btn p s" data-a="lesson" data-id="${m.id}" style="margin-top:10px">${ic('sparkle')}${L('שיעור השלמה אישי', 'Personal catch-up lesson')}</button><div class="small" style="white-space:pre-wrap;margin-top:8px" id="ml_${m.id}">${esc(m.lesson || '')}</div></div>`).join('')}</div>`;
  const showCl = () => { const d = $('#md').value; $('#mcl').textContent = L('שיעורים באותו יום: ', 'Classes that day: ') + ((S.timetable[parseD(d).getDay()] || []).join(', ') || '—'); }; $('#md').onchange = showCl; showCl();
  v.addEventListener('change', async e => { const id = e.target.dataset.mup; if (!id || !e.target.files[0]) return; const m = M.find(x => x.id === id); (m.files ??= []).push(await savePhoto(e.target.files[0], 1000)); save('w'); draw(); });
  bindActions(v, {
    new: () => { const d = $('#md').value; M.unshift({ id: uid(), date: d, classes: (S.timetable[parseD(d).getDay()] || []).map(s => ({ s, got: false })) }); save('w'); draw(); },
    del: id => { S.w.school.missed = M.filter(m => m.id !== id); save('w'); draw(); },
    got: id => { const [mid, i] = id.split('|'); const c = M.find(m => m.id === mid).classes[i]; c.got = !c.got; save('w'); draw(); },
    req: async id => { const [mid, i] = id.split('|'); const m = M.find(x => x.id === mid); const c = m.classes[i]; const r = await formBox(L('בקשת חומר', 'Request notes'), [{ k: 'f', label: L('ממי?', 'From whom?'), type: 'select', options: S.friends.map(f => [f.name, f.name]) }]); if (!r) return; c.from = r.f; save('w'); const msg = L(`היי ${r.f}, פספסתי את השיעור ב${c.s} ב${fmtD(m.date)}. תוכלי לשלוח לי צילום של החומר? תודה!`, `Hi ${r.f}, I missed ${c.s} on ${fmtD(m.date)}. Could you send me your notes? Thanks!`); modal(`<h3>${L('הודעה מוכנה – לא נשלחה', 'Message ready – not sent')}</h3><p class="small muted">${L('Orbit לא שולח הודעות בשמך. העתיקי ושלחי בעצמך:', 'Orbit never sends messages for you. Copy and send it yourself:')}</p><textarea id="rqm">${esc(msg)}</textarea><div class="row" style="margin-top:10px"><button class="btn p" id="rqc">${ic('copy')}${L('העתקה', 'Copy')}</button><button class="btn" data-close>${L('סגירה', 'Close')}</button></div>`); $('#rqc').onclick = async () => { try { await navigator.clipboard.writeText($('#rqm').value); toast(L('הועתק', 'Copied')); } catch { } }; draw(); },
    lesson: async id => { const m = M.find(x => x.id === id); const o = $('#ml_' + id); o.textContent = '…'; try { const s = await (await import('./core.js')).getAI(); const lim = s?.limits ? await s.limits() : {}; const imgs = lim.images ? await Promise.all((m.files || []).slice(0, 4).map(async f => (await fetch(f)).blob())) : []; const r = await ask(`פספסתי יום לימודים ב${fmtD(m.date)}: ${m.classes.map(c => c.s).join(', ')}. ${imgs.length ? 'מצורפים צילומי חומר מחברות.' : 'אין צילומים: תני מבנה כללי ושאלות להכנה, ואמרי שזה לא מבוסס על החומר עצמו.'} כתבי שיעור השלמה קצר: מה כנראה נלמד, הסבר תמציתי, 3 שאלות תרגול, ומה לשאול את המורה.`, { ...(imgs.length ? { images: imgs } : {}), onText: ({ text }) => o.textContent = text }); m.lesson = r.text; save('w'); o.textContent = r.text; } catch (e) { o.textContent = aiErr(e); } },
  });
}

// ---------------- focus mode ----------------
let focusT = null, focusLeft = 25 * 60, focusMode = 'study', focusRun = false, audioCtx;
function focus(v, draw) {
  const sessions = S.w.school?.focus || [];
  const todayMin = sessions.filter(s => s.d === today()).reduce((a, s) => a + s.m, 0);
  v.innerHTML = `<div class="grid"><div class="card" style="grid-column:1/-1;text-align:center"><div class="chips" style="justify-content:center">${[[25, 5], [45, 10], [15, 3], [50, 10]].map(([a, b]) => `<button class="chip" data-a="set" data-id="${a}|${b}">${a}/${b}</button>`).join('')}</div><div class="timer" id="ft">${mmss(focusLeft)}</div><p class="muted">${focusMode === 'study' ? L('זמן למידה', 'Study time') : L('הפסקה! לקום, לשתות מים, להתמתח', 'Break! Stand up, drink, stretch')}</p>
  <div class="row" style="justify-content:center;margin-top:10px"><button class="btn p" data-a="go">${ic(focusRun ? 'pause' : 'play')}${focusRun ? L('השהיה', 'Pause') : L('התחלה', 'Start')}</button><button class="btn" data-a="reset">${L('איפוס', 'Reset')}</button><button class="btn" data-a="noise">${ic('music')}${audioCtx ? L('כיבוי רעש רקע', 'Stop sound') : L('רעש רקע מרגיע', 'Calm noise')}</button><button class="btn" data-a="full">${L('מסך מלא בלי הסחות', 'Distraction-free')}</button></div>
  <p class="small muted" style="margin-top:10px">${L('היום למדת', 'Studied today')}: ${todayMin} ${L('דקות', 'min')}</p></div>
  <div class="card"><h3>${ic('social')}${L('חדר למידה וירטואלי', 'Virtual study room')}</h3><p class="small">${L('קבעו שעה עם חברות, כל אחת מפעילה טיימר אצלה ומדווחת כאן. חדר חי עם חיבור בזמן אמת יגיע בשלב הבא.', 'Pick a time with friends, each runs a timer. A live room comes later.')}</p><button class="btn s" data-a="room">${L('תיאום חדר למידה', 'Plan a study room')}</button></div></div>`;
  const tick = () => { if (!focusRun) return; focusLeft--; const el = $('#ft'); if (el) el.textContent = mmss(focusLeft); if (focusLeft <= 0) { if (focusMode === 'study') { (S.w.school ??= {}).focus ??= []; S.w.school.focus.push({ d: today(), m: v._len || 25 }); save('w'); logAct('focus', L(`${v._len || 25} דקות למידה`, `${v._len || 25} min focus`), 'school'); focusMode = 'break'; focusLeft = (v._brk || 5) * 60; toast(L('זמן הפסקה!', 'Break time!')); } else { focusMode = 'study'; focusLeft = (v._len || 25) * 60; toast(L('חוזרים ללמוד', 'Back to study')); } beep(); draw(); } };
  bindActions(v, {
    set: id => { const [a, b] = id.split('|').map(Number); v._len = a; v._brk = b; focusLeft = a * 60; focusMode = 'study'; draw(); },
    go: () => { focusRun = !focusRun; clearInterval(focusT); if (focusRun) focusT = setInterval(tick, 1000); draw(); },
    reset: () => { focusRun = false; clearInterval(focusT); focusLeft = (v._len || 25) * 60; focusMode = 'study'; draw(); },
    noise: () => { if (audioCtx) { audioCtx.close(); audioCtx = null; return draw(); } try { audioCtx = new AudioContext(); const n = audioCtx.sampleRate * 2, buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } const s = audioCtx.createBufferSource(); s.buffer = buf; s.loop = true; const g = audioCtx.createGain(); g.gain.value = .25; s.connect(g).connect(audioCtx.destination); s.start(); } catch { } draw(); },
    full: () => { document.documentElement.requestFullscreen?.().catch(() => toast(L('מסך מלא לא זמין כאן', 'Fullscreen unavailable here'))); },
    room: async () => { const r = await formBox(L('חדר למידה', 'Study room'), [{ k: 'date', label: L('תאריך', 'Date'), type: 'date', value: today() }, { k: 'start', label: L('שעה', 'Time'), type: 'time', value: '18:00' }, { k: 'who', label: L('עם מי', 'With'), value: S.friends.map(f => f.name).join(', ') }]); if (r) { S.events.push({ id: uid(), title: L('חדר למידה עם ', 'Study room with ') + r.who, date: r.date, start: r.start, end: r.start.replace(/^(\d+)/, h => String(+h + 1).padStart(2, '0')), world: 'school', color: '#a9d1ff' }); save('events'); toast(L('נוסף ליומן', 'Added to calendar')); } },
  });
}
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function beep() { try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; g.gain.value = .1; o.connect(g).connect(c.destination); o.start(); setTimeout(() => { o.stop(); c.close(); }, 400); } catch { } }

// ---------------- timetable ----------------
function tt(v, draw) {
  v.innerHTML = `<div class="card"><h3>${ic('life')}${L('מערכת שעות', 'Timetable')}<span class="sp"></span><span class="small muted">${L('הקישו על יום לעריכה', 'Tap a day to edit')}</span></h3><div class="scroll"><table><tr>${[0, 1, 2, 3, 4, 5].map(i => `<th><button class="btn s" data-a="ed" data-id="${i}">${dayName(i)}</button></th>`).join('')}</tr>${Array.from({ length: Math.max(...Object.values(S.timetable).map(a => a.length), 1) }, (_, r) => `<tr>${[0, 1, 2, 3, 4, 5].map(i => `<td>${esc(S.timetable[i]?.[r] || '')}</td>`).join('')}</tr>`).join('')}</table></div><p class="small muted" style="margin-top:8px">${L('אפשר גם לצלם מערכת שעות בעולם "צילום מסך לפעולה" והיא תומר לכאן.', 'You can also photograph a timetable in Screenshot to life.')}</p></div>`;
  bindActions(v, { ed: async i => { const r = await formBox(dayName(+i), [{ k: 'v', label: L('שיעור בכל שורה', 'One class per line'), type: 'textarea' }], { v: (S.timetable[i] || []).join('\n') }); if (r) { S.timetable[i] = r.v.split('\n').map(s => s.trim()).filter(Boolean); save('timetable'); draw(); } } });
}

// ---------------- import from Mashov (or any school system) by screenshot ----------------
// Mashov has no official way to connect apps, so nothing logs in for you: you take a screenshot,
// the assistant reads it, and you choose what to add.
function mashov(v, draw) {
  v.innerHTML = `<div class="card"><h3>${ic('shot')}${L('ייבוא ממשוב בצילום מסך', 'Import from Mashov by screenshot')}</h3>
    <p class="small muted">${L('למשוב אין חיבור רשמי לאפליקציות, ולכן Orbit לא מתחבר עם הסיסמה שלך. מצלמים מסך במשוב (ציונים, שיעורי בית, מערכת שעות או מבחנים), מעלים כאן, והעוזר מציע מה להוסיף. שום דבר לא נכנס בלי אישור.', 'Mashov has no official connection, so Orbit never uses your password. Upload a screenshot (grades, homework, timetable, exams) and choose what to add.')}</p>
    <label class="btn p" style="margin-top:8px">${ic('image')}${L('בחירת צילום מסך', 'Choose a screenshot')}<input type="file" id="msf" accept="image/*" hidden></label>
    <div id="mso" style="margin-top:12px"></div></div>`;
  $('#msf').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const o = $('#mso'); o.textContent = L('קוראת את הצילום…', 'Reading the screenshot…');
    try {
      const s = await getAI(); if (!s) throw { code: 'demo' }; const lim = await s.limits(); if (!lim.images) throw { code: 'noimg' };
      const j = await askJSON(`זה צילום מסך ממערכת בית ספר ישראלית (כמו משוב). העתיקי רק מה שכתוב בו, אל תנחשי. התאריך היום ${today()}. החזירי JSON בלבד:
{"grades":[{"subject":"מקצוע","name":"שם המטלה/מבחן","score":מספר,"weight":משקל או null,"date":"YYYY-MM-DD או null"}],
"homework":[{"subject":"","title":"","due":"YYYY-MM-DD או null"}],
"exams":[{"subject":"","topic":"","date":"YYYY-MM-DD"}],
"timetable":{"0":["שיעור 1","שיעור 2"],"1":[]}}
בטבלת מערכת שעות: 0=ראשון ... 5=שישי. השמיטי מפתחות שאין עליהם מידע.`, { images: [f] });
      const items = [
        ...(j.grades || []).filter(g => g.subject && isFinite(g.score)).map(g => ({ k: 'grade', x: g, t: `${L('ציון', 'Grade')}: ${g.subject} · ${g.name || ''} · ${g.score}` })),
        ...(j.homework || []).filter(h => h.title).map(h => ({ k: 'hw', x: h, t: `${L('שיעורי בית', 'Homework')}: ${h.subject || ''} · ${h.title}${h.due ? ' · ' + fmtD(h.due) : ''}` })),
        ...(j.exams || []).filter(x => x.subject && x.date).map(x => ({ k: 'exam', x, t: `${L('מבחן', 'Exam')}: ${x.subject} · ${fmtD(x.date)}${x.topic ? ' · ' + x.topic : ''}` })),
        ...(j.timetable && Object.values(j.timetable).some(a => a?.length) ? [{ k: 'tt', x: j.timetable, t: L('מערכת שעות (תחליף את הקיימת בימים שמופיעים בצילום)', 'Timetable (replaces the days shown)') }] : []),
      ];
      if (!items.length) { o.textContent = L('לא מצאתי בצילום ציונים, שיעורי בית, מבחנים או מערכת שעות.', 'Nothing to import found.'); return; }
      o.innerHTML = `<p class="small">${L('סמני מה להוסיף:', 'Choose what to add:')}</p>${items.map((it, i) => `<label class="li"><input type="checkbox" data-i="${i}" checked style="width:20px;height:20px"><span class="t small">${esc(it.t)}</span></label>`).join('')}
        <p class="small muted">${L('כדאי לבדוק שהעוזר קרא נכון לפני ההוספה.', 'Check it was read correctly before adding.')}</p><button class="btn p" id="msok">${L('הוספה', 'Add')}</button>`;
      $('#msok').onclick = () => {
        let n = 0;
        for (const cb of o.querySelectorAll('[data-i]:checked')) {
          const { k, x } = items[+cb.dataset.i]; n++;
          if (k === 'grade' && !S.grades.some(g => g.subject === x.subject && g.name === x.name && +g.score === +x.score)) S.grades.push({ id: uid(), subject: x.subject, name: x.name || '', score: +x.score, weight: +x.weight || 10, date: x.date || today() });
          if (k === 'hw') S.homework.push({ id: uid(), subject: x.subject || '', title: x.title, due: x.due || addDays(today(), 1), done: false });
          if (k === 'exam') S.exams.push({ id: uid(), subject: x.subject, date: x.date, topic: x.topic || '' });
          if (k === 'tt') for (const [d, a] of Object.entries(x)) if (a?.length) S.timetable[d] = a;
        }
        save('grades', 'homework', 'exams', 'timetable'); logAct('school', L('ייבוא ממשוב', 'Imported from Mashov'), 'school'); toast(L(`נוספו ${n} פריטים`, `${n} items added`)); draw();
      };
    } catch (er) { o.textContent = er?.code === 'noimg' ? L('העוזר לא יכול לקרוא תמונות כאן.', 'The assistant cannot read images here.') : aiErr(er); }
  };
}

// ---------------- my textbooks ----------------
// Orbit never copies a textbook: the student adds photos of the pages she is working on,
// and the assistant explains in the method and terms of her book, grade and chapter.
export const myBooks = () => ((S.w.school ??= {}).books ??= []);
export function bookText(subject) {
  const b = myBooks().filter(x => !subject || x.subject === subject); if (!b.length) return '';
  return 'ספרי הלימוד שלה: ' + b.map(x => `${x.subject}: "${x.title}"${x.grade ? `, כיתה ${x.grade}` : ''}${x.chapter ? `, עכשיו בפרק: ${x.chapter}` : ''}${x.topic ? ` (נושא: ${x.topic})` : ''}`).join('; ') + '. הסבירי ותרגלי ברמה, בשיטה ובמושגים של הספר והכיתה האלה לפי תוכנית הלימודים בישראל, ואל תקפצי לשיטות או חומר של כיתות גבוהות יותר. אל תטעני שאת מצטטת מהספר: יש לך רק עמודים שהיא צילמה.';
}
let openBook = null;
function books(v, draw) {
  const B = myBooks();
  const open = B.find(b => b.id === openBook);
  if (open) {
    const chs = [...new Set(open.pages.map(p => p.chapter || ''))];
    v.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn s" data-a="back">${ic(S.profile.lang === 'en' ? 'left' : 'right')}</button><h2 style="flex:1">${esc(open.title)}</h2><button class="btn s" data-a="edit">${ic('edit')}${L('עריכה', 'Edit')}</button></div>
      <div class="card"><p class="small">${esc(open.subject)}${open.grade ? ' · ' + L('כיתה ', 'Grade ') + esc(open.grade) : ''} · ${L('עכשיו בפרק: ', 'Current chapter: ')}<b>${esc(open.chapter || '—')}</b>${open.topic ? ' · ' + esc(open.topic) : ''}</p>
        <label class="btn p" style="margin-top:8px">${ic('image')}${L('הוספת צילומי עמודים', 'Add page photos')}<input type="file" id="bkf" accept="image/*" multiple hidden></label>
        <p class="small muted">${L('מצלמים רק את העמודים שלומדים עכשיו. הצילומים נשמרים אצלך (ובחשבון שלך, אם יש), ולא משותפים עם אף אחד.', 'Photograph only the pages you are studying. Photos stay private to you.')}</p></div>
      ${chs.map(ch => `<div class="card" style="margin-top:12px"><h3>${ic('book')}${esc(ch || L('בלי פרק', 'No chapter'))}</h3><div class="wgrid">${open.pages.filter(p => (p.chapter || '') === ch).map(p => `<div class="item" data-a="page" data-id="${p.id}" style="cursor:pointer"><img src="${esc(p.photo)}" alt="" loading="lazy" style="width:100%;aspect-ratio:3/4;object-fit:cover"><div class="small" style="padding:6px">${esc(p.title || '')}</div></div>`).join('')}</div></div>`).join('') || `<div class="empty" style="margin-top:12px">${L('עוד אין עמודים', 'No pages yet')}</div>`}`;
    $('#bkf').onchange = async e => {
      const files = [...e.target.files]; if (!files.length) return; toast(L('שומרת את העמודים…', 'Saving pages…'));
      for (const f of files) { const photo = await savePhoto(f, 1600); open.pages.push({ id: uid(), photo, chapter: open.chapter || '', title: L('עמוד ', 'Page ') + (open.pages.length + 1), date: today() }); }
      save('w'); logAct('school', L('נוספו עמודים מ', 'Pages added from ') + open.title, 'school'); draw();
    };
    bindActions(v, {
      back: () => { openBook = null; draw(); },
      edit: () => bookForm(open, draw),
      page: id => pageHelp(open, open.pages.find(p => p.id === id), draw),
    });
    return;
  }
  v.innerHTML = `<div class="card"><h3>${ic('book')}${L('ספרי הלימוד שלי', 'My textbooks')}<span class="sp"></span><button class="btn s p" data-a="add">${ic('plus')}${L('ספר', 'Book')}</button></h3>
    <p class="small muted">${L('כשהעוזר יודע באיזה ספר ובאיזה פרק את, הוא מסביר בשיטה של הספר והכיתה שלך, גם בחברותא במחברות וגם במבחני תרגול.', 'When the assistant knows your book and chapter, it explains in your book\'s method, in Study Buddy and practice tests.')}</p>
    ${B.map(b => `<div class="li" data-a="open" data-id="${b.id}" style="cursor:pointer"><span class="dot" style="--c:var(--a2)"></span><span class="t"><b>${esc(b.title)}</b><br><span class="small muted">${esc(b.subject)}${b.grade ? ' · ' + esc(b.grade) : ''} · ${L('פרק: ', 'Chapter: ')}${esc(b.chapter || '—')} · ${b.pages.length} ${L('עמודים', 'pages')}</span></span></div>`).join('') || `<div class="empty">${L('עוד אין ספרים. למשל: מתמטיקה, ארכימדס חלק א׳, כיתה ז׳.', 'No books yet.')}</div>`}</div>`;
  bindActions(v, { add: () => bookForm(null, draw), open: id => { openBook = id; draw(); } });
}
async function bookForm(b, draw) {
  const subjects = [...new Set([...S.profile.subjects || [], ...Object.values(S.timetable).flat(), 'מתמטיקה'])].filter(Boolean);
  const r = await formBox(b ? L('עריכת ספר', 'Edit book') : L('ספר לימוד', 'Textbook'), [
    { k: 'subject', label: L('מקצוע', 'Subject'), type: 'select', options: subjects.map(s => [s, s]) },
    { k: 'title', label: L('שם הספר', 'Book title'), value: L('ארכימדס חלק א׳', '') },
    { k: 'grade', label: L('כיתה', 'Grade'), value: 'ז׳' },
    { k: 'chapter', label: L('הפרק שלומדים עכשיו', 'Current chapter') },
    { k: 'topic', label: L('נושא (לא חובה)', 'Topic (optional)') },
  ], b || {}, { del: !!b });
  if (!r) return;
  if (r === '__delete') { if (await confirmBox(L('למחוק את הספר ואת כל הצילומים שלו?', 'Delete this book and its photos?'), L('מחיקה', 'Delete'))) { S.w.school.books = myBooks().filter(x => x !== b); save('w'); draw(); } return; }
  if (b) Object.assign(b, r); else myBooks().push({ id: uid(), ...r, pages: [] });
  save('w'); draw();
}
function pageHelp(book, p, draw) {
  const box = modal(`<div class="row"><h3 style="flex:1">${esc(book.title)} · ${esc(p.title || '')}</h3><button class="ib" data-close>${ic('x')}</button></div>
    <img src="${esc(p.photo)}" alt="" style="width:100%;max-height:45vh;object-fit:contain;border-radius:12px;margin:8px 0;background:#fff">
    <div class="row" style="flex-wrap:wrap">${[['explain', L('הסבר את העמוד', 'Explain the page')], ['hint', L('רמז לתרגיל', 'A hint')], ['similar', L('תרגיל דומה לתרגול', 'A similar exercise')], ['summary', L('סיכום קצר', 'Short summary')]].map(([k, l]) => `<button class="btn s" data-k="${k}">${l}</button>`).join('')}
      <label class="btn s">${ic('image')}${L('בדיקת הפתרון שלי (צילום)', 'Check my solution (photo)')}<input type="file" id="pgsol" accept="image/*" hidden></label></div>
    <input type="text" id="pgq" placeholder="${L('או לשאול שאלה, למשל: לא הבנתי את תרגיל 4', 'Or ask, e.g. I don\'t get exercise 4')}" style="margin-top:8px">
    <div id="pgout" style="white-space:pre-wrap;margin-top:10px"></div>
    <div class="row" style="margin-top:10px"><label class="f small" style="flex:1">${L('שם העמוד', 'Page name')}<input type="text" id="pgt" value="${esc(p.title || '')}"></label><label class="f small" style="flex:1">${L('פרק', 'Chapter')}<input type="text" id="pgc" value="${esc(p.chapter || '')}"></label><button class="ib" id="pgdel" title="${L('מחיקה', 'Delete')}">${ic('trash')}</button></div>`, { wide: true, onClose: () => { p.title = $('#pgt')?.value ?? p.title; save('w'); draw(); } });
  box.querySelector('#pgt').onchange = e => { p.title = e.target.value; save('w'); };
  box.querySelector('#pgc').onchange = e => { p.chapter = e.target.value; save('w'); };
  box.querySelector('#pgdel').onclick = async () => { if (await confirmBox(L('למחוק את הצילום?', 'Delete this photo?'), L('מחיקה', 'Delete'))) { book.pages = book.pages.filter(x => x !== p); save('w'); closeModal(); draw(); } };
  const out = box.querySelector('#pgout');
  const Q = { explain: 'הסבירי בפשטות את מה שמלמדים בעמוד, צעד אחר צעד, עם דוגמה אחת', hint: 'אם יש בעמוד תרגילים, תני רמז אחד לתרגיל הראשון שנראה לא פתור, בלי לפתור אותו', similar: 'צרי תרגיל אחד חדש דומה לתרגילים בעמוד, ואת הפתרון כתבי בסוף אחרי השורה "פתרון:" כדי שתוכל לנסות קודם', summary: 'סכמי ב-5 נקודות קצרות מה צריך לזכור מהעמוד' };
  const run = async (q, extra = []) => {
    out.textContent = '…';
    try {
      const s = await getAI(); if (!s) throw { code: 'demo' }; const lim = await s.limits(); if (!lim.images) throw { code: 'noimg' };
      const img = await fileBlob(p.photo);
      const r = await ask(`את חברותא ללמידה של תלמידה בבית ספר בישראל. ${bookText(book.subject)} התמונה הראשונה היא עמוד שהיא צילמה מהספר "${book.title}" (פרק: ${p.chapter || book.chapter || 'לא צוין'}).${extra.length ? ' התמונה השנייה היא הפתרון שלה.' : ''} ${q}. עני בעברית פשוטה, קצר וברור. אל תעשי במקומה את כל שיעורי הבית: עזרי לה להבין.`, { images: [img, ...extra], onText: ({ text }) => out.textContent = text });
      out.textContent = r.text;
    } catch (e) { out.textContent = e?.code === 'noimg' ? L('העוזר לא יכול לקרוא תמונות כאן.', 'The assistant cannot read images here.') : aiErr(e); }
  };
  box.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) run(Q[k]); });
  box.querySelector('#pgq').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) run(e.target.value.trim()); };
  box.querySelector('#pgsol').onchange = e => { const f = e.target.files[0]; if (f) run('בדקי את הפתרון שלה לתרגילים שבעמוד. אם יש טעות, הראי באיזה שלב היא קרתה ותני רמז לתיקון, בלי לכתוב את הפתרון המלא', [f]); };
}

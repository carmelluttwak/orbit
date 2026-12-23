// Style world: wardrobe, laundry, outfit generator, planner, swipe, stats, should-I-buy, travel packing.
import { $, $$, esc, uid, today, addDays, daysUntil, L, fmtD, ic, S, save, logAct, toast, modal, closeModal, formBox, confirmBox, bindActions, ask, askJSON, aiErr, getAI, savePhoto } from './core.js';
import { eventsOn } from './life.js';

export const STATUS = () => ({ clean: L('נקי', 'Clean'), worn: L('נלבש, אפשר שוב', 'Worn, still OK'), laundry: L('בכביסה', 'In laundry'), drying: L('מתייבש', 'Drying'), borrowed: L('מושאל', 'Borrowed'), off: L('לא זמין', 'Unavailable') });
const CATS = ['חולצה', 'מכנסיים', 'חצאית', 'שמלה', 'סוודר', 'מעיל', 'נעליים', 'תיק', 'תכשיט', 'אקססוריז', 'בגדי ריקוד', 'בגדי ספורט'];
const OCC = ['בית ספר', 'יומיומי', 'בילוי', 'מסיבה', 'ריקוד', 'ספורט', 'הופעה', 'חג'];
const avail = i => i.status === 'clean' || i.status === 'worn';

export function suggestOutfit(occ = 'בית ספר', seed = 0, exclude = []) {
  const wx = S.settings.wx; const recent = new Set(S.outfits.filter(o => daysUntil(o.date) >= -3 && daysUntil(o.date) <= 0).flatMap(o => o.items));
  const pool = S.wardrobe.filter(i => avail(i) && !exclude.includes(i.id) && (!i.occ?.length || i.occ.includes(occ) || occ === 'יומיומי'));
  const okSeason = i => !wx || i.season === 'כל השנה' || (wx === 'cold' || wx === 'rain' ? ['חורף', 'מעבר'] : wx === 'hot' ? ['קיץ', 'מעבר'] : ['מעבר', 'קיץ', 'חורף']).includes(i.season);
  const pick = (cats, n = 0) => { const c = pool.filter(i => cats.includes(i.cat) && okSeason(i)).sort((a, b) => (recent.has(a.id) - recent.has(b.id)) || ((a.worn?.length || 0) - (b.worn?.length || 0))); return c.length ? c[(seed + n) % c.length] : null; };
  let items;
  if (occ === 'ריקוד') items = pool.filter(i => i.cat === 'בגדי ריקוד').slice(0, 3);
  else { const dress = (seed % 3 === 2) && pick(['שמלה']); items = dress ? [dress] : [pick(['חולצה']), pick(['מכנסיים', 'חצאית'], 1)]; items.push(pick(['נעליים'], 2)); if (wx === 'cold' || wx === 'rain') items.push(pick(['סוודר', 'מעיל'], 3)); if (['בילוי', 'מסיבה'].includes(occ)) items.push(pick(['תיק', 'תכשיט', 'אקססוריז'])); }
  return { items: items.filter(Boolean), occ };
}

let tab = 'closet', filt = { cat: '', status: '', q: '' }, selMode = false, sel = new Set();
export function styleView(main, ctx) {
  const tabs = [['closet', L('הארון', 'Closet')], ['laundry', L('כביסה', 'Laundry')], ['outfit', L('מחולל תלבושות', 'Outfit generator')], ['plan', L('תכנון שבועי', 'Week planner')], ['history', L('היסטוריה ואהובים', 'History & favourites')], ['stats', L('סטטיסטיקה', 'Stats')], ['buy', L('לקנות או לא?', 'Should I buy it?')], ['travel', L('אריזה לטיול', 'Travel packing')]];
  const draw = () => { $('#stbody')?.remove(); main.insertAdjacentHTML('beforeend', `<div id="stbody"><div class="tabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div>${laundryAlerts()}<div id="stv"></div></div>`); $('#stbody .tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); } }; ({ closet, laundry, outfit, plan, history, stats, buy, travel }[tab])($('#stv'), draw, ctx); };
  draw();
}
// smart laundry: upcoming events that need unavailable clothes
export function laundryNeeds() {
  const out = [];
  for (let n = 0; n <= 7; n++) { const d = addDays(today(), n); for (const e of eventsOn(d)) {
    const occ = e.world === 'dance' ? 'ריקוד' : e.world === 'social' ? 'מסיבה' : null; if (!occ) continue;
    const planned = S.outfits.find(o => o.date === d && o.event === e.id);
    const need = planned ? planned.items.map(id => S.wardrobe.find(i => i.id === id)).filter(i => i && !avail(i)) : (occ === 'ריקוד' ? S.wardrobe.filter(i => i.cat === 'בגדי ריקוד' && !avail(i)) : []);
    for (const i of need) out.push({ i, e, d, alt: S.wardrobe.find(x => x.cat === i.cat && avail(x) && x.id !== i.id) });
  } }
  return out;
}
function laundryAlerts() {
  const N = laundryNeeds(); if (!N.length) return '';
  return `<div class="card" style="margin-bottom:14px;border-color:#ffb3c7"><h3>${ic('wind')}${L('כביסה חכמה', 'Smart laundry')}</h3>${N.slice(0, 4).map(n => `<div class="li"><span class="t small">${L(`"${esc(n.i.name)}" ${STATUS()[n.i.status]} וצריך אותו ל"${esc(n.e.title)}" ב${fmtD(n.d)}. ${daysUntil(n.d) <= 1 ? 'כדאי לכבס היום כדי שיתייבש בזמן.' : 'כדאי לכבס עד ' + fmtD(addDays(n.d, -1)) + '.'}${n.alt ? ` חלופה זמינה: ${esc(n.alt.name)}.` : ''}`, `"${esc(n.i.name)}" is not available but needed for "${esc(n.e.title)}" on ${fmtD(n.d)}.${n.alt ? ' Alternative: ' + esc(n.alt.name) : ''}`)}</span></div>`).join('')}</div>`;
}

function itemCard(i) { return `<button class="item ${sel.has(i.id) ? 'sel' : ''}" data-a="item" data-id="${i.id}"><div class="ph" style="--c:${i.color}">${i.photo ? `<img src="${esc(i.photo)}" alt="" loading="lazy">` : ic(i.cat === 'נעליים' ? 'dance' : i.cat === 'תיק' ? 'bag' : 'shirt')}<span class="st">${STATUS()[i.status]}</span></div><div class="nm">${esc(i.name)}<br><span class="small muted">${esc(i.cat)}${i.brand ? ' · ' + esc(i.brand) : ''}</span></div></button>`; }
async function itemForm(i, draw) {
  const r = await formBox(i ? L('עריכת פריט', 'Edit item') : L('פריט חדש', 'New item'), [
    { k: 'photo', label: L('תמונה', 'Photo'), type: 'file' }, { k: 'name', label: L('שם', 'Name') }, { k: 'cat', label: L('קטגוריה', 'Category'), type: 'select', options: CATS },
    { k: 'color', label: L('צבע', 'Colour'), type: 'color' }, { k: 'brand', label: L('מותג', 'Brand') }, { k: 'size', label: L('מידה', 'Size') },
    { k: 'style', label: L('סגנון', 'Style') }, { k: 'season', label: L('עונה', 'Season'), type: 'select', options: ['כל השנה', 'קיץ', 'חורף', 'מעבר'] },
    { k: 'occ', label: L('מתאים ל (מופרד בפסיק)', 'Occasions (comma separated)'), ph: OCC.join(', ') }, { k: 'loc', label: L('איפה זה בארון', 'Storage location') },
    { k: 'status', label: L('מצב', 'Status'), type: 'select', options: Object.entries(STATUS()) }, { k: 'note', label: L('הערה', 'Note') },
  ], i ? { ...i, occ: (i.occ || []).join(', ') } : { status: 'clean', season: 'כל השנה', cat: 'חולצה' }, { del: !!i });
  if (!r) return;
  if (r === '__delete') { S.wardrobe = S.wardrobe.filter(x => x.id !== i.id); save('wardrobe'); return draw(); }
  const photo = r.photo ? await savePhoto(r.photo) : i?.photo; const occ = r.occ.split(',').map(s => s.trim()).filter(Boolean);
  const o = { ...r, photo, occ }; if (i) Object.assign(i, o); else { S.wardrobe.unshift({ id: uid(), worn: [], ...o, name: o.name || o.cat }); logAct('item', L('פריט חדש בארון: ', 'New item: ') + (o.name || o.cat), 'style'); }
  save('wardrobe'); draw();
}

function closet(v, draw) {
  const list = S.wardrobe.filter(i => (!filt.cat || i.cat === filt.cat) && (!filt.status || i.status === filt.status) && (!filt.q || (i.name + i.brand + i.style + i.loc).includes(filt.q)));
  v.innerHTML = `<div class="row" style="margin-bottom:12px"><input type="search" id="wq" placeholder="${L('חיפוש בארון', 'Search closet')}" value="${esc(filt.q)}" style="flex:1;min-width:160px"><select id="wc" style="width:auto"><option value="">${L('כל הקטגוריות', 'All categories')}</option>${CATS.map(c => `<option ${filt.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select><select id="ws" style="width:auto"><option value="">${L('כל המצבים', 'Any status')}</option>${Object.entries(STATUS()).map(([k, l]) => `<option value="${k}" ${filt.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <button class="btn p" data-a="add">${ic('plus')}${L('פריט', 'Item')}</button><label class="btn">${ic('shot')}${L('צילום כמה פריטים', 'Photo of many items')}<input type="file" id="multi" accept="image/*" hidden></label></div>
  <p class="small muted" style="margin-bottom:10px">${list.length} ${L('פריטים', 'items')} · ${S.wardrobe.filter(avail).length} ${L('זמינים', 'available')}</p>
  <div class="wgrid">${list.map(itemCard).join('') || `<div class="empty">${L('הארון ריק. צלמו את הבגדים שלכם!', 'Your closet is empty. Snap your clothes!')}</div>`}</div>`;
  $('#wq').oninput = e => { filt.q = e.target.value; clearTimeout(v._t); v._t = setTimeout(() => { draw(); const el = $('#wq'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 300); };
  $('#wc').onchange = e => { filt.cat = e.target.value; draw(); }; $('#ws').onchange = e => { filt.status = e.target.value; draw(); };
  $('#multi').onchange = e => multiPhoto(e.target.files[0], draw);
  bindActions(v, { add: () => itemForm(null, draw), item: id => itemForm(S.wardrobe.find(i => i.id === id), draw) });
}
async function multiPhoto(file, draw) {
  if (!file) return;
  const box = modal(`<h3>${L('זיהוי פריטים מהתמונה', 'Detecting items')}</h3><div id="mpo" style="margin-top:10px">…</div>`, { wide: true });
  const o = box.querySelector('#mpo');
  try {
    const s = await getAI(); if (!s) throw { code: 'demo' }; const lim = await s.limits(); if (!lim.images) throw { code: 'noimg' };
    const src = await savePhoto(file, 1200); const blob = await (await fetch(src)).blob();
    const img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
    const j = await askJSON(`בתמונה יש בגדים/נעליים/אקססוריז. זהי כל פריט בנפרד. החזירי JSON בלבד: {"items":[{"name":"שם קצר בעברית","cat":"אחד מ: ${CATS.join(', ')}","color":"#hex","style":"","season":"כל השנה|קיץ|חורף|מעבר","box":[x0,y0,x1,y1]}]} כאשר box בשברים 0-1 מגודל התמונה.`, { images: [blob] });
    const items = (j.items || []).map(it => { const [x0, y0, x1, y1] = it.box || [0, 0, 1, 1]; const c = document.createElement('canvas'); const w = Math.max(10, (x1 - x0) * img.width), h = Math.max(10, (y1 - y0) * img.height); const k = Math.min(1, 500 / Math.max(w, h)); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(img, x0 * img.width, y0 * img.height, w, h, 0, 0, c.width, c.height); return { ...it, photo: c.toDataURL('image/jpeg', .82), on: true }; });
    o.innerHTML = `<p class="small muted">${L('בדקו ותקנו לפני השמירה. הרקע לא מוסר אוטומטית: הפריט נחתך מהתמונה.', 'Check before saving. Items are cropped; backgrounds are not removed.')}</p><div class="col">${items.map((it, n) => `<div class="li"><input type="checkbox" checked data-n="${n}" style="width:22px;height:22px"><img src="${it.photo}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px"><input type="text" value="${esc(it.name)}" data-nm="${n}" style="flex:1"><select data-ct="${n}" style="width:auto">${CATS.map(c => `<option ${c === it.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></div>`).join('') || L('לא זוהו פריטים', 'No items found')}</div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn" data-close>${L('ביטול', 'Cancel')}</button><button class="btn p" id="mpsave">${L('שמירה לארון', 'Save to closet')}</button></div>`;
    box.querySelector('#mpsave').onclick = async () => { let n = 0; for (const [k, it] of items.entries()) { if (!box.querySelector(`[data-n="${k}"]`).checked) continue; const ph = await savePhoto(await (await fetch(it.photo)).blob()); S.wardrobe.unshift({ id: uid(), name: box.querySelector(`[data-nm="${k}"]`).value, cat: box.querySelector(`[data-ct="${k}"]`).value, color: it.color || '#dddddd', style: it.style || '', season: it.season || 'כל השנה', occ: [], status: 'clean', worn: [], photo: ph, brand: '', size: '', loc: '' }); n++; } save('wardrobe'); closeModal(); toast(L(`נוספו ${n} פריטים`, `${n} items added`)); draw(); };
  } catch (e) {
    o.innerHTML = `<p>${e?.code === 'noimg' ? L('זיהוי תמונה לא זמין בתצוגה הזו.', 'Image recognition unavailable here.') : esc(aiErr(e))}</p><p class="small muted">${L('אפשר להוסיף את הפריטים אחד-אחד עם "פריט". התמונה נשמרה כפריט אחד שאפשר לערוך.', 'Add items one by one instead. The photo was saved as one editable item.')}</p><button class="btn p" id="mpone">${L('לשמור כפריט אחד', 'Save as one item')}</button>`;
    box.querySelector('#mpone').onclick = async () => { S.wardrobe.unshift({ id: uid(), name: L('פריט חדש', 'New item'), cat: 'חולצה', color: '#dddddd', season: 'כל השנה', occ: [], status: 'clean', worn: [], photo: await savePhoto(file), brand: '', size: '', loc: '' }); save('wardrobe'); closeModal(); draw(); };
  }
}

function laundry(v, draw) {
  const groups = Object.entries(STATUS());
  v.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn ${selMode ? 'p' : ''}" data-a="sel">${ic('check')}${selMode ? L(`נבחרו ${sel.size}`, `${sel.size} selected`) : L('בחירה מרובה', 'Select many')}</button>${selMode ? `<select id="bulk" style="width:auto"><option value="">${L('להעביר ל…', 'Move to…')}</option>${groups.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>` : ''}<label class="btn">${ic('shot')}${L('צילום סל הכביסה', 'Photo of laundry basket')}<input type="file" id="lph" accept="image/*" hidden></label><button class="btn" data-a="washall">${L('כל ה"בכביסה" ← מתייבש', 'Laundry → drying')}</button><button class="btn" data-a="dryall">${L('כל ה"מתייבש" ← נקי', 'Drying → clean')}</button></div>
  <div class="grid">${groups.map(([k, l]) => { const its = S.wardrobe.filter(i => i.status === k); return `<div class="card" data-drop="${k}"><h3>${esc(l)}<span class="sp"></span><span class="tag">${its.length}</span></h3><div class="wgrid" style="grid-template-columns:repeat(auto-fill,minmax(90px,1fr))">${its.map(i => `<div draggable="true" data-drag="${i.id}">${itemCard(i)}</div>`).join('') || `<div class="empty small">—</div>`}</div></div>`; }).join('')}</div><p class="small muted" style="margin-top:8px">${L('גררו פריט לעמודה אחרת, או הקישו עליו כדי לשנות מצב.', 'Drag items between columns, or tap to change status.')}</p>`;
  bindActions(v, {
    sel: () => { selMode = !selMode; sel.clear(); draw(); },
    item: async id => { if (selMode) { sel.has(id) ? sel.delete(id) : sel.add(id); return draw(); } const i = S.wardrobe.find(x => x.id === id); const b = modal(`<h3>${esc(i.name)}</h3><div class="chips" style="margin-top:12px">${groups.map(([k, l]) => `<button class="chip ${i.status === k ? 'on' : ''}" data-st="${k}">${l}</button>`).join('')}</div>`); b.onclick = e => { const k = e.target.closest('[data-st]')?.dataset.st; if (!k) return; i.status = k; save('wardrobe'); closeModal(); draw(); }; },
    washall: () => { S.wardrobe.forEach(i => i.status === 'laundry' && (i.status = 'drying')); save('wardrobe'); draw(); },
    dryall: () => { S.wardrobe.forEach(i => i.status === 'drying' && (i.status = 'clean')); save('wardrobe'); logAct('laundry', L('כביסה הסתיימה', 'Laundry done'), 'style'); draw(); },
  });
  $('#bulk')?.addEventListener('change', e => { if (!e.target.value) return; sel.forEach(id => S.wardrobe.find(i => i.id === id).status = e.target.value); save('wardrobe'); sel.clear(); selMode = false; draw(); });
  let dg; v.addEventListener('dragstart', e => dg = e.target.closest('[data-drag]')?.dataset.drag); v.addEventListener('dragover', e => e.target.closest('[data-drop]') && e.preventDefault());
  v.addEventListener('drop', e => { const c = e.target.closest('[data-drop]'); if (!c || !dg) return; S.wardrobe.find(i => i.id === dg).status = c.dataset.drop; save('wardrobe'); draw(); });
  $('#lph').onchange = async e => { const f = e.target.files[0]; if (!f) return; const b = modal(`<h3>${L('זיהוי כביסה', 'Laundry recognition')}</h3><div id="lpo">…</div>`); const o = b.querySelector('#lpo');
    try { const s = await getAI(); if (!s || !(await s.limits()).images) throw { code: 'demo' }; const j = await askJSON(`בתמונה יש בגדים בסל כביסה. אלה הפריטים בארון: ${S.wardrobe.map(i => `${i.id}: ${i.name} (${i.cat})`).join('; ')}. אילו מהם רואים בתמונה? JSON בלבד: {"ids":["..."]}`, { images: [f] });
      const ids = (j.ids || []).filter(id => S.wardrobe.some(i => i.id === id)); o.innerHTML = `<p class="small muted">${L('אשרו את הפריטים שיועברו ל"בכביסה":', 'Confirm the items to move to laundry:')}</p>${ids.map(id => `<label class="li"><input type="checkbox" checked data-lid="${id}" style="width:22px;height:22px"><span class="t">${esc(S.wardrobe.find(i => i.id === id).name)}</span></label>`).join('') || L('לא זוהו פריטים מהארון', 'No closet items recognised')}<div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn" data-close>${L('ביטול', 'Cancel')}</button><button class="btn p" id="lpok">${L('אישור', 'Confirm')}</button></div>`;
      b.querySelector('#lpok').onclick = () => { $$('[data-lid]', b).filter(c => c.checked).forEach(c => S.wardrobe.find(i => i.id === c.dataset.lid).status = 'laundry'); save('wardrobe'); closeModal(); draw(); };
    } catch (er) { o.textContent = aiErr(er); } };
}

let swipeSeed = 0, swipeOcc = 'בית ספר';
function outfit(v, draw) {
  const evs = eventsOn(today()); const occs = [...new Set(['בית ספר', ...evs.map(e => e.world === 'dance' ? 'ריקוד' : e.world === 'social' ? 'מסיבה' : e.world === 'school' ? 'בית ספר' : 'יומיומי')])];
  const sug = suggestOutfit(swipeOcc, swipeSeed);
  v.innerHTML = `<div class="grid"><div class="card" style="grid-column:1/-1"><h3>${ic('sparkle')}${L('התלבושת הבאה', 'Next outfit')}</h3><div class="chips" style="margin-bottom:10px">${OCC.map(o => `<button class="chip ${o === swipeOcc ? 'on' : ''}" data-a="occ" data-id="${o}">${o}</button>`).join('')}</div>
    <div class="card swipe" id="sw" style="background:var(--glass2)"><div class="outfit" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${sug.items.map(itemCard).join('') || `<div class="empty">${L('אין מספיק בגדים זמינים לאירוע הזה', 'Not enough available clothes for this')}</div>`}</div></div>
    <p class="small muted" style="margin-top:6px">${L('החליקו ימינה לאהבתי, שמאלה לדילוג. מוצעים רק בגדים נקיים או שנלבשו ועדיין בסדר.', 'Swipe right to like, left to skip. Only available clothes are suggested.')}${S.settings.wx ? '' : ' ' + L('הוסיפו מזג אוויר במסך הבית להצעות מדויקות יותר.', 'Add the weather on Home for better ideas.')}</p>
    <div class="row" style="margin-top:10px"><button class="btn" data-a="skip">${ic('x')}${L('דלג', 'Skip')}</button><button class="btn p" data-a="like">${ic('heart')}${L('אהבתי – ללבוש היום', 'Love it – wear today')}</button><button class="btn" data-a="fav">${ic('star')}${L('לשמור באהובים', 'Save favourite')}</button><button class="btn" data-a="rand">${ic('surprise')}${L('אקראי', 'Random')}</button><button class="btn" data-a="ai">${ic('sparkle')}${L('סטייליסטית AI', 'AI stylist')}</button><button class="btn" data-a="collage">${ic('image')}${L('קולאז׳', 'Collage')}</button></div><div id="aist" class="small" style="white-space:pre-wrap;margin-top:10px"></div></div>
  <div class="card"><h3>${ic('life')}${L('תלבושות לכל אירועי היום', 'Outfits for today\'s events')}</h3>${evs.map(e => { const occ = e.world === 'dance' ? 'ריקוד' : e.world === 'social' ? 'מסיבה' : e.world === 'school' ? 'בית ספר' : 'יומיומי'; const o = suggestOutfit(occ, 0); return `<div class="li"><span class="t"><b>${esc(e.title)}</b> ${e.start}<br><span class="small muted">${o.items.map(i => esc(i.name)).join(' + ') || '—'}</span></span><button class="btn s" data-a="pack" data-id="${e.id}">${L('להוסיף לאריזה', 'Pack')}</button></div>`; }).join('') || '<div class="empty">—</div>'}</div></div>`;
  const like = (fav) => { const o = { id: uid(), date: today(), items: sug.items.map(i => i.id), occ: swipeOcc, fav }; if (!fav) { S.outfits = S.outfits.filter(x => !(x.date === today() && x.occ === swipeOcc)); sug.items.forEach(i => { (i.worn ??= []).push(today()); if (i.status === 'clean') i.status = 'worn'; }); logAct('outfit', L('תלבושת: ', 'Outfit: ') + sug.items.map(i => i.name).join(' + '), 'style'); } S.outfits.push(o); save('outfits', 'wardrobe'); toast(fav ? L('נשמר באהובים', 'Saved to favourites') : L('התלבושת של היום נשמרה', "Today's outfit saved")); };
  const sw = $('#sw'); let x0 = null;
  sw.addEventListener('pointerdown', e => { x0 = e.clientX; }); sw.addEventListener('pointermove', e => { if (x0 !== null) sw.style.transform = `translateX(${e.clientX - x0}px) rotate(${(e.clientX - x0) / 30}deg)`; });
  sw.addEventListener('pointerup', e => { const dx = e.clientX - x0; x0 = null; sw.style.transform = ''; if (dx > 90) { like(false); swipeSeed++; draw(); } else if (dx < -90) { swipeSeed++; draw(); } });
  bindActions(v, {
    occ: id => { swipeOcc = id; swipeSeed = 0; draw(); }, skip: () => { swipeSeed++; draw(); }, like: () => { like(false); swipeSeed++; draw(); }, fav: () => like(true), rand: () => { swipeSeed = Math.floor(Math.random() * 50); draw(); },
    item: id => itemForm(S.wardrobe.find(i => i.id === id), draw),
    ai: async () => { const o = $('#aist'); o.textContent = '…'; try { const r = await ask(`את סטייליסטית אישית לנערה. סגנון אישי: ${S.profile.style}. מזג אוויר: ${S.settings.wx || 'לא ידוע'}. אירוע: ${swipeOcc}. אירועי היום: ${eventsOn(today()).map(e => e.title).join(', ')}. קוד לבוש בבית ספר: ${S.w.style?.dress || 'לא הוגדר'}. בגדים זמינים בלבד (אסור להציע משהו אחר): ${S.wardrobe.filter(avail).map(i => `${i.name} (${i.cat}, ${i.style})`).join('; ')}. נלבש לאחרונה: ${S.outfits.slice(-5).map(o => o.items.map(id => S.wardrobe.find(i => i.id === id)?.name).join('+')).join(' | ')}. הציעי 2 תלבושות מהרשימה, עם משפט קצר למה זה עובד, ותזכורת מה לארוז אם צריך להחליף בגדים במהלך היום.`, { onText: ({ text }) => o.textContent = text }); o.textContent = r.text; } catch (e) { o.textContent = aiErr(e); } },
    collage: () => collage(sug.items),
    pack: id => { const e = S.events.find(x => x.id === id); const occ = e.world === 'dance' ? 'ריקוד' : e.world === 'social' ? 'מסיבה' : 'יומיומי'; const names = suggestOutfit(occ).items.map(i => i.name); e.pack = [...new Set([...(e.pack || '').split(',').map(s => s.trim()).filter(Boolean), ...names])].join(', '); save('events'); toast(L('נוסף לרשימת האריזה של האירוע', 'Added to the event packing list')); },
  });
}
function collage(items) {
  const c = document.createElement('canvas'); c.width = 800; c.height = 800; const g = c.getContext('2d'); const grd = g.createLinearGradient(0, 0, 800, 800); grd.addColorStop(0, '#eef5ff'); grd.addColorStop(1, '#fff1f6'); g.fillStyle = grd; g.fillRect(0, 0, 800, 800);
  const pos = [[60, 60, 360, 360], [420, 80, 320, 320], [80, 440, 300, 300], [420, 440, 320, 300], [300, 280, 220, 220]];
  Promise.all(items.slice(0, 5).map((it, n) => new Promise(r => { const [x, y, w, h] = pos[n]; g.save(); g.shadowColor = 'rgba(80,60,160,.25)'; g.shadowBlur = 24; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, w, h, 28); g.fill(); g.restore(); if (it.photo) { const i = new Image(); i.onload = () => { g.save(); g.beginPath(); g.roundRect(x + 10, y + 10, w - 20, h - 50, 20); g.clip(); const k = Math.max((w - 20) / i.width, (h - 50) / i.height); g.drawImage(i, x + 10 + (w - 20 - i.width * k) / 2, y + 10 + (h - 50 - i.height * k) / 2, i.width * k, i.height * k); g.restore(); lab(); r(); }; i.onerror = () => { lab(); r(); }; i.src = it.photo; } else { g.fillStyle = it.color; g.beginPath(); g.roundRect(x + 10, y + 10, w - 20, h - 50, 20); g.fill(); lab(); r(); } function lab() { g.fillStyle = '#2a2540'; g.font = '600 22px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(it.name, x + w / 2, y + h - 14); } }))).then(() => { modal(`<h3>${L('קולאז׳ התלבושת', 'Outfit collage')}</h3><img src="${c.toDataURL('image/png')}" alt="" style="width:100%;border-radius:16px;margin-top:10px"><p class="small muted">${L('לחיצה ארוכה לשמירה', 'Long-press to save')}</p><button class="btn" data-close>${L('סגירה', 'Close')}</button>`, { wide: true }); });
}

function plan(v, draw) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i));
  v.innerHTML = `<div class="grid">${days.map(d => { const o = S.outfits.find(x => x.date === d && !x.fav); const evs = eventsOn(d); return `<div class="card"><h3>${fmtD(d)}<span class="sp"></span><button class="btn s" data-a="auto" data-id="${d}">${ic('sparkle')}</button></h3><p class="small muted">${evs.map(e => esc(e.title)).join(' · ') || L('ללא אירועים', 'No events')}</p><div class="outfit" style="margin-top:8px">${o ? o.items.map(id => S.wardrobe.find(i => i.id === id)).filter(Boolean).map(i => `<div class="item"><div class="ph" style="--c:${i.color}">${i.photo ? `<img src="${esc(i.photo)}" alt="">` : ic('shirt')}</div><div class="nm small">${esc(i.name)}</div></div>`).join('') : `<button class="btn s" data-a="pick" data-id="${d}">${ic('plus')}${L('לבחור', 'Pick')}</button>`}</div>${o ? `<button class="btn s g" data-a="clr" data-id="${d}">${L('ניקוי', 'Clear')}</button>` : ''}</div>`; }).join('')}</div>`;
  const setO = (d, items) => { S.outfits = S.outfits.filter(x => !(x.date === d && !x.fav)); S.outfits.push({ id: uid(), date: d, items, occ: 'מתוכנן' }); save('outfits'); draw(); };
  bindActions(v, {
    auto: d => { const used = S.outfits.filter(x => x.date > today() && x.date !== d).flatMap(x => x.items); const evs = eventsOn(d); const occ = evs.some(e => e.world === 'social') ? 'מסיבה' : 'בית ספר'; setO(d, suggestOutfit(occ, days.indexOf(d), used).items.map(i => i.id)); },
    clr: d => { S.outfits = S.outfits.filter(x => !(x.date === d && !x.fav)); save('outfits'); draw(); },
    pick: d => { const chosen = new Set(); const b = modal(`<h3>${L('בחירת פריטים ל', 'Pick items for ')}${fmtD(d)}</h3><div class="wgrid" style="margin:12px 0">${S.wardrobe.map(i => `<button class="item" data-pid="${i.id}" ${avail(i) ? '' : 'disabled style="opacity:.35"'}><div class="ph" style="--c:${i.color}">${i.photo ? `<img src="${esc(i.photo)}" alt="">` : ic('shirt')}<span class="st">${STATUS()[i.status]}</span></div><div class="nm small">${esc(i.name)}</div></button>`).join('')}</div><div class="row"><span class="sp"></span><button class="btn" data-close>${L('ביטול', 'Cancel')}</button><button class="btn p" id="pk">${L('שמירה', 'Save')}</button></div>`, { wide: true }); b.onclick = e => { const it = e.target.closest('[data-pid]'); if (it) { const id = it.dataset.pid; chosen.has(id) ? chosen.delete(id) : chosen.add(id); it.classList.toggle('sel'); } if (e.target.closest('#pk')) { closeModal(); setO(d, [...chosen]); } }; },
  });
}
function history(v, draw) {
  const favs = S.outfits.filter(o => o.fav), past = S.outfits.filter(o => !o.fav && o.date <= today()).sort((a, b) => b.date.localeCompare(a.date));
  const row = o => `<div class="card"><h3 class="small">${fmtD(o.date)} · ${esc(o.occ || '')}<span class="sp"></span><button class="ib" data-a="del" data-id="${o.id}">${ic('trash')}</button></h3><div class="outfit">${o.items.map(id => S.wardrobe.find(i => i.id === id)).filter(Boolean).map(i => `<div class="item"><div class="ph" style="--c:${i.color}">${i.photo ? `<img src="${esc(i.photo)}" alt="">` : ic('shirt')}</div><div class="nm small">${esc(i.name)}</div></div>`).join('')}</div>${o.fav ? `<button class="btn s" data-a="wear" data-id="${o.id}" style="margin-top:8px">${L('ללבוש היום', 'Wear today')}</button>` : ''}</div>`;
  v.innerHTML = `<h3 style="margin-bottom:8px">${ic('star')}${L('אהובים', 'Favourites')}</h3><div class="grid">${favs.map(row).join('') || `<div class="empty">${L('עוד אין תלבושות אהובות', 'No favourites yet')}</div>`}</div><h3 style="margin:18px 0 8px">${ic('clock')}${L('היסטוריה', 'History')}</h3><div class="grid">${past.map(row).join('') || '<div class="empty">—</div>'}</div>`;
  bindActions(v, { del: id => { S.outfits = S.outfits.filter(o => o.id !== id); save('outfits'); draw(); }, wear: id => { const f = S.outfits.find(o => o.id === id); if (f.items.some(iid => !avail(S.wardrobe.find(i => i.id === iid) || {}))) return toast(L('חלק מהפריטים לא זמינים כרגע', 'Some items are unavailable')); S.outfits.push({ id: uid(), date: today(), items: [...f.items], occ: f.occ }); save('outfits'); toast(L('נשמר להיום', 'Saved for today')); } });
}
function stats(v) {
  const n = S.wardrobe.length; const byCat = {}; S.wardrobe.forEach(i => byCat[i.cat] = (byCat[i.cat] || 0) + 1);
  const most = [...S.wardrobe].sort((a, b) => (b.worn?.length || 0) - (a.worn?.length || 0)).slice(0, 5); const never = S.wardrobe.filter(i => !i.worn?.length);
  const colors = S.wardrobe.map(i => i.color);
  v.innerHTML = `<div class="grid"><div class="card"><h3>${L('בארון', 'In closet')}</h3><div class="kpi">${n}</div><div class="row" style="margin-top:10px;gap:4px">${colors.map(c => `<span class="dot" style="--c:${c};width:18px;height:18px;border:1px solid var(--line)"></span>`).join('')}</div></div>
  <div class="card"><h3>${L('לפי קטגוריה', 'By category')}</h3>${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, k]) => `<div class="li"><span class="t small">${esc(c)}</span><div class="bar" style="width:50%"><i style="width:${k / n * 100}%"></i></div><b>${k}</b></div>`).join('')}</div>
  <div class="card"><h3>${L('הכי נלבשים', 'Most worn')}</h3>${most.map(i => `<div class="li"><span class="t small">${esc(i.name)}</span><b>${i.worn?.length || 0}</b></div>`).join('')}</div>
  <div class="card"><h3>${L('עוד לא נלבשו', 'Never worn')}</h3>${never.map(i => `<span class="tag" style="margin:2px">${esc(i.name)}</span>`).join('') || '—'}<p class="small muted" style="margin-top:8px">${L('אולי הגיע הזמן לנסות אותם, להשאיל לחברה או למסור.', 'Try them, lend them, or pass them on.')}</p></div></div>`;
}
function buy(v) {
  v.innerHTML = `<div class="card"><h3>${ic('discover')}${L('לקנות או לא?', 'Should I buy it?')}</h3><p class="small muted">${L('צלמו או תארו את הפריט, ונבדוק עם כמה דברים בארון הוא מתאים ואיך הוא מסתדר עם התקציב.', 'Snap or describe the item; we check how it fits your closet and budget.')}</p><div class="fg" style="margin-top:10px"><label class="f">${L('מה הפריט?', 'What is it?')}<input type="text" id="bn" placeholder="${L('למשל: ז׳קט עור שחור', 'e.g. black leather jacket')}"></label><label class="f">${L('מחיר ₪', 'Price ₪')}<input type="number" id="bp"></label><label class="f">${L('תמונה', 'Photo')}<input type="file" id="bi" accept="image/*"></label></div><button class="btn p" id="bgo" style="margin-top:12px">${L('לבדוק', 'Check')}</button><div id="bo" style="white-space:pre-wrap;margin-top:12px"></div></div>`;
  $('#bgo').onclick = async () => { const o = $('#bo'); o.textContent = '…'; const f = $('#bi').files[0]; const budget = (S.budget['בגדים'] || 0) - S.money.filter(m => m.type === 'out' && m.cat === 'בגדים' && m.date.slice(0, 7) === today().slice(0, 7)).reduce((a, m) => a + +m.amount, 0);
    try { const s = await getAI(); const lim = s?.limits ? await s.limits() : {}; const r = await ask(`נערה שוקלת לקנות: ${$('#bn').value || 'הפריט בתמונה'} במחיר ${$('#bp').value || 'לא ידוע'} ₪. נשאר לה בתקציב הבגדים החודש ${budget} ₪. הארון שלה: ${S.wardrobe.map(i => `${i.name} (${i.cat})`).join('; ')}. סגנון: ${S.profile.style}. עני: 1) עם כמה ואילו פריטים בארון זה מתאים (שלוש תלבושות לדוגמה), 2) האם יש לה כבר משהו דומה, 3) התאמה לתקציב, 4) המלצה קצרה. אל תמציאי מידע על החנות או המחיר.`, { ...(f && lim.images ? { images: [f] } : {}), onText: ({ text }) => o.textContent = text }); o.textContent = r.text; } catch (e) { const n = $('#bn').value; const sim = S.wardrobe.filter(i => n && n.split(' ').some(w => w.length > 2 && i.name.includes(w))); o.textContent = `${aiErr(e)}\n\n${L('בדיקה בסיסית:', 'Basic check:')} ${L('נשאר בתקציב הבגדים', 'Clothes budget left')}: ₪${budget}. ${sim.length ? L('יש לך כבר פריטים דומים: ', 'Similar items you own: ') + sim.map(i => i.name).join(', ') : L('לא נמצא פריט דומה בארון.', 'Nothing similar in your closet.')}`; } };
}
function travel(v) {
  v.innerHTML = `<div class="card"><h3>${ic('bag')}${L('עוזרת אריזה לטיול', 'Travel packing assistant')}</h3><div class="fg"><label class="f">${L('לאן?', 'Where?')}<input type="text" id="tw"></label><label class="f">${L('כמה לילות', 'Nights')}<input type="number" id="tn" value="2"></label><label class="f">${L('מזג אוויר צפוי', 'Expected weather')}<select id="tx"><option value="mild">${L('נעים', 'Mild')}</option><option value="hot">${L('חם', 'Hot')}</option><option value="cold">${L('קר', 'Cold')}</option></select></label><label class="f">${L('פעילויות', 'Activities')}<input type="text" id="ta" placeholder="${L('טיולים, בריכה, ערב חגיגי', 'hikes, pool, dinner')}"></label></div><button class="btn p" id="tgo" style="margin-top:12px">${L('יצירת רשימה', 'Make list')}</button><div id="to" style="margin-top:12px"></div></div>`;
  $('#tgo').onclick = () => { const n = Math.max(1, +$('#tn').value || 1), wx = $('#tx').value; const pick = (cat, k) => S.wardrobe.filter(i => i.cat === cat && avail(i)).slice(0, k);
    const items = [...pick('חולצה', n + 1), ...pick('מכנסיים', Math.ceil(n / 2) + 1), ...pick('חצאית', 1), ...pick('נעליים', 2), ...(wx === 'cold' ? [...pick('סוודר', 2), ...pick('מעיל', 1)] : []), ...pick('תיק', 1)];
    const basics = [L('פיג׳מה', 'Pyjamas'), L(`${n + 1} זוגות גרביים ותחתונים`, `${n + 1} socks & underwear`), L('מברשת שיניים ומשחה', 'Toothbrush & paste'), L('מטען', 'Charger'), L('בקבוק מים', 'Water bottle'), ...(wx === 'hot' ? [L('קרם הגנה', 'Sunscreen'), L('כובע', 'Hat'), L('בגד ים', 'Swimsuit')] : [])];
    const unav = S.wardrobe.filter(i => !avail(i) && ['חולצה', 'מכנסיים'].includes(i.cat)).map(i => i.name);
    $('#to').innerHTML = `<h3>${L('מהארון', 'From your closet')}</h3>${items.map(i => `<div class="li"><span class="t">${esc(i.name)}</span><span class="muted small">${esc(i.loc || '')}</span></div>`).join('')}<h3 style="margin-top:10px">${L('בסיס', 'Basics')}</h3>${basics.map(b => `<div class="li"><span class="t">${esc(b)}</span></div>`).join('')}${unav.length ? `<p class="small" style="margin-top:8px">${L('בכביסה כרגע: ', 'In laundry now: ')}${unav.map(esc).join(', ')}</p>` : ''}<button class="btn" id="tsave" style="margin-top:10px">${L('לשמור כרשימת אריזה ביומן', 'Save as packing list')}</button>`;
    $('#tsave').onclick = () => { S.w.life ??= {}; (S.w.life.packing ??= []).push({ id: uid(), title: L('טיול ל', 'Trip to ') + ($('#tw').value || ''), items: [...items.map(i => i.name), ...basics].map(t => ({ t, done: false })) }); save('w'); toast(L('נשמר ברשימות האריזה', 'Saved to packing lists')); }; };
}

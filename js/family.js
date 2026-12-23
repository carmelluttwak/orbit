// Account (sign-in by email code), family linking, parent ride inbox, live notifications, sharing helpers.
import { $, esc, L, ic, S, save, toast, modal, closeModal, confirmBox, bindActions, fmtD, today, addDays, CL, initRemote } from './core.js';

const C = CL.cloud;
export const signedIn = () => !!C.user;
export const isParent = () => C.profile?.role === 'parent';

// ---------- share helpers (open other apps with a ready message; the user presses send) ----------
export const waLink = text => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const waBtn = (text, label = L('שליחה בוואטסאפ', 'Send on WhatsApp')) => `<a class="btn s" href="${waLink(text)}" target="_blank" rel="noopener">${ic('send')}${esc(label)}</a>`;
export const mapsLink = (to, from = '', mode = 'transit') => `https://www.google.com/maps/dir/?api=1${from ? '&origin=' + encodeURIComponent(from) : ''}&destination=${encodeURIComponent(to)}&travelmode=${mode}`;
export const mapsBtn = (to, from = '') => to ? `<a class="btn s" href="${mapsLink(to, from)}" target="_blank" rel="noopener">${ic('go')}${L('פתיחה בגוגל מפות', 'Open in Google Maps')}</a>` : '';

// ---------- sign-in screen ----------
export function signInView(app, done) {
  let email = '';
  const draw = step => {
    app.innerHTML = `<div class="onb"><div class="card" style="max-width:460px;margin:8vh auto">
      <div class="orb" style="width:64px;height:64px;margin:0 auto 12px"></div>
      <h2 style="text-align:center">${L('ברוכים הבאים ל-Orbit', 'Welcome to Orbit')}</h2>
      ${step === 'email' ? `<p class="small muted">${L('מתחברים עם אימייל. נשלח אליו קוד חד-פעמי, בלי סיסמה. החשבון שומר את הנתונים שלך בין המכשירים ומאפשר חברים, קבוצות והסעות.', 'Sign in with email. We send a one-time code, no password. Your account syncs your devices and enables friends, groups and rides.')}</p>
        <label class="f">${L('אימייל', 'Email')}<input type="email" id="em" autocomplete="email" value="${esc(email)}"></label>
        <button class="btn p" id="go1" style="width:100%;margin-top:12px">${L('שליחת קוד', 'Send code')}</button>`
      : `<p class="small muted">${L('שלחנו קוד ל-', 'We sent a code to ')}${esc(email)}. ${L('אפשר לבדוק גם בתיקיית הספאם.', 'Check spam too.')}</p>
        <label class="f">${L('הקוד מהאימייל', 'Code from the email')}<input type="text" id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="10"></label>
        <button class="btn p" id="go2" style="width:100%;margin-top:12px">${L('כניסה', 'Sign in')}</button>
        <button class="btn g s" id="back" style="margin-top:8px">${L('אימייל אחר', 'Different email')}</button>`}
      <hr style="margin:16px 0"><button class="btn g s" id="local" style="width:100%">${L('להמשיך בלי חשבון (רק במכשיר הזה)', 'Continue without an account (this device only)')}</button>
      <p class="small muted" id="err" role="alert"></p></div></div>`;
    $('#local').onclick = () => { S.settings.localOnly = true; save('settings'); done(); };
    if (step === 'email') {
      $('#go1').onclick = async () => { email = $('#em').value.trim(); if (!/.+@.+\..+/.test(email)) return $('#err').textContent = L('האימייל לא נראה תקין', 'That email looks wrong');
        $('#go1').disabled = true; try { await CL.sendCode(email); draw('code'); } catch (e) { $('#err').textContent = L('לא הצלחנו לשלוח קוד: ', 'Could not send a code: ') + (e.message || ''); $('#go1').disabled = false; } };
    } else {
      $('#back').onclick = () => draw('email');
      $('#go2').onclick = async () => { $('#go2').disabled = true; try { await CL.verifyCode(email, $('#cd').value.trim()); S.settings.localOnly = false; save('settings'); await afterSignIn(); done(); } catch { $('#err').textContent = L('הקוד שגוי או שפג תוקפו', 'Wrong or expired code'); $('#go2').disabled = false; } };
    }
  };
  draw('email');
}
async function afterSignIn() {
  if (C.profile && !C.profile.name && S.profile.name) await CL.updateProfile({ name: S.profile.name });
  await initRemote(); startLive();
}

// ---------- account card for Settings ----------
export function accountCard() {
  if (!CL.configured) return `<div class="card"><h3>${ic('lock')}${L('חשבון', 'Account')}</h3><p class="small muted">${L('השרת של Orbit עוד לא הוגדר, לכן הכול נשמר רק במכשיר הזה.', 'The Orbit server is not set up yet, so everything stays on this device.')}</p></div>`;
  if (!C.user) return `<div class="card"><h3>${ic('lock')}${L('חשבון', 'Account')}</h3><p class="small">${L('לא מחובר. בלי חשבון אין סנכרון בין מכשירים, חברים, קבוצות, הסעות או עוזר חכם.', 'Not signed in: no sync, friends, groups, rides or AI.')}</p><button class="btn p" data-a="signin">${L('התחברות', 'Sign in')}</button></div>`;
  return `<div class="card"><h3>${ic('lock')}${L('חשבון', 'Account')}</h3><div class="col">
    <p class="small">${esc(C.user.email || '')}</p>
    <div><span class="small muted">${L('הקוד שלי לחברים ולמשפחה', 'My code for friends and family')}</span><div class="kpi" style="letter-spacing:2px">${esc(C.profile?.code || '')}</div></div>
    <label class="f">${L('השם שחברים ומשפחה רואים', 'Name friends and family see')}<input type="text" id="acname" value="${esc(C.profile?.name || '')}"></label>
    <label class="f">${L('אני', 'I am')}<select id="acrole"><option value="teen" ${!isParent() ? 'selected' : ''}>${L('נער/ה (האפליקציה המלאה)', 'A teen (full app)')}</option><option value="parent" ${isParent() ? 'selected' : ''}>${L('הורה (הסעות ומשפחה)', 'A parent (rides and family)')}</option></select></label>
    <label class="row"><input type="checkbox" id="acbusy" ${S.settings.shareBusy !== false ? 'checked' : ''} style="width:22px;height:22px">${L('לשתף עם חברים ומשפחה רק פנוי/תפוס (בלי שמות אירועים או מקומות)', 'Share only free/busy with friends and family (no titles or places)')}</label>
    <button class="btn" data-a="signout">${L('התנתקות', 'Sign out')}</button>
    <button class="btn d" data-a="delacc">${ic('trash')}${L('מחיקת החשבון וכל הנתונים בשרת', 'Delete account and all server data')}</button></div></div>`;
}
export function wireAccount(main, rerender) {
  $('#acname')?.addEventListener('change', e => CL.updateProfile({ name: e.target.value.trim() }));
  $('#acrole')?.addEventListener('change', async e => { await CL.updateProfile({ role: e.target.value }); rerender(); });
  $('#acbusy')?.addEventListener('change', e => { S.settings.shareBusy = e.target.checked; save('settings'); publishBusy(true); });
  return {
    signin: () => { S.settings.localOnly = false; save('settings'); signInView($('#app'), rerender); },
    signout: async () => { await CL.signOut(); toast(L('התנתקת', 'Signed out')); rerender(); },
    delacc: async () => { if (!await confirmBox(L('למחוק את החשבון, את הנתונים שמסונכרנים לשרת, את התמונות, החברים, הקבוצות וההסעות? אי אפשר לבטל. הנתונים שבמכשיר הזה נשארים.', 'Delete your account and all server data? This cannot be undone. Data on this device stays.'), L('מחיקה לצמיתות', 'Delete forever'))) return;
      try { await CL.deleteAccount(); toast(L('החשבון נמחק', 'Account deleted')); rerender(); } catch (e) { toast(L('המחיקה נכשלה: ', 'Delete failed: ') + (e.message || '')); } },
  };
}

// ---------- free/busy publishing ----------
let busyT;
export function publishBusy(now = false) {
  if (!C.user) return; clearTimeout(busyT);
  busyT = setTimeout(async () => {
    const { eventsOn } = await import('./life.js');
    const blocks = S.settings.shareBusy === false ? [] : Array.from({ length: 21 }, (_, i) => addDays(today(), i)).flatMap(d => eventsOn(d).filter(e => e.start && e.end).map(e => ({ d, from: e.start, to: e.end })));
    CL.publishBusy(blocks).catch(() => { });
  }, now ? 0 : 4000);
}

// ---------- live notifications ----------
let liveOn = false;
export function startLive() {
  if (!C.user || liveOn) return; liveOn = true;
  CL.live((table, p) => {
    const n = p.new || {};
    if (table === 'rides' && p.eventType === 'INSERT' && n.teen !== C.user.id) notify(L('בקשת הסעה חדשה', 'New ride request'), `${n.to_place} · ${fmtD(n.d)} ${n.time}`);
    if (table === 'rides' && p.eventType === 'UPDATE' && n.teen === C.user.id) notify(L('תשובה לבקשת הסעה', 'Ride reply'), `${n.to_place}: ${rideStatus(n.status)}${n.reply ? ' · ' + n.reply : ''}`);
    if (table === 'links' && p.eventType === 'INSERT' && n.b === C.user.id) notify(L('בקשת חיבור חדשה', 'New connection request'), n.kind === 'family' ? L('מישהו מהמשפחה', 'Family') : L('חבר/ה', 'A friend'));
    if (table === 'messages' && p.eventType === 'INSERT' && n.user_id !== C.user.id) notify(L('הודעה חדשה בקבוצה', 'New group message'), n.text.slice(0, 80));
    document.dispatchEvent(new CustomEvent('orbit-live', { detail: { table, p } }));
  });
  publishBusy();
}
function notify(title, body) {
  toast(`${title}: ${body}`);
  try { if (document.visibilityState !== 'visible' && Notification?.permission === 'granted') new Notification(title, { body, icon: 'icon-192.png' }); } catch { }
}
export const rideStatus = s => ({ pending: L('ממתין', 'Waiting'), approved: L('אושר', 'Approved'), declined: L('לא מתאים', 'Declined'), other_time: L('הוצעה שעה אחרת', 'Other time suggested') }[s] || s);

// ---------- connections (used by Social and Family) ----------
export async function addByCode(kind) {
  const b = modal(`<h3>${kind === 'family' ? L('חיבור למשפחה', 'Connect family') : L('הוספת חבר/ה', 'Add a friend')}</h3>
    <p class="small muted">${L('מבקשים מהצד השני את הקוד שמופיע אצלו בהגדרות > חשבון. החיבור מתחיל רק אחרי שהצד השני מאשר.', 'Ask for the code in their Settings > Account. It connects only after they accept.')}</p>
    <input type="text" id="lc" placeholder="ABCD-1234" style="text-transform:uppercase;margin:10px 0"><div class="row"><button class="btn p" id="lgo">${L('שליחת בקשה', 'Send request')}</button><button class="btn g" data-close>${L('ביטול', 'Cancel')}</button></div><p class="small" id="lerr" role="alert"></p>`);
  return new Promise(res => {
    $('#lgo').onclick = async () => {
      try { const r = await CL.requestLink($('#lc').value, kind);
        const msg = { sent: L('הבקשה נשלחה', 'Request sent'), not_found: L('לא נמצא חשבון עם הקוד הזה', 'No account with that code'), self: L('זה הקוד שלך', 'That is your own code'), exists: L('כבר מחוברים או שיש בקשה פתוחה', 'Already connected or pending'), bad_kind: '?' }[r];
        if (r === 'sent') { closeModal(); toast(msg); res(true); } else $('#lerr').textContent = msg;
      } catch (e) { $('#lerr').textContent = e.message || 'error'; }
    };
  });
}
export function linksHTML(list, kind) {
  const mine = list.filter(l => l.kind === kind);
  const incoming = mine.filter(l => l.incoming), out = mine.filter(l => l.status === 'pending' && !l.incoming), ok = mine.filter(l => l.status === 'accepted');
  return `${incoming.map(l => `<div class="li"><span class="t"><b>${esc(l.other.name || '?')}</b> ${L('רוצה להתחבר', 'wants to connect')}</span><button class="btn s p" data-a="lacc" data-id="${l.id}">${L('אישור', 'Accept')}</button><button class="btn s" data-a="ldel" data-id="${l.id}">${L('דחייה', 'Decline')}</button></div>`).join('')}
    ${ok.map(l => `<div class="li"><span class="dot" style="--c:var(--a3)"></span><span class="t">${esc(l.other.name || '?')}${l.other.role === 'parent' ? ` <span class="tag">${L('הורה', 'Parent')}</span>` : ''}</span><button class="ib" data-a="ldel" data-id="${l.id}" title="${L('ניתוק', 'Disconnect')}">${ic('x')}</button></div>`).join('')}
    ${out.map(l => `<div class="li"><span class="t muted">${esc(l.other.name || '?')} · ${L('ממתין לאישור', 'waiting')}</span><button class="ib" data-a="ldel" data-id="${l.id}">${ic('x')}</button></div>`).join('')}
    ${!mine.length ? `<div class="empty">${L('אין עדיין חיבורים', 'No connections yet')}</div>` : ''}`;
}
export const linkActions = redraw => ({
  lacc: async id => { await CL.acceptLink(id); redraw(); },
  ldel: async id => { if (await confirmBox(L('לנתק / לדחות?', 'Disconnect / decline?'), L('כן', 'Yes'))) { await CL.removeLink(id); redraw(); } },
});

// ---------- Family page (parents and teens) ----------
export async function familyPage(main) {
  const box = document.createElement('div'); main.appendChild(box);
  if (!C.user) { box.innerHTML = `<div class="card">${L('צריך להתחבר לחשבון כדי לחבר משפחה.', 'Sign in to connect family.')} <button class="btn p s" data-go="prefs">${L('להגדרות', 'Settings')}</button></div>`; return; }
  const draw = async () => {
    const [list, R] = await Promise.all([CL.links(), CL.rides()]);
    const fam = list.filter(l => l.kind === 'family' && l.status === 'accepted'); const nameOf = id => fam.find(l => l.other.id === id)?.other.name || L('אני', 'Me');
    const mine = R.filter(r => r.teen === C.user.id), theirs = R.filter(r => r.teen !== C.user.id);
    const ownTeens = fam.filter(l => l.other.role !== 'parent').map(l => l.other.id);
    const busy = isParent() ? await CL.busyOf(ownTeens) : {};
    box.innerHTML = `<div class="grid">
      ${isParent() || theirs.length ? `<div class="card" style="grid-column:1/-1"><h3>${ic('go')}${L('בקשות הסעה מהמשפחה', 'Family ride requests')}</h3>
        ${theirs.map(r => `<div class="li"><span class="t"><b>${esc(nameOf(r.teen))}</b>: ${esc(r.to_place)} · ${fmtD(r.d)} ${esc(r.time)}<br><span class="small muted">${esc(r.from_place)} ${esc(r.note)} · ${rideStatus(r.status)}${r.reply ? ' · ' + esc(r.reply) : ''}</span></span>
          ${r.status === 'pending' ? `<button class="btn s p" data-a="ok" data-id="${r.id}">${L('אני מסיע/ה', 'I\'ll drive')}</button><button class="btn s" data-a="other" data-id="${r.id}">${L('שעה אחרת', 'Other time')}</button><button class="btn s" data-a="no" data-id="${r.id}">${L('לא מתאים', 'Can\'t')}</button>` : mapsBtn(r.to_place, r.from_place)}</div>`).join('') || `<div class="empty">${L('אין בקשות פתוחות', 'No requests')}</div>`}</div>` : ''}
      ${!isParent() ? `<div class="card"><h3>${ic('go')}${L('הבקשות שלי', 'My requests')}</h3>${mine.map(r => `<div class="li"><span class="t">${esc(r.to_place)} · ${fmtD(r.d)} ${esc(r.time)}<br><span class="small muted">${rideStatus(r.status)}${r.reply ? ' · ' + esc(r.reply) : ''}</span></span><button class="ib" data-a="rdel" data-id="${r.id}">${ic('trash')}</button></div>`).join('') || `<div class="empty">${L('אין בקשות', 'None')}</div>`}<p class="small muted">${L('בקשה חדשה: בעולם תחבורה > הסעות משפחתיות.', 'New request: Go world > Family rides.')}</p></div>` : ''}
      ${isParent() && ownTeens.length ? `<div class="card"><h3>${ic('life')}${L('פנוי/תפוס של הילדים (7 ימים)', 'Kids\' free/busy (7 days)')}</h3>${ownTeens.map(id => `<p><b>${esc(nameOf(id))}</b></p>${Array.from({ length: 7 }, (_, i) => addDays(today(), i)).map(d => { const b = (busy[id] || []).filter(x => x.d === d); return `<div class="small">${fmtD(d)}: ${b.length ? b.map(x => `${x.from}-${x.to}`).join(', ') : L('פנוי/ה', 'free')}</div>`; }).join('')}`).join('')}<p class="small muted">${L('רק שעות תפוסות, בלי שמות אירועים.', 'Busy times only, no titles.')}</p></div>` : ''}
      <div class="card"><h3>${ic('heart')}${L('המשפחה שלי', 'My family')}<span class="sp"></span><button class="btn s p" data-a="add">${ic('plus')}${L('חיבור בקוד', 'Connect by code')}</button></h3>${linksHTML(list, 'family')}
        <p class="small muted">${L('הקוד שלי:', 'My code:')} <b>${esc(C.profile?.code || '')}</b></p>${waBtn(L(`מצטרפים אליי ל-Orbit? הקוד שלי: ${C.profile?.code} (הגדרות > חשבון > חיבור בקוד)`, `Join me on Orbit, my code: ${C.profile?.code}`), L('שליחת הקוד בוואטסאפ', 'Send code on WhatsApp'))}
        ${'Notification' in window && Notification.permission === 'default' ? `<button class="btn s" data-a="notif" style="margin-top:8px">${L('לקבל התראות כשהאפליקציה פתוחה ברקע', 'Get notifications while open in the background')}</button>` : ''}</div>
    </div>`;
    bindActions(box, {
      ...linkActions(draw), add: async () => { if (await addByCode('family')) draw(); },
      ok: async id => { await CL.answerRide(id, 'approved'); draw(); },
      no: async id => { await CL.answerRide(id, 'declined'); draw(); },
      other: async id => { const r = await (await import('./core.js')).formBox(L('להציע שעה אחרת', 'Suggest another time'), [{ k: 'm', label: L('הודעה (למשל: אפשר ב-17:30)', 'Message (e.g. 17:30 works)') }]); if (r?.m) { await CL.answerRide(id, 'other_time', r.m); draw(); } },
      rdel: async id => { await CL.deleteRide(id); draw(); },
      notif: async () => { await Notification.requestPermission(); draw(); },
    });
  };
  document.addEventListener('orbit-live', function h(e) { if (!box.isConnected) return document.removeEventListener('orbit-live', h); if (['rides', 'links'].includes(e.detail.table)) draw(); });
  draw();
}

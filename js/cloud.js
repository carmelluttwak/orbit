// Orbit cloud layer: Supabase sign-in, private sync, photos, AI proxy, friends/family/groups/rides.
// Everything here is optional: with no config Orbit runs on this device only.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configured = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
let sbP = null;
export function sb() {
  if (!configured) return Promise.resolve(null);
  sbP ||= import('https://esm.sh/@supabase/supabase-js@2').then(m => m.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } })).catch(() => null);
  return sbP;
}
export const cloud = { user: null, profile: null };

// ---------- auth (email one-time code) ----------
export async function currentUser() {
  const c = await sb(); if (!c) return null;
  const { data } = await c.auth.getSession(); cloud.user = data.session?.user || null;
  if (cloud.user && !cloud.profile) await loadProfile();
  return cloud.user;
}
export async function loadProfile() {
  const c = await sb(); if (!c || !cloud.user) return null;
  const { data } = await c.from('profiles').select('*').eq('id', cloud.user.id).maybeSingle();
  cloud.profile = data; return data;
}
export async function sendCode(email) { const c = await sb(); const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }); if (error) throw error; }
export async function verifyCode(email, token) {
  const c = await sb(); const { data, error } = await c.auth.verifyOtp({ email, token, type: 'email' }); if (error) throw error;
  cloud.user = data.user; await loadProfile(); return data.user;
}
export async function updateProfile(p) { const c = await sb(); if (!c || !cloud.user) return; await c.from('profiles').update(p).eq('id', cloud.user.id); Object.assign(cloud.profile || {}, p); }
export async function signOut() { const c = await sb(); await c?.auth.signOut(); cloud.user = null; cloud.profile = null; }
export async function deleteAccount() { const c = await sb(); if (!c || !cloud.user) return; const { error } = await c.rpc('delete_me'); if (error) throw error; await c.auth.signOut(); cloud.user = null; cloud.profile = null; }

// ---------- private sync ----------
export async function pullAll() {
  const c = await sb(); if (!c || !cloud.user) return null;
  const { data, error } = await c.from('user_data').select('key,v,t'); if (error) throw error; return data;
}
export async function push(key, v, t) {
  const c = await sb(); if (!c || !cloud.user) return false;
  const { error } = await c.from('user_data').upsert({ user_id: cloud.user.id, key, v, t }); if (error) throw error; return true;
}
export async function drop(key) { const c = await sb(); if (c && cloud.user) await c.from('user_data').delete().eq('user_id', cloud.user.id).eq('key', key); }
export async function wipeRemote() { const c = await sb(); if (c && cloud.user) await c.from('user_data').delete().eq('user_id', cloud.user.id); }

// ---------- photos ----------
export async function uploadPhoto(blob) {
  const c = await sb(); if (!c || !cloud.user) return null;
  const path = `${cloud.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await c.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }); if (error) return null;
  return c.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

// ---------- AI: same shape the app already uses (s(prompt, opts), s.json, s.limits) ----------
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
async function call(body, signal, onDelta) {
  const c = await sb(); const { data } = await c.auth.getSession(); const tok = data.session?.access_token;
  if (!tok) throw { code: 'signin' };
  const r = await fetch(`${SUPABASE_URL}/functions/v1/ai`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}`, apikey: SUPABASE_ANON_KEY }, body: JSON.stringify(body) });
  if (r.status === 429) throw { code: 'rate_limited' };
  if (!r.ok || !r.body) throw { code: r.status === 404 ? 'no_function' : 'failed' };
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', done = null;
  for (;;) {
    const { value, done: end } = await rd.read(); if (end) break;
    buf += dec.decode(value, { stream: true }); let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue;
      const ev = JSON.parse(line);
      if (ev.t === 'text') onDelta?.(ev.d); else if (ev.t === 'done') done = ev; else if (ev.t === 'error') throw { code: ev.code };
    }
  }
  if (!done) throw { code: 'failed' };
  return done;
}
async function run(prompt, opts = {}, json = false) {
  let messages = typeof prompt === 'string' ? [{ role: 'user', content: prompt }] : prompt.map(m => ({ role: m.role, content: m.content }));
  if (opts.images?.length) {
    const last = messages[messages.length - 1]; const imgs = await Promise.all(opts.images.map(async b => ({ type: 'image', source: { type: 'base64', media_type: b.type && b.type.startsWith('image/') ? b.type : 'image/jpeg', data: await b64(b) } })));
    last.content = [...imgs, { type: 'text', text: typeof last.content === 'string' ? last.content : JSON.stringify(last.content) }];
  }
  const tools = (opts.tools || []).map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object' } }));
  let text = '', sources = [];
  for (let turn = 0; turn < 4; turn++) {
    let segment = '';
    const res = await call({ messages, webSearch: !!opts.webSearch, tools, json }, opts.signal, d => { segment += d; opts.onText?.({ text: text + segment }); });
    text += segment; sources = sources.concat(res.sources || []);
    if (res.stop === 'refusal') { text ||= 'לא אוכל לעזור בזה. אם משהו מטריד אותך, כדאי לדבר עם מבוגר שסומכים עליו.'; break; }
    const calls = (res.content || []).filter(b => b.type === 'tool_use' && opts.tools?.some(t => t.name === b.name));
    if (res.stop !== 'tool_use' || !calls.length) break;
    messages = [...messages, { role: 'assistant', content: res.content }, { role: 'user', content: await Promise.all(calls.map(async b => ({ type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(await opts.tools.find(t => t.name === b.name).execute(b.input)) }))) }];
  }
  return { text, sources };
}
export function cloudSampler() {
  const s = (prompt, opts) => run(prompt, opts);
  s.json = async (prompt, opts = {}) => { const r = await run(prompt, opts, true); const m = r.text.match(/[\[{][\s\S]*[\]}]/); if (!m) throw { code: 'failed' }; return JSON.parse(m[0]); };
  s.limits = async () => ({ images: true, webSearch: true });
  return s;
}

// ---------- friends & family ----------
export async function requestLink(code, kind) { const c = await sb(); const { data, error } = await c.rpc('request_link', { p_code: code, p_kind: kind }); if (error) throw error; return data; }
export async function acceptLink(id) { const c = await sb(); const { error } = await c.rpc('accept_link', { p_id: id }); if (error) throw error; }
export async function removeLink(id) { const c = await sb(); await c.from('links').delete().eq('id', id); }
export async function links() {
  const c = await sb(); if (!c || !cloud.user) return [];
  const { data: L } = await c.from('links').select('*'); const ids = [...new Set((L || []).flatMap(l => [l.a, l.b]))].filter(x => x !== cloud.user.id);
  const { data: P } = ids.length ? await c.from('profiles').select('id,name,role').in('id', ids) : { data: [] };
  const name = id => P?.find(p => p.id === id) || { id, name: '?' };
  return (L || []).map(l => { const other = l.a === cloud.user.id ? l.b : l.a; return { ...l, other: name(other), incoming: l.b === cloud.user.id && l.status === 'pending' }; });
}
export async function publishBusy(blocks) { const c = await sb(); if (c && cloud.user) await c.from('busy').upsert({ user_id: cloud.user.id, blocks, updated_at: new Date().toISOString() }); }
export async function busyOf(ids) { const c = await sb(); if (!c || !ids.length) return {}; const { data } = await c.from('busy').select('user_id,blocks').in('user_id', ids); return Object.fromEntries((data || []).map(r => [r.user_id, r.blocks])); }

// ---------- groups, chat, polls ----------
export async function myGroups() {
  const c = await sb(); if (!c || !cloud.user) return [];
  const { data: G } = await c.from('groups').select('id,name,created_at,group_members(user_id)').order('created_at', { ascending: false }); return G || [];
}
export async function createGroup(name, members) { const c = await sb(); const { data, error } = await c.rpc('create_group', { p_name: name, p_members: members }); if (error) throw error; return data; }
export async function leaveGroup(id) { const c = await sb(); await c.from('group_members').delete().eq('group_id', id).eq('user_id', cloud.user.id); }
export async function groupMessages(id) { const c = await sb(); const { data } = await c.from('messages').select('*').eq('group_id', id).order('created_at').limit(300); return data || []; }
export async function sendMessage(group_id, text) { const c = await sb(); const { error } = await c.from('messages').insert({ group_id, user_id: cloud.user.id, text }); if (error) throw error; }
export async function groupPolls(id) { const c = await sb(); const { data } = await c.from('polls').select('*,poll_votes(user_id,opt)').eq('group_id', id).order('created_at', { ascending: false }); return data || []; }
export async function createPoll(group_id, q, opts) { const c = await sb(); const { error } = await c.from('polls').insert({ group_id, q, opts, created_by: cloud.user.id }); if (error) throw error; }
export async function vote(poll_id, opt) { const c = await sb(); const { error } = await c.from('poll_votes').upsert({ poll_id, user_id: cloud.user.id, opt }); if (error) throw error; }

// ---------- rides ----------
export async function rides() { const c = await sb(); if (!c || !cloud.user) return []; const { data } = await c.from('rides').select('*').gte('d', new Date(Date.now() - 864e5 * 7).toISOString().slice(0, 10)).order('d'); return data || []; }
export async function requestRide(r) { const c = await sb(); const { error } = await c.from('rides').insert({ teen: cloud.user.id, ...r }); if (error) throw error; }
export async function answerRide(id, status, reply = '') { const c = await sb(); const { error } = await c.from('rides').update({ status, reply, driver: status === 'approved' ? cloud.user.id : null }).eq('id', id); if (error) throw error; }
export async function deleteRide(id) { const c = await sb(); await c.from('rides').delete().eq('id', id); }

// ---------- live updates ----------
let chan = null;
export async function live(onEvent) {
  const c = await sb(); if (!c || !cloud.user || chan) return;
  chan = c.channel('orbit-' + cloud.user.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, p => onEvent('messages', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rides' }, p => onEvent('rides', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'links' }, p => onEvent('links', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, p => onEvent('poll_votes', p))
    .subscribe();
}

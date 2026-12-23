// Artist City cloud: email log-in and the shared city database (Supabase).
// Only the public browser key is used here. Row-level security and the ps_city_* functions decide what each person may do.
const BASE = 'https://qrbojitoclgqulokyobf.supabase.co';
const KEY = 'sb_publishable_pjbLqnnn_GpmSglIsFrmZw_jeHyRi6B'; // public browser key, same one the rest of the site uses
const SESSION = 'ps-city-session-v1';
const MAX_PROFILE = 4000000, MAX_DOC = 1572864;

export class CityError extends Error {}
const ANON = 'ps-city-anon-v1';

export function session() {
  try { const s = JSON.parse(localStorage.getItem(SESSION) || 'null'); return s && s.access_token && s.refresh_token ? s : null; } catch (e) { return null; }
}
function keep(d) {
  if (!d || !d.access_token) { localStorage.removeItem(SESSION); return null; }
  const s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600), email: (d.user && d.user.email) || '' };
  try { localStorage.setItem(SESSION, JSON.stringify(s)); } catch (e) {}
  return s;
}
function message(d, status) {
  const m = String((d && (d.msg || d.message || d.error_description || d.error)) || '');
  if (/invalid login/i.test(m)) return 'Email or password is not right.';
  if (/already (registered|exists)/i.test(m)) return 'This email already has an account. Log in instead.';
  if (/email not confirmed/i.test(m)) return 'Confirm your email first. Open the link we sent you, then log in.';
  if (/password should be at least/i.test(m)) return 'The password is too short (at least 6 characters).';
  if (/rate limit|too many|over_email|over_request/i.test(m)) return 'Too many tries. Wait a few minutes and try again.';
  if (/confirm you are an adult/i.test(m)) return 'Tick the box to confirm you are 18 or older and the work is yours.';
  if (/jwt|expired|not authenticated|permission denied/i.test(m) && status === 401) return 'Your log-in ended. Log in again.';
  return m ? m.slice(0, 160) : 'Something went wrong (' + status + ').';
}
async function http(path, body, token) {
  let res;
  try {
    res = await fetch(BASE + path, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + (token || KEY), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  } catch (e) { throw new CityError('No connection. Check the internet and try again.'); }
  const text = await res.text(); let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) {}
  if (!res.ok) { const err = new CityError(message(data, res.status)); err.status = res.status; throw err; }
  return data;
}
export async function signUp(email, password) { // returns a session, or null when the email must be confirmed first
  return keep(await http('/auth/v1/signup', { email, password }, null));
}
export async function logIn(email, password) {
  return keep(await http('/auth/v1/token?grant_type=password', { email, password }, null));
}
export function logOut() { localStorage.removeItem(SESSION); }
async function fresh() {
  const s = session(); if (!s) throw new CityError('Log in first.');
  if (s.expires_at - 60 > Date.now() / 1000) return s;
  try { return keep(await http('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token }, null)); }
  catch (e) { logOut(); throw new CityError('Your log-in ended. Log in again.'); }
}
async function rpc(name, args, login) {
  const s = login ? await fresh() : session();
  return http('/rest/v1/rpc/' + name, args, s ? s.access_token : null);
}
// Visitors who only chat get an anonymous session (no e-mail). It is kept apart from artist log-ins.
function anonStore(d) {
  if (!d || !d.access_token) throw new CityError('Chat is not available right now.');
  const o = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600) };
  try { localStorage.setItem(ANON, JSON.stringify(o)); } catch (e) {}
  return o;
}
async function anonToken(force) {
  let s = null; try { s = JSON.parse(localStorage.getItem(ANON) || 'null'); } catch (e) {}
  if (s && !force && s.access_token && s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  if (s && s.refresh_token && !force) { try { return anonStore(await http('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token }, null)).access_token; } catch (e) {} }
  return anonStore(await http('/auth/v1/signup', {}, null)).access_token;
}
async function chatCall(name, args) {
  try { return await http('/rest/v1/rpc/' + name, args, await anonToken(false)); }
  catch (e) { if (e.status !== 401) throw e; return http('/rest/v1/rpc/' + name, args, await anonToken(true)); }
}
export const chat = {
  send(name, body, fig) { return chatCall('ps_city_chat_send_v1', { p_name: name, p_body: body, p_fig: fig || null }); },
  recent(after) { return http('/rest/v1/rpc/ps_city_chat_recent_v1', { p_after: after || 0 }, KEY); },
  report(id) { return chatCall('ps_city_chat_report_v1', { p_id: id }); },
};
const bytes = (v) => new TextEncoder().encode(JSON.stringify(v)).length;

export const cloud = {
  async saveStudio(profile, sure) {
    if (bytes(profile) > MAX_PROFILE) throw new CityError('Your paintings are too big together. Remove one and try again.');
    return rpc('ps_city_save_studio_v1', { p_profile: profile, p_adult: !!sure, p_rights: !!sure }, true);
  },
  async publish(name, doc, slot, sure) {
    if (bytes(doc) > MAX_DOC) throw new CityError('This building is too big to share. Simplify it and try again.');
    return rpc('ps_city_publish_building_v1', { p_name: name, p_doc: doc, p_slot: slot == null ? null : slot, p_adult: !!sure, p_rights: !!sure }, true);
  },
  unpublish(slot) { return rpc('ps_city_unpublish_building_v1', { p_slot: slot }, true); },
  mine() { return rpc('ps_city_mine_v1', {}, true); },
  list() { return rpc('ps_city_list_v1', {}, false); },
  studio(id) { return rpc('ps_city_studio_v1', { p_id: id }, false); },
  building(id) { return rpc('ps_city_building_v1', { p_id: id }, false); },
  report(studio, reason) { return rpc('ps_city_report_v1', { p_studio: studio, p_reason: reason || 'Reported in the city' }, true); },
};

// Paint on the streets, trees and walls (city-paint-v1.sql): one painting for each artist, seen by everyone.
export const paints = {
  list() { return http('/rest/v1/rpc/ps_city_paint_list_v1', {}, KEY); },
  get(id) { return http('/rest/v1/rpc/ps_city_paint_get_v1', { p_id: id }, KEY); },
  mine() { return rpc('ps_city_paint_mine_v1', {}, true); },
  save(name, paint, sure) { if (bytes(paint) > 300000) throw new CityError('This painting is too big to share. Rub out or undo a part and try again.'); return rpc('ps_city_paint_save_v1', { p_name: name, p_paint: paint, p_adult: !!sure, p_rights: !!sure }, true); },
  remove() { return rpc('ps_city_paint_remove_v1', {}, true); },
  report(id) { return chatCall('ps_city_paint_report_v1', { p_id: id }); },
};

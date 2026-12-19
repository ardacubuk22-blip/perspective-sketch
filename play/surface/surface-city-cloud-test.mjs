// Offline checks for the Artist City cloud client: no network, fetch is replaced.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const calls = [];
let reply = () => ({ status: 200, body: {} });
globalThis.fetch = async (url, opt) => {
  calls.push({ url, opt, body: opt.body ? JSON.parse(opt.body) : null });
  const r = reply(url, opt); return { ok: r.status < 400, status: r.status, text: async () => (r.body == null ? '' : JSON.stringify(r.body)) };
};
const C = await import('./surface-city-cloud.mjs');

// sign-up without a session (email must be confirmed first)
reply = () => ({ status: 200, body: { id: 'u1', email: 'a@b.co' } });
assert.equal(await C.signUp('a@b.co', 'secret1'), null);
assert.equal(C.session(), null);

// log-in stores the session
reply = () => ({ status: 200, body: { access_token: 'AT', refresh_token: 'RT', expires_in: 3600, user: { email: 'a@b.co' } } });
const s = await C.logIn('a@b.co', 'secret1');
assert.equal(s.access_token, 'AT'); assert.equal(C.session().email, 'a@b.co');
assert.match(calls.at(-1).url, /auth\/v1\/token\?grant_type=password$/);
assert.equal(calls.at(-1).opt.headers.apikey.startsWith('sb_publishable_'), true);

// RPC uses the signed-in token and sends the confirmations
reply = () => ({ status: 200, body: { studio: 's1' } });
await C.cloud.saveStudio({ name: 'Arda', craft: '', bio: '', works: [] }, true);
let c = calls.at(-1);
assert.match(c.url, /rest\/v1\/rpc\/ps_city_save_studio_v1$/);
assert.equal(c.opt.headers.Authorization, 'Bearer AT');
assert.deepEqual(c.body, { p_profile: { name: 'Arda', craft: '', bio: '', works: [] }, p_adult: true, p_rights: true });

// without the tick, the confirmations are false (the database refuses)
await C.cloud.saveStudio({ name: 'Arda', works: [] }, false);
assert.equal(calls.at(-1).body.p_adult, false);

// public reads do not need a log-in
C.logOut(); reply = () => ({ status: 200, body: [] });
await C.cloud.list();
assert.equal(calls.at(-1).opt.headers.Authorization, 'Bearer ' + calls.at(-1).opt.headers.apikey);

// readable messages for the common errors
reply = () => ({ status: 400, body: { msg: 'Invalid login credentials' } });
await assert.rejects(C.logIn('x@y.co', 'nope1'), (e) => e instanceof C.CityError && /not right/.test(e.message));
reply = () => ({ status: 200, body: { access_token: 'AT2', refresh_token: 'RT2', expires_in: 3600 } });
await C.logIn('a@b.co', 'secret1');
reply = () => ({ status: 400, body: { message: 'You can place up to 3 buildings' } });
await assert.rejects(C.cloud.publish('B', { planes: [] }, null, true), (e) => e instanceof C.CityError && /up to 3/.test(e.message));

// size limits are checked before any request
const before = calls.length;
await assert.rejects(C.cloud.publish('B', { planes: [{ s: 'x'.repeat(1600000) }] }, null, true), /too big/);
assert.equal(calls.length, before);

console.log('artist city cloud: all checks passed');

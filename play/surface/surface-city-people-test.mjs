import assert from 'node:assert/strict';
import { cleanChat, cleanPos, cleanEmote, makeChatGate, stepWalk, personaName, makePersona, LIMIT, EMOTES } from './surface-city-people-core.mjs';
// chat: good lines pass, trimmed to 60
assert.equal(cleanChat('  hello   artist  ').text, 'hello artist');
assert.equal(cleanChat('abcdefghij '.repeat(9)).text.length <= 60, true);
assert.equal(cleanChat('سلام، چه ساختمان قشنگی').ok, true);
assert.equal(cleanChat('Merhaba, güzel bir şehir').ok, true);
assert.equal(cleanChat('I like the grape colours at Essex street').ok, true);
// blocked: links, contacts, numbers, spam, rude words incl. disguised
for (const bad of ['visit www.site.com', 'http://x.y', 'go to site.ir now', 'dm me @someone', 'call 0555 123 45 67', 'aaaaaaaaaaaa', 'f u c k', 'sh1t', 'F.U.C.K', '', '   ', 'کسکش'])
  assert.equal(cleanChat(bad).ok, false, bad);
assert.equal(cleanChat('<script>alert(1)</script> hi').text.includes('<'), false);
assert.equal(cleanChat(42).ok, false);
// positions: only fixed shapes, clamped
assert.equal(cleanPos(null), null);
assert.equal(cleanPos({ id: 'bad id', x: 0, z: 0, tx: 0, tz: 0 }), null);
assert.equal(cleanPos({ id: 'abcdef12', x: NaN, z: 0, tx: 0, tz: 0 }), null);
const p = cleanPos({ id: 'abcdef12', x: 9999, z: -9999, tx: 3, tz: 4, a: 999, b: 'x', c: 2, name: 'Evil <b>name' });
assert.deepEqual([p.x, p.z, p.a, p.b, p.c, 'name' in p], [LIMIT, -LIMIT, 0, 0, 2, false]);
assert.equal(personaName(p), 'Quiet Pencil');
assert.equal(cleanEmote({ id: 'abcdef12', e: 99 }), null);
assert.equal(cleanEmote({ id: 'abcdef12', e: EMOTES.length - 1 }).e, EMOTES.length - 1);
// receive gate: one line per 1.5 s, eight per minute per person, people are independent
let t = 0; const gate = makeChatGate(() => t);
assert.equal(gate('a'), true); t += 500; assert.equal(gate('a'), false); assert.equal(gate('b'), true);
let shown = 0; for (let i = 0; i < 30; i++) { t += 1600; if (gate('c')) shown++; } assert.equal(shown, 8);
// walking reaches the target and never overshoots
let w = { x: 0, z: 0, tx: 30, tz: 40 }, steps = 0; while (steps++ < 1000) { const r = stepWalk(w, 0.1); w = { ...w, x: r.x, z: r.z }; if (!r.moving) break; }
assert.deepEqual([w.x, w.z], [30, 40]); assert.ok(steps >= 49 && steps <= 52, 'steps ' + steps);
const r = makePersona(() => 0.999); assert.ok(r.a < 12 && r.b < 12 && r.c < 8 && r.s < 5 && r.h < 6 && r.t < 4 && r.k < 6);
const q = cleanPos({ id: 'abcdef12', x: 0, z: 0, tx: 0, tz: 0, s: 77, h: -1, t: 2.5, k: 3 });
assert.deepEqual([q.s, q.h, q.t, q.k], [0, 0, 0, 3]);
console.log('city people core: all assertions passed');

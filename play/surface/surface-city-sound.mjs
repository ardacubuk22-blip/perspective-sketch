// The ears of the city: what a place sounds like, your steps, a pen that you can walk towards, and a voice that reads.
// Everything goes through one AudioContext, opened by a touch. Files are loaded when they are needed and dropped when you leave.
const BEDS = { 0: ['bed-town', 0.8], 1: ['bed-museum', 0.9], 2: ['bed-museum', 0.9], 3: ['bed-museum', 0.9], 4: ['bed-museum', 0.9], 5: ['bed-dream', 0.75], 6: ['bed-starry', 0.7], 7: ['bed-room', 0.9], 8: ['bed-shadows', 0.9] }, PAD = 0.2;
export function createSound({ on = () => false } = {}) {
  let ctx = null, main = null, wet = null, bed = null, river = null, call = null, voice = null, last = 0, foot = 0; const files = new Map(), once = new Set(['found', 'paper', 'busbell', 'door', 'steps', 'drop', 'hoof']);
  const url = (f) => new URL('audio/' + f + '.mp3?v=1', import.meta.url).href, ramp = (p, v, t = 0.25) => p.setTargetAtTime(v, ctx.currentTime, t);
  const load = (f) => { if (!files.has(f)) files.set(f, fetch(url(f)).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); })).catch((e) => { files.delete(f); throw e; })); return files.get(f); };
  const forget = (f) => { if (!once.has(f)) files.delete(f); };
  // call this inside a touch: phones only let sound start there
  function wake() { try { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phones */ } ctx = new A(); main = ctx.createGain(); main.gain.value = 0; const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 6; main.connect(c); c.connect(ctx.destination); wet = ctx.createGain(); wet.connect(main); } if (ctx.state !== 'running') ctx.resume(); return true; } catch (e) { return false; } }
  // a loop without a seam: the file holds a little of its own end and start on both sides
  function loop(file, to) { const o = { file, gain: ctx.createGain(), dead: false }; o.gain.gain.value = 0; o.gain.connect(to); load(file).then((b) => { if (o.dead) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PAD * 0.75; s.loopEnd = b.duration - PAD * 1.25 > 1 ? s.loopStart + Math.round(b.duration - PAD * 2) : b.duration; s.connect(o.gain); s.start(0, s.loopStart); o.src = s; }).catch(() => {}); return o; }
  function end(o, t = 0.5) { if (!o) return; o.dead = true; ramp(o.gain.gain, 0, t / 3); setTimeout(() => { try { if (o.src) o.src.stop(); o.gain.disconnect(); } catch (e) { /* already gone */ } forget(o.file); }, t * 1500); }
  const live = () => ctx && on() && !document.hidden;
  function shot(f, v = 1, from = 0, len, rate = 1, pan = 0) { if (!live()) return; load(f).then((b) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(main); } else g.connect(main); len ? s.start(0, from, len) : s.start(0, from); }).catch(() => {}); }
  function quiet() { end(bed); end(river); if (call) { end(call.pen); end(call.song); } bed = river = call = null; }
  // a voice; line(t) is called with the time of the reading. Works even when the city itself is muted, because you asked for it.
  function read(f, done) { hush(); if (!wake()) return null; const me = voice = { f, at: 0, stop: false, start: 0 }; ramp(main.gain, 1, 0.05); load(f).then((b) => { if (me.stop) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = 1.25; s.connect(g); g.connect(ctx.destination); s.start(); me.src = s; me.g = g; me.start = ctx.currentTime; s.onended = () => { if (voice === me) { voice = null; forget(f); done && done(!me.stop); } }; }).catch(() => { if (voice === me) voice = null; done && done(false); }); return me; }
  function hush() { const v = voice; if (!v) return; v.stop = true; voice = null; if (v.src) { try { v.src.onended = null; v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); v.src.stop(ctx.currentTime + 0.3); } catch (e) { /* ended by itself */ } } forget(v.f); }
  // every frame: s = { room, z, near, side, song, speed, phase, amp, ground, music }
  function hear(s, now) {
    if (!ctx) return; const alive = live(); if (document.hidden ? ctx.state === 'running' : ctx.state === 'suspended' && (alive || voice)) document.hidden ? ctx.suspend() : ctx.resume();
    if (now - last < 60) { feet(s); return; } last = now; ramp(main.gain, alive ? 1 : 0, 0.15); if (!alive) { quiet(); return; } const duck = voice ? 0.28 : 1;
    const b = s.away ? null : BEDS[s.room]; if ((bed && bed.file) !== (b && b[0])) { end(bed); bed = b ? loop(b[0], main) : null; } if (bed) ramp(bed.gain.gain, b[1] * duck, 0.5);
    const r = s.room ? 0 : Math.max(0, 1 - Math.max(0, 126 - s.z, s.z - 154) / 38); if (r > 0.02 && !river) river = loop('bed-river', main); else if (r <= 0 && river) { end(river); river = null; } if (river) ramp(river.gain.gain, r * r * 0.9 * duck, 0.4);
    const want = s.music ? 'call7' : s.near > 0 && s.song ? 'call' + s.song : null; if (call && call.song.file !== want) { end(call.pen); end(call.song, 1.6); call = null; }
    if (want && !call) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.connect(p); p.connect(main); call = { p, lp, song: loop(want, lp), pen: s.music ? null : loop('pen', lp) }; }
    if (call) { const n = s.music ? 0.8 : s.near; ramp(call.lp.frequency, 500 + 13000 * n * n, 0.2); if (call.p.pan) ramp(call.p.pan, s.music ? 0 : s.side * 0.85 * Math.min(1, (1 - n) * 4), 0.12); ramp(call.song.gain.gain, (s.music ? 0.75 : 0.06 + 0.85 * n) * duck, 0.3); if (call.pen) ramp(call.pen.gain.gain, (0.05 + 0.6 * n) * duck, 0.3); }
    feet(s);
  }
  function feet(s) { const k = Math.floor(s.phase / Math.PI); if (k === foot) return; foot = k; if (s.amp < 0.25 || !live()) return; shot('steps', 0.10 + 0.13 * Math.min(1, s.speed / 4), (s.ground * 4 + (Math.random() * 4 | 0)) * 0.25 + 0.03, 0.2, 0.92 + Math.random() * 0.16, k % 2 ? 0.12 : -0.12); }
  return { wake, shot, read, hush, hear, reading: () => (voice && voice.src ? ctx.currentTime - voice.start : voice ? 0 : -1), state: () => ({ ctx: ctx && ctx.state, bed: bed && bed.file, river: !!river, call: call && call.song.file, voice: voice && voice.f, files: [...files.keys()] }) };
}

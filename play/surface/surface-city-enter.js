// Arriving in the city: a pencil finds the vanishing point, draws the avenue, colour runs in, and the drawing opens onto the real 3D city.
// The drawing hides the loading and is driven by it. Drawing: surface-city-enter-draw.mjs. Sound: tools/city-sound/enter.py. The city calls nothing here; it only offers window.__city.
(function () {
  const root = document.getElementById('city-enter'); if (!root) return;
  const here = document.currentScript.src, base = new URL('enter/', here).href, audio = new URL('audio/', here).href, KEY = 'ps-city-sound', t0 = performance.now();
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
  const night = read('ps-city-night') === '1', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = root.querySelector('canvas'), pill = root.querySelector('.ce-go'), ear = root.querySelector('.ce-ear');
  let muted = read(KEY) === 'off', ready = false, finished = false, opened = false, gone = false, touched = false;

  // ---------- sound ----------
  const LOOP = [12.0, 19.2], HALF = 0.3; let ctx = null, main = null, draw = null, open = null, drawAt = 0, landed = false;
  const get = (f) => fetch(audio + f + '.mp3?v=1').then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }));
  function sound() {
    if (ctx || muted) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phones */ }
    try { ctx = new A(); } catch (e) { return; } main = ctx.createGain(); main.gain.value = 0.9; main.connect(ctx.destination); ctx.onstatechange = label;
    get('enter-draw').then((b) => { if (landed || !ctx) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = LOOP[0]; s.loopEnd = LOOP[1]; s.connect(g); g.connect(main); s.start(); drawAt = ctx.currentTime; draw = { s, g }; }).catch(() => {});
    open = get('enter-open').catch(() => null);
  }
  const heard = () => !!ctx && ctx.state === 'running';
  function land() { // the last chord comes in on the next half beat, so it never stumbles over the harp
    if (landed) return; landed = true; if (!ctx || muted) return; const c = ctx, now = c.currentTime, at = heard() && draw ? drawAt + Math.ceil((now - drawAt + 0.02) / HALF) * HALF : now;
    if (draw) { draw.g.gain.setValueAtTime(1, at); draw.g.gain.setTargetAtTime(0, at + 0.15, 0.28); draw.s.stop(at + 2.2); }
    open && open.then((b) => { if (!b || c.state === 'closed') return; const s = c.createBufferSource(); s.buffer = b; s.connect(main); const n = c.currentTime; s.start(Math.max(at, n), n > at ? Math.min(0.4, n - at) : 0); });
    setTimeout(() => { if (c.state !== 'closed') c.close(); ctx = null; }, 11000);
  }
  function wake() { sound(); if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().then(label, () => {}); label(); }
  function mute(v) { muted = v; write(KEY, v ? 'off' : 'on'); if (v) { if (ctx) ctx.suspend(); } else wake(); label(); }
  // afterwards the city keeps its own quiet sound (birds, a breeze, your steps) unless it was switched off
  function ambience() {
    if (muted || read(KEY) === 'off') return; const go = () => { const c = window.__city && window.__city.sound; if (c && c.ready() && !c.on() && read(KEY) !== 'off') c.set(true, false); };
    let n = 0; const wait = setInterval(() => { const c = window.__city && window.__city.sound; if (++n > 60 || (c && c.on())) return clearInterval(wait); if (c && c.ready()) { clearInterval(wait); if (heard() || touched) go(); else addEventListener('pointerup', go, { once: true, capture: true }); } }, 500);
  }

  // ---------- words ----------
  function label() {
    if (gone) return; const silent = !muted && !heard(); ear.setAttribute('aria-pressed', String(!muted)); ear.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); ear.classList.toggle('off', muted || silent);
    const text = opened || finished ? '' : ready ? 'Enter the city' : silent && performance.now() - t0 > 900 ? 'Tap for sound' : ''; if (pill.textContent !== text && text) pill.textContent = text; pill.classList.toggle('in', !!text);
  }
  ear.onclick = (e) => { e.stopPropagation(); if (!muted && !heard()) { touched = true; wake(); } else mute(!muted); };
  root.addEventListener('click', () => { touched = true; if (opened) return; if (!muted && !heard()) wake(); if (ready) finish(true); });

  // ---------- the drawing ----------
  let pen = null;
  const size = () => ({ w: innerWidth, h: canvas.clientHeight || innerHeight });
  function told(k, v) { if (k === 'start') window.__cityLoad && window.__cityLoad(); else if (k === 'open') begin(); else if (k === 'done') end(); else if (k === 'fail') plain(v); }
  function plain(why) { if (pen && pen.plain) return; console.warn('city entrance: plain picture', why); const im = new Image(); im.alt = ''; im.className = 'ce-plain'; im.src = base + (innerWidth / innerHeight < 0.62 ? 'tall' : 'wide') + (night ? '-night' : '-day') + '.webp?v=1'; root.prepend(im); canvas.hidden = true; const was = pen; pen = { plain: true, send(m) { if (m.finish) { begin(); setTimeout(end, 900); } } }; if (was && was.send) was.send({ stop: true }); if (finished) pen.send({ finish: true }); }
  const first = { ...size(), dpr: Math.min(devicePixelRatio || 1, 2), base, night, still }, module = new URL('surface-city-enter-draw.mjs?v=1', here).href;
  try {
    if (!canvas.transferControlToOffscreen || typeof Worker === 'undefined') throw new Error('no worker');
    const w = new Worker(module, { type: 'module' }), off = canvas.transferControlToOffscreen(); w.onmessage = (e) => told(e.data.k, e.data.v); w.onerror = (e) => plain(e.message || 'worker'); w.postMessage({ ...first, canvas: off }, [off]); pen = { send: (m) => w.postMessage(m), end: () => setTimeout(() => w.terminate(), 400) };
  } catch (x) {
    canvas.style.opacity = '.999'; // its own layer: Chrome otherwise cuts the strip that the tab bar covers from the wrong side
    const queue = []; pen = { send: (m) => queue.push(m) }; const mine = pen;
    import(module).then((m) => { const d = m.createDraw(canvas, first, told); if (pen === mine) { pen = { send: (q) => (q.stop ? d.stop() : d.set(q)) }; queue.forEach(pen.send); } }).catch((e) => plain(String(e)));
  }
  const resized = () => { if (!gone) pen.send(size()); }; addEventListener('resize', resized);

  // ---------- how far the city is ----------
  window.__cityHold = true; // nobody sees the 3D city yet: the page and the graphics card stay free for loading it
  let townAt = 0, calm = 0, lastFrame = 0, checking = false;
  function frames(now) { // the town has to be drawn a few times before it is shown: the first pictures are slow, the drawing covers them
    if (gone || ready) return; const c = window.__city; if (c && c.redraw) c.redraw(); calm = lastFrame && now - lastFrame < 90 ? calm + 1 : 0; lastFrame = now; if (calm >= 4 || performance.now() - townAt > 2200) { set(); return; } requestAnimationFrame(frames);
  }
  function set() { if (ready) return; ready = true; label(); if (heard() || muted || touched || still) finish(false); else setTimeout(() => finish(false), 3200); }
  function finish(hurry) { if (finished) { if (hurry) pen.send({ hurry: true }); return; } finished = true; label(); pen.send({ finish: true, hurry, progress: 1 }); }
  const poll = setInterval(() => {
    const c = window.__city, now = performance.now(); if (gone) return clearInterval(poll);
    const files = performance.getEntriesByType('resource').filter((e) => /city3d|\/gallery\//.test(e.name) && e.responseEnd).length;
    pen.send({ progress: Math.min(0.95, 0.05 + 0.4 * Math.min(1, files / 36) + (c ? 0.15 : 0) + (c && c.galleryReady() ? 0.1 : 0) + (c && c.townReady() ? 0.2 : 0)) });
    if (now - t0 > 900) label(); if (ready) return;
    if (c && !checking) { const done = c.plain || (c.townReady() && c.galleryReady()); if (done && !townAt) townAt = now; if ((townAt && (c.plain || window.__cityPeople || now - townAt > 2200)) || now - t0 > 25000) { checking = {}; const go = () => { if (!checking.on) { checking.on = true; window.__cityHold = false; townAt = performance.now(); requestAnimationFrame(frames); } }; checking.on = false; setTimeout(go, 6000); Promise.resolve(c.warm && c.warm()).then(go, go); } }
    if (!c && now - t0 > 45000) { clearInterval(poll); end(); } // the city did not come: never stand in the way
  }, 150);

  function begin() { if (opened) return; opened = true; window.__cityHold = false; label(); land(); root.classList.add('open'); try { window.__city && window.__city.enter && window.__city.enter(); } catch (e) { console.warn(e); } ambience(); }
  function end() { if (gone) return; gone = true; window.__cityHold = false; clearInterval(poll); removeEventListener('resize', resized); if (!opened) { opened = true; if (window.__city && window.__city.enter) window.__city.enter(); } root.classList.add('gone'); if (pen.end) pen.end(); setTimeout(() => root.remove(), 700); }
  window.__cityEnter = { state: () => ({ ready, finished, opened, gone, muted, heard: heard(), audio: ctx && ctx.state, drawing: !!draw, plain: !!pen.plain, landed }) };
  sound(); label();
})();

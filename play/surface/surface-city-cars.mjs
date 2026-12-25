// Drivers who want their car painted, and the painted cars that drive through the town: yours, and those of the artists who are here now.
import { JOBS, inspect, nextJob, wishes, jobOf } from './surface-garage-core.mjs?v=1';
import { makeCar, unpack } from './surface-garage.mjs?v=1';
import { createCars } from './surface-garage-mesh.mjs?v=2';
import { drive, pose, aside, S0, LENGTH, wrap, KERB, ahead } from './surface-city-cars-core.mjs?v=1';
import { soft } from './surface-city-paint.mjs?v=7';
const STAND = { x: KERB.x + 3.5, z: KERB.z + 0.35 }, PEERS = 5, LOOKS = { tomas: 0.62, aiko: 0.18, rosa: 0.83 };
const CSS = `
.car-talk{background:#a74726!important;border-color:#ffd9a0!important;color:#fff8e8!important;font:700 16px system-ui!important}
.car-stop{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 120px);min-height:48px;padding:0 22px;border-radius:24px;border:0;background:#14554c;color:#fffaf0;font:600 15px system-ui;box-shadow:0 8px 24px #0005;cursor:pointer;white-space:nowrap}
body.car-ride .cp-joy,body.car-ride .mira-chip,body.car-ride .mu-into,body.car-ride .city-help{display:none!important}
.car-asks{list-style:none;margin:10px 0 14px;padding:0;display:grid;gap:6px;font:600 14px system-ui}.car-asks li::before{content:'✦';color:#c76a3d;margin-right:8px}
body.in-museum .car-talk,body.in-gallery .car-talk,body.city-painting .car-talk,body.riding .car-talk{display:none!important}`;
export function createTraffic(S) {
  const { THREE, group, camera, cam, me, ui, toast, track } = S, body = () => ui.querySelector('.city-card .city-card-body'), card = () => ui.querySelector('.city-card'), el = (t, c, x, to) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; if (to) to.append(e); return e; };
  const st = el('style', '', CSS, document.head); void st; const kit = createCars(THREE, { size: matchMedia('(max-width: 700px)').matches ? 1024 : 1536 }), root = new THREE.Group(); root.name = 'painted-cars'; group.add(root);
  const q = new URLSearchParams(location.search), drove = jobOf(q.get('drove')), paid = q.get('paid') === '1'; if (drove) { const u = new URL(location.href); u.searchParams.delete('drove'); u.searchParams.delete('paid'); history.replaceState(null, '', u); }
  const shade = document.createElement('canvas'); shade.width = shade.height = 64; { const g = shade.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(14,18,44,.8)'; g.fillRect(9, 14, 46, 36); } const shM = soft(THREE, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), false), shG = new THREE.PlaneGeometry(5.6, 2.9); shG.rotateX(-Math.PI / 2);
  const cars = []; let driver = null, talk = null, ride = null, stopB = null, moved = 0, waiting = 0, lx = me.x, lz = me.z, gone = false;
  function add(o, doc) { const m = kit.make(doc), sh = new THREE.Mesh(shG, shM); sh.position.set(-0.15, 0.03, 0); sh.renderOrder = 3; m.obj.add(sh); root.add(m.obj); const c = Object.assign({ v: 0, kerb: 0, state: 'drive', held: 0 }, o, { m }); cars.push(c); put(c); return c; }
  function put(c) { const p = c.p = pose(c, kerbBusy()); c.m.obj.position.set(p.x, 0.02, p.z); c.m.obj.rotation.y = p.h; }
  const kerbBusy = () => cars.some((c) => c.state === 'kerb'); function drop(c) { const i = cars.indexOf(c); if (i >= 0) { cars.splice(i, 1); c.m.free(); } }
  // a driver waits at the kerb beside a car of blank paper
  function wait(job, come) {
    const wip = (() => { try { const d = JSON.parse(localStorage.getItem('ps-surface-doc-' + localStorage.getItem('ps-garage-wip-' + job.id))); return d && d.tpl && d.tpl.car && d.tpl.car.job === job.id ? d : null; } catch (e) { return null; } })();
    const c = add({ job: job.id, mine: true, blank: true, s: come ? wrap(S0 - 60) : S0, state: come ? 'come' : 'kerb', kerb: come ? 0 : 1, v: come ? 6 : 0 }, wip || makeCar(job.id)); driver = { job, c, wip: !!wip, fig: null, tag: null }; if (!come) stand();
  }
  function stand() { const { job } = driver, fig = driver.fig = S.figure(LOOKS[job.id]); group.add(fig.obj); fig.pose(STAND.x, STAND.z, Math.PI, 0, 0, 0, false); driver.tag = S.tag('Paint my car · ' + job.coins + ' C'); driver.tag.position.set(STAND.x, 2.05, STAND.z); group.add(driver.tag); }
  function away() { if (!driver) return; if (driver.fig) { group.remove(driver.fig.obj); driver.fig.free(); } if (driver.tag) { group.remove(driver.tag); driver.tag.material.map.dispose(); driver.tag.material.dispose(); } driver = null; }
  { const s = inspect(localStorage).state; let k = 0; for (const j of JOBS) { const r = s.cars[j.id]; if (!r) continue; const d = unpack(r.car); if (!d) continue; const now = drove && drove.id === j.id; add({ job: j.id, mine: true, s: now ? S0 : wrap(S0 + 50 + 110 * k++), kerb: now ? 1 : 0, state: now ? 'kerb' : 'drive', v: now ? 0 : 5 }, d); }
    const n = nextJob(s); if (n && !(drove && s.cars[drove.id])) wait(n, false); }
  function openDriver() {
    if (!driver) return; const { job } = driver, b = body(); if (!b) return; b.replaceChildren(); el('small', '', job.name.toUpperCase() + ' · ' + job.role.toUpperCase(), b); el('h2', '', 'Paint my car?', b); el('p', '', job.ask, b); const ul = el('ul', 'car-asks', '', b); for (const w of wishes(job, { style: '', kit: null, own: 0 })) el('li', '', w.t, ul);
    const a = el('a', 'city-go', (driver.wip ? 'Go on painting · ' : 'Open the art garage · ') + job.coins + ' C →', b); a.href = new URL('./?car=' + job.id, import.meta.url).href; card().hidden = false; track('car-driver-' + job.id);
  }
  function openCar(c) {
    const b = body(), j = jobOf(c.job); if (!b) return; b.replaceChildren(); el('small', '', c.mine ? 'PAINTED BY YOU' : 'PAINTED BY ' + (c.by || 'AN ARTIST').toUpperCase(), b); el('h2', '', (j ? j.name + '’s' : 'A') + ' car', b); el('p', '', c.mine ? 'It drives through the town, and artists who are here now see it too.' : 'Another artist painted this car. They are in the city now.', b);
    el('button', 'city-go', 'Ride along →', b).onclick = () => { card().hidden = true; watch(c); }; if (c.mine) { const a = el('a', 'city-go quiet', 'Change it in the garage →', b); a.href = new URL('./?car=' + c.job, import.meta.url).href; } card().hidden = false; track('car-card');
  }
  // the view goes along with a car; a finger may still turn it
  function watch(c, secs = 0) { if (ride) leave(); S.stopGoal(); if (cam.follow) cam.follow.stop(); ride = { c, t: 0, until: secs, h: c.p.h, dt: 0 }; document.body.classList.add('car-ride'); stopB = el('button', 'car-stop', 'Back to my walk', ui); stopB.onclick = leave; S.wake(); track('car-ride'); }
  function leave() { if (!ride) return; ride = null; stopB.remove(); stopB = null; document.body.classList.remove('car-ride'); if (cam.follow) { cam.follow.set('behind'); cam.r = Math.min(cam.r, 12); cam.follow.start(); } S.wake(); }
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function along(dt) {
    const { c } = ride, T = cam.target, k = ride.t < 1.6 ? 1 - Math.exp(-dt * 3.4) : 1 - Math.exp(-dt * 12), ch = Math.cos(c.p.h), sh = -Math.sin(c.p.h), touch = S.touching(); ride.t += dt; T.x += (c.p.x + ch * 0.8 - T.x) * k; T.z += (c.p.z + sh * 0.8 - T.z) * k; T.y += (0.95 - T.y) * k; cam.theta += turn(c.p.h - ride.h); ride.h = c.p.h;
    if (!touch && ride.t < 2.4) { const want = c.p.h - Math.PI / 2 - 0.62, e = 1 - Math.exp(-dt * 2.6); cam.theta += turn(want - cam.theta) * e; cam.phi += (1.24 - cam.phi) * e; cam.r += ((innerWidth < innerHeight ? 10.5 : 8.5) - cam.r) * e; } S.applyCamera(); if (ride.until && ride.t > ride.until) leave();
  }
  // back from the garage: the driver gets in and drives off, in front of your eyes
  let show = drove && cars.find((c) => c.job === drove.id) ? { c: cars.find((c) => c.job === drove.id), t: -1 } : null;
  function premiere(dt) {
    if (document.getElementById('city-enter')) return; if (show.t < 0) { show.t = 0; watch(show.c, 0); toast(paid ? drove.name + ' pays you ' + drove.coins + ' C. Look at it go!' : 'Your car is back on the street'); if (S.sound() && paid) S.shot('coin', 0.6); }
    show.t += dt; if (show.t > 2.4) { show.c.state = 'drive'; if (S.sound()) S.shot('engine', 0.55); if (ride) ride.until = ride.t + 14; show = null; }
  }
  const box = new THREE.Box3(), v3 = new THREE.Vector3(), hitOf = (ray) => { let best = null, bd = 1e9; const test = (min, max, r) => { box.min.set(...min); box.max.set(...max); const h = ray.ray.intersectBox(box, v3); if (h) { const d = h.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = r; } } }; for (const c of cars) { const a = Math.abs(Math.cos(c.p.h)) * 2.5 + Math.abs(Math.sin(c.p.h)) * 1.15, b = Math.abs(Math.sin(c.p.h)) * 2.5 + Math.abs(Math.cos(c.p.h)) * 1.15; test([c.p.x - a, 0, c.p.z - b], [c.p.x + a, 1.6, c.p.z + b], c); } if (driver && driver.fig) test([STAND.x - 0.7, 0, STAND.z - 0.7], [STAND.x + 0.7, 2.6, STAND.z + 0.7], driver.c); return best; };
  return {
    tap(ray) { if (ride) return true; const c = hitOf(ray); if (!c) return false; if (c.blank) openDriver(); else openCar(c); return true; },
    // the car another artist here has painted; what arrives is checked by unpack
    peer(id, raw, by, kids) { const old = cars.find((c) => c.peer === id), t = performance.now(); if (old && t - old.since < 8000) return; if (!old && cars.filter((c) => c.peer).length >= PEERS) return; const d = unpack(kids && raw ? { ...raw, o: [] } : raw); if (!d) return; const s = old ? old.s : wrap(S0 + LENGTH * (0.35 + 0.4 * Math.random())); if (old) drop(old); add({ peer: id, by, job: d.tpl.car.job, s, v: 5, since: t }, d); S.wake(); },
    left(id) { const c = cars.find((q) => q.peer === id); if (c) { if (ride && ride.c === c) leave(); drop(c); } },
    mineToSend() { const s = inspect(localStorage).state, r = Object.values(s.cars).sort((a, b) => b.t - a.t)[0]; if (!r) return null; let car = r.car; if (JSON.stringify(car).length > 12000) { let n = 0; car = { ...car, o: (car.o || []).filter((x) => (n += JSON.stringify(x).length) < 9000), c: (car.c || []).slice(0, 80) }; } return car; },
    show(v) { root.visible = v; if (driver && driver.fig) { driver.fig.obj.visible = v; driver.tag.visible = v; } if (!v && talk) { talk.remove(); talk = null; } if (!v && ride) leave(); },
    riding: () => !!ride, state: () => ({ cars: cars.map((c) => ({ job: c.job, peer: c.peer, state: c.state, x: c.p.x, z: c.p.z, v: c.v, held: c.held })), driver: driver && driver.job.id, ride: !!ride }), watch: (i) => watch(cars[i]),
    frame(dt, now, awake, steered, crowd, painting) {
      kit.setNight(document.body.classList.contains('city-night') ? 1 : 0); if (show) premiere(dt); if (steered && ride && !show) leave(); let busy = !!ride; moved += Math.hypot(me.x - lx, me.z - lz); lx = me.x; lz = me.z;
      const things = [{ x: me.x, z: me.z, r: 0.45 }], bus = S.bus(); if (bus) things.push({ x: bus.x, z: bus.z, r: 1.3 }); for (const o of crowd) things.push({ x: o.x, z: o.z, r: 0.35 });
      const full = kerbBusy(); for (const c of cars) {
        const near = Math.hypot(c.p.x - camera.position.x, c.p.z - camera.position.z); c.m.obj.visible = near < 160 && !(painting && near < 7) && !(bus && Math.hypot(bus.x - c.p.x, bus.z - c.p.z) < 5.4);
        if (c.state !== 'kerb' && (awake || ride)) { const d = drive(c, dt, things, cars, full); if (d > 0) { c.m.roll(d); put(c); if (near < 160) busy = true; } if (c.state === 'kerb') { put(c); if (driver && driver.c === c && !driver.fig) { stand(); toast(driver.job.name + ' is looking for an artist'); } busy = true; } if (c.held > 2.5) { c.held = -9; if (S.sound() && near < 40) S.shot('horn', 0.35); } }
        const p = aside(c.p, me.x, me.z); if (p && !S.aboard()) { me.x = p[0]; me.z = p[1]; }
      }
      if (driver && driver.fig) { const far = Math.hypot(STAND.x - camera.position.x, STAND.z - camera.position.z), d = Math.hypot(me.x - STAND.x, me.z - STAND.z); driver.fig.obj.visible = far < 95 && far > 0.9; driver.tag.visible = far < 110 && !ride; if (driver.fig.obj.visible && awake) { const h = d < 14 ? Math.atan2(me.x - STAND.x, me.z - STAND.z) : Math.PI; driver.h = (driver.h ?? Math.PI) + turn(h - (driver.h ?? Math.PI)) * (1 - Math.exp(-dt * 5)); driver.fig.pose(STAND.x, STAND.z, driver.h, 0, 0, dt, d < 9); busy = true; }
        const by = d < 5.2 && moved > 1.5 && !ride && !S.aboard() && card() && card().hidden; if (by !== !!talk) { if (talk) { talk.remove(); talk = null; } else { talk = el('button', 'mu-into car-talk', 'Talk to ' + driver.job.name, ui); talk.onclick = () => { talk.remove(); talk = null; openDriver(); }; } } }
      // when a painted car has left the kerb, the next driver comes along
      if (!driver && !show && !full && !gone) { const clear = cars.every((c) => { const a = ahead(c.s, S0); return a > 70 && a < LENGTH - 18; }); waiting = clear ? waiting + dt : 0; if (waiting > 4) { const n = nextJob(inspect(localStorage).state); if (n) wait(n, true); else gone = true; waiting = 0; } }
      if (ride) along(dt); return busy;
    },
  };
}

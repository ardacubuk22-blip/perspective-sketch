// Perspective Sketch — Level 1 "Road to the Horizon"
// Find the horizon + vanishing point in a 3D scene, draw the road on paper,
// then the drawing becomes the 3D world (the road is built from the player's own lines).
import * as THREE from './vendor/three.module.min.js';

const $ = id => document.getElementById(id);
const EYE = 1.6;                        // camera height above the ground, metres
const glCanvas = $('gl'), paper = $('paper'), ink = $('ink');
const pctx = paper.getContext('2d'), ictx = ink.getContext('2d');
let W = 0, H = 0, DPR = 1, F = 1, CX = 0, CY = 0;   // viewport + focal length + principal point (css px)

/* ----------------------------------------------------------------- audio */
const Audio = (() => {
  let ac = null, master = null, noiseBuf = null, pencil = null, muted = false, wind = null;
  function init() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // pencil: band-passed noise whose level follows the stroke speed
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.7;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const g = ac.createGain(); g.gain.value = 0; src.connect(bp).connect(hp).connect(g).connect(master); src.start();
    pencil = g;
    // soft evening wind
    const ws = ac.createBufferSource(); ws.buffer = noiseBuf; ws.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const wg = ac.createGain(); wg.gain.value = 0; ws.connect(lp).connect(wg).connect(master); ws.start();
    wind = wg;
  }
  const now = () => ac.currentTime;
  function tone(freq, t0, dur, type = 'sine', vol = .18, attack = .005) {
    if (!ac) return; const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + .05);
  }
  return {
    init, resume() { init(); if (ac.state === 'suspended') ac.resume(); },
    setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .9, now(), .05); },
    get muted() { return muted; },
    pencil(level) { if (pencil) pencil.gain.setTargetAtTime(Math.min(.32, level), now(), .03); },
    wind(level) { if (wind) wind.gain.setTargetAtTime(level, now(), .8); },
    tick() { if (!ac) return; const t = now(); tone(1760, t, .09, 'sine', .14); tone(880, t, .12, 'triangle', .06); },
    snap() { if (!ac) return; const t = now(); tone(660, t, .16, 'triangle', .12); tone(990, t + .05, .22, 'sine', .1); },
    miss() { if (!ac) return; const t = now(); tone(220, t, .25, 'triangle', .1); },
    success() { if (!ac) return; const t = now(); [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, t + i * .09, .7, 'triangle', .12)); },
    star(i) { if (!ac) return; const t = now(); tone([784, 988, 1318.5][i] || 1318.5, t, .9, 'sine', .14); tone(([784, 988, 1318.5][i] || 1318.5) * 2, t, .5, 'sine', .04); },
    reveal() {
      if (!ac) return; const t = now();
      const out = ac.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.16, t + 2.2); out.gain.setTargetAtTime(0, t + 6, 1.6);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(3200, t + 3.5);
      lp.connect(out).connect(master);
      [130.8, 196, 261.6, 329.6, 392, 523.3].forEach((f, i) => {
        [-5, 5].forEach(det => { const o = ac.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + 11); });
      });
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, t + 1.2 + i * .22, 1.6, 'sine', .05, .02));
    }
  };
})();

/* ----------------------------------------------------------------- 3D world */
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .96;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const HORIZON_COL = new THREE.Color('#dbaeb0');
scene.fog = new THREE.Fog(HORIZON_COL, 95, 1550);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 5000);
camera.position.set(0, EYE, 0);

const sunDir = new THREE.Vector3(-0.32, 0.075, -1).normalize();

// sky dome: gradient + sun disc + glow
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sun: { value: sunDir } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
  fragmentShader: `varying vec3 vDir; uniform vec3 sun;
    void main(){
      float h = vDir.y;
      vec3 zen = vec3(0.075,0.19,0.32), mid = vec3(0.23,0.38,0.56), low = vec3(0.87,0.49,0.42), hor = vec3(0.94,0.69,0.49);
      vec3 c = mix(hor, low, smoothstep(0.0, 0.06, h));
      c = mix(c, mid, smoothstep(0.05, 0.25, h));
      c = mix(c, zen, smoothstep(0.22, 0.75, h));
      float s = max(dot(normalize(vDir), sun), 0.0);
      c += vec3(1.0,0.62,0.32) * pow(s, 9.0) * 0.24;          // wide warm glow
      c += vec3(1.0,0.82,0.55) * pow(s, 90.0) * 0.48;          // halo
      c = mix(c, vec3(1.0,0.96,0.84), smoothstep(0.9993, 0.9996, s));   // sun disc
      if (h < 0.0) c = mix(hor, vec3(0.86,0.6,0.45), clamp(-h*6.0,0.0,1.0));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`
}));
scene.add(sky);

scene.add(new THREE.HemisphereLight('#bad9f3', '#596c46', 1.65));
const sunLight = new THREE.DirectionalLight('#ffcc98', 2.65);
sunLight.position.copy(sunDir).multiplyScalar(300); sunLight.target.position.set(0, 0, -60);
sunLight.castShadow = true; const shadowSize = window.innerWidth < 768 ? 1024 : 2048; sunLight.shadow.mapSize.set(shadowSize, shadowSize);
Object.assign(sunLight.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 700 });
sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.6;
scene.add(sunLight, sunLight.target);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); if (repeat) t.repeat.set(...repeat); return t;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// fields: crop rows parallel to the road make the perspective sing
const fieldTex = canvasTex(1024, 1024, (g, w, h) => {
  const cols = ['#6a8758', '#9ca36b', '#5c815b', '#84966a', '#b0ab77', '#738d65', '#8f9a68'];
  let x = 0; while (x < w) { const fw = 90 + rnd() * 170; g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, 0, fw + 1, h);
    g.globalAlpha = .22; for (let r = x + 4; r < x + fw; r += 7) { g.fillStyle = rnd() > .5 ? '#3d3a1a' : '#e9d38a'; g.fillRect(r, 0, 2, h); } g.globalAlpha = 1;
    g.fillStyle = 'rgba(60,45,20,.35)'; g.fillRect(x, 0, 3, h); x += fw; }
  const img = g.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n * .6; } g.putImageData(img, 0, 0);
}, [14, 14]);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const asphaltTex = canvasTex(256, 1024, (g, w, h) => {
  g.fillStyle = '#535763'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 38; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0);
  g.globalAlpha = .08; for (let i = 0; i < 18; i++) { g.fillStyle = '#000'; g.fillRect(w * (.25 + Math.random() * .5), Math.random() * h, 6 + Math.random() * 20, 40 + Math.random() * 200); }
  g.globalAlpha = .12; g.fillStyle = '#1e1f22'; g.fillRect(w * .18, 0, w * .12, h); g.fillRect(w * .7, 0, w * .12, h);   // tyre tracks
}, [1, 60]);
const gravelTex = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#a29582'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `hsl(30,${15 + Math.random() * 20}%,${30 + Math.random() * 40}%)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [1, 120]);

const roadGroup = new THREE.Group(); scene.add(roadGroup);
const LEN = 2400, Z0 = 6;
const matWhite = new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: .6 });
const matYellow = new THREE.MeshStandardMaterial({ color: '#f2c04a', roughness: .6 });
const matWood = new THREE.MeshStandardMaterial({ color: '#4b3526', roughness: .9 });
function strip(x0, x1, y, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, LEN), mat); m.rotation.x = -Math.PI / 2;
  m.position.set((x0 + x1) / 2, y, Z0 - LEN / 2); m.receiveShadow = true; roadGroup.add(m); return m;
}
function buildRoad(L, R, C, poleX, poleZ0) {
  roadGroup.clear();
  strip(L - 1.4, L, .006, new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 1 }));
  strip(R, R + 1.4, .006, new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 1 }));
  strip(L, R, .012, new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: .92 }));
  strip(L + .15, L + .32, .02, matWhite); strip(R - .32, R - .15, .02, matWhite);
  // centre dashes: 3 m paint, 6 m gap
  const n = Math.floor(LEN / 9), dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, 3), matYellow, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(C, .022, Z0 - 2 - i * 9); o.rotation.x = -Math.PI / 2; o.updateMatrix(); dash.setMatrixAt(i, o.matrix); }
  roadGroup.add(dash);
  // telegraph poles + sagging wires
  const poles = 70, span = 42, tops = [];
  const pg = new THREE.CylinderGeometry(.13, .17, 9, 7), ag = new THREE.BoxGeometry(2.2, .14, .14);
  for (let i = 0; i < poles; i++) {
    const z = poleZ0 - i * span; const p = new THREE.Mesh(pg, matWood); p.position.set(poleX, 4.5, z); p.castShadow = true; roadGroup.add(p);
    const a = new THREE.Mesh(ag, matWood); a.position.set(poleX, 8.3, z); a.castShadow = true; roadGroup.add(a); tops.push(z);
  }
  const wm = new THREE.LineBasicMaterial({ color: '#2a2328', transparent: true, opacity: .85 });
  for (const dx of [-.95, 0, .95]) {
    const pts = []; for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k <= 10; k++) { const t = k / 10, z = tops[i] + (tops[i + 1] - tops[i]) * t; pts.push(new THREE.Vector3(poleX + dx, 8.38 - Math.sin(Math.PI * t) * .55, z)); }
    roadGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wm));
  }
}

// distant mountain ridges: aerial perspective through fog
function ridge(z, height, color, s) {
  const shape = new THREE.Shape(); const w = 5200; shape.moveTo(-w / 2, -40);
  for (let i = 0; i <= 160; i++) { const x = -w / 2 + w * i / 160, t = i / 160 * Math.PI * 2;
    const y = height * (.55 + .25 * Math.sin(t * 3 + s) + .14 * Math.sin(t * 7 + s * 2) + .06 * Math.sin(t * 17 + s * 3)); shape.lineTo(x, y); }
  shape.lineTo(w / 2, -40); const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, fog: true }));
  m.position.set(0, 0, z); scene.add(m);
}
ridge(-1450, 180, '#9289ae', 1.3); ridge(-1150, 145, '#7483a0', 2.6); ridge(-870, 95, '#596f85', 4.2); ridge(-640, 43, '#627c79', 5.4);

// trees: instanced, scattered in the fields, never on the road
// A sculpted, tiered evergreen silhouette rather than a single cone.
const treeGeo = new THREE.LatheGeometry([[0,1.3],[1.75,1.5],[1.12,2.7],[1.48,2.65],[.78,4.1],[1.02,4.0],[.41,5.3],[.57,5.2],[0,7]].map(([x,y])=>new THREE.Vector2(x,y)), 9);
const trunkGeo = new THREE.CylinderGeometry(.18, .24, 1.6, 6); trunkGeo.translate(0, .8, 0);
const roundGeo = new THREE.IcosahedronGeometry(2.4, 2); roundGeo.scale(1.13,.94,.96); roundGeo.translate(0, 3.8, 0);
const trees = { cone: new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ color: '#416a52', roughness: .9, flatShading: true }), 260),
  round: new THREE.InstancedMesh(roundGeo, new THREE.MeshStandardMaterial({ color: '#77915a', roughness: .9, flatShading: true }), 260),
  trunk: new THREE.InstancedMesh(trunkGeo, matWood, 520) };
Object.values(trees).forEach(t => { t.castShadow = true; scene.add(t); });
function placeTrees(L, R) {
  seed = 11; const o = new THREE.Object3D(); let ti = 0, ci = 0, ri = 0;
  for (let i = 0; i < 520; i++) {
    const side = rnd() > .5 ? 1 : -1, z = -10 - Math.pow(rnd(), 1.3) * 1100;
    const off = 5.5 + Math.pow(rnd(), 1.8) * 260, x = side > 0 ? R + off : L - off;
    if (Math.abs(x) < 4 && z > -40) continue;
    const size = .72 + rnd() * .95; o.position.set(x, 0, z); o.rotation.y = rnd() * 6; o.scale.setScalar(size); o.updateMatrix();
    const tint = new THREE.Color().setHSL(.19 + rnd() * .12, .12 + rnd() * .13, .77 + rnd() * .20);
    if (rnd() > .5 && ci < 260) { trees.cone.setMatrixAt(ci, o.matrix); trees.cone.setColorAt(ci++, tint); } else if (ri < 260) { trees.round.setMatrixAt(ri, o.matrix); trees.round.setColorAt(ri++, tint); } else continue;
    trees.trunk.setMatrixAt(ti++, o.matrix);
  }
  trees.cone.count = ci; trees.round.count = ri; trees.trunk.count = ti;
  Object.values(trees).forEach(t => { t.instanceMatrix.needsUpdate = true; if(t.instanceColor) t.instanceColor.needsUpdate = true; t.computeBoundingSphere(); });
}

// soft clouds
const cloudTex = canvasTex(512, 256, (g, w, h) => {
  for (let i = 0; i < 26; i++) { const x = w * (.15 + rnd() * .7), y = h * (.45 + rnd() * .25), r = 40 + rnd() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,214,190,.32)'); gr.addColorStop(1, 'rgba(255,214,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
cloudTex.wrapS = cloudTex.wrapT = THREE.ClampToEdgeWrapping;
for (const [x, y, z, s] of [[-500, 230, -1500, 900], [650, 300, -1700, 1100], [90, 420, -1900, 1300], [-1100, 380, -1650, 800]]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false }));
  m.position.set(x, y, z); scene.add(m);
}

/* ----------------------------------------------------------------- layout + projection */
let vpTarget = { x: .5, y: .46 };   // principal point as a fraction of the viewport (the true VP)
function layout() {
  DPR = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.6 : 2); W = window.innerWidth; H = window.innerHeight;
  renderer.setPixelRatio(DPR); renderer.setSize(W, H, false);
  for (const c of [paper, ink]) { c.width = W * DPR; c.height = H * DPR; }
  const aspect = W / H, vfov = aspect < 1 ? 74 : 52;
  camera.fov = vfov; camera.aspect = aspect; camera.updateProjectionMatrix();
  F = (H / 2) / Math.tan(THREE.MathUtils.degToRad(vfov / 2));
  CX = W * vpTarget.x; CY = H * vpTarget.y; applyShift();
}
function applyShift() {   // move the principal point (= vanishing point of the road, = horizon height) to (CX, CY)
  camera.updateProjectionMatrix(); const e = camera.projectionMatrix.elements;
  e[8] = 1 - 2 * CX / W; e[9] = 2 * CY / H - 1; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
// screen point -> ground X for a line through the VP (a road edge seen in one-point perspective)
const groundX = (u, v) => EYE * (u - CX) / (v - CY);
const groundZ = v => -EYE * F / (v - CY);
const screenOf = (x, y, z) => ({ u: CX + F * x / -z, v: CY - F * (y - EYE) / -z });

/* ----------------------------------------------------------------- 2D layers */
let paperGrain = null;
function makeGrain() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const img = g.createImageData(256, 256), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = 236 + Math.random() * 14; d[i] = n + 8; d[i + 1] = n + 3; d[i + 2] = n - 10; d[i + 3] = 255; }
  g.putImageData(img, 0, 0); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,120,80,${Math.random() * .05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 8 + Math.random() * 30); }
  paperGrain = c;
}
function drawPaper(holeR = 0) {
  pctx.setTransform(DPR, 0, 0, DPR, 0, 0); pctx.globalCompositeOperation = 'source-over'; pctx.clearRect(0, 0, W, H);
  pctx.fillStyle = pctx.createPattern(paperGrain, 'repeat'); pctx.fillRect(0, 0, W, H);
  const vg = pctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75);
  vg.addColorStop(0, 'rgba(120,90,50,0)'); vg.addColorStop(1, 'rgba(120,90,50,.16)'); pctx.fillStyle = vg; pctx.fillRect(0, 0, W, H);
  if (holeR > 0) {   // the paper burns away from the vanishing point
    pctx.globalCompositeOperation = 'destination-out';
    const g = pctx.createRadialGradient(CX, CY, holeR * .55, CX, CY, holeR); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    pctx.fillStyle = g; pctx.fillRect(0, 0, W, H); pctx.globalCompositeOperation = 'source-over';
  }
}
// pencil line with a little graphite texture
function pencilLine(g, pts, { w = 2.2, col = '28,32,44', a = .9, dash = null } = {}) {
  if (pts.length < 2) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  for (const [dw, da, off] of [[w, a, 0], [w * .55, a * .45, .7], [w * 1.6, a * .12, -.5]]) {
    g.strokeStyle = `rgba(${col},${da})`; g.lineWidth = dw; g.beginPath(); g.moveTo(pts[0].x + off, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x + off * (i % 2 ? 1 : -1), pts[i].y); g.stroke();
  }
  g.restore();
}
const lineTo = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n + (i && i < n ? (Math.random() - .5) * .6 : 0), y: a.y + (b.y - a.y) * i / n + (i && i < n ? (Math.random() - .5) * .6 : 0) }));

/* ----------------------------------------------------------------- HUD */
const ui = { prompt: $('prompt'), pnum: $('pnum'), t1: $('pt1'), t2: $('pt2'), btn: $('pbtn'), steps: $('steps'), toast: $('toast') };
const STEP_COUNT = 6;
function steps(i) { ui.steps.innerHTML = Array.from({ length: STEP_COUNT }, (_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join(''); }
function prompt(n, t1, t2, btn) {
  ui.pnum.textContent = n; ui.t1.textContent = t1; ui.t2.textContent = t2; ui.prompt.classList.remove('hide');
  if (btn) { ui.btn.hidden = false; ui.btn.textContent = btn.label; ui.btn.disabled = !!btn.disabled; ui.btn.onclick = btn.onClick; } else { ui.btn.hidden = true; ui.btn.onclick = null; }
}
let toastT = 0; function toast(msg) { ui.toast.textContent = msg; ui.toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => ui.toast.classList.remove('show'), 1700); }
$('mute').onclick = () => { Audio.resume(); Audio.setMuted(!Audio.muted); $('wave').style.display = Audio.muted ? 'none' : ''; $('mute').setAttribute('aria-label', Audio.muted ? 'Sound off' : 'Sound on'); };

/* ----------------------------------------------------------------- game state */
const S = { stage: 'title', horizonY: null, vp: null, lines: [], pole: null, errH: 0, errV: 0, angleErr: [], camZ: 0, reveal: 0 };
let pointer = null;           // active drag
const DEFAULT = { L: -3.6, R: 3.6, C: 0, poleX: 7.2, poleZ: -14 };

function resetWorld() { buildRoad(DEFAULT.L, DEFAULT.R, DEFAULT.C, DEFAULT.poleX, DEFAULT.poleZ); placeTrees(DEFAULT.L, DEFAULT.R); camera.position.set(0, EYE, 0); }

function redrawInk() {
  ictx.setTransform(DPR, 0, 0, DPR, 0, 0); ictx.clearRect(0, 0, W, H);
  const onPaper = ['draw', 'pole', 'poles', 'reveal'].includes(S.stage);
  const col = onPaper ? '28,32,44' : '255,255,255';
  if (S.stage === 'find' || S.stage === 'findvp' || S.stage === 'findcheck') {
    const y = S.horizonY ?? H * .78;
    ictx.save(); ictx.shadowColor = 'rgba(0,0,0,.45)'; ictx.shadowBlur = 8;
    ictx.strokeStyle = 'rgba(255,255,255,.95)'; ictx.lineWidth = 2.5; ictx.setLineDash([12, 8]); ictx.beginPath(); ictx.moveTo(0, y); ictx.lineTo(W, y); ictx.stroke();
    ictx.setLineDash([]); if (S.stage === 'find') { ictx.fillStyle = '#ffc65c'; ictx.beginPath(); ictx.arc(W - 34, y, 19, 0, 7); ictx.fill();
    ictx.fillStyle = '#2a1a0c'; ictx.font = '700 16px "Bricolage Grotesque"'; ictx.textAlign = 'center'; ictx.fillText('↕', W - 34, y + 6); } ictx.restore();
    if (S.vp) ring(S.vp.x, S.vp.y, '#ffc65c');
    if (S.stage === 'findcheck') { ictx.save(); ictx.strokeStyle = '#7ef0aa'; ictx.lineWidth = 2; ictx.beginPath(); ictx.moveTo(0, CY); ictx.lineTo(W, CY); ictx.stroke();
      // Project actual ground-parallel road edges, not arbitrary screen diagonals.
      const sceneEdges = [DEFAULT.L, DEFAULT.R]; ictx.strokeStyle = '#ffc65c'; ictx.lineWidth = 2.5; ictx.setLineDash([8,6]);
      for (const x of sceneEdges) { const z=groundZ(H); const p=screenOf(x,0,z); ictx.beginPath(); ictx.moveTo(p.u,H); ictx.lineTo(CX,CY); ictx.stroke(); }
      ictx.restore(); ring(CX, CY, '#7ef0aa'); }
    return;
  }
  if (!onPaper) return;
  ictx.globalAlpha = S.stage === 'reveal' ? Math.max(0, 1 - Math.max(0, S.reveal - 2.6) / 2.4) : 1;
  // horizon + vanishing point
  pencilLine(ictx, lineTo({ x: 0, y: CY }, { x: W, y: CY }, 40), { w: 1.5, a: .65, col });
  ictx.save(); ictx.fillStyle = `rgba(${col},.85)`; ictx.beginPath(); ictx.arc(CX, CY, 4, 0, 7); ictx.fill();
  ictx.font = '600 12px "Instrument Sans"'; ictx.fillStyle = 'rgba(28,32,44,.55)'; ictx.fillText('horizon', 14, CY - 8); ictx.fillText('VP', CX + 8, CY - 8); ictx.restore();
  // ghost guide for the current line
  const g = ghostFor(S.lines.length);
  if (g && S.stage === 'draw') { pencilLine(ictx, lineTo(g.a, g.b, 30), { w: 2, a: .22, col: '255,138,76', dash: [6, 9] }); }
  for (const l of S.lines) pencilLine(ictx, l.pts, { w: l.kind === 'center' ? 2 : 2.4, col, dash: l.kind === 'center' ? [16, 12] : null });
  if (S.pole) for (const p of S.pole.drawn) pencilLine(ictx, p, { w: 1.8, col });
  if (pointer && pointer.pts && pointer.pts.length > 1) pencilLine(ictx, pointer.pts, { w: 2.4, col });
  ictx.globalAlpha = 1;
}
function ring(x, y, c) { ictx.save(); ictx.strokeStyle = c; ictx.lineWidth = 3; ictx.shadowColor = 'rgba(0,0,0,.4)'; ictx.shadowBlur = 6; ictx.beginPath(); ictx.arc(x, y, 14, 0, 7); ictx.stroke(); ictx.beginPath(); ictx.arc(x, y, 3, 0, 7); ictx.fillStyle = c; ictx.fill(); ictx.restore(); }
function ghostFor(i) {   // where each line should roughly go: a dotted hint, not a rail
  const yb = H - 40;
  if (i === 0) return { a: { x: CX - (yb - CY) * 1.05, y: yb }, b: { x: CX, y: CY }, kind: 'left' };
  if (i === 1) return { a: { x: CX + (yb - CY) * 1.05, y: yb }, b: { x: CX, y: CY }, kind: 'right' };
  if (i === 2) return { a: { x: CX, y: yb }, b: { x: CX, y: CY }, kind: 'center' };
  return null;
}

/* ----------------------------------------------------------------- stages */
function startFind() {
  S.stage = 'find'; S.horizonY = H * .32; S.vp = null; S.lines = []; S.pole = null; S.angleErr = [];
  paper.style.opacity = 0; document.body.classList.remove('paperui'); resetWorld(); Audio.wind(.05);
  steps(0); prompt(1, 'Drag the line to the horizon', 'The horizon is your eye level. Follow the road edges into the distance.', { label: 'Lock', onClick: lockHorizon });
  redrawInk();
}
function lockHorizon() {
  S.stage = 'findvp'; Audio.snap(); steps(1);
  prompt(2, 'Tap where the road disappears', 'Follow both edges of the road until they meet. That point is the vanishing point.');
  redrawInk();
}
function checkFind() {
  S.stage = 'findcheck'; S.errH = Math.abs(S.horizonY - CY) / H; S.errV = Math.hypot(S.vp.x - CX, S.vp.y - CY) / Math.min(W, H);
  const good = S.errV < .06 && S.errH < .04; good ? Audio.success() : Audio.miss();
  toast(good ? 'Spot on!' : S.errV < .12 ? 'Close — here is the exact point' : 'Here is where it really is');
  prompt(3, good ? 'You found it.' : 'Look: the edges meet here.', 'Green marks eye level. Gold guides show how parallel road edges meet at one vanishing point.', { label: 'Draw it', onClick: startDraw });
  redrawInk();
}
function startDraw() {
  S.stage = 'draw'; Audio.snap(); document.body.classList.add('paperui'); drawPaper(); paper.style.opacity = 1; steps(3);
  promptForLine(); redrawInk();
}
function promptForLine() {
  const i = S.lines.length;
  if (i === 0) prompt(4, 'Draw the left edge of the road', 'Start near the bottom-left and pull your line up toward the vanishing point.');
  else if (i === 1) prompt(5, 'Now the right edge', 'Start at the bottom-right. Both edges meet at the same point.');
  else if (i === 2) prompt(6, 'Draw the centre line', 'From the bottom of the road straight to the vanishing point.');
  else { steps(4); prompt(7, 'Tap beside the road to plant a pole', 'Tap on the ground to the right of the road. Watch what perspective does.'); S.stage = 'pole'; }
}
function finishLine(p) {
  const pts = p.pts; const a = pts[0], b = pts.at(-1);
  if (Math.hypot(b.x - a.x, b.y - a.y) < 60 || b.y > a.y - 30 || a.y < CY + 40) { Audio.miss(); toast('Pull the line up toward the vanishing point'); return; }
  const kind = ['left', 'right', 'center'][S.lines.length];
  // accuracy = angle between where you drew and where the line truly goes (start -> VP)
  const ang = d => Math.atan2(d.y, d.x), want = ang({ x: CX - a.x, y: CY - a.y }), got = ang({ x: b.x - a.x, y: b.y - a.y });
  const err = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(Math.sin(got - want), Math.cos(got - want))));
  // turn the line into ground X, keep the road sensible, then snap the drawing to the true direction
  let X = groundX(a.x, a.y);
  if (kind === 'left') X = THREE.MathUtils.clamp(X, -9, -1.6);
  if (kind === 'right') X = THREE.MathUtils.clamp(X, S.lines[0].X + 3.2, S.lines[0].X + 16);
  if (kind === 'center') X = THREE.MathUtils.clamp(X, S.lines[0].X + .8, S.lines[1].X - .8);
  const yb = H + 4, start = { x: CX + X * (yb - CY) / EYE, y: yb };
  S.angleErr.push(err); S.lines.push({ kind, X, pts: lineTo(start, { x: CX, y: CY }, 36) });
  Audio.snap(); toast(err < 4 ? 'Perfect line' : err < 9 ? 'Nice — straightened to the vanishing point' : 'Assist straightened it to the vanishing point');
  steps(3 + (S.lines.length >= 3 ? 1 : 0)); promptForLine(); redrawInk();
}
function plantPole(x, y) {
  const L = S.lines[0].X, R = S.lines[1].X;
  if (y < CY + 25) { toast('Tap on the ground, below the horizon'); Audio.miss(); return; }
  let X = groundX(x, y), Z = groundZ(y);
  if (X < R + 1.5) X = R + 2.5;
  Z = THREE.MathUtils.clamp(Z, -60, -6);
  S.stage = 'poles'; S.pole = { X, Z, drawn: [] }; prompt(7, 'Every pole shrinks toward the same point', 'Same height in the world — smaller and smaller on paper. That is perspective.');
  // draw the poles one by one, then the wire to the vanishing point
  const span = 42, tops = [];
  let k = 0;
  const step = () => {
    if (S.stage !== 'poles') return;
    const z = Z - k * span; const b = screenOf(X, 0, z), t = screenOf(X, 9, z);
    if (t.v > CY - 2 || k > 9 || Math.abs(b.v - t.v) < 4) { // wire through all tops, to the VP
      const first = tops[0]; S.pole.drawn.push(lineTo(first, { x: CX, y: CY }, 40)); Audio.success(); redrawInk(); setTimeout(startReveal, 900); return;
    }
    S.pole.drawn.push(lineTo({ x: b.u, y: b.v }, { x: t.u, y: t.v }, 10));
    const arm = screenOf(X - 1.1, 8.3, z), arm2 = screenOf(X + 1.1, 8.3, z); S.pole.drawn.push(lineTo({ x: arm.u, y: arm.v }, { x: arm2.u, y: arm2.v }, 6));
    tops.push({ x: t.u, y: t.v }); Audio.tick(); redrawInk(); k++; setTimeout(step, Math.max(110, 340 - k * 30));
  };
  step();
}
function startReveal() {
  S.stage = 'reveal'; S.reveal = 0; steps(5); ui.prompt.classList.add('hide');
  const [l, r, c] = S.lines; buildRoad(l.X, r.X, c.X, S.pole.X, S.pole.Z); placeTrees(l.X, r.X);
  camera.position.set(0, EYE, 0); Audio.reveal(); Audio.wind(.07);
  const t0 = performance.now(); const R = Math.hypot(Math.max(CX, W - CX), Math.max(CY, H - CY)) * 1.25;
  const tick = () => {
    if (S.stage !== 'reveal') return; S.reveal = (performance.now() - t0) / 1000; const t = S.reveal;
    const k = THREE.MathUtils.smoothstep(t, .5, 3.2); drawPaper(k * R); paper.style.opacity = t > 3.3 ? 0 : 1;
    if (t > 3.2) document.body.classList.remove('paperui');
    camera.position.z = -Math.max(0, t - 2.4) * Math.min(1, (t - 2.4) / 2) * 3.2;   // drive slowly down YOUR road
    redrawInk(); if (t < 7) requestAnimationFrame(tick); else showResult();
  };
  requestAnimationFrame(tick);
}
function showResult() {
  S.stage = 'result';
  const hPct = Math.max(0, Math.round(100 - S.errH * 100 * 6)), vPct = Math.max(0, Math.round(100 - S.errV * 100 * 4));
  const meanAng = S.angleErr.reduce((a, b) => a + b, 0) / Math.max(1, S.angleErr.length), lPct = Math.max(0, Math.round(100 - meanAng * 3));
  const stars = (hPct >= 90 && vPct >= 85 && lPct >= 80) ? 3 : (hPct >= 75 && vPct >= 65) ? 2 : 1;
  $('s1').textContent = hPct + '%'; $('s2').textContent = vPct + '%'; $('s3').textContent = lPct + '%';
  $('rtitle').textContent = ['', 'Your road is real.', 'Great eye!', 'Master of the horizon!'][stars];
  const star = on => `<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z" fill="${on ? '#ffc65c' : 'rgba(255,255,255,.18)'}" stroke="${on ? '#ff8a4c' : 'none'}" stroke-width="1"/></svg>`;
  $('stars').innerHTML = [0, 1, 2].map(i => star(i < stars)).join('');
  $('result').classList.remove('hide');
  [...$('stars').children].forEach((s, i) => setTimeout(() => { s.classList.add('in'); if (i < stars) Audio.star(i); }, 450 + i * 380));
  try { window.psOnce?.('lesson-done/play/'); localStorage.setItem('ps-play-l1', JSON.stringify({ stars, at: Date.now() })); } catch (_) {}
}

/* ----------------------------------------------------------------- input */
ink.style.pointerEvents = 'auto';
const pos = e => ({ x: e.clientX, y: e.clientY });
ink.addEventListener('pointerdown', e => {
  Audio.resume(); const p = pos(e);
  if (S.stage === 'find') { pointer = { kind: 'h', dy: (S.horizonY ?? 0) - p.y }; if (Math.abs(pointer.dy) > 70) { S.horizonY = p.y; pointer.dy = 0; } ink.setPointerCapture(e.pointerId); redrawInk(); }
  else if (S.stage === 'findvp') { S.vp = p; Audio.tick(); redrawInk(); setTimeout(checkFind, 350); }
  else if (S.stage === 'draw') { pointer = { kind: 'line', pts: [p], last: p, t: performance.now() }; ink.setPointerCapture(e.pointerId); }
  else if (S.stage === 'pole') plantPole(p.x, p.y);
});
ink.addEventListener('pointermove', e => {
  if (!pointer) return; const p = pos(e);
  if (pointer.kind === 'h') { S.horizonY = THREE.MathUtils.clamp(p.y + pointer.dy, 60, H - 60); redrawInk(); }
  else { const now = performance.now(), d = Math.hypot(p.x - pointer.last.x, p.y - pointer.last.y), v = d / Math.max(8, now - pointer.t);
    pointer.pts.push(p); pointer.last = p; pointer.t = now; Audio.pencil(.04 + v * .22); redrawInk(); }
});
const end = () => { if (!pointer) return; const p = pointer; pointer = null; Audio.pencil(0);
  if (p.kind === 'line') finishLine(p); redrawInk(); };
ink.addEventListener('pointerup', end); ink.addEventListener('pointercancel', () => { pointer = null; Audio.pencil(0); redrawInk(); });

$('start').onclick = () => { window.psOnce?.('lesson-start/play/'); Audio.resume(); Audio.tick(); $('title').classList.add('hide'); startFind(); };
$('again').onclick = () => { $('result').classList.add('hide'); startFind(); };

/* ----------------------------------------------------------------- loop */
let lastW = 0, lastH = 0;
function frame(t) {
  if (window.innerWidth !== lastW || window.innerHeight !== lastH) {
    const oldW = W, oldH = H; lastW = window.innerWidth; lastH = window.innerHeight; layout();
    if (oldH && S.horizonY !== null) S.horizonY *= H / oldH;
    if (oldW && oldH && S.vp) { S.vp.x *= W / oldW; S.vp.y *= H / oldH; }
    if (S.stage === 'draw' || S.stage === 'pole') { S.lines = []; S.pole = null; S.stage = 'draw'; drawPaper(); promptForLine(); }
    redrawInk();
  }
  if (S.stage === 'title' || S.stage === 'find' || S.stage === 'findvp' || S.stage === 'findcheck') camera.position.x = 0;
  applyShift(); renderer.render(scene, camera); requestAnimationFrame(frame);
}
makeGrain(); resetWorld(); layout(); requestAnimationFrame(frame);
window.__ps = { S, get cal() { return { W, H, CX, CY, F }; } };   // test hook

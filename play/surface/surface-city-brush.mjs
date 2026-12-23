// Paint the town: your figure takes a brush, a roller, a pencil, a spray can, a bucket or an eraser and colours the streets and the trees.
// It also takes the walls of the houses. The paint lies in the street and the wall itself, so light, shadow and ink fall on it.
// It is kept on this device; an artist with an account may share it, and then everyone in the city sees it.
import { street, toScene } from './surface-city-paint.mjs?v=4';
import { KINDS, PIECES, WIDTH, COLORS, MAX_POINTS, AREA, CROWN, WALL, rgb, spacing, inArea, clean, points, hitTree, hitWall, house, sheets, tiles, dab, whole } from './surface-city-brush-core.mjs?v=2';
import { paints, session, logIn, signUp } from './surface-city-cloud.mjs';
const KEY = 'ps-city-paint-v1', HALF = 22;
const ic = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TOOLS = [
  ['look', 'Look', '<path d="M2.5 12S6 5.5 12 5.5 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>'],
  ['brush', 'Brush', '<path d="M20.500 3.500 11 13"/><path d="M20.500 3.500c.9.9-5.500 8.700-7.700 10.900l-3.200-3.200C11.800 9 19.600 2.600 20.500 3.500z"/><path d="M9.300 12.300c-2.800-.4-4.300 1.300-4.600 3.400-.2 1.700-.9 2.700-2.200 3.400 3.300 1.700 9.300 1.200 9.700-3.800"/>'],
  ['roller', 'Roller', '<rect x="3" y="3.500" width="15" height="5.500" rx="1.500"/><path d="M18 6.200h2.500V12H12v3"/><rect x="10.500" y="15" width="3" height="6" rx="1"/>'],
  ['pencil', 'Pencil', '<path d="m4 20 1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.500a2.100 2.100 0 0 1 0 3L8.500 19z"/><path d="m14.500 6 3.500 3.500"/>'],
  ['spray', 'Spray', '<rect x="8" y="9" width="8" height="12" rx="1.800"/><path d="M10 9V6h4v3"/><path d="M5.500 4h.01M3 6h.01M5.500 8h.01M3 2.500h.01M3 9.500h.01"/>'],
  ['bucket', 'Bucket', '<path d="M4.500 9.500 12 2.800l8 8-7.300 7.300a2 2 0 0 1-2.800 0l-5.400-5.400a2.200 2.200 0 0 1 0-3.200z"/><path d="M4.300 11h15.500"/><path d="M20.500 15.500s1.500 2 1.500 3.200a1.500 1.500 0 0 1-3 0c0-1.200 1.500-3.200 1.500-3.200z"/>'],
  ['eraser', 'Eraser', '<path d="m4 15.500 9.800-9.800a2 2 0 0 1 2.800 0l3.700 3.700a2 2 0 0 1 0 2.800L13 19.500H8z"/><path d="m9 10.500 6.500 6.500"/><path d="M13 19.500h8"/>'],
];
const CSS = `
.cb-tray{position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 76px);max-width:520px;margin:auto;background:#fffaf0f2;border:1px solid #d9d2be;border-radius:22px;padding:8px;box-shadow:0 10px 30px #17483e33;color:#17483e;font:600 12px system-ui;touch-action:manipulation}
.cb-row{display:flex;align-items:center;gap:2px}.cb-row:first-child button{padding:0 6px}.cb-tray [data-a=trail]{white-space:nowrap;font-size:11.5px}.cb-row+.cb-row{margin-top:6px}
.cb-tray button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;border-radius:14px;min-height:40px;padding:0 8px}
.cb-tools{justify-content:space-between}.cb-tools button{flex:1;min-width:0;padding:5px 0 4px;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10.5px}
.cb-tray button[aria-pressed=true]{background:#14554c;color:#fffaf0}
.cb-tray button:focus-visible{outline:3px solid #a65b22;outline-offset:1px}
.cb-cols{overflow-x:auto;scrollbar-width:none;gap:7px;padding:3px 2px}.cb-cols::-webkit-scrollbar{display:none}
.cb-cols button,.cb-cols label{flex:0 0 34px;width:34px;height:34px;min-height:34px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #17483e38}
.cb-cols button[aria-pressed=true]{background:var(--c);box-shadow:0 0 0 3px #14554c}
.cb-cols label{position:relative;overflow:hidden;background:conic-gradient(#e4572e,#f7d95c,#7fb069,#4fa3c7,#7b5ea7,#e58fb0,#e4572e);cursor:pointer}.cb-cols input{position:absolute;inset:-8px;opacity:0;width:60px;height:60px;cursor:pointer}
.cb-size{display:flex}.cb-size button{width:34px;padding:0!important;display:grid;place-items:center}.cb-size i{display:block;border-radius:50%;background:currentColor}
.cb-gap{flex:1}.cb-done{background:#14554c!important;color:#fffaf0!important;padding:0 13px!important}
body.city-painting .cp-side>:not(.cp-view),body.city-painting .cp-log,body.city-painting .city-help,body.city-painting .city-views,body.city-painting .city-card,body.city-painting .cp-pill,body.city-painting .city-count{display:none!important}
body.city-painting .cp-joy{bottom:calc(env(safe-area-inset-bottom) + 258px);width:92px;height:92px}
body.city-painting .cp-side{bottom:calc(env(safe-area-inset-bottom) + 258px);display:flex!important}
body.in-gallery .cb-tray{display:none}
.cb-share{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 86px);max-width:420px;margin:auto;background:#fffaf0;border:1px solid #d9d2be;border-radius:22px;padding:18px;box-shadow:0 14px 40px #17483e45;color:#17483e;font:14px/1.45 system-ui;z-index:5;max-height:70vh;overflow:auto}
.cb-share h2{margin:0 0 6px;font:600 20px Georgia,serif}.cb-share p{margin:0 0 10px}.cb-share label{display:block;font-weight:600;font-size:13px;margin-bottom:9px}.cb-share input:not([type=checkbox]){display:block;width:100%;box-sizing:border-box;margin-top:4px;min-height:44px;border:1px solid #c9c0aa;border-radius:12px;padding:0 12px;font:16px system-ui;background:#fff;color:#17483e}.cb-share .cb-ok{font-weight:500}.cb-share .cb-ok input{width:20px;height:20px;vertical-align:-5px}
.cb-acts{display:flex;flex-wrap:wrap;gap:8px}.cb-acts button{border:1px solid #c9c0aa;background:#fff;color:#17483e;border-radius:22px;min-height:44px;padding:0 16px!important;font:600 14px system-ui;cursor:pointer}.cb-msg{min-height:1.2em;color:#a03d22}
@media (max-height:620px){.cb-tools button span{display:none}}
`;

export function start(S) {
  const { THREE, renderer, scene, camera, canvas, cam, ui, me, toast, track } = S, flats = S.walls();
  if (!renderer.capabilities.isWebGL2) return null; const trees = S.trees(); if (!trees.length) return null;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  // ---------- pictures that hold the paint ----------
  const res = navigator.deviceMemory && navigator.deviceMemory <= 3 ? 1280 : 2048, mk = (n) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const near = mk(res), far = mk(1024), table = new Uint8Array(CROWN.w * CROWN.h * 4), dabs = new THREE.DataTexture(table, CROWN.w, CROWN.h, THREE.RGBAFormat); dabs.minFilter = dabs.magFilter = THREE.NearestFilter; dabs.needsUpdate = true;
  street.near.value = near.texture; street.far.value = far.texture; street.dabs.value = dabs; const win = street.win.value; win.z = HALF; win.x = win.y = 1e4;
  const small = res < 2048, rows = small ? 10 : 21, sheet = sheets(WALL.cols * rows), board = new THREE.WebGLRenderTarget(WALL.cols * WALL.px, rows * WALL.px, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const keyT = new THREE.DataTexture(sheet.key, sheet.W, sheet.H, THREE.RedFormat); keyT.minFilter = keyT.magFilter = THREE.NearestFilter; keyT.needsUpdate = true; street.waKey.value = keyT; street.waMap.value = board.texture; const waOn = street.waOn.value; waOn.y = board.width; waOn.z = board.height;
  const U = { R: { value: new THREE.Vector3() }, minW: { value: 0 } };
  const mat = (erase) => new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: erase ? THREE.ZeroFactor : THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: erase ? THREE.ZeroFactor : THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'uniform vec3 R; uniform float minW; attribute vec2 A,B,q; attribute vec4 K; attribute vec3 col; varying vec2 p,a,b; varying vec4 k; varying vec3 c; varying float thin; void main(){ a=A; b=B; k=K; c=col; thin=min(1.,K.x/max(minW,.001)); k.x=max(K.x,minW); vec2 d=B-A; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x); float e=k.x*1.5; p=K.y>5.5?mix(A,B,q*.5+.5):(q.x>0.?B:A)+d*q.x*e+n*q.y*e; gl_Position=vec4((p-R.xy)/R.z,0.,1.); }',
    fragmentShader: `varying vec2 p,a,b; varying vec4 k; varying vec3 c; varying float thin;
      float H(vec2 v){ v=fract(v*vec2(123.34,345.45)); v+=dot(v,v+34.345); return fract(v.x*v.y); }
      float N(vec2 v){ vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f); return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 ab=b-a; float L=length(ab); vec2 d=L>1e-5?ab/L:vec2(1.,0.), n=vec2(-d.y,d.x); float t=clamp(dot(p-a,d),0.,L); vec2 r=p-a-d*t; float w=k.x, e=length(r)/w, lat=dot(r,n)/w, s=k.z+dot(p-a,d), al=0.; int kind=int(k.y+.5);
        if(kind==0){ float br=N(vec2(lat*8.+k.w*9.,s*1.3/max(w*3.,.3))); e+=(N(p*(2.2/w))-.5)*.20; al=smoothstep(1.,.88,e)*mix(.62,1.,smoothstep(.16,.42,br)); al*=.96; }
        else if(kind==1){ e+=(N(p*26.)-.5)*.05; al=smoothstep(1.,.965,e)*(.90+.10*step(.22,N(p*34.))); }
        else if(kind==2){ al=smoothstep(1.,.55,e)*(.42+.55*smoothstep(.28,.62,N(p*42.)*.6+H(floor(p*62.))*.4)); }
        else if(kind==3){ float g=H(floor(p*52.)+floor(s*31.)); al=pow(max(0.,1.-e),1.25)*.20+step(.90+.09*e,g)*smoothstep(1.15,.5,e)*.75; }
        else if(kind==4){ vec2 u=p-a; vec2 o0=normalize(u+1e-5); float rr=.52+.34*N(o0*1.5+k.w*37.)+.20*N(o0*3.6+k.w*71.)+.05*N(o0*11.); al=smoothstep(rr,rr-.03,e); for(int i=0;i<9;i++){ float z=float(i)+k.w*50.; vec2 o=vec2(cos(z*2.4),sin(z*2.4))*w*(.86+.44*H(vec2(z,3.))); al=max(al,smoothstep(1.,.8,length(u-o)/(w*(.03+.07*H(vec2(z,8.)))))); } }
        else if(kind==6) al=.95-.10*smoothstep(.45,.8,N(p*vec2(5.,1.1)));
        else al=smoothstep(1.,.72,e);
        if(kind<6) al*=mix(1.,thin,.8); gl_FragColor=vec4(c*al,al); }` });
  const paintM = mat(false), wipeM = mat(true), flat = new THREE.Scene(), eye = new THREE.Camera();
  // pieces: [ax, az, bx, bz, width, kind, distance, seed, r, g, b]
  function lay(list) {
    if (!list.length) return null; const n = list.length, A = new Float32Array(n * 8), B = new Float32Array(n * 8), Q = new Float32Array(n * 8), K = new Float32Array(n * 16), C = new Float32Array(n * 12), I = new Uint32Array(n * 6), g = new THREE.BufferGeometry(); let from = 0, wipe = list[0][5] === 5;
    list.forEach((s, i) => { for (let j = 0; j < 4; j++) { const v = i * 4 + j; A[v * 2] = s[0]; A[v * 2 + 1] = s[1]; B[v * 2] = s[2]; B[v * 2 + 1] = s[3]; Q[v * 2] = j === 1 || j === 2 ? 1 : -1; Q[v * 2 + 1] = j > 1 ? 1 : -1; K.set([s[4], s[5], s[6], s[7]], v * 4); C.set([s[8], s[9], s[10]], v * 3); } I.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6); const e = s[5] === 5; if (e !== wipe) { g.addGroup(from * 6, (i - from) * 6, wipe ? 1 : 0); from = i; wipe = e; } });
    g.addGroup(from * 6, (n - from) * 6, wipe ? 1 : 0); for (const [k, a, s] of [['A', A, 2], ['B', B, 2], ['q', Q, 2], ['K', K, 4], ['col', C, 3], ['position', C, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(g, [paintM, wipeM]); m.frustumCulled = false; return m;
  }
  const back = new THREE.Color(), copyM = new THREE.ShaderMaterial({ uniforms: { map: { value: null } }, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 v; void main(){ gl_FragColor=texture2D(map,v); }' }), full2 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyM); full2.frustumCulled = false;
  const rubs = (l) => l.some((q) => q[5] === 5);
  // draw lists of pieces, one list for each artist; what one artist rubs out never touches the work of another
  function put(rt, x, z, half, lists, wipe, minW, box = null) {
    lists = lists.filter((l) => l.length); if (!lists.length && !wipe) return; const old = renderer.getRenderTarget(), auto = renderer.autoClear, al = renderer.getClearAlpha(); renderer.getClearColor(back); renderer.autoClear = false; renderer.setClearColor(0, 0);
    const w = box ? box[2] : rt.width, h = box ? box[3] : rt.height, view = () => { if (box) { rt.viewport.set(...box); rt.scissor.set(...box); rt.scissorTest = true; } renderer.setRenderTarget(rt); }, draw = (l) => { U.R.value.set(x, z, half); U.minW.value = minW; const m = lay(l); flat.add(m); renderer.render(flat, eye); flat.remove(m); m.geometry.dispose(); };
    let tmp = null; view(); if (wipe) renderer.clear(true, false, false);
    lists.forEach((l, i) => { if (!wipe || i === 0 || !rubs(l)) { draw(l); return; } tmp = tmp || new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); renderer.setRenderTarget(tmp); renderer.clear(true, false, false); draw(l); view(); copyM.uniforms.map.value = tmp.texture; flat.add(full2); renderer.render(flat, eye); flat.remove(full2); });
    if (tmp) tmp.dispose(); renderer.setRenderTarget(old); renderer.setClearColor(back, al); renderer.autoClear = auto;
  }
  function pieces(o, from = 0) {
    const c = o.c ? rgb(o.c) : [0, 0, 0], k = PIECES.indexOf(o.k), out = [], P = o.p, seed = ((P[0] * 13 + P[1] * 7) % 997 + 997) % 997 / 997; if (o.k === 'fill') return [[P[0] / 100, P[1] / 100, P[2] / 100, P[3] / 100, 0, 6, 0, seed, ...c]]; if (P.length === 2) return [[P[0] / 100, P[1] / 100, P[0] / 100, P[1] / 100, o.w, k, 0, seed, ...c]];
    let s = 0; for (let i = 2; i < P.length; i += 2) { const a = P[i - 2] / 100, b = P[i - 1] / 100, x = P[i] / 100, z = P[i + 1] / 100, l = Math.hypot(x - a, z - b); if (i >= from) out.push([a, b, x, z, o.w, k, s, seed, ...c]); s += l; } return out;
  }
  const FX = AREA.x + AREA.size / 2, FZ = AREA.z + AREA.size / 2, onStreet = (o) => o.k !== 'tree' && o.k !== 'dab' && !o.s; let others = []; // [{ id, name, ops }], oldest first
  const layers = () => [...others.map((q) => q.ops), ops];
  let ops = []; try { ops = clean(JSON.parse(localStorage.getItem(KEY) || 'null'), trees.length); } catch (e) {}
  let count = points(ops), group = ops.reduce((a, o) => Math.max(a, o.g), 0) + 1;
  const boxOf = (o) => { if (!o.box || o.boxN !== o.p.length) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < o.p.length; i += 2) { a = Math.min(a, o.p[i]); c = Math.max(c, o.p[i]); b = Math.min(b, o.p[i + 1]); d = Math.max(d, o.p[i + 1]); } o.box = [a / 100 - o.w * 1.5, b / 100 - o.w * 1.5, c / 100 + o.w * 1.5, d / 100 + o.w * 1.5]; o.boxN = o.p.length; } return o.box; };
  function drawNear() { put(near, win.x, win.y, HALF, layers().map((L) => { const list = []; for (const o of L) if (onStreet(o)) { const q = boxOf(o); if (q[2] > win.x - HALF && q[0] < win.x + HALF && q[3] > win.y - HALF && q[1] < win.y + HALF) list.push(...pieces(o)); } return list; }), true, 0); }
  // walls: every piece goes to the sheets it touches
  let wallsFull = false;
  function share(o, from, into) { const x = o.s[0], d = o.s[1] / 100; for (const q of pieces(o, from)) { const e = q[4] * 1.6; for (const [tx, ty] of tiles(Math.min(q[0], q[2]) - e, Math.min(q[1], q[3]) - e, Math.max(q[0], q[2]) + e, Math.max(q[1], q[3]) + e)) { const s = sheet.at(x, d, tx, ty); if (s < 0) { wallsFull = true; continue; } if (s) { if (!into.has(s)) into.set(s, []); into.get(s).push(q); } } } }
  const HS = WALL.tile / 2 * WALL.px / (WALL.px - 2 * WALL.pad);
  function onSheet(s, lists, wipe) { const q = sheet.list[s - 1], c = (s - 1) % WALL.cols, r = Math.floor((s - 1) / WALL.cols); put(board, (q.tx + 0.5) * WALL.tile - WALL.off, (q.ty + 0.5) * WALL.tile, HS, lists, wipe, 0.045, [c * WALL.px, r * WALL.px, WALL.px, WALL.px]); }
  function drawWalls() {
    sheet.clear(); wallsFull = false; const all = layers(), per = all.map(() => new Map()); for (let i = all.length - 1; i >= 0; i--) for (const o of all[i]) if (o.s) share(o, 0, per[i]); // your own walls get their sheets first
    for (let s = 1; s <= sheet.list.length; s++) onSheet(s, per.map((m) => m.get(s) || []), true); keyT.needsUpdate = true; waOn.x = sheet.list.length ? 1 : 0;
  }
  function drawTrees() { table.fill(0); const all = layers(); if (all.length === 1) { for (const o of ops) onTree(o); } else { const t = new Uint8Array(table.length); for (const L of all) { if (!L.some((o) => o.k === 'tree' || o.k === 'dab')) continue; t.fill(0); for (const o of L) onTree(o, 0, t); for (let i = 3; i < t.length; i += 4) if (t[i]) { table[i] = t[i]; table[i - 1] = t[i - 1]; table[i - 2] = t[i - 2]; table[i - 3] = t[i - 3]; } } } dabs.needsUpdate = true; }
  function drawAll() { put(far, FX, FZ, AREA.size / 2, layers().map((L) => L.filter(onStreet).flatMap((o) => pieces(o))), true, 0.12); drawNear(); drawWalls(); drawTrees(); lit(); }
  function onTree(o, from = 0, t = table) { if (o.k === 'tree') whole(t, o.t, o.c); else if (o.k === 'dab') for (let i = from; i < o.p.length; i += 2) dab(t, o.t, o.p[i] / 1000, o.p[i + 1] / 1000, o.w, o.c); }
  const lit = () => { const any = ops.length || others.length ? 1 : 0; win.w = any; street.on.value = any; S.redraw(); };
  // the sharp picture stays round the place you look at
  function centre(force) {
    const s = Math.sin(cam.phi), h = Math.min(12, cam.r), x = camera.position.x - s * Math.sin(cam.theta) * h, z = camera.position.z - s * Math.cos(cam.theta) * h; if (!force && Math.max(Math.abs(x - win.x), Math.abs(z - win.y)) < 9) return;
    const px = HALF * 2 / res; win.x = Math.round(x / px) * px; win.y = Math.round(z / px) * px; if (win.w) { drawNear(); S.redraw(); }
  }
  let saver = 0; const save = () => { clearTimeout(saver); saver = setTimeout(write, 700); };
  function write() { clearTimeout(saver); const put2 = () => localStorage.setItem(KEY, JSON.stringify({ v: 1, ops: ops.map(({ g, k, t, c, w, p, s }) => ({ g, k, t, c, w, p, s })) })); try { if (ops.length) put2(); else localStorage.removeItem(KEY); } catch (e) { toast && toast('This device has no room to keep more paint'); } }
  addEventListener('pagehide', write); document.addEventListener('visibilitychange', () => { if (document.hidden) write(); });
  centre(true); drawAll();

  // ---------- painting ----------
  let tool = 'brush', size = 1, color = COLORS[0], on = false, trail = false, cur = null, wallSaid = 0, fullSaid = 0, face = null, foot = null;
  try { const p = JSON.parse(localStorage.getItem(KEY + '-tool') || 'null'); if (p && KINDS.includes(p.t) && p.s in [0, 1, 2] && /^#[0-9a-f]{6}$/i.test(p.c)) { tool = p.t; size = p.s; color = p.c; } } catch (e) {}
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), look = new THREE.Vector3();
  function hit(cx, cy) {
    const r = canvas.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2); if (document.body.classList.contains('city-painted')) toScene(ndc); ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction, map = S.map(); camera.getWorldDirection(look);
    const max = 75, g = d.y < -0.01 ? (0.06 - o.y) / d.y : 1e9, rough = map ? map.wall(o, d, max) : max, w = hitWall(flats, o, d, max), t = hitTree(trees, o, d, max, S.melt(), look);
    const first = Math.min(g, t ? t.t : 1e9); if (w && w.t < first && (w.t < rough || Math.abs(w.f.x ? d.x : d.z) * (w.t - rough) < 2.2)) return { wall: w.f, a: w.a, y: w.y }; if (rough < first - 0.8 && rough < max) return { closed: true };
    if (t && t.t < g) return { tree: t.i, az: t.az, up: t.up }; if (g < max) { const x = o.x + d.x * g, z = o.z + d.z * g; return inArea(x, z) ? { x, z } : null; } return null;
  }
  const full = (now) => { if (count < MAX_POINTS && !now) return false; if (performance.now() - fullSaid > 6000) { fullSaid = performance.now(); toast && toast('Your paint pots are empty. Erase or undo a little to go on.'); } return true; };
  function add(o) { ops.push(o); count += o.p ? o.p.length / 2 : 1; if (!win.w) lit(); return o; }
  function street2(o, from) {
    if (o.s) { const m = new Map(), n = sheet.list.length; share(o, from || 0, m); for (const [s, l] of m) onSheet(s, [l], s > n); if (sheet.list.length > n) { keyT.needsUpdate = true; waOn.x = 1; } if (wallsFull) { wallsFull = false; full(true); } S.redraw(); return; }
    const l = [pieces(o, from)]; put(near, win.x, win.y, HALF, l, false, 0); put(far, FX, FZ, AREA.size / 2, l, false, 0.12); S.redraw(); }
  function line(o, x, z) { // carry the line on to a new point
    const n = o.p.length, a = o.p[n - 2] / 100, b = o.p[n - 1] / 100, d = Math.hypot(x - a, z - b); if (d < spacing(o.w)) return o; if (n >= 1200) o = add({ g: o.g, k: o.k, w: o.w, c: o.c, p: [o.p[n - 2], o.p[n - 1]], ...(o.s ? { s: o.s } : {}) });
    o.p.push(Math.round(x * 100), Math.round(z * 100)); count++; street2(o, o.p.length - 2); return o;
  }
  const wide = (t = tool) => WIDTH[t][size], ink = (t = tool) => (t === 'eraser' ? '' : color);
  function touchAt(cx, cy, first) {
    const h = hit(cx, cy); if (!h) { cur.op = null; return; }
    if (h.closed) { cur.op = null; if (first && performance.now() - wallSaid > 8000) { wallSaid = performance.now(); toast && toast('Roofs and artists’ own buildings stay as they are'); } return; }
    if (full()) return; S.figure().paint(h.tree !== undefined || (h.wall && h.y > 2.1)); let side = null;
    if (h.wall) { // on a wall the two directions are along it and up
      const f = h.wall, same = cur.op && cur.op.s && cur.op.s[0] === (f.x ? 1 : 0) && Math.abs(cur.op.s[1] - f.d * 100) < 80, at = same ? cur.op.s[1] : Math.round(f.d * 100), n = (f.x ? camera.position.x : camera.position.z) > f.d ? 1 : -1; side = [f.x ? 1 : 0, at]; face = f.x ? { x: f.d, z: h.a, nx: n, nz: 0, near: 2.6 } : { x: h.a, z: f.d, nx: 0, nz: n, near: 2.6 };
      if (tool === 'bucket') { const q = house(flats, f); if (first || !cur.op || cur.op.k !== 'fill' || cur.op.s[1] !== at || Math.abs(cur.op.p[0] - q.a0 * 100) > 90) { cur.op = add({ g: cur.g, k: 'fill', w: 0, c: color, p: [q.a0, q.y0, q.a1, q.y1].map((v) => Math.round(v * 100)), s: side }); street2(cur.op); } return; }
      h.x = h.a; h.z = h.y; if (cur.op && !(cur.op.s && cur.op.s[0] === side[0] && cur.op.s[1] === side[1])) cur.op = null;
    } else if (cur.op && cur.op.s) cur.op = null;
    if (h.tree !== undefined) {
      const q = trees[h.tree]; face = { x: q.x, z: q.z, near: 2.6 };
      if (tool === 'bucket') { if (!cur.op || cur.op.t !== h.tree || cur.op.k !== 'tree') { cur.op = add({ g: cur.g, k: 'tree', t: h.tree, c: color }); onTree(cur.op); dabs.needsUpdate = true; S.redraw(); } return; }
      if (!cur.op || cur.op.k !== 'dab' || cur.op.t !== h.tree) cur.op = add({ g: cur.g, k: 'dab', t: h.tree, c: ink(), w: tool === 'pencil' ? 0.1 : wide(), p: [] }); const o = cur.op, n = o.p.length, a = Math.round(h.az * 1000), u = Math.round(h.up * 1000);
      if (n && Math.abs(o.p[n - 2] - a) + Math.abs(o.p[n - 1] - u) < 14) return; o.p.push(a, u); count++; onTree(o, n); dabs.needsUpdate = true; S.redraw(); return;
    }
    if (!side) face = { x: h.x, z: h.z, near: 1.5 };
    if (tool === 'bucket') { if (first || (cur.op && Math.hypot(cur.op.p[0] / 100 - h.x, cur.op.p[1] / 100 - h.z) > wide() * 1.3) || !cur.op || cur.op.k === 'tree') { cur.op = add({ g: cur.g, k: 'bucket', w: wide(), c: color, p: [Math.round(h.x * 100), Math.round(h.z * 100)] }); street2(cur.op); } return; }
    if (!cur.op || (!onStreet(cur.op) && !cur.op.s)) { cur.op = add({ g: cur.g, k: tool, w: wide(), c: ink(), p: [Math.round(h.x * 100), Math.round(h.z * 100)], ...(side ? { s: side } : {}) }); street2(cur.op); cur.sx = h.x; cur.sz = h.z; }
    else { const n = cur.op.p.length, gap = Math.hypot(h.x - cur.op.p[n - 2] / 100, h.z - cur.op.p[n - 1] / 100); if (gap > 9) { cur.op = null; return touchAt(cx, cy, false); } cur.sx += (h.x - cur.sx) * 0.62; cur.sz += (h.z - cur.sz) * 0.62; cur.op = line(cur.op, cur.sx, cur.sz); }
  }
  function undo(quiet) { if (!ops.length) { if (!quiet) toast && toast('Nothing to undo'); return; } const g = ops[ops.length - 1].g; while (ops.length && ops[ops.length - 1].g === g) ops.pop(); count = points(ops); foot = null; drawAll(); save(); if (!quiet) track('city-paint-undo'); }
  const down = new Set();
  canvas.addEventListener('pointerdown', (ev) => {
    down.add(ev.pointerId); if (!cam.brush || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    if (down.size > 1) { if (cur) { const made = ops.length && ops[ops.length - 1].g === cur.g, young = cur.far < 16 || ev.timeStamp - cur.t0 < 260; cur = null; if (made && young) undo(true); } return; } // two fingers move the view
    centre(); cam.brush.tilt = cam.phi; cur = { id: ev.pointerId, g: group++, t0: ev.timeStamp, far: 0, op: null, x: ev.clientX, y: ev.clientY }; if (S.follow && S.follow.on && S.follow.mode !== 'eyes' && !me.moving) S.follow.stop(); touchAt(ev.clientX, ev.clientY, true);
  });
  canvas.addEventListener('pointermove', (ev) => { if (!cur || ev.pointerId !== cur.id) return; const L = ev.getCoalescedEvents ? ev.getCoalescedEvents() : []; for (const e of L.length ? L : [ev]) { const d = Math.hypot(e.clientX - cur.x, e.clientY - cur.y); cur.far += d; const n = Math.min(12, Math.max(1, Math.ceil(d / 14))), x = cur.x, y = cur.y; for (let i = 1; i <= n; i++) touchAt(x + (e.clientX - x) * i / n, y + (e.clientY - y) * i / n, false); cur.x = e.clientX; cur.y = e.clientY; } });
  const lift = (ev) => { down.delete(ev.pointerId); if (!cur || ev.pointerId !== cur.id) return; if (cur.op && (onStreet(cur.op) || cur.op.s) && cur.op.k !== 'bucket' && cur.op.k !== 'fill') cur.op = line(cur.op, cur.op.p.length > 2 ? cur.sx : cur.op.p[0] / 100, cur.op.p.length > 2 ? cur.sz : cur.op.p[1] / 100); cur = null; save(); if (tool === 'eraser' && others.length) drawAll(); track('city-paint-' + tool); step(); };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  // after a stroke the figure walks over to it, so it really stands at its work
  function step() { if (!face || trail || (S.follow && S.follow.mode === 'eyes')) return; if (face.nx !== undefined) { const x = face.x + face.nx * face.near, z = face.z + face.nz * face.near; if (Math.hypot(me.x - x, me.z - z) > 2.2) S.go(x, z); return; } const dx = me.x - face.x, dz = me.z - face.z, d = Math.hypot(dx, dz); if (d > face.near + 1.8) S.go(face.x + dx / d * face.near, face.z + dz / d * face.near); }

  // ---------- the tray ----------
  const tray = document.createElement('section'); tray.className = 'cb-tray'; tray.hidden = true; tray.setAttribute('aria-label', 'Paint the town');
  tray.innerHTML = `<div class="cb-row"><button data-a="undo" aria-label="Undo">${ic('<path d="M8 5 3.500 9.500 8 14"/><path d="M4 9.500h10a6 6 0 0 1 0 12h-3"/>')}</button><button data-a="photo" aria-label="Save a picture">${ic('<rect x="3" y="7" width="18" height="13" rx="2.500"/><path d="M8.500 7 10 4h4l1.500 3"/><circle cx="12" cy="13.300" r="3.600"/>')}</button><button data-a="clear" aria-label="Clean the whole town">${ic('<path d="M4 7h16M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10.500 11v5M13.500 11v5"/>')}</button><button data-a="trail" aria-pressed="false">Walk &amp; paint</button><span class="cb-gap"></span><span class="cb-size" role="group" aria-label="Size">${[6, 11, 18].map((d, i) => `<button data-s="${i}" aria-label="${['Small', 'Medium', 'Large'][i]}"><i style="width:${d}px;height:${d}px"></i></button>`).join('')}</span><button class="cb-done" data-a="done">Done</button></div>
    <div class="cb-row cb-tools" role="group" aria-label="Tools">${TOOLS.map(([k, n, d]) => `<button data-t="${k}">${ic(d)}<span>${n}</span></button>`).join('')}</div>
    <div class="cb-row cb-cols" role="group" aria-label="Colours">${COLORS.map((c, i) => `<button data-c="${c}" style="--c:${c};background:${c}" aria-label="${['Coral', 'Amber', 'Yellow', 'Leaf green', 'Deep green', 'Sky blue', 'Blue', 'Violet', 'Pink', 'White', 'Brown', 'Dark'][i]}"></button>`).join('')}<label aria-label="Any colour"><input type="color" value="${color}"></label></div>`;
  ui.append(tray); let seeing = false; const all = (q) => tray.querySelectorAll(q);
  function show() {
    all('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(seeing ? b.dataset.t === 'look' : b.dataset.t === tool))); all('[data-s]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.s === size))); all('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === color))); tray.querySelector('[data-a=trail]').setAttribute('aria-pressed', String(trail));
    cam.brush = on && !seeing ? { undo } : null; canvas.style.cursor = cam.brush ? 'crosshair' : ''; S.figure().hold(on ? tool : null, color); S.redraw(); try { localStorage.setItem(KEY + '-tool', JSON.stringify({ t: tool, s: size, c: color })); } catch (e) {}
  }
  all('[data-t]').forEach((b) => { b.onclick = () => { if (b.dataset.t === 'look') seeing = true; else { seeing = false; tool = b.dataset.t; } foot = null; show(); }; });
  all('[data-s]').forEach((b) => { b.onclick = () => { size = +b.dataset.s; foot = null; show(); }; });
  const pick = (c) => { color = c.toLowerCase(); if (tool === 'eraser') tool = 'brush'; seeing = false; foot = null; show(); };
  all('[data-c]').forEach((b) => { b.onclick = () => pick(b.dataset.c); }); tray.querySelector('input').oninput = (ev) => pick(ev.target.value);
  let sure = 0;
  const ACT = {
    undo: () => undo(), done: () => close(),
    clear() { if (!ops.length) { toast && toast('The town is clean already'); return; } if (performance.now() - sure > 4000) { sure = performance.now(); toast && toast('Tap again to wipe all your paint'); return; } sure = 0; ops = []; count = 0; foot = null; drawAll(); write(); track('city-paint-clear'); },
    trail() { trail = !trail; seeing = false; if (trail && tool === 'bucket') tool = 'brush'; foot = null; show(); if (trail) toast && toast('Walk with the stick: your ' + tool + ' draws behind you'); },
    photo() { S.tag(false); renderer.render(scene, camera); canvas.toBlob(async (b) => { S.tag(true); S.redraw(); if (!b) return; const f = new File([b], 'my-painted-town.png', { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png'); track('city-paint-photo'); },
  };
  all('[data-a]').forEach((b) => { b.onclick = () => ACT[b.dataset.a](); });
  function open() {
    sheetClose(); if (on) return; on = true; seeing = false; S.stroll(false); if (me.moving) S.halt(); tray.hidden = false; document.body.classList.add('city-painting'); const card = ui.querySelector('.city-card'); if (card) card.hidden = true; show(); track('city-paint-open');
    if (S.follow.mode === 'front') S.follow.set('behind');
    if (S.follow.mode !== 'eyes' || !S.follow.on) { const s = Math.sin(cam.theta), c = Math.cos(cam.theta), x = me.x - s * 2.6, z = me.z - c * 2.6, map = S.map(), r = innerWidth < innerHeight ? 12.5 : 9; S.fly({ t: [x, 0, z], r: map ? Math.max(6, map.reach(x, 1, z, r, cam.theta, 0.94)) : r, theta: cam.theta, phi: 0.94 }, 1100); }
    toast && toast('Paint the street, a tree or a house wall. Two fingers move the view.');
  }
  // ---------- sharing: everyone sees what an artist has shared; nobody can rub out another's work ----------
  let open2 = false, mine = null, sheetEl = null; const fetched = new Map(), SENT = KEY + '-sent', sign = () => ops.length + ':' + count + ':' + (ops.length ? JSON.stringify(ops[ops.length - 1]).length : 0);
  async function refresh() {
    if (S.kids) return; let rows; try { rows = await paints.list(); open2 = true; } catch (e) { return; } if (!Array.isArray(rows)) return;
    let me2 = null; if (session()) try { me2 = await paints.mine(); } catch (e) {} mine = me2 && me2.id ? me2 : null; let room = 1500000; const next = [];
    for (const q of rows.slice(0, 40)) { if (!q || typeof q.id !== 'string' || (mine && q.id === mine.id) || (room -= q.size || 0) < 0) continue; const k = q.id + q.updated; let L = fetched.get(k); if (!L) { try { const d = await paints.get(q.id); L = clean(d, trees.length); fetched.set(k, L); } catch (e) { continue; } } if (L.length) next.unshift({ id: q.id, name: String(q.name || 'Artist').slice(0, 40), ops: L, k }); }
    if (next.map((q) => q.k).join() !== others.map((q) => q.k).join()) { others = next; drawAll(); }
  }
  let lastAsk = -1e9; const ask = () => { if (performance.now() - lastAsk > 15000) { lastAsk = performance.now(); refresh(); } }; ask(); setInterval(() => { if (!document.hidden) ask(); }, 240000);
  const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (to) to.append(e); return e; };
  function sheetClose() { if (sheetEl) { sheetEl.remove(); sheetEl = null; } }
  function offer() {
    if (!open2 || S.kids || !ops.length) return; let sent = ''; try { sent = localStorage.getItem(SENT) || ''; } catch (e) {} if (sent === sign()) return; sheetClose();
    const box = sheetEl = el('section', 'cb-share', '', ui); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Share your painting'); el('h2', '', mine ? 'Share the new version?' : 'Show it to the whole city?', box); el('p', '', 'Everyone who walks here will see your painting, with your name. It stays for 30 days, and you can take it down at any time.', box);
    const form = el('form', '', '', box), field = (label, type, value, auto) => { const l = el('label', '', label, form), i = el('input', '', '', l); i.type = type; i.value = value || ''; i.autocomplete = auto; i.required = true; return i; }; let mail, pass; const logged = session();
    let known = ''; try { const p = JSON.parse(localStorage.getItem('ps-city-artist-v1') || 'null'); known = p && p.name || ''; } catch (e) {} if (!logged) { mail = field('Email', 'email', '', 'email'); pass = field('Password', 'password', '', 'current-password'); } const name = field('Artist name', 'text', (mine && mine.name) || known, 'nickname'); name.maxLength = 40;
    const l = el('label', 'cb-ok', '', form), tick = el('input', '', '', l); tick.type = 'checkbox'; tick.required = true; l.append(' I am 18 or older and this is my own work'); const msg = el('p', 'cb-msg', '', form); msg.setAttribute('role', 'status'); const row = el('div', 'cb-acts', '', form), go = el('button', 'cb-done', logged ? 'Share' : 'Log in and share', row); let fresh = false; if (!logged) { const n = el('button', '', 'Create an account', row); n.type = 'button'; n.onclick = () => { fresh = !fresh; go.textContent = fresh ? 'Create and share' : 'Log in and share'; n.textContent = fresh ? 'I have an account' : 'Create an account'; pass.autocomplete = fresh ? 'new-password' : 'current-password'; }; }
    if (mine) { const n = el('button', '', 'Take it down', row); n.type = 'button'; n.onclick = async () => { try { await paints.remove(); mine = null; localStorage.removeItem(SENT); S.tell(); sheetClose(); toast && toast('Your painting is only on this device again'); } catch (e) { msg.textContent = e.message; } }; } const no = el('button', '', 'Keep it to myself', row); no.type = 'button'; no.onclick = sheetClose;
    form.onsubmit = async (ev) => { ev.preventDefault(); go.disabled = true; msg.textContent = 'One moment…'; try { if (!session()) { const s = await (fresh ? signUp : logIn)(mail.value.trim(), pass.value); if (!s) { msg.textContent = 'We sent you an email. Open the link in it, then log in here.'; go.disabled = false; return; } } const d = await paints.save(name.value.trim(), { v: 1, ops: ops.map(({ k, t, c, w, p, s }) => ({ k, t, c, w, p, s })) }, tick.checked); mine = { id: d.id, name: name.value.trim() }; localStorage.setItem(SENT, sign()); others = others.filter((q) => q.id !== mine.id); S.tell(); track('city-paint-share'); sheetClose(); toast && toast(d.state === 'hidden' ? 'Saved. It is waiting for a check before others see it.' : 'Your painting is part of the city now'); } catch (e) { msg.textContent = e.message || 'It did not work. Try again.'; go.disabled = false; } };
  }
  // with the Look tool a tap on somebody's painting says whose it is
  function whose(h) {
    if (!h) return null; const near2 = (o, x, y) => { if (o.k === 'fill') return x * 100 >= o.p[0] && x * 100 <= o.p[2] && y * 100 >= o.p[1] && y * 100 <= o.p[3]; return pieces(o).some((q) => { const dx = q[2] - q[0], dy = q[3] - q[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / L)) : 0; return Math.hypot(x - q[0] - dx * t, y - q[1] - dy * t) < Math.max(q[4], 0.15); }); };
    for (let i = others.length - 1; i >= 0; i--) if (others[i].ops.some((o) => o.c && (h.tree !== undefined ? o.t === h.tree && (o.k === 'tree' || o.k === 'dab') : h.wall ? o.s && o.s[0] === (h.wall.x ? 1 : 0) && Math.abs(o.s[1] - h.wall.d * 100) < 105 && near2(o, h.a, h.y) : h.x !== undefined && onStreet(o) && near2(o, h.x, h.z)))) return others[i]; return null;
  }
  cam.paintTap = (ev) => {
    if (!on || !seeing) return false; const q = whose(hit(ev.clientX, ev.clientY)); if (!q) return false; sheetClose(); const box = sheetEl = el('section', 'cb-share cb-who', '', ui); el('h2', '', 'Painted by ' + q.name, box); const row = el('div', 'cb-acts', '', box), rep = el('button', '', '⚑ Report', row), ok = el('button', 'cb-done', 'Close', row); ok.onclick = sheetClose;
    rep.onclick = async () => { rep.disabled = true; try { await paints.report(q.id); toast && toast('Thank you. You will not see it again; it is checked.'); others = others.filter((o) => o !== q); fetched.clear(); drawAll(); sheetClose(); } catch (e) { toast && toast(e.message || 'Could not report'); rep.disabled = false; } }; return true;
  };
  function close() { offer(); on = false; trail = false; seeing = false; cur = null; foot = null; face = null; tray.hidden = true; document.body.classList.remove('city-painting'); show(); write(); if (S.follow && S.follow.mode !== 'eyes') { S.stopGoal(); S.follow.set('behind'); } }
  return { open, close, isOpen: () => on, ask,
    // every frame: turn to the work, draw the line behind a walking figure, keep the sharp picture near
    frame(dt) {
      if (on || win.w) centre(); if (!on) return false; let busy = false;
      if (trail && me.moving && !seeing) { const x = me.x - Math.sin(me.h) * 0.32, z = me.z - Math.cos(me.h) * 0.32; S.figure().paint(false); if (inArea(x, z) && !full()) { if (!foot) { foot = add({ g: group++, k: tool === 'bucket' ? 'brush' : tool, w: wide(tool === 'bucket' ? 'brush' : tool), c: ink(), p: [Math.round(x * 100), Math.round(z * 100)] }); street2(foot); } else foot = line(foot, x, z); busy = true; } }
      else if (foot) { foot = null; save(); }
      if (face && !me.moving) { const a = Math.atan2(face.x - me.x, face.z - me.z) - me.h, t = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(t) > 0.02 && Math.hypot(face.x - me.x, face.z - me.z) > 0.4) { me.h += t * (1 - Math.exp(-dt * 6)); busy = true; } }
      return busy;
    },
    state: () => ({ on, tool, size, color, trail, ops: ops.length, points: count, others: others.length, sheets: sheet.list.length, sharing: open2 }), hit };
}

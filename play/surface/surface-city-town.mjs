// The town around Artist Avenue: streets, houses, gardens, river, trees and sky.
// Modelled and lit in Blender (tools/city-blender); the light is stored in pictures, one set for day and one for night.
// It only ever draws the backdrop: plots and artists' buildings are never touched. Until it has loaded, or if it cannot, the simple city stays.
import { inked, marked, soft } from './surface-city-paint.mjs?v=6';
const FACADE = { shutter: 2, classic: 2, brick: 2, timber: 2, atelier: 2, stone: 1, home: 1, shop: 1, shop2: 1, shop3: 1, shop4: 1 };

export function createTown({ THREE, scene, redraw, onReady, reach = () => 100, painted = false }) {
  const root = new THREE.Group(); root.name = 'city-town';
  const small = navigator.deviceMemory && navigator.deviceMemory <= 3, C = (h) => new THREE.Color(h);
  const uNight = { value: 0 }, uClear = { value: 0 }, nightList = []; let night = false, ready = false, lights = null;
  const at = (f) => new URL('city3d/' + f + '?v=3', import.meta.url).href;
  const pic = async (f, o = {}) => {
    const im = new Image(); im.src = at(f + '.webp'); await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace;
    if (o.light) { t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } else { t.anisotropy = 8; if (!o.clamp) t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.needsUpdate = true; return t;
  };
  async function model(name) {
    const res = await fetch(at(name + '.bin.gz')); if (!res.ok) throw new Error(name);
    const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), hl = new Uint32Array(raw, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hl))), n = head.verts; let o = 4 + hl;
    const total = head.groups.reduce((a, q) => a + q[2], 0), index = new Uint32Array(raw, o, total); o += total * 4;
    const take = (T, k, size) => { const a = new T(raw.slice(o, o + n * k * size)); o += n * k * size; return a; };
    const F = (src, f) => { const a = new Float32Array(src.length); for (let i = 0; i < a.length; i++) a[i] = src[i] * f; return a; };
    const attr = { position: new THREE.BufferAttribute(F(take(Int16Array, 3, 2), head.pos), 3), uv: new THREE.BufferAttribute(F(take(Int16Array, 2, 2), head.uv), 2), uv1: new THREE.BufferAttribute(take(Uint16Array, 2, 2), 2, true), color: new THREE.BufferAttribute(take(Uint8Array, 4, 1), 4, true) };
    return { head, groups: head.groups.map(([k, s, c]) => { const g = new THREE.BufferGeometry(); for (const a in attr) g.setAttribute(a, attr[a]); g.setIndex(new THREE.BufferAttribute(index.slice(s, s + c), 1)); return [k, g]; }) };
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hazeGLSL = 'uniform float night; vec3 haze(){ return mix(vec3(.60,.70,.64),vec3(.030,.045,.105),night); }';

  async function build() {
    if (typeof DecompressionStream === 'undefined') return;
    const names = ['shutter', 'classic', 'brick', 'timber', 'atelier', 'stone', 'home', 'shop', 'shop2', 'shop3', 'shop4', 'clay', 'slate', 'paver', 'cobble', 'grass', 'trim', 'hedge', 'asphalt', 'awning'];
    const s = small ? '-s' : '';
    const [houses, ground, lb, lg, leaf, skyT, ...pics] = await Promise.all([model('build'), model('ground'), pic('light-build-day-s', { light: true }), pic('light-ground-day' + s, { light: true }), pic('leafcard', { clamp: true }), pic('sky', { clamp: true }), ...names.map((k) => pic(k))]), holes = painted ? await Promise.all(Object.keys(FACADE).map((k) => pic(k + '-wall').then((t) => { t.colorSpace = THREE.NoColorSpace; return [k, t]; }).catch(() => [k, null]))).then(Object.fromEntries) : {};
    const map = Object.fromEntries(names.map((k, i) => [k, pics[i]])), LIGHT = 4 * Math.PI; // twice the stored range, because colours are stored at half strength
    const lit = { build: [], ground: [], quarter: [] }, glows = {};
    const addSet = (set, m3, light) => { for (const [k, g] of m3.groups) {
      let m;
      if (k === 'bulb') { m = new THREE.MeshBasicMaterial({ color: 0xfff0cc }); }
      else {
        m = new THREE.MeshBasicMaterial({ map: map[k] || null, vertexColors: true, lightMap: light, lightMapIntensity: LIGHT });
        if (k === 'plain') m.color.set(0xd8d4cc); if (k === 'mark') m.color.set(0xefe8d6); if (k === 'pond') m.color.set(0x5fa3ab); if (k === 'iron') m.side = THREE.DoubleSide;
        if (FACADE[k]) { // lit windows after dark: every shop, and about four rooms in ten
          const own = glows[k] || (glows[k] = { value: null }); const rows = FACADE[k], shop = k.startsWith('shop');
          m.onBeforeCompile = (sh) => {
            sh.uniforms.uNight = uNight; sh.uniforms.glowMap = own;
            sh.fragmentShader = 'uniform float uNight; uniform sampler2D glowMap;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if(uNight>.5){ vec2 c=floor(vMapUv*vec2(3.,' + rows + '.)); float h=fract(sin(dot(vec3(c,dot(floor(vColor.rgb*255.+.5),vec3(.317,.573,.831))),vec3(12.99,78.23,37.72)))*43758.5); gl_FragColor.rgb+=texture2D(glowMap,vMapUv).rgb*' + (shop ? '.95' : 'step(h,.42)*(.55+.45*fract(h*17.))') + '; }');
          };
          m.customProgramCacheKey = () => 'town-' + rows + shop;
        }
        lit[set].push(m);
      }
      if (painted) { if (holes[k]) m.userData.openings = { value: holes[k] }; if (set === 'build' && (FACADE[k] || k === 'plain')) wallParts.push([k, g]); if (k === 'bulb') marked(m); else inked(m, FACADE[k] || (k === 'plain' && set !== 'quarter') ? 'wall' : k === 'hedge' || k === 'grass' ? 'leaf' : 'plain'); }
      const mesh = new THREE.Mesh(g, m); mesh.name = 'town-' + k; root.add(mesh);
    } };
    addSet('build', houses, lb); addSet('ground', ground, lg);

    // ---------- trees: leaves on cards around six soft clumps, shaded by the same sun ----------
    const { trees, lamps } = houses.head, SUN = new THREE.Vector3(0.78, 0.66, 0.6).normalize();
    const CL = [[0, 5.0, 0, 1.25], [0.95, 4.2, 0.2, 0.95], [-0.8, 4.3, 0.55, 0.95], [0.1, 4.1, -0.95, 0.95], [-0.35, 3.9, 0.95, 0.85], [0.5, 5.0, 0.6, 0.85]];
    let sd = 77; const rnd = () => ((sd = sd * 16807 % 2147483647) / 2147483647);
    const crown = () => {
      const P = [], T = [], K = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
      for (const [cx, cy, cz, r] of CL) for (let i = 0, N = Math.round((small ? 9 : 15) * r); i < N; i++) {
        const y = 1 - 2 * (i + 0.5) / N, t = i * 2.4 + rnd(), q = Math.sqrt(1 - y * y); v.set(Math.cos(t) * q, y, Math.sin(t) * q);
        n.copy(v).add(a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.1)).normalize(); a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(n).normalize(); b.copy(n).cross(a);
        const z = r * (0.62 + rnd() * 0.22), c = [cx + v.x * r * 0.72, cy + v.y * r * 0.70, cz + v.z * r * 0.72], pt = (i2, j2) => [c[0] + (a.x * i2 + b.x * j2) * z, c[1] + (a.y * i2 + b.y * j2) * z, c[2] + (a.z * i2 + b.z * j2) * z];
        const shade = (p) => { const dx = p[0], dy = (p[1] - 4.4) * 0.9, dz = p[2], l = Math.hypot(dx, dy, dz) || 1; return Math.max(0.20, 0.44 + 0.66 * (dx * SUN.x + dy * SUN.y + dz * SUN.z) / l * Math.min(1, l / 1.3)) * (0.9 + rnd() * 0.16); };
        const Q = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], U = [[0, 0], [1, 0], [1, 1], [0, 1]], S = Q.map(shade); for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...Q[k]); T.push(...U[k]); K.push(S[k], S[k], S[k] * 0.93); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
    };
    const wood = () => { const P = [], K = [], limb = (a, b, r0, r1) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(1, 0, 0.3).cross(d).normalize(), w = d.clone().cross(u); for (let i = 0; i < 6; i++) { const q = (t, p, r) => { const c = Math.cos(t), s = Math.sin(t); return [p[0] + (u.x * c + w.x * s) * r, p[1] + (u.y * c + w.y * s) * r, p[2] + (u.z * c + w.z * s) * r]; }, t0 = i / 6 * 6.2832, t1 = (i + 1) / 6 * 6.2832, A = q(t0, a, r0), B = q(t1, a, r0), D = q(t1, b, r1), E = q(t0, b, r1), n = u.clone().multiplyScalar(Math.cos(t0 + 0.5)).add(w.clone().multiplyScalar(Math.sin(t0 + 0.5))), l = 0.55 + 0.5 * Math.max(0, n.dot(SUN)); P.push(...A, ...B, ...D, ...A, ...D, ...E); for (let k = 0; k < 6; k++) K.push(l, l, l); } };
      limb([0, -0.1, 0], [0.05, 2.7, 0], 0.17, 0.11); limb([0.05, 2.6, 0], [0, 4.7, 0], 0.11, 0.04); for (const [x, y, z] of CL.slice(1)) limb([0.04, 2.3 + Math.abs(x) * 0.3, 0], [x * 0.85, y, z * 0.85], 0.07, 0.025);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g; };
    const HUE = [[0x9fa63f, 0xa9ac4a, 0x8c9a3c], [0x66803a, 0x73863f, 0x5a7336], [0xe09a35, 0xd8842c, 0xc9a23a], [0xf0b7a8, 0xe9a795, 0xf2c9b4], [0x5b6a34, 0x6d7236, 0x4d6136]].map((l) => l.map(C));
    const leafM = new THREE.MeshBasicMaterial({ map: leaf, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42 }), woodM = new THREE.MeshBasicMaterial({ color: 0x8a6f58, vertexColors: true, side: THREE.DoubleSide }), o3 = new THREE.Object3D(), bark = wood();
    // a tree standing between the viewer and what they look at melts away, so it never fills the screen
    for (const m of [leafM, woodM]) m.onBeforeCompile = (sh) => { sh.uniforms.uClear = uClear; sh.vertexShader = 'varying float vFar;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFar=-(modelViewMatrix*instanceMatrix*vec4(0.,3.,0.,1.)).z;'); sh.fragmentShader = 'varying float vFar; uniform float uClear;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if(vFar<uClear) discard;'); };
    for (let v = 0; v < 3; v++) {
      const list = trees.filter((t) => t[3] === v), cg = crown(); cg.setAttribute('aTree', new THREE.InstancedBufferAttribute(new Float32Array(list.map((t) => trees.indexOf(t))), 1)); const a = new THREE.InstancedMesh(cg, leafM, list.length), b = new THREE.InstancedMesh(bark, woodM, list.length);
      list.forEach(([x, z, k, , , kind, gy], i) => { o3.position.set(x, gy - 0.03, z); o3.scale.setScalar(k); o3.updateMatrix(); a.setMatrixAt(i, o3.matrix); b.setMatrixAt(i, o3.matrix); a.setColorAt(i, HUE[kind][i % 3]); }); a.frustumCulled = b.frustumCulled = false; root.add(b, a);
    }
    crowns = trees.map((t) => ({ x: t[0], z: t[1], k: t[2], y: t[6] })); if (painted) { inked(leafM, 'crown'); inked(woodM, 'leaf'); }
    nightList.push((n) => { leafM.color.set(n ? 0x64739c : 0xffffff); woodM.color.set(n ? 0x4c4a5c : 0x8a6f58); });

    // ---------- lamp light after dark ----------
    const hc = canvas(64, 64), hg = hc.getContext('2d'), rg = hg.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,232,170,1)'); rg.addColorStop(0.25, 'rgba(255,206,120,.45)'); rg.addColorStop(1, 'rgba(255,190,90,0)'); hg.fillStyle = rg; hg.fillRect(0, 0, 64, 64);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(([x, z, gy]) => [x, 4.0 + gy, z]), 3)); const halos = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(hc), size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halos.visible = false; if (painted) soft(THREE, halos.material, true); root.add(halos); nightList.push((n) => { halos.visible = n; });

    // ---------- river, far land and hills ----------
    const vs = 'varying vec3 w; varying float h; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; h=position.y; gl_Position=projectionMatrix*viewMatrix*p; }';
    const shader = (fs, u = {}) => new THREE.ShaderMaterial({ extensions: { derivatives: true }, uniforms: { night: uNight, ...u }, vertexShader: vs, fragmentShader: hazeGLSL + 'varying vec3 w; varying float h;\n' + fs.replace('MARK', painted ? 'min(.42,gl_FragCoord.w)' : '1.') });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 28), shader('void main(){ vec3 v=normalize(cameraPosition-w); float d=length(cameraPosition-w), a=clamp(140./d,0.,1.); vec3 n=normalize(vec3((sin(w.x*1.7+w.z*2.3)+sin(w.x*3.9-w.z*1.3)*.6)*.045*a,1.,(sin(w.z*3.1+w.x*.9)+sin(w.x*2.7+w.z*4.7)*.6)*.055*a)); float f=pow(1.-max(dot(v,n),0.),3.); vec3 r=reflect(-v,n); vec3 deep=mix(vec3(.045,.20,.23),vec3(.006,.016,.045),night), sky=mix(mix(vec3(.62,.74,.76),vec3(.20,.42,.62),clamp(r.y*1.6,0.,1.)),vec3(.03,.05,.12),night); float g=pow(max(dot(r,normalize(vec3(.75,1.,.5))),0.),90.); vec3 c=mix(deep,sky,.16+.8*f)+g*mix(vec3(1.,.9,.66),vec3(.25,.3,.45),night)*.7; gl_FragColor=vec4(mix(c,haze(),smoothstep(300.,1100.,d)*.7),MARK);\n#include <colorspace_fragment>\n}'));
    water.rotation.x = -Math.PI / 2; water.position.set(0, -1.7, 138); root.add(water);
    // farmland as a patchwork: crooked fields with furrows, dark hedges between them, woods on the slopes
    const landFS = 'float hs(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }' +
      'void main(){ float d=length(cameraPosition.xz-w.xz); vec2 p=w.xz+(vec2(ns(w.xz*.012),ns(w.xz*.012+40.))-.5)*70.; vec2 g=p/vec2(62.,44.); g.x+=.5*mod(floor(g.y),2.); vec2 i=floor(g),f=fract(g); float id=hs(i+3.7), n=ns(w.xz*.07)*.6+ns(w.xz*.3)*.4;' +
      ' vec3 c=id<.24?vec3(.52,.44,.10):id<.44?vec3(.30,.34,.07):id<.60?vec3(.58,.28,.12):id<.78?vec3(.42,.42,.13):vec3(.20,.28,.08); c*=.78+.44*n;' +
      ' float an=floor(hs(i+9.1)*4.)*.785; float fw=abs(fract(dot(w.xz,vec2(cos(an),sin(an)))*.22)-.5)*2.; c*=1.-smoothstep(.55,.95,fw)*.34*(1.-smoothstep(200.,620.,d))*step(.2,id);' +
      ' vec2 e=min(f,1.-f)*vec2(62.,44.); float hedge=1.-smoothstep(1.6,3.4,min(e.x,e.y)+ns(w.xz*.25)*2.6-1.); c=mix(c,vec3(.075,.095,.025),hedge*.92);' +
      ' float wood=smoothstep(.56,.66,ns(w.xz*.009+7.)+h*.0035); float tr=ns(w.xz*.16)*.6+ns(w.xz*.42)*.4; c=mix(c,mix(vec3(.055,.085,.025),vec3(.30,.25,.05),smoothstep(.35,.8,tr)),wood);' +
      ' c=mix(c,c*vec3(.10,.14,.30),night); gl_FragColor=vec4(mix(c,haze(),clamp(smoothstep(260.,1300.,d)*.72,0.,1.)),MARK);\n#include <colorspace_fragment>\n}';
    const land = shader(landFS); for (const [z0, z1] of [[152, 1100], [-1100, 124]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2200, z1 - z0), land); p.rotation.x = -Math.PI / 2; p.position.set(0, -0.28, (z0 + z1) / 2); root.add(p); }
    { const P = [], I = [], N = 160, rows = [[600, 0], [700, 0.42], [800, 0.8], [900, 1]]; const hill = (a) => 44 + 26 * Math.sin(a * 3 + 1) + 17 * Math.sin(a * 7 + 2.4) + 9 * Math.sin(a * 17) + 5 * Math.sin(a * 31 + 1);
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; for (const [r, k] of rows) P.push(Math.cos(a) * r, -1 + Math.max(8, hill(a + k * 0.25)) * k, Math.sin(a) * r); if (i < N) for (let j = 0; j < 3; j++) { const q = i * 4 + j; I.push(q, q + 1, q + 5, q, q + 5, q + 4); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = land.clone(); m.uniforms.night = uNight; m.side = THREE.DoubleSide; root.add(new THREE.Mesh(g, m)); }

    // ---------- sky: photographed clouds by day, stars by night; it moves with the viewer ----------
    const sc = canvas(2048, 553), g = sc.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 553); q.addColorStop(0, '#0a1230'); q.addColorStop(0.55, '#16224a'); q.addColorStop(0.92, '#33406c'); q.addColorStop(1, '#323d62'); g.fillStyle = q; g.fillRect(0, 0, 2048, 553);
    for (let i = 0; i < 900; i++) { const y = Math.pow(rnd(), 0.8) * 500; g.fillStyle = `rgba(255,${240 + (rnd() * 15 | 0)},${215 + (rnd() * 40 | 0)},${(0.25 + rnd() * 0.75) * (1 - y / 620)})`; const r = rnd() < 0.06 ? 1.7 : 0.55 + rnd() * 0.6; g.beginPath(); g.arc(rnd() * 2048, y, r, 0, 7); g.fill(); }
    { const x = 1010, y = 300, m = g.createRadialGradient(x, y, 8, x, y, 90); m.addColorStop(0, 'rgba(230,236,255,.55)'); m.addColorStop(1, 'rgba(160,180,240,0)'); g.fillStyle = m; g.fillRect(x - 90, y - 90, 180, 180); g.fillStyle = '#f7f3e2'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = 'rgba(190,190,190,.35)'; for (const [a, b, r] of [[-5, -4, 3.5], [4, 3, 4], [1, -7, 2.2], [-6, 5, 2.4]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); } }
    const starT = new THREE.CanvasTexture(sc); starT.colorSpace = THREE.SRGBColorSpace; starT.wrapS = skyT.wrapS = THREE.RepeatWrapping; skyT.needsUpdate = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.54), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, depthWrite: false, depthTest: false })); if (painted) marked(dome.material, true); dome.renderOrder = -20; dome.frustumCulled = false; dome.rotation.y = 0.9; dome.layers.enable(1);
    dome.onBeforeRender = (r, sc2, cam) => { dome.position.setFromMatrixPosition(cam.matrixWorld); dome.updateMatrixWorld(true); uClear.value = Math.min(17, reach() * 0.62); }; root.add(dome); nightList.push((n) => { dome.material.map = n ? starT : skyT; });

    // birds over the roofs
    { const P = []; for (const [cx, cy, cz, n] of [[-60, 62, -40, 11], [40, 48, 60, 8], [-130, 70, 60, 9], [90, 55, -90, 7], [-20, 40, 110, 9]]) for (let i = 0; i < n; i++) { const x = cx + (rnd() - 0.5) * 46, y = cy + (rnd() - 0.5) * 16, z = cz + (rnd() - 0.5) * 46, a = rnd() * 6.28, s1 = 0.9 + rnd() * 0.7, c = Math.cos(a) * s1, q = Math.sin(a) * s1, u = 0.25 + rnd() * 0.5; for (const k of [-1, 1]) P.push(x, y, z, x + c * k, y + u, z + q * k, x + c * k * 0.75 - q * 0.28, y + u * 0.7, z + q * k * 0.75 + c * 0.28); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.MeshBasicMaterial({ color: 0x3a3230, side: THREE.DoubleSide }); if (painted) marked(m); const b = new THREE.Mesh(g, m); root.add(b); nightList.push((n) => { b.visible = !n; }); }

    lights = { day: { build: lb, ground: lg }, night: null };
    apply = async () => {
      const want = night;
      if (want && !lights.night) {
        const keys = ['shutter', 'classic', 'brick', 'timber', 'atelier', 'stone', 'home', 'shop'];
        const [b, gr, ...gl] = await Promise.all([pic('light-build-night' + s, { light: true }), pic('light-ground-night' + s, { light: true }), ...keys.map((k) => pic(k + '-glow'))]).catch(() => [lb, lg]);
        lights.night = { build: b, ground: gr }; keys.forEach((k, i) => { if (glows[k]) glows[k].value = gl[i] || null; }); for (const k of ['shop2', 'shop3', 'shop4']) if (glows[k]) glows[k].value = gl[7] || null;
        if (night !== want) return;
      }
      if (want && lights.day.quarter && !lights.night.quarter) { lights.night.quarter = await pic('light-quarter-night' + s, { light: true }).catch(() => lights.day.quarter); if (night !== want) return; }
      const L = want ? lights.night : lights.day; for (const set of ['build', 'ground', 'quarter']) for (const m of lit[set]) m.lightMap = L[set] || lights.day[set];
      uNight.value = want ? 1 : 0; nightList.forEach((f) => f(want)); redraw();
    };
    await apply(); scene.add(root); ready = true; onReady && onReady(); redraw();
    // the houses come with a small light picture (0.8 MB less to wait for); the sharp one follows when the first look around is over
    const later = (f) => setTimeout(f, document.getElementById('city-enter') ? 6500 : 1500);
    if (!small) later(() => pic('light-build-day', { light: true }).then((t) => { const old = lights.day.build; lights.day.build = t; return apply().then(() => old.dispose()); }).catch(() => {}));
    // the museum quarter across the river comes in a moment later
    Promise.all([model('quarter'), pic('light-quarter-day' + s, { light: true })]).then(([m, l]) => { addSet('quarter', m, l); lights.day.quarter = l; quarter = true; return apply(); }).catch((e) => console.warn('quarter', e));
  }
  let apply = () => {}, crowns = [], flats = null, quarter = false; const wallParts = [];
  // the upright house walls, triangle by triangle (the houses lean a little, so a wall is not quite a plane):
  // { x: does it face along x?, d: about where it stands, p: nine numbers, a0, a1 (along the wall), y0, y1 }
  function walls() {
    if (flats) return flats; flats = [];
    for (const [k, g] of wallParts) { const P = g.attributes.position.array, I = g.index.array, least = k === 'plain' ? 2.4 : 0.9; for (let i = 0; i < I.length; i += 3) {
      const p = []; for (let j = 0; j < 3; j++) p.push(P[I[i + j] * 3], P[I[i + j] * 3 + 1], P[I[i + j] * 3 + 2]); const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
      if (l / 2 < least || Math.abs(ny) > l * 0.2 || Math.max(Math.abs(nx), Math.abs(nz)) < l * 0.95) continue; const x = Math.abs(nx) > Math.abs(nz), S = x ? [p[2], p[5], p[8]] : [p[0], p[3], p[6]], D = x ? [p[0], p[3], p[6]] : [p[2], p[5], p[8]], Y = [p[1], p[4], p[7]], d = (D[0] + D[1] + D[2]) / 3;
      if (Math.max(...D.map(Math.abs)) > 108 || Math.max(...S.map(Math.abs)) > 111) continue; flats.push({ x, d, p, a0: Math.min(...S), a1: Math.max(...S), y0: Math.min(...Y), y1: Math.max(...Y) });
    } }
    return flats;
  }
  build().catch((e) => console.warn('town: simple city stays', e));
  return { ready: () => ready, kit: { model, pic }, quarter: () => quarter, root, trees: () => crowns, walls, melt: () => uClear.value, setNight: (n) => { night = n; apply(); } };
}

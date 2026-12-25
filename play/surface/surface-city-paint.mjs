// The painter's eye: how the town is seen and drawn.
// 1) a curvilinear lens (five-point perspective) that bends the edges of the view the way a wide sketch does;
// 2) ink contours found from depth, hatching in the shade, worn plaster, warm light against blue shadow, cool distance, paper grain.
// Artists' own drawings are recognised by a mark in the picture's alpha channel and stay exactly as they were drawn: only the lens applies to them.
import { levels, createPace, createPlacer } from './surface-city-pace.mjs?v=1';
export const lens = { k: 0.16, aspect: 1 };
// screen point -> point in the straight picture that three.js knows, and back
const norm = () => { const a = lens.aspect, r2 = a < 1 ? 1 + a * a : 1 + 1 / (a * a); return 1 + lens.k * r2; };
const rad = (x, y) => { const a = lens.aspect; return a < 1 ? x * x * a * a + y * y : x * x + y * y / (a * a); };
export function toScene(p) { const f = (1 + lens.k * rad(p.x, p.y)) / norm(); p.x *= f; p.y *= f; return p; }
export function toScreen(p) { const n = norm(), X = p.x, Y = p.y; let x = X * n, y = Y * n; for (let i = 0; i < 8; i++) { const f = n / (1 + lens.k * rad(x, y)); x = X * f; y = Y * f; } p.x = x; p.y = y; return p; }

// The paper's unevenness is looked up in one small picture of random greys instead of being worked out four times per point:
// the same soft noise at a fraction of the work, which is what a laptop's built-in graphics needs.
const NOISE = `uniform sampler2D grainMap;
float pH(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float pN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(grainMap,(mod(i,256.)+f+.5)/256.,0.).r; }`;
const grain = { value: null };
function grainPicture(THREE) {
  if (grain.value) return; const d = new Uint8Array(65536); let s = 1; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = (s >> 8) & 255; }
  const t = grain.value = new THREE.DataTexture(d, 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true;
}

// Paint that visitors put on the town (surface-city-brush.mjs): a sharp picture of the streets round the viewer, a coarse one of the whole town,
// and a small table with 24 x 10 patches for every tree crown.
export const AREA = { x: -100, z: -85, size: 200 }, CROWN = { az: 24, up: 10, row: 24, w: 576, h: 320, y: 4.4 };
// House walls are painted on sheets of 7 x 7 m, handed out one by one: a small key picture says which sheet lies on which piece of wall.
export const WALL = { tile: 7, along: 32, up: 5, deep: 110, off: 112, px: 192, pad: 2, cols: 10 };
export const street = { waKey: { value: null }, waMap: { value: null }, waOn: { value: { x: 0, y: 1, z: 0, w: 0 } },  near: { value: null }, far: { value: null }, win: { value: { x: 0, y: 0, z: 22, w: 0 } }, dabs: { value: null }, on: { value: 0 } };
const STREET = `uniform sampler2D stNear,stFar; uniform vec4 stWin;
vec4 streetPaint(vec2 p){ vec4 a=textureLod(stFar,(p-vec2(${AREA.x}.,${AREA.z}.))/${AREA.size}.,0.); vec2 n=(p-stWin.xy)/(stWin.z*2.)+.5, e=min(n,1.-n); float k=smoothstep(0.,.04,min(e.x,e.y)); if(k>0.) a=mix(a,textureLod(stNear,n,0.),k); return a; }
uniform sampler2D waKey,waMap; uniform vec4 waOn;
vec4 wallPaint(vec3 P,vec3 n){ bool x=n.x>n.z; float d=x?P.x:P.z, a=((x?P.z:P.x)+${WALL.off}.)/${WALL.tile}., y=max(P.y,0.)/${WALL.tile}.; if(a<0.||a>=${WALL.along}.||y>=${WALL.up}.||abs(d)>=${WALL.deep}.) return vec4(0.);
  vec2 t=vec2(floor(a),floor(y)); int s=int(texelFetch(waKey,ivec2(int(t.x+t.y*${WALL.along}.),int(floor((d+${WALL.deep}.)*.5))+(x?${WALL.deep}:0)),0).r*255.+.5); if(s==0) return vec4(0.); s-=1;
  vec2 q=vec2(a,y)-t, px=vec2(float(s%${WALL.cols}),float(s/${WALL.cols}))*${WALL.px}.+${WALL.pad}.+q*${WALL.px - 2 * WALL.pad}.; return textureLod(waMap,px/waOn.yz,0.); }`;

// give one town material its hand-drawn surface. kind: wall | roof | ground | leaf | crown | plain
export function inked(m, kind, extra) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (before) before(sh, r);
    sh.vertexShader = 'varying vec3 pW; varying float pZ;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pw=vec4(transformed,1.);\n #ifdef USE_INSTANCING\n pw=instanceMatrix*pw;\n #endif\n pW=(modelMatrix*pw).xyz; pZ=gl_Position.w;' + (kind === 'crown' ? '\n pL=position; vT=aTree; vB=pow(max(dot(instanceColor,vec3(.3,.59,.11)),.0),.4545);' : ''));
    if (kind === 'crown') sh.vertexShader = 'attribute float aTree; varying vec3 pL; varying float vT,vB;\n' + sh.vertexShader;
    const wall = kind === 'wall' ? `
      float big=pN(c*.33+7.)*.6+pN(c*1.1)*.4, fine=pN(c*4.3); float wear=smoothstep(.60,.66,big*.82+fine*.18)*mask*(1.-.72*q.a);
      col=mix(col,col*vec3(.80,.66,.52)+vec3(.03,.01,0.),wear*.85);
      float rim=smoothstep(.565,.60,big*.82+fine*.18)*(1.-smoothstep(.60,.63,big*.82+fine*.18))*mask*(1.-.72*q.a); col*=1.-rim*.34;
      float drip=pN(vec2(c.x*2.7,c.y*.16))*pN(vec2(c.x*.7+3.,c.y*.07)); col*=1.-smoothstep(.34,.72,drip)*.30*mask*(1.-.6*q.a);` : '';
    sh.fragmentShader = 'varying vec3 pW; varying float pZ;\n' + (kind === 'crown' ? 'varying vec3 pL; varying float vT,vB; uniform sampler2D dabs;\n' : STREET) + NOISE + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
    { vec3 col=gl_FragColor.rgb; vec3 gn=normalize(cross(dFdx(pW),dFdy(pW))); vec2 c=abs(gn.y)>.62?pW.xz:(abs(gn.x)>abs(gn.z)?pW.zy:pW.xy);
      #ifdef USE_LIGHTMAP
      float L=dot(lightMapTexel.rgb,vec3(.3,.55,.15))*2.;
      #else
      float L=dot(col,vec3(.3,.55,.15))*1.5;
      #endif
      float lum=dot(col,vec3(.3,.59,.11)); float mask=smoothstep(.30,.50,lum/max(.22,L*.9));
      ${kind === 'crown' ? `if(stOn>.5){ vec3 dL=normalize(pL-vec3(0.,${CROWN.y},0.)+vec3(1e-4)); vec2 lf=floor(vMapUv*7.)+vT, jt=vec2(pH(lf),pH(lf+5.))-.5; int id=int(vT+.5), cx=int(mod(floor((atan(dL.z,dL.x)/6.28319+1.)*${CROWN.az}.+jt.x*1.3),${CROWN.az}.)), cy=int(clamp(floor((dL.y*.5+.5)*${CROWN.up}.+jt.y*1.2),0.,${CROWN.up - 1}.));
        vec4 q=texelFetch(dabs,ivec2((id%${CROWN.row})*${CROWN.az}+cx,(id/${CROWN.row})*${CROWN.up}+cy),0); col=mix(col,q.rgb*clamp(.20+.98*lum/max(vB,.2),.12,1.25),q.a); }`
      : `vec4 q=vec4(0.); if(stWin.w>.5&&abs(gn.y)>.6&&pW.y<1.3&&pW.y>-.9) q=streetPaint(pW.xz);
        ${kind === 'wall' ? `else if(waOn.x>.5&&abs(gn.y)<.3){ q=wallPaint(pW,abs(gn)); ${m.userData.openings ? 'if(q.a>0.) q*=texture2D(waHole,vMapUv).g;' : ''} }` : ''}
        if(q.a>.004){ float li=mix(${kind === 'wall' ? '.72' : '.42'},1.06,smoothstep(.10,.85,L))*mix(1.,.62,paintNight), ed=smoothstep(.10,.40,q.a)*(1.-smoothstep(.40,.88,q.a));
        float gr=.90+.18*pN(c*13.);
        #ifdef USE_MAP
        gr*=clamp(pow((dot(sampledDiffuseColor.rgb,vec3(.3,.59,.11))+.02)/(dot(texture2D(map,vMapUv,4.5).rgb,vec3(.3,.59,.11))+.02),.55),.62,1.22);
        #endif
        col=mix(col,q.rgb/q.a*li*gr*(1.-.14*ed),min(1.,q.a*1.02)); }`}
      ${wall}
      col*=.93+.14*pN(c*.9+3.);
      float shade=1.-smoothstep(.16,.62,L);
      // hatching keeps its spacing on paper: the finer set of lines fades in as you come closer
      float lod=log2(clamp(pZ/${kind === 'leaf' || kind === 'crown' ? '26.' : '20.'},.25,64.)), l0=floor(lod), lf=lod-l0; vec2 w=c+vec2(pN(c*.8),pN(c*.8+9.))*.35*exp2(l0);
      float f0=9./exp2(l0), a0=abs(fract((w.x+w.y*.72)*f0)-.5)*2., a1=abs(fract((w.x+w.y*.72)*f0*.5)-.5)*2., b0=abs(fract((w.x*.62-w.y)*f0*.5)-.5)*2.;
      float brk=.45+.75*pN(c*f0*.32); float ln=mix(smoothstep(.62,.95,a0),smoothstep(.72,.97,a1),lf)*brk, ln2=smoothstep(.72,.98,b0)*brk;
      float dayInk=1.-paintNight*.65; col*=1.-(ln*shade*.36+ln2*smoothstep(.55,1.,shade)*.26)*dayInk;
      // warm where the sun falls, blue where it does not
      vec3 sh2=mix(vec3(.80,.90,1.10),vec3(.94,.97,1.06),paintNight), lt=mix(vec3(1.07,1.005,.90),vec3(1.05,1.,.92),paintNight); col*=mix(sh2,lt,smoothstep(.22,.85,L));
      ${extra || ''}
      gl_FragColor.rgb=col; gl_FragColor.a=min(.42,1./max(pZ,1.1)); }`);
    sh.uniforms.paintNight = paint.night; sh.uniforms.grainMap = grain; if (kind === 'crown') { sh.uniforms.dabs = street.dabs; sh.uniforms.stOn = street.on; } else { sh.uniforms.stNear = street.near; sh.uniforms.stFar = street.far; sh.uniforms.stWin = street.win; sh.uniforms.waKey = street.waKey; sh.uniforms.waMap = street.waMap; sh.uniforms.waOn = street.waOn; if (kind === 'wall' && m.userData.openings) { sh.uniforms.waHole = m.userData.openings; sh.fragmentShader = 'uniform sampler2D waHole;\n' + sh.fragmentShader; } } sh.fragmentShader = 'uniform float paintNight;\n' + (kind === 'crown' ? 'uniform float stOn;\n' : '') + sh.fragmentShader;
  };
  const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ''; const own = m.customProgramCacheKey !== undefined && Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? key() : '';
  m.customProgramCacheKey = () => 'inked-' + kind + (m.userData.openings ? 'o' : '') + own + (extra ? extra.length : 0); m.needsUpdate = true; return m;
}
// a surface that is only marked as town (glass, lamps, sky): no ink, but the lens and the light still know it
export function marked(m, sky) { const before = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (before) before(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=' + (sky ? '0.' : 'min(.42,gl_FragCoord.w)') + ';'); }; m.customProgramCacheKey = () => 'marked' + !!sky; m.needsUpdate = true; return m; }
// a round cord hanging straight down never gets thinner than the picture can show, or it would break up into dashes
const dots = { value: 1e6 };
export function cord(m) { m.onBeforeCompile = (sh) => { sh.uniforms.dots = dots; sh.vertexShader = 'uniform float dots;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float far=-(modelViewMatrix*instanceMatrix*vec4(position,1.)).z, r=length(position.xz); if(r>0.) transformed.xz*=max(1.,1.6*far/(projectionMatrix[1][1]*dots)/r); }'); }; marked(m); m.customProgramCacheKey = () => 'marked-cord'; return m; }
// see-through glows must not disturb the depth mark
export function soft(THREE, m, additive) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.needsUpdate = true; return m; }

const paint = { night: { value: 0 } };
export function createPainter({ THREE, renderer, scene, camera, redraw }) {
  const gl = renderer.getContext(); if (!renderer.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  grainPicture(THREE); const real = renderer.render.bind(renderer), size = new THREE.Vector2(); let on = false;
  const target = (samples) => { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, colorSpace: THREE.SRGBColorSpace }); t.isXRRenderTarget = true; return t; }; // keeps the drawings' own colour blending
  const still = target(4), moving = target(0);
  const U = { grainMap: grain, map: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0 }, asp: { value: 1 }, night: paint.night, dpr: { value: 1 }, inside: { value: 0 }, even: { value: 0 }, dome: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: NOISE + `
    uniform sampler2D map; uniform vec2 px; uniform float k,asp,night,dpr,inside,dome,even; varying vec2 v;
    vec2 bend(vec2 p){ vec2 q=asp<1.?vec2(p.x*asp,p.y):vec2(p.x,p.y/asp); float R=asp<1.?1.+asp*asp:1.+1./(asp*asp); return p*(1.+k*dot(q,q))/(1.+k*R); }
    void main(){ vec2 uv=bend(v)*.5+.5; vec4 c=texture2D(map,uv); vec3 col=min(c.rgb,vec3(1.)); float own=smoothstep(.46,.86,c.a);
      vec2 wob=(vec2(pN(gl_FragCoord.xy/(dpr*11.)),pN(gl_FragCoord.xy/(dpr*11.)+31.))-.5)*1.5*dpr; vec2 u=uv+wob*px, d=px*dpr*(.62+.5*pN(gl_FragCoord.xy/(dpr*38.)));
      vec4 l4=texture2D(map,u-vec2(d.x,0.)), r4=texture2D(map,u+vec2(d.x,0.)), t4=texture2D(map,u+vec2(0.,d.y)), b4=texture2D(map,u-vec2(0.,d.y)); float a=texture2D(map,u).a, l=l4.a, r=r4.a, t=t4.a, b=b4.a;
      // the quick picture has stairs along its edges: there, and only there, a point takes some colour from its neighbours
      if(even>.5){ vec3 m=min((l4.rgb+r4.rgb+t4.rgb+b4.rgb)*.25,vec3(1.)), df=abs(col-m); col=mix(col,m,.62*smoothstep(.05,.22,max(df.r,max(df.g,df.b)))); }
      float mx=max(max(l,r),max(t,b)), mn=min(min(l,r),min(t,b)); float lap=(abs(l+r-2.*a)+abs(t+b-2.*a))/max(mx,.0008);
      float z=1./max(c.a,.0004); float far=smoothstep(60.,330.,z);
      float line=smoothstep(.020,.085,lap)*step(mx,.45); line*=mix(1.,.30,far)*(.62+.5*pN(gl_FragCoord.xy/(dpr*5.)));
      vec3 ink=mix(vec3(.115,.075,.070),vec3(.015,.02,.05),night); 
      vec3 paintC=col;
      // cool, pale distance
      vec3 air=mix(vec3(.66,.79,.77),vec3(.09,.12,.24),night); float sky=step(c.a,.0004); paintC=mix(paintC,air,(1.-sky)*smoothstep(190.,1100.,z)*.72*(1.-inside));
      paintC=mix(paintC,ink,clamp(line,0.,1.)*.80);
      // a little more pigment, darker toward the viewer's feet and the corners, like a framed sheet
      float g=dot(paintC,vec3(.3,.59,.11)); paintC=mix(vec3(g),paintC,1.16); paintC=mix(paintC,paintC*paintC*(3.-2.*paintC),.30);
      vec2 q=v*vec2(.82,.9); float vg=smoothstep(.55,1.5,length(q))*.42+smoothstep(-.35,-1.15,v.y)*.26; paintC*=mix(vec3(1.),vec3(.52,.50,.62),clamp(vg,0.,1.)*(1.-inside*.5));
      float gr=pN(gl_FragCoord.xy/dpr*.9)*.5+pN(gl_FragCoord.xy/dpr*.35+17.)*.5; paintC*=.955+.09*gr;
      gl_FragColor=vec4(mix(paintC,col,own),max(dome,step(.0004,c.a))); }` }));
  quad.frustumCulled = false; const flat = new THREE.Scene(); flat.add(quad); const cam0 = new THREE.Camera();
  const place = createPlacer(THREE); let steps = levels(1), ratio = 0, pace = createPace(steps.length), timer = 0, drawn = false, rest = false, beat = 0;
  // real frames are timed, not redraws: some things in town only move every second frame, and that is not slowness
  (function tick(now) { if (drawn) pace.frame(now - beat, now); drawn = false; beat = now; requestAnimationFrame(tick); })(performance.now());
  function draw(sc, cam) {
    if (!on || sc !== scene || cam !== camera || renderer.getRenderTarget()) return real(sc, cam);
    const r = renderer.getPixelRatio(); if (r !== ratio) { ratio = r; steps = levels(r); pace.count(steps.length); }
    const quiet = rest; rest = false; if (!quiet) drawn = true;
    const step = steps[quiet ? 0 : pace.level], T = step.smooth ? still : moving; renderer.getDrawingBufferSize(size); const s = step.d / r, w = Math.round(size.x * s), h = Math.round(size.y * s);
    if (T.width !== w || T.height !== h) T.setSize(w, h);
    lens.aspect = camera.aspect; U.map.value = T.texture; U.px.value.set(1 / w, 1 / h); U.k.value = lens.k; U.asp.value = lens.aspect; U.dpr.value = Math.max(1, w / Math.max(1, renderer.domElement.clientWidth || innerWidth)); U.even.value = step.smooth ? 0 : 1; dots.value = step.smooth ? 1e6 : h; U.inside.value = /in-gallery|in-museum/.test(document.body.className) ? 1 : 0;
    const auto = scene.matrixWorldAutoUpdate; if (auto) { place(scene); scene.matrixWorldAutoUpdate = false; }
    try { renderer.setRenderTarget(T); renderer.clear(); real(sc, cam); } finally { scene.matrixWorldAutoUpdate = auto; }
    renderer.setRenderTarget(null); real(flat, cam0);
    clearTimeout(timer); if (!quiet && pace.level) timer = setTimeout(() => { rest = true; redraw(); }, 170); // the finest picture whenever the view comes to rest
  }
  renderer.render = draw;
  // let the graphics card prepare every material without stopping the page (three waits for it in the background)
  function warm() { const was = renderer.getRenderTarget(); renderer.getDrawingBufferSize(size); if (still.width < 8) still.setSize(Math.max(8, size.x), Math.max(8, size.y)); renderer.setRenderTarget(still); let p; try { p = renderer.compileAsync(scene, camera); } catch (e) { p = Promise.resolve(); } renderer.setRenderTarget(was); return p; }
  return { warm, start() { on = true; redraw(); }, skyReady() { U.dome.value = 1; }, setNight(n) { paint.night.value = n ? 1 : 0; }, active: () => on, low: () => pace.level > 0, level: () => pace.level };
}

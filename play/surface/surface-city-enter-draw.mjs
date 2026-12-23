// The drawing you see while the city loads: horizon, vanishing point, pencil, then watercolour, then a hole in the wet paper with the real city behind it.
// It is the city's own first view (VIEWS.dawn in surface-city.mjs), traced from the 3D town by tools/city-enter, so the drawing and the town lie exactly on each other.
// Runs in a worker of its own, so it keeps moving while the page is busy building the town; without workers it runs in the page.
const LENS = 0.16; // the same bend as surface-city-paint.mjs
const norm = (a) => 1 + LENS * (a < 1 ? 1 + a * a : 1 + 1 / (a * a));
const bend = (x, y, a) => LENS * (a < 1 ? x * x * a * a + y * y : x * x + y * y / (a * a));
// a point of the screen (-1..1, aspect a) -> the same point of the town in the stored picture (-1..1, aspect b)
export function onPicture(x, y, a, b) {
  const f = (1 + bend(x, y, a)) / norm(a), X = x * f * a / b, Y = y * f, n = norm(b); let u = X * n, v = Y * n;
  for (let i = 0; i < 10; i++) { const q = n / (1 + bend(u, v, b)); u = X * q; v = Y * q; } return [u, v];
}
// horizon and perspective lines of both pictures (tools/city-enter/trace.py): they are here, not in a file, so the pencil starts at once
export const GUIDES = {tall:{w:900,h:1500,vp:[0.3773,0.2338],horizon:[-310,401,-221,390,-131,381,-40,372,53,365,147,358,243,354,340,351,437,349,535,350,632,353,728,357,823,363,916,370,1007,379,1098,388,1187,398],guides:[[340,351,347,381,350,396,354,411,358,430,364,456,368,472,372,490,377,512,383,537,390,566,397,599,407,638,417,684,430,737,444,798,461,868,480,949,501,1039,525,1139,551,1249,580,1367,610,1493,642,1624],[340,351,342,381,344,396,345,411,347,430,349,456,351,472,352,491,354,512,357,537,359,566,363,600,367,639,371,685,376,738,383,799,390,870,399,951,410,1042,421,1143,435,1255,450,1375,466,1503,483,1637],[340,351,348,381,352,396,356,411,361,430,368,456,373,472,378,490,384,512,390,537,398,566,408,599,418,638,431,684,445,737,462,798,481,868,503,948,528,1038,555,1138,585,1247,617,1364,651,1489,687,1619],[340,351,341,381,342,396,342,411,343,430,345,456,346,472,346,491,348,512,349,537,351,566,353,600,355,639,358,685,361,738,365,799,370,870,376,951,383,1042,391,1144,401,1256,411,1376,423,1504,436,1640],[340,351,356,381,365,396,373,410,383,430,397,455,406,471,416,490,428,511,441,536,457,565,475,598,496,637,520,682,548,735,580,795,616,864,656,942,700,1029,748,1124,800,1227,854,1337,912,1453,971,1573,1032,1699],[340,351,333,381,329,397,326,411,321,431,316,457,312,473,308,492,303,513,298,539,292,568,285,602,277,641,268,687,258,740,247,801,234,872,220,953,206,1043,190,1145,174,1255,158,1375,141,1503,124,1639],[340,351,362,374,374,386,385,397,399,412,418,432,430,445,444,459,460,476,478,495,499,518,524,544,552,575,585,611,622,652,665,700,714,756,769,819,830,891,896,971,968,1058],[340,351,327,375,317,392,310,406,301,424,288,447,281,462,272,479,262,499,250,522,236,549,221,580,203,617,182,659,159,709,132,767,102,833,69,910,32,996,-8,1094,-51,1202,-97,1321],[340,351,362,381,374,396,385,410,399,429,408,441,418,455,430,471,444,490,460,511,478,536,499,565,524,598,552,637,584,682,620,734,662,793,709,860,760,936,816,1020,877,1111,941,1209,1008,1312],[340,351,327,381,320,397,314,412,306,431,295,458,288,474,281,493,272,514,262,540,250,569,237,603,222,642,205,688,185,741,163,803,139,873,112,952,83,1042,52,1141,19,1249,-15,1366,-51,1491,-89,1623],[340,351,376,372,394,383,412,394,435,408,449,417,466,427,484,438,506,452,531,468,560,486,593,508,631,533,675,562,725,595,781,634,843,678,913,728,989,785],[340,351,313,374,300,385,287,396,270,411,248,431,234,443,219,457,201,474,180,493,157,515,129,541,98,571,63,606,22,646,-23,692,-75,746,-132,807]]},wide:{w:1920,h:1080,vp:[0.4575,0.2268],horizon:[-715,339,-561,327,-425,316,-190,298,-87,290,10,283,102,277,273,266,354,262,433,258,510,254,660,249,733,247,806,246,878,245,1023,245,1095,246,1168,247,1241,248,1390,253,1467,257,1545,261,1625,265,1795,275,1885,282,1981,288,2082,296,2311,314,2444,324,2593,336],guides:[[878,245,884,268,888,286,893,306,897,326,903,352,907,367,911,386,916,407,922,432,929,460,937,493,945,531,956,574,968,625,981,683,997,750,1015,827,1036,914,1059,1013,1086,1123],[878,245,881,268,882,286,884,306,886,326,889,352,891,368,892,386,895,407,897,432,900,460,903,493,907,531,912,575,917,626,923,685,931,752,939,830,949,918,960,1018,972,1130],[878,245,885,268,890,285,895,306,901,326,908,351,912,367,917,386,923,407,929,432,937,460,946,493,957,530,969,574,982,625,998,683,1017,750,1038,826,1061,913,1088,1011,1118,1120,1151,1241],[878,245,880,268,881,286,882,306,883,326,885,352,886,368,887,386,888,407,890,432,892,460,894,493,896,531,899,575,902,626,906,685,911,753,917,830,923,919,930,1019,939,1132],[878,245,891,268,900,285,907,298,916,315,928,337,936,351,944,367,954,385,965,407,978,431,993,459,1010,492,1030,529,1053,572,1079,622,1110,679,1144,745,1183,819,1226,903,1275,997,1328,1100,1386,1214],[878,245,874,268,870,286,866,306,862,326,857,352,854,368,850,387,846,408,841,433,835,461,829,494,821,533,813,577,803,628,793,688,780,756,766,834,751,923,733,1024,715,1138],[878,245,895,263,908,277,923,293,937,308,956,328,967,341,980,355,996,372,1013,391,1034,414,1057,440,1084,469,1116,504,1152,544,1193,591,1240,644,1294,705,1355,775,1423,854,1499,942,1583,1040,1674,1147],[878,245,869,263,862,277,854,293,846,309,836,330,830,342,823,357,814,374,804,394,793,417,780,443,765,474,748,510,728,552,705,601,678,658,648,724,613,801,573,889,528,991,478,1106,421,1237],[878,245,895,268,904,280,917,298,929,315,946,337,956,351,967,367,980,385,995,406,1013,431,1033,459,1056,491,1083,528,1113,571,1148,620,1188,676,1232,741,1283,813,1339,894,1401,984,1468,1083,1541,1191],[878,245,869,269,862,286,854,307,847,326,837,352,830,368,823,387,815,409,806,433,795,462,782,495,768,534,751,578,733,630,711,689,687,757,659,835,628,924,594,1025,556,1137],[878,245,905,262,919,271,932,279,949,290,971,304,985,313,1001,323,1019,335,1040,348,1064,364,1092,382,1124,403,1160,427,1202,455,1250,487,1305,524,1367,566,1436,614,1514,668,1600,729,1695,797,1799,871,1910,952,2030,1039,2157,1133],[878,245,859,262,845,275,834,285,820,298,802,314,790,325,777,337,762,351,744,367,724,386,701,408,674,433,643,463,607,497,566,537,518,583,464,637,402,698,332,770,252,851,163,943,64,1047,-46,1164]]}};
export const pick = (w, h) => (w / h < 0.62 ? 'tall' : 'wide');
// where everything stands at a moment: line 0..1 (pencil), wash (how far the colour has run), open (how far the city shows)
export function step(s, dt, now) {
  const t = (now - s.t0) / 1000, fast = s.hurry ? 2.2 : 1;
  s.rule = Math.min(1, s.rule + dt / 1.5 * fast);
  if (s.lines && s.rule > 0.45) s.line = Math.min(1, s.line + dt / 2.8 * fast);
  if (s.colour && s.line > 0.42) { const goal = s.finish ? 1.5 : 0.24 + 0.62 * s.progress + 0.12 * (1 - Math.exp(-t / 9)), v = s.finish ? 0.95 * fast : 0.36; s.wash += Math.min(v * dt, Math.max(0, goal - s.wash)); }
  if (s.finish && s.line > 0.86 && (s.wash > 0.9 || !s.colour)) s.open += dt * (0.22 + 1.25 * Math.min(1, s.open * 1.6 + 0.1)) * (s.hurry ? 1.25 : 1);
  return s;
}
const VS = 'attribute vec2 p; attribute vec2 q; varying vec2 v,u; void main(){ v=p; u=q*.5+.5; gl_Position=vec4(p,0.,1.); }';
const FS = `precision highp float; varying vec2 v,u; uniform sampler2D col,ink; uniform vec2 vp,size; uniform float asp,rule,line,wash,open,night,has,far,dpr;
float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 s=vec2(v.x*asp,v.y), d=s-vec2(vp.x*asp,vp.y); float r=length(d)/far; vec2 g=gl_FragCoord.xy/dpr;
  float blot=n(s*3.1+5.)*.5+n(s*7.3)*.3+n(s*19.)*.2, grain=n(g*.9)*.5+n(g*.33+17.)*.5, fibre=n(vec2(g.x*.05,g.y*.6));
  vec3 paper=mix(vec3(.957,.925,.858),vec3(.082,.115,.225),night); paper*=.965+.05*grain+.02*fibre;
  vec3 c=paper; float deep=0.;
  if(has>.5&&wash>0.){ float f=wash*1.16-r+(blot-.5)*.34; float wet=smoothstep(0.,.018,f); deep=smoothstep(.02,.34,f); vec3 k=texture2D(col,u).rgb;
    vec3 thin=mix(paper,k,.50+.12*grain); vec3 full=k; c=mix(paper,mix(thin,full,deep),wet); c*=1.-wet*(1.-smoothstep(.0,.045,f))*mix(.20,-.25,night)*(1.-smoothstep(1.,1.3,wash)); }
  vec4 i=texture2D(ink,u); if(i.a>.01){ float at=i.r/i.a, guide=i.g/i.a, go=mix(line,rule,step(.5,guide))*1.03, seen=smoothstep(at-.004,at+.010,go), fresh=1.-smoothstep(0.,.07,go-at);
    float a=i.a*seen*(.66+.55*grain); vec3 lead=mix(vec3(.20,.165,.155),vec3(.93,.90,.80),night), orange=mix(vec3(.84,.40,.17),vec3(1.,.62,.32),night);
    a*=mix(1.-.80*deep,(1.-.93*deep)*(1.-.45*smoothstep(.55,1.,line)),guide); a=min(1.,a*(1.+.5*fresh)); c=mix(c,mix(lead,orange,guide),a); }
  float dot0=length(d)*size.y*.5/dpr; float on=smoothstep(0.,.08,rule)*(1.-smoothstep(.5,.8,line)); c=mix(c,mix(vec3(.84,.40,.17),vec3(1.,.62,.32),night),on*(1.-smoothstep(3.2,4.4,dot0)));
  float ring=on*(1.-smoothstep(.6,1.8,abs(dot0-9.-rule*26.)))*(1.-smoothstep(.5,1.,rule)); c=mix(c,mix(vec3(.84,.40,.17),vec3(1.,.62,.32),night),ring*.7);
  float o=open*1.2-r+(blot-.5)*.26-.06, hole=smoothstep(0.,.05,o); float rim=smoothstep(-.10,0.,o)*(1.-hole)*step(.001,open); c=mix(c,mix(vec3(1.,.95,.80),vec3(1.,.86,.56),night),rim*.75);
  float a=1.-hole; gl_FragColor=vec4(c*a,a); }`;
export function createDraw(canvas, o, tell) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
  const U = {}; for (const k of ['col', 'ink', 'vp', 'size', 'asp', 'rule', 'line', 'wash', 'open', 'night', 'has', 'far', 'dpr']) U[k] = gl.getUniformLocation(P, k);
  const tex = (unit, src) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return t; };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1); tex(0); tex(1);
  const buf = gl.createBuffer(), NX = 16, NY = 28; gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (const [k, off] of [['p', 0], ['q', 8]]) { const l = gl.getAttribLocation(P, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 16, off); }
  let W = o.w, H = o.h, dpr = o.dpr, dead = false, raf = 0, count = 0, begun = false, opened = false;
  const s = { t0: 0, rule: 0, line: 0, lines: false, wash: 0, open: 0, progress: 0, finish: false, hurry: false, colour: false }, kind = pick(W, H), data = { ...GUIDES[kind], lines: [] };
  function fit() {
    const cap = Math.min(1, Math.sqrt(1.5e6 / (W * H * dpr * dpr))), k = dpr * cap; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U.dpr, k); gl.uniform2f(U.size, canvas.width, canvas.height);
    const a = W / H, b = data.w / data.h, V = [], at = (i, j) => { const x = i / NX * 2 - 1, y = j / NY * 2 - 1, [u, v] = onPicture(x, y, a, b); V.push(x, y, u, -v); };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) at(i + x, j + y);
    count = V.length / 4; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    // the vanishing point on this screen: walk back from the picture
    const X = data.vp[0] * 2 - 1, Y = 1 - data.vp[1] * 2; let x = X, y = Y; for (let i = 0; i < 14; i++) { const [u, v] = onPicture(x, y, a, b); x += (X - u) * 0.8 * b / a; y += (Y - v) * 0.8; }
    gl.uniform2f(U.vp, x, y); gl.uniform1f(U.asp, a); gl.uniform1f(U.far, Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => Math.hypot((i - x) * a, j - y))));
  }
  // every stroke is painted once; its red says when the pencil gets there, its green whether it is a perspective line
  function ink() {
    const k = Math.min(1.45, Math.max(1, H * dpr / data.h)), c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.round(data.w * k), Math.round(data.h * k)) : Object.assign(document.createElement('canvas'), { width: Math.round(data.w * k), height: Math.round(data.h * k) }), g = c.getContext('2d'); g.scale(k, k); g.lineCap = 'round';
    const px = data.h / H; // one screen pixel in the picture
    const run = (l, from, t0, len, green, alpha, w, taper) => { const n = (l.length - from) / 2; for (let i = 1; i < n; i++) { const j = from + i * 2, f = i / n; g.strokeStyle = `rgba(${Math.round(Math.min(254, t0 + len * f))},${green},0,${alpha})`; g.lineWidth = w * (taper ? 0.75 + 0.55 * Math.sin(Math.PI * (0.15 + 0.7 * f)) : 1); g.beginPath(); g.moveTo(l[j - 2], l[j - 1]); g.lineTo(l[j], l[j + 1]); g.stroke(); } };
    for (const l of data.lines) run(l, 3, l[0], l[1], 0, 0.42 + l[2] * 0.055, (0.62 + l[2] * 0.075) * px, true);
    const H2 = data.horizon, m = H2.length / 2, V = data.vp[0] * data.w; for (let i = 1; i < m; i++) { const t = 6 + 110 * Math.abs((H2[i * 2] - V) / data.w); g.strokeStyle = `rgba(${Math.round(Math.min(254, t))},255,0,.8)`; g.lineWidth = 1.35 * px; g.beginPath(); g.moveTo(H2[i * 2 - 2], H2[i * 2 - 1]); g.lineTo(H2[i * 2], H2[i * 2 + 1]); g.stroke(); }
    data.guides.forEach((l, i) => run(l, 0, 46 + i * 7, 122, 255, 0.75, 1.0 * px, false));
    return c;
  }
  function frame(now) {
    if (dead) return; raf = req(frame); if (!begun) { begun = true; s.t0 = s.last = now; tell('start'); }
    const dt = Math.min(0.05, (now - s.last) / 1000); s.last = now; if (o.still) { s.rule = s.line = 1; if (s.colour) s.wash = 1.5; if (s.finish) s.open = 2; } else step(s, dt, now);
    if (s.open > 0 && !opened) { opened = true; tell('open'); }
    gl.uniform1f(U.rule, s.rule); gl.uniform1f(U.line, s.line); gl.uniform1f(U.wash, s.wash); gl.uniform1f(U.open, s.open); gl.uniform1f(U.night, o.night ? 1 : 0); gl.uniform1f(U.has, s.colour ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, count);
    if (s.open > 1.15) { stop(); tell('done'); }
  }
  const req = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 16));
  function stop() { if (dead) return; dead = true; if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const x = gl.getExtension('WEBGL_lose_context'); if (x) setTimeout(() => x.loseContext(), 60); }
  gl.uniform1i(U.col, 0); gl.uniform1i(U.ink, 1); fit(); tex(1, ink());
  const soon = { priority: 'high' };
  fetch(o.base + kind + '.json?v=1', soon).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { if (dead) return; data.lines = d.lines; tex(1, ink()); s.lines = true; }).catch(() => { s.lines = true; s.line = 1; });
  fetch(o.base + kind + (o.night ? '-night' : '-day') + '.webp?v=1', soon).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => createImageBitmap(b)).then((b) => { if (dead) return; tex(0, b); s.colour = true; if (b.close) b.close(); }).catch(() => { /* the pencil drawing is enough */ });
  raf = req(frame);
  return { set(m) { if (m.progress != null) s.progress = Math.max(s.progress, m.progress); if (m.finish) s.finish = true; if (m.hurry) s.hurry = true; if (m.w && !dead) { W = m.w; H = m.h; fit(); } }, stop, state: s };
}
// inside a worker
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let d = null; const tell = (k, v) => self.postMessage({ k, v });
  self.onmessage = (e) => { const m = e.data; if (m.canvas) { try { d = createDraw(m.canvas, m, tell); } catch (x) { tell('fail', String(x)); } } else if (d) { if (m.stop) d.stop(); else d.set(m); } };
}

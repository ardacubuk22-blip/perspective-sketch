// Render-mode finishing passes for Surface, built on plain Three.js (no extra libraries):
//  · Glow: only glowing strokes (Glow brush, Bulbs, Sparkle stamps, or every stroke with Neon ink)
//    are drawn into a small buffer, blurred at three sizes and laid over the picture. Paper never glows,
//    so it works on light paper as well as dark, unlike a brightness-threshold bloom.
//  · Depth of field: a depth pass and a blurred copy are mixed by distance from the focus point
//    (the orbit centre, as in Feather), so near and far lines soften like a camera lens.
export const GLOW_LAYER = 1;

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BLUR = `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
void main(){ vec4 c = texture2D(tex, vUv) * 0.227027;
  c += (texture2D(tex, vUv + dir * 1.3846) + texture2D(tex, vUv - dir * 1.3846)) * 0.316216;
  c += (texture2D(tex, vUv + dir * 3.2308) + texture2D(tex, vUv - dir * 3.2308)) * 0.070270;
  gl_FragColor = c; }`;
const COMP = `#include <packing>
uniform sampler2D tMain, tBlur, tDepth, tG1, tG2, tG3; uniform float glow, dof, focus, range, near, far, light, keyBg; uniform vec3 bgs, bgl; uniform vec2 px; varying vec2 vUv;
float viewZ(float d){ return perspectiveDepthToViewZ(d, near, far); }
void main(){
  vec4 c = texture2D(tMain, vUv); float cover = c.a;
  // see-through mode: the scene was drawn over clear (premultiplied black), so lay the paper colour under it here
  if (keyBg > 0.5) c.rgb += bgl * (1.0 - cover);
  if (dof > 0.0) {
    // nearest depth around the pixel: thin lines keep their own depth at their soft edges
    float d = unpackRGBAToDepth(texture2D(tDepth, vUv));
    d = min(d, unpackRGBAToDepth(texture2D(tDepth, vUv + vec2(px.x, 0.0) * 2.0)));
    d = min(d, unpackRGBAToDepth(texture2D(tDepth, vUv - vec2(px.x, 0.0) * 2.0)));
    d = min(d, unpackRGBAToDepth(texture2D(tDepth, vUv + vec2(0.0, px.y) * 2.0)));
    d = min(d, unpackRGBAToDepth(texture2D(tDepth, vUv - vec2(0.0, px.y) * 2.0)));
    float z = d >= 0.9999 ? far : -viewZ(d);
    float coc = clamp(abs(z - focus) / range, 0.0, 1.0) * dof;
    vec4 bl = texture2D(tBlur, vUv); if (keyBg > 0.5) bl.rgb += bgl * (1.0 - bl.a);
    c.rgb = mix(c.rgb, bl.rgb, smoothstep(0.0, 1.0, coc));
  }
  if (glow > 0.0) {
    vec3 g = texture2D(tG1, vUv).rgb * 0.9 + texture2D(tG2, vUv).rgb * 0.8 + texture2D(tG3, vUv).rgb * 0.7;
    g *= glow * (light > 0.5 ? 1.6 : 1.0);
    // light paper: screen blend keeps colours; dark paper: add light
    c.rgb = light > 0.5 ? 1.0 - (1.0 - c.rgb) * (1.0 - clamp(g, 0.0, 1.0)) : c.rgb + g;
  }
  gl_FragColor = vec4(c.rgb, 1.0);
  #include <colorspace_fragment>
  // v26/v27: on screen the canvas stays see-through where nothing is drawn, so paper behind it shows with Glow or
  // Depth blur on. Drawn things keep their real coverage (solid stays solid); only light spilling past them, like a
  // glow halo or a blurred edge, is turned into see-through light against the paper colour. Exports pass keyBg = 0.
  if (keyBg > 0.5) {
    vec3 C = gl_FragColor.rgb, dd = C - bgs, lim = mix(bgs, 1.0 - bgs, step(0.0, dd)), t = abs(dd) / max(lim, vec3(0.001));
    float a = clamp(max(cover, max(t.r, max(t.g, t.b))), 0.0, 1.0);
    gl_FragColor = vec4(max(C - bgs * (1.0 - a), vec3(0.0)), a);
  }
}`;

export class SurfacePost {
  constructor(THREE, renderer) {
    this.T = THREE; this.r = renderer;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.blur = new THREE.ShaderMaterial({ uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: BLUR, depthTest: false, depthWrite: false });
    this.comp = new THREE.ShaderMaterial({ uniforms: { tMain: { value: null }, tBlur: { value: null }, tDepth: { value: null }, tG1: { value: null }, tG2: { value: null }, tG3: { value: null },
      px: { value: new THREE.Vector2() }, glow: { value: 0 }, dof: { value: 0 }, focus: { value: 10 }, range: { value: 6 }, near: { value: 0.05 }, far: { value: 500 }, light: { value: 1 }, keyBg: { value: 0 }, bgs: { value: new THREE.Vector3(1, 1, 1) }, bgl: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: VS, fragmentShader: COMP, depthTest: false, depthWrite: false });
    this.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    this.rts = {}; this.w = 0; this.h = 0;
  }
  rt(name, w, h, opt = {}) {
    const T = this.T; let t = this.rts[name];
    if (!t || t.width !== w || t.height !== h) { t?.dispose(); t = this.rts[name] = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, colorSpace: T.LinearSRGBColorSpace, ...opt }); }
    return t;
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  blurInto(src, a, b, px) { // separable blur: src → a (horizontal) → b (vertical)
    this.blur.uniforms.tex.value = src.texture; this.blur.uniforms.dir.value.set(px / a.width, 0); this.pass(this.blur, a);
    this.blur.uniforms.tex.value = a.texture; this.blur.uniforms.dir.value.set(0, px / b.height); this.pass(this.blur, b);
  }
  render(scene, camera, o) {
    const T = this.T, r = this.r, size = r.getDrawingBufferSize(new T.Vector2()), W = Math.max(2, size.x), H = Math.max(2, size.y);
    const keepClear = r.getClearColor(new T.Color()), keepA = r.getClearAlpha(), keepBg = scene.background, keepLayers = camera.layers.mask;
    const main = this.rt('main', W, H, { samples: 4 });
    r.setClearColor(o.bg, o.keyBg ? 0 : 1); r.setRenderTarget(main); r.clear(); r.render(scene, camera);
    const u = this.comp.uniforms; u.tMain.value = main.texture; u.glow.value = o.glow; u.dof.value = o.dof; u.light.value = o.light ? 1 : 0; u.keyBg.value = o.keyBg ? 1 : 0; if (o.bgs) u.bgs.value.set(o.bgs.r, o.bgs.g, o.bgs.b); const bl = new T.Color(o.bg); u.bgl.value.set(bl.r, bl.g, bl.b);
    if (o.glow > 0) {
      const g0 = this.rt('g0', W >> 1, H >> 1), ga = this.rt('ga', W >> 2, H >> 2), g1 = this.rt('g1', W >> 2, H >> 2), gb = this.rt('gb', W >> 3, H >> 3), g2 = this.rt('g2', W >> 3, H >> 3), gc = this.rt('gc', W >> 4, H >> 4), g3 = this.rt('g3', W >> 4, H >> 4);
      camera.layers.set(GLOW_LAYER); scene.fog && (this.fog = scene.fog, scene.fog = null);
      r.setClearColor(0x000000, 1); r.setRenderTarget(g0); r.clear(); r.render(scene, camera);
      if (this.fog) { scene.fog = this.fog; this.fog = null; }
      camera.layers.mask = keepLayers;
      this.blurInto(g0, ga, g1, 1.5); this.blurInto(g1, gb, g2, 2); this.blurInto(g2, gc, g3, 2.5);
      u.tG1.value = g1.texture; u.tG2.value = g2.texture; u.tG3.value = g3.texture;
    }
    if (o.dof > 0) {
      const dW = W, dH = H, depth = this.rt('depth', dW, dH, { type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), ba = this.rt('ba', W >> 2, H >> 2), bb = this.rt('bb', W >> 2, H >> 2), bc = this.rt('bc', W >> 2, H >> 2);
      scene.overrideMaterial = this.depthMat; r.setClearColor(0xffffff, 1); r.setRenderTarget(depth); r.clear(); r.render(scene, camera); scene.overrideMaterial = null;
      this.blurInto(main, ba, bb, 1.0); this.blurInto(bb, ba, bc, 1.6); this.blurInto(bc, ba, bb, 2.2); u.tBlur.value = bb.texture;
      u.tDepth.value = depth.texture; u.px.value.set(1 / dW, 1 / dH); u.focus.value = o.focus; u.range.value = o.range; u.near.value = camera.near; u.far.value = camera.far;
    }
    this.pass(this.comp, null);
    r.setClearColor(keepClear, keepA); scene.background = keepBg;
  }
}

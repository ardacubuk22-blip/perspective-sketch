// How finely the town is painted while things move. A phone packs two or three dots into every point of the page, so it can drop half of them unseen;
// a laptop screen has one, and dropping any shows. So the steps are counted in dots per point of the page, never below what the eye accepts.
//   levels(ratio) → [{ d: dots per point, smooth: edges smoothed by the graphics card }], best first
export function levels(ratio) {
  const full = Math.min(2, ratio), light = Math.min(full, Math.max(1, ratio * 0.55)), l = [{ d: full, smooth: true }, { d: light, smooth: false }];
  if (ratio < 1.5) l.push({ d: Math.max(0.8, light * 0.8), smooth: false });
  return l;
}
const N = 20, SLOW = 28, QUICK = 19.5;
// One number in: how long the last drawn frame took. One out: which level to paint the next one at.
export function createPace(count) {
  let level = 0, gaps = [], quick = 0, first = 0, hold = 0, back = 0, wait = 7500;
  const go = (l) => { level = l; gaps = []; quick = 0; };
  return {
    get level() { return level; },
    count(n) { count = n; if (level >= n) go(n - 1); },
    frame(ms, now) {
      if (!(ms > 0) || ms > 1500) return level; // a pause or a hidden page says nothing
      gaps.push(ms); if (gaps.length < N) return level;
      const mid = [...gaps].sort((a, b) => a - b)[N >> 1]; gaps = [];
      if (mid > SLOW && now >= hold) {
        if (level === 0) first = mid;
        if (level < count - 1) { go(level + 1); wait = Math.min(120000, wait * 2); back = now + wait; }
        else if (level && mid > first * 0.9) { hold = now + 30000; go(0); } // the lightest picture was no quicker: something else is slow, so the good picture comes back
        return level;
      }
      if (mid < QUICK && level > 0 && now >= back) { if (++quick >= 4) go(level - 1); } else quick = 0;
      return level;
    },
  };
}
// three.js works out the place of every object again for every picture, also of the many thousand single strokes that are hidden because
// their page is drawn as one piece. This does the same work but leaves a hidden stroke alone until its page moves or it is shown again.
export function createPlacer(THREE) {
  const base = THREE.Object3D.prototype.updateMatrixWorld, old = new Float64Array(16);
  function place(o, force, moved) {
    const kids = o.children, n = kids.length;
    if (!n && !o.visible && !moved) return;
    if (o.updateMatrixWorld !== base) { o.updateMatrixWorld(force); return; }
    if (o.matrixAutoUpdate) o.updateMatrix();
    let own = false;
    if (o.matrixWorldNeedsUpdate || force) {
      if (o.matrixWorldAutoUpdate) {
        const w = o.matrixWorld, e = w.elements; if (n) for (let i = 0; i < 16; i++) old[i] = e[i];
        if (o.parent === null) w.copy(o.matrix); else w.multiplyMatrices(o.parent.matrixWorld, o.matrix);
        if (n) for (let i = 0; i < 16; i++) if (old[i] !== e[i]) { own = true; break; }
      }
      o.matrixWorldNeedsUpdate = false; force = true;
    }
    for (let i = 0; i < n; i++) place(kids[i], force, own);
  }
  return (scene) => place(scene, false, false);
}

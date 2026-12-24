// "My street": what the learner drew in Chapter 1, shown inside the city. Reads the lessons' own
// storage through learn/horizon/street.js (the same painter the lessons use); it never writes progress.
const KEYS = ['horizon', 'road', 'volume', 'windows-doors', 'first-house'];
const PARAMS = ['view', 'lesson', 'lessonKey', 'street', 'exhibit'];
const CSS = `
.lessons-dialog{width:min(640px,calc(100% - 22px));max-height:calc(100dvh - 24px);overflow:auto;padding:14px;border:1px solid #d5d2c4;border-radius:20px;background:#faf5e9;color:#17483e;font:15px/1.45 system-ui;pointer-events:auto}
.lessons-dialog::backdrop{background:#142e2bd9}
.lessons-dialog header{display:flex;justify-content:space-between;align-items:center;gap:10px}
.lessons-dialog h2{margin:0;font:26px Georgia}
.lessons-dialog button,.lessons-dialog header+div a{min-height:44px;border:1px solid #b1c2b8;border-radius:22px;background:#fffaf0;color:#17483e;padding:10px 14px;font:600 14px system-ui;cursor:pointer}
.lessons-dialog .street-report canvas,.lessons-dialog figure canvas{display:block;width:100%;border-radius:12px}
.lessons-dialog .street-report>a{display:inline-flex;align-items:center;margin:8px 0;background:#14554c;color:#fff;text-decoration:none}
.lessons-dialog summary{cursor:pointer;padding:12px 0}
.lessons-dialog figure{margin:16px 0}.lessons-dialog figcaption{margin:8px 0}.lessons-dialog figure button{background:#14554c;color:white}.lessons-dialog .street-report>a{padding:10px 14px}
.lessons-dialog .note{font-size:13px;opacity:.8}`;

const json = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch { return null; } };
// the same rule as the lesson pages, so the city shows the same learner's street
export function isKid(session, local) {
  try { return session.getItem('ps.horizon.kids') === '1' || ['kid', 'kids'].includes(json(local, 'ps-proto-v1')?.mode); } catch { return true; }
}
// which lesson the visitor came for, from the address the lesson pages use
export function arrival(search, hash = '') {
  const q = new URLSearchParams(search), exhibit = q.get('exhibit');
  const key = [q.get('street'), q.get('lessonKey'), exhibit].find((k) => KEYS.includes(k)) || (q.get('lesson') === 'op.horizon' ? 'horizon' : null);
  return { open: !!(q.get('lesson') || q.get('street') || exhibit || hash === '#gallery'), lesson: key ? KEYS.indexOf(key) : -1, exhibit };
}
export function started(local, kid) {
  const pre = 'ps.preview.' + (kid ? 'kd' : 'op') + '.';
  return KEYS.some((k, i) => { const v = json(local, pre + k); return v?.done === true || (i ? v?.n > 0 : json(local, pre + k + '.draft.v1')?.phase > 0); });
}

let loading;
function painter() {
  if (window.streetStudy) return Promise.resolve(window.streetStudy);
  return loading ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = new URL('../../learn/horizon/street.js', import.meta.url).href;
    s.onload = () => ok(window.streetStudy);
    s.onerror = () => { loading = null; s.remove(); fail(new Error('street.js')); };
    document.head.append(s);
  });
}

// Stable references, not a second drawing database. The lesson remains the source of truth.
export function lessonArtworkId(kid, key) {
  return [...KEYS, 'box'].includes(key) ? 'lesson:' + (kid ? 'kd' : 'op') + ':' + key : null;
}
export async function lessonWorks(kid, study) {
  study ||= await painter();
  return study.drawings(kid).flatMap(work => {
    const id = lessonArtworkId(kid, work.key);
    if (!id) return [];
    const canvas = document.createElement('canvas');
    canvas.width = 520; canvas.height = 390;
    study.drawStudy(canvas, work);
    return [{ id, title: work.name, image: canvas.toDataURL('image/png'), source: 'lesson' }];
  });
}

export function startLessons({ ui, toast, openAtelier }) {
  const from = arrival(location.search, location.hash), kid = isKid(sessionStorage, localStorage);
  // the address has done its job: a reload should not open the window again
  const url = new URL(location.href);
  if (PARAMS.some((p) => url.searchParams.has(p))) { PARAMS.forEach((p) => url.searchParams.delete(p)); url.hash = ''; history.replaceState(history.state, '', url); }
  // My street remains reachable even before the first lesson has started.
  const el = (tag, text, parent) => { const e = document.createElement(tag); if (text) e.textContent = text; parent.append(e); return e; };
  el('style', CSS, document.head);
  let dialog = null;
  async function open(lesson = -1, exhibit = null) {
    let study;
    try { study = await painter(); } catch { toast('Your street could not load. Check the connection and try again.'); return; }
    dialog?.remove();
    const d = dialog = el('dialog', '', ui); d.className = 'lessons-dialog'; d.setAttribute('aria-label', 'My street');
    d.addEventListener('close', () => { d.remove(); if (dialog === d) dialog = null; });
    d.addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD])/.test(e.code)) e.stopPropagation(); });
    const head = el('header', '', d); const title = el('h2', 'From your lessons', head);
    el('button', 'Walk the city →', head).onclick = () => d.close();
    const host = el('div', '', d), base = new URL('../../learn/horizon/', import.meta.url).href;
    const data = study.mount(host, kid, base, lesson);
    const next = data.next;
    if (data.rows[lesson]?.done && (lesson < 3 || data.rows[2].done)) title.textContent = 'Your street grew!';
    // mount() leaves out the way onward when it is asked about one lesson
    if (lesson >= 0 && next >= 0) { const a = el('a', 'Continue · ' + data.rows[next].name + ' →', host.querySelector('.street-report')); a.href = base + (next ? 'chapter.html#' + KEYS[next] : './'); }
    const source = exhibit || KEYS[lesson];
    const work = source && study.drawings(kid, data).find((w) => w.key === source);
    if (work) {
      const fig = el('figure', '', d), c = el('canvas', '', fig); c.width = 1040; c.height = 780; study.drawStudy(c, work);
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Your drawing for ' + work.name);
      el('figcaption', 'Your drawing · ' + work.name, fig);
      if (openAtelier && lessonArtworkId(kid, work.key)) {
        const b = el('button', 'Open in my atelier', fig);
        b.type = 'button'; b.onclick = () => { d.close(); openAtelier(lessonArtworkId(kid, work.key)); };
      }
    }
    const p = el('p', 'Private · saved on this device. The street is a picture built from your lessons, not a 3D model you made.', d); p.className = 'note';
    d.showModal(); d.scrollTop = 0;
  }
  const nav = ui.querySelector('.city-views');
  if (nav) { const b = el('button', 'My street', nav); b.type = 'button'; b.onclick = () => open(); }
  if (from.open) open(from.lesson, from.exhibit);
}

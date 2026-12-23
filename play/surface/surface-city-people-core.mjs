// Artist City people: pure rules shared by the browser module and its tests (no DOM, no network).
// Nothing a stranger sends is ever trusted: names come from fixed lists, emotes from a fixed list,
// positions are clamped, and chat text is cleaned again on every receiving device.

export const SOUTH = 300, ROOMS = 8, ROOM_Z = 1000;  // the museum quarter ends here; museum halls stand far away from the town, one room number each
export const LIMIT = 95;                 // people stay inside the drawn city
export const MAX_PEERS = 40;             // most other people drawn at once
export const CHAT_MAX = 60;              // characters in one message
export const SEND_GAP = 2500;            // ms between my messages
export const RECV_GAP = 1500;            // ms between one person's messages that I will show
export const RECV_PER_MIN = 8;           // most messages per person per minute that I will show
export const STALE_MS = 20000;           // someone silent for this long has left
export const BEAT_MS = 6000;             // how often a resting person says "still here"

export const ADJ = ['Quiet', 'Bright', 'Gentle', 'Swift', 'Curious', 'Calm', 'Bold', 'Sunny', 'Misty', 'Clever', 'Cosy', 'Lucky'];
export const NOUN = ['Pencil', 'Eraser', 'Sketch', 'Brush', 'Compass', 'Ruler', 'Paper', 'Charcoal', 'Easel', 'Palette', 'Line', 'Horizon'];
export const COLORS = ['#c86a35', '#14554c', '#2c4f63', '#8a4f7d', '#b08a2e', '#4d7a3a', '#a8403a', '#5b6bb0'];
export const SKIN = ['#f2cfae', '#e3b189', '#c98f64', '#a06a45', '#6f4630'];
export const HAIR = ['#2a2420', '#5a3a22', '#a8683a', '#d6b25a', '#8a8a92', '#b5452f'];
export const LOOKS = { hair: 6, hat: 4 }; // hair style 0-5 (short, long, bun, curly, ponytail, buzz), hat 0-3 (none, beret, flat cap, headband)
export const EMOTES = ['👋', '😊', '❤️', '🎨', '👏', '😮'];

const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const int = (n, max) => (Number.isInteger(n) && n >= 0 && n < max ? n : 0);

export function makePersona(rand = Math.random) {
  return { a: Math.floor(rand() * ADJ.length), b: Math.floor(rand() * NOUN.length), c: Math.floor(rand() * COLORS.length),
    s: Math.floor(rand() * SKIN.length), h: Math.floor(rand() * LOOKS.hair), t: Math.floor(rand() * LOOKS.hat), k: Math.floor(rand() * HAIR.length) };
}
// The wardrobe and the 3D city share this original anonymous persona.
export const PERSONA_KEY = 'ps-city-me-v1';
const PERSONA_FIELDS = { a: ADJ.length, b: NOUN.length, c: COLORS.length, s: SKIN.length, h: LOOKS.hair, t: LOOKS.hat, k: HAIR.length };
const validChoice = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
const storedPersona = storage => { try { return JSON.parse(storage.getItem(PERSONA_KEY)); } catch { return null; } };
export function loadPersona(storage, rand = Math.random) {
  const prior = storedPersona(storage), next = {};
  let repair = false;
  for (const [key, max] of Object.entries(PERSONA_FIELDS)) {
    if (validChoice(prior?.[key], max)) next[key] = prior[key];
    else { next[key] = Math.floor(rand() * max); repair = true; }
  }
  if (repair) try { storage.setItem(PERSONA_KEY, JSON.stringify(next)); } catch {}
  return next;
}
export function saveAppearance(storage, current, changes) {
  const prior = storedPersona(storage);
  const next = {};
  for (const [key, max] of Object.entries(PERSONA_FIELDS)) {
    const value = key === 'a' || key === 'b' ? (validChoice(prior?.[key], max) ? prior[key] : current?.[key]) : changes?.[key];
    if (!validChoice(value, max)) return null;
    next[key] = value;
  }
  try { storage.setItem(PERSONA_KEY, JSON.stringify(next)); return next; } catch { return null; }
}
export const personaName = (p) => ADJ[int(p.a, ADJ.length)] + ' ' + NOUN[int(p.b, NOUN.length)];
export function randomId(rand = Math.random) {
  let s = ''; const k = 'abcdefghijklmnopqrstuvwxyz0123456789'; for (let i = 0; i < 10; i++) s += k[Math.floor(rand() * k.length)]; return s;
}

// A "p" message says where someone is and where they are walking. Returns a clean object or null.
export function cleanPos(m) {
  if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !/^[a-z0-9]{6,12}$/.test(m.id)) return null;
  if (![m.x, m.z, m.tx, m.tz].every(finite)) return null;
  const r = int(m.r, ROOMS + 1), far = LIMIT; // someone inside a museum also says which one, and where in it
  if (r && ![m.rx, m.rz, m.rtx, m.rtz].every(finite)) return null; const big = r > 4, inX = (v) => clamp(v, big ? -40 : -7, big ? 40 : 7), inZ = (v) => ROOM_Z + clamp(v, 0, big ? 130 : 60); // rooms 5 and up are worlds, wider than a hall
  return { id: m.id, r, a: int(m.a, ADJ.length), b: int(m.b, NOUN.length), c: int(m.c, COLORS.length), s: int(m.s, SKIN.length), h: int(m.h, LOOKS.hair), t: int(m.t, LOOKS.hat), k: int(m.k, HAIR.length),
    x: r ? inX(m.rx) : clamp(m.x, -far, far), z: r ? inZ(m.rz) : clamp(m.z, -far, SOUTH), tx: r ? inX(m.rtx) : clamp(m.tx, -far, far), tz: r ? inZ(m.rtz) : clamp(m.tz, -far, SOUTH) };
}
export function cleanEmote(m) {
  if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{6,12}$/.test(m.id) || !Number.isInteger(m.e) || m.e < 0 || m.e >= EMOTES.length) return null;
  return { id: m.id, e: m.e };
}

// ---- chat text ----
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' };
// A short, plain list for a drawing site. It is a first guard, not a complete moderation system.
const SUB = ['fuck', 'shit', 'bitch', 'cunt', 'pussy', 'asshole', 'bastard', 'slut', 'whore', 'nigg', 'fagg', 'retard', 'nazi', 'porn', 'orospu', 'siktir', 'yarrak', 'gotveren', 'sikik', 'amcik', 'kahpe', 'کسکش', 'حرامزاده', 'جنده', 'گاییدن', 'گایید', 'پفیوز'];
// short words only match as a whole word, so "grape" or "essex" are not blocked
const WHOLE = ['dick', 'rape', 'sex', 'nude', 'nudes', 'amk', 'ibne', 'piç', 'کیر', 'کون', 'کص'];
function squash(t) {
  let s = String(t).toLowerCase().normalize('NFKC');
  s = s.replace(/[\u200c\u200b\u200d]/g, '');
  s = [...s].map((ch) => LEET[ch] || ch).join('');
  return s.replace(/[^\p{L}]/gu, '');
}
const words = (t) => String(t).toLowerCase().normalize('NFKC').replace(/[\u200c\u200b\u200d]/g, '').split(/[^\p{L}\d@$]+/u).filter(Boolean).map((w) => [...w].map((ch) => LEET[ch] || ch).join(''));
export function cleanChat(raw) {
  if (typeof raw !== 'string') return { ok: false, why: 'empty' };
  const t = raw.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
  if (!t) return { ok: false, why: 'empty' };
  if (/(https?:|www\.|[\w-]+\.(com|net|org|io|ir|tr|me|ly|co|app|xyz|gg|tv|info|ru|cn)\b|t\.me|wa\.me|@\w)/i.test(t)) return { ok: false, why: 'link' };
  if (/\d[\d\s.\-+()]{6,}\d/.test(t)) return { ok: false, why: 'number' };
  if (/(.)\1{6,}/u.test(t)) return { ok: false, why: 'spam' };
  const sq = squash(t), tk = words(t);
  if (SUB.some((w) => sq.includes(squash(w))) || tk.some((w) => WHOLE.includes(w))) return { ok: false, why: 'words' };
  return { ok: true, text: t };
}

// Receiver side: decides whether a chat line from one person may be shown now.
export function makeChatGate(now = () => Date.now()) {
  const seen = new Map();
  return (id) => {
    const t = now(), r = seen.get(id) || { last: -Infinity, times: [] };
    r.times = r.times.filter((x) => t - x < 60000);
    if (t - r.last < RECV_GAP || r.times.length >= RECV_PER_MIN) { seen.set(id, r); return false; }
    r.last = t; r.times.push(t); seen.set(id, r); return true;
  };
}

// Where is a walker after dt seconds? Returns the new point and whether it has arrived.
export function stepWalk(p, dt, speed = 10) {
  const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), s = speed * dt;
  if (d <= s || d < 0.001) return { x: p.tx, z: p.tz, moving: false, h: p.h || 0 };
  return { x: p.x + dx / d * s, z: p.z + dz / d * s, moving: true, h: Math.atan2(dx, dz) };
}

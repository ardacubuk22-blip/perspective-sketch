import json
from story import S
T=json.load(open('out/times.json')); P='/home/claude/perspective-sketch/play/surface/'
json.dump(json.load(open('out/ink.json')),open(P+'city3d/ink.json','w'),separators=(',',':'))
W={'borinage':('vangogh-206324','Women Carrying Sacks of Coal, 1882'),'frame':None,'potato':('vangogh-259835','The Potato Eaters, 1885'),'paris':('vangogh-206769','Self-Portrait with Grey Felt Hat, 1887'),'sunflowers':('vangogh-f83f729b','Sunflowers, 1888'),'bedroom':('vangogh-207379','The Bedroom, 1888'),'starry':('vangogh-c5ccbcb8','The Starry Night, 1889')}
AT={'borinage':(0,-28,-27,None),'frame':(0,62,116,'riverside'),'potato':(0,-45,68,None),'paris':(5,0,52,'dream'),'sunflowers':(1,0,31,'vangogh'),'bedroom':(0,28,262,'vermeer'),'starry':(6,1.5,106,'starry')}
L=[]
for id,place,year,lines,clue in S:
    o=dict(id=id,place=place,year=year,lines=lines,clue=clue,t=T[id]['t'],len=T[id]['len'])
    if id in AT: r,x,z,stop=AT[id]; o.update(room=r,x=x,z=z,stop=stop,work=W[id])
    L.append(o)
js='export const LETTERS = '+json.dumps(L[:7],ensure_ascii=False,indent=1)+';\nexport const EPILOGUE = '+json.dumps(L[7],ensure_ascii=False,indent=1)+';\n'
open(P+'surface-city-letters-core.mjs','w').write('''// The Lost Letters: seven moments of Van Gogh's life, hidden in the city. No screen here, so it can be tested.
// The texts are retold in our own words from his letters (vangoghletters.org) and the Van Gogh Museum; t = when each line is spoken.
export const ROOM_Z = 1000, KEY = 'ps-city-letters-v1', REACH = 2, EAR = 85;
'''+js+'''export const FIRST_CLUE = 'Somewhere near the avenue a pen is scratching on paper. Walk until it gets louder.';
export const place = (l) => [l.x, l.z + (l.room ? ROOM_Z : 0)];
const IDS = LETTERS.map((l) => l.id);
// got = the letters found so far; the first version only kept how many (n), always in order
export function clean(raw) { const s = { v: 1, on: false, got: [], n: 0, sec: 0, room: false }; if (!raw || raw.v !== 1) return s; s.on = !!raw.on; s.got = Array.isArray(raw.got) ? IDS.filter((i) => raw.got.includes(i)) : IDS.slice(0, Number.isInteger(raw.n) ? Math.max(0, raw.n) : 0); s.n = s.got.length; s.sec = Number.isFinite(raw.sec) && raw.sec > 0 ? Math.min(raw.sec, 1e6) : 0; s.room = !!raw.room && s.n === LETTERS.length; return s; }
export function load(store) { try { return clean(JSON.parse(store.getItem(KEY))); } catch { return clean(null); } }
export function save(store, s) { try { store.setItem(KEY, JSON.stringify(clean(s))); return true; } catch { return false; } }
export const left = (s) => (s.on ? LETTERS.filter((l) => !s.got.includes(l.id)) : []);
// which one to look for: the nearest in the place where you are, otherwise the next one of his life
export function current(s, room = -1, x = 0, z = 0) { const a = left(s), d = (l) => Math.hypot(place(l)[0] - x, place(l)[1] - z); return a.filter((l) => l.room === room).sort((p, q) => d(p) - d(q))[0] || a[0] || null; }
// they can be found in any order
export function find(s, id) { if (!s.on || !IDS.includes(id) || s.got.includes(id)) return s; const got = IDS.filter((i) => i === id || s.got.includes(i)); return { ...s, got, n: got.length }; }
export const clueTo = (l) => { const i = LETTERS.indexOf(l); return i > 0 ? LETTERS[i - 1].clue : FIRST_CLUE; };
// what a letter says at its end is only true if the letter it points to is still out there
export function says(s, l) { const i = LETTERS.indexOf(l), a = left(s); return i < 0 ? false : i === LETTERS.length - 1 ? !a.length : a.includes(LETTERS[i + 1]) && (i !== LETTERS.length - 2 || a.length === 1); }
export const where = (l) => ({ 0: 'in the town', 1: 'in the Van Gogh Museum', 5: 'in the Upside-Down City', 6: 'in The Starry Night' })[l.room];
// how well you hear the pen: 0 = nothing, 1 = you stand next to it
export function near(l, room, x, z) { if (!l || l.room !== room) return 0; const [a, b] = place(l), d = Math.hypot(a - x, b - z), ear = l.room ? 60 : EAR; return d > ear ? 0 : Math.pow(1 - d / ear, 1.7); }
// in the town the city's own sound and the music of a letter take turns, never both: far away the city, close by the letter
export const FADE = [0.30, 0.38, 0.50]; // the city is gone at the middle one, only then the music starts
export function turns(v) { const [a, b, c] = FADE; return { city: Math.max(0, Math.min(1, (b - v) / (b - a))), song: Math.max(0, Math.min(1, (v - b) / (c - b))) }; }
export const bars = (v) => (v <= 0 ? 0 : v < 0.1 ? 1 : v < 0.28 ? 2 : v < 0.5 ? 3 : v < 0.8 ? 4 : 5);
// left or right of where the camera looks: -1 .. 1 (theta = where the camera stands, seen from the walker)
export function side(theta, x, z, a, b) { const dx = -Math.sin(theta), dz = -Math.cos(theta), u = a - x, v = b - z, d = Math.hypot(u, v); return d < 0.5 ? 0 : (u * -dz + v * dx) / d * Math.min(1, d / 4); }
export const line = (l, t) => { let k = -1; for (let i = 0; i < l.t.length; i++) if (t >= l.t[i] - 0.08) k = i; return k; };
export const spent = (sec) => (sec < 90 ? 'a minute' : Math.round(sec / 60) + ' minutes');
''')

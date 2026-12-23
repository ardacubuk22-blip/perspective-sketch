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
export function clean(raw) { const s = { v: 1, on: false, n: 0, sec: 0, room: false }; if (!raw || raw.v !== 1) return s; s.on = !!raw.on; s.n = Number.isInteger(raw.n) ? Math.max(0, Math.min(LETTERS.length, raw.n)) : 0; s.sec = Number.isFinite(raw.sec) && raw.sec > 0 ? Math.min(raw.sec, 1e6) : 0; s.room = !!raw.room && s.n === LETTERS.length; return s; }
export function load(store) { try { return clean(JSON.parse(store.getItem(KEY))); } catch { return clean(null); } }
export function save(store, s) { try { store.setItem(KEY, JSON.stringify(clean(s))); return true; } catch { return false; } }
export const current = (s) => (s.on && s.n < LETTERS.length ? LETTERS[s.n] : null);
// the letters are found one after another, as he lived them
export function find(s, id) { const l = current(s); return l && l.id === id ? { ...s, n: s.n + 1 } : s; }
// how well you hear the pen: 0 = nothing, 1 = you stand next to it
export function near(l, room, x, z) { if (!l || l.room !== room) return 0; const [a, b] = place(l), d = Math.hypot(a - x, b - z), ear = l.room ? 60 : EAR; return d > ear ? 0 : Math.pow(1 - d / ear, 1.7); }
export const bars = (v) => (v <= 0 ? 0 : v < 0.1 ? 1 : v < 0.28 ? 2 : v < 0.5 ? 3 : v < 0.8 ? 4 : 5);
// left or right of where the camera looks: -1 .. 1 (theta = where the camera stands, seen from the walker)
export function side(theta, x, z, a, b) { const dx = -Math.sin(theta), dz = -Math.cos(theta), u = a - x, v = b - z, d = Math.hypot(u, v); return d < 0.5 ? 0 : (u * -dz + v * dx) / d * Math.min(1, d / 4); }
export const line = (l, t) => { let k = -1; for (let i = 0; i < l.t.length; i++) if (t >= l.t[i] - 0.08) k = i; return k; };
export const spent = (sec) => (sec < 90 ? 'a minute' : Math.round(sec / 60) + ' minutes');
''')

// Practice card: opened from a lesson's result screen (studio/?practice=l4).
// It suggests a matching perspective mode and a small drawing challenge. It never changes the artwork by itself.
const C={
 l1:{m:1,lvl:'Level 1 · Road to the Horizon',task:'Draw your own road to the horizon with 5 trees. Each tree is smaller as it gets closer to the vanishing point.'},
 l2:{m:2,lvl:'Level 2 · The Corner Atelier',task:'Draw a corner house: two walls, a door and two windows. Every top and bottom edge goes to VP 1 or VP 2.'},
 l3:{m:3,lvl:'Level 3 · Skyward',task:'Draw a tower seen from below: three floors with windows. Its vertical edges lean to the third point in the sky.'},
 l4:{m:1,lvl:'Level 4 · Telegraph Road',task:'Draw a fence of 6 posts. Draw the first two, then find every next post with the diagonal through the middle line.'},
 l5:{m:1,lvl:'Level 5 · The Quiet Room',task:'Draw your own room: back wall first, then a bed against the left wall and a window on the right wall.'},
 l6:{m:1,lvl:'Level 6 · Lantern Street',task:'Draw a long wall going back and split it into 4 shops with the X of the diagonals.'},
 l8:{m:1,lvl:'Level 8 · Gable Lane',task:'Draw a row of 3 houses along a street with gable roofs. Each roof slope runs to a point straight above (or below) the VP.'},
 l9:{m:1,lvl:'Level 9 · Sun Court',task:'Draw a box and a lamp post with the sun from the left: flat shadow lines, sun rays all at the same slant.'},
 l10:{m:1,lvl:'Level 10 · Into the Sun',task:'Draw two lamp posts and a fence with the sun in front of you: shadow lines from the point below the sun, sun rays from the sun.'},
 l11:{m:1,lvl:'Level 11 · Garden Stairs',task:'Draw a staircase of 5 steps going up beside a wall: mark equal heights on the front edge, carry them to the VP, then one slope line.'},
 l12:{m:1,lvl:'Level 12 · Still Lake',task:'Draw a lake with a jetty, two posts and a little house, then their reflections, measured from the water line.'},
 l13:{m:1,lvl:'Level 13 · Window Rhythm',task:'Draw a long wall going back and divide it into 5 equal bays with a measuring line and a measuring point.'},
 l14:{m:2,lvl:'Level 14 · The Corner Kiosk',task:'Draw three boxes of different sizes in two-point: a crate, a table and a small house.'},
 l15:{m:1,lvl:'Level 15 · People in the Square',task:'Draw a street with 6 people at different distances: adults with heads on the horizon, plus two children.'},
 l16:{m:1,lvl:'Level 16 · The Arcade',task:'Draw an arcade of 3 arches along a wall going back: posts, springing line, half-squares and curves.'},
 l17:{m:1,lvl:'Level 17 · The Cart Wheel',task:'Draw a bicycle seen from the side as it rides away from you: two standing circles in their squares.'},
 l18:{m:1,lvl:'Level 18 · The Water Tower',task:'Draw a cup, a can and a round tower: each is a bottom circle, a top circle and two straight sides.'},
 l19:{m:1,lvl:'Level 19 · Hill Street',task:'Draw a street that climbs a hill with three houses: road edges to the hill point, houses level to the VP.'},
 l20:{m:1,lvl:'Level 20 · Your Street',task:'Draw your own street: measure the houses with people, split the walls with the X, add doors, windows and lamps.'},
 l7:{m:2,lvl:'Level 7 · The Fountain',task:'Draw a round table in two-point: a square on the floor, its X, then the circle through the four middle points.'}
};
const key=new URLSearchParams(location.search).get('practice'),c=C[key];
if(c){
 const css=`.pc{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);z-index:60;width:min(94vw,440px);background:#1f2a3dee;color:#fff;border-radius:18px;padding:12px 14px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 12px 30px #0004;display:flex;gap:10px;align-items:flex-start}
 .pc[hidden]{display:none}.pc b{display:block;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#ffc65c;margin-bottom:3px}.pc p{margin:0 0 9px}.pc .r{display:flex;gap:8px;flex-wrap:wrap}
 .pc button{min-height:40px;border:0;border-radius:12px;padding:8px 13px;font:700 13px system-ui;cursor:pointer}.pc .go{background:linear-gradient(135deg,#ffc65c,#ff8a4c);color:#2a1a0c}.pc .no{background:#ffffff1a;color:#fff}
 .pc .x{background:none;color:#fff;opacity:.7;font-size:18px;padding:4px 8px;min-height:32px}.pc-mini{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:60;min-height:44px;border:0;border-radius:999px;padding:8px 14px;background:#1f2a3dee;color:#ffc65c;font:700 13px system-ui;box-shadow:0 8px 20px #0004}.pc-mini[hidden]{display:none}`;
 document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
 document.body.insertAdjacentHTML('beforeend',`<div class="pc" id="pc" role="dialog" aria-label="Practice challenge"><div style="flex:1"><b>Practice · ${c.lvl}</b><p>${c.task}</p><div class="r"><button class="go" id="pc-go" type="button">Set up ${c.m}-point</button><button class="no" id="pc-hide" type="button">Start drawing</button></div></div><button class="x" id="pc-x" type="button" aria-label="Close">×</button></div><button class="pc-mini" id="pc-mini" type="button" hidden>✎ Challenge</button>`);
 const $=id=>document.getElementById(id),hide=()=>{$('pc').hidden=true;$('pc-mini').hidden=false},show=()=>{$('pc').hidden=false;$('pc-mini').hidden=true};
 $('pc-go').onclick=()=>{const b=document.querySelector(`[data-mode="${c.m}"]`);if(b)b.click();hide()};
 $('pc-hide').onclick=hide;$('pc-x').onclick=hide;$('pc-mini').onclick=show;
}

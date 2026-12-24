// A calm street: only the walker, the stick and one button. Everything else waits behind the button.
const CSS = `
.hud-menu{position:absolute;z-index:6;top:calc(env(safe-area-inset-top) + 14px);right:14px;width:48px;height:48px;border-radius:24px;border:1px solid #c9c0aa;background:#fffaf0e6;color:#17483e;font:22px system-ui;cursor:pointer;box-shadow:0 4px 14px #17483e24;padding:0}
.hud-menu:focus-visible{outline:3px solid #a65b22;outline-offset:2px}
body.city .city-head h1,body.city .city-head small,body.city .city-head::before,body.city .city-help{transition:opacity 1.2s}
body.city.hud-quiet .city-head h1,body.city.hud-quiet .city-head small,body.city.hud-quiet .city-head::before,body.city.hud-quiet .city-help{opacity:0}
body.city .city-count{display:none}
body.city:not(.hud-calm) .city-head{right:72px}
body.city.hud-calm .city-count,body.city.hud-calm .cp-pill,body.city.hud-calm .city-views,body.city.hud-calm .living-game-status,body.city.hud-calm .lt-ear:not(.hot),body.city.hud-calm .cp-emo,body.city.hud-calm .cp-view,body.city.hud-calm .cp-btn:not([aria-pressed=true]){display:none!important}
body.city.hud-calm .cp-joy{width:92px;height:92px;opacity:.6}
body.city.hud-calm .cp-joy i{width:40px;height:40px;margin:-20px}
body.city .cp-pill{display:none}
body.city:not(.hud-calm) .city-head::before{right:-88px}
.city-card:not([hidden])~.hud-menu,body.in-gallery .hud-menu,body.in-museum .hud-menu,body.riding .hud-menu,body.city-painting .hud-menu,body.lt-open .hud-menu{display:none}
body.city-night .hud-menu{background:#101a33e6;color:#f6ead0;border-color:#4a5478}
`;
export function startCalm(ui, canvas) {
  if (new URLSearchParams(location.search).get('hud') === 'full') return;
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const b = document.createElement('button'); b.className = 'hud-menu'; b.type = 'button'; ui.append(b);
  const set = (open) => { document.body.classList.toggle('hud-calm', !open); if (open) document.body.classList.remove('hud-quiet'); else if (ready) document.body.classList.add('hud-quiet'); b.textContent = open ? '✕' : '☰'; b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', open ? 'Hide the menu' : 'Menu'); };
  let ready = false; set(false);
  setTimeout(() => { ready = true; if (document.body.classList.contains('hud-calm')) document.body.classList.add('hud-quiet'); }, 6000);
  b.onclick = () => set(document.body.classList.contains('hud-calm'));
  canvas.addEventListener('pointerdown', () => { if (!document.body.classList.contains('hud-calm')) set(false); });
}

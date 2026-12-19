// A tiny Supabase Realtime "broadcast" client for the Artist City (no library, no tables, no accounts).
// It only relays small JSON messages between the people who have the city open. Nothing is stored.
const URL_BASE = 'wss://qrbojitoclgqulokyobf.supabase.co/realtime/v1/websocket';
const KEY = 'sb_publishable_pjbLqnnn_GpmSglIsFrmZw_jeHyRi6B'; // public browser key, same one the rest of the site uses
const TOPIC = 'realtime:ps-city-d1-v1';

export function cityNet(onMessage, onState) {
  let ws = null, ref = 0, hb = null, retry = 0, closed = false, joined = false, timer = null;
  const next = () => String(++ref);
  const raw = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  function open() {
    if (closed) return;
    try { ws = new WebSocket(URL_BASE + '?apikey=' + KEY + '&vsn=1.0.0'); } catch (e) { later(); return; }
    ws.onopen = () => {
      retry = 0; const r = next();
      raw({ topic: TOPIC, event: 'phx_join', ref: r, join_ref: r, payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } } });
      clearInterval(hb); hb = setInterval(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: next() }), 25000);
    };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.topic !== TOPIC) return;
      if (m.event === 'phx_reply' && m.payload && m.payload.status === 'ok' && !joined) { joined = true; onState('on'); }
      else if (m.event === 'phx_reply' && m.payload && m.payload.status === 'error') { onState('off'); }
      else if (m.event === 'broadcast' && m.payload && m.payload.type === 'broadcast') onMessage(m.payload.event, m.payload.payload);
    };
    ws.onclose = () => { joined = false; clearInterval(hb); onState('off'); later(); };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  }
  function later() { if (closed) return; clearTimeout(timer); retry = Math.min(retry + 1, 6); timer = setTimeout(open, Math.min(30000, 1000 * 2 ** retry)); }
  open();
  return {
    send(event, payload) { if (joined) raw({ topic: TOPIC, event: 'broadcast', ref: next(), payload: { type: 'broadcast', event, payload } }); },
    get ready() { return joined; },
    close() { closed = true; clearInterval(hb); clearTimeout(timer); try { ws && ws.close(); } catch (e) {} },
  };
}

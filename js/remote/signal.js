/* Supabase Realtime으로 처음 인사(offer·answer)만 주고받아요. 영상과 조작은 여기를 지나지 않고 두 기기가 직접 주고받아요.
   라이브러리 없이 WebSocket만 써요. 저장되는 것은 없고, 같은 코드로 들어온 기기끼리만 받아요 */
export function realtimeSignal(rt, code) {
  const topic = `realtime:twinfit-remote-${code}`, url = `${rt.url.replace(/^http/, 'ws').replace(/\/$/, '')}/realtime/v1/websocket?apikey=${encodeURIComponent(rt.key)}&vsn=1.0.0`;
  let ws = null, fn = null, ref = 0, joined = false, closed = false, beat = 0, retry = 0, wait = 1000, queue = [];
  const raw = (t, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref) })); };
  const cast = m => raw(topic, 'broadcast', { type: 'broadcast', event: 'sig', payload: m });
  function open() {
    if (closed) return;
    ws = new WebSocket(url);
    ws.onopen = () => raw(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } });
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && !joined) {
        if (!m.payload || m.payload.status !== 'ok') { ws.close(); return; }
        joined = true; wait = 1000; queue.splice(0).forEach(cast);
      } else if (m.event === 'broadcast' && m.payload && m.payload.event === 'sig' && fn) fn(m.payload.payload);
      else if (m.event === 'phx_error' || m.event === 'phx_close') ws.close();
    };
    ws.onclose = () => { joined = false; if (!closed) { clearTimeout(retry); retry = setTimeout(open, wait); wait = Math.min(wait * 2, 15000); } };
  }
  beat = setInterval(() => raw('phoenix', 'heartbeat', {}), 25000);
  return {
    kind: 'realtime',
    send: m => { if (joined) cast(m); else { queue = queue.filter(x => x.t !== m.t); queue.push(m); } },
    onMessage: f => { fn = f; if (!ws) open(); },
    close: () => { closed = true; clearInterval(beat); clearTimeout(retry); if (ws) ws.close(); },
  };
}

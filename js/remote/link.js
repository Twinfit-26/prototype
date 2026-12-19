// link.js — 휴대폰 ↔ 큰 화면 연결 (WebRTC 데이터 통로 2개 + PC → 휴대폰 영상 1개).
// linktest/link.js에서 복사한 뒤 영상 통로(getStream·onStream·stats)와 메시지 시작 번호를 고쳤어요.
// · ctl 통로(순서 지킴, 꼭 도착): 동작·결과·안내·확인. 받은 것은 ack로 확인하고, 안 온 것은 0.5초마다 다시 보내요.
// · pose 통로(늦으면 버림, 다시 보내지 않음): 관절 좌표. 최신 것만 써요.
// 신호 중계(offer·answer)는 교체형이에요: broadcastSignal(같은 브라우저 탭끼리) 또는 httpSignal(serve.py 중계함, 다른 기기용).
// 인터넷 중계 서버(TURN·STUN)는 쓰지 않아요: iceServers []로 같은 와이파이 안 직접 연결(host 후보)만 시험해요.
// 다른 방식(QR 등)은 아직 만들지 않았어요.

const PING_MS = 250; // 확인 신호 주기
const LOST_MS = 2000; // 이만큼 안 오면 '끊김'
const RETRY_MS = 500; // 확인 안 된 메시지 다시 보내기 주기

// serve.py의 중계함 (같은 코드끼리 메시지 주고받기). 500ms마다 새 메시지를 가져와요.
export function httpSignal(code, base = '') {
  let fn = null, after = 0, timer = null, closed = false;
  const poll = async () => {
    if (closed) return;
    try {
      const r = await fetch(`${base}/signal/${code}?after=${after}`, { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        after = Math.max(after, j.last || 0);
        for (const m of j.msgs || []) fn && fn(m);
      }
    } catch (e) { /* 서버가 잠깐 안 닿아도 다음 주기에 다시 해요 */ }
    if (!closed) timer = setTimeout(poll, 500);
  };
  return {
    kind: 'http',
    send: (m) => { fetch(`${base}/signal/${code}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m) }).catch(() => {}); },
    onMessage: (f) => { fn = f; if (!timer) poll(); },
    close: () => { closed = true; clearTimeout(timer); },
  };
}

export function broadcastSignal(code) {
  const bc = new BroadcastChannel('twinfit-linktest-' + code);
  let fn = null;
  bc.onmessage = (e) => fn && fn(e.data);
  return {
    kind: 'broadcast',
    send: (m) => bc.postMessage(m),
    onMessage: (f) => { fn = f; },
    close: () => bc.close(),
  };
}

// 같은 와이파이끼리만 이어요: 상대가 알려 준 주소 중 집 안 주소(.local 이름, 사설 IP)만 남겨요.
// 다른 네트워크 연결(STUN·TURN)은 나중에 만들 거예요.
export function isLan(a) {
  a = String(a).toLowerCase();
  return a.endsWith('.local') || /^(10\.|192\.168\.|169\.254\.|127\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a) || a === '::1' || /^(fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:)/.test(a);
}
export const lanOnly = (sdp) => sdp.split('\r\n').filter((l) => !l.startsWith('a=candidate:') || isLan(l.split(' ')[4])).join('\r\n');

function waitGathered(pc) {
  return new Promise((res) => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, 3000); // 후보 모으기가 3초 넘으면 있는 것만 보내요
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); }
    });
  });
}

/**
 * role: 'phone'(연결을 시작) | 'pc'(받아서 답함)
 * signal: broadcastSignal 등 {send, onMessage, close}
 * cb: { onState(state), onMsg(kind, payload, meta), onPose(frame, meta) }
 * state: 'connecting' | 'ok' | 'lost' | 'closed'
 */
export function createLink({ role, signal, getStream = null, cb = {} }) {
  const { onState = () => {}, onMsg = () => {}, onPose = () => {}, onLog = () => {}, onStream = () => {} } = cb;
  let pc = null, ctl = null, poseCh = null, closed = false;
  let state = 'connecting', lostAt = 0, lastSeen = 0, offerId = null, seq = Date.now(), poseSeen = -1;
  const pending = new Map(); // 아직 확인 안 된 내가 보낸 메시지
  const seen = new Set(); // 받은 메시지 번호(중복 방지)
  const rtts = [];
  let oneWay = null, offset = null; // offset = 상대 시계 - 내 시계 (ms)

  const now = () => performance.now();
  const setState = (s) => { if (s !== state && !closed) { state = s; onState(s); } };

  // 실제로 쓰는 길(선택된 후보쌍) 기록: 종류·주소. 시험 A·C에서 mDNS(.local) 가림 여부를 확인해요.
  async function reportPath() {
    if (!pc || closed) return;
    try {
      const stats = await pc.getStats();
      const byId = new Map(); let pair = null;
      stats.forEach((s) => byId.set(s.id, s));
      stats.forEach((s) => { if (s.type === 'candidate-pair' && (s.selected || (s.nominated && s.state === 'succeeded'))) pair = s; });
      if (!pair) return onLog('path', { role, found: false });
      const l = byId.get(pair.localCandidateId), r = byId.get(pair.remoteCandidateId);
      onLog('path', { role, local: l && { type: l.candidateType, addr: l.address || l.ip, proto: l.protocol }, remote: r && { type: r.candidateType, addr: r.address || r.ip, proto: r.protocol }, rttMs: pair.currentRoundTripTime != null ? Math.round(pair.currentRoundTripTime * 1000) : null });
    } catch (e) { onLog('path', { role, error: String(e) }); }
  }

  function rawSend(obj) {
    if (ctl && ctl.readyState === 'open') ctl.send(JSON.stringify(obj));
  }

  function makePC() {
    if (pc) pc.close();
    pc = new RTCPeerConnection({ iceServers: [] }); // 같은 와이파이 안 직접 연결만
    pc.onicecandidate = (e) => {
      // 후보 종류 기록 (안드로이드가 IP를 .local(mDNS)로 숨기면 address가 *.local로 보여요)
      if (e.candidate) onLog('candidate', { role, type: e.candidate.type, proto: e.candidate.protocol, address: e.candidate.address || '' });
    };
    pc.onconnectionstatechange = () => {
      onLog('connection', { role, s: pc.connectionState });
      if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'disconnected')) setState('lost');
    };
    return pc;
  }

  function bindCtl(ch) {
    ctl = ch;
    ch.onopen = () => {
      lastSeen = now();
      setState('ok');
      for (const m of pending.values()) rawSend(m); // 끊겼던 것 다시 보내기
      setTimeout(reportPath, 1000);
    };
    ch.onmessage = (e) => handle(JSON.parse(e.data));
    ch.onclose = () => setState('lost');
  }

  function bindPose(ch) {
    poseCh = ch;
    ch.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.n <= poseSeen) return; // 늦게 온 자세는 버려요
      poseSeen = m.n;
      onPose(m.p, { at: m.at });
    };
  }

  function handle(m) {
    lastSeen = now();
    if (state !== 'ok' && ctl && ctl.readyState === 'open') setState('ok');
    switch (m.t) {
      case 'ping':
        rawSend({ t: 'pong', ts: m.ts, rc: now() });
        break;
      case 'pong': {
        const rtt = now() - m.ts;
        rtts.push(rtt); if (rtts.length > 9) rtts.shift();
        oneWay = median(rtts) / 2;
        offset = m.rc - (m.ts + rtt / 2); // 상대 시계 - 내 시계 (대략)
        break;
      }
      case 'ack':
        pending.delete(m.s);
        break;
      case 'msg':
        rawSend({ t: 'ack', s: m.s }); // 받았다고 알려요 (다시 와도 같은 번호면 한 번만 처리)
        if (seen.has(m.s)) break;
        seen.add(m.s);
        onMsg(m.k, m.p, { s: m.s, at: m.at, localAt: m.at - (offset || 0), offset });
        break;
      default: break;
    }
  }

  // 메시지 보내기 (꼭 도착). 번호를 붙이고 확인될 때까지 다시 보내요.
  function send(kind, payload) {
    const s = ++seq;
    const m = { t: 'msg', s, k: kind, p: payload, at: now() };
    pending.set(s, m);
    rawSend(m);
    return s;
  }

  // 자세 보내기 (버려도 되는 것). 번호만 붙여요.
  let poseN = 0;
  function sendPose(p) {
    if (poseCh && poseCh.readyState === 'open') poseCh.send(JSON.stringify({ n: ++poseN, at: now(), p }));
  }

  // 주기 작업: 확인 신호, 다시 보내기, 끊김 판정
  const timer = setInterval(() => {
    if (closed) return;
    rawSend({ t: 'ping', ts: now() });
    for (const m of pending.values()) rawSend(m);
    if (state === 'ok' && now() - lastSeen > LOST_MS) setState('lost');
    if (state === 'lost' && !lostAt) lostAt = now();
    if (state === 'ok') lostAt = 0;
    if (role === 'phone' && state === 'lost' && lostAt && now() - lostAt > 3000) restart();
  }, Math.min(PING_MS, RETRY_MS));

  async function startPhone() {
    offerId = String(Date.now()) + Math.random().toString(36).slice(2, 6);
    makePC();
    bindCtl(pc.createDataChannel('ctl', { ordered: true }));
    bindPose(pc.createDataChannel('pose', { ordered: false, maxRetransmits: 0 }));
    /* 큰 화면의 3D 영상을 받을 자리. 늦은 것을 모아 두지 않고 바로 보여 줘요 */
    const v = pc.addTransceiver('video', { direction: 'recvonly' });
    try { if ('jitterBufferTarget' in v.receiver) v.receiver.jitterBufferTarget = 0; if ('playoutDelayHint' in v.receiver) v.receiver.playoutDelayHint = 0; } catch (e) { /* 지원 안 하면 기본값 */ }
    pc.ontrack = (e) => onStream(new MediaStream([e.track]));
    await pc.setLocalDescription(await pc.createOffer());
    await waitGathered(pc);
    const id = offerId;
    const sendOffer = () => {
      if (closed || state === 'ok' || id !== offerId) return;
      signal.send({ from: 'phone', t: 'offer', id, sdp: pc.localDescription.sdp });
      setTimeout(sendOffer, 1000); // 답이 올 때까지 1초마다 다시 보내요
    };
    sendOffer();
  }

  function restart() {
    lostAt = 0;
    startPhone();
  }

  // PC: 3D 캔버스 영상을 붙여요. 안 되면 null (그때는 화면 쪽에서 그림 방식으로 보내요)
  function addVideo() {
    try {
      const st = getStream && getStream(), t = st && st.getVideoTracks()[0];
      if (!t) return null;
      t.contentHint = 'motion';
      return pc.addTrack(t, st);
    } catch (e) { onLog('video', { error: String(e) }); return null; }
  }
  // 60장을 빠짐없이 보내려고 상한은 75장으로 둬요(60으로 두면 간격이 조금만 짧아도 버려져요).
  // 와이파이가 느리면 장수보다 화질을 먼저 낮춰요. scale: 휴대폰이 힘들어하면 해상도를 나누는 값
  let videoSender = null, scale = 1;
  async function tuneVideo(sender) {
    videoSender = sender;
    try {
      const p = sender.getParameters();
      p.degradationPreference = 'maintain-framerate';
      for (const e of p.encodings || []) { e.maxBitrate = 12e6; e.maxFramerate = 75; e.scaleResolutionDownBy = scale; }
      await sender.setParameters(p);
    } catch (e) { onLog('video', { error: String(e) }); }
  }

  let lastAnswer = null;
  async function onSignal(m) {
    if (closed || !m || m.from === role) return;
    if (role === 'pc' && m.t === 'offer' && m.id === offerId) { if (lastAnswer && state !== 'ok') signal.send(lastAnswer); return; } // 답이 도중에 사라졌으면 다시 보내요
    if (role === 'pc' && m.t === 'offer' && state === 'ok' && now() - lastSeen < 1500) return; // 잘 이어져 있을 때 다른 기기가 끼어들지 못하게 해요
    if (role === 'pc' && m.t === 'offer' && m.id !== offerId) {
      offerId = m.id; lastAnswer = null;
      makePC();
      pc.ondatachannel = (e) => {
        if (e.channel.label === 'ctl') bindCtl(e.channel);
        else if (e.channel.label === 'pose') bindPose(e.channel);
      };
      await pc.setRemoteDescription({ type: 'offer', sdp: lanOnly(m.sdp) });
      const sender = addVideo();
      await pc.setLocalDescription(await pc.createAnswer());
      if (sender) tuneVideo(sender);
      await waitGathered(pc);
      if (offerId !== m.id || closed) return;
      lastAnswer = { from: 'pc', t: 'answer', id: m.id, sdp: pc.localDescription.sdp };
      signal.send(lastAnswer);
    } else if (role === 'phone' && m.t === 'answer' && m.id === offerId && pc.signalingState === 'have-local-offer') {
      await pc.setRemoteDescription({ type: 'answer', sdp: lanOnly(m.sdp) });
    }
  }
  signal.onMessage(onSignal);

  if (role === 'phone') startPhone();

  return {
    get state() { return state; },
    send,
    sendPose,
    videoScale(v) { scale = v; if (videoSender) tuneVideo(videoSender); },
    stats: () => (pc ? pc.getStats() : Promise.resolve(null)),
    // 지연: 왕복의 절반(중간값). 아직 없으면 null
    delay() { return oneWay == null ? null : { oneWayMs: oneWay, offsetMs: offset }; },
    close() {
      closed = true; clearInterval(timer);
      try { pc && pc.close(); } catch (e) { /* 이미 닫힘 */ }
      signal.close();
      state = 'closed';
    },
  };
}

function median(a) {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

/* 휴대폰의 3D 영상 그리기 (Web Worker). 메뉴·버튼을 바꾸는 일과 따로 돌아서, 그쪽이 바빠도 영상이 끊기지 않아요.
   받은 영상을 바로 틀면 양쪽 화면 주기가 조금씩 어긋나서 1초에 몇 장씩 놓쳐요.
   그래서 프레임을 2장쯤 모아 두고(약 0.03초) 화면 주기에 맞춰 1초에 60장씩 차례로 그려요 */
const PERIOD = 1000 / 60;
onmessage = ({ data: { readable, canvas } }) => {
  const rd = readable.getReader(), cx = canvas.getContext('2d', { alpha: false }), q = [];
  let next = 0, ready = false, shown = 0, got = 0, late = 0, last = 0, told = 0, spare = 9, seenN = 0, wait = 0;
  (async () => {
    for (;;) {
      const r = await rd.read().catch(() => ({ done: true })); if (r.done) break;
      got++; r.value.at = performance.now(); q.push(r.value);
      while (q.length > 4) q.shift().close(); /* 밀리면 오래된 것부터 버려서 늦어지지 않게 해요 */
    }
  })();
  const tick = now => {
    requestAnimationFrame(tick);
    if (now - told > 300) { told = now; postMessage({ shown, got, late, wait }); }
    if (!ready) { if (q.length < 2) return; ready = true; next = now; }
    if (now < next - 4) return; /* 120Hz 휴대폰은 두 번에 한 번만 그려요 */
    const f = q.shift(); if (!f) { ready = false; spare = 9; seenN = 0; return; }
    /* 1초 동안 늘 2장 넘게 남아 있었으면 한 장 덜어내서 반응을 빠르게 해요 */
    spare = Math.min(spare, q.length);
    if (++seenN >= 60) { if (spare >= 2) q.shift().close(); spare = 9; seenN = 0; }
    next = Math.max(next + PERIOD, now - PERIOD);
    if (canvas.width !== f.displayWidth || canvas.height !== f.displayHeight) { canvas.width = f.displayWidth; canvas.height = f.displayHeight; }
    cx.drawImage(f, 0, 0, canvas.width, canvas.height); f.close();
    wait += performance.now() - f.at; /* 모아 두느라 늦어진 시간 (합) */
    shown++; if (last && now - last > 25) late++; last = now;
  };
  requestAnimationFrame(tick);
};

'use strict';
// ===== 보스 도전: 데미우르고스 아르제안 (제우스) — 제니스 정상 =====
// 1페이즈: 높은 옥좌에서 내려다보며 낙뢰 · 심판의 고리 · 푸른 부유석 빔을 명령한다.
//          공격 두 번마다 옥좌를 낮춰 "내려다보는" 순간에만 공격이 통한다.
// 2페이즈: 옥좌가 빛으로 부서지고 지상으로 내려와 순간이동 · 번개창 찌르기 · 연쇄 번개.
(function () {
  const hr = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const GOLD = '#d9b25a', GOLD_D = '#a8843a', COAT = '#f4f2ec', COAT_S = '#d9dce6', NAVY = '#22304f';
  const HAIR = '#e9edf3', HAIR_S = '#bfc7d3', EYE = '#c9b6ff', BOLT = '#bfe3ff', BOLT_C = '#5aa8ff';
  const STONE_Y = 110;
  // 다섯 부유석의 색 (헬테·로나스·이페스·오큘러스·아르제안) — 밝은 대리석 위에서도 보이도록 채도를 높였다
  const STONE_COLS = ['#22c55e', '#f5a300', '#e5384f', '#4f63ea'], STONE_BLUE = '#2f8cff', RIM = '#10203f';
  const stonePos = (lv, t) => ({ x: (lv ? lv.w : 1600) / 2, y: STONE_Y + Math.sin(t * .9) * 8 });

  // 번개 독수리: 이동 속도 배율, 자기 중심 원형 방전(반경·예고·재사용·피해)
  const EAGLE_SPD = .6, EZAP = { r: 130, tele: .9, cd: 3.6, dmg: 1, active: .12, flash: .25 };
  // 뇌운의 장벽 (엎드려 피하기): 2단계에서 아레나 한쪽 끝에서 폭풍 구름이 낮게 깔려 쓸고 온다. 지면 위 gap 보다 높은 곳은 전부 번개 띠 → 엎드리거나 대시.
  // 판정 = 그려진 띠(박스) 그대로. gap(38) 이 엎드린 키(CROUCH_H=34) 보다 4px 크다. 타이머는 모두 update(dt) 의 dt 로만 진행한다.
  const ASKY = { gap: 38, tele: .9, speed: 560, w: 48, top: -240, dmg: 1, cd0: 9, cdMin: 15, cdMax: 20, rec: 1.4 };

  function zap(big) {
    const A = Audio2; if (!A.ac) return;
    A.noise(big ? .5 : .28, big ? .45 : .3, big ? 2200 : 3200, 'bandpass', 0, null, .7);
    A.tone(big ? 90 : 140, big ? .4 : .2, 'sawtooth', big ? .14 : .08, 40);
  }
  function hum() { const A = Audio2; if (A.ac) A.tone(220, .5, 'sine', .05, 660); }

  // 지그재그 번개
  function drawBolt(c, x1, y1, x2, y2, w = 3, col = BOLT, seg = 10, amp = 14) {
    c.save(); c.strokeStyle = col; c.lineWidth = w; c.shadowColor = BOLT_C; c.shadowBlur = 18; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x1, y1);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 1; i < seg; i++) { const k = i / seg, o = rand(-1, 1) * amp; c.lineTo(x1 + dx * k + nx * o, y1 + dy * k + ny * o); }
    c.lineTo(x2, y2); c.stroke();
    c.lineWidth = Math.max(1, w * .4); c.strokeStyle = '#ffffff'; c.stroke();
    c.restore();
  }

  // Z자 번개: 바늘처럼 뾰족한 양 끝 + 가운데 두 번 꺾인 푸른 번개창. ang = 진행 방향
  // 좌표는 길이 1 기준 [진행축, 가로축] 외곽선 — 그리기와 판정이 같은 다각형을 쓴다
  const ZSHAPE = [[-.5, 0], [.01, -.099], [-.007, .011], [.243, -.049], [.24, .05], [.5, 0], [.216, .096], [.219, .001], [-.042, .053], [-.028, -.054]];
  function zPts(z) { const co = Math.cos(z.ang) * z.len, si = Math.sin(z.ang) * z.len; return ZSHAPE.map(([u, v]) => [z.x + u * co - v * si, z.y + u * si + v * co]); }
  function zHit(z, p) {
    const r = { x: p.x - 1, y: p.y - 1, w: p.w + 2, h: p.h + 2 }, q = zPts(z);
    for (let i = 0; i < q.length; i++) {
      const [ax, ay] = q[i], [bx, by] = q[(i + 1) % q.length], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
      for (let k = 0; k <= n; k++) { const px = lerp(ax, bx, k / n), py = lerp(ay, by, k / n); if (px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h) return true; }
    }
    return false;
  }
  // 마지막 심판의 낙뢰 한 열: 번개창 3자루 (간격 50 = 열 간격 150의 1/3 → 안전지대 밖에는 틈이 없다)
  const zColumn = z => [-50, 0, 50].map(o => ({ x: z.x + o, y: z.y + z.h / 2, len: z.h, ang: Math.PI / 2 }));
  // flat: 잔상(단색), hot: 발사 직전 점멸
  function drawZ(c, z, { alpha = 1, flat = false, hot = false } = {}) {
    const q = zPts(z), poly = ids => { c.beginPath(); ids.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); };
    const mid = [[1, 9], [2, 8], [3, 7], [4, 6]].map(([i, j]) => [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2]);
    c.save(); c.globalAlpha *= alpha; c.lineJoin = 'miter'; c.miterLimit = 6;
    poly(q); c.fillStyle = hot ? BOLT : STONE_BLUE; c.fill();
    if (!flat) {
      // 능선 양쪽 면: 왼쪽 위를 향한 면은 밝게, 반대 면은 어둡게
      const lit = Math.cos(z.ang) - Math.sin(z.ang) >= 0;
      const sideA = [q[0], q[1], q[2], q[3], q[4], q[5], ...mid.slice().reverse()], sideB = [q[5], q[6], q[7], q[8], q[9], q[0], ...mid];
      if (!hot) { poly(lit ? sideA : sideB); c.fillStyle = BOLT_C; c.fill(); poly(lit ? sideB : sideA); c.fillStyle = STONE_BLUE; c.fill(); }
      c.beginPath(); [q[0], ...mid, q[5]].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke();
      poly(q); c.strokeStyle = RIM; c.lineWidth = 1.6; c.stroke();
    }
    c.restore();
  }
  // ===== 그래픽: 공통 스타일 (짙은 남색 윤곽선 + 3톤 셀 셰이딩, 빛은 왼쪽 위) =====
  const OL = 'rgba(28,31,51,.85)', SKIN = '#f6dccb', SKIN_S = '#dfb59f', MANT = '#2b3c68';
  const SH = 'rgba(110,125,170,.34)', HI = 'rgba(255,255,255,.55)';
  // path(c) 로 윤곽을 만들고 → 기본색 → 오른쪽·아래 그림자 → 왼쪽 위 하이라이트 → 윤곽선
  function cel(c, path, bb, base, shade = SH, hi = HI, lw = 1.5) {
    c.save(); c.beginPath(); path(c); c.fillStyle = base; c.fill(); c.clip();
    const x0 = bb[0], y0 = bb[1], w = bb[2] - bb[0], h = bb[3] - bb[1];
    if (shade) { c.fillStyle = shade; c.fillRect(x0 + w * .58, y0, w * .5, h); c.fillRect(x0, y0 + h * .82, w, h * .2); }
    if (hi) { c.fillStyle = hi; c.fillRect(x0, y0, w * .2, h * .75); }
    c.restore();
    c.save(); c.beginPath(); path(c); c.lineJoin = 'round'; c.strokeStyle = OL; c.lineWidth = lw; c.stroke(); c.restore();
  }
  function limb(c, pts, w, col) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.strokeStyle = OL; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore();
  }
  function glove(c, x, y, r = 3.3) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fillStyle = '#fbfbff'; c.fill(); c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke(); c.restore(); }
  function boot(c, x, y, up) { c.save(); c.beginPath(); c.moveTo(x - 4.5, y - 5); c.lineTo(x + 3, y - 5); c.lineTo(x + 7.5, y - 1); c.lineTo(x + 7.5, y + 1); c.lineTo(x - 4.5, y + 1); c.closePath(); c.fillStyle = '#1d2034'; c.fill(); c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke(); c.fillStyle = GOLD; c.fillRect(x - 4.5, y - 5, 7.5, 1.6); c.restore(); }

  // 번개 독수리 (제우스의 상징): 푸른 번개로 이루어진 독수리 — 깃털 겹, 흰 머리, 금빛 부리와 발톱
  function eagleWing(c, rx, ry, ang0, flapK, alpha, big) {
    const rows = [[6, 0, .18, 64, 5.2], [5, .35, .2, 44, 4.4]];
    for (const [n, off, sp, len, wd] of rows) for (let i = n - 1; i >= 0; i--) {
      const ang = ang0 + off * flapK * .3 + i * sp * (1 + flapK * .1), L = (len - i * 4.5) * big, dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
      const g = c.createLinearGradient(rx, ry, rx + dx * L, ry + dy * L); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#cfe6ff'); g.addColorStop(1, '#5aa8ff');
      c.globalAlpha = alpha; c.fillStyle = g; c.strokeStyle = 'rgba(40,90,190,.9)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(rx + px * wd, ry + py * wd); c.quadraticCurveTo(rx + dx * L * .65 + px * wd * 1.5, ry + dy * L * .65 + py * wd * 1.5, rx + dx * L, ry + dy * L);
      c.quadraticCurveTo(rx + dx * L * .62 - px * wd * 1.1, ry + dy * L * .62 - py * wd * 1.1, rx - px * wd, ry - py * wd); c.closePath(); c.fill(); c.stroke();
    }
  }
  function drawEagle(c, e, t) {
    if (e.a <= .02) return;
    c.save(); c.translate(e.x, e.y); c.scale(e.face || 1, 1); c.globalAlpha *= e.a;
    const ga = c.globalAlpha, flap = Math.sin(e.flap || 0), diving = e.state === 'dive';
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 74); g.addColorStop(0, 'rgba(150,210,255,.5)'); g.addColorStop(1, 'rgba(60,120,255,0)');
    c.fillStyle = g; c.fillRect(-74, -74, 148, 148);
    c.globalCompositeOperation = 'source-over';
    const base = diving ? -2.95 : -2.15 + flap * .55;
    c.shadowColor = '#7fc4ff'; c.shadowBlur = 8;
    eagleWing(c, -3, -2, base + (diving ? 0 : .3), flap, ga * .55, .92);           // 먼 쪽 날개
    c.shadowBlur = 0; c.globalAlpha = ga;
    // 꼬리 (부채꼴 깃 4장)
    for (let i = 0; i < 4; i++) { const a = 3.14 + (i - 1.5) * .2, L = 30 - Math.abs(i - 1.5) * 3; c.fillStyle = i % 2 ? '#bfe0ff' : '#e9f4ff'; c.strokeStyle = 'rgba(40,90,190,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-14, 1); c.lineTo(-14 + Math.cos(a) * L - 2, 1 + Math.sin(a) * L - 4); c.lineTo(-14 + Math.cos(a) * L + 2, 1 + Math.sin(a) * L + 4); c.closePath(); c.fill(); c.stroke(); }
    // 발톱 (금색)
    c.strokeStyle = '#e9b949'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 7); c.lineTo(8, 14); c.moveTo(9, 7); c.lineTo(14, 13); c.stroke();
    // 몸 (흰 → 푸른 그라데이션 + 가슴 깃털 결)
    const bg = c.createLinearGradient(0, -10, 0, 11); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#86bdf5');
    c.fillStyle = bg; c.beginPath(); c.ellipse(0, 0, 21, 9.5, 0, 0, 6.3); c.fill(); c.strokeStyle = 'rgba(40,90,190,.9)'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(90,150,230,.55)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-6 + i * 6, 2, 4.5, .2, 2.9); c.stroke(); }
    // 머리: 흰 머리 + 금빛 갈고리 부리 + 사나운 눈
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(19, -4, 8, 7, 0, 0, 6.3); c.fill(); c.strokeStyle = 'rgba(40,90,190,.9)'; c.stroke();
    c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(24, -6); c.quadraticCurveTo(35, -5, 33, 3); c.quadraticCurveTo(29, -1, 24, 0); c.closePath(); c.fill(); c.strokeStyle = '#8a5a12'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#1a2447'; c.beginPath(); c.arc(21, -6, 1.9, 0, 6.3); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(21.5, -6.6, .7, 0, 6.3); c.fill();
    c.strokeStyle = '#1a2447'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(17.5, -10); c.lineTo(24, -7.2); c.stroke();
    eagleWing(c, 1, -3, base, flap, ga, 1);                                             // 가까운 쪽 날개
    c.globalAlpha = ga * .85;
    for (let i = 0; i < 2; i++) drawBolt(c, rand(-30, 20), rand(-10, 10), rand(-52, 52), rand(-36, 26), 1.3, '#dff1ff', 4, 6);
    c.restore();
  }

  // 방전 예고: 판정 반경 테두리 + 안쪽 원이 차오른다
  function drawZapTele(c, e, k, t) {
    c.save();
    c.fillStyle = `rgba(90,168,255,${.1 + .08 * k})`; ell(c, e.x, e.y, EZAP.r, EZAP.r); c.fill();
    c.fillStyle = `rgba(70,130,235,${.2 + .15 * k})`; ell(c, e.x, e.y, EZAP.r * k, EZAP.r * k); c.fill();
    c.strokeStyle = OL; c.lineWidth = 4; ell(c, e.x, e.y, EZAP.r, EZAP.r); c.stroke();
    c.strokeStyle = k > .75 && Math.sin(t * 36) > 0 ? '#ffffff' : BOLT; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  function drawZapBurst(c, e, k) {
    c.save(); c.globalAlpha *= k;
    c.fillStyle = 'rgba(190,225,255,.3)'; ell(c, e.x, e.y, EZAP.r, EZAP.r); c.fill();
    c.strokeStyle = OL; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + rand(-.2, .2); drawBolt(c, e.x, e.y, e.x + Math.cos(an) * EZAP.r, e.y + Math.sin(an) * EZAP.r, 2.5, BOLT, 6, 9); }
    c.restore();
  }

  // 독수리 날개 모양의 번개 날개 (초월 형태의 등 뒤): 3겹 깃털 줄
  function drawWings(c, t, k) {
    if (k <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) {
      const beat = Math.sin(t * 3.2 + (s > 0 ? .25 : 0)) * .09;
      for (const [n, a0, sp, len, al, wd] of [[7, -1.32, .26, 114, .3, 7], [6, -1.06, .27, 88, .38, 6], [5, -.8, .28, 60, .5, 5]]) {
        for (let i = 0; i < n; i++) {
          const ang = a0 + i * sp + beat + Math.sin(t * 5 + i * .6) * .04, L = (len - i * 6) * k;
          const bx = s * 10, by = -66, dx = s * Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
          const g = c.createLinearGradient(bx, by, bx + dx * L, by + dy * L); g.addColorStop(0, `rgba(240,250,255,${al * k})`); g.addColorStop(1, `rgba(80,150,255,${al * .35 * k})`);
          c.fillStyle = g; c.strokeStyle = `rgba(225,242,255,${.45 * k})`; c.lineWidth = 1;
          c.beginPath(); c.moveTo(bx + px * wd, by + py * wd); c.quadraticCurveTo(bx + dx * L * .6 + px * wd * 1.4, by + dy * L * .6 + py * wd * 1.4, bx + dx * L, by + dy * L);
          c.quadraticCurveTo(bx + dx * L * .6 - px * wd * 1.4, by + dy * L * .6 - py * wd * 1.4, bx - px * wd, by - py * wd); c.closePath(); c.fill(); c.stroke();
        }
      }
    }
    c.restore();
  }

  // 아이기스: 청동·황금 방패 (고르곤 없이 번개 룬 문양) — 물결 테두리 · 보석 · 중앙의 번개
  function drawAegis(c, x, y, dir, t, k, hit) {
    c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha *= Math.min(1, k * 1.4);
    const R = 32;
    c.shadowColor = '#ffd166'; c.shadowBlur = 16 + (hit ? 16 : 0);
    const rim = () => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = R + (i % 2 ? 0 : 3.2); i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); };
    const g = c.createRadialGradient(-9, -11, 3, 0, 0, R + 3); g.addColorStop(0, '#fff6cc'); g.addColorStop(.45, '#e9bd54'); g.addColorStop(1, '#8a5a22');
    rim(); c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = '#3a220c'; c.stroke();
    c.strokeStyle = '#5a3b1c'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R - 7, 0, 6.3); c.stroke();
    c.fillStyle = '#2a3f78'; c.beginPath(); c.arc(0, 0, R - 9, 0, 6.3); c.fill();
    c.save(); c.rotate(t * .8); c.strokeStyle = '#ffd166'; c.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(R - 17, 0); c.lineTo(R - 14, -3); c.lineTo(R - 11, 1); c.lineTo(R - 8, -2); c.stroke(); }
    c.restore();
    // 중앙: 번개 문양 + 푸른 보석
    c.fillStyle = '#ffe9a0'; c.strokeStyle = '#3a220c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(3, -14); c.lineTo(-6, 1); c.lineTo(0, 1); c.lineTo(-4, 14); c.lineTo(7, -3); c.lineTo(1, -3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#9fd4ff'; c.beginPath(); c.arc(0, 0, 3.2, 0, 6.3); c.fill(); c.strokeStyle = '#3a220c'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-10, -12, 8, 3.5, -.7, 0, 6.3); c.fill();
    c.restore();
  }
  // 피뢰침 + 전기줄 (스팀펑크): 하늘에서 떨어져 꽂히는 황동 피뢰침, 활성화되면 아르제안과 이어지는 푸른 전기줄
  // LROD.len = 땅에 박힌 밑동(yb)에서 유리 구체 중심(= 전기줄 끝)까지의 높이, embed = 땅속으로 박힌 깊이
  const LROD = { tele: .8, fall: 2600, pre: .6, live: 3.5, fade: .35, len: 70, embed: 6, hw: 12, dmg: 1, cableW: 14, cdMin: 10, cdMax: 14, cd0: 5 };
  // 선분(a→b)이 pad 만큼 부풀린 박스와 만나는지 (Liang-Barsky): 전기줄 판정 = 두께 2*pad 의 선분 vs 플레이어 박스
  function segHitsBox(ax, ay, bx, by, bx0, pad) {
    const x0 = bx0.x - pad, y0 = bx0.y - pad, x1 = bx0.x + bx0.w + pad, y1 = bx0.y + bx0.h + pad, dx = bx - ax, dy = by - ay; let t0 = 0, t1 = 1;
    for (const [pp, qq] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) {
      if (pp === 0) { if (qq < 0) return false; } else { const q = qq / pp; if (pp < 0) { if (q > t1) return false; if (q > t0) t0 = q; } else { if (q < t0) return false; if (q < t1) t1 = q; } }
    }
    return true;
  }
  const BR = '#d9a441', BR_L = '#f4d27a', BR_D = '#8d5e1f', CU = '#c0683c', CU_D = '#7c3a1e';
  // 피뢰침 본체 (밑동 yb 기준, 위로 그린다): 3톤 셀 셰이딩(좌상단 광원) 황동 막대 · 기어 마디 · 리벳 · 구리 코일 · 유리 구체
  function drawLRod(c, r, t) {
    const sh = r.state === 'stuck' ? Math.sin(t * 70) * 1.2 : 0, ch = r.state === 'stuck' ? clamp(r.t / LROD.pre, 0, 1) : 0;
    c.save(); c.translate(r.x + sh, r.yb);
    if (r.state === 'fall') { c.strokeStyle = 'rgba(191,227,255,.35)'; c.lineWidth = 2; for (const ox of [-6, 0, 6]) { c.beginPath(); c.moveTo(ox, -LROD.len - 90 - Math.abs(ox) * 6); c.lineTo(ox, -LROD.len - 10); c.stroke(); } } // 낙하 잔상
    c.lineJoin = 'round'; c.strokeStyle = OL; c.lineWidth = 2;
    c.fillStyle = BR_D; c.beginPath(); c.moveTo(-5, -2); c.lineTo(0, 12); c.lineTo(5, -2); c.closePath(); c.fill(); c.stroke(); // 땅에 박히는 뾰족한 밑동
    c.fillStyle = BR; c.fillRect(-4.5, -LROD.len + 6, 9, LROD.len - 8); c.strokeRect(-4.5, -LROD.len + 6, 9, LROD.len - 8); // 막대: 중간톤
    c.fillStyle = BR_L; c.fillRect(-3.5, -LROD.len + 7, 2.5, LROD.len - 10); c.fillStyle = BR_D; c.fillRect(2, -LROD.len + 7, 2, LROD.len - 10); // 밝은톤 · 어두운톤
    c.fillStyle = BR_D; c.fillRect(-9, -9, 18, 7); c.strokeRect(-9, -9, 18, 7); c.fillStyle = BR; c.fillRect(-9, -9, 18, 3); // 밑동 받침
    // 기어 마디 (톱니 + 중심 리벳)
    c.save(); c.translate(0, -24); c.rotate(r.t * (r.state === 'stuck' ? 6 : 1.5));
    c.fillStyle = BR; c.beginPath(); for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8, rr = i % 2 ? 9 : 12; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); c.stroke();
    c.fillStyle = BR_L; c.beginPath(); c.arc(-2, -2, 5, Math.PI * .6, Math.PI * 1.6); c.lineTo(-2, -2); c.fill();
    c.fillStyle = BR_D; c.beginPath(); c.arc(0, 0, 3.2, 0, 6.3); c.fill(); c.stroke(); c.restore();
    // 구리 코일 (사선 감김) + 황동 고리 + 리벳
    c.fillStyle = CU; c.fillRect(-7, -LROD.len + 10, 14, 24); c.strokeRect(-7, -LROD.len + 10, 14, 24);
    c.strokeStyle = CU_D; c.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const yy = -LROD.len + 13 + i * 4.6; c.beginPath(); c.moveTo(-7, yy + 2.5); c.lineTo(7, yy - 2.5); c.stroke(); }
    c.fillStyle = 'rgba(255,200,150,.55)'; c.fillRect(-6, -LROD.len + 11, 2.5, 22);
    c.strokeStyle = OL; c.lineWidth = 2; c.fillStyle = BR; for (const yy of [-LROD.len + 6, -38]) { c.fillRect(-8, yy, 16, 4); c.strokeRect(-8, yy, 16, 4); }
    c.fillStyle = BR_L; for (const [rx, ry] of [[-5, -LROD.len + 8], [5, -LROD.len + 8], [-5, -36], [5, -36]]) { c.beginPath(); c.arc(rx, ry, 1.2, 0, 6.3); c.fill(); }
    // 끝의 유리 구체 + 첨탑
    c.fillStyle = BR; c.beginPath(); c.moveTo(-3, -LROD.len - 7); c.lineTo(0, -LROD.len - 22); c.lineTo(3, -LROD.len - 7); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = BR_D; c.fillRect(-7, -LROD.len + 3, 14, 4); c.strokeRect(-7, -LROD.len + 3, 14, 4);
    c.fillStyle = ch > .5 && Math.sin(t * 60) > 0 ? '#ffffff' : '#7fbcff'; c.beginPath(); c.arc(0, -LROD.len, 9, 0, 6.3); c.fill(); c.stroke(); // 구체: 충전 중에는 깜빡인다
    c.fillStyle = '#bfe3ff'; c.beginPath(); c.arc(-2, -LROD.len - 2, 6, Math.PI * .8, Math.PI * 1.9); c.lineTo(-2, -LROD.len - 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(-4, -LROD.len - 4, 2, 0, 6.3); c.fill();
    if (ch > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(120,190,255,${.25 + .4 * ch})`; c.beginPath(); c.arc(0, -LROD.len, 14 + 8 * ch, 0, 6.3); c.fill(); }
    c.restore();
  }
  // 전기줄: 곧은 판정 선분(두께 LROD.cableW) 안쪽에서만 지글거리는 꺾은선 (진폭 5px). 3겹: 넓은 푸른 띠 · 번개색 · 흰 심지
  function drawCable(c, ax, ay, bx, by, t, k, live) {
    const len = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / len, ny = (bx - ax) / len, n = Math.max(4, Math.ceil(len / 28)), fr = Math.floor(t * 22);
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, o = (i === 0 || i === n ? 0 : (hr(fr * 5 + i * 3.7) - .5) * 10); pts.push([ax + (bx - ax) * u + nx * o, ay + (by - ay) * u + ny * o]); }
    c.save(); c.globalAlpha = k; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [col, w] of live ? [['rgba(60,130,255,.38)', LROD.cableW], [BOLT_C, 7], [BOLT, 4], ['#ffffff', 1.8]] : [['rgba(191,227,255,.8)', 2]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    }
    c.restore();
  }
  // 줄 끝에 고정된 불꽃 노드 (피뢰침이 있던 자리)
  function drawNode(c, x, y, t, k) {
    c.save(); c.globalAlpha = k; c.translate(x, y);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(90,168,255,.35)'; c.beginPath(); c.arc(0, 0, 16 + Math.sin(t * 30) * 3, 0, 6.3); c.fill(); c.globalCompositeOperation = 'source-over';
    c.strokeStyle = BOLT; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const an = i * 1.047 + t * 5, r0 = 6, r1 = 11 + hr(Math.floor(t * 20) + i) * 8; c.beginPath(); c.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); c.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); c.stroke(); }
    c.fillStyle = '#ffffff'; c.strokeStyle = BOLT_C; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, 0, 6.3); c.fill(); c.stroke();
    c.restore();
  }

  // 초월 형태의 뒤쪽 기운: 후광 + 번개 날개 + 3겹 불꽃 + 발밑 충격 고리
  function auraBack(c, t, form, st) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const R = 100 + Math.sin(t * 9) * 6, ag = c.createRadialGradient(0, -48, 6, 0, -48, R);
    ag.addColorStop(0, `rgba(190,230,255,${.6 * form})`); ag.addColorStop(.45, `rgba(70,140,255,${.32 * form})`); ag.addColorStop(1, 'rgba(40,90,255,0)');
    c.fillStyle = ag; c.fillRect(-R, -48 - R, R * 2, R * 2);
    c.restore();
    if (st.wings) drawWings(c, t, st.wings * form);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let layer = 0; layer < 3; layer++) {
      const col = ['rgba(60,120,255,', 'rgba(130,190,255,', 'rgba(240,250,255,'][layer], ka = [.26, .3, .4][layer], wd = [12, 9, 5][layer], hh0 = [92, 70, 48][layer];
      for (let i = -3; i <= 3; i++) {
        const hh = (hh0 + 30 * Math.sin(t * 8 + i * 1.7 + layer) + (i === 0 ? 30 : 0)) * form, bx = i * 9 * (1 - layer * .15), sw = Math.sin(t * 6 + i + layer) * 6;
        c.fillStyle = col + (ka * form) + ')';
        c.beginPath(); c.moveTo(bx - wd, -2); c.quadraticCurveTo(bx - wd - 3 + sw, -hh * .55, bx + sw * .6, -hh - 18); c.quadraticCurveTo(bx + wd + 3 + sw, -hh * .55, bx + wd, -2); c.fill();
      }
    }
    const rg = c.createRadialGradient(0, -2, 4, 0, -2, 50); rg.addColorStop(0, `rgba(190,225,255,${.5 * form})`); rg.addColorStop(1, 'rgba(60,120,255,0)');
    c.fillStyle = rg; c.beginPath(); c.ellipse(0, -2, 50, 9, 0, 0, 6.3); c.fill();
    c.restore();
  }

  // ----- 아르제안 그리기 (발밑 기준) -----
  // st: t, sit, cast, spear(0~1), glow, walk, down, kneel, fly, form(0~1), wings, awaken, alpha, flash, portrait
  function drawArgean(c, x, y, face, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2.2)', x - 240, y - 280, 480, 340, g => drawArgean(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, form = st.form || 0, sit = !!st.sit, kneel = !!(st.kneel || st.down), fly = !!st.fly;
    c.save(); c.translate(x, y);
    if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
    c.scale(face, 1);
    const breath = Math.sin(t * 2.1) * .7, flap = Math.sin(t * 2.2) * 2 + (fly ? Math.sin(t * 7) * 2.5 : 0);
    if (form > 0 && !sit) auraBack(c, t, st.down ? form * .25 : form, st);
    if (kneel) { c.translate(2, 13); c.rotate(.1); }           // 무릎 꿇은 자세: 몸을 낮추고 숙인다
    const top = (sit ? -62 : -70) + breath * .4, bot = sit ? -26 : -8, hy = top - 17 + breath * .3 + (st.down ? 4 : 0);
    const mid = (top + bot) / 2, fl = flap * .6;

    // ---- 망토 (뒤): 남색 안감 + 금 테두리 ----
    const cape = k => { k.moveTo(-12, top + 2); k.quadraticCurveTo(-21, mid, -25 - flap * 1.4 - (fly ? 9 : 0), bot + (sit ? 2 : 4)); k.lineTo(-4, bot + 2); k.lineTo(-4, top + 4); k.closePath(); };
    cel(c, cape, [-34, top, -4, bot + 4], MANT, 'rgba(8,12,36,.4)', 'rgba(130,160,235,.3)');
    c.save(); c.strokeStyle = GOLD; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-12, top + 2); c.quadraticCurveTo(-21, mid, -25 - flap * 1.4 - (fly ? 9 : 0), bot + (sit ? 2 : 4)); c.stroke(); c.restore();

    // ---- 다리 · 장화 ----
    const lc = '#2a2e45';
    if (sit) { limb(c, [[-3, -30], [14, -30], [15, -5]], 5, '#1f2237'); boot(c, 15, -3); limb(c, [[4, -28], [21, -28], [22, -3]], 5, lc); boot(c, 22, -1); }
    else if (kneel) { limb(c, [[-3, -20], [-13, -7], [-21, -3]], 5, '#1f2237'); boot(c, -21, -1); limb(c, [[5, -20], [17, -13], [15, -3]], 5, lc); boot(c, 15, -1); }
    else if (fly) { const sw = Math.sin(t * 5) * 3; limb(c, [[-3, -22], [-6 + sw, -4]], 5, '#1f2237'); boot(c, -6 + sw, 0); limb(c, [[5, -22], [8 - sw, -6]], 5, lc); boot(c, 8 - sw, -2); }
    else { const k = st.walk ? Math.sin(t * 6) * 4 : 0; limb(c, [[-3, -22], [-3 + k, -3]], 5, '#1f2237'); boot(c, -3 + k, 0); limb(c, [[5, -22], [5 - k, -3]], 5, lc); boot(c, 5 - k, 0); }

    // ---- 먼 쪽 팔 ----
    const fsx = -9, fsy = top + 7;
    if (st.awaken !== undefined) { limb(c, [[fsx, fsy], [-24 - st.awaken * 8, top - 8]], 5, '#cfd5e4'); }
    else if (sit) { limb(c, [[fsx, fsy], [-10, top + 20], [-4, top + 26]], 5, '#cfd5e4'); glove(c, -4, top + 26); }
    else if (kneel) { limb(c, [[fsx, fsy], [-12, top + 22], [-18, top + 30]], 5, '#cfd5e4'); glove(c, -18, top + 30); }
    else { limb(c, [[fsx, fsy], [-12 - fl * .2, top + 20], [-12 - fl * .4, top + 33]], 5, '#cfd5e4'); glove(c, -12 - fl * .4, top + 33); }

    // ---- 몸: 긴 흰 코트 (3톤 셀 셰이딩) ----
    const coat = k => { k.moveTo(-13, top); k.lineTo(13, top); k.quadraticCurveTo(16, mid, 18 + fl, bot); k.lineTo(-18 - fl, bot); k.quadraticCurveTo(-16, mid, -13, top); k.closePath(); };
    cel(c, coat, [-19, top, 19, bot], '#f6f4ee', 'rgba(120,132,176,.36)', 'rgba(255,255,255,.7)');
    // 앞섶 안쪽 조끼 + 단추
    c.save(); c.beginPath(); coat(c); c.clip();
    c.fillStyle = '#22304f'; c.beginPath(); c.moveTo(-3.5, top); c.lineTo(5, top); c.lineTo(3, mid + 8); c.lineTo(-2, mid + 8); c.closePath(); c.fill();
    c.fillStyle = GOLD; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(.6, top + 8 + i * 8, 1.3, 0, 6.3); c.fill(); }
    // 번개 문양 금 세공 (앞자락 양쪽) + 밑단 지그재그
    c.strokeStyle = GOLD; c.lineWidth = 1.3; c.lineJoin = 'round';
    for (const sx of [-9, 9]) { c.beginPath(); c.moveTo(sx, top + 26); for (let yy = top + 26, i = 0; yy < bot - 7; yy += 7, i++) c.lineTo(sx + (i % 2 ? 3.2 : -3.2), yy + 7); c.stroke(); }
    c.beginPath(); for (let xx = -20, i = 0; xx <= 20; xx += 4, i++) { i ? c.lineTo(xx, bot - 3 - (i % 2 ? 2.4 : 0)) : c.moveTo(xx, bot - 3); } c.stroke();
    c.fillStyle = GOLD; c.fillRect(-20, bot - 1.5, 40, 2.6);
    // 허리띠 + 푸른 보석 버클
    c.fillStyle = GOLD_D; c.fillRect(-14, top + 22, 28, 3.4); c.fillStyle = '#7fc4ff'; c.beginPath(); c.arc(.6, top + 23.7, 2.6, 0, 6.3); c.fill();
    // 금 사슬 (가슴을 가로지름)
    c.strokeStyle = 'rgba(255,225,130,.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, top + 2); c.quadraticCurveTo(0, top + 12, 10, top + 2); c.stroke();
    c.restore();
    // 윤곽을 다시 한 번 (clip 안쪽 장식 위로)
    c.save(); c.beginPath(); coat(c); c.strokeStyle = OL; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(); c.restore();
    // 세운 칼라 (금 테두리)
    cel(c, k => { k.moveTo(-8, top + 1); k.lineTo(-6, top - 7); k.lineTo(-1, top - 3); k.lineTo(1, top + 1); k.closePath(); }, [-8, top - 7, 1, top + 1], '#fbfaf6', SH, HI, 1.2);
    cel(c, k => { k.moveTo(8.5, top + 1); k.lineTo(7, top - 7); k.lineTo(2, top - 3); k.lineTo(1, top + 1); k.closePath(); }, [1, top - 7, 8.5, top + 1], '#f1efe8', SH, null, 1.2);
    c.strokeStyle = GOLD; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, top + 1); c.lineTo(-6, top - 7); c.moveTo(8.5, top + 1); c.lineTo(7, top - 7); c.stroke();
    // 견장 + 술
    for (const sx of [-1, 1]) {
      cel(c, k => { k.moveTo(sx * 8, top - 2); k.quadraticCurveTo(sx * 18, top - 4, sx * 16, top + 5); k.lineTo(sx * 8, top + 4); k.closePath(); }, [-18, top - 4, 18, top + 5], GOLD, 'rgba(90,60,10,.4)', 'rgba(255,245,200,.6)', 1.3);
      c.strokeStyle = GOLD_D; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sx * (10 + i * 2.2), top + 5); c.lineTo(sx * (10.5 + i * 2.2), top + 10 + (i % 2)); c.stroke(); }
    }

    // ---- 가까운 쪽 팔 · 홀(왕홀) ----
    const sx0 = 7, sy0 = top + 7, slv = '#f2f0ea';
    if (st.awaken !== undefined) {
      const ax = 26 + st.awaken * 8;
      limb(c, [[sx0, sy0], [ax, top - 8]], 5, slv); glove(c, ax, top - 9, 3.8);
      c.save(); c.globalCompositeOperation = 'lighter'; for (const sg of [-1, 1]) { const hx = sg * (ax + (sg < 0 ? 4 : 0)), gg = c.createRadialGradient(hx, top - 10, 1, hx, top - 10, 12); gg.addColorStop(0, 'rgba(220,240,255,.9)'); gg.addColorStop(1, 'rgba(70,140,255,0)'); c.fillStyle = gg; c.beginPath(); c.arc(hx, top - 10, 12, 0, 6.3); c.fill(); } c.restore();
    } else if (st.spear !== undefined || st.portrait) {
      const thr = st.spear || 0, hx = st.portrait ? 21 : 9 + thr * 18, hy = -46;
      limb(c, [[sx0, sy0], [hx - 3, hy - 8], [hx, hy]], 5, slv);
      c.save(); c.translate(hx, hy); if (st.portrait) c.rotate(-Math.PI / 2);
      limb(c, [[-42, 0], [34, 0]], 3, STONE_BLUE);                                  // 푸른 자루
      c.fillStyle = BOLT; c.fillRect(-6, -2.6, 4, 5.2); c.fillRect(14, -2.6, 3, 5.2);   // 밝은 보석 띠
      // 독수리 머리 장식 (뒤쪽 끝). 세워 쥔 초상에서는 머리가 뒤집히지 않게 바로 세운다
      c.save(); if (st.portrait) { c.translate(-42, -1); c.rotate(Math.PI / 2); c.scale(-1, 1); c.translate(42, 1); }
      c.fillStyle = BOLT_C; c.beginPath(); c.arc(-42, -1, 6.5, 0, 6.3); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = STONE_BLUE; c.beginPath(); c.moveTo(-47, -4); c.quadraticCurveTo(-58, -3, -55, 4); c.quadraticCurveTo(-51, 0, -47, 1); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#1b2a55'; c.fillRect(-44, -3.6, 2.2, 2.2); c.fillStyle = BOLT; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-40 + i * 3, -6); c.lineTo(-38 + i * 3, -12); c.lineTo(-36 + i * 3, -6); c.closePath(); c.fill(); }
      c.restore();
      // 번개 날 (앞쪽)
      c.shadowColor = BOLT_C; c.shadowBlur = st.glow ? 22 : 10; c.fillStyle = '#d8efff'; c.beginPath(); c.moveTo(34, -7); c.lineTo(62, 0); c.lineTo(34, 7); c.lineTo(38, 0); c.closePath(); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#3b78d8'; c.lineWidth = 1.3; c.stroke();
      if (st.glow) drawBolt(c, 38, 0, 70 + Math.random() * 20, rand(-10, 10), 1.5, BOLT, 5, 6);
      c.restore(); glove(c, hx, hy, 3.5);
    } else if (st.cast) {
      limb(c, [[sx0, sy0], [15, top - 2], [17, top - 16]], 5, slv); glove(c, 17, top - 17, 3.6);
      const oy = top - 24, pr = 5 + Math.sin(t * 30) * 1.4;
      c.save(); c.globalCompositeOperation = 'lighter'; const og = c.createRadialGradient(17, oy, 1, 17, oy, pr * 3.2); og.addColorStop(0, 'rgba(255,255,255,.95)'); og.addColorStop(.4, 'rgba(150,205,255,.7)'); og.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = og; c.beginPath(); c.arc(17, oy, pr * 3.2, 0, 6.3); c.fill(); c.restore();
      c.strokeStyle = 'rgba(190,225,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.arc(17, oy, pr * 1.9 + Math.sin(t * 20) * 1, 0, 6.3); c.stroke();
    } else if (sit) {
      limb(c, [[sx0, sy0], [13, top + 17], [20, top + 22]], 5, slv); glove(c, 20, top + 22);
    } else if (kneel) {
      limb(c, [[sx0, sy0], [14, top + 20], [15, top + 33]], 5, slv); glove(c, 15, top + 33);
    } else {
      limb(c, [[sx0, sy0], [11 + fl * .2, top + 20], [10 + fl * .4, top + 34]], 5, slv); glove(c, 10 + fl * .4, top + 34);
    }

    // ---- 머리 ----
    c.fillStyle = SKIN_S; c.fillRect(-3, top - 6, 8, 10);                         // 목
    // 뒤로 흐르는 긴 은발 (머리 뒤)
    const sway = Math.sin(t * 3) * 2 + (fly ? 5 : 0) + flap * .5;
    cel(c, k => { k.moveTo(-6, hy - 13); k.quadraticCurveTo(-22, hy - 8, -22, hy + 6); k.quadraticCurveTo(-24 - sway, hy + 16, -21 - sway * 1.6, hy + 28); k.quadraticCurveTo(-13, hy + 17, -8, hy + 9); k.closePath(); }, [-26, hy - 13, -6, hy + 28], '#dfe5ef', 'rgba(110,125,170,.45)', null);
    c.fillStyle = SKIN; c.strokeStyle = OL; c.lineWidth = 1.2; c.beginPath(); c.ellipse(-9, hy + 2, 2.6, 3.6, 0, 0, 6.3); c.fill(); c.stroke(); // 귀
    cel(c, k => k.ellipse(0, hy, 14, 15, 0, 0, 6.3), [-14, hy - 15, 14, hy + 15], SKIN, 'rgba(190,130,120,.28)', 'rgba(255,255,255,.32)');
    // 윗머리: 단정하게 뒤로 넘긴 은발 (뭉치 + 윤기 띠)
    cel(c, k => { k.moveTo(12.5, hy - 5.5); k.quadraticCurveTo(11, hy - 18, -1, hy - 17.5); k.quadraticCurveTo(-16, hy - 15, -16, hy + 3); k.lineTo(-12, hy + 11); k.lineTo(-8.5, hy + 3); k.quadraticCurveTo(-1, hy - 8, 12.5, hy - 5.5); k.closePath(); }, [-16, hy - 18, 13, hy + 11], '#f0f3f9', 'rgba(125,140,185,.5)', 'rgba(255,255,255,.9)');
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(9, hy - 9); c.quadraticCurveTo(-1, hy - 15.5, -12, hy - 8); c.stroke();
    c.strokeStyle = 'rgba(95,110,160,.5)'; c.lineWidth = 1; for (const [a, b, c2] of [[8, -8, -14], [5, -11, -15], [2, -13, -15.5]]) { c.beginPath(); c.moveTo(a, hy + b + 3); c.quadraticCurveTo(-2, hy + b - 3, c2, hy + b + 6); c.stroke(); }
    // 구레나룻
    c.fillStyle = '#c9d1e0'; c.beginPath(); c.moveTo(-8, hy - 2); c.lineTo(-5, hy - 1.5); c.quadraticCurveTo(-5.2, hy + 4, -6.8, hy + 6); c.lineTo(-8.5, hy + 3); c.closePath(); c.fill();
    // 금 이마띠 + 푸른 보석
    c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(-13.5, hy - 8.5); c.quadraticCurveTo(0, hy - 15.5, 12.8, hy - 5.8); c.stroke();
    c.strokeStyle = form > .4 ? '#bfe8ff' : '#e9c05a'; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = '#7fc4ff'; c.strokeStyle = OL; c.lineWidth = 1; c.beginPath(); c.moveTo(11.6, hy - 9.6); c.lineTo(14.4, hy - 6.4); c.lineTo(11.6, hy - 3.2); c.lineTo(9, hy - 6.4); c.closePath(); c.fill(); c.stroke();
    // 푸른 초월 형태: 곤두선 푸른 머리카락
    if (form > .3 && !st.down) {
      c.save(); const fa = Math.min(1, form * 1.4); c.globalAlpha *= fa; c.shadowColor = '#7fc4ff'; c.shadowBlur = 14;
      for (let i = -3; i <= 3; i++) {
        const bx = i * 4.6 - 2, tx = i * 8 + Math.sin(t * 11 + i * 2) * 2.4 - 3, ty = hy - 22 - (3 - Math.abs(i)) * 5 - 6 * form + Math.sin(t * 13 + i) * 2;
        const sg = c.createLinearGradient(bx, hy - 9, tx, ty); sg.addColorStop(0, '#ffffff'); sg.addColorStop(.55, '#cfe8ff'); sg.addColorStop(1, '#5aa8ff');
        c.fillStyle = sg; c.strokeStyle = '#2f6fd6'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(bx - 5, hy - 8); c.quadraticCurveTo(bx - 3 + (tx - bx) * .3, (hy - 8 + ty) / 2, tx, ty); c.quadraticCurveTo(bx + 3 + (tx - bx) * .3, (hy - 8 + ty) / 2 + 2, bx + 5, hy - 8); c.closePath(); c.fill(); c.stroke();
      }
      c.restore();
    }
    // 얼굴: 눈썹 · 졸린 듯 무심한 눈 · 코 · 입
    const ey = hy + 1.5, awake = form > .5;
    c.strokeStyle = awake ? '#7aa8e8' : '#9ba5bb'; c.lineWidth = 1.9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-4.5, hy - 5.3); c.lineTo(3.5, hy - 4.2); c.moveTo(4.5, hy - 4.6); c.lineTo(12.5, hy - 3.4); c.stroke();
    for (const [ex, sc] of [[-.5, .8], [8.2, 1]]) {
      if (st.down) { c.strokeStyle = '#2a2236'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ex - 4.5 * sc, ey); c.quadraticCurveTo(ex, ey + 2.2, ex + 4.6 * sc, ey); c.stroke(); continue; }
      c.save(); c.beginPath(); c.moveTo(ex - 4.6 * sc, ey + .6); c.quadraticCurveTo(ex, ey - 4.2 * sc, ex + 5 * sc, ey + .2); c.quadraticCurveTo(ex, ey + 3.3 * sc, ex - 4.6 * sc, ey + .6); c.closePath(); c.fillStyle = '#fbfbff'; c.fill(); c.clip();
      const ix = ex + 1.2 * sc;
      const ig = c.createLinearGradient(0, ey - 3, 0, ey + 3.5); ig.addColorStop(0, awake ? '#ffffff' : '#d6c6ff'); ig.addColorStop(1, awake ? '#7ec6ff' : '#7d62d6');
      c.shadowColor = awake ? '#9fd4ff' : EYE; c.shadowBlur = awake ? 10 : 5; c.fillStyle = ig; c.beginPath(); c.arc(ix, ey + .3, 3.1 * sc, 0, 6.3); c.fill(); c.shadowBlur = 0;
      c.fillStyle = awake ? '#3a6fd0' : '#1b1530'; c.beginPath(); c.arc(ix + .3, ey + .4, 1.2 * sc, 0, 6.3); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - .9 * sc, ey - .9, .85, 0, 6.3); c.fill();
      c.fillStyle = SKIN; c.fillRect(ex - 6, ey - 5.5, 12, 3.4);                     // 무거운 윗눈꺼풀: 무표정
      c.restore();
      c.strokeStyle = '#2a2236'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(ex - 5 * sc, ey + .7); c.quadraticCurveTo(ex, ey - 3 * sc, ex + 5.3 * sc, ey + .2); c.stroke();
    }
    c.strokeStyle = 'rgba(150,100,92,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(12.4, hy + 1.8); c.lineTo(13.4, hy + 5.6); c.lineTo(11, hy + 6.1); c.stroke();
    c.strokeStyle = '#8e5f58'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(5.6, hy + 9.6); c.lineTo(10.6, hy + 9.2); c.stroke();
    c.strokeStyle = 'rgba(190,200,220,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(6, hy + 12); c.lineTo(9.6, hy + 12.4); c.stroke(); // 아래턱의 은빛 수염 자국

    // ---- 초월 형태: 몸에 튀는 전기 + 코트가 푸르게 물듦 ----
    if (form > 0 && !st.down) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(90,160,255,${.28 * form})`; c.beginPath(); coat(c); c.fill();
      c.globalCompositeOperation = 'source-over'; c.globalAlpha *= .8 * form;
      for (let k = 0; k < 2; k++) drawBolt(c, rand(-18, 18), rand(-84, -8), rand(-28, 28), rand(-96, -4), 1.3, '#e6f4ff', 4, 6);
      c.restore();
    }
    c.restore(); c.filter = 'none';
  }

  // ----- 옥좌 (대리석 + 금 세공 + 독수리 날개 + 푸른 보석) -----
  function drawThrone(c, x, seatY, t, o = {}) {
    c.save(); c.translate(x, seatY);
    if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
    const g = c.createRadialGradient(0, 30, 4, 0, 30, 92);
    g.addColorStop(0, 'rgba(90,168,255,.55)'); g.addColorStop(1, 'rgba(90,168,255,0)');
    c.fillStyle = g; c.fillRect(-92, -20, 184, 150);
    // 아래로 매달린 수정 받침 (면 분할)
    cel(c, k => { k.moveTo(-36, 24); k.lineTo(36, 24); k.lineTo(0, 50 + Math.sin(t * 2) * 1.5); k.closePath(); }, [-36, 24, 36, 52], '#cfd8ea', 'rgba(70,100,170,.4)', 'rgba(255,255,255,.7)');
    c.strokeStyle = 'rgba(70,110,190,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 24); c.lineTo(0, 50); c.moveTo(-18, 24); c.lineTo(0, 50); c.moveTo(18, 24); c.lineTo(0, 50); c.stroke();
    // 떠 있는 두 층 받침
    cel(c, k => { k.moveTo(-50, 8); k.lineTo(50, 8); k.lineTo(46, 24); k.lineTo(-46, 24); k.closePath(); }, [-50, 8, 50, 24], '#eceff6', 'rgba(110,125,170,.4)', 'rgba(255,255,255,.8)');
    c.fillStyle = GOLD; c.fillRect(-50, 8, 100, 3); c.fillRect(-44, 22, 88, 2);
    c.fillStyle = '#7fc4ff'; for (const gx of [-36, -12, 12, 36]) { c.beginPath(); c.moveTo(gx, 13); c.lineTo(gx + 2.6, 16); c.lineTo(gx, 19); c.lineTo(gx - 2.6, 16); c.closePath(); c.fill(); }
    // 독수리 날개 장식 (등받이 양쪽, 겹친 깃털 3줄)
    for (const sd of [-1, 1]) for (const [n, a0, len, col] of [[5, -.2, 40, '#f3d98c'], [4, -.45, 30, '#fff1c2']]) for (let i = 0; i < n; i++) {
      const ang = a0 - i * .17, L = len - i * 4.5, bx = sd * 25, by = -60 + i * 2.2, tx = bx + sd * Math.cos(ang) * L, ty = by + Math.sin(ang) * L + 5;
      c.fillStyle = col; c.strokeStyle = GOLD_D; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(bx, by - 1.5); c.quadraticCurveTo((bx + tx) / 2, by - 8 + (ty - by) / 3, tx, ty); c.quadraticCurveTo((bx + tx) / 2 + sd * 1, by + 6 + (ty - by) / 2, bx + sd * 2, by + 6); c.closePath(); c.fill(); c.stroke();
    }
    // 등받이: 아치형 대리석 + 남색 안쪽 패널 + 금 문장
    const back = k => { k.moveTo(-27, 8); k.lineTo(-27, -58); k.quadraticCurveTo(-27, -88, 0, -94); k.quadraticCurveTo(27, -88, 27, -58); k.lineTo(27, 8); k.closePath(); };
    cel(c, back, [-27, -94, 27, 8], '#f3f4f9', 'rgba(110,125,170,.4)', 'rgba(255,255,255,.8)', 2);
    c.save(); c.beginPath(); back(c); c.clip();
    c.fillStyle = '#22304f'; c.beginPath(); c.moveTo(-18, 0); c.lineTo(-18, -56); c.quadraticCurveTo(-18, -78, 0, -82); c.quadraticCurveTo(18, -78, 18, -56); c.lineTo(18, 0); c.closePath(); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 1.4; c.stroke();
    // 문장: 번개 + 독수리 날개 (좌우 대칭)
    c.strokeStyle = GOLD; c.lineWidth = 1.3; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 3, -48); c.quadraticCurveTo(sd * 12, -54, sd * 15, -44); c.moveTo(sd * 3, -42); c.quadraticCurveTo(sd * 10, -46, sd * 13, -37); c.moveTo(sd * 3, -36); c.quadraticCurveTo(sd * 8, -38, sd * 10, -30); c.stroke(); }
    c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(2, -62); c.lineTo(-5, -46); c.lineTo(0, -46); c.lineTo(-3, -32); c.lineTo(6, -50); c.lineTo(1, -50); c.closePath(); c.fill();
    c.restore();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.beginPath(); back(c); c.stroke();
    // 좌석 방석 + 팔걸이 (독수리 머리 끝장식)
    cel(c, k => { k.moveTo(-32, -4); k.lineTo(32, -4); k.lineTo(30, 8); k.lineTo(-30, 8); k.closePath(); }, [-32, -4, 32, 8], '#2a3f78', 'rgba(8,14,44,.45)', 'rgba(150,180,255,.3)');
    c.fillStyle = GOLD; c.fillRect(-32, -4, 64, 2);
    for (const sd of [-1, 1]) {
      cel(c, k => { k.moveTo(sd * 24, -2); k.lineTo(sd * 36, -2); k.lineTo(sd * 36, -22); k.lineTo(sd * 24, -22); k.closePath(); }, [Math.min(sd * 24, sd * 36), -22, Math.max(sd * 24, sd * 36), -2], '#e9ecf4', SH, HI, 1.3);
      c.fillStyle = '#e9c05a'; c.strokeStyle = OL; c.lineWidth = 1.2; c.beginPath(); c.arc(sd * 33, -25, 4.2, 0, 6.3); c.fill(); c.stroke();
      c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(sd * 36, -27); c.lineTo(sd * 43, -24); c.lineTo(sd * 36, -22); c.closePath(); c.fill(); c.stroke();
    }
    // 꼭대기 푸른 보석 + 후광
    const hg = c.createRadialGradient(0, -96, 1, 0, -96, 22 + Math.sin(t * 3) * 3); hg.addColorStop(0, 'rgba(150,210,255,.8)'); hg.addColorStop(1, 'rgba(60,120,255,0)');
    c.fillStyle = hg; c.beginPath(); c.arc(0, -96, 22, 0, 6.3); c.fill();
    c.fillStyle = BOLT_C; c.shadowColor = BOLT_C; c.shadowBlur = 14 + Math.sin(t * 3) * 4;
    c.beginPath(); c.moveTo(0, -108); c.lineTo(7, -97); c.lineTo(0, -88); c.lineTo(-7, -97); c.closePath(); c.fill(); c.shadowBlur = 0; c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(0, -106); c.lineTo(2.6, -98); c.lineTo(0, -92); c.closePath(); c.fill();
    c.restore();
  }

  // ===== 보스 클래스 =====
  class Argean extends Enemy {
    constructor(x, feetY) {
      super(x - 20, feetY - 160, 40, 62, 330);
      this.title = '데미우르고스 아르제안';
      this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
      this.z = 1; this.heavy = true;
      this.homeX = x; this.groundY = feetY;
      this.highY = feetY - 350; this.lowY = feetY - 112; // 옥좌 좌석 높이 (높음 / 내려다봄)
      this.throneY = this.highY; this.throneOn = true; this.throneA = 1;
      this.state = 'idle'; this.st = 0; this.atkCount = 0; this.history = [];
      this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null; this.thrust = null;
      this.alpha = 1; this.cast = false; this.spear = undefined; this.glow = false; this.walk = false;
      this.ghost = null; this.hitDone = false; this.lowSaid = false; this.qT = 0;
      // 3단계: 100~60% 옥좌 → 60~30% 강림(지상전) → 30% 이하 푸른 초월 형태
      this.phase3 = false; this.form = 0; this.zs = []; this.zq = []; this.zqT = 0; this.after = []; this.decor = []; this.finaleDone = false;
      this.phaseMarks = [.6, .3]; this.stage3Hp = .3; this.shock = null; World.argeanStage = 1;
      this.skyCD = ASKY.cd0; this.skyWave = null; this.skyDir = 1; this.skySaid = false; // 뇌운의 장벽 쿨다운
      this.zb = []; this.eagles = []; this.need = 5; this.dodged = 0; this.fireT = 1; this.holdT = 0; this.wp = null; this.fx = x; this.fy = feetY - 44; this.spentDur = 4; this.eZapGap = 0;
      // 신화 요소: 하늘에서 떨어지는 피뢰침 + 전기줄 · 아이기스 · 다섯 부유석의 심판
      this.rod = null; this.rodCD = LROD.cd0; this.rodSaid = false; this.introDone = false;
      this.aegis = { on: false, dir: 1, t: 0, deploy: 0, cd: 6, turnT: 0, turnFx: 0, hitFx: 0, said: false };
      this.face = -1;
      this.syncSeat();
    }
    bubblePos() { return { x: this.cx, y: this.y - 34 }; }
    get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
    get gy() { return this.groundY; }
    syncSeat() { this.w = 40; this.h = 62; this.x = this.homeX - 20; this.y = this.throneY - 62; }
    setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
    facePlayer() { const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1; }
    get aegisUp() { return this.aegis.on && this.aegis.deploy <= 0; }
    hazardsIdle() { return !this.rod && !this.skyWave && !this.marks.length && !this.queue.length && !this.waves.length && !this.beam && !this.chain && !this.zs.length && !this.zq.length; }

    // 막혔을 때 피드백 (옥좌의 장벽)
    hurt(dmg, src, o) {
      if (this.invul) {
        if (this.active && !this.down && (!this.phase2 || this.phase3)) { Particles.burst(this.cx, this.cy, 6, { color: BOLT, glow: true, max: 160 }); if (Audio2.ac) Audio2.tone(1800, .06, 'square', .04); }
        return;
      }
      // 아이기스: 정면(방패가 향한 쪽)에서 오는 공격은 피해가 1/4로 줄어든다 — 뒤로 돌아 때려야 한다
      if (this.aegisUp && src && src.cx !== undefined && src.cx !== this.cx && (src.cx > this.cx ? 1 : -1) === this.aegis.dir) {
        dmg *= .25; this.aegis.hitFx = .25; Particles.burst(this.cx + this.aegis.dir * 34, this.cy, 6, { color: '#ffd166', glow: true, max: 260 }); if (Audio2.ac) Audio2.tone(2400, .05, 'square', .05);
      }
      if (this.phase3 && this.state === 'spent') { dmg *= 1.6; Particles.burst(this.cx, this.cy, 5, { color: '#ffe08a', glow: true, max: 220 }); } // 에너지가 고갈된 틈: 받는 피해 증가
      super.hurt(dmg, src, o);
    }
    onHurt() {
      if (!this.phase2 && this.hp <= this.maxHp * .6 && this.hp > 0 && this.state !== 'transition') this.startTransition();
      else if (this.phase2 && !this.phase3 && this.hp <= this.maxHp * .3 && this.hp > 0 && this.state !== 'transition' && this.state !== 'awaken') this.startAwaken();
      if (this.phase3 && !this.down) Particles.burst(this.cx, this.cy, 4, { color: BOLT, glow: true, max: 200 });
      if (!this.lowSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowSaid = true; UI.bubble(this, '…그래. 그것이 네 답인가.', 3); }
    }
    die() {
      this.hp = 0; this.down = true; this.active = false;
      this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null; this.thrust = null;
      this.spear = undefined; this.cast = false; this.glow = false; this.alpha = 1; this.ghost = null; this.zs = []; this.zq = []; this.after = []; this.shock = null; this.zb = []; this.eagles = []; this.rod = null; this.aegis.on = false; this.skyWave = null;
      if (!this.phase2) { this.phase2 = true; this.throneOn = false; this.landGround(); }
      this.setState('down');
      this.flashT = .4; UI.flash('#ffffff', .7);
      World.shake(12, .5); World.hitstop = .35; sfx('boom'); zap(true);
      Particles.burst(this.cx, this.cy, 36, { color: BOLT, glow: true, max: 380 });
    }
    landGround() { this.w = 36; this.h = 88; this.y = this.gy - this.h; this.x = clamp(this.x + 2, this.arena.x0, this.arena.x1 - this.w); }

    // ----- 공격 선택 -----
    pick(opts) {
      const h = this.history;
      const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
      const pool = opts.filter(o => o[0] !== banned);
      let r = rand(0, pool.reduce((s, o) => s + o[1], 0)), pk = pool[0][0];
      for (const [n, w] of pool) if ((r -= w) <= 0) { pk = n; break; }
      h.push(pk); if (h.length > 4) h.shift();
      return pk;
    }

    // 피뢰침 + 전기줄 (1·2단계): 하늘에서 피뢰침이 떨어져 꽂히고(예고 0.8초), 0.6초 깜빡이는 가는 선 뒤 아르제안과 피뢰침 끝 사이에 전기줄이 3.5초 생긴다.
    // 줄이 켜지는 순간 피뢰침은 사라지고 그 자리에 불꽃 노드만 남는다. 줄의 아르제안 쪽 끝은 몸을 따라간다. 한 번에 하나, 쿨다운 10~14초 (모두 dt 로만).
    rodReady() { return this.rodCD <= 0 && !this.phase3 && this.hp > this.maxHp * .3 && this.hazardsIdle() && !this.thrust && !this.ring2 && this.ringPending == null && !this.aegis.on; }
    rodAnchor() { return this.phase2 ? { x: this.cx, y: this.cy - 10 } : { x: this.homeX, y: this.throneY - 34 }; }
    rodNode(r) { return { x: r.x, y: this.gy + LROD.embed - LROD.len }; }
    startRod() {
      const a = this.arena, p = World.player, an = this.rodAnchor(); let x = null;
      for (let i = 0; i < 16 && x === null; i++) { const cx = rand(a.x0 + 120, a.x1 - 120); if (Math.abs(cx - an.x) > 260 && (!p || Math.abs(cx - p.cx) > 90)) x = cx; } // 줄이 길게 가로지르도록 몸에서 멀리, 프로메 바로 위는 피한다
      if (x === null) x = an.x < (a.x0 + a.x1) / 2 ? a.x1 - 160 : a.x0 + 160;
      this.rod = { x, yb: -700, state: 'tele', t: 0, hit: false, cHit: false }; sfx('warn'); hum();
      if (!this.rodSaid) { this.rodSaid = true; UI.toast('피뢰침과 전기줄', '피뢰침이 꽂히면 전기줄이 생겨요. 점프나 대시로 넘으세요 (낮은 줄은 엎드려도 돼요)'); }
    }
    updateRod(dt) {
      const r = this.rod; if (!r) return;
      const p = World.player, gy = this.gy, an = this.rodAnchor(), nd = this.rodNode(r); r.t += dt;
      if (r.state === 'tele') { if (r.t >= LROD.tele) { r.state = 'fall'; r.t = 0; r.yb = gy - 640; sfx('slash3'); } }
      else if (r.state === 'fall') {
        r.yb = Math.min(gy + LROD.embed, r.yb + LROD.fall * dt);
        if (!r.hit && p && overlap({ x: r.x - LROD.hw, y: r.yb - LROD.len - 14, w: LROD.hw * 2, h: LROD.len + 20 }, p) && p.damage(LROD.dmg, { cx: r.x })) r.hit = true; // 좁은 낙하 판정 (예고만 보면 피한다)
        if (r.yb >= gy + LROD.embed) { r.state = 'stuck'; r.t = 0; World.shake(4, .15); zap(false); sfx('boom'); Particles.burst(r.x, gy - 2, 12, { color: BR_L, glow: true, max: 260, g: 500 }); }
      } else if (r.state === 'stuck') {
        if (r.t >= LROD.pre) { // 줄 활성화: 피뢰침 분해
          r.state = 'cable'; r.t = 0; zap(true); World.shake(5, .2); sfx('open');
          Particles.burst(nd.x, nd.y, 18, { color: BR_L, glow: true, max: 340, g: 500 }); Particles.burst(nd.x, nd.y, 12, { color: BOLT, glow: true, max: 300 });
        }
      } else if (r.state === 'cable') {
        if (p && segHitsBox(an.x, an.y, nd.x, nd.y, p, LROD.cableW / 2) && p.damage(LROD.dmg, { cx: p.cx > nd.x ? nd.x : an.x })) { r.cHit = true; Particles.burst(p.cx, p.cy, 8, { color: BOLT, glow: true, max: 220 }); }
        if (Math.random() < dt * 25) { const u = Math.random(); Particles.add({ x: lerp(an.x, nd.x, u), y: lerp(an.y, nd.y, u), vx: rand(-40, 40), vy: rand(-40, 20), life: .3, size: 2.5, color: Math.random() < .5 ? BOLT : '#ffffff', glow: true }); }
        if (r.t >= LROD.live) { r.state = 'fade'; r.t = 0; }
      } else if (r.state === 'fade') {
        if (r.t >= LROD.fade) { this.rod = null; this.rodCD = rand(LROD.cdMin, LROD.cdMax); Particles.burst(nd.x, nd.y, 8, { color: BOLT, glow: true, max: 200 }); }
      }
    }
    // 아이기스(2단계): 5초 동안 정면 방어, 1.4초마다 방패가 프로메 쪽으로 돌아선다
    updateAegis(dt) {
      const ae = this.aegis, p = World.player;
      if (!this.phase2 || this.phase3 || this.down || !this.active) { ae.on = false; return; }
      ae.hitFx = Math.max(0, ae.hitFx - dt); ae.turnFx = Math.max(0, ae.turnFx - dt);
      if (ae.on) {
        ae.t += dt; ae.deploy = Math.max(0, ae.deploy - dt); ae.turnT -= dt;
        if (ae.turnT <= 0 && ae.deploy <= 0 && p) { const nd = p.cx > this.cx ? 1 : -1; if (nd !== ae.dir) { ae.dir = nd; ae.turnFx = .25; sfx('blink'); } ae.turnT = 1.4; }
        if (ae.t >= 5) { ae.on = false; ae.cd = rand(7, 9); }
      } else if (this.state !== 'transition' && this.state !== 'awaken' && this.state !== 'skyTele' && this.state !== 'skyWave') { // 뇌운의 장벽 중에는 방패를 펴지 않는다
        ae.cd -= dt;
        if (ae.cd <= 0) { ae.on = true; ae.t = 0; ae.deploy = .5; ae.turnT = 1.4; ae.dir = p && p.cx > this.cx ? 1 : -1; sfx('open'); if (!ae.said) { ae.said = true; UI.bubble(this, '…이지스. 정면으로는 닿지 않는다.', 2.6); } }
      }
    }
    // 다섯 부유석의 심판: 헬테·로나스·이페스·오큘러스의 부유석 색(초록·노랑·빨강·남청) 낙뢰가 차례로, 마지막에 아르제안의 푸른 대신석이 가운데에 떨어진다
    startStones() {
      const a = this.arena, mid = (a.x0 + a.x1) / 2, xs = [0, 1, 2, 3].map(i => lerp(a.x0 + 150, a.x1 - 150, i / 3));
      const sh = arr => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rand(0, i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
      const order = sh([0, 1, 2, 3]), cols = sh(STONE_COLS);
      this.queue = []; this.qT = 0;
      order.forEach((xi, i) => this.queue.push({ at: i * .5, x: xs[xi], tele: .8, col: cols[i], w: 64 }));
      this.queue.push({ at: 2.2, x: mid, tele: 1.0, col: STONE_BLUE, w: 96, big: true });
      sfx('warn'); hum();
    }

    // 30% 이하: 푸른 초월 형태로 각성 (연출 약 2.4초, 그동안 무적)
    updateAwaken(dt) {
      const T1 = 1.5; this.awakenK = clamp(this.st / T1, 0, 1); this.facePlayer();
      if (this.st < T1) {
        this.form = this.awakenK * .55;
        for (let i = 0; i < 2; i++) { const an = rand(0, 6.28), r = rand(130, 280); Particles.add({ x: this.cx + Math.cos(an) * r, y: this.cy + Math.sin(an) * r * .6, vx: -Math.cos(an) * r * 2.2, vy: -Math.sin(an) * r * 1.3, life: .55, size: rand(2, 4), color: Math.random() < .5 ? BOLT : '#ffffff', glow: true }); }
        World.shake(1 + this.awakenK * 4, .1);
        this.decorT = (this.decorT || 0) - dt;
        if (this.decorT <= 0) { this.decorT = .22; this.decor.push({ x: this.cx + rand(-340, 340), t: 0 }); zap(false); }
        if (this.st > .15 && !this.awSaid) { this.awSaid = true; UI.bubble(this, '…이만하면 충분히 놀아 주었다.', 2.2); }
      } else if (!this.phase3) {
        this.phase3 = true; this.flashT = .3; this.shock = { t: 0 };
        UI.flash('#cfe8ff', 1); zap(true); sfx('boom'); sfx('alarm'); World.shake(14, .6); World.hitstop = .12;
        for (let i = 0; i < 60; i++) { const an = i / 60 * Math.PI * 2, sp = rand(200, 600); Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rand(.5, 1), size: rand(3, 6), color: i % 3 ? BOLT : '#ffffff', glow: true }); }
        UI.bubble(this, '…이제 끝내자, 프로메.', 3);
        this.eagles = this.mkEagles();
      }
      if (this.st > 2.5) this.startFly();
    }

    // 번개 독수리의 방전: 제자리에서 예고 원이 차오른 뒤 원 안에 피해. 두 마리는 시차를 둔다
    updateEagleZap(e, dt) {
      const p = World.player;
      if (e.burst > 0) {
        e.burst -= dt;
        if (!e.zapHit && e.burst > EZAP.flash - EZAP.active && p && Math.hypot(e.x - clamp(e.x, p.x, p.x + p.w), e.y - clamp(e.y, p.y, p.y + p.h)) <= EZAP.r) { if (p.damage(EZAP.dmg, { cx: e.x })) e.zapHit = true; }
      }
      if (this.state !== 'fly' || e.state !== 'orbit') { e.charge = 0; return; }
      if (e.charge > 0) {
        e.charge -= dt;
        if (e.charge <= 0) {
          e.burst = EZAP.flash; e.zapHit = false; e.zT = EZAP.cd; zap(false);
          Particles.burst(e.x, e.y, 10, { color: BOLT, glow: true, max: 240 });
        }
      } else {
        e.zT -= dt;
        if (e.zT <= 0 && this.eZapGap <= 0) { e.charge = EZAP.tele; this.eZapGap = EZAP.tele + 1; hum(); }
      }
    }

    // 번개 독수리 2마리: 프로메 주변을 천천히 선회하다 주기적으로 원형 방전을 하고, 내리꽂거나(급강하) 가로로 훑고 지나간다
    updateEagles(dt) {
      const a = this.arena, gy = this.gy, p = World.player, mid = (a.x0 + a.x1) / 2, md = dt * EAGLE_SPD;
      const away = this.state === 'fall' || this.state === 'spent' || this.state === 'awaken' || this.down;
      this.eZapGap = Math.max(0, this.eZapGap - dt);
      // 프로메가 다니는 곳 주변을 천천히 선회 (플레이어를 따라 느리게 따라온다)
      this.eC = this.eC || { x: p ? p.cx : mid, y: p ? p.cy : gy - 40 };
      if (p) { const kk = 1 - Math.pow(.35, md); this.eC.x = lerp(this.eC.x, p.cx, kk); this.eC.y = lerp(this.eC.y, p.cy, kk); }
      const orbitPos = (th, i = 0) => ({ x: clamp(this.eC.x + Math.cos(th) * (250 + i * 50), a.x0 + 40, a.x1 - 40), y: clamp(this.eC.y - 50 + Math.sin(th * 2) * 46, gy - 330, gy - 70) });
      const glide = (e, base) => { e.th += md * .5 * (e.i ? -1 : 1); const o = orbitPos(e.th, e.i), k = 1 - Math.pow(base, md); e.face = o.x > e.x ? 1 : -1; e.x = lerp(e.x, o.x, k); e.y = lerp(e.y, o.y, k); };
      for (const e of this.eagles) {
        e.t += dt; e.flap += dt * (e.state === 'dive' ? 5 : 12);
        if (away && e.state !== 'away') { e.state = 'away'; e.t = 0; e.charge = 0; e.burst = 0; }
        if (!away && e.state === 'away') { e.state = 'enter'; e.t = 0; e.x = e.i ? a.x1 : a.x0; e.y = -90; e.a = 0; }
        const box = { x: e.x - 28, y: e.y - 16, w: 56, h: 32 };
        switch (e.state) {
          case 'away': e.y -= 380 * md; e.a = Math.max(0, e.a - dt * 2); break;
          case 'enter': glide(e, .03); e.a = Math.min(1, e.a + dt * 1.5); if (e.t > 1.3) { e.state = 'orbit'; e.timer = 4 + e.i * 2.2; } break;
          case 'orbit': {
            if (e.charge <= 0 && e.burst <= 0) glide(e, .15); // 방전 중에는 제자리 (예고 원이 움직이지 않는다)
            if (!e.hit && p && overlap(box, p)) { if (p.damage(1, { cx: e.x })) e.hit = true; } else if (e.hit && !(p && overlap(box, p))) e.hit = false;
            if (this.state === 'fly' && this.holdT <= 0 && e.charge <= 0 && e.burst <= 0) e.timer -= dt;
            if (e.timer <= 0) {
              e.t = 0;
              if (Math.random() < .5) e.state = 'dtele';
              else { e.state = 'stele'; e.side = Math.random() < .5 ? -1 : 1; e.hy = Math.random() < .55 ? gy - 46 : gy - 132; }
            }
            break;
          }
          case 'dtele': {
            if (e.t < .4 && p) e.tx = p.cx;
            const k = 1 - Math.pow(.001, md); e.x = lerp(e.x, e.tx, k); e.y = lerp(e.y, gy - 330, 1 - Math.pow(.01, md)); e.face = sign(e.tx - e.x) || e.face;
            if (e.t >= .6) { e.state = 'dive'; e.t = 0; sfx('blink'); }
            break;
          }
          case 'dive': {
            const dx = e.tx - e.x, dy = gy - 26 - e.y, d = Math.hypot(dx, dy) || 1;
            e.x += dx / d * 1400 * md; e.y += dy / d * 1400 * md; e.face = dx >= 0 ? 1 : -1;
            if (!e.hit && p && overlap(box, p)) { if (p.damage(2, { cx: e.x })) e.hit = true; }
            if (d < 34 || e.y >= gy - 30) {
              zap(true); World.shake(5, .18); Particles.burst(e.x, gy - 4, 16, { color: BOLT, glow: true, max: 300, g: 500 });
              this.waves.push({ x: e.x, dir: 1, sp: 380, t: 0, delay: 0 }, { x: e.x, dir: -1, sp: 380, t: 0, delay: 0 });
              e.state = 'rise'; e.t = 0; e.hit = false;
            }
            break;
          }
          case 'stele': e.x = e.side < 0 ? a.x0 - 10 : a.x1 + 10; e.y = e.hy; e.face = -e.side; if (e.t >= .7) { e.state = 'swoop'; e.t = 0; sfx('blink'); } break;
          case 'swoop': {
            e.x += -e.side * 1050 * md; e.y = e.hy + Math.sin(e.t * 14) * 5; e.face = -e.side;
            if (!e.hit && p && overlap(box, p)) { if (p.damage(2, { cx: e.x })) e.hit = true; }
            if ((e.side < 0 && e.x > a.x1 + 70) || (e.side > 0 && e.x < a.x0 - 70)) { e.state = 'rise'; e.t = 0; e.hit = false; }
            break;
          }
          case 'rise': glide(e, .04); if (e.t > 1.1) { e.state = 'orbit'; e.timer = rand(5, 7); } break;
        }
        this.updateEagleZap(e, dt);
      }
    }

    // ----- 낙뢰 패턴 예약 -----
    queueBolts(fast) {
      const a = this.arena, p = World.player, tele = fast ? .6 : .7;
      const kind = ['track', 'sweep', 'grid'][Math.floor(rand(0, 3))];
      this.qT = 0;
      if (kind === 'track') { const n = fast ? 5 : 4; for (let i = 0; i < n; i++) this.queue.push({ at: i * (fast ? .38 : .45), x: null, tele }); }
      else if (kind === 'sweep') {
        const dir = p && p.cx < (a.x0 + a.x1) / 2 ? 1 : -1, n = 8;
        for (let i = 0; i < n; i++) { const k = i / (n - 1); this.queue.push({ at: i * .16, x: dir > 0 ? lerp(a.x0 + 60, a.x1 - 60, k) : lerp(a.x1 - 60, a.x0 + 60, k), tele }); }
      } else {
        const off = rand(0, 1) < .5 ? 0 : 150;
        for (let x = a.x0 + 90 + off; x < a.x1 - 40; x += 300) this.queue.push({ at: 0, x, tele: tele + .1 });
        for (let x = a.x0 + 90 + ((off + 150) % 300); x < a.x1 - 40; x += 300) this.queue.push({ at: 1.15, x, tele });
      }
      sfx('warn');
    }
    spawnMark(q) {
      const p = World.player;
      let x = q.x === null ? clamp((p ? p.cx : this.cx) + rand(-24, 24), this.arena.x0 + 20, this.arena.x1 - 20) : q.x;
      this.marks.push({ x, t: 0, tele: q.tele, hit: false, col: q.col, w: q.w || 52, big: !!q.big });
    }
    updateHazards(dt) {
      const p = World.player, gy = this.gy;
      // 낙뢰
      if (this.queue.length) { this.qT += dt; for (const q of this.queue.slice()) if (this.qT >= q.at) { this.spawnMark(q); this.queue.splice(this.queue.indexOf(q), 1); } }
      for (const m of this.marks) {
        m.t += dt;
        if (!m.hit && m.t >= m.tele) {
          m.hit = true; zap(false); World.shake(4, .12);
          Particles.burst(m.x, gy - 4, 10, { color: BOLT, glow: true, max: 240, g: 400 });
          if (m.big) { World.shake(7, .2); zap(true); }
          if (p && overlap({ x: m.x - (m.w || 52) / 2, y: 0, w: m.w || 52, h: gy }, p)) p.damage(2, { cx: m.x });
        }
      }
      this.marks = this.marks.filter(m => m.t < m.tele + .25);
      // 뇌운의 장벽: 지면 위 ASKY.gap 보다 높은 곳 전부가 위험한 가로 이동 띠 (엎드린 박스 34px 은 4px 아래로 지나간다)
      const sw = this.skyWave;
      if (sw) {
        sw.t += dt; sw.x += sw.dir * ASKY.speed * dt;
        if (!sw.hit && p && overlap({ x: sw.x - ASKY.w / 2, y: ASKY.top, w: ASKY.w, h: gy - ASKY.gap - ASKY.top }, p) && p.damage(ASKY.dmg, { cx: sw.x - sw.dir * 10 })) {
          sw.hit = true; Particles.burst(p.cx, p.cy, 10, { color: BOLT, glow: true, max: 220 });
        }
        if (Math.random() < dt * 40) Particles.add({ x: sw.x - sw.dir * 8, y: rand(Math.max(0, gy - 420), gy - ASKY.gap), vx: -sw.dir * rand(40, 140), vy: rand(-20, 20), life: .3, size: 3, color: Math.random() < .5 ? BOLT : '#ffffff' });
        if (sw.dir > 0 ? sw.x > this.arena.x1 + 60 : sw.x < this.arena.x0 - 60) this.skyWave = null;
      }
      // 심판의 고리 (바닥을 따라 퍼지는 전격파)
      for (const w of this.waves) {
        if (w.delay > 0) { w.delay -= dt; continue; }
        w.x += w.dir * w.sp * dt; w.t += dt;
        if (!w.hit && p && overlap({ x: w.x - 14, y: gy - 34, w: 28, h: 34 }, p)) { if (p.damage(2, { cx: w.x - w.dir * 10 })) w.hit = true; }
      }
      this.waves = this.waves.filter(w => w.x > this.arena.x0 - 40 && w.x < this.arena.x1 + 40);
      // 푸른 부유석 빔
      const b = this.beam;
      if (b) {
        b.t += dt;
        if (b.t >= b.tele) {
          const k = clamp((b.t - b.tele) / b.dur, 0, 1);
          b.tx = lerp(b.x0, b.x1, easeInOut(k));
          if (!b.fired) { b.fired = true; zap(true); }
          const o = stonePos(World.lv, World.t);
          if (!b.hit && p) {
            const pts = [[p.cx, p.y + 8], [p.cx, p.cy], [p.cx, p.y + p.h - 6]];
            for (const [px, py] of pts) {
              const vx = b.tx - o.x, vy = gy - o.y, L2 = vx * vx + vy * vy;
              const u = clamp(((px - o.x) * vx + (py - o.y) * vy) / L2, 0, 1);
              if (Math.hypot(o.x + vx * u - px, o.y + vy * u - py) < 20) { if (p.damage(2, { cx: b.tx })) b.hit = true; break; }
            }
          }
          if (Math.random() < .6) Particles.add({ x: b.tx + rand(-10, 10), y: gy - 2, vx: rand(-120, 120), vy: -rand(80, 260), g: 600, life: .4, size: 3, color: BOLT, glow: true });
          if (k >= 1) this.beam = null;
        }
      }
      // 연쇄 번개 (2페이즈)
      const ch = this.chain;
      if (ch) {
        ch.t += dt;
        if (ch.t >= ch.tele && !ch.on) { ch.on = true; zap(true); World.shake(4, .2); }
        if (ch.on && !ch.hit && p && overlap({ x: ch.xs[0], y: ch.y - 8, w: ch.xs[ch.xs.length - 1] - ch.xs[0], h: 16 }, p)) { if (p.damage(2, { cx: p.cx - 1 })) ch.hit = true; }
        if (ch.t >= ch.tele + ch.dur) {
          if (ch.next) { const n = ch.next; this.chain = { ...ch, y: n.y, low: n.low, t: 0, tele: n.tele, on: false, hit: false, next: null }; sfx('warn'); }
          else this.chain = null;
        }
      }
      // Z자 번개
      if (this.zq.length) {
        this.zqT += dt;
        for (const q of this.zq.slice()) if (this.zqT >= q.at) {
          this.zq.splice(this.zq.indexOf(q), 1);
          const x = q.x === null ? clamp((p ? p.cx : this.cx) + rand(-20, 20), this.arena.x0 + 70, this.arena.x1 - 70) : q.x;
          this.zs.push({ x, y: 16, w: 130, h: 150, t: 0, tele: q.tele, state: 'tele', vy: 0, hit: false }); hum();
        }
      }
      for (const z of this.zs) {
        z.t += dt;
        if (z.state === 'tele') { if (z.t >= z.tele) { z.state = 'fall'; z.vy = 1500; zap(false); } }
        else if (z.state === 'fall') {
          z.y += z.vy * dt;
          if (!z.hit && p && zColumn(z).some(s => zHit(s, p))) { if (p.damage(2, { cx: z.x })) z.hit = true; }
          if (z.y + z.h >= gy - 2) {
            z.y = gy - z.h - 2; z.state = 'impact'; z.t = 0; zap(true); World.shake(6, .18);
            Particles.burst(z.x, gy - 4, 16, { color: BOLT, glow: true, max: 300, g: 500 });
          }
        } else if (z.t > .35) z.state = 'done';
      }
      this.zs = this.zs.filter(z => z.state !== 'done');
      // Z자 번개 투사체 (프로메를 향해 직선 비행)
      const arz = this.arena;
      for (const z of this.zb) {
        z.t += dt;
        if (z.state === 'tele') {
          z.cx = this.cx + this.face * 14; z.cy = this.cy - 12;
          if (p && z.t < z.tele * .8) z.lockAng = Math.atan2(p.cy - z.cy, p.cx - z.cx);
          z.ang = z.lockAng + z.off;
          if (z.t >= z.tele) { z.state = 'fly'; z.t = 0; const sp = 900 + this.need * 20; z.vx = Math.cos(z.ang) * sp; z.vy = Math.sin(z.ang) * sp; zap(false); }
        } else if (z.state === 'fly') {
          z.cx += z.vx * dt; z.cy += z.vy * dt;
          if (!z.hit && p && zHit({ x: z.cx, y: z.cy, len: z.len, ang: z.ang }, p)) { if (p.damage(2, { cx: z.cx })) { z.hit = true; z.vol.hit = true; } }
          const floor = z.cy + Math.sin(z.ang) * z.len / 2 >= gy - 2; // 창끝이 바닥에 닿으면 폭발
          const out = z.cx < arz.x0 - 200 || z.cx > arz.x1 + 200 || z.cy < -220 || floor;
          if (z.hit || out) { z.state = 'burst'; z.t = 0; if (floor) { Particles.burst(z.cx + Math.cos(z.ang) * z.len / 2, gy - 4, 12, { color: BOLT, glow: true, max: 260, g: 500 }); zap(false); } }
        } else if (z.t > .25) z.state = 'done';
      }
      for (const z of this.zb) if (z.state === 'done') { z.vol.done++; if (z.vol.done >= z.vol.n && !z.vol.hit && !z.vol.counted) { z.vol.counted = true; this.dodged++; sfx('confirm'); } }
      this.zb = this.zb.filter(z => z.state !== 'done');
      if (this.eagles.length) this.updateEagles(dt);
      // 번개창 찌르기 판정
      const th = this.thrust;
      if (th && th.active && !this.hitDone && p && overlap(th.box, p)) { if (p.damage(2, this)) this.hitDone = true; }
    }

    // ----- 1페이즈 -----
    startP1Attack() {
      const pk = this.rodReady() ? 'rod' : this.pick([['bolts', 4], ['ring', 2.5], ['beam', 2.5], ['stones', 2.2]]);
      if (pk === 'rod') { this.history.push('rod'); if (this.history.length > 4) this.history.shift(); }
      this.cur = pk; this.setState('p1cast'); this.cast = true;
      if (pk === 'rod') this.startRod();
      else if (pk === 'bolts') this.queueBolts(false);
      else if (pk === 'stones') this.startStones();
      else if (pk === 'ring') { hum(); this.ringPending = .7; }
      else if (pk === 'beam') {
        const p = World.player, a = this.arena, mid = (a.x0 + a.x1) / 2, left = p && p.cx < mid;
        this.beam = { t: 0, tele: .95, dur: 1.4, x0: mid, x1: left ? a.x0 + 30 : a.x1 - 30, tx: mid }; hum();
      }
    }
    startTransition() {
      this.rod = null; this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null; this.zs = []; this.zq = [];
      this.cast = false; this.setState('transition'); this.invul = true;
      sfx('quake'); World.shake(8, .7);
    }

    // ----- 3단계: 푸른 초월 형태 -----
    startAwaken() {
      this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null; this.zs = []; this.zq = []; this.thrust = null; this.zb = []; this.eagles = []; this.rod = null; this.aegis.on = false; this.skyWave = null;
      this.cast = false; this.glow = false; this.spear = undefined; this.alpha = 1; this.ghost = null; this.awSaid = false; this.decorT = 0;
      this.setState('awaken'); this.invul = true; sfx('quake'); World.shake(6, 1);
    }
    // 3단계: 공중을 날아다니며 Z 번개를 던진다. n번 피하면 에너지가 고갈되어 바닥에 떨어진다.
    startFly() {
      this.cast = false; this.glow = false; this.spear = undefined; this.zs = []; this.zq = [];
      this.fx = this.cx; this.fy = Math.min(this.cy, this.gy - 120); this.wp = null; this.holdT = 0; this.fireT = 1.1; this.dodged = 0; this.flyT = 0;
      if (!this.eagles.length) this.eagles = this.mkEagles();
      this.setState('fly');
    }
    syncFly() { this.w = 36; this.h = 88; this.x = this.fx - this.w / 2; this.y = this.fy - this.h / 2; }
    pendingVolleys() { return new Set(this.zb.map(z => z.vol)).size; }
    // Z자 번개 투척: 충전(약 0.7초, 조준선 표시) → 프로메 쪽으로 직선 비행
    castZ() {
      const stream = this.need >= 6 && Math.random() < .35;
      const n = stream ? 3 : (this.need >= 7 ? (Math.random() < .65 ? 3 : 2) : this.need >= 5 ? (Math.random() < .55 ? 2 : 1) : (Math.random() < .3 ? 2 : 1));
      const vol = { n, done: 0, hit: false, counted: false }, off = stream ? [0, 0, 0] : n === 3 ? [-.34, 0, .34] : n === 2 ? [0, .26 * (this.zSide = -(this.zSide || -1))] : [0]; // 2발: 1발 조준 + 1발 측면(좌우 번갈아)
      // 팬: 한꺼번에 부채꼴로 / 연사: 같은 방향으로 0.3초 간격 3연속
      for (let i = 0; i < n; i++) this.zb.push({ vol, off: off[i], t: 0, tele: .55 + (stream ? i * .3 : 0), state: 'tele', cx: this.cx, cy: this.cy, len: 180, ang: 0, vx: 0, vy: 0, lockAng: 0, hit: false });
      this.holdT = stream ? 1.15 : .7; sfx('warn'); hum();
    }
    startSpent() {
      this.zb = []; this.cast = false; this.fy0 = this.fy; this.setState('fall');
      UI.bubble(this, '…크윽, 힘이… 다했나.', 2.4); sfx('quake'); World.shake(3, .5);
    }
    mkEagles() {
      const a = this.arena, mid = (a.x0 + a.x1) / 2;
      return [0, 1].map(i => ({ i, x: i ? a.x1 : a.x0, y: -90, state: 'enter', t: 0, th: i * Math.PI, timer: 5 + i * 2.5, zT: 2 + i * 2.25, charge: 0, burst: 0, zapHit: false, a: 0, face: 1, flap: rand(0, 6), tx: mid, hy: 0, side: 1, hit: false }));
    }
    // 마지막 심판: 아레나 전체에 Z 번개를 내리꽂고, 한 곳만 안전하다
    startFinale() {
      this.finaleDone = true; const a = this.arena, p = World.player;
      this.setState('finale'); this.cast = true; this.zq = []; this.zqT = 0; this.zb = [];
      const cols = []; for (let x = a.x0 + 70; x <= a.x1 - 70; x += 150) cols.push(x);
      let safe = Math.floor(rand(1, cols.length - 1)); if (p) { let best = 1e9; cols.forEach((x, i) => { const d = Math.abs(x - p.cx); if (i > 0 && i < cols.length - 1 && d > 160 && d < best) { best = d; safe = i; } }); }
      this.safeX = cols[safe];
      cols.forEach((x, i) => { if (i !== safe) this.zq.push({ at: 0, x, tele: 1.5 }); });
      UI.bubble(this, '…이것이 마지막 심판이다.', 2.4); sfx('alarm'); zap(true);
    }
    // ----- 2페이즈 -----
    // 뇌운의 장벽: 쿨다운이 끝났고 다른 위험(낙뢰·고리·빔·사슬·방패)이 하나도 없을 때만 — 한 번에 하나의 위험
    skyReady() { return this.skyCD <= 0 && this.phase2 && !this.phase3 && this.hp > this.maxHp * .3 && this.hazardsIdle() && !this.thrust && !this.ring2 && this.ringPending == null && !this.aegis.on; }
    startSky() {
      const a = this.arena, p = World.player;
      this.skyDir = this.cx < (a.x0 + a.x1) / 2 ? -1 : 1; // 아르제안에서 먼 쪽 끝에서 출발해 그를 향해 쓸고 온다 (플레이어가 곁에 붙어 있으면 함께 엎드린다)
      this.skyCD = rand(ASKY.cdMin, ASKY.cdMax);
      this.setState('skyTele'); this.cast = true; this.glow = true; this.facePlayer(); sfx('warn'); hum();
      if (!this.skySaid && p) { this.skySaid = true; UI.bubble(p, '위가 전부 번개야! 아래 틈으로 — ↓ 로 엎드려!', 2.4); }
    }
    startP2Attack(forced) {
      const pk = forced || (this.skyReady() ? 'sky' : this.rodReady() ? 'rod' : this.pick([['step', 4], ['bolts', 3], ['ring', 2], ['chain', 2.5], ['beam', 1.5], ['stones', 1.6]]));
      this.cur = pk;
      if (pk === 'sky' || pk === 'rod') { this.history.push(pk); if (this.history.length > 4) this.history.shift(); }
      if (pk === 'sky') this.startSky();
      else if (pk === 'step') { this.setState('stepOut'); sfx('blink'); }
      else {
        this.setState('cast2'); this.cast = true; this.facePlayer();
        if (pk === 'rod') this.startRod();
        else if (pk === 'bolts') this.queueBolts(true);
        else if (pk === 'stones') this.startStones();
        else if (pk === 'ring') { hum(); this.ringPending = .5; this.ring2 = true; }
        else if (pk === 'beam') { const a = this.arena, p = World.player, l2r = p && p.cx > (a.x0 + a.x1) / 2; this.beam = { t: 0, tele: 1.0, dur: 1.8, x0: l2r ? a.x0 + 30 : a.x1 - 30, x1: l2r ? a.x1 - 30 : a.x0 + 30, tx: l2r ? a.x0 + 30 : a.x1 - 30 }; hum(); }
        else if (pk === 'chain') {
          const a = this.arena, gy = this.gy, lowFirst = Math.random() < .5;
          const L = { y: gy - 26, low: true }, Hh = { y: gy - 104, low: false };
          const f = lowFirst ? L : Hh, s = lowFirst ? Hh : L;
          this.chain = { xs: [a.x0 + 40, (a.x0 + a.x1) / 2, a.x1 - 40], y: f.y, low: f.low, t: 0, tele: .9, dur: .8, on: false, hit: false, next: { ...s, tele: .75 } };
          sfx('warn');
        }
      }
    }
    toGap() {
      if (this.phase2 && !this.phase3 && this.hp <= this.maxHp * .3 && this.hp > 0) { this.startAwaken(); return; }
      if (this.phase3) { this.startFly(); return; }
      this.setState('gap'); this.gapDur = this.phase3 ? rand(.28, .5) : rand(.5, .8); this.cast = false; this.spear = undefined; this.glow = false; this.thrust = null;
    }

    update(dt) {
      Entity.prototype.update.call(this, dt);
      const p = World.player, a = this.arena;
      this.st += dt;
      this.invul = !this.active || this.down || this.state === 'transition' || this.state === 'awaken' || this.alpha < .3 ||
        (!this.phase2 && !(this.state === 'window' || (this.state === 'descend' && this.st > .4))) ||
        (this.phase3 && this.state !== 'spent'); // 3단계: 날아다니는 동안은 무적, 에너지가 고갈되어 바닥에 떨어졌을 때만 타격 가능
      this.updateHazards(dt); this.updateRod(dt); this.updateAegis(dt);
      if (!this.phase3 && this.active && !this.down && this.state !== 'transition' && this.state !== 'awaken') this.rodCD = Math.max(0, this.rodCD - dt); // dt 로만 (슬로모션 대응)
      if (this.phase2 && !this.phase3 && this.active && !this.down && this.state !== 'transition' && this.state !== 'awaken') this.skyCD = Math.max(0, this.skyCD - dt); // dt 로만 (슬로모션 대응)
      if (this.active && !this.introDone) { this.introDone = true; this.shock = { t: 0 }; zap(true); World.shake(5, .3); UI.flash('#ffffff', .3); } // 왕좌 의식: 등장 연출
      // 3단계 연출: 초월 형태 수치 · 번개 스파크 · 잔상 · 충격파 · 하늘 번개
      World.argeanStage = this.phase3 ? 3 : this.phase2 ? 2 : 1;
      if (this.phase3) this.form = Math.min(1, this.form + dt * 3);
      if (this.phase3 && this.active && !this.down && Math.random() < dt * 40) Particles.add({ x: this.cx + rand(-22, 22), y: this.feet - rand(0, 90), vx: rand(-30, 30), vy: -rand(60, 160), life: .5, size: rand(2, 4), color: Math.random() < .5 ? BOLT : '#ffffff', glow: true });
      this.decor = this.decor.filter(o => (o.t += dt) < .25);
      if (this.shock) { this.shock.t += dt; if (this.shock.t > .8) this.shock = null; }
      if (this.ringPending !== undefined && this.ringPending !== null) {
        this.ringPending -= dt;
        if (this.ringPending <= 0) {
          this.ringPending = null; zap(true); World.shake(5, .2);
          const ox = this.phase2 ? this.cx : this.homeX;
          this.waves.push({ x: ox, dir: 1, sp: 420, t: 0, delay: 0 }, { x: ox, dir: -1, sp: 420, t: 0, delay: 0 });
          if (this.ring2) { this.waves.push({ x: ox, dir: 1, sp: 420, t: 0, delay: .55 }, { x: ox, dir: -1, sp: 420, t: 0, delay: .55 }); this.ring2 = false; }
        }
      }
      if (!this.phase2) {
        this.throneY = this.state === 'descend' ? lerp(this.highY, this.lowY, easeInOut(clamp(this.st / .6, 0, 1)))
          : this.state === 'window' ? this.lowY + Math.sin(this.t * 2) * 3
          : this.state === 'ascend' ? lerp(this.lowY, this.highY, easeInOut(clamp(this.st / .6, 0, 1)))
          : this.state === 'transition' ? this.throneY : this.highY + Math.sin(this.t * 1.2) * 6;
        if (this.state !== 'transition' || this.st < .7) this.syncSeat();
        this.facePlayer();
      }
      switch (this.state) {
        case 'idle': if (this.active) this.setState(this.phase2 ? 'gap' : 'p1wait'); break;
        case 'awaken': this.updateAwaken(dt); break;
        case 'down': this.cast = false; this.spear = undefined; break;
        // --- 1페이즈 ---
        case 'p1wait': if (this.st > .85) this.startP1Attack(); break;
        case 'p1cast':
          if (this.st > .6) this.cast = false;
          if (this.st > .8 && this.hazardsIdle() && this.ringPending == null) {
            this.atkCount++;
            if (this.atkCount % 2 === 0) { this.setState('descend'); if (Audio2.ac) Audio2.tone(330, .6, 'sine', .06, 160); }
            else this.setState('p1wait');
          }
          break;
        case 'descend': if (this.st >= .6) this.setState('window'); break;
        case 'window':
          if (this.st > 1.7 && !this.winBolt) { this.winBolt = true; this.queue.push({ at: 0, x: null, tele: .8 }); this.qT = 0; }
          if (this.st >= 2.9) { this.winBolt = false; this.setState('ascend'); }
          break;
        case 'ascend': if (this.st >= .6) this.setState('p1wait'); break;
        case 'transition':
          if (this.st < .7) { if (Math.random() < .5) Particles.add({ x: this.homeX + rand(-30, 30), y: this.throneY + rand(-90, 20), vx: rand(-40, 40), vy: rand(-60, 20), life: .5, size: 3, color: GOLD, glow: true }); }
          else if (this.throneOn) {
            this.throneOn = false; this.phase2 = true; UI.flash('#ffffff', .9); zap(true); sfx('boom'); World.shake(12, .5);
            for (let i = 0; i < 40; i++) { const an = i / 40 * Math.PI * 2, sp = rand(120, 420); Particles.add({ x: this.homeX, y: this.throneY - 40, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rand(.5, 1), size: rand(3, 6), color: i % 3 ? '#f4f2ec' : (i % 2 ? GOLD : BOLT), glow: true, g: 200 }); }
            this.vy = 0;
          }
          if (!this.throneOn) {
            // 천천히 지상으로 강림
            this.vy = Math.min(this.vy + 900 * dt, 520); this.y += this.vy * dt;
            if (this.y + this.h >= this.gy) { this.landGround(); if (!this.landed) { this.landed = true; World.shake(6, .25); Particles.burst(this.cx, this.gy, 18, { color: BOLT, glow: true, max: 260 }); } }
            if (this.landed && this.st > 2.1) { UI.bubble(this, '…왜 진작 막지 않았느냐고 묻고 싶은 얼굴이군.', 3); this.toGap(); }
          }
          break;
        // --- 2페이즈 ---
        case 'gap': {
          this.facePlayer();
          const d = p ? p.cx - this.cx : 0;
          this.walk = Math.abs(d) > 300;
          if (this.walk) this.x = clamp(this.x + sign(d) * 55 * dt, a.x0, a.x1 - this.w);
          if (this.st >= this.gapDur) { this.walk = false; this.startP2Attack(); }
          break;
        }
        case 'cast2':
          if (this.st > .5) this.cast = false;
          if (this.st > .7 && this.hazardsIdle() && this.ringPending == null) { this.setState('recover'); this.recDur = .6; }
          break;
        // --- 뇌운의 장벽: 예고(0.9초) → 가로 번개 띠가 아레나를 가로지른다 → 지나가는 동안과 직후(1.4초) 방패 없이 무방비 ---
        case 'skyTele':
          this.facePlayer(); this.cast = true; this.glow = true;
          if (this.st >= ASKY.tele) {
            const a2 = this.arena; this.skyWave = { x: this.skyDir > 0 ? a2.x0 - ASKY.w / 2 : a2.x1 + ASKY.w / 2, dir: this.skyDir, t: 0, hit: false };
            this.setState('skyWave'); zap(true); World.shake(4, .2); sfx('slash3');
          }
          break;
        case 'skyWave':
          this.facePlayer();
          if (this.st > .4) { this.cast = false; this.glow = false; }
          if (!this.skyWave || this.st > 6) { this.skyWave = null; this.cast = false; this.glow = false; this.setState('recover'); this.recDur = ASKY.rec; }
          break;
        case 'stepOut':
          this.alpha = Math.max(0, 1 - this.st / .25);
          if (this.st >= .25) {
            const side = Math.random() < .5 ? -1 : 1, tx = clamp((p ? p.cx : this.cx) + side * 150, a.x0 + 30, a.x1 - 30);
            this.ghost = { x: tx }; this.setState('stepMark');
          }
          break;
        case 'stepMark':
          if (this.st >= .4) {
            this.x = this.ghost.x - this.w / 2; this.y = this.gy - this.h; this.ghost = null; this.alpha = 1;
            Particles.burst(this.cx, this.cy, 14, { color: BOLT, glow: true, max: 220 }); sfx('blink');
            this.facePlayer(); this.spear = 0; this.setState('thrustTele');
          }
          break;
        case 'thrustTele':
          this.glow = true; this.spear = 0;
          if (this.st >= .5) { this.setState('thrust'); zap(false); }
          break;
        case 'thrust': {
          this.spear = clamp(this.st / .1, 0, 1);
          const L = 230, box = { x: this.face > 0 ? this.cx : this.cx - L, y: this.feet - 58, w: L, h: 34 };
          this.thrust = { box, active: this.st < .18 };
          if (this.st >= .3) { this.thrust = null; this.glow = false; this.setState('recover'); this.recDur = 1.0; }
          break;
        }
        // --- 3단계: 공중 비행 · 에너지 고갈 ---
        case 'fly': {
          this.facePlayer();
          if (this.holdT > 0) { this.holdT -= dt; this.cast = this.holdT > .12; }
          else {
            this.cast = false;
            const lo = { x0: a.x0 + 80, x1: a.x1 - 80, y0: this.gy - 440, y1: this.gy - 220 };
            if (!this.wp || Math.hypot(this.wp.x - this.fx, this.wp.y - this.fy) < 26) this.wp = { x: rand(lo.x0, lo.x1), y: rand(lo.y0, lo.y1) };
            const dx = this.wp.x - this.fx, dy = this.wp.y - this.fy, d = Math.hypot(dx, dy) || 1, sp = 340 + this.need * 16;
            this.fx += dx / d * sp * dt; this.fy += dy / d * sp * dt;
            if (Math.random() < dt * 30) Particles.add({ x: this.fx + rand(-12, 12), y: this.fy + 30, vx: rand(-20, 20), vy: rand(20, 70), life: .4, size: 3, color: BOLT, glow: true });
          }
          this.fy += Math.sin(this.t * 3) * 14 * dt; this.syncFly();
          this.fireT -= dt;
          if (!this.finaleDone && this.hp <= this.maxHp * .12 && !this.zb.length && this.holdT <= 0) { this.startFinale(); break; }
          if (this.fireT <= 0 && this.holdT <= 0 && this.dodged + this.pendingVolleys() < this.need) { this.castZ(); this.fireT = rand(.8, 1.25); }
          // 에너지가 모두 떨어지거나, 오래 날아다녀 지치면(약 28초) 바닥으로 떨어진다
          this.flyT = (this.flyT || 0) + dt;
          if ((this.dodged >= this.need || this.flyT > 24) && !this.zb.length && this.holdT <= 0) this.startSpent();
          break;
        }
        case 'fall': {
          const k = clamp(this.st / .55, 0, 1);
          this.fy = lerp(this.fy0, this.gy - 44, k * k); this.syncFly();
          if (k >= 1) {
            this.fy = this.gy - 44; this.syncFly(); this.vy = 0; this.setState('spent');
            World.shake(9, .3); sfx('boom'); UI.flash('#cfe8ff', .35); Particles.burst(this.cx, this.gy - 4, 26, { color: BOLT, glow: true, max: 360, g: 500 });
          }
          break;
        }
        case 'spent': {
          this.cast = false;
          if (Math.random() < dt * 14) Particles.add({ x: this.cx + rand(-16, 16), y: this.feet - rand(0, 70), vx: rand(-20, 20), vy: -rand(20, 60), life: .5, size: 2.5, color: '#9fd0ff', glow: true });
          if (this.st >= this.spentDur) { this.setState('rise'); this.fy0 = this.cy; UI.bubble(this, '…아직이다.', 1.6); sfx('blink'); }
          break;
        }
        case 'rise': {
          const k = clamp(this.st / .7, 0, 1);
          this.fx = this.cx; this.fy = lerp(this.fy0, this.gy - 300, easeOut(k)); this.syncFly();
          if (k >= 1) { this.need = Math.min(9, this.need + 1); this.dodged = 0; this.flyT = 0; this.fireT = 1.1; this.wp = null; this.setState('fly'); UI.flash('#cfe8ff', .3); zap(true); }
          break;
        }
        case 'finale':
          this.facePlayer(); this.fx = lerp(this.fx, (a.x0 + a.x1) / 2, 1 - Math.pow(.02, dt)); this.fy = lerp(this.fy, this.gy - 380, 1 - Math.pow(.02, dt)); this.syncFly();
          if (this.hazardsIdle() && this.st > 1.8) { this.safeX = undefined; this.cast = false; this.fireT = 1; this.holdT = 0; this.setState('fly'); }
          break;
        case 'recover':
          this.cast = false; this.glow = false;
          if (this.st > .25) this.spear = undefined;
          if (this.st >= this.recDur) this.toGap();
          break;
      }
    }

    drawSkyTele(c, gy, t) {
      const ar = this.arena, k = clamp(this.st / ASKY.tele, 0, 1), gapY = gy - ASKY.gap, rise = 700 * easeOut(k), W2 = ar.x1 - ar.x0, d = this.skyDir;
      c.save();
      c.fillStyle = `rgba(255,60,70,${.08 + .12 * k})`; c.fillRect(ar.x0, gapY - rise, W2, rise);
      c.beginPath(); c.rect(ar.x0, gapY - rise, W2, rise); c.clip(); // 붉은 줄무늬 (사선)
      c.strokeStyle = `rgba(255,90,100,${.2 + .35 * k})`; c.lineWidth = 7; c.beginPath();
      for (let x = ar.x0 - 700; x < ar.x1; x += 30) { c.moveTo(x, gapY); c.lineTo(x + 700, gapY - 700); }
      c.stroke(); c.restore();
      const pulse = .5 + Math.sin(t * 14) * .5;
      c.fillStyle = `rgba(90,235,140,${.26 + .12 * pulse})`; c.fillRect(ar.x0, gapY, W2, ASKY.gap); // 안전한 틈
      c.fillStyle = 'rgba(190,255,210,.95)'; c.fillRect(ar.x0, gapY - 1.5, W2, 3);
      // 구름이 몰려오는 쪽 끝: 푸른 구름 기둥이 점점 짙어진다 + 진행 방향 화살표
      const ex = d > 0 ? ar.x0 : ar.x1 - 30;
      c.fillStyle = `rgba(40,80,170,${.25 + .45 * k})`; c.fillRect(ex, gapY - 420 * k, 30, 420 * k);
      c.fillStyle = `rgba(191,227,255,${.4 + .5 * pulse})`; c.fillRect(ex + (d > 0 ? 26 : 0), gapY - 420 * k, 4, 420 * k);
      c.fillStyle = `rgba(210,235,255,${.45 + .4 * k})`;
      for (let i = 1; i <= 5; i++) { const ax = lerp(ar.x0, ar.x1, d > 0 ? i / 6 : 1 - i / 6), ay = gapY - 70; c.beginPath(); c.moveTo(ax + d * 16, ay); c.lineTo(ax - d * 8, ay - 13); c.lineTo(ax - d * 8, ay + 13); c.closePath(); c.fill(); }
      const pl = World.player;
      if (pl) { // "엎드려!(↓)"
        c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,25,45,.88)';
        const tx = clamp(pl.cx, ar.x0 + 60, ar.x1 - 60), ty = gy - 104 - (Math.sin(t * 10) > 0 ? 2 : 0);
        c.strokeText('엎드려!(↓)', tx, ty); c.fillStyle = '#c8ffd9'; c.fillText('엎드려!(↓)', tx, ty);
      }
    }
    // 번개 띠: 판정 박스(x±w/2, 위쪽 끝 ~ 바닥-38) 안쪽에만 그린다. 아래 가장자리가 안전한 틈의 윗선.
    drawSkyWave(c, sw, gy, t) {
      const hw = ASKY.w / 2, x0 = sw.x - hw, bot = gy - ASKY.gap, top = Math.max(ASKY.top, bot - 760), h = bot - top, d = sw.dir;
      c.save();
      c.fillStyle = 'rgba(22,48,110,.82)'; c.fillRect(x0, top, ASKY.w, h); // 폭풍 구름 기둥
      c.fillStyle = 'rgba(70,130,235,.55)'; c.fillRect(x0 + (d > 0 ? ASKY.w * .45 : 0), top, ASKY.w * .55, h); // 앞쪽(진행 방향)이 더 밝다
      c.beginPath(); c.rect(x0, top, ASKY.w, h); c.clip();
      const fr = Math.floor(t * 18); // 번개 가지: 18Hz 로 모양이 바뀐다
      for (let i = 0; i < 3; i++) {
        c.beginPath(); let x = x0 + ASKY.w * (.2 + .3 * i);
        c.moveTo(x, top);
        for (let y = top + 36, n = 0; y < bot; y += 36, n++) { x = x0 + ASKY.w * (.12 + .76 * hr(fr * 7 + i * 13 + n)); c.lineTo(x, y); }
        c.lineTo(x0 + ASKY.w * (.2 + .3 * i), bot);
        c.strokeStyle = 'rgba(90,168,255,.8)'; c.lineWidth = 7; c.stroke();
        c.strokeStyle = '#eaf6ff'; c.lineWidth = 2.5; c.stroke();
      }
      c.fillStyle = '#eaf6ff'; c.fillRect(d > 0 ? x0 + ASKY.w - 5 : x0, top, 5, h); // 선두의 밝은 선
      c.restore();
      for (let i = 0; i < 4; i++) { const bx = x0 + hw * .5 * i + hw * .25; c.fillStyle = 'rgba(22,48,110,.95)'; c.beginPath(); c.arc(bx, bot - 6, 8, Math.PI, 0); c.fill(); } // 구름 밑자락 (아랫변 = 틈의 윗선)
      c.fillStyle = '#eaf6ff'; c.fillRect(x0, bot - 2, ASKY.w, 2);
    }

    draw(c) {
      const gy = this.gy, t = this.t, lv = World.lv;
      // 피뢰침 + 전기줄 + 불꽃 노드
      const rd = this.rod;
      if (rd) {
        const an = this.rodAnchor(), nd = this.rodNode(rd);
        if (rd.state === 'tele') { // 바닥 예고: 붉은 표식 + 위에서 내려오는 점선
          const k = clamp(rd.t / LROD.tele, 0, 1), pu = .5 + .5 * Math.sin(t * 24);
          c.save(); c.fillStyle = `rgba(255,70,80,${.18 + .3 * k})`; c.beginPath(); c.ellipse(rd.x, gy - 2, 34 - 10 * k, 7, 0, 0, 6.3); c.fill();
          c.strokeStyle = `rgba(255,120,130,${.5 + .4 * pu})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(rd.x, gy - 2, 34 - 10 * k, 7, 0, 0, 6.3); c.stroke();
          c.setLineDash([10, 10]); c.strokeStyle = `rgba(255,150,150,${.2 + .4 * k})`; c.lineWidth = 2; c.beginPath(); c.moveTo(rd.x, gy - 4); c.lineTo(rd.x, gy - 560); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(255,190,190,${.4 + .5 * k})`; c.beginPath(); c.moveTo(rd.x, gy - 18); c.lineTo(rd.x - 8, gy - 34); c.lineTo(rd.x + 8, gy - 34); c.closePath(); c.fill(); c.restore();
        }
        if (rd.state === 'fall' || rd.state === 'stuck') drawLRod(c, rd, t);
        if (rd.state === 'stuck' && Math.sin(t * 50) > -.2) drawCable(c, an.x, an.y, nd.x, nd.y, t, .45 + .4 * clamp(rd.t / LROD.pre, 0, 1), false); // 켜지기 전 깜빡이는 가는 선
        if (rd.state === 'cable' || rd.state === 'fade') {
          const k = rd.state === 'fade' ? 1 - rd.t / LROD.fade : 1;
          drawCable(c, an.x, an.y, nd.x, nd.y, t, k, true); drawNode(c, nd.x, nd.y, t, k);
          c.save(); c.globalAlpha = k; c.fillStyle = BOLT; c.strokeStyle = BOLT_C; c.lineWidth = 2; c.beginPath(); c.arc(an.x, an.y, 7, 0, 6.3); c.fill(); c.stroke(); c.restore(); // 아르제안 쪽 접점
        }
      }
      // 낙뢰 예고 · 낙뢰 (부유석 낙뢰는 각자의 색 + 어두운 윤곽으로 밝은 대리석 위에서도 잘 보인다)
      for (const m of this.marks) {
        const col = m.col || null, hw = (m.w || 52) / 2;
        if (m.t < m.tele) {
          const k = m.t / m.tele, pulse = .5 + Math.sin(t * 30) * .3;
          c.save(); c.shadowColor = col || BOLT_C; c.shadowBlur = 12;
          c.strokeStyle = 'rgba(16,32,63,.75)'; c.lineWidth = 6 + k * 2; ell(c, m.x, gy - 2, hw + 4 - k * 10, 8 - k * 2); c.stroke();
          c.strokeStyle = col || `rgba(191,227,255,${.4 + k * .5})`; c.lineWidth = 2 + k * 2; ell(c, m.x, gy - 2, hw + 4 - k * 10, 8 - k * 2); c.stroke();
          c.globalAlpha = .3 + k * .4 * pulse; c.strokeStyle = col || BOLT; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(m.x, 0); c.lineTo(m.x, gy - 8); c.stroke(); c.setLineDash([]);
          c.globalAlpha = 1; c.fillStyle = col ? col + '33' : `rgba(90,168,255,${.08 + k * .14})`; c.fillRect(m.x - hw, gy - 160, hw * 2, 158);
          if (col) { c.strokeStyle = RIM; c.lineWidth = 2; c.strokeRect(m.x - hw, gy - 160, hw * 2, 158); drawOcta(c, m.x, gy - 190, m.big ? 15 : 10, t, col); }
          c.restore();
        } else {
          const k = 1 - (m.t - m.tele) / .25;
          c.save(); c.globalAlpha = k; if (col) drawBolt(c, m.x + rand(-20, 20), World.cam.y - 10, m.x, gy, m.big ? 9 : 6, RIM, 12, 18); drawBolt(c, m.x + rand(-20, 20), World.cam.y - 10, m.x, gy, m.big ? 7 : 5, col || BOLT, 12, 18);
          c.fillStyle = col ? col + '99' : `rgba(220,240,255,${.5 * k})`; ell(c, m.x, gy - 4, hw + 20, 12); c.fill(); c.restore();
        }
      }
      // 심판의 고리
      for (const w of this.waves) {
        if (w.delay > 0) continue;
        c.save(); c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(w.x - w.dir * 60, 0, w.x, 0);
        g.addColorStop(0, 'rgba(90,168,255,0)'); g.addColorStop(1, 'rgba(191,227,255,.85)');
        c.fillStyle = g; c.fillRect(Math.min(w.x, w.x - w.dir * 60), gy - 34, 60, 34);
        c.restore();
        drawBolt(c, w.x, gy - 34, w.x + w.dir * 4, gy, 3, BOLT, 5, 8);
      }
      // 부유석 빔
      const b = this.beam;
      if (b) {
        const o = stonePos(lv, World.t);
        if (b.t < b.tele) {
          const k = b.t / b.tele;
          c.save(); c.fillStyle = `rgba(90,168,255,${.07 + .1 * k})`;
          c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(b.x0, gy); c.lineTo(b.x1, gy); c.closePath(); c.fill();
          c.strokeStyle = `rgba(191,227,255,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([12, 8]);
          c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(b.x0, gy); c.stroke(); c.setLineDash([]);
          // 진행 방향 화살표
          const dir = sign(b.x1 - b.x0), ax = lerp(b.x0, b.x1, .5);
          c.fillStyle = `rgba(191,227,255,${.5 + .4 * Math.sin(t * 20)})`;
          c.beginPath(); c.moveTo(ax + dir * 18, gy - 20); c.lineTo(ax - dir * 6, gy - 32); c.lineTo(ax - dir * 6, gy - 8); c.closePath(); c.fill();
          c.restore();
        } else {
          c.save(); c.globalCompositeOperation = 'lighter';
          c.strokeStyle = 'rgba(90,168,255,.45)'; c.lineWidth = 26; c.shadowColor = BOLT_C; c.shadowBlur = 30;
          c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(b.tx, gy); c.stroke();
          c.strokeStyle = 'rgba(235,248,255,.95)'; c.lineWidth = 7; c.stroke();
          c.restore();
        }
      }
      // 연쇄 번개
      const ch = this.chain;
      if (ch) {
        for (const x of ch.xs) {
          cel(c, k => k.rect(x - 3, gy - 130, 6, 130), [x - 3, gy - 130, x + 3, gy], GOLD, 'rgba(90,60,10,.4)', 'rgba(255,245,200,.6)', 1.3);
          c.save(); c.fillStyle = BOLT; c.shadowColor = BOLT_C; c.shadowBlur = 16; ell(c, x, gy - 134, 7, 7); c.fill();
          c.shadowBlur = 0; c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke(); c.restore();
        }
        if (!ch.on) {
          const k = ch.t / ch.tele;
          c.save(); c.strokeStyle = `rgba(191,227,255,${.3 + .6 * k})`; c.lineWidth = 2; c.setLineDash([10, 8]);
          c.beginPath(); c.moveTo(ch.xs[0], ch.y); c.lineTo(ch.xs[ch.xs.length - 1], ch.y); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(191,227,255,${.6 + .4 * Math.sin(t * 20)})`; c.font = font(15, true); c.textAlign = 'center';
          for (let i = 0; i < ch.xs.length - 1; i++) c.fillText(ch.low ? '▲ 점프' : '▼ 지상', (ch.xs[i] + ch.xs[i + 1]) / 2, ch.y - 14);
          c.restore();
        } else for (let i = 0; i < ch.xs.length - 1; i++) drawBolt(c, ch.xs[i], ch.y, ch.xs[i + 1], ch.y, 3.5, BOLT, 16, 10);
      }
      // Z자 번개: 하늘에서 충전 → 직선 낙하
      for (const z of this.zs) {
        const gy2 = gy;
        if (z.state === 'tele') {
          const k = z.t / z.tele, pulse = .5 + .5 * Math.sin(t * 30);
          c.save(); c.fillStyle = `rgba(90,168,255,${.06 + .12 * k})`; c.fillRect(z.x - z.w / 2 - 6, z.y + z.h, z.w + 12, gy2 - z.y - z.h);
          c.strokeStyle = `rgba(191,227,255,${.3 + .5 * k})`; c.lineWidth = 2; c.setLineDash([12, 10]);
          c.beginPath(); c.moveTo(z.x - z.w / 2 - 6, z.y + z.h); c.lineTo(z.x - z.w / 2 - 6, gy2); c.moveTo(z.x + z.w / 2 + 6, z.y + z.h); c.lineTo(z.x + z.w / 2 + 6, gy2); c.stroke(); c.setLineDash([]);
          ell(c, z.x, gy2 - 2, z.w / 2 - 12 * k, 8); c.stroke();
          c.restore();
          for (const s of zColumn(z)) drawZ(c, s, { alpha: .5 + .5 * k, hot: k > .8 && pulse > .5 });
        } else if (z.state === 'fall') {
          for (const s of zColumn(z)) { for (let i = 2; i >= 1; i--) drawZ(c, { ...s, y: s.y - i * 40 }, { alpha: .3 - i * .09, flat: true }); drawZ(c, s); }
        } else {
          const k = 1 - z.t / .35;
          c.save(); for (const s of zColumn(z)) drawZ(c, s, { alpha: k });
          c.globalAlpha = k; c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(220,240,255,${.55 * k})`; ell(c, z.x, gy2 - 4, 70, 14); c.fill(); c.restore();
        }
      }
      // 마지막 심판: 안전지대
      if (this.state === 'finale' && this.safeX !== undefined) {
        c.save(); const a2 = .35 + .25 * Math.sin(t * 8);
        const g = c.createLinearGradient(0, gy - 300, 0, gy); g.addColorStop(0, 'rgba(109,255,154,0)'); g.addColorStop(1, `rgba(109,255,154,${a2})`);
        c.fillStyle = g; c.fillRect(this.safeX - 80, gy - 300, 160, 300);
        c.fillStyle = '#d8ffe6'; c.font = font(18, true); c.textAlign = 'center'; c.fillText('▼ 안전', this.safeX, gy - 120); c.restore();
      }
      // 3단계: Z 번개 투사체
      for (const z of this.zb) {
        const s = { x: z.cx, y: z.cy, len: z.len, ang: z.ang };
        if (z.state === 'tele') {
          const k = z.t / z.tele;
          c.save(); c.globalAlpha = .25 + .6 * k; c.strokeStyle = STONE_BLUE; c.lineWidth = z.t > z.tele * .8 ? 3 : 1.5; c.setLineDash(z.t > z.tele * .8 ? [] : [10, 8]);
          c.beginPath(); c.moveTo(z.cx, z.cy); c.lineTo(z.cx + Math.cos(z.ang) * 1400, z.cy + Math.sin(z.ang) * 1400); c.stroke(); c.restore();
          drawZ(c, { ...s, len: z.len * (.3 + .7 * k) }, { alpha: .55 + .45 * k, hot: k > .85 && Math.sin(t * 40) > 0 });
        } else if (z.state === 'fly') {
          for (let i = 3; i >= 1; i--) drawZ(c, { ...s, x: s.x - Math.cos(z.ang) * i * 36, y: s.y - Math.sin(z.ang) * i * 36 }, { alpha: .32 - i * .08, flat: true });
          drawZ(c, s);
        } else drawZ(c, s, { alpha: 1 - z.t / .25 });
      }
      // 번개 독수리 + 예고
      for (const e of this.eagles) {
        if (e.state === 'dtele') {
          const k = e.t / .75; c.save(); c.strokeStyle = `rgba(191,227,255,${.25 + .6 * k})`; c.lineWidth = 2; c.setLineDash([10, 9]); c.shadowColor = BOLT_C; c.shadowBlur = 10;
          c.beginPath(); c.moveTo(e.tx, e.y + 20); c.lineTo(e.tx, gy - 4); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(90,168,255,${.1 + .2 * k})`; ell(c, e.tx, gy - 2, 40 - 10 * k, 8); c.fill(); c.restore();
        } else if (e.state === 'stele') {
          const k = e.t / .9, a2 = this.arena; c.save(); c.strokeStyle = `rgba(191,227,255,${.25 + .55 * k})`; c.lineWidth = 2; c.setLineDash([14, 10]);
          c.beginPath(); c.moveTo(a2.x0, e.hy); c.lineTo(a2.x1, e.hy); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(191,227,255,${.55 + .4 * Math.sin(t * 20)})`; const ax = e.side < 0 ? a2.x0 + 40 : a2.x1 - 40, dir = -e.side;
          c.beginPath(); c.moveTo(ax + dir * 20, e.hy); c.lineTo(ax - dir * 6, e.hy - 14); c.lineTo(ax - dir * 6, e.hy + 14); c.closePath(); c.fill(); c.restore();
        }
        if (e.charge > 0) drawZapTele(c, e, 1 - e.charge / EZAP.tele, t);
        drawEagle(c, e, t);
        if (e.burst > 0) drawZapBurst(c, e, e.burst / EZAP.flash);
      }
      // 에너지 게이지 (비행 중) / 고갈 표시
      if (this.phase3 && !this.down && (this.state === 'fly' || this.state === 'finale' || this.state === 'rise')) {
        const rem = this.need - this.dodged;
        c.save(); for (let i = 0; i < this.need; i++) { const px = this.cx + (i - (this.need - 1) / 2) * 15, py = this.y - 44, lit = i < rem; c.fillStyle = lit ? BOLT : 'rgba(120,150,190,.35)'; c.shadowColor = BOLT_C; c.shadowBlur = lit ? 10 : 0; c.beginPath(); c.moveTo(px, py - 7); c.lineTo(px + 5, py); c.lineTo(px, py + 7); c.lineTo(px - 5, py); c.closePath(); c.fill(); c.shadowBlur = 0; c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke(); } c.restore();
      }
      if (this.state === 'spent') {
        c.save(); c.textAlign = 'center'; c.fillStyle = `rgba(255,224,138,${.7 + .3 * Math.sin(t * 9)})`; c.font = font(16, true); c.fillText('에너지 고갈! 지금이야!', this.cx, this.y - 24);
        const k = clamp(1 - this.st / this.spentDur, 0, 1); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(this.cx - 42, this.feet + 8, 84, 6); c.fillStyle = '#ffe08a'; c.fillRect(this.cx - 42, this.feet + 8, 84 * k, 6); c.restore();
      }
      // 각성 연출: 하늘 번개(장식) · 바닥 균열 · 충격파
      for (const d of this.decor) { c.save(); c.globalAlpha = 1 - d.t / .25; drawBolt(c, d.x + rand(-30, 30), World.cam.y - 10, d.x, gy, 4, BOLT, 12, 16); c.restore(); }
      if (this.state === 'awaken') {
        const k = this.awakenK || 0;
        c.save(); c.strokeStyle = `rgba(150,205,255,${.5 * k})`; c.lineWidth = 3; c.shadowColor = BOLT_C; c.shadowBlur = 10;
        for (let i = 0; i < 7; i++) { const an = i / 7 * Math.PI + .1, len = 60 + 160 * k; c.beginPath(); c.moveTo(this.cx, gy - 2); c.lineTo(this.cx + Math.cos(an) * len * (i % 2 ? 1 : -1), gy - 2 + Math.sin(an) * 6); c.stroke(); }
        c.restore();
      }
      if (this.shock) {
        const k = this.shock.t / .8, r = 40 + 560 * easeOut(k);
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(190,225,255,${.9 * (1 - k)})`; c.lineWidth = 10 * (1 - k) + 2; c.shadowColor = BOLT_C; c.shadowBlur = 24;
        c.beginPath(); c.arc(this.cx, this.cy, r, 0, 6.3); c.stroke(); c.restore();
      }
      // 찌르기 예고
      if (this.state === 'thrustTele') {
        const k = this.st / .5, y = this.feet - 41;
        c.save(); c.strokeStyle = `rgba(191,227,255,${.3 + .6 * k})`; c.lineWidth = 3; c.shadowColor = BOLT_C; c.shadowBlur = 12; c.setLineDash([16, 8]);
        c.beginPath(); c.moveTo(this.cx, y); c.lineTo(this.cx + this.face * 230, y); c.stroke(); c.restore();
      }
      if (this.state === 'thrust' && this.st < .2) {
        const y = this.feet - 41; drawBolt(c, this.cx + this.face * 50, y, this.cx + this.face * 230, y, 4, BOLT, 8, 8);
      }
      // 뇌운의 장벽: 예고(안전한 바닥 틈은 초록 · 위험 영역은 붉은 줄무늬) + 번개 띠. 면과 선으로만 그린다 (그림자·블러 없음)
      if (this.state === 'skyTele') this.drawSkyTele(c, gy, t);
      if (this.skyWave) this.drawSkyWave(c, this.skyWave, gy, t);
      // 순간이동 목표 잔상
      if (this.ghost) {
        c.save(); c.globalAlpha = .3 + .25 * Math.sin(t * 30);
        const gx = this.ghost.x, gf = World.player && World.player.cx > gx ? 1 : -1;
        drawFiltered(c, 'brightness(1.6) hue-rotate(180deg)', gx - 240, gy - 280, 480, 340, g => drawArgean(g, gx, gy, gf, { t, spear: 0 }));
        c.restore();
      }
      // 옥좌 + 본체
      if (!this.phase2 || (this.state === 'transition' && this.throneOn)) {
        const shake = this.state === 'transition' ? rand(-3, 3) : 0;
        drawThrone(c, this.homeX + shake, this.throneY, t);
        drawArgean(c, this.homeX + shake, this.throneY, this.face, { t, sit: true, cast: this.cast, flash: this.flashT > 0 });
        // 높이 있을 때의 장벽
        if (this.invul && this.active && !this.down) {
          c.save(); c.strokeStyle = `rgba(90,168,255,${.35 + .15 * Math.sin(t * 4)})`; c.lineWidth = 2; c.shadowColor = BOLT_C; c.shadowBlur = 14;
          ell(c, this.homeX, this.throneY - 40, 62, 74); c.stroke(); c.restore();
        }
        if (this.state === 'window') {
          c.save(); c.fillStyle = `rgba(255,224,138,${.6 + .4 * Math.sin(t * 8)})`; c.font = font(14, true); c.textAlign = 'center';
          c.fillText('지금이야!', this.homeX, this.throneY - 120); c.restore();
        }
      } else {
        if (this.alpha > .05) drawShadow(c, this.cx, gy, 20);
        if (this.down) { c.save(); c.translate(this.cx, this.feet); drawArgean(c, 0, 0, this.face, { t, down: true, form: this.form }); c.restore(); }
        else {
          const ae = this.aegis;
          if (ae.on) { // 방패가 향한 쪽을 반투명 호로 표시
            c.save(); c.strokeStyle = `rgba(224,178,74,${.35 + .25 * Math.sin(t * 8)})`; c.lineWidth = 3; c.shadowColor = '#ffd166'; c.shadowBlur = 10;
            c.beginPath(); c.arc(this.cx, this.cy, 52, ae.dir > 0 ? -1.0 : Math.PI - 1.0, ae.dir > 0 ? 1.0 : Math.PI + 1.0); c.stroke(); c.restore();
          }
          const aw = this.state === 'awaken', kn = this.state === 'spent' || this.state === 'fall', hov = aw ? Math.sin(Math.min(1, (this.awakenK || 0)) * Math.PI * .5) * 26 : 0;
          drawArgean(c, this.cx, this.feet - hov, this.face, { t, spear: this.spear, glow: this.glow, cast: this.cast, alpha: this.alpha, walk: this.walk, flash: this.flashT > 0, form: kn ? this.form * .3 : this.form, awaken: aw ? (this.awakenK || 0) : undefined,
            fly: this.state === 'fly' || this.state === 'finale' || this.state === 'rise', kneel: kn, wings: kn ? 0 : (aw ? (this.awakenK || 0) : (this.phase3 ? 1 : 0)) });
        }
        if (this.aegis.on && !this.down) {
          const ae = this.aegis, k = clamp(1 - ae.deploy / .5, 0, 1);
          drawAegis(c, this.cx + ae.dir * 38, this.cy - 4, ae.dir, t, k, ae.hitFx > 0 || ae.turnFx > 0);
          c.save(); c.textAlign = 'center'; c.font = font(13, true); c.lineWidth = 3; c.strokeStyle = 'rgba(16,32,63,.85)'; const tx = this.cx, ty = this.y - 26, msg = ae.deploy > 0 ? '아이기스 전개!' : '정면 방어 — 뒤로 돌아라';
          c.strokeText(msg, tx, ty); c.fillStyle = '#ffe08a'; c.fillText(msg, tx, ty); c.restore();
        }
      }
    }
  }

  // ===== 테마: 제니스 정상 =====
  let marbleTile = null;
  function getMarble() {
    if (marbleTile) return marbleTile;
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120;
    const d = cv.getContext('2d');
    const g = d.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#f1f3f8'); g.addColorStop(1, '#d6dbe6');
    d.fillStyle = g; d.fillRect(0, 0, 160, 120);
    d.strokeStyle = 'rgba(150,160,185,.35)'; d.lineWidth = 1;
    for (let i = 0; i < 6; i++) { d.beginPath(); let x = hr(i) * 160, y = hr(i + 9) * 120; d.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (hr(i * 7 + k) - .5) * 60; y += (hr(i * 3 + k + 2) - .3) * 30; d.lineTo(x, y); } d.stroke(); }
    d.strokeStyle = 'rgba(168,132,58,.55)'; d.lineWidth = 2; d.strokeRect(1, 1, 158, 118);
    d.fillStyle = 'rgba(217,178,90,.6)'; d.beginPath(); d.moveTo(80, 50); d.lineTo(90, 60); d.lineTo(80, 70); d.lineTo(70, 60); d.closePath(); d.fill();
    marbleTile = cv; return cv;
  }
  function drawOcta(c, x, y, s, t, col = BOLT_C) {
    c.save(); c.translate(x, y);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 3.2);
    g.addColorStop(0, 'rgba(90,168,255,.45)'); g.addColorStop(1, 'rgba(90,168,255,0)');
    c.fillStyle = g; c.fillRect(-s * 3.2, -s * 3.2, s * 6.4, s * 6.4);
    const w = s * .62 * (0.8 + .2 * Math.cos(t * .7));
    const gem = () => { c.beginPath(); c.moveTo(0, -s); c.lineTo(w, 0); c.lineTo(0, s); c.lineTo(-w, 0); c.closePath(); };
    const face = (x1, y1, x2, y2, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, 0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.closePath(); c.fill(); };
    c.shadowColor = col; c.shadowBlur = 24; c.fillStyle = col === BOLT_C ? '#3d7fd6' : col; gem(); c.fill(); c.shadowBlur = 0;
    face(-w, 0, 0, -s, 'rgba(235,246,255,.5)');
    face(w, 0, 0, s, 'rgba(16,32,63,.35)');
    c.strokeStyle = 'rgba(230,245,255,.65)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.stroke();
    c.strokeStyle = OL; c.lineWidth = s > 30 ? 2.2 : 1.5; c.lineJoin = 'round'; gem(); c.stroke();
    c.restore();
  }
  function drawThroneSil(c, x, y, s, col) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x - 16 * s, y); c.lineTo(x - 16 * s, y - 50 * s); c.quadraticCurveTo(x, y - 74 * s, x + 16 * s, y - 50 * s); c.lineTo(x + 16 * s, y); c.closePath(); c.fill();
    c.fillRect(x - 22 * s, y - 6 * s, 44 * s, 8 * s);
  }

  THEMES.summit = {
    bg(c, cam, t, lv, world) {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a1530'); g.addColorStop(.45, '#24406f'); g.addColorStop(.75, '#8fa6cf'); g.addColorStop(1, '#dfe7f4');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 먼 번개 섬광
      const sp3 = world && world.argeanStage === 3 ? 1.5 : .37, cyc = (t * sp3) % 1, seed = Math.floor(t * sp3);
      if (cyc < .06) {
        const fx = hr(seed) * W, fl = 1 - cyc / .06;
        c.fillStyle = `rgba(200,225,255,${.18 * fl})`; c.fillRect(0, 0, W, H);
        c.save(); c.globalAlpha = fl * .8; drawBolt(c, fx, 0, fx + (hr(seed + 3) - .5) * 120, 220 + hr(seed + 5) * 80, 2, '#dbeaff', 9, 16); c.restore();
      }
      // 폭풍 구름 (위)
      for (let L = 0; L < 2; L++) {
        const par = .08 + L * .08, off = -(cam.x * par + t * (6 + L * 5)) % 260;
        c.fillStyle = L ? 'rgba(18,28,56,.75)' : 'rgba(30,44,80,.6)';
        for (let i = -1; i < 7; i++) { const x = off + i * 260, y = 30 + L * 40 + hr(i + L * 20) * 30; ell(c, x + 130, y, 170, 40 + hr(i + 4) * 18); c.fill(); }
      }
      // 다섯 옥좌 (반원, 가운데가 가장 큼)
      const bx = W / 2 - cam.x * .18 + (lv.w / 2) * .18 - W * .18 * 0, by = 470 - cam.y * .1;
      const col = 'rgba(214,222,240,.55)';
      c.fillStyle = 'rgba(200,210,232,.35)'; ell(c, bx, by + 6, 330, 26); c.fill();
      const pos = [[-260, 0, .9], [-140, -28, 1.05], [0, -46, 1.5], [140, -28, 1.05], [260, 0, .9]];
      for (const [dx, dy, s] of pos) drawThroneSil(c, bx + dx, by + dy, s, col);
      const gems = ['#6dff9a', '#ffd166', '#5aa8ff', '#ff5d6c', '#2c3e7a'];
      pos.forEach(([dx, dy, s], i) => { c.fillStyle = [gems[0], gems[1], gems[2], gems[3], gems[4]][i]; c.globalAlpha = .7; ell(c, bx + dx, by + dy - 66 * s, 3 * s, 4 * s); c.fill(); c.globalAlpha = 1; });
      // 구름 바다
      for (let L = 0; L < 3; L++) {
        const par = .25 + L * .2, yy = 540 + L * 40 - cam.y * .2, off = -(cam.x * par + t * (4 + L * 3)) % 220;
        c.fillStyle = `rgba(${236 - L * 10},${242 - L * 8},255,${.6 + L * .12})`;
        for (let i = -1; i < 8; i++) { ell(c, off + i * 220 + 110, yy + hr(i + L * 9) * 16, 150, 34 + hr(i + L) * 12); c.fill(); }
      }
    },
    world(c, cam, t, lv, world) {
      const x0 = cam.x - 40, x1 = cam.x + W + 40;
      // 푸른 부유석 (제니스 중심 상공)
      const sp = stonePos(lv, t);
      drawOcta(c, sp.x, sp.y, 54, t);
      // 대리석 바닥
      const pat = c.createPattern(getMarble(), 'repeat');
      for (const s of world.solids) {
        if (s.x + s.w < x0 || s.x > x1) continue;
        const top = Math.max(s.y, cam.y - 20), bot = Math.min(s.y + s.h, cam.y + H + 20);
        if (bot <= top) continue;
        c.save(); c.translate(0, s.y); c.fillStyle = pat; c.fillRect(s.x, top - s.y, s.w, bot - top); c.restore();
        c.fillStyle = GOLD; c.fillRect(s.x, s.y, s.w, 4);
        c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(s.x, s.y + 4, s.w, 2);
      }
      // 기둥 (양 끝)
      for (const px of [30, lv.w - 30]) {
        if (px < x0 - 60 || px > x1 + 60) continue;
        const gy = lv.ground ?? 600;
        c.fillStyle = '#e6e9f1'; c.fillRect(px - 22, gy - 300, 44, 300);
        c.fillStyle = 'rgba(150,160,185,.35)'; for (let k = -14; k <= 14; k += 10) c.fillRect(px + k, gy - 290, 3, 280);
        c.fillStyle = GOLD; c.fillRect(px - 30, gy - 308, 60, 10); c.fillRect(px - 28, gy - 12, 56, 12);
      }
      // 떠 있는 대리석 발판
      for (const o of world.oneway) {
        if (o.x + o.w < x0 || o.x > x1) continue;
        const gg = c.createRadialGradient(o.x + o.w / 2, o.y + 20, 2, o.x + o.w / 2, o.y + 20, o.w * .6);
        gg.addColorStop(0, 'rgba(90,168,255,.4)'); gg.addColorStop(1, 'rgba(90,168,255,0)');
        c.fillStyle = gg; c.fillRect(o.x - 20, o.y, o.w + 40, 60);
        c.fillStyle = '#eef1f7'; rrect(c, o.x, o.y, o.w, 14, 4); c.fill();
        c.fillStyle = GOLD; c.fillRect(o.x, o.y, o.w, 3);
        c.fillStyle = '#cfd5e2'; c.beginPath(); c.moveTo(o.x + 10, o.y + 14); c.lineTo(o.x + o.w - 10, o.y + 14); c.lineTo(o.x + o.w / 2, o.y + 30); c.closePath(); c.fill();
      }
      for (const l of world.ladders) { c.fillStyle = GOLD; c.fillRect(l.x, l.y, 4, l.h); c.fillRect(l.x + l.w - 4, l.y, 4, l.h); for (let y = l.y + 10; y < l.y + l.h; y += 22) c.fillRect(l.x, y, l.w, 3); }
    },
    fg(c, cam, t, lv, world) {
      if (world && world.argeanStage === 3) { // 최종 단계: 푸른 폭풍빛 + 번쩍임
        c.fillStyle = 'rgba(30,70,200,.16)'; c.fillRect(0, 0, W, H);
        const f = (t * 2.3) % 1; if (f < .08) { c.fillStyle = `rgba(210,232,255,${.2 * (1 - f / .08)})`; c.fillRect(0, 0, W, H); }
      }
      const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H);
      g.addColorStop(0, 'rgba(10,20,48,0)'); g.addColorStop(1, 'rgba(10,20,48,.45)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 위에서 내려오는 빛줄기
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .06 + .03 * Math.sin(t * .8);
      c.fillStyle = '#bfe3ff';
      for (let i = 0; i < 3; i++) { const x = (lv.w / 2 - cam.x) + (i - 1) * 140; c.beginPath(); c.moveTo(x - 20, 0); c.lineTo(x + 20, 0); c.lineTo(x + 90 + i * 30, H); c.lineTo(x - 90 - i * 30, H); c.closePath(); c.fill(); }
      c.restore();
    },
  };

  // ===== 대화 초상 · 등록 =====
  SPK.argean = { name: '아르제안', color: '#cfe3ff', head: (c) => drawArgean(c, 0, 92, 1, { t: G.t }) };

  BOSSES.argean = {
    id: 'argean', order: 5, name: '아르제안', title: '데미우르고스 아르제안', ref: '제우스', place: '제니스 정상',
    desc: '아에테르의 최고 권력자. 다섯 부유석의 심판·하늘에서 떨어지는 피뢰침과 전기줄·아이기스 방패로 싸우고, 2단계 지상에서는 낮게 깔리는 뇌운의 장벽(↓ 엎드려 피하기)을 쓴다. 체력 30%에서 푸른 초월 형태로 각성해 하늘을 날며 Z자 푸른 번개창을 던지고, 번개 독수리 두 마리가 프로메 곁을 맴돌며 주기적으로 둥글게 번개를 방출한다. 에너지가 고갈되어 떨어진 잠깐만 공격 가능.',
    stars: 5, theme: 'summit', music: 'boss', spawnX: 800, color: '#7fb8ff',
    cls: () => Argean,
    portrait: (c, x, y, s = 1) => {
      c.save(); c.translate(x, y); c.scale(s, s);
      c.save(); c.translate(31, -78); c.scale(.36, .36); drawEagle(c, { x: 0, y: 0, a: 1, face: -1, flap: G.t * 3, state: 'orbit' }, G.t); c.restore();
      drawArgean(c, 0, 0, -1, { t: G.t, portrait: true }); c.restore();
    },
    intro: [
      ['argean', '여기까지 오는 길도, 네가 할 말도. 이미 알고 있다.'],
      ['argean', '그러니 증명해 보아라, 프로메. 오류가 아니라는 것을.'],
    ],
    outro: [['argean', '…그래. 그렇다면 이 결말은, 내가 보지 못한 것이군.']],
    level: { oneway: [[580, 470, 150], [870, 470, 150]] },
  };
})();

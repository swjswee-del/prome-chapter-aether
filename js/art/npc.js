'use strict';
// ===== 아군 캐릭터 그래픽: 테우스 · 에온 · 아르온 · 엘륨 =====
// art.js 의 drawTeus / drawChibi 를 덮어쓴다 (이 파일이 나중에 로드됨).
// 공통 스타일: 치비 비율, 짙은 남색 외곽선, 3톤 셀 셰이딩(왼쪽 위 광원), 큰 눈 + 하이라이트, 숨쉬기 · 깜빡임 · 보조 움직임.
// 좌표: drawChibi = 발밑 중앙 기준(x, y=발), drawTeus = 몸통 중심 기준. 스프라이트는 +x 방향을 바라본다.

const NPCART = (function () {
  const OUT = 'rgba(28,31,51,.88)';
  const SKIN = '#ffe4d4', SKIN_S = '#f0bfa8';

  // ----- 색 · 도형 헬퍼 -----
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  const sh = a => mix(a, '#2b2a58', .34);   // 그림자색
  const hl = a => mix(a, '#ffffff', .42);   // 하이라이트색
  const ellp = (c, x, y, rx, ry) => { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
  // 둥근 사각형 서브패스 (beginPath 는 호출 쪽에서)
  const rr = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const stroke = c => { c.strokeStyle = OUT; c.lineWidth = 1.5; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };

  // 셀 셰이딩: 그림자색으로 채운 뒤, 같은 모양을 왼쪽 위로 옮겨 기본색을 덮는다 → 오른쪽 아래에 그림자 띠가 남는다
  function cel(c, P, base, shade, dx = -2.2, dy = -2.8, line = true) {
    P(); c.fillStyle = shade || sh(base); c.fill();
    c.save(); P(); c.clip(); c.translate(dx, dy); P(); c.fillStyle = base; c.fill(); c.restore();
    if (line) { P(); stroke(c); }
  }
  // 두꺼운 팔다리 (외곽선 → 색)
  function limb(c, x1, y1, x2, y2, w, col) {
    c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = w + 3; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = hl(col); c.globalAlpha = .35; c.lineWidth = w * .3; c.beginPath(); c.moveTo(x1 - w * .18, y1); c.lineTo(x2 - w * .18, y2); c.stroke(); c.globalAlpha = 1;
  }
  function hand(c, x, y, r = 2.7, col = SKIN) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); stroke(c); }
  const blinkAmt = (t, seed, period = 3.8) => { const p = (t + seed * 1.7) % (period + seed * .3); return p > period + seed * .3 - .15 ? 1 : 0; };

  // ----- 얼굴 -----
  function head(c, hy, skin = SKIN) {
    const P = () => {
      c.beginPath(); c.moveTo(-14, hy - 1);
      c.bezierCurveTo(-14, hy - 14.5, 14, hy - 15.5, 14.2, hy - 1);
      c.bezierCurveTo(14.2, hy + 7, 7.5, hy + 13.6, 0, hy + 13.6);
      c.bezierCurveTo(-8, hy + 13.6, -14, hy + 7, -14, hy - 1); c.closePath();
    };
    // 귀 (왼쪽, 머리카락에 가려짐)
    c.beginPath(); ellp(c, -13.2, hy + 3, 2.6, 3.4); c.fillStyle = skin; c.fill(); stroke(c);
    cel(c, P, skin, SKIN_S, -1.6, -2);
    return P;
  }
  function eyes(c, hy, o) {
    const pairs = [[.5, 3.7, 4.9], [9.3, 2.8, 4.4]];
    const sz = o.size || 1;
    for (const [ex, rx0, ry0] of pairs) {
      const rx = rx0 * sz, ry = ry0 * sz, ey = hy + 2.6;
      if (o.lid > .5 || o.happy) {
        c.strokeStyle = '#2a2236'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath();
        if (o.happy) c.arc(ex, ey + 1.4, rx, Math.PI * 1.12, Math.PI * 1.88); else { c.moveTo(ex - rx, ey + .6); c.quadraticCurveTo(ex, ey + 2.6, ex + rx, ey + .6); }
        c.stroke(); continue;
      }
      c.beginPath(); ellp(c, ex, ey, rx, ry); c.fillStyle = '#fff'; c.fill();
      c.save(); c.beginPath(); ellp(c, ex, ey, rx, ry); c.clip();
      const g = c.createLinearGradient(0, ey - ry, 0, ey + ry); g.addColorStop(0, sh(o.iris)); g.addColorStop(.55, o.iris); g.addColorStop(1, hl(o.iris));
      c.fillStyle = g; c.beginPath(); ellp(c, ex + .5, ey + .5, rx * .9, ry * .96); c.fill();
      c.fillStyle = '#251b31'; c.beginPath(); ellp(c, ex + .6, ey + .6, rx * .44, ry * .52); c.fill();
      c.fillStyle = 'rgba(40,24,64,.30)'; c.fillRect(ex - rx, ey - ry, rx * 2, ry * (.5 + (o.sleepy || 0) * .8));
      c.restore();
      c.fillStyle = '#fff'; c.beginPath(); ellp(c, ex - rx * .3, ey - ry * .36, rx * .32, rx * .32); c.fill();
      c.beginPath(); ellp(c, ex + rx * .38, ey + ry * .42, rx * .17, rx * .17); c.fill();
      c.strokeStyle = '#241a30'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath();
      c.moveTo(ex - rx - .5, ey - ry * .1); c.quadraticCurveTo(ex, ey - ry - 1.3 + (o.sleepy || 0) * ry * 1.1, ex + rx + .5, ey - ry * .2); c.stroke();
    }
  }
  function brows(c, hy, col, o) {
    c.strokeStyle = col; c.lineWidth = 1.5; c.lineCap = 'round';
    const a = o.tilt || 0; // + : 안쪽이 올라감(걱정), - : 안쪽이 내려감(화남/차가움)
    c.beginPath(); c.moveTo(-4.4, hy - 4.6 - a * .5); c.lineTo(3.8, hy - 5.8 + a); c.stroke();
    c.beginPath(); c.moveTo(7, hy - 5.8 + a); c.lineTo(12.2, hy - 4.8 - a * .5); c.stroke();
  }
  function mouth(c, hy, type, t) {
    c.strokeStyle = '#9a5a5a'; c.lineWidth = 1.15; c.lineCap = 'round'; c.beginPath();
    if (type === 'smile') { c.moveTo(3.6, hy + 9); c.quadraticCurveTo(6.4, hy + 11.4, 9.2, hy + 8.8); }
    else if (type === 'flat') { c.moveTo(4.4, hy + 9.6); c.lineTo(8.8, hy + 9.4); }
    else if (type === 'wobble') { const w = Math.sin(t * 9) * .5; c.moveTo(3.4, hy + 9.6 + w); c.quadraticCurveTo(5, hy + 8.6, 6.4, hy + 9.8 - w); c.quadraticCurveTo(7.8, hy + 10.8, 9.4, hy + 9.4); }
    c.stroke();
    // 코
    c.fillStyle = 'rgba(190,120,100,.4)'; c.beginPath(); ellp(c, 10.4, hy + 5.6, .7, .5); c.fill();
  }
  function blush(c, hy, a = .45) {
    c.fillStyle = `rgba(255,120,130,${a})`; c.beginPath(); ellp(c, -2.2, hy + 7.8, 3.1, 1.9); c.fill(); c.beginPath(); ellp(c, 11.2, hy + 7.4, 2.2, 1.6); c.fill();
  }

  // ----- 티탄 레퍼런스 소품 -----
  const GOLD = '#e9c46a', GOLDS = '#a8842c';
  // 4각 별 (중심, 바깥/안쪽 반지름)
  function star4(c, x, y, r, ri = r * .38, rot = 0) {
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4 - Math.PI / 2, rr2 = i % 2 ? ri : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    c.closePath();
  }
  // 모래시계 (x, y = 중심, w × h)
  function hourglass(c, x, y, w, h, t = 0, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot);
    const hw = w / 2, hh = h / 2, k = (t * .25) % 1;   // 모래가 천천히 떨어짐
    const G = () => { c.beginPath(); c.moveTo(-hw + .8, -hh + 1.4); c.lineTo(hw - .8, -hh + 1.4); c.lineTo(.7, 0); c.lineTo(hw - .8, hh - 1.4); c.lineTo(-hw + .8, hh - 1.4); c.lineTo(-.7, 0); c.closePath(); };
    G(); c.fillStyle = 'rgba(214,236,255,.85)'; c.fill();
    c.save(); G(); c.clip();
    c.fillStyle = GOLD;
    c.beginPath(); c.moveTo(-hw, -hh + 1.4 + (h * .4) * k); c.lineTo(hw, -hh + 1.4 + (h * .4) * k); c.lineTo(0, 0); c.closePath(); c.fill();           // 위쪽 모래
    c.beginPath(); c.moveTo(-hw, hh - 1.4); c.lineTo(hw, hh - 1.4); c.lineTo(0, hh - 1.4 - (h * .4) * (.25 + k * .75)); c.closePath(); c.fill();        // 아래쪽 모래
    c.restore();
    G(); stroke(c);
    for (const ey of [-hh, hh - 1.6]) { c.beginPath(); rr(c, -hw, ey, w, 1.8, .8); c.fillStyle = GOLD; c.fill(); stroke(c); }
    c.restore();
  }
  // 천구 (혼천의 느낌의 구체 기어): 중심 x, y · 반지름 r
  function armillary(c, x, y, r, t, base = '#4a5d86', shade = '#2b3858') {
    c.save(); c.translate(x, y);
    cel(c, () => { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); }, base, shade, -1.6, -2);
    const rings = [[r, r * .36, .55 + Math.sin(t * .5) * .08], [r * (.34 + Math.abs(Math.sin(t * .6)) * .5), r, 0]];
    for (const [rx, ry, rot] of rings) {
      c.beginPath(); c.ellipse(0, 0, Math.max(rx, 1), ry, rot, 0, Math.PI * 2);
      c.strokeStyle = OUT; c.lineWidth = 3.6; c.stroke();
      c.strokeStyle = GOLD; c.lineWidth = 1.7; c.stroke();
    }
    // 축 + 금색 별점
    c.strokeStyle = OUT; c.lineWidth = 2.8; c.beginPath(); c.moveTo(-r * 1.02, r * 1.02); c.lineTo(r * 1.02, -r * 1.02); c.stroke();
    c.strokeStyle = '#c9ced9'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-r * 1.02, r * 1.02); c.lineTo(r * 1.02, -r * 1.02); c.stroke();
    c.fillStyle = '#fff6c8'; c.beginPath(); ellp(c, -r * .3, -r * .35, 1.2, 1.2); c.fill();
    c.restore();
  }
  // 톱니 (중심, 바깥 반지름, 톱니 수)
  function gear(c, x, y, r, n, rot, base, shade) {
    cel(c, () => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr2 = i % 2 ? r * .74 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } c.closePath(); }, base, shade, -1, -1.2);
    c.beginPath(); c.arc(x, y, r * .3, 0, Math.PI * 2); c.fillStyle = '#2b3858'; c.fill(); stroke(c);
  }

  // 황동 톱니 후광 (x, y = 중심, r = 바깥 반지름): 큰 톱니 고리가 천천히 돌고 작은 톱니가 맞물린다
  function clockHalo(c, x, y, r, t) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.arc(0, 0, r - 6, 0, Math.PI * 2); c.fillStyle = 'rgba(70,48,28,.38)'; c.fill();
    const n = 18, rot = t * .12;
    cel(c, () => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r - 1.6 : r + 2; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.moveTo(r - 6, 0); c.arc(0, 0, r - 6, 0, Math.PI * 2, true); }, GOLD, GOLDS, -1.4, -1.8);
    c.strokeStyle = OUT; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.lineWidth = i % 3 ? 1 : 1.8; c.beginPath(); c.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6)); c.lineTo(Math.cos(a) * (r - 9.4), Math.sin(a) * (r - 9.4)); c.stroke(); }
    gear(c, r * .74, -r * .74, 5.4, 8, -rot * 2.6, '#c9a24b', '#8a6a2a');
    gear(c, -r * .8, r * .5, 4.2, 7, -rot * 3, '#b8863a', '#7a5a24');
    c.restore();
  }

  // ----- 소품: 저격총 -----
  function rifle(c, bx, by, ang, t, len = 78) {
    c.save(); c.translate(bx, by); c.rotate(ang + Math.sin(t * 1.3) * .018);
    // 정방향: +x 가 총구, 회전으로 세운다
    const P1 = () => { c.beginPath(); c.moveTo(0, -3); c.lineTo(22, -3.4); c.lineTo(28, -2); c.lineTo(28, 3); c.lineTo(14, 4.4); c.lineTo(0, 5); c.closePath(); };
    cel(c, P1, '#6b4a36', '#4a3225');                           // 개머리판
    const P2 = () => { c.beginPath(); rr(c, 26, -3.3, len - 28, 6.2, 2); };
    cel(c, P2, '#4b5160', '#2e3340');                           // 총열 + 몸통
    c.fillStyle = '#20242e'; c.fillRect(len - 12, -4.3, 12, 8.4); stroke(c);   // 소염기
    c.fillStyle = '#c9ced9'; c.fillRect(len - 12, -3.6, 1.6, 7);
    // 스코프
    const P3 = () => { c.beginPath(); rr(c, 34, -9.4, 24, 6, 3); };
    cel(c, P3, '#2c3140', '#171a24');
    c.fillStyle = '#7fd8ff'; c.beginPath(); ellp(c, 58, -6.4, 1.8, 3); c.fill();
    c.fillStyle = '#d9b250'; c.fillRect(41, -9.7, 1.8, 6.6); c.fillRect(50, -9.7, 1.8, 6.6);
    // 양각대
    c.strokeStyle = '#2c3140'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(len - 26, 3); c.lineTo(len - 32, 11); c.moveTo(len - 26, 3); c.lineTo(len - 19, 11); c.stroke();
    c.restore();
  }

  // ================= 에온 =================
  function drawEon(c, o, t) {
    const br = Math.sin(t * 2) * .7, sway = Math.sin(t * 1.4), flap = Math.sin(t * 3.1);
    const top = -37 - br * .5, hy = top - 15;
    const ROBE = '#3a4468', ROBES = '#232a46', IVORY = '#f4f1e8', IVORYS = '#c8c8de', NAVY = '#22305a', GOLD = '#e9c46a';
    // 크로노스: 머리 뒤의 시계 문자판 후광 (시간의 왕)
    clockHalo(c, -1, hy - 5, 23.5, t);
    // 바닥까지 닿는 왕의 망토 (뒤쪽, 바람에 살짝 펄럭임) + 금 밑단
    cel(c, () => { c.beginPath(); c.moveTo(-10, top + 2); c.lineTo(-22 + flap * 1.2, -4); c.quadraticCurveTo(-13, -1 + flap, -2, -4); c.lineTo(8, -4); c.quadraticCurveTo(15, -1 - flap, 21 + flap * 1.4, -5); c.lineTo(11, top + 2); c.closePath(); }, ROBE, ROBES);
    c.strokeStyle = GOLD; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-20.4 + flap * 1.1, -6); c.quadraticCurveTo(-13, -3.4 + flap, -5, -5.6); c.moveTo(10, -5.6); c.quadraticCurveTo(15, -3.4 - flap, 19.4 + flap * 1.3, -7); c.stroke();
    // 다리 + 장화
    for (const [lx, d] of [[-3.8, 0], [4.2, .6]]) {
      cel(c, () => { c.beginPath(); rr(c, lx - 3.2, -19, 6.4, 14, 3); }, NAVY, '#161d3a');
      cel(c, () => { c.beginPath(); rr(c, lx - 4.2, -7 + d, 9, 7, 2.4); }, '#6a4630', '#3e2818');
      c.fillStyle = GOLD; c.fillRect(lx - 4.2, -7 + d, 9, 1.5);
    }
    // 아이보리 튜닉 + 벨트
    cel(c, () => { c.beginPath(); rr(c, -9.5, top, 19, 20.5, 5.5); }, IVORY, IVORYS);
    c.fillStyle = '#1a1f3d'; c.fillRect(-9.5, -21, 19, 3.2); c.fillStyle = GOLD; c.fillRect(-2.4, -21.4, 4.8, 4); stroke(c);
    // 가슴 황동 회중시계 + 사슬
    c.strokeStyle = GOLDS; c.lineWidth = 1; c.beginPath(); c.moveTo(0, top + 2.4); c.quadraticCurveTo(-7, top + 7, -7.6, top + 13); c.stroke();
    c.beginPath(); c.arc(0, top + 8.6, 4.8, 0, Math.PI * 2); c.fillStyle = GOLD; c.fill(); stroke(c);
    c.beginPath(); c.arc(0, top + 8.6, 3.4, 0, Math.PI * 2); c.fillStyle = '#f4f1e8'; c.fill();
    c.strokeStyle = '#3a2a1a'; c.lineWidth = .9; c.beginPath(); c.moveTo(0, top + 8.6); c.lineTo(Math.cos(t * .8) * 2.6, top + 8.6 + Math.sin(t * .8) * 2.6); c.moveTo(0, top + 8.6); c.lineTo(0, top + 6.4); c.stroke();
    // 겉옷 앞자락 (양쪽으로 열림) + 금 단
    const panelL = () => { c.beginPath(); c.moveTo(-10.5, top - .5); c.lineTo(-16 + sway * .4, -9 + flap * .6); c.lineTo(-5, -9.6); c.lineTo(-3.8, top + 3); c.closePath(); };
    const panelR = () => { c.beginPath(); c.moveTo(10.5, top - .5); c.lineTo(16 + sway * .6 + flap * .8, -9 - flap * .8); c.lineTo(5.4, -9.6); c.lineTo(3.8, top + 3); c.closePath(); };
    cel(c, panelL, ROBE, ROBES); cel(c, panelR, ROBE, ROBES);
    c.strokeStyle = GOLD; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-3.8, top + 3); c.lineTo(-5, -9.6); c.lineTo(-15.6 + sway * .4, -9.4 + flap * .6); c.moveTo(3.8, top + 3); c.lineTo(5.4, -9.6); c.lineTo(15.6 + sway * .6 + flap * .8, -9.4 - flap * .8); c.stroke();
    // 높은 칼라
    cel(c, () => { c.beginPath(); c.moveTo(-12.5, top + 2); c.lineTo(-10.5, top - 7); c.lineTo(-3, top - 1); c.lineTo(-3.4, top + 4); c.closePath(); }, ROBE, ROBES);
    cel(c, () => { c.beginPath(); c.moveTo(12.5, top + 2); c.lineTo(10.5, top - 7); c.lineTo(3, top - 1); c.lineTo(3.4, top + 4); c.closePath(); }, ROBE, ROBES);
    c.strokeStyle = GOLD; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-12.5, top + 2); c.lineTo(-10.5, top - 7); c.moveTo(12.5, top + 2); c.lineTo(10.5, top - 7); c.stroke();
    // 팔: 넓은 소매 + 금 소맷단 + 어깨 금 장식
    limb(c, -9, top + 4, -12.5 + sway * .5, top + 15, 6, ROBE); hand(c, -12.6 + sway * .5, top + 17.2, 2.7);
    limb(c, 9.5, top + 4, 13.4 - sway * .5, top + 14.5, 6, ROBE); hand(c, 13.6 - sway * .5, top + 16.8, 2.7);
    c.fillStyle = GOLD; c.fillRect(-15, top + 12.6, 5, 2); c.fillRect(11, top + 12, 5, 2);
    gear(c, -9.8, top + 3.6, 4, 7, t * .6, '#c9a24b', '#8a6a2a'); gear(c, 10, top + 3.6, 4, 7, -t * .6, '#c9a24b', '#8a6a2a');
    // 겉옷 황동 단추
    c.fillStyle = GOLD; for (const by of [top + 4, top + 11]) for (const bx of [-5.6, 5.8]) { c.beginPath(); ellp(c, bx, by, 1.1, 1.1); c.fill(); }
    // 크로노스: 시간의 낫 지팡이 (금빛 초승달 날) — 오른손에 쥠
    const sx0 = 13.6 - sway * .5, sy0 = top + 16.8, stx = 18.5, sty = -70;
    limb(c, sx0 + .4, -1, stx, sty, 2.8, '#8a6a3a');
    cel(c, () => { c.beginPath(); c.moveTo(stx - 2.4, sty + 1); c.bezierCurveTo(stx - 4, sty - 17, stx + 14, sty - 17, stx + 13.5, sty + 6); c.bezierCurveTo(stx + 9, sty - 6, stx + 4, sty - 7, stx + 1.8, sty + 3); c.closePath(); }, GOLD, GOLDS, -1.2, -1.6);
    c.beginPath(); ellp(c, stx, sty + 2.4, 3, 3); c.fillStyle = '#7fb4ff'; c.fill(); stroke(c);
    gear(c, stx + .4, sty + 13, 3.8, 6, t * .7, '#c9a24b', '#8a6a2a');
    hand(c, sx0, sy0 + .4, 2.9);
    // ---- 머리 ----
    // 뒷머리 (뾰족한 금발)
    const s = i => Math.sin(t * 1.6 + i * 1.3) * 1.1;
    cel(c, () => {
      c.beginPath(); c.moveTo(-15.5, hy + 5);
      c.lineTo(-20 + s(0), hy - 9); c.lineTo(-12, hy - 8); c.lineTo(-15 + s(1), hy - 22); c.lineTo(-6, hy - 12);
      c.lineTo(-3 + s(2), hy - 27); c.lineTo(2.5, hy - 13); c.lineTo(8 + s(3), hy - 28); c.lineTo(11, hy - 11);
      c.lineTo(18 + s(4), hy - 21); c.lineTo(14.5, hy - 6); c.lineTo(20 + s(5), hy - 8); c.lineTo(15, hy + 5); c.closePath();
    }, '#f3d36a', '#d49f36', -1.4, -2.4);
    head(c, hy);
    blush(c, hy, .32);
    eyes(c, hy, { iris: '#3d7fd6', lid: blinkAmt(t, 0, 4.1), size: 1.02 });
    brows(c, hy, '#d09a32', { tilt: .3 });
    mouth(c, hy, 'smile', t);
    // 앞머리: 위쪽 가시 + 이마를 덮는 앞머리 + 얼굴을 감싸는 긴 두 가닥
    cel(c, () => {
      c.beginPath(); c.moveTo(-14.6, hy - 1); c.lineTo(-14, hy - 11); c.quadraticCurveTo(-8, hy - 19, 0, hy - 18); c.quadraticCurveTo(9, hy - 19, 14, hy - 10);
      c.lineTo(14.6, hy - 1); c.lineTo(11.6, hy - 5); c.lineTo(9.2, hy + 0.8); c.lineTo(6.2, hy - 5.2); c.lineTo(2.8, hy - 1); c.lineTo(-1, hy - 6); c.lineTo(-4.2, hy - 1.4); c.lineTo(-8, hy - 5.6); c.lineTo(-11.5, hy - 2); c.closePath();
    }, '#f3d36a', '#d49f36', -1.2, -2.2);
    cel(c, () => { c.beginPath(); c.moveTo(12.6, hy - 6); c.lineTo(16.8, hy - 3); c.lineTo(17.4, hy + 9); c.lineTo(15.2, hy + 13); c.lineTo(13.6, hy + 4); c.closePath(); }, '#f3d36a', '#d49f36', -1, -1.6);
    cel(c, () => { c.beginPath(); c.moveTo(-14.4, hy - 6); c.lineTo(-16.4, hy + 2); c.lineTo(-15.6, hy + 11); c.lineTo(-12.6, hy + 4); c.closePath(); }, '#f3d36a', '#d49f36', -1, -1.6);
    // 머리카락 광택
    c.strokeStyle = 'rgba(255,248,200,.8)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, hy - 14); c.quadraticCurveTo(-3, hy - 17.4, 4, hy - 16.2); c.stroke();
    hourglass(c, -11, hy - 8.6, 7, 11.4, t + 1.7, -.22);   // 머리 모래시계 장식 (세대를 이끈 시간의 왕)
  }

  // ================= 아르온 =================
  function drawArron(c, o, t) {
    const br = Math.sin(t * 1.7) * .6, sit = !!o.sit;
    const GOLD = '#e9c46a', HAIR = '#5c3278', HAIRS = '#3b2150', HAIRL = '#a47bd0', JACKET = '#a8325e', JACKS = '#6e1f3c', DARK = '#2b2230';
    const top = (sit ? -29 : -37) - br * .5, hy = top - 15;
    c.save();
    if (sit) { c.translate(0, 0); c.rotate(-.07); } // 삐딱하게 기댄 자세
    // 코이오스: 가죽 망토 + 황동 별자리 아스트롤라베
    const cw = Math.sin(t * 1.5), cb = sit ? -2 : -6;
    cel(c, () => { c.beginPath(); c.moveTo(-8, top); c.quadraticCurveTo(-24, top + 2, -25.5 + cw, cb); c.lineTo(-18 + cw * .5, cb - 5); c.lineTo(-12, cb); c.lineTo(-4, cb - 5); c.lineTo(11, top + 1); c.closePath(); }, '#6b4a36', '#43291c');
    for (const d of [-1, 1]) cel(c, () => { c.beginPath(); c.moveTo(d * 5, top + 5); c.lineTo(d * 24, hy + 3); c.quadraticCurveTo(d * 21, top + 2, d * 14, top + 8); c.closePath(); }, '#7d5a40', '#4d3022');
    c.fillStyle = GOLD; for (const d of [-1, 1]) for (const k of [0, 1]) { c.beginPath(); ellp(c, d * (17 + k * 3), hy + 6.4 + k * 1.2, 1.2, 1.2); c.fill(); }
    { // 망토 등판: 황동 아스트롤라베 (별자리 고리 + 톱니)
      const ax0 = -17.4, ay0 = top + 14 + cw * .3;
      c.beginPath(); c.arc(ax0, ay0, 6.4, 0, Math.PI * 2); c.fillStyle = '#4d3022'; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(255,225,150,.85)'; c.lineWidth = .8; c.beginPath(); c.arc(ax0, ay0, 3.4, 0, Math.PI * 2); c.moveTo(ax0 - 6, ay0); c.lineTo(ax0 + 6, ay0); c.moveTo(ax0, ay0 - 6); c.lineTo(ax0, ay0 + 6); c.stroke();
      c.fillStyle = '#fff6c8'; star4(c, ax0 + 1.6, ay0 - 1.8, 2, .8); c.fill();
      gear(c, ax0 - 6.4, ay0 + 6.4, 3.6, 7, t * .6, '#c9a24b', '#8a6a2a'); }
    // 다리
    if (sit) {
      // 옆으로 앉은 자세: 허벅지가 앞으로, 정강이는 늘어뜨림
      for (const [dy, col, bo] of [[-4, '#1f1a26', 0], [0, DARK, 0]]) {
        limb(c, 1, -14 + dy * .2, 14.5, -15.5 + dy * .5, 6.4, col);
        limb(c, 14.5, -15.5 + dy * .5, 15.5 + dy * .3, -4.5 + dy * .2, 5.8, col);
        cel(c, () => { c.beginPath(); rr(c, 11.5 + dy * .3, -6.5 + dy * .2, 9.4, 6.4, 2.4); }, '#171420', '#0c0a12');
        c.fillStyle = JACKET; c.fillRect(11.5 + dy * .3, -6.5 + dy * .2, 9.4, 1.6);
      }
    } else {
      for (const lx of [-3.6, 4.2]) {
        cel(c, () => { c.beginPath(); rr(c, lx - 3, -19, 6, 14, 3); }, DARK, '#14101a');
        cel(c, () => { c.beginPath(); rr(c, lx - 4, -7, 8.8, 7, 2.4); }, '#171420', '#0c0a12');
        c.fillStyle = JACKET; c.fillRect(lx - 4, -7, 8.8, 1.6);
      }
    }
    // 재킷 몸통
    const bot = sit ? -9 : -18;
    cel(c, () => { c.beginPath(); rr(c, -9.6, top, 19.2, bot - top + 2, 5.5); }, JACKET, JACKS);
    c.fillStyle = '#e9c46a'; c.fillRect(-1, top + 2, 2, bot - top - 1);   // 지퍼
    c.fillStyle = '#1b1a28'; c.fillRect(-9.6, bot - 2, 19.2, 3);            // 허리띠
    // 재킷의 별자리 자수 (가슴 왼쪽)
    { const cp = [[-7.2, top + 9], [-5, top + 5.2], [-2.8, top + 8], [-6.4, top + 12.6]]; if (bot - top > 16) {
      c.strokeStyle = 'rgba(255,225,150,.85)'; c.lineWidth = .8; c.beginPath(); cp.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.stroke();
      c.fillStyle = GOLD; for (const [px, py] of cp) { c.beginPath(); ellp(c, px, py, 1, 1); c.fill(); } } }
    // 높은 칼라
    cel(c, () => { c.beginPath(); c.moveTo(-9.6, top + 1); c.lineTo(-6.8, top - 5); c.lineTo(5.6, top - 5); c.lineTo(9.6, top + 1); c.lineTo(5, top + 3); c.lineTo(-5, top + 3); c.closePath(); }, '#2b2230', '#171320');
    // 팔 + 장갑
    const ax = sit ? 6 : 0;
    if (sit) { limb(c, 7, top + 5, 12.5, top + 17, 5.8, JACKET); hand(c, 12.5, top + 19, 2.6, '#2b2230'); }
    else { limb(c, 8, top + 5, 11.5, top + 17, 5.8, JACKET); hand(c, 11.8, top + 19, 2.6, '#2b2230'); }
    limb(c, -8.4, top + 5, sit ? -11.8 : -11.5, top + (sit ? 10 : 17), 5.8, JACKS);
    hand(c, sit ? -11.8 : -11.5, top + (sit ? 12 : 19), 2.6, '#2b2230');
    // 머리
    head(c, hy);
    blush(c, hy, .14);
    eyes(c, hy, { iris: '#9a5bd1', lid: blinkAmt(t, 1, 5), sleepy: .45, size: .98 });
    brows(c, hy, '#3b2150', { tilt: -.9 });
    mouth(c, hy, 'flat', t);
    // 헤드셋 (정보통)
    c.strokeStyle = '#2b2230'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, hy - 1, 14.6, Math.PI * 1.08, Math.PI * 1.55); c.stroke();
    cel(c, () => { c.beginPath(); rr(c, -16.8, hy - 1, 5, 8, 2.4); }, '#2b2230', '#141019');
    c.fillStyle = '#ff5db3'; c.beginPath(); ellp(c, -14.3, hy + 3, 1, 1); c.fill();
    // 앞머리 (일자 + 옆머리) + 핀
    cel(c, () => {
      c.beginPath(); c.moveTo(-15.2, hy + 2); c.lineTo(-15.2, hy - 7); c.bezierCurveTo(-13, hy - 19.5, 13, hy - 19.5, 15.2, hy - 7); c.lineTo(15.2, hy + 2);
      c.lineTo(12.4, hy - 4.6); c.lineTo(8.4, hy - 3); c.lineTo(4.2, hy - 5.2); c.lineTo(-.6, hy - 3.2); c.lineTo(-5.6, hy - 5.2); c.lineTo(-10.8, hy - 3.4); c.lineTo(-13, hy + 3); c.closePath();
    }, HAIR, HAIRS, -1.2, -2);
    cel(c, () => { c.beginPath(); c.moveTo(11.6, hy - 5); c.lineTo(16.2, hy - 2); c.lineTo(16.6, hy + 9); c.lineTo(13.6, hy + 11); c.lineTo(12.2, hy + 3); c.closePath(); }, HAIR, HAIRS, -1, -1.6);
    cel(c, () => { c.beginPath(); c.moveTo(-14.2, hy - 5); c.lineTo(-16.6, hy + 1); c.lineTo(-16.2, hy + 11); c.lineTo(-12.8, hy + 9); c.lineTo(-12.4, hy + 2); c.closePath(); }, HAIR, HAIRS, -1, -1.6);
    c.strokeStyle = HAIRL; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, hy - 13.4); c.quadraticCurveTo(-2, hy - 16.6, 6, hy - 15); c.stroke();
    c.fillStyle = '#e9c46a'; c.beginPath(); c.moveTo(11, hy - 7); c.lineTo(15.4, hy - 6.4); c.lineTo(14.8, hy - 4.4); c.lineTo(10.4, hy - 5); c.closePath(); c.fill(); stroke(c);
    // 코이오스: 황동 나침반 장식 (북극성 8방향 별)
    star4(c, 11.5, hy - 12.5, 6, 2, Math.PI / 4); c.fillStyle = GOLD; c.fill(); stroke(c);
    star4(c, 11.5, hy - 12.5, 9.6 + Math.sin(t * 2.4) * .5, 2.3); c.fillStyle = '#e9c46a'; c.fill(); stroke(c);
    c.beginPath(); c.arc(11.5, hy - 12.5, 2.4, 0, Math.PI * 2); c.fillStyle = '#fff6c8'; c.fill(); stroke(c);
    // 별자리 렌즈: 앞쪽 눈에 걸친 홀로그램 고리 + 옆에 뜨는 별자리
    c.beginPath(); c.arc(9.4, hy + 2.8, 6.4, 0, Math.PI * 2); c.fillStyle = 'rgba(127,216,255,.18)'; c.fill();
    c.strokeStyle = OUT; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = '#d9b250'; c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = GOLDS; c.lineWidth = .9; c.beginPath(); c.moveTo(14.4, hy + 4); c.quadraticCurveTo(17, hy + 8, 16, hy + 12); c.stroke();
    const ly = hy + 11 + Math.sin(t * 1.9) * 1.1, pts = [[16.5, ly - 5], [21.5, ly - 1], [18.5, ly + 4], [23, ly + 7]];
    c.strokeStyle = 'rgba(127,216,255,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(15.6, hy + 3.6); pts.forEach(([px, py]) => c.lineTo(px, py)); c.stroke();
    for (const [px, py] of pts) { c.beginPath(); ellp(c, px, py, 1.5, 1.5); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#3f8fc4'; c.lineWidth = .7; c.stroke(); }
    c.restore();
  }

  // ================= 엘륨 =================
  function drawElyum(c, o, t) {
    const br = Math.sin(t * 2.3) * .7;
    const nerv = ((t * .21) % 1) < .08 ? 1 : 0;                      // 가끔 움찔
    const jit = nerv ? Math.sin(t * 38) * .5 : Math.sin(t * 6.2) * .12;
    const top = -37 - br * .5, hy = top - 15;
    const HAIR = '#5fae6a', HAIRS = '#35844a', HAIRL = '#a8e8ae', JACK = '#3f7b4a', JACKS = '#27552f', PANT = '#3b3b44', BELT = '#7a5233', GOLD_E = '#e9c46a';
    c.save(); c.translate(jit, 0);
    // 아틀라스: 어깨 위로 짊어진 큰 천구 + 황동 지지대 — 하늘의 하중
    limb(c, -7, top + 12, -20, top - 4, 3.4, '#c9a24b'); limb(c, 2, top + 6, -12, top - 14, 3.4, '#c9a24b');
    armillary(c, -16, top - 13, 19.5, t, '#7a5a3a', '#4a3524');
    // 증기 배출관 + 피어오르는 증기
    limb(c, -24, top - 25, -27, top - 36, 3.6, '#b8742f'); c.fillStyle = GOLD; c.fillRect(-29.4, top - 38.4, 5.6, 2.4);
    for (let k = 0; k < 3; k++) { const q = (t * .45 + k / 3) % 1; c.fillStyle = `rgba(238,243,248,${.7 * (1 - q)})`; c.beginPath(); ellp(c, -27 + Math.sin(q * 7 + k * 2) * 2.4, top - 41 - q * 18, 2.4 + q * 3.4, 2.4 + q * 3.4); c.fill(); }
    // 뒷머리
    cel(c, () => { c.beginPath(); c.moveTo(-16, hy + 6); c.bezierCurveTo(-21, hy - 12, -8, hy - 20, 0, hy - 19); c.bezierCurveTo(10, hy - 20, 20, hy - 12, 16.4, hy + 6); c.lineTo(10, hy + 3); c.lineTo(-10, hy + 3); c.closePath(); }, HAIR, HAIRS, -1.4, -2.2);
    // 다리 + 작업화
    for (const lx of [-3.6, 4.4]) {
      cel(c, () => { c.beginPath(); rr(c, lx - 3.2, -19, 6.4, 14, 3); }, PANT, '#24242c');
      c.fillStyle = '#51515c'; c.fillRect(lx - 3.4, -9, 6.8, 2);
      cel(c, () => { c.beginPath(); rr(c, lx - 4.2, -7, 9, 7, 2.4); }, '#7a5a3c', '#503a26');
    }
    // 흰 속옷 + 작업 재킷(열림) + 공구 벨트
    cel(c, () => { c.beginPath(); rr(c, -9.5, top, 19, 20.6, 5.5); }, '#f1ede2', '#c6c4d4');
    const jl = () => { c.beginPath(); c.moveTo(-10, top); c.lineTo(-11, -16); c.lineTo(-3.6, -16); c.lineTo(-2.6, top + 3); c.closePath(); };
    const jr = () => { c.beginPath(); c.moveTo(10, top); c.lineTo(11, -16); c.lineTo(3.8, -16); c.lineTo(2.8, top + 3); c.closePath(); };
    cel(c, jl, JACK, JACKS); cel(c, jr, JACK, JACKS);
    cel(c, () => { c.beginPath(); rr(c, -10.4, -22.4, 20.8, 4.6, 1.5); }, BELT, '#4e3320');
    c.fillStyle = '#d9b250'; c.fillRect(-2, -22, 4, 3.6); stroke(c);
    // 주머니 · 렌치 · 드라이버
    cel(c, () => { c.beginPath(); rr(c, 5.6, -19.4, 5.6, 6.4, 1.6); }, '#8a6240', '#5c4029');
    cel(c, () => { c.beginPath(); rr(c, -11, -19.4, 5.2, 5.4, 1.6); }, '#8a6240', '#5c4029');
    c.save(); c.translate(8.4, -13); c.rotate(.2); cel(c, () => { c.beginPath(); rr(c, -1.2, 0, 2.4, 10, 1.1); }, '#aab2bf', '#6e7686'); c.restore();
    c.save(); c.translate(-8.4, -13.6); c.rotate(-.18); cel(c, () => { c.beginPath(); rr(c, -1, 0, 2, 7.4, 1); }, '#e0554f', '#9c2f2c'); c.restore();
    // 천구를 멘 가죽 멜빵 (오른쪽 어깨 → 왼쪽 허리) + 버클
    c.beginPath(); c.moveTo(6, top + 1); c.lineTo(10, top + 4); c.lineTo(-5, -17); c.lineTo(-9.6, -19.4); c.closePath(); c.fillStyle = '#7a5233'; c.fill(); stroke(c);
    c.fillStyle = GOLD_E; c.fillRect(-1.2, top + 8.4, 3.2, 3.2); stroke(c);
    // 팔: 소매를 걷어 올림 + 소심하게 손 만지작
    const hx1 = 5.2 + Math.sin(t * 5) * 1.6, hy1 = top + 11 + Math.cos(t * 4.2) * .9, hx2 = 10.2 + Math.cos(t * 4.6) * 1.4, hy2 = top + 12.6 + Math.sin(t * 5.2) * .9;
    const ex1 = -12.6, ey1 = top + 13, ex2 = 13.4, ey2 = top + 13.6;
    limb(c, -8.6, top + 5, ex1, ey1, 5.4, JACK); limb(c, ex1, ey1, hx1 - .5, hy1 + 1, 4.2, SKIN);
    limb(c, 8.6, top + 5, ex2, ey2, 5.4, JACK); limb(c, ex2, ey2, hx2 + .5, hy2 + 1, 4.2, SKIN);
    // 걷어 올린 소매 (팔꿈치의 작은 흰 띠)
    for (const [ex, ey] of [[ex1, ey1], [ex2, ey2]]) { c.beginPath(); ellp(c, ex, ey, 3, 2.2); c.fillStyle = '#f1ede2'; c.fill(); stroke(c); }
    hand(c, hx1, hy1, 2.6); hand(c, hx2, hy2, 2.6);
    // 어깨 하중 장비: 황동 톱니 견갑 (양쪽 어깨)
    gear(c, -10.6, top + 4, 6.6, 9, -t * .5, '#c9a24b', '#8a6a2a');
    gear(c, 10.6, top + 4, 7.4, 9, t * .5, '#d9b250', '#8a6a2a');
    // 머리
    head(c, hy);
    blush(c, hy, .62);
    eyes(c, hy, { iris: '#d89a3c', lid: blinkAmt(t, 2, 3.2), size: 1.12 });
    brows(c, hy, '#35844a', { tilt: 1.6 });
    mouth(c, hy, 'wobble', t);
    // 앞머리: 덩어리진 헝클어진 머리 + 말려 올라간 가닥
    const bounce = Math.sin(t * 3.4) * 1.2;
    cel(c, () => {
      c.beginPath();
      ellp(c, -11.6, hy - 6, 6, 8); ellp(c, -5.6, hy - 12.4, 6.6, 7.2); ellp(c, 1.6, hy - 14.4, 6.6, 7); ellp(c, 8.6, hy - 11.8, 6.2, 7.2); ellp(c, 13.2, hy - 5.2, 4.8, 6.6);
      c.moveTo(-14.6, hy - 2); c.lineTo(15, hy - 2); c.lineTo(15, hy - 6); c.lineTo(-14.6, hy - 6);
    }, HAIR, HAIRS, -1.2, -2);
    // 앞머리 아래 가장자리 (눈썹 위로 삐죽)
    cel(c, () => { c.beginPath(); c.moveTo(-14.4, hy - 3); c.lineTo(-11, hy + 1.4); c.lineTo(-8, hy - 3.6); c.lineTo(-3.6, hy + .8); c.lineTo(-.4, hy - 4.6); c.lineTo(3.8, hy - .6); c.lineTo(8.4, hy - 5); c.lineTo(11, hy - .4); c.lineTo(14.6, hy - 4); c.lineTo(14.6, hy - 7); c.lineTo(-14.4, hy - 7); c.closePath(); }, HAIR, HAIRS, -1, -1.6);
    c.strokeStyle = HAIRL; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, hy - 15); c.quadraticCurveTo(-1, hy - 19, 6, hy - 16.4); c.stroke();
    // 말려 올라간 가닥 (까딱)
    c.strokeStyle = OUT; c.lineWidth = 4.8; c.beginPath(); c.moveTo(2, hy - 19); c.quadraticCurveTo(4 + bounce, hy - 25, 9 + bounce, hy - 24); c.stroke();
    c.strokeStyle = HAIR; c.lineWidth = 3.2; c.beginPath(); c.moveTo(2, hy - 19); c.quadraticCurveTo(4 + bounce, hy - 25, 9 + bounce, hy - 24); c.stroke();
    // 이마 위로 올린 고글
    c.strokeStyle = '#3c3226'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-14.6, hy - 7.4); c.quadraticCurveTo(0, hy - 11.4, 14.8, hy - 7.2); c.stroke();
    for (const gx of [-3.6, 6.2]) {
      c.beginPath(); c.arc(gx, hy - 9.6, 4.8, 0, Math.PI * 2); c.fillStyle = '#c9a24b'; c.fill(); stroke(c);
      c.beginPath(); c.arc(gx, hy - 9.6, 3.2, 0, Math.PI * 2); c.fillStyle = '#7fd8ff'; c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); ellp(c, gx - 1, hy - 10.8, 1.1, .8); c.fill();
    }
    // 식은땀 방울 (가끔)
    const sp = (t * .17) % 1;
    if (sp < .18) { const k = sp / .18; c.fillStyle = 'rgba(150,215,255,.9)'; c.beginPath(); c.moveTo(16.4, hy - 4 + k * 8); c.quadraticCurveTo(19.4, hy + k * 8, 16.4, hy + 3 + k * 8); c.quadraticCurveTo(13.4, hy + k * 8, 16.4, hy - 4 + k * 8); c.fill(); stroke(c); }
    c.restore();
  }

  // 종류가 지정되지 않은 일반 치비 (기존 NPC_LOOK 호환)
  function drawGeneric(c, o, t) {
    const br = Math.sin(t * 2) * .7, top = -37 - br * .5, hy = top - 15, hair = o.hair || '#775533', outfit = o.outfit || '#557';
    for (const lx of [-3.6, 4.2]) cel(c, () => { c.beginPath(); rr(c, lx - 3, -19, 6, 14, 3); }, o.pants || '#2a2a33', '#15151a');
    cel(c, () => { c.beginPath(); rr(c, -9.5, top, 19, 20.5, 5.5); }, outfit, sh(outfit));
    head(c, hy); blush(c, hy, .3);
    eyes(c, hy, { iris: '#3a4c8a', lid: blinkAmt(t, 3) }); brows(c, hy, hair, {}); mouth(c, hy, 'smile', t);
    cel(c, () => { c.beginPath(); c.arc(0, hy - 3, 15.4, Math.PI, 0); c.lineTo(14, hy - 3); c.lineTo(-14, hy - 3); c.closePath(); }, hair, sh(hair));
  }

  function chibi(c, x, y, face, o, t = 0) {
    c.save(); c.translate(x, y); c.scale(face, 1); c.lineJoin = 'round'; c.lineCap = 'round';
    const k = o.kind;
    if (k === 'eon') drawEon(c, o, t); else if (k === 'arron') drawArron(c, o, t); else if (k === 'elyum') drawElyum(c, o, t); else drawGeneric(c, o, t);
    c.restore();
  }

  // ================= 테우스 =================
  function teus(c, x, y, t, o = {}) {
    c.save(); c.translate(x, y); c.scale(o.face || 1, 1); c.lineJoin = 'round'; c.lineCap = 'round';
    const red = !!o.red, dizzy = !!o.dizzy;
    const BODY = red ? '#ffc9c4' : '#f3ead8', BODYS = red ? '#d9918c' : '#c9bda3';
    const GLOW = red ? '255,90,90' : '95,243,255', GLOWC = red ? '#ff5a5a' : '#5ff3ff';
    const fl = Math.sin(t * 22) * .5 + .5;
    // 아래쪽 홀로 링 + 추진 불꽃
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(0, 17, 0, 0, 17, 17); g.addColorStop(0, `rgba(${GLOW},.85)`); g.addColorStop(1, `rgba(${GLOW},0)`);
    c.fillStyle = g; c.beginPath(); ellp(c, 0, 18, 9 + fl * 1.4, 12 + fl * 3); c.fill();
    c.strokeStyle = `rgba(${GLOW},${.28 + fl * .18})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 24, 12 + Math.sin(t * 3) * 1.5, 3, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
    // 추진기 노즐
    cel(c, () => { c.beginPath(); c.moveTo(-4.6, 11); c.lineTo(4.6, 11); c.lineTo(3.2, 15); c.lineTo(-3.2, 15); c.closePath(); }, '#7d8696', '#4d5564');
    // 옆 포드(귀) + 작은 손
    for (const sx of [-1, 1]) {
      cel(c, () => { c.beginPath(); c.arc(sx * 12.6, 1.4, 3.4, 0, Math.PI * 2); }, '#9aa3b4', '#626b7c');
      c.fillStyle = GLOWC; c.shadowColor = GLOWC; c.shadowBlur = 5; c.beginPath(); ellp(c, sx * 12.8, 1.4, 1, 1); c.fill(); c.shadowBlur = 0;
      const hb = Math.sin(t * 3.2 + sx) * 1.2;
      cel(c, () => { c.beginPath(); c.arc(sx * 14.2, 9 + hb, 2.8, 0, Math.PI * 2); }, BODY, BODYS, -1, -1.4);
    }
    // 둥근 몸통 (구) + 패널 줄
    cel(c, () => { c.beginPath(); c.ellipse(0, 2, 12.8, 11.6, 0, 0, Math.PI * 2); }, BODY, BODYS, -2.6, -3.2);
    c.strokeStyle = 'rgba(60,50,40,.28)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 2, 11.6, Math.PI * .1, Math.PI * .9); c.stroke();
    c.beginPath(); c.moveTo(-8, 9.8); c.lineTo(8, 9.8); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); ellp(c, -6.4, -3.6, 3, 1.7); c.fill();
    // 바이저 + 눈
    cel(c, () => { c.beginPath(); rr(c, -9.4, -5.4, 21, 11.4, 5); }, '#1d2c3a', '#0f1822', -1, -1.4);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(-7, -4); c.lineTo(-1, -4); c.lineTo(-4.6, 2); c.lineTo(-8.4, 2); c.closePath(); c.fill();
    c.shadowColor = GLOWC; c.shadowBlur = 8; c.fillStyle = GLOWC; c.strokeStyle = GLOWC; c.lineWidth = 2; c.lineCap = 'round';
    const bl = blinkAmt(t, 1.3, 3.6);
    if (dizzy) { for (const ex of [-1.6, 7.6]) { c.beginPath(); c.moveTo(ex - 2.4, -1.8); c.lineTo(ex + 2.4, 3); c.moveTo(ex + 2.4, -1.8); c.lineTo(ex - 2.4, 3); c.stroke(); } }
    else if (red) { c.beginPath(); c.moveTo(-4.2, -2.6); c.lineTo(1.4, -.4); c.stroke(); c.beginPath(); c.moveTo(10.2, -2.6); c.lineTo(4.8, -.4); c.stroke(); c.beginPath(); ellp(c, -1.4, 2.6, 2, 2); c.fill(); c.beginPath(); ellp(c, 7.6, 2.6, 2, 2); c.fill(); }
    else if (bl) { c.beginPath(); c.moveTo(-3.6, 1.6); c.lineTo(.6, 1.6); c.moveTo(5.6, 1.6); c.lineTo(9.6, 1.6); c.stroke(); }
    else { c.beginPath(); rr(c, -3.4, -2.6, 4.2, 6.4, 2.1); c.fill(); c.beginPath(); rr(c, 5.4, -2.6, 4.2, 6.4, 2.1); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); ellp(c, -1.8, -.8, .9, .9); c.fill(); c.beginPath(); ellp(c, 7, -.8, .9, .9); c.fill(); }
    c.shadowBlur = 0;
    // 페도라 (기울어진 챙 + 띠 + 금 버클)
    const tilt = Math.sin(t * 2) * .03 - .03;
    c.save(); c.translate(0, -8); c.rotate(tilt);
    cel(c, () => { c.beginPath(); c.ellipse(0, 0, 17.6, 4.2, 0, 0, Math.PI * 2); }, '#8a5c3a', '#4b2f1c', -1.2, -1.6);
    cel(c, () => { c.beginPath(); c.moveTo(-10.4, -.4); c.bezierCurveTo(-11.6, -13, -4, -14.6, -.6, -12.4); c.bezierCurveTo(3, -14.6, 11.6, -13, 10.4, -.4); c.closePath(); }, '#7c5234', '#4a2f1c', -1.8, -1.8);
    c.fillStyle = '#3a2416'; c.beginPath(); c.moveTo(-10.6, -2.8); c.lineTo(10.6, -2.8); c.lineTo(10.4, -.2); c.lineTo(-10.4, -.2); c.closePath(); c.fill(); stroke(c);
    c.fillStyle = '#e9c46a'; c.fillRect(-1.8, -3.2, 3.6, 3.2); c.strokeStyle = '#a8842c'; c.lineWidth = .8; c.strokeRect(-1.8, -3.2, 3.6, 3.2);
    c.strokeStyle = 'rgba(255,230,190,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-7.4, -9); c.quadraticCurveTo(-4.6, -12, -1.4, -11.2); c.stroke();
    c.restore();
    c.restore();
  }

  return { chibi, teus };
})();

// NPC 종류 표시 (그리기 분기용) — NPC_LOOK 는 art.js 에서 선언됨
Object.assign(NPC_LOOK.eon, { kind: 'eon' });
Object.assign(NPC_LOOK.arron, { kind: 'arron' });
Object.assign(NPC_LOOK.elyum, { kind: 'elyum' });

function drawChibi(c, x, y, face, o, t = 0) { NPCART.chibi(c, x, y, face, o, t); }
function drawTeus(c, x, y, t, o = {}) { NPCART.teus(c, x, y, t, o); }

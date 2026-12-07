'use strict';
// ===== 헬테 (데미우르고스 · 헤르메스) =====
// art.js 의 drawHelte 를 덮어쓴다 (나중에 로드되는 함수 선언이 우선).
// 발밑 중심 (x, y) · 오른쪽을 바라보는 좌표계 · 높이 약 76 (머리 중심 y=-58).
// st: { t, run, dash, glow, swing(0..1), alpha, flash, down }
const HELTE_ART = (function () {
  const OUT = 'rgba(28,31,51,.88)';
  const COAT = '#3f8f5a', COAT_S = '#27633f', COAT_H = '#6cc58a', TRIM = '#e6bf4e', TRIM_D = '#a98530';
  const SHIRT = '#f4efdf', SHIRT_S = '#d5cfb6', SKIN = '#ffe6d6', SKIN_S = '#f2c3ab';
  const HAIR = '#f4d76e', HAIR_S = '#cfa43a', HAIR_H = '#fff4b4';
  const BOOT = '#3b3b49', BOOT_S = '#262631';

  // 도형 하나: 바탕 → (클립 안) 음영 → 외곽선
  function part(c, build, fill, shade, lw = 1.4) {
    c.beginPath(); build(c); c.fillStyle = fill; c.fill();
    if (shade) { c.save(); c.beginPath(); build(c); c.clip(); shade(c); c.restore(); }
    c.beginPath(); build(c); c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  }
  // 굵은 선(팔 · 다리): 외곽선 → 본색
  function limb(c, x0, y0, x1, y1, w, col, shadeCol) {
    c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = w + 2.2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    if (shadeCol) { c.strokeStyle = shadeCol; c.lineWidth = w * .38; c.globalAlpha *= .7; c.beginPath(); c.moveTo(x0 - 1, y0 + 1); c.lineTo(x1 - 1, y1 + 1); c.stroke(); c.globalAlpha /= .7; }
  }

  // 쌍검의 한 자루: (ox, oy) 손 위치, ang 방향
  function blade(c, ox, oy, ang, glow, t) {
    c.save(); c.translate(ox, oy); c.rotate(ang);
    if (glow) { c.shadowColor = '#6dff9a'; c.shadowBlur = 16; }
    // 칼날 (가늘고 긴 레이피어)
    part(c, g => { g.moveTo(8, -2.1); g.lineTo(43, -.9); g.lineTo(49, 0); g.lineTo(43, .9); g.lineTo(8, 2.1); g.closePath(); },
      glow ? '#d8ffe6' : '#eef3f8', k => { k.fillStyle = glow ? 'rgba(90,200,140,.55)' : 'rgba(120,140,165,.5)'; k.fillRect(6, 0, 46, 3); }, 1.1);
    c.shadowBlur = 0;
    c.strokeStyle = glow ? '#ffffff' : 'rgba(255,255,255,.95)'; c.lineWidth = .9; c.beginPath(); c.moveTo(10, -.8); c.lineTo(44, -.2); c.stroke();
    if (glow) { // 칼날 기운
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(109,255,154,.45)'; c.lineWidth = 6; c.beginPath(); c.moveTo(9, 0); c.lineTo(50, 0); c.stroke(); c.restore();
    }
    // 날개 모양 가드 + 손잡이 + 폼멜
    part(c, g => { g.moveTo(5.5, -5.5); g.quadraticCurveTo(9, -3, 8.2, 0); g.quadraticCurveTo(9, 3, 5.5, 5.5); g.lineTo(6.5, 0); g.closePath(); }, TRIM, null, 1);
    part(c, g => { g.rect(-.5, -1.9, 6.4, 3.8); }, '#5a3b2a', k => { k.fillStyle = 'rgba(0,0,0,.28)'; k.fillRect(-1, .2, 8, 2); }, 1);
    c.fillStyle = TRIM; c.beginPath(); c.arc(-1.8, 0, 2, 0, 6.3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    c.restore();
  }

  function drawHelte(c, x, y, face, st) {
    st = st || {};
    if (st.flash) return drawFiltered(c, 'brightness(2.2)', x - 100, y - 130, 200, 170, g => drawHelte(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, run = !!st.run, dash = !!st.dash, down = !!st.down, glow = !!st.glow, sw = st.swing;
    const sp = dash ? 1 : run ? .55 : 0; // 속도감 (머리카락 · 외투 휘날림)
    c.save(); c.translate(x, y);
    if (st.alpha !== undefined) c.globalAlpha = st.alpha;
    c.scale(face, 1);
    c.rotate(dash ? .35 : run ? .09 : 0);
    const br = down ? 0 : Math.sin(t * 2.2);
    const bob = down ? 0 : run ? Math.abs(Math.sin(t * 18)) * 2.2 : br * .7;
    const flow = -(3 + sp * 15) + Math.sin(t * (6 + sp * 8)) * (2 + sp * 3); // 뒤로 휘날리는 정도
    const blink = !down && (t % 3.7) > 3.57;

    // ---------- 뒤쪽 외투 자락 (두 겹) ----------
    for (const [k, len, col] of [[1, 1, COAT_S], [.7, .8, '#2f7a4c']]) {
      part(c, g => {
        g.moveTo(-8, -30 - bob);
        g.quadraticCurveTo(-13 + flow * .5 * k, -16, -13 + flow * k * len, -5 + (dash ? -8 : 0) * k);
        g.lineTo(-4 + flow * .25 * k, -8 + (dash ? -3 : 0)); g.quadraticCurveTo(-2, -16, 3, -26 - bob); g.closePath();
      }, col, null, 1.2);
    }
    c.strokeStyle = TRIM; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-13 + flow, -5 + (dash ? -8 : 0)); c.lineTo(-4 + flow * .25, -8 + (dash ? -3 : 0)); c.stroke();

    // ---------- 뒤쪽 팔 + 뒷검 ----------
    const hBx = dash ? -6 : -4, hBy = -32 - bob;
    let aB = sw !== undefined ? 1.5 + (-1.0 - 1.5) * sw : dash ? 2.9 : 2.3;
    limb(c, -6, -41 - bob, hBx, hBy, 4.4, COAT_S);
    if (!down) blade(c, hBx, hBy, aB, glow, t);

    // ---------- 다리 · 장화 ----------
    const ph = Math.sin(t * 18), la = run ? ph * .7 : 0;
    const legs = [[-3, -1], [4, 1]];
    for (const [hx, s] of legs) {
      const dx = dash ? -s * 8 - 6 : Math.sin(la * s) * 8, lift = run ? Math.max(0, -Math.cos(la * s)) * 4 : 0;
      const fx = hx + dx, fy = -1.5 - lift - (dash && s > 0 ? 4 : 0);
      limb(c, hx, -17 - bob, fx, fy - 5, 4.8, '#2f3a35');
      // 장화 + 금색 컵
      part(c, g => { g.moveTo(fx - 3.4, fy - 8); g.lineTo(fx + 3.4, fy - 8); g.lineTo(fx + 3.8, fy - 1); g.quadraticCurveTo(fx + 9, fy - 1, fx + 8.5, fy + 1.6); g.lineTo(fx - 3.6, fy + 1.6); g.closePath(); },
        BOOT, k => { k.fillStyle = BOOT_S; k.fillRect(fx - 5, fy - 3, 16, 5); }, 1.2);
      c.fillStyle = TRIM; c.fillRect(fx - 3.6, fy - 9, 7.2, 2.6); c.strokeStyle = OUT; c.lineWidth = 1; c.strokeRect(fx - 3.6, fy - 9, 7.2, 2.6);
    }

    // ---------- 몸통 (외투) ----------
    const tw = sw !== undefined ? sw * 1.5 : 0; // 베기 때 상체가 살짝 앞으로
    part(c, g => {
      g.moveTo(-10 + tw * .5, -44 - bob); g.quadraticCurveTo(-12, -34, -9.5, -24 - bob * .5);
      g.quadraticCurveTo(-13, -15, -12.5, -9); g.lineTo(12.5, -9); g.quadraticCurveTo(13, -15, 9.5, -24 - bob * .5);
      g.quadraticCurveTo(12, -34, 10 + tw, -44 - bob); g.closePath();
    }, COAT, k => {
      k.fillStyle = COAT_S; k.beginPath(); k.ellipse(-11, -20, 12, 17, .2, 0, 6.3); k.fill();             // 등/아래쪽 음영
      k.fillStyle = 'rgba(108,197,138,.55)'; k.beginPath(); k.ellipse(5, -39 - bob, 8, 6, -.3, 0, 6.3); k.fill(); // 왼쪽 위 빛
    });
    // 안감(셔츠) V자 · 금색 단추 · 벨트
    part(c, g => { g.moveTo(-3.6, -44 - bob); g.lineTo(3.6, -44 - bob); g.lineTo(.4, -27 - bob * .5); g.closePath(); }, SHIRT, k => { k.fillStyle = SHIRT_S; k.fillRect(-4, -36, 4, 12); }, 1);
    c.strokeStyle = TRIM; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3.6, -44 - bob); c.lineTo(.4, -27 - bob * .5); c.lineTo(3.6, -44 - bob); c.stroke();
    part(c, g => { g.rect(-10.4, -27 - bob * .5, 20.8, 3.6); }, TRIM, k => { k.fillStyle = TRIM_D; k.fillRect(-11, -24, 22, 1.4); }, 1);
    // 날개 문양 버클
    c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(.4, -25.2 - bob * .5, 2.1, 0, 6.3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    // 외투 밑단 금테 · 주름
    c.strokeStyle = TRIM; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-12.5, -9.5); c.lineTo(12.5, -9.5); c.stroke();
    c.strokeStyle = 'rgba(20,50,35,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, -22); c.lineTo(-4.5, -10); c.moveTo(5, -22); c.lineTo(6, -10); c.stroke();
    // 높은 옷깃 + 어깨 견장(날개 깃털 핀)
    for (const s of [-1, 1]) {
      part(c, g => { g.moveTo(s * 2, -45 - bob); g.lineTo(s * 9, -46.5 - bob); g.lineTo(s * 8, -40 - bob); g.closePath(); }, s < 0 ? COAT_S : COAT, null, 1);
      c.strokeStyle = TRIM; c.lineWidth = 1; c.beginPath(); c.moveTo(s * 2.4, -44.6 - bob); c.lineTo(s * 8.4, -41 - bob); c.stroke();
    }
    part(c, g => { g.ellipse(9.5, -43 - bob, 4.2, 2.6, .3, 0, 6.3); }, TRIM, null, 1);
    c.fillStyle = '#fff6cf'; c.beginPath(); c.moveTo(8, -43 - bob); c.quadraticCurveTo(10, -47 - bob, 13, -45 - bob); c.quadraticCurveTo(11, -43 - bob, 8, -43 - bob); c.fill();

    // ---------- 앞쪽 팔 + 앞검 ----------
    const hFx = dash ? 4 : 7, hFy = -32 - bob;
    const aF = sw !== undefined ? -1.8 + (1.2 + 1.8) * sw : dash ? 2.6 : .9 + Math.sin(t * 2) * .05;
    limb(c, 7, -41 - bob, hFx, hFy, 4.6, COAT, COAT_S);
    c.fillStyle = TRIM; c.beginPath(); c.arc((7 + hFx) / 2 + .5, (-41 - bob + hFy) / 2 + 1, 2.4, 0, 6.3); c.fill(); // 소매 금 커프스
    if (!down) blade(c, hFx, hFy, aF, glow, t);
    c.fillStyle = SKIN; c.beginPath(); c.arc(hFx, hFy, 2.7, 0, 6.3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); // 손
    c.fillStyle = SKIN; c.beginPath(); c.arc(hBx, hBy, 2.5, 0, 6.3); c.fill(); c.stroke();

    // ---------- 머리 ----------
    const hy = -58 - bob * .8;
    c.save(); c.translate(0, hy); if (down) c.rotate(.22);
    const hf = flow * .9 + Math.sin(t * 2.4) * 1.2; // 머리카락 휘날림
    // 뒷머리 (어깨까지 내려오는 중단발, 끝이 휘날림)
    part(c, g => {
      g.moveTo(6, -13); g.quadraticCurveTo(-8, -20, -15.5, -8); g.quadraticCurveTo(-18 + hf * .5, 3, -17 + hf, 13 + (dash ? -3 : 0));
      g.lineTo(-10 + hf * .5, 9); g.lineTo(-9 + hf * .3, 14); g.lineTo(-3, 7); g.quadraticCurveTo(0, 2, 4, -4); g.closePath();
    }, HAIR_S, k => { k.fillStyle = 'rgba(120,80,20,.35)'; k.fillRect(-22, 4, 30, 14); }, 1.3);
    // 얼굴
    part(c, g => { g.ellipse(0, 0, 13, 12.6, 0, 0, 6.3); }, SKIN, k => { k.fillStyle = SKIN_S; k.beginPath(); k.ellipse(-8, 6, 11, 9, .3, 0, 6.3); k.fill(); }, 1.4);
    // 볼터치 · 귀
    c.fillStyle = 'rgba(255,130,120,.38)'; c.beginPath(); c.ellipse(8.4, 5.2, 3.2, 1.8, 0, 0, 6.3); c.fill();
    // 눈 (먼 쪽 · 가까운 쪽) — 에메랄드빛 큰 눈
    const eye = (ex, ey, rx, ry) => {
      if (blink) { c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ex - rx, ey + 1); c.quadraticCurveTo(ex, ey + 3.4, ex + rx, ey + 1); c.stroke(); return; }
      if (down) { c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ex - rx, ey); c.quadraticCurveTo(ex, ey + 2.6, ex + rx, ey); c.stroke(); return; }
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, rx + .6, ry + .6, 0, 0, 6.3); c.fill();
      c.save(); c.beginPath(); c.ellipse(ex, ey, rx + .6, ry + .6, 0, 0, 6.3); c.clip();
      const gr = c.createLinearGradient(0, ey - ry, 0, ey + ry); gr.addColorStop(0, '#1f7a52'); gr.addColorStop(.55, '#3fc08a'); gr.addColorStop(1, '#a4f0c8');
      c.fillStyle = gr; c.beginPath(); c.ellipse(ex + .5, ey + .3, rx, ry, 0, 0, 6.3); c.fill();
      c.fillStyle = '#10261f'; c.beginPath(); c.ellipse(ex + .8, ey + .2, rx * .5, ry * .62, 0, 0, 6.3); c.fill();
      c.restore();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - rx * .15, ey - ry * .38, rx * .36, 0, 6.3); c.fill(); c.beginPath(); c.arc(ex + rx * .35, ey + ry * .4, rx * .17, 0, 6.3); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.7; c.beginPath(); c.moveTo(ex - rx - .8, ey - .6); c.quadraticCurveTo(ex, ey - ry - 1.6, ex + rx + .9, ey - .9); c.stroke(); // 윗눈꺼풀
      c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex + rx + .8, ey - .9); c.lineTo(ex + rx + 2.6, ey - 2.2); c.stroke();  // 속눈썹 끝
    };
    eye(-3.6, 1.2, 2.5, 3.5); eye(6.4, 1.4, 3.1, 4.3);
    // 눈썹 (장난스럽게 한쪽이 올라감) · 입 (반쯤 웃는 입) · 코
    c.strokeStyle = HAIR_S; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-6.4, -5.2); c.lineTo(-1.4, -5.8); c.moveTo(4.2, -6.8); c.quadraticCurveTo(7.6, -8.6, 10.4, -6.4); c.stroke();
    c.strokeStyle = OUT; c.lineWidth = 1.3;
    if (down) { c.beginPath(); c.moveTo(3, 8.6); c.lineTo(8, 8.4); c.stroke(); }
    else { c.beginPath(); c.moveTo(2.8, 8.2); c.quadraticCurveTo(6.4, 10.6, 9.6, 7.4); c.stroke(); c.beginPath(); c.moveTo(9.6, 7.4); c.lineTo(10.6, 6.6); c.stroke(); }
    c.strokeStyle = 'rgba(190,120,100,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(1.6, 5); c.lineTo(2.4, 5.8); c.stroke();
    // 옆머리 · 앞머리 (덩어리 층)
    part(c, g => { g.moveTo(-10, -7); g.quadraticCurveTo(-13, 4, -12 + hf * .2, 14); g.lineTo(-7.6 + hf * .1, 4); g.quadraticCurveTo(-7, -2, -6, -8); g.closePath(); }, HAIR, k => { k.fillStyle = HAIR_S; k.fillRect(-14, 6, 8, 10); }, 1.2);
    part(c, g => {
      g.moveTo(-14, -3); g.quadraticCurveTo(-15, -17, -3, -18.5); g.quadraticCurveTo(10, -19, 14, -8);
      g.lineTo(12.5, -3.5); g.lineTo(8.5, -9.5); g.lineTo(5.6, -3.2); g.lineTo(2, -9.2); g.lineTo(-1.8, -2.8); g.lineTo(-5, -9); g.lineTo(-8.6, -3); g.lineTo(-10.4, -8.6); g.closePath();
    }, HAIR, k => { k.fillStyle = HAIR_S; k.beginPath(); k.ellipse(-8, -2, 9, 11, .2, 0, 6.3); k.fill(); }, 1.4);
    // 머리카락 하이라이트 띠
    c.strokeStyle = HAIR_H; c.lineWidth = 2.4; c.lineCap = 'round'; c.globalAlpha *= .9; c.beginPath(); c.arc(1, -5.5, 13.2, -2.55, -1.5); c.stroke();
    c.lineWidth = 1.4; c.beginPath(); c.arc(1, -5.5, 10.6, -2.1, -1.55); c.stroke(); c.globalAlpha /= .9;
    // 쓰러진 상태: 눈 위에 그림자
    if (down) { // 얼굴에 드리운 그림자 (눈가만 어둡게)
      c.save(); const sg = c.createLinearGradient(0, -7, 0, 6); sg.addColorStop(0, 'rgba(24,26,56,0)'); sg.addColorStop(.35, 'rgba(24,26,56,.5)'); sg.addColorStop(1, 'rgba(24,26,56,.12)');
      c.fillStyle = sg; c.beginPath(); c.ellipse(1.5, 0, 11, 7, 0, 0, 6.3); c.fill(); c.restore();
    }
    c.restore();

    // ---------- 쓰러진 상태: 바닥에 떨어진 검 ----------
    if (down) { blade(c, 12, -2, -.15, false, t); }

    c.restore(); c.filter = 'none'; c.globalAlpha = 1;
  }
  return drawHelte;
})();
function drawHelte(c, x, y, face, st) { return HELTE_ART(c, x, y, face, st); }

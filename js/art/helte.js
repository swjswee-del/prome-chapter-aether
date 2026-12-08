'use strict';
// ===== 헬테 (데미우르고스 · 헤르메스) =====
// art.js 의 drawHelte 를 덮어쓴다 (나중에 로드되는 함수 선언이 우선).
// 발밑 중심 (x, y) · 오른쪽을 바라보는 좌표계 · 높이 약 76 (머리 중심 y=-58).
// st: { t, run, dash, glow, swing(0..1), ready(칼을 뒤로 뺀 연격 예고), alpha, flash, down }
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
    const ready = !!st.ready && sw === undefined && !down;
    c.rotate(ready ? -.13 : dash ? .35 : run ? .09 : 0);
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
    let aB = sw !== undefined ? 1.5 + (-1.0 - 1.5) * sw : ready ? 3.45 : dash ? 2.9 : 2.3;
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
    const aF = sw !== undefined ? -1.8 + (1.2 + 1.8) * sw : ready ? -2.65 : dash ? 2.6 : .9 + Math.sin(t * 2) * .05;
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

// ===== 헬테 공격 연출 (짙은 남색 외곽선 + 3톤. 그림자 · 필터 없이 면과 선으로만) =====
const HE_INK = '#1c1f33';
function heLabel(c, text, x, y, col, size = 16) {
  c.save(); c.font = `900 ${size}px sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = HE_INK;
  c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y); c.restore();
}
function heChevron(c, x, y, d, s) { c.beginPath(); c.moveTo(x + d * s, y); c.lineTo(x - d * s * .5, y - s * .8); c.lineTo(x - d * s * .5, y + s * .8); c.closePath(); c.fill(); }
// 쌍검 연격 예고: 돌진이 휩쓸 바닥 띠가 차오르고, 방향이 고정되면 붉게 굳는다
function heSlashReach() { return 275; }
function drawHeSlashTele(c, x, gy, d, tl, t, a) {
  const end = clamp(x + d * heSlashReach(), a.x0, a.x1), len = Math.abs(end - x), k = tl.k, col = tl.locked ? '255,90,100' : '255,224,138';
  c.save();
  c.fillStyle = `rgba(${col},.16)`; c.fillRect(Math.min(x, end), gy - 70, len, 70);
  c.fillStyle = `rgba(${col},.34)`; c.fillRect(d > 0 ? x : x - len * k, gy - 70, len * k, 70);
  c.fillStyle = `rgba(${col},.95)`; c.fillRect(Math.min(x, end), gy - 4, len, 4); c.fillRect(end - 2, gy - 70, 4, 70);
  for (let i = 1; i <= 3; i++) heChevron(c, x + d * len * (i / 3.6 + (t * 1.6 % .1)), gy - 35, d, 12);
  c.restore();
  const flash = tl.locked && Math.sin(t * 40) > 0;
  heLabel(c, tl.n ? '!!' : '!', x, gy - 100, tl.locked ? (flash ? '#ffffff' : '#ff6a72') : '#ffe08a', 30);
}
// 베기 궤적 (초승달 3톤)
function drawHeSlashArc(c, x, feet, d, k, n) {
  c.save(); c.translate(x, feet - 36); c.scale(d, n % 2 ? -1 : 1); c.globalAlpha = 1 - k * .5;
  const a1 = -1.5 + 2.6 * Math.min(1, k * 1.4), a0 = Math.max(-1.7, a1 - 2.2);
  for (const [r, w, col] of [[54, 18, '#2f8a58'], [54, 11, '#7dffa8'], [57, 4, '#f4fff8']]) {
    c.beginPath(); c.arc(8, 0, r, a0, a1); c.arc(0, 0, r - w, a1, a0, true); c.closePath(); c.fillStyle = col; c.fill();
    if (w === 18) { c.strokeStyle = HE_INK; c.lineWidth = 1.6; c.stroke(); }
  }
  c.restore();
}
// 높은 칼바람: 바닥 틈 위로 길게 선 칼날. 상자 그대로가 판정이다
function drawHeHighBlade(c, x, y, w, h, d, t) {
  const by = y + h;
  c.fillStyle = '#2f8a58'; c.fillRect(x, y, w, h);
  c.fillStyle = '#7dffa8'; c.fillRect(d > 0 ? x + w * .35 : x, y, w * .65, h);
  c.fillStyle = '#f4fff8'; c.fillRect(d > 0 ? x + w - 5 : x, y, 5, h);
  c.strokeStyle = HE_INK; c.lineWidth = 2; c.strokeRect(x, y, w, h);
  c.fillStyle = 'rgba(28,31,51,.35)';
  for (let i = 0; i < 9; i++) c.fillRect(x + 3, by - 20 - ((i * 47 + t * 600) % (h - 24)), w - 10, 2);
  heLabel(c, '↓', x + w / 2, by - 12, '#ffffff', 18);
}
// 대시 후 칼바람 예고: 쏠 순서대로 낮은 선(점프) · 위를 막는 띠(엎드려)
function drawHeWaveTele(c, x0, x1, gy, d, tl, t) {
  const left = Math.min(x0, x1), len = Math.abs(x1 - x0);
  c.save(); c.lineWidth = 3; c.setLineDash([14, 10]);
  tl.lows.forEach((low, i) => {
    if (i < tl.n) return;
    const next = i === tl.n, y = low ? gy - 24 : gy - 38;
    if (!low) { c.fillStyle = `rgba(255,90,100,${next ? .16 : .07})`; c.fillRect(left, gy - 190, len, 152); }
    c.strokeStyle = low ? `rgba(125,255,168,${next ? .95 : .45})` : `rgba(255,120,130,${next ? .95 : .45})`; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    heLabel(c, `${i ? '②' : '①'} ${low ? '점프' : '엎드려(↓)'}`, x0 + d * (130 + i * 130), low ? gy - 30 : gy - 108, low ? '#c8ffd9' : '#ffb3b8', next ? 18 : 14);
  });
  c.restore();
}
// 두 뱀의 교차 파동 (처음 보여 준 디자인): 뱀 두 줄이 휘감긴 초승달 파동. 초록 = 점프, 보라 = 엎드려.
// 그림자 번짐 대신 겹친 반투명 초승달로 빛을 낸다. 보라는 초록 파동을 색상 회전한 색.
const HE_TWIN_Y = { hi: 84, lo: 22, len: 480 }; // 지면 위 높이(초승달 중심): 높은 쪽 · 낮은 쪽 / 안내 점선 길이
function heCrescent(c, R, r, off) { c.beginPath(); c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); c.arc(-off, 0, r, Math.PI / 2, -Math.PI / 2, true); c.closePath(); }
function drawHeTwinCrescent(c, cx, cy, d, t, green) {
  const col = green
    ? { halo: '125,255,168', dark: 'rgba(14,50,30,.85)', light: 'rgba(160,255,190,.95)', coil: ['#1d4430', '#fff7c2'] }
    : { halo: '255,192,255', dark: 'rgba(59,32,74,.85)', light: 'rgba(255,209,255,.95)', coil: ['#4f315d', '#c0ffff'] };
  c.save(); c.translate(cx, cy); c.scale(d, 1);
  c.fillStyle = `rgba(${col.halo},.1)`; heCrescent(c, 36, 24, 14); c.fill();
  c.fillStyle = `rgba(${col.halo},.16)`; heCrescent(c, 30, 22, 12); c.fill();
  c.fillStyle = col.dark; heCrescent(c, 24, 20, 10); c.fill();
  c.fillStyle = col.light; heCrescent(c, 19, 15, 8); c.fill();
  c.lineWidth = 2.4;
  for (const ph of [0, Math.PI]) {
    c.strokeStyle = ph ? col.coil[1] : col.coil[0]; c.beginPath();
    for (let i = 0; i <= 14; i++) { const k = i / 14, yy = (k - .5) * 40, xx = Math.sin(k * 7 + ph + t * 14) * 7; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.restore();
}
// 파동 한 갈래: 판정 상자는 옅게 비추고(실제 판정 = 이 상자), 중심에 초승달 파동 + 행동 라벨
function drawHeTwinWave(c, x, y, w, h, d, t, green, cy) {
  const [r, g, b] = green ? [125, 255, 168] : [200, 140, 255];
  c.save();
  c.fillStyle = `rgba(${r},${g},${b},.13)`; c.fillRect(x, y, w, h);
  c.strokeStyle = `rgba(${r},${g},${b},.55)`; c.lineWidth = 1.5; c.setLineDash([6, 5]); c.strokeRect(x, y, w, h);
  c.restore();
  drawHeTwinCrescent(c, x + w / 2, cy, d, t, green);
  heLabel(c, green ? '점프' : '엎드려', x + w / 2, cy - 30, green ? '#b9ffd0' : '#e2c4ff', 15);
}
// 교차 안내: 두 갈래의 길(높이가 도중에 뒤바뀐다) 점선 + 설명 띠. 발사 전(예고)과 파동이 날아가는 동안 계속 보인다
function drawHeTwinTele(c, x0, gy, d, greenFirst, k, t, a) {
  c.save(); c.setLineDash([10, 9]); c.lineWidth = 2.5;
  for (const green of [true, false]) {
    c.strokeStyle = green ? 'rgba(125,255,168,.5)' : 'rgba(200,140,255,.55)'; c.beginPath();
    for (let i = 0; i <= 30; i++) {
      const u = clamp(i / 30 * HE_TWIN_Y.len / 300, 0, 1), s = u * u * (3 - 2 * u), yy = green ? lerp(gy - HE_TWIN_Y.hi, gy - HE_TWIN_Y.lo, s) : lerp(gy - HE_TWIN_Y.lo, gy - HE_TWIN_Y.hi, s);
      i ? c.lineTo(x0 + d * HE_TWIN_Y.len * i / 30, yy) : c.moveTo(x0, yy);
    }
    c.stroke();
  }
  c.restore();
  const cx = x0 + d * 240, cy = gy - 176, s = '높이가 뒤바뀐다 — 초록 = 점프 / 보라 = 엎드려';
  c.save(); c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(s).width + 32;
  c.fillStyle = 'rgba(8,16,28,.86)'; c.fillRect(cx - w / 2, cy - 17, w, 34); c.strokeStyle = '#7dffa8'; c.lineWidth = 2; c.strokeRect(cx - w / 2, cy - 17, w, 34);
  c.fillStyle = '#eafff1'; c.fillText(s, cx, cy + 1); c.restore();
  heLabel(c, '① ' + (greenFirst ? '초록(빠름)' : '보라(빠름)'), x0 + d * 240, cy + 34, greenFirst ? '#b9ffd0' : '#e2c4ff', 15);
}
// 전령의 경주 깃발
function drawHeFlag(c, x, gy, col, shade, t, rise) {
  const y = gy - 112 * clamp(rise * 3, 0, 1), w = Math.sin(t * 8 + x) * 4;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = HE_INK; c.lineWidth = 7; c.beginPath(); c.moveTo(x, gy); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#d9c9a0'; c.lineWidth = 3; c.stroke();
  const flag = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 24, y + 2 + w, x + 48, y + 14 + w); c.lineTo(x, y + 30); c.closePath(); };
  flag(); c.fillStyle = col; c.fill();
  c.fillStyle = shade; c.beginPath(); c.moveTo(x, y + 17); c.quadraticCurveTo(x + 22, y + 19 + w, x + 48, y + 14 + w); c.lineTo(x, y + 30); c.closePath(); c.fill();
  flag(); c.strokeStyle = HE_INK; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = '#e9c46a'; c.beginPath(); c.arc(x, y - 3, 4.5, 0, 6.3); c.fill(); c.lineWidth = 1.5; c.stroke();
  c.restore();
}
// 경주 전체: 깃발 3곳 + 목표 표시 + 헬테의 남은 시간 막대 + 점수
function drawHeRace(c, b) {
  const rc = b.race, gy = b.groundY, t = b.t, live = b.state === 'raceSet' || b.state === 'raceRun';
  rc.flags.forEach((x, i) => {
    const r = rc.res[i], target = live && i === rc.target;
    const [col, shade] = target ? ['#ffd34d', '#d79a1e'] : r === 'p' ? ['#ff6f9f', '#c4406e'] : r === 'b' ? ['#5ee88a', '#2f9a58'] : ['#a9b4cc', '#76819c'];
    if (target) {
      c.save(); c.fillStyle = `rgba(255,211,77,${.16 + .1 * Math.sin(t * 12)})`; c.fillRect(x - 26, gy - 120, 52, 120);
      c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, gy - 3, 40 + Math.sin(t * 12) * 5, 9, 0, 0, 6.3); c.stroke();
      c.setLineDash([10, 10]); c.lineDashOffset = -t * 80; c.strokeStyle = 'rgba(125,255,168,.7)'; c.beginPath(); c.moveTo(b.cx, gy - 30); c.lineTo(x, gy - 30); c.stroke(); c.restore();
    }
    drawHeFlag(c, x, gy, col, shade, t, rc.rise);
    if (target) { // 헬테 도착까지 남은 시간
      const left = clamp(1 - rc.t / rc.T, 0, 1);
      c.fillStyle = HE_INK; c.fillRect(x - 42, gy - 142, 84, 11); c.fillStyle = left < .3 ? '#ff6a72' : '#7dffa8'; c.fillRect(x - 40, gy - 140, 80 * left, 7);
      heLabel(c, '먼저 닿아라!', x, gy - 150, '#ffe08a', 17);
    } else if (r) heLabel(c, r === 'p' ? '프로메' : '헬테', x, gy - 122, r === 'p' ? '#ff9dbd' : '#b9ffd0', 14);
  });
  const p = World.player, q = live && rc.flags[rc.target];
  if (p && live) { // 목표가 화면 밖이어도 방향을 알 수 있게
    const d = q > p.cx ? 1 : -1;
    if (Math.abs(q - p.cx) > 200) { c.fillStyle = '#ffd34d'; for (let i = 0; i < 2; i++) heChevron(c, p.cx + d * (44 + i * 18 + (t * 40 % 8)), p.y + 20, d, 9); }
  }
}
// 기절 별 + 남은 딜 창
function drawHeDaze(c, x, y, t, left) {
  for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.09; heLabel(c, '★', x + Math.cos(a) * 28, y + Math.sin(a) * 9, '#ffe35a', 20); }
  c.fillStyle = HE_INK; c.fillRect(x - 42, y - 30, 84, 11); c.fillStyle = '#ffe35a'; c.fillRect(x - 40, y - 28, 80 * clamp(left, 0, 1), 7);
  heLabel(c, '딜 창!', x, y - 36, '#ffe08a', 17);
}
// 빨라진 헬테: 뒤로 흐르는 바람 줄
function drawHeHaste(c, x, feet, face, t, n) {
  c.save(); c.strokeStyle = 'rgba(125,255,168,.85)'; c.lineWidth = 2.5; c.lineCap = 'round';
  for (let i = 0; i < 2 + n * 2; i++) { const y = feet - 12 - (i * 17) % 62, o = (t * 130 + i * 23) % 34; c.beginPath(); c.moveTo(x - face * (20 + o), y); c.lineTo(x - face * (36 + o), y); c.stroke(); }
  c.restore();
  heLabel(c, '속도 ↑' + (n > 1 ? ' ×' + n : ''), x, feet - 96, '#9dffb8', 14);
}

// 연타 회피 게이지: 경직 밖에서 맞을 때마다 한 칸 차오르고 6칸이 차면 헬테가 사라진다. v[i] = 칸 채움(0~1), pop[i] = 막 찬 칸의 튀는 시간
function drawHeEvadeGauge(c, x, y, v, pop, n, full, t) {
  const cw = 13, ch = 8, gap = 3, w = 6 * cw + 5 * gap, x0 = x - w / 2, flash = full && Math.sin(t * 44) > 0;
  c.save();
  c.fillStyle = HE_INK; c.fillRect(x0 - 3, y - 3, w + 6, ch + 6);
  for (let i = 0; i < 6; i++) {
    const cx = x0 + i * (cw + gap), a = clamp(v[i], 0, 1), hot = i >= 4, last = i === 5;
    c.fillStyle = '#39405f'; c.fillRect(cx, y, cw, ch); // 빈 칸
    if (a <= 0) continue;
    const pp = pop[i] > 0 ? 1 + pop[i] * 1.6 : 1, h2 = ch * pp, y2 = y + ch - h2;
    const [dk, mid, lt] = flash ? ['#cfd6ee', '#ffffff', '#ffffff'] : last ? ['#b8323d', '#ff6a72', '#ffd1d4'] : hot ? ['#b78a26', '#ffd34d', '#fff1b0'] : ['#2f8a58', '#7dffa8', '#f4fff8'];
    c.globalAlpha = a; c.fillStyle = dk; c.fillRect(cx, y2, cw, h2); c.fillStyle = mid; c.fillRect(cx, y2, cw - 2, h2 - 2); c.fillStyle = lt; c.fillRect(cx, y2, cw - 2, 2); c.globalAlpha = 1;
  }
  c.restore();
  heLabel(c, full ? '연타 한계!' : '연타 ' + n + '/6', x, y - 6, full ? '#ff9aa0' : '#c8ffd9', 12);
}
// 귀환 쌍날 예고: 날아가는 길(바닥 위 낮은 줄)과 돌아서는 지점. 방향이 굳으면(locked) 붉게 바뀐다
function drawHeReturnTele(c, x0, turn, gy, d, tl, t) {
  const col = tl.locked ? '255,90,100' : '255,224,138', y = gy - 25, len = Math.abs(turn - x0), k = tl.k;
  c.save();
  c.fillStyle = `rgba(${col},.12)`; c.fillRect(Math.min(x0, turn), y - 13, len, 26);
  c.fillStyle = `rgba(${col},.3)`; c.fillRect(d > 0 ? x0 : x0 - len * k, y - 13, len * k, 26);
  c.strokeStyle = `rgba(${col},.95)`; c.lineWidth = 3; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(x0, y); c.lineTo(turn, y); c.stroke(); c.setLineDash([]);
  c.fillStyle = `rgba(${col},.95)`; c.lineWidth = 2;
  for (let i = 1; i <= 3; i++) heChevron(c, x0 + d * len * (i / 3.6 + (t * 1.6 % .1)), y, d, 10);
  c.strokeStyle = HE_INK; c.lineWidth = 5; c.beginPath(); c.moveTo(turn - 10, y - 12); c.lineTo(turn + 10, y + 12); c.moveTo(turn + 10, y - 12); c.lineTo(turn - 10, y + 12); c.stroke();
  c.strokeStyle = `rgba(${col},1)`; c.lineWidth = 2.5; c.stroke(); // 돌아서는 지점 ×
  c.beginPath(); c.moveTo(turn - d * 22, y - 22); c.quadraticCurveTo(turn - d * 52, y - 22, turn - d * 52, y - 4); c.stroke(); // 돌아오는 화살표
  c.fillStyle = `rgba(${col},1)`; c.beginPath(); c.moveTo(turn - d * 52, y + 6); c.lineTo(turn - d * 59, y - 6); c.lineTo(turn - d * 45, y - 6); c.closePath(); c.fill();
  c.restore();
  const flash = tl.locked && Math.sin(t * 40) > 0;
  const px = tl.px == null ? x0 + d * Math.min(len * .5, 260) : clamp(tl.px, Math.min(x0, turn) + 60, Math.max(x0, turn) - 60); // 플레이어 머리 위에 '점프!'
  heLabel(c, '점프!', px, gy - 104 - (Math.sin(t * 10) > 0 ? 2 : 0), tl.locked ? (flash ? '#ffffff' : '#ff9aa0') : '#ffe08a', 22);
  heLabel(c, '갔다가 돌아온다 — 한 번 더 점프', x0 + d * Math.min(len * .5, 300), gy - 54, '#ffe08a', 14);
}
// 귀환 쌍날: 엇갈린 두 칼날이 돈다 (짙은 남색 외곽선 + 3톤)
function drawHeReturnBlade(c, cx, cy, d, t, back) {
  c.save(); c.translate(cx, cy); c.rotate(t * 22 * d);
  for (const ang of [0, Math.PI / 2]) {
    c.save(); c.rotate(ang);
    c.fillStyle = back ? '#2a8a8a' : '#2f8a58'; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, -11, 26, 0); c.quadraticCurveTo(0, 6, -26, 0); c.closePath(); c.fill();
    c.fillStyle = back ? '#7de8ff' : '#7dffa8'; c.beginPath(); c.moveTo(-24, -1); c.quadraticCurveTo(0, -9, 24, -1); c.quadraticCurveTo(0, -3, -24, -1); c.closePath(); c.fill();
    c.fillStyle = '#f4fff8'; c.fillRect(-14, -4.6, 22, 2);
    c.strokeStyle = HE_INK; c.lineWidth = 2; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, -11, 26, 0); c.quadraticCurveTo(0, 6, -26, 0); c.closePath(); c.stroke();
    c.restore();
  }
  c.fillStyle = '#e9c46a'; c.strokeStyle = HE_INK; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 5, 0, 6.3); c.fill(); c.stroke();
  c.restore();
}

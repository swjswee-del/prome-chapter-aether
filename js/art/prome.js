'use strict';
// ===== 프로메 (플레이어) 그래픽 · 공격 모션 =====
// art.js 의 같은 이름 함수(drawProme / drawNartexGun / drawMuzzle / drawOpenCanopy / drawArmAndNartex)를 덮어쓴다.
// 좌표 기준: (x, y) = 발밑 중앙, +x = 바라보는 방향(face 로 뒤집음). 스타일: 치비 비율 · 어두운 남색 외곽선 · 3톤 셀 셰이딩.

const _PRC = {
  OL: 'rgba(28,31,51,.9)',
  skin: '#ffe6d6', skinS: '#f1bfa9', skinH: '#fff5ee',
  hair: '#ec6b78', hairM: '#d9525f', hairD: '#b4434f', hairH: '#ffa3a9',
  blouse: '#f7f3ea', blouseS: '#d3cdc0', blouseH: '#ffffff',
  skirt: '#7f4c35', skirtS: '#5b3525', skirtH: '#a26948', trim: '#e9c46a',
  stock: '#2d2635', stockH: '#4a4056',
  boot: '#5a3a2d', bootS: '#3b251d', bootH: '#80574a',
  ribbon: '#d24a5c', ribbonS: '#a3303f', ribbonH: '#ff8a98',
  teal: '#2f6a75', tealL: '#58b0b9', tealS: '#1f4a54', steel: '#9aa5b3', steelS: '#6c7685', leather: '#7a4528', leatherS: '#52301c',
  cyan: '#5ff3ff',
};
const _D2R = Math.PI / 180;
const _prSS = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
// 키프레임 보간: K = [[p, v1, v2, ...], ...]
function _prKF(p, K) {
  if (p <= K[0][0]) return K[0].slice(1);
  for (let i = 1; i < K.length; i++) {
    if (p <= K[i][0]) { const a = K[i - 1], b = K[i], k = _prSS((p - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k); }
  }
  return K[K.length - 1].slice(1);
}
// 2관절 IK: 힙(hx,hy) → 발(fx,fy). bend=-1: 무릎이 앞(+x), bend=+1: 팔꿈치가 뒤/아래
function _prIK(hx, hy, fx, fy, l1, l2, bend) {
  let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1e-3;
  const md = l1 + l2 - .05;
  if (d > md) { fx = hx + dx / d * md; fy = hy + dy / d * md; dx = fx - hx; dy = fy - hy; d = md; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = hx + dx / d * a, my = hy + dy / d * a;
  return { kx: mx + (-dy / d) * bend * h, ky: my + (dx / d) * bend * h, fx, fy };
}
// 외곽선 포함 굵은 선 (여러 점)
function _prLine(c, pts, w, col) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = _PRC.OL; c.lineWidth = w + 2.2; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
}
function _prFillOL(c, fill, lw = 1.4) { c.fillStyle = fill; c.fill(); c.strokeStyle = _PRC.OL; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }

// ================== 나르텍스 (우산 디자인의 총) ==================
// 원점 = 손잡이를 쥔 손, +x 방향이 총구. o: {len, flash, charge, scope, t}
function drawNartexGun(c, o = {}) {
  const C = _PRC, len = o.len || 56, t = o.t || 0;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // J자 가죽 손잡이 (뒤쪽으로 갈고리)
  c.strokeStyle = C.OL; c.lineWidth = 6.4; c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, 0); c.arc(-3, 6, 6, -Math.PI / 2, Math.PI * .62, true); c.stroke();
  c.strokeStyle = C.leather; c.lineWidth = 4.2; c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, 0); c.arc(-3, 6, 6, -Math.PI / 2, Math.PI * .62, true); c.stroke();
  c.strokeStyle = C.leatherS; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-1 - i * 1.8, -1.6); c.lineTo(-1.8 - i * 1.8, 1.6); } c.stroke();
  // 방아쇠울 + 방아쇠
  c.strokeStyle = C.OL; c.lineWidth = 2.6; c.beginPath(); c.arc(9, 3.5, 4.2, 0, Math.PI); c.stroke();
  c.strokeStyle = C.trim; c.lineWidth = 1.2; c.beginPath(); c.arc(9, 3.5, 4.2, 0, Math.PI); c.stroke();
  c.fillStyle = '#2b2b30'; c.fillRect(8.4, 1, 1.8, 4);
  // 기관부 (펄스스톤 약실)
  rrect(c, 3, -5, 17, 10, 2.5); _prFillOL(c, C.steelS);
  c.fillStyle = C.steel; rrect(c, 3.8, -4.4, 15.4, 4, 2); c.fill();
  const glow = (o.charge ? 1 : .55) + Math.sin(t * 8) * .12;
  c.fillStyle = C.cyan; c.shadowColor = C.cyan; c.shadowBlur = 5 + 7 * glow; c.globalAlpha *= .9; rrect(c, 8, -2.2, 8, 3.6, 1.6); c.fill(); c.globalAlpha /= .9; c.shadowBlur = 0;
  c.fillStyle = C.trim; c.fillRect(3, -5, 2.2, 10); c.fillRect(17.8, -5, 2.2, 10);
  // 접힌 우산 천 (청록, 나선 주름)
  const x0 = 20, x1 = len - 13;
  c.beginPath(); c.moveTo(x0, -5.2); c.quadraticCurveTo((x0 + x1) / 2, -7.6, x1, -2.6); c.lineTo(x1, 2.6); c.quadraticCurveTo((x0 + x1) / 2, 7.6, x0, 5.2); c.closePath();
  _prFillOL(c, C.teal);
  c.fillStyle = C.tealL; c.beginPath(); c.moveTo(x0 + 1, -4.6); c.quadraticCurveTo((x0 + x1) / 2, -6.8, x1 - 1, -2.2); c.lineTo(x1 - 1, -.6); c.quadraticCurveTo((x0 + x1) / 2, -2.6, x0 + 1, -1.4); c.closePath(); c.fill();
  c.strokeStyle = C.tealS; c.lineWidth = 1; c.beginPath(); const n = Math.max(3, Math.floor((x1 - x0) / 5));
  for (let i = 1; i < n; i++) { const xx = x0 + (x1 - x0) * i / n; c.moveTo(xx - 1.5, -5.6 + i * .25); c.lineTo(xx + 1.5, 5.6 - i * .25); } c.stroke();
  c.fillStyle = C.trim; for (const k of [.34, .66]) { const xx = x0 + (x1 - x0) * k; c.fillRect(xx - .8, -5.6, 1.6, 11.2); }
  // 총신 (우산 꼭지) + 총구 링
  rrect(c, x1 - 1, -2.6, 13, 5.2, 1.6); _prFillOL(c, C.steel);
  c.fillStyle = C.steelS; c.fillRect(x1 - 1, .4, 13, 2.2);
  c.fillStyle = C.trim; c.fillRect(x1 + 3, -3, 1.8, 6);
  rrect(c, len - 2.5, -3.4, 4.6, 6.8, 1.6); _prFillOL(c, '#2b2f36');
  if (o.scope) { rrect(c, 22, -11, 14, 5, 2); _prFillOL(c, '#2b2f36'); c.fillStyle = '#7ffcff'; c.shadowColor = '#7ffcff'; c.shadowBlur = 8; ell(c, 35.5, -8.5, 1.8, 1.8); c.fill(); c.shadowBlur = 0; c.fillStyle = C.steel; c.fillRect(26, -6.2, 2, 1.8); c.fillRect(31, -6.2, 2, 1.8); }
  if (o.flash) drawMuzzle(c, len + 2, 0, o.flash);
  c.restore();
}
// 총구 섬광 (k: 1→0)
function drawMuzzle(c, x, y, k) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
  c.shadowColor = '#5ff3ff'; c.shadowBlur = 22;
  c.fillStyle = `rgba(150,255,255,${.9 * k})`;
  const L = 26 * k + 6;
  c.beginPath(); c.moveTo(0, -3.4); c.lineTo(L * .55, -8 * k - 2); c.lineTo(L * .5, -1.4); c.lineTo(L, 0); c.lineTo(L * .5, 1.4); c.lineTo(L * .55, 8 * k + 2); c.lineTo(0, 3.4); c.closePath(); c.fill();
  c.fillStyle = `rgba(255,255,255,${k})`; ell(c, 3, 0, 5.5 * k + 1, 5 * k + 1); c.fill();
  c.strokeStyle = `rgba(190,255,255,${.7 * k})`; c.lineWidth = 1.3;
  for (const a of [-.9, -.45, .45, .9]) { c.beginPath(); c.moveTo(3, 0); c.lineTo(3 + Math.cos(a) * (10 + 12 * k), Math.sin(a) * (10 + 12 * k)); c.stroke(); }
  c.restore();
}
// 펼친 나르텍스 (활공): 캐노피의 아래 가장자리가 y=0, 꼭대기는 위쪽(-y)
function drawOpenCanopy(c, o = {}) {
  const C = _PRC, t = o.t || 0, W = 36, Hh = 30;
  c.save(); c.lineJoin = 'round';
  // 살대 (뒤쪽 안쪽 면)
  c.fillStyle = C.tealS; c.beginPath(); c.moveTo(-W, 0); c.quadraticCurveTo(0, 5, W, 0); c.quadraticCurveTo(0, -3, -W, 0); c.fill();
  // 돔 (스캘럽 가장자리)
  c.beginPath(); c.moveTo(-W, 0); c.quadraticCurveTo(-W * .55, -Hh * 1.05, 0, -Hh); c.quadraticCurveTo(W * .55, -Hh * 1.05, W, 0);
  const n = 6; for (let i = 0; i < n; i++) { const x0 = W - i * (2 * W / n), x1 = W - (i + 1) * (2 * W / n); c.quadraticCurveTo((x0 + x1) / 2, 6 + Math.sin(t * 6 + i) * 1.2, x1, 0); }
  c.closePath(); _prFillOL(c, C.teal, 1.6);
  // 패널 (밝은 청록 / 어두운 청록 교대) + 살대 라인
  c.save(); c.clip();
  for (let i = 0; i < n; i++) {
    const xa = -W + i * (2 * W / n), xb = xa + 2 * W / n;
    c.fillStyle = i % 2 ? C.tealS : C.tealL; c.globalAlpha = i % 2 ? .55 : .8;
    c.beginPath(); c.moveTo(0, -Hh); c.lineTo(xa, 4); c.lineTo(xb, 4); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(-W * .5, -Hh * .35); c.quadraticCurveTo(-W * .25, -Hh * .8, -W * .05, -Hh * .9); c.quadraticCurveTo(-W * .3, -Hh * .6, -W * .5, -Hh * .35); c.fill();
  c.restore();
  c.strokeStyle = C.trim; c.lineWidth = 1.1; c.beginPath();
  for (let i = 0; i <= n; i++) { const xa = -W + i * (2 * W / n); c.moveTo(0, -Hh); c.lineTo(xa, 0); } c.stroke();
  // 꼭지
  c.fillStyle = C.steel; rrect(c, -1.8, -Hh - 7, 3.6, 8, 1.5); _prFillOL(c, C.steel, 1.2);
  c.fillStyle = C.trim; c.fillRect(-2.6, -Hh - 2, 5.2, 1.8);
  c.restore();
}
// (옛 이름 호환) 사용되지 않지만 art.js 의 선언을 가려 둔다
function drawArmAndNartex() { }

// ================== 몸 부위 ==================
// 팔: 어깨 → 팔꿈치 → 손. 소매(흰색) + 팔뚝(피부) + 손
function _prArm(c, sx, sy, hx, hy, far) {
  const C = _PRC, ik = _prIK(sx, sy, hx, hy, 6.2, 6.4, 1);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = C.OL; c.lineWidth = 6.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ik.kx, ik.ky); c.lineTo(ik.fx, ik.fy); c.stroke();
  c.strokeStyle = far ? C.blouseS : C.blouse; c.lineWidth = 4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ik.kx, ik.ky); c.stroke();
  c.strokeStyle = far ? C.skinS : C.skin; c.lineWidth = 3.2; c.beginPath(); c.moveTo(ik.kx, ik.ky); c.lineTo(ik.fx, ik.fy); c.stroke();
  // 소매 커프 + 손
  c.strokeStyle = C.trim; c.lineWidth = 1.2; c.beginPath(); const ang = Math.atan2(ik.fy - ik.ky, ik.fx - ik.kx), cx = ik.kx + Math.cos(ang) * 2.2, cy = ik.ky + Math.sin(ang) * 2.2;
  c.moveTo(cx - Math.sin(ang) * 2.3, cy + Math.cos(ang) * 2.3); c.lineTo(cx + Math.sin(ang) * 2.3, cy - Math.cos(ang) * 2.3); c.stroke();
  ell(c, ik.fx, ik.fy, 2.6, 2.6); _prFillOL(c, far ? C.skinS : C.skin, 1.1);
  c.restore();
}
// 다리: 스타킹 + 부츠 (발 방향 toe: 앞끝이 올라가는 정도)
function _prLeg(c, hx, hy, fx, fy, toe, boots, far, t) {
  const C = _PRC, ik = _prIK(hx, hy, fx, fy - 3.4, 8.2, 8.2, -1);
  c.save();
  _prLine(c, [[hx, hy], [ik.kx, ik.ky], [ik.fx, ik.fy]], 4.6, far ? '#241e2b' : C.stock);
  // 부츠: 정강이 → 발
  c.translate(fx, fy); c.rotate(-toe);
  c.beginPath(); c.moveTo(-3.4, -8.6); c.lineTo(3.2, -8.6); c.lineTo(3.4, -3.4); c.quadraticCurveTo(9.4, -3.4, 10, -.4); c.lineTo(10, 0); c.lineTo(-4.4, 0); c.quadraticCurveTo(-5, -4, -3.4, -8.6); c.closePath();
  _prFillOL(c, far ? C.bootS : C.boot, 1.3);
  c.fillStyle = far ? '#2d1c15' : C.bootS; c.fillRect(-4.4, -1.4, 14.4, 1.4);        // 밑창
  c.fillStyle = C.trim; c.fillRect(-3.5, -8.7, 6.9, 1.8);                              // 금색 커프
  c.fillStyle = far ? C.bootS : C.bootH; c.globalAlpha = .6; c.fillRect(-2.2, -6.6, 1.6, 4); c.globalAlpha = 1; // 하이라이트
  if (boots) { // 업그레이드한 부츠: 청록 룬 라인
    c.fillStyle = C.cyan; c.shadowColor = C.cyan; c.shadowBlur = 6; c.fillRect(-2.6, -5.2, 5.6, 1.4); c.fillRect(1, -3, 7, 1); c.shadowBlur = 0;
  }
  c.restore();
}
// 치마: 허리(waistY) → 밑단. flare 0..1, sway(뒤로 휘날림), lift(밑단 들림)
function _prSkirt(c, waistY, flare, sway, lift, t) {
  const C = _PRC, hw = 8.6 + 5.6 * flare, hemY = -12.8 - lift * 7;
  c.save(); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-8.2, waistY); c.lineTo(8.2, waistY);
  const pts = []; const n = 5;
  for (let i = 0; i <= n; i++) { const k = i / n, x = hw - k * 2 * hw + sway * (1 - k * .15) * .6, y = hemY + (i % 2 ? 2.6 : 0) + Math.sin(t * 5 + i) * .4 * flare - (k > .5 ? lift * 1.2 : 0); pts.push([x, y]); }
  c.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.quadraticCurveTo((pts[i - 1][0] + pts[i][0]) / 2, Math.max(pts[i - 1][1], pts[i][1]) + 1.5, pts[i][0], pts[i][1]);
  c.closePath(); _prFillOL(c, C.skirt);
  // 음영: 뒤쪽(왼쪽)과 아래쪽
  c.save(); c.clip();
  c.fillStyle = C.skirtS; c.globalAlpha = .75; c.beginPath(); c.moveTo(-8.2, waistY); c.lineTo(-1, waistY); c.lineTo(-hw * .25 + sway * .5, hemY + 6); c.lineTo(-hw - 2, hemY + 6); c.closePath(); c.fill();
  c.globalAlpha = 1; c.fillStyle = C.skirtH; c.globalAlpha = .55; c.beginPath(); c.moveTo(3, waistY); c.lineTo(8.2, waistY); c.lineTo(hw * .9 + sway * .5, hemY + 4); c.lineTo(hw * .35, hemY + 4); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = C.skirtS; c.lineWidth = 1; c.beginPath(); for (const k of [.25, .5, .75]) { c.moveTo(-8 + 16 * k, waistY + 1); c.lineTo(hw - k * 2 * hw + sway * .5, hemY + 2); } c.stroke();
  // 금색 밑단 라인
  c.strokeStyle = C.trim; c.lineWidth = 1.4; c.beginPath(); c.moveTo(pts[0][0], pts[0][1] - 2.4); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1] - 2.4); c.stroke();
  c.restore();
  // 속치마 레이스 (밑단이 많이 벌어질 때)
  if (flare > .5) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(pts[1][0], pts[1][1] + 2); for (let i = 2; i < pts.length - 1; i++) c.lineTo(pts[i][0], pts[i][1] + 2.4); c.stroke(); }
  c.restore();
}
// 블라우스 상체 (상체 좌표계, 허리 -28)
function _prTorso(c, twist, breath, t) {
  const C = _PRC, tw = 1 - .22 * twist;
  c.save(); c.translate(0, -33); c.scale(tw, 1); c.translate(0, 33);
  c.beginPath(); c.moveTo(-7, -28); c.quadraticCurveTo(-8.4, -33, -6.6, -38.6 - breath); c.quadraticCurveTo(0, -40.6 - breath, 6.8, -38.4 - breath); c.quadraticCurveTo(8.6, -33, 7.4, -28); c.closePath();
  _prFillOL(c, C.blouse);
  c.save(); c.clip();
  c.fillStyle = C.blouseS; c.globalAlpha = .8; c.fillRect(-9, -41, 7, 14);           // 뒤쪽 음영
  c.globalAlpha = 1; c.fillStyle = C.blouseH; c.globalAlpha = .9; c.fillRect(2.8, -39.5, 3.2, 8); c.globalAlpha = 1;   // 앞쪽 하이라이트
  c.restore();
  // 코르셋 벨트 + 금 버클
  c.fillStyle = C.leather; c.fillRect(-7.4, -30.2, 15, 3); c.strokeStyle = C.OL; c.lineWidth = 1; c.strokeRect(-7.4, -30.2, 15, 3);
  c.fillStyle = C.trim; c.fillRect(1.5, -30.6, 3.2, 3.8);
  // 칼라 + 리본
  c.beginPath(); c.moveTo(-5, -38.4 - breath); c.lineTo(0, -35.2 - breath); c.lineTo(6.2, -38.2 - breath); c.lineTo(3.6, -39.6 - breath); c.lineTo(-3.4, -39.8 - breath); c.closePath(); _prFillOL(c, C.blouseH, 1.1);
  const rx = 1.6, ry = -36.2 - breath, fl = Math.sin(t * 3) * .8;
  c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 5.4, ry - 2.2 + fl * .3); c.lineTo(rx - 5, ry + 3 + fl); c.closePath(); _prFillOL(c, C.ribbon, 1.1);
  c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + 5.2, ry - 2); c.lineTo(rx + 4.8, ry + 3 - fl * .5); c.closePath(); _prFillOL(c, C.ribbon, 1.1);
  ell(c, rx, ry, 1.5, 1.7); _prFillOL(c, C.ribbonS, 1);
  c.beginPath(); c.moveTo(rx - .6, ry + 1.4); c.lineTo(rx - 2.4, ry + 7.4 + fl * .5); c.lineTo(rx + .6, ry + 6.2); c.closePath(); _prFillOL(c, C.ribbon, 1);
  c.restore();
}

// ================== 머리 ==================
function _prBackHair(c, hx, hy, hs, hv, t) {
  const C = _PRC, w1 = Math.sin(t * 3.1) * 1.4, w2 = Math.sin(t * 3.7 + 1.3) * 1.6;
  c.save(); c.lineJoin = 'round';
  // 큰 덩어리
  c.beginPath(); c.moveTo(hx - 3, hy - 13);
  c.bezierCurveTo(hx - 17, hy - 12, hx - 19, hy + 2, hx - 17 - hs * .25, hy + 14);
  c.bezierCurveTo(hx - 17 - hs * .6, hy + 26 + hv * .5, hx - 16 - hs * .9, hy + 36 + hv * .8, hx - 14 - hs + w1, hy + 41 + hv);
  c.lineTo(hx - 10 - hs * .8, hy + 33 + hv * .85);
  c.lineTo(hx - 8.4 - hs * .8 + w2, hy + 42 + hv);
  c.lineTo(hx - 3.6 - hs * .6, hy + 31 + hv * .8);
  c.lineTo(hx + 1 - hs * .4 + w1 * .5, hy + 38 + hv * .9);
  c.bezierCurveTo(hx + 3, hy + 28, hx + 5, hy + 16, hx + 5, hy + 4);
  c.closePath(); _prFillOL(c, C.hairD, 1.5);
  // 중간 톤 덩어리 (앞쪽)
  c.beginPath(); c.moveTo(hx - 2, hy - 8);
  c.bezierCurveTo(hx - 12, hy - 6, hx - 14, hy + 8, hx - 12 - hs * .3, hy + 16);
  c.bezierCurveTo(hx - 12 - hs * .6, hy + 26 + hv * .5, hx - 11 - hs * .8, hy + 32 + hv * .8, hx - 10 - hs * .85, hy + 33 + hv * .85);
  c.lineTo(hx - 3.6 - hs * .6, hy + 31 + hv * .8); c.bezierCurveTo(hx, hy + 22, hx + 2, hy + 12, hx + 2, hy + 2); c.closePath();
  c.fillStyle = C.hairM; c.fill();
  // 하이라이트 띠
  c.strokeStyle = C.hairH; c.globalAlpha = .75; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx - 10, hy - 4); c.bezierCurveTo(hx - 14, hy + 6, hx - 14 - hs * .3, hy + 16, hx - 12.5 - hs * .6, hy + 24 + hv * .4); c.stroke();
  c.globalAlpha = 1;
  c.restore();
}
function _prEye(c, x, y, rx, ry, mode, flipOuter) {
  const C = _PRC;
  c.save(); c.lineCap = 'round';
  if (mode === 'blink' || mode === 'closed') {
    c.strokeStyle = C.OL; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - rx, y + ry * .3); c.quadraticCurveTo(x, y + ry * (mode === 'closed' ? 1.0 : .55), x + rx, y + ry * .3); c.stroke();
    c.restore(); return;
  }
  if (mode === 'ouch') {
    c.strokeStyle = C.OL; c.lineWidth = 1.9; c.beginPath(); c.moveTo(x - rx, y - ry * .55); c.lineTo(x + rx * .8, y); c.lineTo(x - rx, y + ry * .55); c.stroke();
    c.restore(); return;
  }
  const hh = mode === 'focus' ? ry * .62 : ry;
  const yy = mode === 'focus' ? y + ry * .22 : y;
  ell(c, x, yy, rx, hh); c.fillStyle = '#3d2352'; c.fill();
  c.save(); ell(c, x, yy, rx, hh); c.clip();
  c.fillStyle = '#a05cc0'; ell(c, x, yy + hh * .45, rx * 1.1, hh * .75); c.fill();
  c.fillStyle = '#d98ad6'; ell(c, x + rx * .1, yy + hh * .7, rx * .6, hh * .32); c.fill();
  c.fillStyle = '#1d1228'; ell(c, x + rx * .08, yy - hh * .05, rx * .5, hh * .58); c.fill();
  c.restore();
  c.fillStyle = '#fff'; ell(c, x - rx * .38, yy - hh * .42, rx * .42, rx * .42); c.fill();
  c.globalAlpha = .85; ell(c, x + rx * .35, yy + hh * .38, rx * .2, rx * .2); c.fill(); c.globalAlpha = 1;
  // 윗 속눈썹
  c.strokeStyle = C.OL; c.lineWidth = 1.9; c.beginPath(); c.moveTo(x - rx - .4, yy - hh * .1); c.quadraticCurveTo(x - rx * .2, yy - hh - .8, x + rx + .2, yy - hh * .2); c.stroke();
  c.lineWidth = 1.3; c.beginPath(); const ox = x + (flipOuter ? -rx : rx), dir = flipOuter ? -1 : 1; c.moveTo(ox, yy - hh * .2); c.lineTo(ox + dir * 1.8, yy - hh * .55); c.stroke();
  c.restore();
}
function _prFace(c, hx, hy, P) {
  const C = _PRC, mode = P.eyes;
  // 눈썹
  if (P.brow) { c.strokeStyle = C.hairD; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); const b = P.brow;
    c.moveTo(hx - 2.4, hy - 3.6 - b * 1.2); c.lineTo(hx + 4.6, hy - 3.6 + b * 1.2); c.moveTo(hx + 8.2, hy - 3.2 + b * 1.2); c.lineTo(hx + 12.4, hy - 3.2 - b * 1.2); c.stroke(); }
  _prEye(c, hx + 1.6, hy + 2.8, 3.1, 4.1, mode, false);
  _prEye(c, hx + 10.2, hy + 2.8, 2.3, 3.7, mode, true);
  // 볼터치
  c.fillStyle = 'rgba(255,120,130,.4)'; ell(c, hx - .4, hy + 8.2, 3, 1.7); c.fill(); ell(c, hx + 10.6, hy + 8.2, 2.2, 1.5); c.fill();
  // 코 · 입
  c.fillStyle = C.skinS; ell(c, hx + 12.3, hy + 6.1, .9, .7); c.fill();
  c.strokeStyle = C.OL; c.lineWidth = 1.3; c.lineCap = 'round'; c.fillStyle = '#b0394a';
  const mx = hx + 6.4, my = hy + 9.6;
  if (P.mouth === 'o') { ell(c, mx, my, 1.7, 2); c.fill(); c.stroke(); }
  else if (P.mouth === 'grit') { c.beginPath(); c.moveTo(mx - 3, my - .2); c.lineTo(mx + 3, my - .2); c.lineTo(mx + 2.4, my + 1.8); c.lineTo(mx - 2.4, my + 1.8); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, my + 1.8); c.stroke(); }
  else if (P.mouth === 'flat') { c.beginPath(); c.moveTo(mx - 2, my + .4); c.lineTo(mx + 2.2, my + .4); c.stroke(); }
  else if (P.mouth === 'ouch') { c.beginPath(); c.moveTo(mx - 2.6, my + 1.2); c.quadraticCurveTo(mx - 1, my - 1, mx, my + 1); c.quadraticCurveTo(mx + 1, my + 3, mx + 2.8, my); c.stroke(); }
  else { c.beginPath(); c.moveTo(mx - 2.2, my); c.quadraticCurveTo(mx, my + 2.2, mx + 2.4, my - .2); c.stroke(); }
}
function _prHead(c, hx, hy, P, t) {
  const C = _PRC;
  c.save(); c.translate(hx, hy); c.rotate(P.headRot || 0); c.translate(-hx, -hy);
  // 얼굴 (피부 + 뒤쪽 음영)
  ell(c, hx, hy, 13.6, 13); c.fillStyle = C.skinS; c.fill();
  c.save(); ell(c, hx, hy, 13.6, 13); c.clip(); c.fillStyle = C.skin; ell(c, hx + 1.6, hy - .3, 12.6, 12.8); c.fill(); c.fillStyle = C.skinH; c.globalAlpha = .6; ell(c, hx + 6, hy - 3, 5, 3); c.fill(); c.restore();
  ell(c, hx, hy, 13.6, 13); c.strokeStyle = C.OL; c.lineWidth = 1.5; c.stroke();
  _prFace(c, hx, hy, P);
  // 앞머리 (층진 뱅) + 옆머리 + 아호게
  c.save(); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(hx - 15, hy + 2);
  c.bezierCurveTo(hx - 17, hy - 12, hx - 6, hy - 18, hx + 3, hy - 17);
  c.bezierCurveTo(hx + 12, hy - 17, hx + 16, hy - 8, hx + 14.4, hy - 1);
  c.lineTo(hx + 12, hy - 7); c.lineTo(hx + 9.4, hy - 1.6); c.lineTo(hx + 6.2, hy - 8.4); c.lineTo(hx + 3.2, hy - 2.4); c.lineTo(hx - .2, hy - 8); c.lineTo(hx - 3.4, hy - 3.2); c.lineTo(hx - 7, hy - 8.6); c.lineTo(hx - 10.4, hy - 2); c.lineTo(hx - 12.6, hy + 4);
  c.closePath(); _prFillOL(c, C.hair, 1.5);
  c.save(); c.clip(); c.fillStyle = C.hairD; c.globalAlpha = .8; c.fillRect(hx - 20, hy - 20, 10, 40); c.globalAlpha = 1;
  c.strokeStyle = C.hairH; c.lineWidth = 2.2; c.globalAlpha = .85; c.beginPath(); c.moveTo(hx - 9, hy - 12); c.quadraticCurveTo(hx + 1, hy - 17, hx + 10, hy - 11); c.stroke(); c.globalAlpha = 1; c.restore();
  // 옆머리 (귀 쪽으로 늘어진 한 가닥)
  c.beginPath(); c.moveTo(hx - 12, hy - 1); c.quadraticCurveTo(hx - 10.4, hy + 12, hx - 6.4 - P.hs * .1, hy + 16); c.quadraticCurveTo(hx - 5.8, hy + 8, hx - 5.6, hy + 1); c.closePath(); _prFillOL(c, C.hairM, 1.3);
  // 먼 쪽 옆머리
  c.beginPath(); c.moveTo(hx + 13, hy - 3); c.quadraticCurveTo(hx + 16.2, hy + 6, hx + 13.4, hy + 13); c.quadraticCurveTo(hx + 12.6, hy + 6, hx + 12, hy - 1); c.closePath(); _prFillOL(c, C.hair, 1.2);
  // 아호게
  c.strokeStyle = C.OL; c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx + 2, hy - 16); c.bezierCurveTo(hx + 1, hy - 22, hx - 4, hy - 24 + Math.sin(t * 3) * .8, hx - 6, hy - 21); c.stroke();
  c.strokeStyle = C.hair; c.lineWidth = 2; c.stroke();
  c.restore();
  // 머리 리본 (뒤쪽 위)
  const bx = hx - 9, by = hy - 11, fl = Math.sin(t * 4) * 1.2;
  c.save(); c.translate(bx, by); c.rotate(-.35);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-6, -6, -9, -2 + fl * .3); c.quadraticCurveTo(-8, 4, 0, 1); c.closePath(); _prFillOL(c, C.ribbon, 1.2);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5, -7, 9, -3); c.quadraticCurveTo(9, 3, 0, 1); c.closePath(); _prFillOL(c, C.ribbon, 1.2);
  c.fillStyle = C.ribbonH; c.globalAlpha = .7; c.beginPath(); c.moveTo(1, -.4); c.quadraticCurveTo(5, -5, 7.6, -3); c.lineTo(3, -1); c.fill(); c.globalAlpha = 1;
  ell(c, 0, .4, 2.2, 2.4); _prFillOL(c, C.ribbonS, 1);
  c.beginPath(); c.moveTo(-1, 2); c.quadraticCurveTo(-5, 7, -7 + fl, 11); c.lineTo(-3, 8); c.lineTo(0, 3); c.closePath(); _prFillOL(c, C.ribbon, 1);
  c.restore();
  c.restore();
}

// ================== 공격 키프레임 ==================
// 반환: [손 각도, 팔 길이, 무기 각도, 몸 기울기, 앞발 이동, 비틀기, 어깨 밀기, 웅크림]
function _prAtkPose(step, p) {
  const D = _D2R;
  let K;
  if (step === 1) K = [ // 대각선 내려베기: 위-뒤 → 앞 → 아래
    [0.00, -70 * D, 9, -95 * D, 0.00, 0, 0, 0, 0],
    [0.17, -128 * D, 7.5, -152 * D, -0.17, -3, 1, -1, 0.5],
    [0.40, 14 * D, 12, 24 * D, 0.30, 9, 0.2, 3, 0],
    [0.58, 38 * D, 11.5, 28 * D, 0.24, 6, 0, 2, 0],
    [1.00, 66 * D, 10, 30 * D, 0.03, 0, 0, 0, 0],
  ];
  else if (step === 2) K = [ // 반대 올려베기: 아래-뒤 → 앞 → 위
    [0.00, 70 * D, 10, 130 * D, 0.02, 0, 0, 0, 0],
    [0.17, 104 * D, 8, 162 * D, -0.13, -3, 1, -1, 1],
    [0.40, -32 * D, 12, -78 * D, 0.24, 8, 0.7, 3, 0],
    [0.58, -52 * D, 11.5, -98 * D, 0.26, 6, 0.2, 2, 0],
    [1.00, 66 * D, 10, 30 * D, 0.03, 0, 0, 0, 0],
  ];
  else K = [ // 돌진 찌르기 + 근접 사격
    [0.00, 36 * D, 10, 24 * D, 0.00, 0, 0, 0, 0],
    [0.17, 172 * D, 4.5, 6 * D, -0.20, -4, 0.8, -2, 3],
    [0.36, -3 * D, 12, -2 * D, 0.38, 14, 0, 7, 1],
    [0.52, 8 * D, 7.5, -10 * D, 0.10, 6, 0, 1, 0],
    [1.00, 50 * D, 10, 28 * D, 0.03, 0, 0, 0, 0],
  ];
  const v = _prKF(p, K);
  return { ha: v[0], hr: v[1], wa: v[2], lean: v[3], stepX: v[4], twist: v[5], sx: v[6], crouch: v[7] };
}

// 총구가 바닥 아래로 내려가는 각도에서는 길이를 원근 단축 (상체 좌표 손 위치 기준, 최소 38)
function _prWepLen(hx, hy, a, L, lean, by) {
  const y0 = -28 + by + hx * Math.sin(lean) + (hy + 28) * Math.cos(lean), k = Math.sin(a + lean);
  return k > 0 ? clamp((1 - y0) / k, 38, L) : L;
}

// ================== 자세 계산 ==================
function _prPose(st, t, face) {
  const D = _D2R, run = clamp(st.run || 0, 0, 1), air = !!st.air, vx = st.vx || 0, vy = st.vy || 0;
  const ph = t * 16, sA = Math.sin(ph), cA = Math.cos(ph);
  const P = {
    t, by: 0, bx: 0, lean: 0, twist: 0, headRot: 0, hdx: 0, hdy: 0,
    sh: { x: 2, y: -36 }, hand: { x: 7, y: -28 }, wep: { a: 34 * D, len: 44, flash: 0, charge: false, scope: false, onBack: false }, far: { x: -3, y: -26 },
    fF: { x: 4.6, y: 0, toe: 0 }, fB: { x: -4.2, y: 0, toe: 0 }, skirt: .18, sway: 0, lift: 0,
    hs: 0, hv: 0, eyes: st.blink ? 'blink' : 'open', mouth: 'smile', brow: 0,
    trail: null, canopy: false, puff: 0, breath: 0, lines: 0, jets: 0, squash: 0, wepLen: 44,
  };
  const fv = vx * face; // 바라보는 방향 기준 속도
  P.hs = clamp(fv / 50, -3, 9) + Math.sin(t * 2.6) * 1.5; // 머리카락이 뒤로 휘날림
  P.breath = Math.sin(t * 2.3) * .7;
  P.by = P.breath * .8 * (1 - run);
  const atk = st.atk, aim = (st.aim !== null && st.aim !== undefined) ? st.aim : null;
  const groundIdle = !air && !st.climb;

  if (groundIdle && !atk && aim === null && !st.shoot) { // --- 달리기 · 기본 서기
    P.by += -Math.abs(sA) * 2.2 * run;
    P.lean = .09 * run + clamp(fv / 3500, -.05, .06);
    P.fF.x = 4.6 + 7.5 * run * sA; P.fF.y = -4.6 * run * Math.max(0, cA); P.fF.toe = .25 * run * Math.max(0, cA);
    P.fB.x = -4.2 - 7.5 * run * sA; P.fB.y = -4.6 * run * Math.max(0, -cA); P.fB.toe = .25 * run * Math.max(0, -cA);
    P.hand.x = 7 + 3 * run * -sA; P.hand.y = -28 - 1.2 * run * Math.abs(cA);
    P.wep.a = (34 - 16 * run) * D + .2 * run * sA; P.wep.len = 44;
    P.far.x = -3 + 6 * run * sA; P.far.y = -26 - 1.5 * run * Math.abs(cA);
    P.skirt = .16 + .38 * run; P.sway = P.hs * .5;
    P.hv = Math.abs(sA) * 1.5 * run;
  }
  if (air && !st.glide && !atk && aim === null && !st.shoot) { // --- 점프 · 낙하
    const rise = vy < -40, fall = vy > 40;
    if (rise) {
      P.fF.x = 8; P.fF.y = -9.5; P.fF.toe = -.2; P.fB.x = -6; P.fB.y = -4.5; P.fB.toe = .5;
      P.hand.x = 10; P.hand.y = -40; P.wep.a = -36 * D; P.far.x = 2; P.far.y = -42;
      P.hv = 8; P.skirt = .35; P.lift = .1; P.lean = .05; P.eyes = st.blink ? 'blink' : 'open'; P.mouth = 'o'; P.jets = 1;
    } else if (fall) {
      P.fF.x = 5.5; P.fF.y = -3; P.fF.toe = .15; P.fB.x = -5; P.fB.y = -6.5; P.fB.toe = .4;
      P.hand.x = 12; P.hand.y = -37; P.wep.a = 8 * D; P.far.x = -9; P.far.y = -38;
      P.hv = -11; P.skirt = 1; P.lift = .9; P.sway = 2; P.lean = -.03; P.jets = .35;
    } else {
      P.fF.x = 6.5; P.fF.y = -6.5; P.fB.x = -5; P.fB.y = -5; P.hand.x = 11; P.hand.y = -36; P.wep.a = 16 * D; P.far.x = -6; P.far.y = -36; P.skirt = .6; P.lift = .4; P.hv = -3;
    }
  }
  if (st.glide) { // --- 활공: 우산을 펴고 매달림
    P.canopy = true; P.by = 1.5 + Math.sin(t * 2) * .8; P.lean = clamp(fv / 1100, -.12, .12);
    P.hand.x = 3; P.hand.y = -62; P.far.x = 7; P.far.y = -58; P.sh.y = -37;
    P.fF.x = 4.4 + Math.sin(t * 3) * 1.4; P.fF.y = -3.5; P.fB.x = -3.6 + Math.sin(t * 3 + 1.5) * 1.4; P.fB.y = -5; P.fF.toe = .3; P.fB.toe = .35;
    P.skirt = 1; P.lift = .8; P.hv = -9; P.hs = 2 + Math.sin(t * 5) * 1.2; P.sway = 2; P.mouth = 'smile'; P.jets = 0;
  }
  if (st.climb) { // --- 사다리
    const k = Math.sin(t * 10) * 3.6;
    P.by = Math.abs(Math.sin(t * 10)) * -1; P.lean = .05; P.hdy = 0;
    P.fF.x = 3; P.fF.y = -3 + k * .8; P.fB.x = -2; P.fB.y = -3 - k * .8; P.fF.toe = .2; P.fB.toe = .2;
    P.hand.x = 9; P.hand.y = -50 + k; P.far.x = 6; P.far.y = -50 - k; P.wep.onBack = true;
    P.skirt = .2; P.hs = 1.5; P.mouth = 'flat';
  }
  if (st.dash > 0) { // --- 대시: 몸을 낮추고 앞으로 쏘듯이
    const k = st.dash;
    P.lean = .5 * k; P.bx = 5 * k; P.by = 2.6 * k;
    P.fF.x = 8; P.fF.y = -2; P.fF.toe = .3; P.fB.x = -13; P.fB.y = -7; P.fB.toe = .8;
    P.hand.x = -3; P.hand.y = -32; P.wep.a = 168 * D; P.far.x = -6; P.far.y = -35;
    P.hs = 10; P.hv = 1; P.skirt = .9; P.sway = 6; P.lift = .2; P.lines = k; P.eyes = st.blink ? 'blink' : 'open'; P.mouth = 'grit'; P.brow = .8; P.jets = .8;
  }
  // --- 사격 (확산탄: 한 손으로 즉발)
  if (st.shoot && !st.sniper && !atk) {
    const k = clamp(st.shootK || 0, 0, 1), rc = Math.pow(k, .6);
    P.lean = .14 - .16 * rc; P.bx = -2.5 * rc; P.fF.x = 9; P.fB.x = -7; P.fF.y = 0; P.fB.y = 0;
    P.hand.x = 12 - 4 * rc; P.hand.y = -32 - 1.5 * rc; P.wep.a = (-1 - 9 * rc) * D; P.wep.len = 52; P.wep.flash = k > .55 ? (k - .55) / .45 : 0; P.wep.charge = true;
    P.far.x = 3; P.far.y = -31; P.mouth = 'o'; P.brow = .8; P.hs = P.hs + 2 * rc; P.skirt = .3 + .3 * rc;
  }
  // --- 저격: 무릎을 꿇은 견착 자세 → 발사 반동
  if ((aim !== null || (st.shoot && st.sniper)) && !atk) {
    const shooting = aim === null, ak = shooting ? 1 : easeOut(clamp(aim * 2.6, 0, 1)), rc = shooting ? Math.pow(clamp(st.shootK || 0, 0, 1), .55) : 0;
    const crouch = 3.4 * ak, lean0 = .12 * ak - .17 * rc;
    P.lean = lean0; P.by = crouch + P.breath * .3 * (1 - rc); P.bx = 1.5 * ak - 3.6 * rc;
    if (!air) { P.fF.x = 10 * ak + 4.6 * (1 - ak); P.fF.y = 0; P.fF.toe = 0; P.fB.x = -11 * ak - 4.2 * (1 - ak); P.fB.y = ak * -.4; P.fB.toe = 0; }
    P.skirt = .3 + .5 * ak; P.sway = -1; P.mouth = 'flat'; P.eyes = (st.blink && !shooting) ? 'blink' : (shooting ? 'open' : 'focus'); P.brow = .9 * ak;
    // 총구가 세계 좌표 (62,-44) 에 오도록 손/무기 위치 역산
    const len = 62, wl = -lean0 + (shooting ? -.05 * rc : 0);
    const W = { x: 62 - P.bx - 3.6 * rc, y: -44 - (shooting ? 0 : 0) };
    // 세계 → 상체 좌표 (회전 -lean0)
    const rx = W.x, ry = W.y + 28 - P.by, cs = Math.cos(-lean0), sn = Math.sin(-lean0);
    const ux = rx * cs - ry * sn, uy = rx * sn + ry * cs - 28;
    const ox = ux - Math.cos(wl) * len, oy = uy - Math.sin(wl) * len;
    P.wep.a = wl; P.wep.len = len; P.wep.scope = true; P.wep.charge = true; P.wep.flash = shooting ? (rc > .6 ? (rc - .6) / .4 : 0) : 0;
    P.hand.x = ox + Math.cos(wl) * 14; P.hand.y = oy + Math.sin(wl) * 14 + 2; // 앞 손잡이
    P.far.x = ox - 0.5; P.far.y = oy + 3;                                        // 방아쇠 손
    P.wepOrigin = { x: ox, y: oy }; P.headDx = 0; P.hdx = 2.4 * ak; P.hdy = 1.2 * ak; P.headRot = .05 * ak;
    if (shooting) { P.puff = rc; P.hs += 3 * rc; }
  }
  // --- 근접 공격 (3콤보)
  if (atk) {
    const p = clamp(atk.p || 0, 0, 1), step = atk.step, A = _prAtkPose(step, p);
    P.lean = A.lean; P.twist = A.twist; P.bx = A.stepX * .45 + A.sx * .3; P.by = A.crouch * .9 + P.breath * .2;
    P.sh.x = 2 + A.sx; P.sh.y = -36 + A.crouch * .3;
    const hr = A.hr; P.hand.x = P.sh.x + Math.cos(A.ha) * hr; P.hand.y = P.sh.y + Math.sin(A.ha) * hr; P.wep.a = A.wa; P.wep.len = _prWepLen(P.hand.x, P.hand.y, A.wa, step === 3 ? 56 : 52, A.lean, P.by);
    P.far.x = step === 3 ? -2 - A.sx * .4 : -6 + Math.cos(A.ha + 2.6) * 4; P.far.y = step === 3 ? -30 : -32 + Math.sin(A.ha + 2.6) * 3;
    // 발: 뒤발로 땅을 밀고 앞발이 나감
    P.fF.x = 4.6 + A.stepX * .9; P.fF.y = 0; P.fB.x = -4.2 - A.stepX * .25 - (p < .17 ? 3 * (p / .17) : 0); P.fB.y = A.stepX > 6 ? -1.2 : 0; P.fB.toe = A.stepX > 6 ? .5 : 0;
    // 머리카락/치마가 타격 방향으로 쏠렸다가 꼬리를 끎
    const strike = _prSS((p - .17) / .23) * (1 - _prSS((p - .5) / .4));
    P.hs = P.hs * .3 - 7 * strike + (p < .17 ? 3 * p / .17 : 0); P.hv = step === 2 ? 5 * strike : -3 * strike; P.skirt = .45 + .5 * strike; P.sway = -3 * strike;
    P.eyes = (p > .22 && p < .5) ? 'open' : (st.blink ? 'blink' : 'open'); P.mouth = (p > .17 && p < .52) ? 'grit' : 'o'; P.brow = 1;
    P.wep.charge = step === 3;
    P.wep.flash = (step === 3 && p > .3 && p < .56) ? 1 - (p - .3) / .26 : 0;
    P.puff = (step === 3 && p > .34) ? clamp((p - .34) / .3, 0, 1) : 0;
    // 얇은 궤적선 (무기 끝이 지나간 자리, 면 표시 없음)
    if (p > .2 && p < .72) {
      const pts = []; const n = 7;
      for (let i = 0; i <= n; i++) {
        const q = clamp(p - .13 + .13 * i / n, 0, 1), B = _prAtkPose(step, q), shx = 2 + B.sx, shy = -36 + B.crouch * .3;
        const hx = shx + Math.cos(B.ha) * B.hr, hy = shy + Math.sin(B.ha) * B.hr, L = _prWepLen(hx, hy, B.wa, step === 3 ? 56 : 52, B.lean, B.crouch * .9);
        pts.push([hx + Math.cos(B.wa) * L, hy + Math.sin(B.wa) * L, q]);
      }
      P.trail = { pts, a: clamp(1 - Math.abs(p - .42) / .3, 0, 1), step };
    }
  }
  // --- 엎드리기 (↓): 서 있는 포즈에서 웅크린 포즈로 st.crouch(0..1) 만큼 섞는다. 공격·조준·사격·대시·공중·사다리가 우선.
  const ck = (groundIdle && !atk && aim === null && !st.shoot && !(st.dash > 0)) ? clamp(st.crouch || 0, 0, 1) : 0;
  if (ck > 0) {
    const lr = (a, b) => a + (b - a) * ck, LT = 1.2, BXT = -6, BYT = 18.5, cs = Math.cos(-LT), sn = Math.sin(-LT);
    const w2u = (wx, wy) => { const rx = wx - BXT, ry = wy + 28 - BYT; return [rx * cs - ry * sn, rx * sn + ry * cs - 28]; }; // 세계(발밑 기준) → 상체 좌표
    const hT = w2u(10, -3.6), fT = w2u(3, -3.4), gT = w2u(12, -25);
    P.crK = ck; P.by0 = P.by;
    P.by = lr(P.by, BYT + P.breath * .5); P.bx = lr(P.bx, BXT); P.lean = lr(P.lean, LT); P.twist = lr(P.twist, 0);
    P.headRot = lr(P.headRot, -.85); P.hdx = lr(P.hdx, 3); P.hdy = lr(P.hdy, 4); P.headScale = 1 - .2 * ck;
    P.hs *= 1 - ck; P.hv = lr(P.hv, 0); P.skirt = lr(P.skirt, .55); P.sway = lr(P.sway, 0); P.lift = lr(P.lift, 0);
    P.fF.x = lr(P.fF.x, 7); P.fF.y = lr(P.fF.y, 0); P.fF.toe = lr(P.fF.toe, 0); P.fB.x = lr(P.fB.x, -6); P.fB.y = lr(P.fB.y, 0); P.fB.toe = lr(P.fB.toe, 0);
    // 나르텍스는 등에 눕혀 멘다 (손 → 등으로 보간), 두 손은 지면을 짚는다
    P.wepOrigin = { x: lr(P.hand.x, gT[0]), y: lr(P.hand.y, gT[1]) }; P.wep.a = lr(P.wep.a, -Math.PI - .2 - LT); P.wep.len = lr(P.wep.len, 38); P.wep.charge = false; P.wep.flip = ck > .5; // 어깨 너머 뒤로 돌려 멘다
    P.hand.x = lr(P.hand.x, hT[0]); P.hand.y = lr(P.hand.y, hT[1]); P.far.x = lr(P.far.x, fT[0]); P.far.y = lr(P.far.y, fT[1]);
    P.sh.y = lr(P.sh.y, -35);
  }
  // --- 피격 경련 (엎드린 중에는 몸을 세우거나 손을 드는 동작을 줄인다)
  const fl = st.flinch || 0, fk = fl * (1 - ck);
  if (fl > 0) {
    P.lean -= .34 * fk; P.bx -= 3 * fk; P.hdx -= 2 * fk; P.headRot -= .22 * fk; P.hs += 4 * fl; P.hv += 4 * fl;
    P.eyes = 'ouch'; P.mouth = 'ouch'; P.brow = -.9; P.skirt = Math.max(P.skirt, .8 * fl);
    if (!atk && aim === null) { P.hand.x = 7 * fk + P.hand.x * (1 - fk); P.hand.y = -42 * fk + P.hand.y * (1 - fk); P.far.y = -44 * fk + P.far.y * (1 - fk); P.far.x = -6 * fk + P.far.x * (1 - fk); }
  }
  // 착지 스쿼시
  P.squash = st.land || 0;
  if (P.squash > 0 && groundIdle) { P.by += 2.2 * P.squash; P.fF.x += 2 * P.squash; P.fB.x -= 2 * P.squash; P.skirt = Math.max(P.skirt, .6 * P.squash); }
  return P;
}

// ================== 메인 ==================
function drawProme(c, x, y, face, st) {
  st = st || {};
  const t = st.t || 0, C = _PRC;
  if (st.downed) { _prDowned(c, x, y, face, st); return; }
  const P = _prPose(st, t, face);
  c.save(); c.translate(x, y);
  if (st.hurt) c.globalAlpha *= (Math.floor(t * 20) % 2) ? .38 : 1;
  c.scale(face, 1);
  if (P.squash > 0) { c.scale(1 + .1 * P.squash, 1 - .12 * P.squash); }
  const bx = P.bx, by = P.by;
  // 대시 속도선
  if (P.lines > 0) {
    c.save(); c.strokeStyle = `rgba(180,245,255,${.55 * P.lines})`; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const yy = -14 - i * 14 + Math.sin(t * 40 + i * 2) * 2, L = 24 + i * 7 + (i % 2) * 10; c.lineWidth = 1.6 - i * .15; c.beginPath(); c.moveTo(-16 - (i % 2) * 5, yy); c.lineTo(-16 - L, yy); c.stroke(); }
    c.restore();
  }
  // 부츠 펄스 엔진 불꽃 (업그레이드 후, 점프·대시 중)
  if (st.boots && P.jets > 0) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const f of [P.fF, P.fB]) { const L = 7 + 8 * P.jets + Math.sin(t * 40 + f.x) * 2; const g = c.createLinearGradient(0, f.y, 0, f.y + L); g.addColorStop(0, 'rgba(120,255,255,.9)'); g.addColorStop(1, 'rgba(60,150,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(f.x - 1, f.y); c.lineTo(f.x + 5.6, f.y); c.lineTo(f.x + 2.4, f.y + L); c.closePath(); c.fill(); }
    c.restore();
  }
  const crK = P.crK || 0, waistY = -28 + (crK ? P.by0 : by) * .6;
  // --- 뒤쪽 머리카락 (상체 좌표)
  const upper = () => { c.translate(bx, -28 + by); c.rotate(P.lean); c.translate(0, 28); };
  c.save(); upper();
  if (crK) { // 머리카락은 중력 방향으로 늘어뜨리고 길이를 줄여 등/바닥에 얹는다
    c.translate(P.hdx, -50 + P.hdy); c.rotate(-P.lean * .7 * crK); c.scale(P.headScale, P.headScale * (1 - .62 * crK));
    _prBackHair(c, 0, 0, P.hs, P.hv, t);
  } else _prBackHair(c, P.hdx, -50 + P.hdy, P.hs, P.hv, t);
  c.restore();
  // --- 다리
  const hipY = -17 + by * .5;
  _prLeg(c, -3.6 + bx * .6, hipY, P.fB.x + bx * .2, P.fB.y, P.fB.toe, st.boots, true, t);
  _prLeg(c, 3.6 + bx * .6, hipY, P.fF.x + bx * .2, P.fF.y, P.fF.toe, st.boots, false, t);
  // --- 치마 · 허리 파우치
  c.save(); c.translate(bx * .6, 0);
  if (crK) { c.translate(0, 3 * crK); c.scale(1, 1 - .4 * crK); } // 치마를 허리 높이에 맞춰 눌러 내린다
  _prSkirt(c, waistY, P.skirt, P.sway, P.lift, t);
  c.restore();
  // --- 상체
  c.save(); upper();
  // 활공: 펼친 우산이 뒤쪽에 걸림 (팔 뒤)
  if (P.canopy) { c.save(); c.translate(P.hand.x + 1, P.hand.y - 6); c.rotate(clamp((st.vx || 0) * face / 1800, -.18, .18) - P.lean); drawOpenCanopy(c, { t }); c.restore();
    c.save(); c.strokeStyle = C.OL; c.lineWidth = 4.6; c.beginPath(); c.moveTo(P.hand.x + 1, P.hand.y - 6); c.lineTo(P.hand.x + 1, P.hand.y + 8); c.stroke(); c.strokeStyle = C.steel; c.lineWidth = 2.4; c.stroke(); c.restore(); }
  // 먼 쪽 팔
  _prArm(c, -2, P.sh.y + 1, P.far.x, P.far.y, true);
  _prTorso(c, P.twist, P.breath, t);
  // 등에 멘 총 (사다리)
  if (P.wep.onBack) { c.save(); c.translate(-8, -26); c.rotate(-1.15); drawNartexGun(c, { len: 50, t }); c.restore(); }
  // 무기 궤적선 (가는 선)
  if (P.trail) _prTrail(c, P.trail);
  // 가까운 팔 + 무기
  if (!P.canopy) {
    const wo = P.wepOrigin || { x: P.hand.x, y: P.hand.y };
    if (!P.wep.onBack) {
      c.save(); c.translate(wo.x, wo.y); c.rotate(P.wep.a); if (P.wep.flip) c.scale(1, -1); drawNartexGun(c, { len: P.wep.len, flash: P.wep.flash, charge: P.wep.charge, scope: P.wep.scope, t }); c.restore();
    }
    _prArm(c, P.sh.x, P.sh.y, P.hand.x, P.hand.y, false);
  } else {
    _prArm(c, P.sh.x, P.sh.y, P.hand.x + 1, P.hand.y + 2, false);
  }
  // 근접 3타 충격 연기 / 저격 총구 연기
  if (P.puff > 0) _prPuff(c, P, t);
  // 머리
  if (crK) { c.save(); c.translate(P.hdx, -50 + P.hdy); c.scale(P.headScale, P.headScale); c.translate(-P.hdx, -(-50 + P.hdy)); }
  _prHead(c, P.hdx, -50 + P.hdy, P, t);
  if (crK) c.restore();
  c.restore();
  c.restore();
}
// 무기 끝 궤적 (가는 선만 — 공격 범위를 나타내는 면은 그리지 않는다)
function _prTrail(c, tr) {
  const pts = tr.pts; if (pts.length < 2) return;
  c.save(); c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
  for (let i = 1; i < pts.length; i++) {
    const k = i / (pts.length - 1);
    c.strokeStyle = `rgba(200,255,255,${.75 * tr.a * k})`; c.lineWidth = .6 + 2.4 * k; c.shadowColor = '#7ffcff'; c.shadowBlur = 6 * k;
    c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke();
  }
  c.restore();
}
function _prPuff(c, P, t) {
  const o = P.wepOrigin || P.hand, a = P.wep.a, L = P.wep.len;
  const mx = o.x + Math.cos(a) * (L + 4), my = o.y + Math.sin(a) * (L + 4), k = P.puff;
  c.save(); c.translate(mx, my);
  c.strokeStyle = `rgba(210,250,255,${.8 * (1 - k)})`; c.lineWidth = 2 * (1 - k) + .6; ell(c, 4 + 8 * k, 0, 3 + 9 * k, 5 + 10 * k); c.stroke();
  c.fillStyle = `rgba(225,235,245,${.5 * (1 - k)})`;
  for (let i = 0; i < 3; i++) { ell(c, 6 + i * 6 * k + 3, -5 * k * (i - 1) - 2 * k, 2 + 2.6 * k, 2 + 2.6 * k); c.fill(); }
  c.restore();
}
// 쓰러진 자세 (캐릭터가 옆으로 누움)
function _prDowned(c, x, y, face, st) {
  const t = st.t || 0, C = _PRC;
  c.save(); c.translate(x, y); c.scale(face, 1);
  // 떨어진 나르텍스
  c.save(); c.translate(26, -4); c.scale(1, -1); drawNartexGun(c, { len: 46, t }); c.restore();
  // 바닥에 펼쳐진 머리카락 (머리 쪽 = 오른쪽)
  c.save(); c.translate(15, -5); c.scale(.8, .36); c.rotate(-1.5); _prBackHair(c, 0, 0, -3, 0, 0); c.restore();
  // 다리 (발 = 왼쪽, 발끝은 위). 좌우를 뒤집어 그려 부츠 입구가 무릎을 향하게 함
  c.save(); c.scale(-1, 1);
  _prLeg(c, 20, -10, 35, -7.4, Math.PI / 2, false, true, t);
  _prLeg(c, 19, -6.5, 38, -4.4, Math.PI / 2, false, false, t);
  c.restore();
  // 상체 · 치마: 선 자세를 90도 눕힘 (허리 x=-6, 어깨 x=+5)
  c.save(); c.translate(-34, -9); c.rotate(Math.PI / 2); _prSkirt(c, -28, .3, 0, 0, 0); _prTorso(c, 0, 0, t); c.restore();
  // 머리 + 앞으로 늘어진 팔
  c.save(); c.translate(18, -13); c.rotate(.22); _prHead(c, 0, 0, { eyes: 'closed', mouth: 'ouch', brow: -.6, hs: 0, hv: 0, headRot: 0, hdx: 0, hdy: 0 }, t); c.restore();
  _prArm(c, 2, -9, 11, -2.6, false);
  // 빙글 도는 별
  c.fillStyle = '#ffe08a'; for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; ell(c, 18 + Math.cos(a) * 14, -32 + Math.sin(a) * 4, 1.8, 1.8); c.fill(); }
  c.restore();
}

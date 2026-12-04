'use strict';
// ===== 캐릭터 · 오브젝트 그리기 (모두 코드로 그림) =====
// 좌표 기준: (x, y) = 발밑 중앙

const PAL = {
  skin: '#ffe4d4', skinS: '#f1c3ae', eye: '#2b2033',
  promeHair: '#e3666f', promeHairD: '#b4434f', blouse: '#f5f1e8', skirt: '#7b4a33', stock: '#2b2431', boot: '#4a2f26',
  nartex: '#2f6a75', nartexL: '#4fa3ad', gold: '#e9c46a',
  teus: '#f3ead8', hat: '#7c5234', hatD: '#5a3a24', holo: '#5ff3ff',
  helteHair: '#f1d36b', helteCoat: '#3f8f5a', helteCoatD: '#2b6a41',
  pandora: '#d7dbe2', pandoraD: '#8a93a3', eyeRed: '#ff3d4f',
};

function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }

function drawShadow(c, x, y, w = 18) {
  c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, x, y, w, 4); c.fill();
}

// ----- 프로메 -----
function drawProme(c, x, y, face, st) {
  const t = st.t || 0;
  c.save(); c.translate(x, y);
  if (st.hurt) c.globalAlpha = (Math.floor(t * 20) % 2) ? .35 : 1;
  c.scale(face, 1);
  const run = st.run || 0, air = st.air, cyc = Math.sin(t * 16) * run;
  const bob = (air ? 0 : Math.abs(Math.sin(t * 16)) * 2 * run) - (st.aim !== null && st.aim !== undefined && !air ? 3 : 0);
  const headY = -50 - bob;
  // 머리카락 (뒤)
  const sway = Math.sin(t * 3) * 3 + (st.vx ? -clamp(st.vx * face / 60, -6, 6) : 0) + (air ? (st.vy < 0 ? 4 : -6) : 0);
  c.fillStyle = PAL.promeHairD;
  c.beginPath();
  c.moveTo(-12, headY - 6);
  c.quadraticCurveTo(-22 - sway, headY + 20, -18 - sway * 1.6, headY + 40 + (st.glide ? -8 : 0));
  c.quadraticCurveTo(-8 - sway, headY + 34, 4, headY + 14);
  c.closePath(); c.fill();
  // 다리
  c.strokeStyle = PAL.stock; c.lineWidth = 5; c.lineCap = 'round';
  if (st.climb) {
    const k = Math.sin(t * 10) * 4;
    c.beginPath(); c.moveTo(-4, -16); c.lineTo(-4, -3 + k); c.moveTo(4, -16); c.lineTo(4, -3 - k); c.stroke();
  } else if (st.aim !== null && st.aim !== undefined && !air) {
    c.beginPath(); c.moveTo(-3, -16); c.lineTo(-11, -2); c.moveTo(4, -16); c.lineTo(10, -9); c.lineTo(12, -2); c.stroke();
  } else if (air) {
    c.beginPath(); c.moveTo(-3, -16); c.lineTo(-6, -4); c.moveTo(4, -16); c.lineTo(8, -7); c.stroke();
  } else {
    c.beginPath(); c.moveTo(-3, -16); c.lineTo(-3 + cyc * 7, -2); c.moveTo(4, -16); c.lineTo(4 - cyc * 7, -2); c.stroke();
  }
  c.fillStyle = PAL.boot;
  if (st.aim !== null && st.aim !== undefined && !air) { c.fillRect(-14, -5, 8, 5); c.fillRect(9, -5, 8, 5); }
  else if (!air && !st.climb) { c.fillRect(-6 + cyc * 7, -5, 8, 5); c.fillRect(1 - cyc * 7, -5, 8, 5); }
  // 부츠 펄스 엔진 (모듈 장착 시)
  if (st.boots) { c.fillStyle = PAL.holo; c.globalAlpha *= .8; c.fillRect(-7, -4, 4, 2); c.fillRect(6, -4, 4, 2); c.globalAlpha = st.hurt ? .6 : 1; }
  // 치마 · 블라우스
  c.fillStyle = PAL.skirt;
  c.beginPath(); c.moveTo(-8, -30 - bob); c.lineTo(8, -30 - bob); c.lineTo(13, -14 - bob); c.lineTo(-13, -14 - bob); c.closePath(); c.fill();
  c.fillStyle = PAL.blouse;
  rrect(c, -8, -38 - bob, 16, 11, 4); c.fill();
  c.fillStyle = '#c94b57'; c.fillRect(-2, -37 - bob, 4, 5); // 리본
  // 팔 + 나르텍스
  drawArmAndNartex(c, st, bob);
  // 머리
  c.fillStyle = PAL.skin; ell(c, 0, headY, 14, 14); c.fill();
  c.fillStyle = PAL.promeHair;
  c.beginPath(); c.arc(0, headY - 2, 15, Math.PI * 1.02, Math.PI * 2.02); c.fill();
  c.beginPath(); c.moveTo(-15, headY - 2); c.quadraticCurveTo(-16, headY + 12, -10, headY + 14); c.lineTo(-8, headY); c.fill();
  c.beginPath(); c.moveTo(6, headY - 12); c.quadraticCurveTo(15, headY - 4, 13, headY + 4); c.lineTo(9, headY - 4); c.fill();
  // 눈
  c.fillStyle = PAL.eye;
  if (st.blink) { c.fillRect(4, headY + 1, 5, 1.5); }
  else { ell(c, 6.5, headY + 2, 2, 3); c.fill(); c.fillStyle = '#fff'; c.fillRect(6, headY, 1.2, 1.2); }
  c.fillStyle = 'rgba(255,120,120,.35)'; ell(c, 4, headY + 7, 3, 1.6); c.fill();
  c.restore();
}

// ----- 나르텍스: 우산 디자인의 총 (근접 + 원거리) -----
// 원점 = 손잡이를 쥔 손, +x 방향이 총구
function drawNartexGun(c, o = {}) {
  const len = o.len || 56;
  // J자 손잡이 (가죽) + 방아쇠
  c.strokeStyle = '#6b3f26'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(4, 0); c.lineTo(-3, 0); c.arc(-3, 6, 6, -Math.PI / 2, Math.PI / 2, true); c.stroke();
  c.strokeStyle = PAL.gold; c.lineWidth = 1.5; c.beginPath(); c.arc(8, 2, 4, 0, Math.PI); c.stroke();
  c.fillStyle = '#2b2b30'; c.fillRect(6, 0, 2, 4);
  // 기관부 (펄스스톤 약실)
  c.fillStyle = '#4a5160'; rrect(c, 4, -4, 14, 8, 2); c.fill();
  c.fillStyle = PAL.holo; c.shadowColor = PAL.holo; c.shadowBlur = o.charge ? 14 : 6;
  c.fillRect(8, -2, 6, 3); c.shadowBlur = 0;
  // 접힌 우산 천 (캐노피)
  const g = c.createLinearGradient(0, -6, 0, 6); g.addColorStop(0, PAL.nartexL); g.addColorStop(1, PAL.nartex);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(16, -3); c.quadraticCurveTo(26, -7, len - 14, -2.5); c.lineTo(len - 14, 2.5); c.quadraticCurveTo(26, 7, 16, 3); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(233,196,106,.8)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(20, 0); c.lineTo(len - 16, 0); c.stroke();
  c.fillStyle = PAL.gold; c.fillRect(17, -4, 2, 8); // 고정 링
  // 총신 (우산 꼭지 = 총구)
  c.fillStyle = '#8c96a3'; c.fillRect(len - 15, -2, 13, 4);
  c.fillStyle = '#2b2f36'; c.fillRect(len - 3, -2.5, 4, 5);
  c.fillStyle = PAL.gold; c.fillRect(len - 10, -2.5, 2, 5);
  if (o.flash) drawMuzzle(c, len + 2, 0, o.flash);
}
function drawMuzzle(c, x, y, k) {
  c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
  c.fillStyle = `rgba(160,255,255,${.9 * k})`; c.shadowColor = PAL.holo; c.shadowBlur = 20;
  c.beginPath(); c.moveTo(0, -7 * k); c.lineTo(22 * k, 0); c.lineTo(0, 7 * k); c.lineTo(5, 0); c.closePath(); c.fill();
  ell(c, 3, 0, 6 * k, 6 * k); c.fill();
  c.restore();
}
function drawOpenCanopy(c) {
  const g = c.createLinearGradient(0, -36, 0, -8);
  g.addColorStop(0, PAL.nartexL); g.addColorStop(1, PAL.nartex);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(-34, -8);
  c.quadraticCurveTo(0, -48, 34, -8);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(34 - i * 17 - 8.5, -14, 34 - (i + 1) * 17, -8);
  c.closePath(); c.fill();
  c.strokeStyle = PAL.gold; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath();
  for (const k of [-17, 0, 17]) { c.moveTo(0, -30); c.lineTo(k, -9); } c.stroke();
  c.fillStyle = '#8c96a3'; c.fillRect(-2, -38, 4, 8); c.fillStyle = PAL.gold; c.fillRect(-2.5, -34, 5, 2);
}

function drawArmAndNartex(c, st, bob) {
  c.strokeStyle = PAL.skin; c.lineWidth = 4; c.lineCap = 'round';
  const sh = { x: 1, y: -35 - bob }; // 어깨
  const arm = (x, y) => { c.strokeStyle = PAL.skin; c.lineWidth = 4; c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(x, y); c.stroke(); };
  if (st.glide) {
    // 우산을 펴서 활공 (손잡이를 위로 들고)
    arm(4, -60);
    c.strokeStyle = '#8c96a3'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(4, -56); c.lineTo(4, -84); c.stroke();
    c.save(); c.translate(4, -78); drawOpenCanopy(c); c.restore();
    c.strokeStyle = '#6b3f26'; c.lineWidth = 3.5; c.beginPath(); c.arc(8, -56, 4, Math.PI, Math.PI * 2.2, true); c.stroke();
    return;
  }
  if (st.atk) {
    const p = st.atk.p, step = st.atk.step;
    const hx = 6, hy = -32 - bob;
    if (step === 3) {
      // 3타: 돌진 찌르기 + 근접 사격
      const k = easeOut(clamp(p * 2.2, 0, 1)), push = lerp(-8, 20, k) - (p > .55 ? (p - .55) * 30 : 0);
      arm(hx + push, hy);
      c.save(); c.translate(hx + push, hy); drawNartexGun(c, { flash: p > .3 && p < .6 ? 1 - (p - .3) / .3 : 0, charge: true }); c.restore();
      return;
    }
    // 1타: 내려베기, 2타: 올려베기 (접은 우산을 칼날처럼)
    const a0 = step === 2 ? 1.25 : -1.5, a1 = step === 2 ? -1.35 : 1.1;
    const ang = lerp(a0, a1, easeOut(clamp(p * 1.7, 0, 1)));
    arm(hx + Math.cos(ang) * 6, hy + Math.sin(ang) * 6);
    c.save(); c.translate(hx, hy); c.rotate(ang); drawNartexGun(c); c.restore();
    return;
  }
  if (st.aim !== null && st.aim !== undefined) {
    // 집중: 우산 총을 어깨에 견착하고 저격 자세
    const k = easeOut(clamp(st.aim * 2.5, 0, 1));
    const gx = -2, gy = -43 - bob;
    arm(lerp(4, gx + 1, k), lerp(-28, gy + 1, k));
    c.save(); c.translate(gx, gy); c.rotate(-(1 - k) * .6); drawNartexGun(c, { len: 62, charge: true });
    c.fillStyle = '#2b2f36'; rrect(c, 14, -9, 14, 5, 2); c.fill(); // 조준경
    c.fillStyle = '#7ffcff'; c.shadowColor = '#7ffcff'; c.shadowBlur = 10; ell(c, 27, -6.5, 1.8, 1.8); c.fill(); c.shadowBlur = 0;
    c.restore();
    arm(lerp(6, 24, k), lerp(-26, gy + 1, k));
    return;
  }
  if (st.shoot) {
    // 원거리: 총구를 앞으로 겨눔 + 반동
    const k = st.shootK || 0, recoil = k * 6;
    arm(14 - recoil, -33 - bob);
    c.save(); c.translate(12 - recoil, -33 - bob); c.rotate(-k * .12); drawNartexGun(c, { flash: k, charge: true }); c.restore();
    return;
  }
  if (st.climb) {
    c.beginPath(); c.moveTo(-5, -36 - bob); c.lineTo(-7, -52 + Math.sin(st.t * 10) * 4); c.moveTo(5, -36); c.lineTo(7, -52 - Math.sin(st.t * 10) * 4); c.stroke();
    c.save(); c.translate(-12, -20 - bob); c.rotate(-1.3); drawNartexGun(c, { len: 50 }); c.restore();
    return;
  }
  // 평상시: 손에 든 우산 총 (총구를 아래로)
  const sw = Math.sin((st.t || 0) * 16) * (st.run || 0) * 5;
  arm(5 + sw, -24 - bob);
  c.save(); c.translate(5 + sw, -24 - bob); c.rotate(st.air ? 0.4 : 1.05 + sw * .02); drawNartexGun(c, { len: 50 }); c.restore();
}

// ----- 테우스 (AI 길잡이) -----
function drawTeus(c, x, y, t, o = {}) {
  c.save(); c.translate(x, y); c.scale(o.face || 1, 1);
  const red = o.red;
  // 추진 광
  const g = c.createRadialGradient(0, 14, 0, 0, 14, 16);
  g.addColorStop(0, red ? 'rgba(255,80,80,.8)' : 'rgba(95,243,255,.8)'); g.addColorStop(1, 'rgba(95,243,255,0)');
  c.fillStyle = g; ell(c, 0, 16, 10, 12 + Math.sin(t * 20) * 2); c.fill();
  // 꼬리 리본
  c.strokeStyle = '#f2c14e'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-8, 4); c.quadraticCurveTo(-18, 8 + Math.sin(t * 6) * 4, -24, 4 + Math.sin(t * 6 + 1) * 6); c.stroke();
  // 몸통
  c.fillStyle = red ? '#ffb3b3' : PAL.teus; ell(c, 0, 2, 12, 11); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; c.stroke();
  // 바이저
  c.fillStyle = '#20303a'; rrect(c, -3, -2, 14, 8, 4); c.fill();
  c.fillStyle = red ? '#ff4d5e' : PAL.holo; c.shadowColor = c.fillStyle; c.shadowBlur = 8;
  if (o.dizzy) { c.font = '700 9px sans-serif'; c.fillText('x_x', -2, 5); }
  else { c.fillRect(2, 0, 3, 4); c.fillRect(7, 0, 3, 4); }
  c.shadowBlur = 0;
  // 페도라 모자
  c.fillStyle = PAL.hatD; ell(c, 0, -7, 17, 4); c.fill();
  c.fillStyle = PAL.hat;
  c.beginPath(); c.moveTo(-10, -8); c.quadraticCurveTo(-11, -22, 0, -21); c.quadraticCurveTo(11, -22, 10, -8); c.closePath(); c.fill();
  c.fillStyle = '#3a2416'; c.fillRect(-10, -11, 20, 3);
  c.restore();
}

// ----- 일반 치비 캐릭터 (NPC) -----
function drawChibi(c, x, y, face, o, t = 0) {
  c.save(); c.translate(x, y); c.scale(face, 1);
  const breathe = Math.sin(t * 2) * 1;
  const sit = o.sit;
  const bodyTop = sit ? -30 : -38;
  // 다리
  c.strokeStyle = o.pants || '#2a2a33'; c.lineWidth = 5; c.lineCap = 'round';
  if (sit) { c.beginPath(); c.moveTo(-3, -18); c.lineTo(10, -16); c.lineTo(12, -2); c.moveTo(4, -18); c.lineTo(16, -14); c.stroke(); }
  else { c.beginPath(); c.moveTo(-4, -16); c.lineTo(-4, -2); c.moveTo(4, -16); c.lineTo(4, -2); c.stroke(); }
  // 몸
  c.fillStyle = o.outfit;
  rrect(c, -10, bodyTop - breathe, 20, 24, 6); c.fill();
  if (o.coat) { c.fillStyle = o.coat; c.beginPath(); c.moveTo(-11, bodyTop - breathe); c.lineTo(-14, -12); c.lineTo(-4, -12); c.lineTo(-2, bodyTop); c.fill(); c.beginPath(); c.moveTo(11, bodyTop - breathe); c.lineTo(14, -12); c.lineTo(4, -12); c.lineTo(2, bodyTop); c.fill(); }
  // 소품
  if (o.rifle) {
    c.strokeStyle = '#30323a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -6); c.lineTo(10, -62); c.stroke();
    c.fillStyle = '#30323a'; c.fillRect(2, -52, 8, 4);
  }
  if (o.goggles) { /* 머리에서 그림 */ }
  // 머리
  const hy = bodyTop - 14 - breathe;
  c.fillStyle = o.skin || PAL.skin; ell(c, 0, hy, 14, 14); c.fill();
  c.fillStyle = o.hair;
  if (o.hairStyle === 'spiky') {
    c.beginPath(); c.moveTo(-15, hy);
    for (let i = 0; i <= 6; i++) c.lineTo(-15 + i * 5, hy - 14 - (i % 2 ? 8 : 0));
    c.lineTo(15, hy); c.lineTo(12, hy - 6); c.lineTo(-12, hy - 6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-15, hy - 4); c.lineTo(-17, hy + 10); c.lineTo(-10, hy); c.fill();
  } else if (o.hairStyle === 'bob') {
    c.beginPath(); c.arc(0, hy - 1, 16, Math.PI * .95, Math.PI * 2.05); c.lineTo(15, hy + 9); c.lineTo(9, hy + 8); c.lineTo(9, hy - 4); c.lineTo(-12, hy - 4); c.lineTo(-12, hy + 9); c.lineTo(-16, hy + 9); c.closePath(); c.fill();
  } else if (o.hairStyle === 'messy') {
    c.beginPath(); c.arc(0, hy - 3, 15, Math.PI, Math.PI * 2); c.fill();
    for (let i = 0; i < 5; i++) { ell(c, -12 + i * 6, hy - 14 + (i % 2) * 2, 5, 5); c.fill(); }
  } else {
    c.beginPath(); c.arc(0, hy - 2, 15, Math.PI, Math.PI * 2); c.fill();
    c.fillRect(-15, hy - 3, 6, 12);
  }
  if (o.goggles) { c.fillStyle = '#c9a24b'; c.fillRect(-13, hy - 9, 26, 4); c.fillStyle = '#7fd8ff'; ell(c, -4, hy - 7, 3.5, 3); c.fill(); ell(c, 5, hy - 7, 3.5, 3); c.fill(); }
  c.fillStyle = PAL.eye;
  if (o.closedEyes) c.fillRect(4, hy + 2, 5, 1.5);
  else { ell(c, 6.5, hy + 2, 2, 2.8); c.fill(); }
  if (o.blush) { c.fillStyle = 'rgba(255,120,120,.35)'; ell(c, 4, hy + 7, 3, 1.6); c.fill(); }
  c.restore();
}
const NPC_LOOK = {
  eon: { hair: '#f3d36a', hairStyle: 'spiky', outfit: '#2f4f9e', coat: '#f2efe6', pants: '#22305a' },
  arron: { hair: '#4a2f5e', hairStyle: 'bob', outfit: '#c2407e', pants: '#2b2230', rifle: true },
  elyum: { hair: '#5fae6a', hairStyle: 'messy', outfit: '#3f7b4a', pants: '#3b3b44', goggles: true, blush: true },
};

// ----- 헬테 (보스) -----
function drawHelte(c, x, y, face, st) {
  const t = st.t || 0;
  c.save(); c.translate(x, y);
  if (st.alpha !== undefined) c.globalAlpha = st.alpha;
  if (st.flash) c.filter = 'brightness(2.2)';
  c.scale(face, 1);
  const lean = st.dash ? 0.35 : 0;
  c.rotate(lean);
  // 외투 자락
  const flap = Math.sin(t * 8) * 3 + (st.dash ? -14 : 0);
  c.fillStyle = PAL.helteCoatD;
  c.beginPath(); c.moveTo(-10, -42); c.lineTo(-18 + flap, -6); c.lineTo(10, -8); c.lineTo(10, -42); c.fill();
  // 다리
  c.strokeStyle = '#2c2a26'; c.lineWidth = 5; c.lineCap = 'round';
  const k = st.run ? Math.sin(t * 18) * 7 : 0;
  c.beginPath(); c.moveTo(-3, -16); c.lineTo(-3 + k, -1); c.moveTo(5, -16); c.lineTo(5 - k, -1); c.stroke();
  // 몸
  c.fillStyle = PAL.helteCoat; rrect(c, -11, -46, 22, 32, 6); c.fill();
  c.fillStyle = '#e8e2cf'; c.fillRect(-3, -46, 6, 16);
  c.fillStyle = '#d4af37'; c.fillRect(-11, -24, 22, 3);
  // 쌍검
  const bl = (ang, ox) => {
    c.save(); c.translate(ox, -32); c.rotate(ang);
    c.strokeStyle = '#3a3a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(8, 0); c.stroke();
    c.strokeStyle = st.glow ? '#9dffb8' : '#dfe8ee'; c.lineWidth = 2;
    if (st.glow) { c.shadowColor = '#6dff9a'; c.shadowBlur = 14; }
    c.beginPath(); c.moveTo(8, 0); c.lineTo(46, 0); c.stroke(); c.shadowBlur = 0; c.restore();
  };
  const sw = st.swing;
  if (sw !== undefined) { bl(lerp(-1.8, 1.2, sw), 6); bl(lerp(1.5, -1.0, sw), -4); }
  else if (st.dash) { bl(2.6, 4); bl(2.9, -4); }
  else { bl(0.9 + Math.sin(t * 2) * .05, 8); bl(2.3, -6); }
  // 머리
  const hy = -58;
  c.fillStyle = PAL.skin; ell(c, 0, hy, 13, 13); c.fill();
  c.fillStyle = PAL.helteHair;
  c.beginPath(); c.arc(0, hy - 2, 15, Math.PI * .9, Math.PI * 2.1); c.lineTo(15, hy + 10); c.lineTo(8, hy + 6); c.lineTo(8, hy - 6); c.lineTo(-10, hy - 5); c.lineTo(-13, hy + 12); c.lineTo(-17, hy + 8); c.closePath(); c.fill();
  c.fillStyle = PAL.eye;
  if (st.down) c.fillRect(3, hy + 2, 6, 1.5); else { ell(c, 6, hy + 2, 2, 2.6); c.fill(); }
  c.restore();
  c.filter = 'none'; c.globalAlpha = 1;
}

// ----- 판도라 로봇 -----
function drawPandora(c, x, y, face, st) {
  const t = st.t || 0;
  c.save(); c.translate(x, y); c.scale(face, 1);
  if (st.flash) c.filter = 'brightness(2.5)';
  if (st.holo) { c.globalAlpha = .75; }
  const col = st.holo ? 'rgba(95,243,255,.25)' : PAL.pandora, colD = st.holo ? 'rgba(95,243,255,.5)' : PAL.pandoraD;
  const stroke = st.holo ? PAL.holo : '#4a5160';
  const step = st.walk ? Math.sin(t * 10) * 5 : 0;
  c.strokeStyle = stroke; c.lineWidth = 2;
  // 다리
  c.fillStyle = colD;
  c.fillRect(-14 + step, -14, 8, 14); c.fillRect(6 - step, -14, 8, 14);
  if (st.holo) { c.strokeRect(-14 + step, -14, 8, 14); c.strokeRect(6 - step, -14, 8, 14); }
  // 몸통
  c.fillStyle = col; rrect(c, -20, -56, 40, 44, 8); c.fill(); c.stroke();
  c.fillStyle = colD; c.fillRect(-20, -26, 40, 5);
  // 눈
  const eyeGlow = st.charge ? 1 : .6 + Math.sin(t * 5) * .2;
  c.fillStyle = st.holo ? PAL.holo : PAL.eyeRed; c.shadowColor = c.fillStyle; c.shadowBlur = 12 * eyeGlow;
  rrect(c, 0, -46, 16, 6, 3); c.fill(); c.shadowBlur = 0;
  // 팔(칼날)
  c.save(); c.translate(14, -34); c.rotate(st.atk ? -0.9 + st.atk * 2.2 : 0.5);
  c.fillStyle = colD; c.fillRect(0, -3, 26, 6); c.fillStyle = st.holo ? PAL.holo : '#eef2f7'; c.fillRect(20, -2, 16, 4);
  c.restore();
  // 송신탑 베리어 반짝임
  if (!st.holo && st.barrier) { c.strokeStyle = 'rgba(110,170,255,.35)'; c.lineWidth = 2; ell(c, 0, -32, 30, 36); c.stroke(); }
  // 안테나
  c.strokeStyle = stroke; c.beginPath(); c.moveTo(-10, -56); c.lineTo(-14, -66); c.stroke();
  c.fillStyle = st.holo ? PAL.holo : PAL.eyeRed; ell(c, -14, -67, 2.5, 2.5); c.fill();
  c.restore(); c.filter = 'none';
}

function drawDrone(c, x, y, face, st) {
  const t = st.t || 0;
  c.save(); c.translate(x, y); c.scale(face, 1);
  if (st.flash) c.filter = 'brightness(2.5)';
  c.strokeStyle = '#4a5160'; c.lineWidth = 2;
  // 프로펠러
  c.fillStyle = 'rgba(200,210,230,.6)';
  const pw = 14 * Math.abs(Math.sin(t * 40));
  ell(c, -16, -14, pw, 2.5); c.fill(); ell(c, 16, -14, pw, 2.5); c.fill();
  c.beginPath(); c.moveTo(-16, -12); c.lineTo(-8, -4); c.moveTo(16, -12); c.lineTo(8, -4); c.stroke();
  c.fillStyle = PAL.pandora; ell(c, 0, 0, 18, 11); c.fill(); c.stroke();
  c.fillStyle = PAL.eyeRed; c.shadowColor = PAL.eyeRed; c.shadowBlur = st.charge ? 18 : 8;
  ell(c, 6, 1, 5, 5); c.fill(); c.shadowBlur = 0;
  c.restore(); c.filter = 'none';
}

// ----- 소품 -----
function drawCrate(c, x, y, w, h) {
  c.fillStyle = '#8a5d3b'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#5e3d25'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h); c.moveTo(x + w, y); c.lineTo(x, y + h); c.stroke();
}
function drawLamp(c, x, y, t, color = '255,214,140', flicker = 0) {
  const on = flicker ? (Math.sin(t * 37) > -0.6 || Math.sin(t * 7) > 0.3) : true;
  c.strokeStyle = '#1b1612'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x, y); c.stroke();
  c.fillStyle = '#2a2119'; c.beginPath(); c.moveTo(x - 16, y + 12); c.lineTo(x - 7, y); c.lineTo(x + 7, y); c.lineTo(x + 16, y + 12); c.fill();
  if (!on) return;
  const g = c.createRadialGradient(x, y + 14, 0, x, y + 14, 150);
  g.addColorStop(0, `rgba(${color},.55)`); g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g; c.fillRect(x - 150, y - 140, 300, 300);
  c.fillStyle = `rgb(${color})`; ell(c, x, y + 12, 6, 3); c.fill();
}
function drawPasskey(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 3) * 5);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 40);
  g.addColorStop(0, 'rgba(255,220,120,.6)'); g.addColorStop(1, 'rgba(255,220,120,0)');
  c.fillStyle = g; c.fillRect(-40, -40, 80, 80);
  c.rotate(Math.sin(t * 2) * .2);
  c.fillStyle = '#f2c14e'; rrect(c, -14, -9, 28, 18, 4); c.fill();
  c.fillStyle = '#7c5234'; c.fillRect(-8, -3, 16, 6);
  c.fillStyle = '#5ff3ff'; c.fillRect(6, -5, 4, 4);
  c.restore();
}
function drawModuleBox(c, x, y, t, open) {
  c.fillStyle = '#5b4a3a'; c.fillRect(x - 40, y - 34, 80, 6); // 책상
  c.fillRect(x - 36, y - 28, 5, 28); c.fillRect(x + 31, y - 28, 5, 28);
  c.fillStyle = '#e6d3a3'; rrect(c, x - 14, y - 52, 28, 18, 3); c.fill();
  c.fillStyle = '#d06a8a'; c.fillRect(x - 2, y - 52, 4, 18);
  if (!open) { c.fillRect(x - 14, y - 45, 28, 4); c.fillStyle = 'rgba(255,240,180,' + (.4 + Math.sin(t * 4) * .3) + ')'; ell(c, x, y - 58, 10, 4); c.fill(); }
}
// 펄스스톤 결정
function drawCrystal(c, x, y, s, col, t) {
  c.save(); c.translate(x, y);
  c.shadowColor = col; c.shadowBlur = 16 + Math.sin(t * 3) * 6;
  c.fillStyle = col;
  c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .45, 0); c.lineTo(0, s * .6); c.lineTo(-s * .45, 0); c.closePath(); c.fill();
  c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.5)';
  c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .15, 0); c.lineTo(0, s * .6); c.closePath(); c.fill();
  c.restore();
}
// 방향 홀로그램 (노션 레퍼런스: 민트 화살표 + 파란 테두리)
function drawArrowHolo(c, x, y, dir, t, alpha = 1) {
  c.save(); c.translate(x, y + Math.sin(t * 4) * 3); c.globalAlpha = alpha * (.85 + Math.sin(t * 6) * .1);
  const s = 34;
  c.shadowColor = '#5ff3ff'; c.shadowBlur = 16;
  c.fillStyle = 'rgba(176,252,226,.85)'; rrect(c, -s / 2, -s / 2, s, s, 5); c.fill();
  c.strokeStyle = '#1e7bff'; c.lineWidth = 3; c.stroke(); c.shadowBlur = 0;
  c.rotate({ right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[dir]);
  c.fillStyle = '#c9fff0'; c.strokeStyle = '#3f8f7a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-10, -4); c.lineTo(0, -4); c.lineTo(0, -10); c.lineTo(11, 0); c.lineTo(0, 10); c.lineTo(0, 4); c.lineTo(-10, 4); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
// 키 아이콘
function drawKey(c, x, y, label, w = 30, pressed = false) {
  c.fillStyle = pressed ? 'rgba(95,243,255,.9)' : 'rgba(20,40,50,.85)';
  rrect(c, x, y, w, 28, 5); c.fill();
  c.strokeStyle = '#5ff3ff'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = pressed ? '#062028' : '#dffcff'; c.font = font(13, true); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, x + w / 2, y + 15); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}

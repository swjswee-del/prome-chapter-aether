'use strict';
// ===== 테마별 배경 · 지형 아트 (모두 코드로 그림) =====
// THEMES는 world.js에서 선언됨. 여기서는 속성만 채운다. (전역 이름 충돌을 막기 위해 IIFE로 감쌈)
(() => {

// 결정적 해시 (프레임마다 깜빡이지 않도록)
const hr = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const inView = (r, cam, m = 80) => r.x + r.w > cam.x - m && r.x < cam.x + W + m && r.y + r.h > cam.y - m && r.y < cam.y + H + m;

// ----- 패턴 캐시 -----
const _pat = {};
function makePattern(key, w, h, fn) {
  if (_pat[key]) return _pat[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  _pat[key] = ctx.createPattern(cv, 'repeat');
  return _pat[key];
}
// 화면 좌표에서 패턴을 패럴랙스로 채우기
function fillPar(c, pat, ox, oy, x, y, w, h) {
  c.save(); c.translate(-ox, -oy); c.fillStyle = pat; c.fillRect(x + ox, y + oy, w, h); c.restore();
}

function brickPattern(key, base, mortar, cols) {
  return makePattern(key, 96, 48, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    let i = 0;
    for (let row = 0; row < 2; row++) {
      const off = row ? 24 : 0;
      for (let bx = -48; bx < w + 48; bx += 48) {
        const col = cols[Math.floor(hr(++i + row * 9) * cols.length)];
        g.fillStyle = col;
        g.fillRect(bx + off + 2, row * 24 + 2, 44, 20);
        g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(bx + off + 2, row * 24 + 2, 44, 3);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(bx + off + 2, row * 24 + 19, 44, 3);
      }
    }
    g.fillStyle = base; g.globalAlpha = .08;
    for (let k = 0; k < 40; k++) g.fillRect(hr(k * 3) * w, hr(k * 5 + 1) * h, 2, 2);
    g.globalAlpha = 1;
  });
}
const soilPattern = () => makePattern('soil', 128, 128, (g, w, h) => {
  g.fillStyle = '#3f2c20'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 90; k++) {
    g.fillStyle = ['#4d3727', '#33231a', '#5a4130', '#2b1d15'][k % 4];
    g.beginPath(); g.ellipse(hr(k) * w, hr(k + 50) * h, 2 + hr(k + 9) * 6, 1.5 + hr(k + 7) * 3, hr(k + 3) * 3, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
  for (let y = 20; y < h; y += 42) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 6, w * .6, y - 6, w, y); g.stroke(); }
});
const rockPattern = () => makePattern('rock', 128, 128, (g, w, h) => {
  g.fillStyle = '#1d1f27'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 40; k++) {
    g.fillStyle = ['#262935', '#181a21', '#2d303c', '#20222b'][k % 4];
    g.beginPath(); g.ellipse(hr(k * 2) * w, hr(k * 2 + 1) * h, 6 + hr(k + 4) * 14, 4 + hr(k + 6) * 9, hr(k) * 3, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5;
  for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(hr(k + 20) * w, hr(k + 21) * h); g.lineTo(hr(k + 22) * w, hr(k + 23) * h); g.stroke(); }
});
const metalPattern = () => makePattern('metal', 80, 80, (g, w, h) => {
  g.fillStyle = '#0c1d21'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(95,243,255,.12)'; g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1);
  g.fillStyle = 'rgba(95,243,255,.25)'; [[6, 6], [w - 8, 6], [6, h - 8], [w - 8, h - 8]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
  g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(0, 0, w, 10);
});
// 홀로그램 격자 (빛 번짐 포함)
const holoGridPattern = () => makePattern('holo', 128, 128, (g, w, h) => {
  g.fillStyle = '#05262a'; g.fillRect(0, 0, w, h);
  const line = (x0, y0, x1, y1) => {
    [[9, .06], [5, .12], [2.5, .35], [1, .9]].forEach(([lw, a]) => {
      g.strokeStyle = `rgba(95,243,255,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    });
  };
  line(0, 1, w, 1); line(1, 0, 1, h); line(0, 65, w, 65); line(65, 0, 65, h);
  const rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .7);
  rg.addColorStop(0, 'rgba(0,0,0,.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
});

// ----- 공통 지형 그리기 -----
function drawWinds(c, world, cam, t, col = '95,243,255') {
  for (const s of world.winds) {
    if (!inView(s, cam)) continue;
    const g = c.createLinearGradient(0, s.y + s.h, 0, s.y);
    g.addColorStop(0, `rgba(${col},.22)`); g.addColorStop(.6, `rgba(${col},.06)`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h);
    const n = Math.max(6, Math.floor(s.w / 26 * s.h / 160));
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const sp = 160 + hr(i + 3) * 220;
      const ph = (t * sp + hr(i + 11) * s.h) % s.h;
      const x = s.x + 8 + hr(i + 7) * (s.w - 16) + Math.sin(t * 2 + i) * 6;
      const y = s.y + s.h - ph, len = 24 + hr(i + 5) * 46;
      const a = Math.sin(clamp(ph / s.h, 0, 1) * Math.PI) * .55;
      c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = 1.5 + hr(i) * 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(t * 3 + i) * 4, y + len); c.stroke();
    }
  }
}
function drawLadders(c, world, cam, rail = '#6b4a2e', rung = '#8a6240') {
  for (const l of world.ladders) {
    if (!inView(l, cam)) continue;
    c.fillStyle = rail; c.fillRect(l.x - 2, l.y - 10, 5, l.h + 10); c.fillRect(l.x + l.w - 3, l.y - 10, 5, l.h + 10);
    c.fillStyle = rung;
    for (let y = l.y + 6; y < l.y + l.h; y += 22) { c.fillRect(l.x, y, l.w, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(l.x, y + 4, l.w, 2); c.fillStyle = rung; }
  }
}
function vignette(c, a = .55, col = '0,0,0') {
  const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
// 고체 블록 (top 장식 콜백)
function eachSolid(world, cam, fn) { for (const s of world.solids) if (inView(s, cam)) fn(s); }
function isGround(s, lv) { return lv.ground !== undefined && lv.ground !== null && s.y === lv.ground && s.h > 200; }

// 점프로 넘어야 하는 장애물 표시: 바닥에 놓인 블록과 구덩이 (스토리 모드)
function hazardStripes(c, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#ffd23f'; c.fillRect(x, y, w, h);
  c.fillStyle = '#1a1626';
  for (let i = x - h; i < x + w; i += 14) { c.beginPath(); c.moveTo(i, y + h); c.lineTo(i + h, y); c.lineTo(i + h + 7, y); c.lineTo(i + 7, y + h); c.closePath(); c.fill(); }
  c.restore();
}
function obstacleArrow(c, x, y, t) {
  const by = y + Math.sin(t * 5) * 3;
  c.beginPath(); c.moveTo(x, by - 12); c.lineTo(x + 11, by); c.lineTo(x + 4, by); c.lineTo(x + 4, by + 7); c.lineTo(x - 4, by + 7); c.lineTo(x - 4, by); c.lineTo(x - 11, by); c.closePath();
  c.strokeStyle = '#1a1626'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#ffd23f'; c.fill();
}
function drawObstacleMarks(c, world, cam) {
  const lv = world.lv, gy = lv.ground;
  if (gy === undefined || gy === null) return;
  const t = world.t, glow = .55 + .45 * Math.sin(t * 4);
  c.save();
  for (const s of world.solids) {
    if (s.y >= gy || Math.abs(s.y + s.h - gy) > 4 || s.h > 140 || s.w > 300 || !inView(s, cam)) continue;
    c.strokeStyle = `rgba(255,210,63,${.18 + .22 * glow})`; c.lineWidth = 11; c.strokeRect(s.x, s.y, s.w, s.h);
    c.strokeStyle = '#1a1626'; c.lineWidth = 6; c.strokeRect(s.x, s.y, s.w, s.h);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5; c.strokeRect(s.x, s.y, s.w, s.h);
    hazardStripes(c, s.x + 2, s.y + 2, s.w - 4, 8);
    obstacleArrow(c, s.x + s.w / 2, s.y - 18, t);
  }
  const segs = lv.groundSegs || [];
  for (let i = 0; i + 1 < segs.length; i++) {
    const x0 = segs[i][1], x1 = segs[i + 1][0];
    if (world.ladders.some(l => l.x < x1 && l.x + l.w > x0) || x1 < cam.x - 60 || x0 > cam.x + W + 60) continue; // 사다리 구멍은 제외
    for (const [x, dir] of [[x0, -1], [x1, 1]]) {
      const left = dir < 0 ? x - 34 : x;
      c.fillStyle = '#1a1626'; c.fillRect(left - 2, gy - 3, 38, 13);
      hazardStripes(c, left, gy - 1, 34, 9);
      c.fillStyle = `rgba(255,210,63,${.35 + .4 * glow})`; c.fillRect(dir < 0 ? x - 3 : x, gy, 3, 60);
      obstacleArrow(c, x + dir * 17, gy - 22, t);
    }
  }
  c.restore();
}

window.drawObstacleMarks = drawObstacleMarks; // world.js 에서 호출 (이 파일은 즉시실행 함수 안)

// 제니스 (하늘섬) — 색조를 입혀 캐시
const _isl = {};
function islandCanvas(tint, scale) {
  const key = tint + scale;
  if (_isl[key]) return _isl[key];
  const im = IMG.island; if (!im) return null;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(im.width * scale); cv.height = Math.ceil(im.height * scale);
  const g = cv.getContext('2d');
  g.drawImage(im, 0, 0, cv.width, cv.height);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, cv.width, cv.height);
  _isl[key] = cv; return cv;
}
function drawZenith(c, x, y, t, scale, tint, glowCol) {
  const bob = Math.sin(t * .6) * 6;
  const cv = islandCanvas(tint, scale);
  const w = cv ? cv.width : 300 * scale / .35, h = cv ? cv.height : 200 * scale / .35;
  const cx = x + w / 2, cy = y + h / 2 + bob;
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, w * .9);
  g.addColorStop(0, `rgba(${glowCol},.35)`); g.addColorStop(1, `rgba(${glowCol},0)`);
  c.fillStyle = g; c.fillRect(cx - w, cy - w, w * 2, w * 2);
  if (cv) c.drawImage(cv, x, y + bob);
  else { // 이미지가 없을 때 대체 실루엣
    c.fillStyle = '#3a2a3a'; c.beginPath(); c.moveTo(x, cy); c.lineTo(x + w, cy); c.lineTo(cx, y + h + bob); c.closePath(); c.fill();
    c.fillRect(x + w * .2, cy - h * .3, w * .6, h * .3);
  }
  // 부유석 5개 (초록 · 노랑 · 빨강 · 곤색 · 파랑)
  const stones = [['#6dff9a', -0.9], ['#ffd75e', 0.35], ['#ff5d6c', 1.6], ['#3b4fa8', 2.9], ['#5aa8ff', 0]];
  stones.forEach(([col, a], i) => {
    if (i === 4) { drawCrystal(c, cx, y - 10 + bob + Math.sin(t * 1.2) * 4, 9 * scale / .35, col, t); return; }
    const ang = a + t * .15;
    drawCrystal(c, cx + Math.cos(ang) * w * .62, cy - h * .1 + Math.sin(ang) * h * .35, 6 * scale / .35, col, t + i);
  });
}
// 송신탑 (격자 철탑)
function drawTower(c, x, base, h, t, i, col) {
  c.strokeStyle = col; c.lineWidth = 2;
  const top = base - h, bw = h * .16, tw = 6;
  c.beginPath(); c.moveTo(x - bw, base); c.lineTo(x - tw, top); c.moveTo(x + bw, base); c.lineTo(x + tw, top); c.stroke();
  c.lineWidth = 1;
  const seg = 7;
  for (let k = 0; k < seg; k++) {
    const y0 = base - h * k / seg, y1 = base - h * (k + 1) / seg;
    const w0 = lerp(bw, tw, k / seg), w1 = lerp(bw, tw, (k + 1) / seg);
    c.beginPath(); c.moveTo(x - w0, y0); c.lineTo(x + w1, y1); c.moveTo(x + w0, y0); c.lineTo(x - w1, y1); c.moveTo(x - w1, y1); c.lineTo(x + w1, y1); c.stroke();
  }
  c.lineWidth = 2; c.beginPath(); c.moveTo(x - 22, top + 14); c.lineTo(x + 22, top + 14); c.moveTo(x - 14, top + 30); c.lineTo(x + 14, top + 30); c.stroke();
  c.beginPath(); c.moveTo(x, top); c.lineTo(x, top - 16); c.stroke();
  const on = Math.sin(t * 3 + i * 1.7) > 0.2;
  if (on) { c.fillStyle = '#ff3d4f'; c.shadowColor = '#ff3d4f'; c.shadowBlur = 14; c.beginPath(); c.arc(x, top - 17, 3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0; }
}

// =====================================================================
// 1. 본부 회의장 (hq)
// =====================================================================
THEMES.hq = {
  bg(c, cam, t, lv, world) {
    const par = .85, ox = cam.x * par, oy = cam.y;
    const soilH = 170 - oy;
    // 흙 천장
    fillPar(c, soilPattern(), ox * .9, oy, 0, 0, W, Math.max(0, soilH));
    const sg = c.createLinearGradient(0, soilH - 40, 0, soilH);
    sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = sg; c.fillRect(0, soilH - 40, W, 40);
    // 벽돌 벽
    const bp = brickPattern('hqbrick', '#000', '#17151c', ['#2c2a36', '#33303b', '#2a2630', '#3a302c', '#302a2a']);
    fillPar(c, bp, ox, oy, 0, soilH, W, H - soilH);
    // 천장 들보
    c.fillStyle = '#3b2a1e'; c.fillRect(0, soilH - 6, W, 16);
    c.fillStyle = '#251a12'; c.fillRect(0, soilH + 10, W, 4);
    for (let k = Math.floor(ox / 300) - 1; k < (ox + W) / 300 + 1; k++) {
      const x = k * 300 - ox + 40;
      c.fillStyle = '#2e2117'; c.fillRect(x, soilH - 6, 18, 470);
      c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(x, soilH - 6, 4, 470);
    }
    // 벽 장식 — 작전 칠판 · 지도 (오리지널)
    for (let k = Math.floor(ox / 1100) - 1; k < (ox + W) / 1100 + 1; k++) {
      const x = k * 1100 - ox + 520, y = 300 - oy;
      if (hr(k + 40) < .5) {
        c.fillStyle = '#5a3f2b'; c.fillRect(x - 6, y - 6, 192, 122);
        c.fillStyle = '#1f3a2c'; c.fillRect(x, y, 180, 110);
        c.strokeStyle = 'rgba(230,240,220,.55)'; c.lineWidth = 2;
        // ▲ 제니스 / ▽ 나디르 도식
        c.beginPath(); c.moveTo(x + 40, y + 52); c.lineTo(x + 70, y + 18); c.lineTo(x + 100, y + 52); c.closePath(); c.stroke();
        c.beginPath(); c.moveTo(x + 40, y + 58); c.lineTo(x + 70, y + 92); c.lineTo(x + 100, y + 58); c.closePath(); c.stroke();
        c.beginPath(); c.moveTo(x + 112, y + 30); c.lineTo(x + 160, y + 30); c.moveTo(x + 112, y + 46); c.lineTo(x + 150, y + 46); c.moveTo(x + 112, y + 76); c.lineTo(x + 165, y + 76); c.stroke();
        c.fillStyle = '#e9c46a'; c.fillRect(x + 20, y + 112, 16, 4);
      } else {
        c.fillStyle = '#d9c9a3'; c.fillRect(x, y, 150, 100);
        c.strokeStyle = 'rgba(80,50,30,.6)'; c.lineWidth = 1.5;
        for (let j = 0; j < 6; j++) { c.beginPath(); c.moveTo(x + 10 + hr(k * 9 + j) * 130, y + 10 + hr(k * 7 + j) * 80); c.lineTo(x + 10 + hr(k * 5 + j + 3) * 130, y + 10 + hr(k * 3 + j + 1) * 80); c.stroke(); }
        c.fillStyle = '#c94b57'; c.beginPath(); c.arc(x + 75, y + 50, 5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7a3b2b'; [[8, 8], [138, 8], [8, 88], [138, 88]].forEach(([a, b]) => c.fillRect(x + a, y + b, 4, 4));
      }
    }
    // 벽 하단 어둠
    const fl = (lv.ground ?? 600) - oy;
    const g = c.createLinearGradient(0, fl - 120, 0, fl);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = g; c.fillRect(0, fl - 120, W, 120);
  },
  world(c, cam, t, lv, world) {
    const red = world.alarm > 0;
    for (let x = 210; x < lv.w; x += 420) {
      if (x < cam.x - 200 || x > cam.x + W + 200) continue;
      drawLamp(c, x, 236, t, red ? '255,60,60' : '255,214,140', red ? 1 : 0);
    }
    drawSolidsWood(c, world, cam, lv);
    for (const s of world.oneway) {
      if (!inView(s, cam)) continue;
      c.fillStyle = '#7a5538'; c.fillRect(s.x, s.y, s.w, 10);
      c.fillStyle = '#5a3d27'; c.fillRect(s.x, s.y + 10, s.w, 4);
      c.fillStyle = '#3e2a1b'; c.fillRect(s.x + 8, s.y + 14, 6, 18); c.fillRect(s.x + s.w - 14, s.y + 14, 6, 18);
    }
    drawLadders(c, world, cam);
    drawWinds(c, world, cam, t);
  },
  fg(c) { vignette(c, .5, '10,5,0'); c.fillStyle = 'rgba(255,170,80,.04)'; c.fillRect(0, 0, W, H); },
};
// 나무 바닥 + 흙
function drawSolidsWood(c, world, cam, lv) {
  eachSolid(world, cam, s => {
    const x0 = Math.max(s.x, cam.x - 20), x1 = Math.min(s.x + s.w, cam.x + W + 20);
    const y1 = Math.min(s.y + s.h, cam.y + H + 20);
    c.fillStyle = soilPattern(); c.fillRect(x0, s.y, x1 - x0, y1 - s.y);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0, s.y, x1 - x0, y1 - s.y);
    // 판자
    c.fillStyle = '#6e4a31'; c.fillRect(x0, s.y, x1 - x0, 16);
    c.fillStyle = '#8a5f40'; c.fillRect(x0, s.y, x1 - x0, 3);
    c.fillStyle = '#3d2818'; c.fillRect(x0, s.y + 16, x1 - x0, 4);
    c.fillStyle = 'rgba(0,0,0,.35)';
    for (let x = Math.floor(x0 / 64) * 64; x < x1; x += 64) if (x >= s.x) c.fillRect(x, s.y + 2, 2, 14);
    if (!isGround(s, lv)) { c.strokeStyle = '#3d2818'; c.lineWidth = 2; c.strokeRect(s.x + 1, s.y + 1, s.w - 2, Math.min(s.h, y1 - s.y) - 2); }
  });
}

// =====================================================================
// 2. 숨겨진 방 (hidden)
// =====================================================================
THEMES.hidden = {
  bg(c, cam, t, lv) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b0c12'); g.addColorStop(.6, '#15171f'); g.addColorStop(1, '#0a0b10');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 먼 바위 (패럴랙스 .45)
    const ox = cam.x * .45;
    for (let k = Math.floor(ox / 160) - 2; k < (ox + W) / 160 + 2; k++) {
      const x = k * 160 - ox, y = 120 + hr(k) * 380 - cam.y * .45;
      c.fillStyle = ['#1a1c25', '#20222d', '#16181f'][Math.floor(hr(k + 3) * 3)];
      c.beginPath(); c.ellipse(x, y, 60 + hr(k + 1) * 80, 30 + hr(k + 2) * 50, hr(k + 4), 0, Math.PI * 2); c.fill();
    }
    // 천장 바위 + 뿌리 (패럴랙스 .8)
    const o2 = cam.x * .8;
    c.fillStyle = '#121319';
    c.beginPath(); c.moveTo(0, 0);
    for (let x = -40; x <= W + 40; x += 40) { const k = Math.floor((x + o2) / 40); c.lineTo(x - (o2 % 40), 50 + hr(k) * 60 - cam.y * .8); }
    c.lineTo(W, 0); c.closePath(); c.fill();
    c.lineCap = 'round';
    for (let k = Math.floor(o2 / 230) - 1; k < (o2 + W) / 230 + 1; k++) {
      const x = k * 230 - o2 + hr(k) * 100, len = 90 + hr(k + 9) * 160;
      const sw = Math.sin(t * .7 + k) * 4;
      c.strokeStyle = '#3a2a1c'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, 60 - cam.y * .8); c.bezierCurveTo(x + 18 + sw, 60 + len * .4, x - 16 + sw, 60 + len * .7, x + 6 + sw * 1.5, 60 + len - cam.y * .8); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, 90 - cam.y * .8); c.quadraticCurveTo(x + 30, 110, x + 26 + sw, 150 - cam.y * .8); c.stroke();
    }
  },
  world(c, cam, t, lv, world) {
    // 구덩이 바닥의 희미한 바람 빛
    for (const s of world.winds) {
      if (!inView(s, cam)) continue;
      const by = s.y + s.h;
      const g = c.createRadialGradient(s.x + s.w / 2, by, 0, s.x + s.w / 2, by, s.w * .8);
      g.addColorStop(0, 'rgba(95,243,255,.35)'); g.addColorStop(1, 'rgba(95,243,255,0)');
      c.fillStyle = g; c.fillRect(s.x - s.w * .3, by - s.w * .8, s.w * 1.6, s.w * .8 + 40);
    }
    eachSolid(world, cam, s => {
      const y1 = Math.min(s.y + s.h, cam.y + H + 40);
      c.fillStyle = rockPattern(); c.fillRect(s.x, s.y, s.w, y1 - s.y);
      // 울퉁불퉁한 윗면 + 이끼
      c.fillStyle = '#2b2e3a';
      c.beginPath(); c.moveTo(s.x, s.y + 10);
      for (let x = s.x; x <= s.x + s.w; x += 24) c.lineTo(x, s.y - 2 + hr(x * .37) * 6);
      c.lineTo(s.x + s.w, s.y + 10); c.closePath(); c.fill();
      c.fillStyle = 'rgba(90,130,80,.55)';
      for (let x = s.x + 6; x < s.x + s.w - 6; x += 18) if (hr(x * .11) > .55) c.fillRect(x, s.y - 2, 8 + hr(x) * 10, 3);
      // 벼랑 면 (구덩이 쪽 그림자)
      const sh = c.createLinearGradient(s.x, 0, s.x + 30, 0);
      sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = sh; c.fillRect(s.x, s.y + 6, 30, y1 - s.y);
      const sh2 = c.createLinearGradient(s.x + s.w, 0, s.x + s.w - 30, 0);
      sh2.addColorStop(0, 'rgba(0,0,0,.45)'); sh2.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = sh2; c.fillRect(s.x + s.w - 30, s.y + 6, 30, y1 - s.y);
      c.strokeStyle = 'rgba(140,150,170,.25)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(s.x + 1, s.y + 4); c.lineTo(s.x + 1, Math.min(y1, s.y + 260)); c.moveTo(s.x + s.w - 1, s.y + 4); c.lineTo(s.x + s.w - 1, Math.min(y1, s.y + 260)); c.stroke();
      // 낡은 상자 장식
      if (s.w > 500) {
        for (let x = s.x + 180; x < s.x + s.w - 180; x += 640) {
          if (x < cam.x - 120 || x > cam.x + W + 120) continue;
          drawCrate(c, x, s.y - 44, 44, 44);
          if (hr(x) > .4) drawCrate(c, x + 50, s.y - 34, 34, 34);
          c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, s.y - 44, 90, 44);
        }
      }
    });
    for (const s of world.oneway) {
      if (!inView(s, cam)) continue;
      c.fillStyle = '#2b2e3a'; rrect(c, s.x, s.y, s.w, 16, 5); c.fill();
      c.fillStyle = 'rgba(90,130,80,.5)'; c.fillRect(s.x + 4, s.y - 1, s.w - 8, 3);
      c.fillStyle = '#1b1d25'; c.beginPath(); c.moveTo(s.x + 6, s.y + 14); c.lineTo(s.x + s.w / 2, s.y + 40); c.lineTo(s.x + s.w - 6, s.y + 14); c.fill();
    }
    drawLadders(c, world, cam, '#4a3826', '#5e4630');
    drawWinds(c, world, cam, t);
  },
  fg(c) { vignette(c, .6); },
};

// =====================================================================
// 3. 본부 복도 (corridor)
// =====================================================================
THEMES.corridor = {
  bg(c, cam, t, lv, world) {
    const par = .9, ox = cam.x * par, oy = cam.y;
    const bp = brickPattern('corbrick', '#000', '#1a1512', ['#3a2c26', '#43332b', '#35281f', '#2f2a2e', '#3d3029']);
    fillPar(c, bp, ox, oy, 0, 0, W, H);
    // 아치형 천장 그림자
    const cg = c.createLinearGradient(0, 0, 0, 230 - oy);
    cg.addColorStop(0, 'rgba(0,0,0,.75)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = cg; c.fillRect(0, 0, W, Math.max(0, 230 - oy));
    // 아치 기둥
    for (let k = Math.floor(ox / 360) - 1; k < (ox + W) / 360 + 1; k++) {
      const x = k * 360 - ox;
      c.fillStyle = '#231a15'; c.fillRect(x - 14, 0, 28, H);
      c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(x - 14, 0, 5, H);
      c.strokeStyle = '#231a15'; c.lineWidth = 16;
      c.beginPath(); c.arc(x + 180, 220 - oy, 180, Math.PI, Math.PI * 2); c.stroke();
    }
    // 포스터 (오리지널)
    for (let k = Math.floor(ox / 780) - 1; k < (ox + W) / 780 + 1; k++) {
      const x = k * 780 - ox + 250, y = 330 - oy, r = hr(k + 77);
      c.save(); c.translate(x, y); c.rotate((r - .5) * .08);
      if (r < .5) {
        c.fillStyle = '#d8ccb0'; c.fillRect(0, 0, 90, 120);
        c.fillStyle = '#7c2b2b'; c.fillRect(6, 6, 78, 26);
        c.fillStyle = '#f2e6c9'; c.font = font(13, true); c.fillText('아다마스', 18, 24);
        c.strokeStyle = '#3a2a1c'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(45, 44); c.lineTo(70, 92); c.lineTo(20, 92); c.closePath(); c.stroke();
        c.beginPath(); c.arc(45, 74, 8, 0, Math.PI * 2); c.stroke();
      } else {
        c.fillStyle = '#e9c46a'; c.fillRect(0, 10, 110, 70);
        c.fillStyle = '#222'; c.fillRect(0, 10, 110, 8); c.fillRect(0, 72, 110, 8);
        c.font = font(14, true); c.fillText('펄스스톤 주의', 10, 62);
        c.beginPath(); c.moveTo(55, 23); c.lineTo(64, 40); c.lineTo(46, 40); c.closePath(); c.fill();
      }
      c.restore();
    }
    // 바닥 근처 어둠
    const fl = (lv.ground ?? 600) - oy;
    const g = c.createLinearGradient(0, fl - 100, 0, fl);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
    c.fillStyle = g; c.fillRect(0, fl - 100, W, 100);
  },
  world(c, cam, t, lv, world) {
    const red = world.alarm > 0;
    // 사다리 수직 갱도
    for (const l of world.ladders) {
      if (!inView(l, cam, 200)) continue;
      const sx = l.x - 34, sw = l.w + 68;
      c.fillStyle = '#0c0907'; c.fillRect(sx, l.y - 40, sw, l.h + 80);
      c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(sx, l.y - 40, 6, l.h + 80);
      c.fillStyle = '#3d2c22'; c.fillRect(sx - 8, l.y - 40, 8, l.h + 80); c.fillRect(sx + sw, l.y - 40, 8, l.h + 80);
    }
    // 천장 배관
    const py = 128;
    const x0 = Math.max(0, cam.x - 40), x1 = Math.min(lv.w, cam.x + W + 40);
    c.fillStyle = '#4a4f57'; c.fillRect(x0, py, x1 - x0, 16);
    c.fillStyle = '#6a7079'; c.fillRect(x0, py + 2, x1 - x0, 3);
    c.fillStyle = '#3a3e45'; c.fillRect(x0, py + 26, x1 - x0, 9);
    for (let x = Math.floor(x0 / 240) * 240; x < x1; x += 240) {
      c.fillStyle = '#2c3036'; c.fillRect(x, py - 3, 14, 22);
      c.fillStyle = '#2c3036'; c.fillRect(x + 120, py + 23, 10, 15);
      if (hr(x) > .6) { c.fillStyle = '#8b2f2f'; c.beginPath(); c.arc(x + 60, py + 8, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5a1f1f'; c.fillRect(x + 58, py - 4, 4, 6); }
    }
    for (let x = 180; x < lv.w; x += 360) {
      if (x < cam.x - 200 || x > cam.x + W + 200) continue;
      drawLamp(c, x, 200, t, red ? '255,60,60' : '255,200,130', red ? 1 : 0);
    }
    // 바닥: 돌 타일
    eachSolid(world, cam, s => {
      const xa = Math.max(s.x, cam.x - 20), xb = Math.min(s.x + s.w, cam.x + W + 20);
      const y1 = Math.min(s.y + s.h, cam.y + H + 20);
      c.fillStyle = '#1f1916'; c.fillRect(xa, s.y, xb - xa, y1 - s.y);
      c.fillStyle = '#4c423b'; c.fillRect(xa, s.y, xb - xa, 14);
      c.fillStyle = '#665a50'; c.fillRect(xa, s.y, xb - xa, 3);
      c.fillStyle = 'rgba(0,0,0,.4)';
      for (let x = Math.floor(xa / 72) * 72; x < xb; x += 72) if (x >= s.x) c.fillRect(x, s.y + 1, 2, 13);
      c.fillStyle = 'rgba(0,0,0,.3)';
      for (let x = Math.floor(xa / 48) * 48; x < xb; x += 48) for (let y = s.y + 30; y < y1; y += 36) c.fillRect(x + ((y / 36) & 1) * 24, y, 30, 2);
      if (!isGround(s, lv)) { c.strokeStyle = '#2a211c'; c.lineWidth = 2; c.strokeRect(s.x + 1, s.y + 1, s.w - 2, Math.min(s.h, y1 - s.y) - 2); }
    });
    // 잔해 (습격 이후)
    if (world.dust > 0 && lv.ground !== undefined) {
      for (let x = 300; x < lv.w - 100; x += 430) {
        if (x < cam.x - 100 || x > cam.x + W + 100) continue;
        const gy = lv.ground;
        c.fillStyle = '#4a3c34';
        c.beginPath(); c.moveTo(x, gy); c.lineTo(x + 14, gy - 18); c.lineTo(x + 34, gy - 12); c.lineTo(x + 52, gy - 26); c.lineTo(x + 70, gy); c.fill();
        c.fillStyle = '#5c4d43'; c.fillRect(x + 20, gy - 8, 18, 8);
      }
    }
    for (const s of world.oneway) {
      if (!inView(s, cam)) continue;
      c.fillStyle = '#555b63'; c.fillRect(s.x, s.y, s.w, 8);
      c.strokeStyle = '#3a3e45'; c.lineWidth = 2;
      for (let x = s.x; x < s.x + s.w; x += 16) { c.beginPath(); c.moveTo(x, s.y + 8); c.lineTo(x + 8, s.y + 14); c.stroke(); }
    }
    drawLadders(c, world, cam, '#6b6f77', '#8a8f98');
    drawWinds(c, world, cam, t);
  },
  front(c, cam, t, lv) {
    // 앞쪽에 늘어진 케이블
    for (let x = 520; x < lv.w; x += 980) {
      if (x < cam.x - 300 || x > cam.x + W + 300) continue;
      c.strokeStyle = 'rgba(15,12,10,.85)'; c.lineWidth = 5;
      const sag = 60 + Math.sin(t * .8 + x) * 4;
      c.beginPath(); c.moveTo(x, 100); c.quadraticCurveTo(x + 110, 100 + sag * 2, x + 220, 104); c.stroke();
    }
  },
  fg(c) { vignette(c, .55, '8,4,0'); },
};

// =====================================================================
// 4. 훈련장 (training)
// =====================================================================
THEMES.training = {
  bg(c, cam, t, lv, world) {
    const glitch = world.alarm > 0;
    c.fillStyle = '#041a1d'; c.fillRect(0, 0, W, H);
    const pat = holoGridPattern(), ox = cam.x * .6, oy = cam.y * .6;
    const flick = glitch ? (Math.sin(t * 43) > -.2 ? .55 + .45 * Math.sin(t * 17) : .1) : 1;
    c.globalAlpha = clamp(flick, 0, 1);
    if (!glitch) fillPar(c, pat, ox, oy, 0, 0, W, H);
    else {
      // 가로 띠마다 어긋나는 글리치
      for (let y = 0; y < H; y += 36) {
        const band = Math.floor(y / 36), k = Math.floor(t * 12);
        const dx = hr(band * 13 + k) > .7 ? (hr(band + k * 3) - .5) * 60 : 0;
        fillPar(c, pat, ox + dx, oy, 0, y, W, 36);
      }
      c.fillStyle = 'rgba(255,40,60,.12)'; for (let i = 0; i < 4; i++) c.fillRect(0, hr(Math.floor(t * 9) + i * 7) * H, W, 3);
    }
    c.globalAlpha = 1;
    // 벽 패널 · 안쪽 어둠
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(2,10,12,.65)'); g.addColorStop(.35, 'rgba(2,10,12,.15)'); g.addColorStop(.85, 'rgba(2,10,12,.25)'); g.addColorStop(1, 'rgba(2,10,12,.7)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 천장 조명 바
    const o2 = cam.x * .85;
    for (let k = Math.floor(o2 / 320) - 1; k < (o2 + W) / 320 + 1; k++) {
      const x = k * 320 - o2 + 60, y = 70 - cam.y * .85;
      const on = !glitch || Math.sin(t * 29 + k * 3) > 0;
      c.fillStyle = on ? (glitch ? '#ff6b78' : '#bffcff') : '#16393d';
      c.shadowColor = c.fillStyle; c.shadowBlur = on ? 20 : 0;
      c.fillRect(x, y, 200, 6); c.shadowBlur = 0;
    }
  },
  world(c, cam, t, lv, world) {
    const glitch = world.alarm > 0;
    const edge = glitch ? '255,80,90' : '95,243,255';
    eachSolid(world, cam, s => {
      const xa = Math.max(s.x, cam.x - 20), xb = Math.min(s.x + s.w, cam.x + W + 20);
      const y1 = Math.min(s.y + s.h, cam.y + H + 20);
      c.fillStyle = metalPattern(); c.fillRect(xa, s.y, xb - xa, y1 - s.y);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(xa, s.y + 20, xb - xa, y1 - s.y - 20);
      c.save(); c.shadowColor = `rgb(${edge})`; c.shadowBlur = 14;
      c.fillStyle = `rgba(${edge},.95)`; c.fillRect(xa, s.y, xb - xa, 3); c.restore();
      c.fillStyle = `rgba(${edge},.18)`; c.fillRect(xa, s.y + 3, xb - xa, 8);
      for (let x = Math.floor(xa / 80) * 80; x < xb; x += 80) {
        if (x < s.x) continue;
        c.fillStyle = '#05161a'; c.fillRect(x, s.y + 3, 2, 30);
        const blink = (Math.sin(t * 3 + x * .05) + 1) / 2;
        c.fillStyle = `rgba(${edge},${.25 + blink * .6})`; c.fillRect(x + 36, s.y + 16, 8, 3);
      }
      if (!isGround(s, lv)) { c.strokeStyle = `rgba(${edge},.5)`; c.lineWidth = 1.5; c.strokeRect(s.x + .5, s.y + .5, s.w - 1, Math.min(s.h, y1 - s.y) - 1); }
    });
    // 홀로그램 발판
    for (const s of world.oneway) {
      if (!inView(s, cam)) continue;
      const shim = .75 + Math.sin(t * 5 + s.x) * .15 * (glitch ? 3 : 1);
      c.save(); c.globalAlpha = clamp(shim, .2, 1);
      const g = c.createLinearGradient(0, s.y, 0, s.y + 26);
      g.addColorStop(0, `rgba(${edge},.45)`); g.addColorStop(1, `rgba(${edge},0)`);
      c.fillStyle = g; c.fillRect(s.x, s.y, s.w, 26);
      c.strokeStyle = `rgba(${edge},.35)`; c.lineWidth = 1;
      for (let x = s.x + 12; x < s.x + s.w; x += 16) { c.beginPath(); c.moveTo(x, s.y + 2); c.lineTo(x, s.y + 12); c.stroke(); }
      c.shadowColor = `rgb(${edge})`; c.shadowBlur = 16; c.fillStyle = `rgba(${edge},.95)`;
      c.fillRect(s.x, s.y, s.w, 3); c.fillRect(s.x, s.y + 12, s.w, 1.5);
      c.restore();
    }
    // 홀로그램 사다리
    for (const l of world.ladders) {
      if (!inView(l, cam)) continue;
      c.save(); c.shadowColor = `rgb(${edge})`; c.shadowBlur = 10; c.fillStyle = `rgba(${edge},.7)`;
      c.fillRect(l.x - 1, l.y, 3, l.h); c.fillRect(l.x + l.w - 2, l.y, 3, l.h);
      for (let y = l.y + 8; y < l.y + l.h; y += 22) c.fillRect(l.x, y, l.w, 2);
      c.restore();
    }
    drawWinds(c, world, cam, t, edge);
  },
  fg(c, cam, t, lv, world) {
    c.fillStyle = 'rgba(95,243,255,.025)';
    for (let y = (t * 40) % 4; y < H; y += 4) c.fillRect(0, y, W, 1);
    vignette(c, .55, '0,8,10');
  },
};

// =====================================================================
// 5. 나디르 외곽 (outside)
// =====================================================================
THEMES.outside = {
  bg(c, cam, t, lv, world) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#231541'); g.addColorStop(.35, '#5a2f63'); g.addColorStop(.62, '#c4566a'); g.addColorStop(.8, '#f08a4b'); g.addColorStop(1, '#ffb36b');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 노을 태양
    const sx = 980 - cam.x * .03, sy = 520 - cam.y * .05;
    const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 320);
    sg.addColorStop(0, 'rgba(255,230,160,.85)'); sg.addColorStop(.15, 'rgba(255,190,110,.5)'); sg.addColorStop(1, 'rgba(255,140,80,0)');
    c.fillStyle = sg; c.fillRect(sx - 320, sy - 320, 640, 640);
    // 별 (상단)
    for (let i = 0; i < 40; i++) {
      const x = (hr(i) * 1600 - cam.x * .02) % W, y = hr(i + 100) * 200;
      c.globalAlpha = .3 + .4 * Math.sin(t * 2 + i); c.fillStyle = '#fff'; c.fillRect(x, y, 1.5, 1.5);
    }
    c.globalAlpha = 1;
    // 구름 띠
    for (let i = 0; i < 6; i++) {
      const x = ((hr(i + 30) * 1800 - cam.x * .08 + t * 6) % 1700) - 200, y = 150 + hr(i + 40) * 160;
      c.fillStyle = 'rgba(255,170,150,.12)'; ell(c, x, y, 160 + hr(i) * 120, 10 + hr(i + 1) * 8); c.fill();
    }
    // 제니스
    drawZenith(c, 620 - cam.x * .05, 40 - cam.y * .05, t, .35, 'rgba(70,30,90,.35)', '255,200,160');
    // 먼 산 · 광산 (패럴랙스 .15)
    const o1 = cam.x * .15, base1 = 520 - cam.y * .15;
    c.fillStyle = '#4a2b55';
    c.beginPath(); c.moveTo(0, H);
    for (let x = -40; x <= W + 40; x += 40) { const k = Math.floor((x + o1) / 40); c.lineTo(x - (o1 % 40), base1 - 40 - hr(k) * 40 - Math.sin(k * .3) * 50); }
    c.lineTo(W, H); c.closePath(); c.fill();
    for (let k = Math.floor(o1 / 520) - 1; k < (o1 + W) / 520 + 1; k++) {
      const x = k * 520 - o1 + 200, y = base1 - 70;
      c.strokeStyle = '#3a2045'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x - 30, y + 40); c.lineTo(x, y - 50); c.lineTo(x + 30, y + 40); c.moveTo(x - 18, y); c.lineTo(x + 18, y); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.arc(x, y - 50, 12, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x, y - 50); c.lineTo(x + 12 * Math.cos(t), y - 50 + 12 * Math.sin(t)); c.stroke();
    }
    // 판도라 행렬
    if (lv.marchers) {
      const ry = base1 - 4;
      for (let i = 0; i < 36; i++) {
        const x = ((i * 34 - t * 22) % (W + 200) + W + 200) % (W + 200) - 100;
        const bob = Math.abs(Math.sin(t * 6 + i)) * 2;
        c.fillStyle = '#2a1733'; rrect(c, x - 6, ry - 18 - bob, 12, 14, 3); c.fill();
        c.fillRect(x - 5, ry - 4 - bob, 3, 5); c.fillRect(x + 2, ry - 4 - bob, 3, 5);
        c.fillStyle = '#ff3d4f'; c.shadowColor = '#ff3d4f'; c.shadowBlur = 6; c.fillRect(x, ry - 14 - bob, 4, 2); c.shadowBlur = 0;
      }
    }
    // 중간층 (.35): 송신탑 · 폐가 · 연기
    const o2 = cam.x * .35, base2 = 560 - cam.y * .35;
    c.fillStyle = '#331d3d';
    c.beginPath(); c.moveTo(0, H);
    for (let x = -40; x <= W + 40; x += 40) { const k = Math.floor((x + o2) / 40); c.lineTo(x - (o2 % 40), base2 - hr(k + 300) * 26); }
    c.lineTo(W, H); c.closePath(); c.fill();
    for (let k = Math.floor(o2 / 300) - 1; k < (o2 + W) / 300 + 1; k++) {
      const x = k * 300 - o2 + hr(k) * 120, r = hr(k + 500);
      if (r < .35) drawTower(c, x, base2, 170 + hr(k + 1) * 80, t, k, '#2a1631');
      else if (r < .8) {
        c.fillStyle = '#2a1733';
        const w = 70 + hr(k + 2) * 60, h = 40 + hr(k + 3) * 40;
        c.fillRect(x, base2 - h, w, h);
        c.beginPath(); c.moveTo(x - 6, base2 - h); c.lineTo(x + w * .4, base2 - h - 26); c.lineTo(x + w * .7, base2 - h - 8); c.lineTo(x + w + 6, base2 - h); c.fill();
        c.fillStyle = 'rgba(255,170,90,.35)'; if (hr(k + 7) > .5) c.fillRect(x + 12, base2 - h + 12, 10, 10);
        // 연기
        if (hr(k + 9) > .5) for (let j = 0; j < 6; j++) {
          const ph = ((t * .25 + j / 6 + hr(k)) % 1);
          c.fillStyle = `rgba(90,70,100,${.35 * (1 - ph)})`; ell(c, x + w * .6 + Math.sin(ph * 6 + k) * 10 + ph * 30, base2 - h - 30 - ph * 160, 12 + ph * 30, 10 + ph * 24); c.fill();
        }
      }
    }
    // 근경 (.6): 바위 · 부서진 울타리
    const o3 = cam.x * .6, base3 = 600 - cam.y * .6;
    for (let k = Math.floor(o3 / 210) - 1; k < (o3 + W) / 210 + 1; k++) {
      const x = k * 210 - o3 + hr(k + 70) * 80;
      c.fillStyle = '#22142a';
      if (hr(k + 71) > .5) { c.beginPath(); c.ellipse(x, base3, 50 + hr(k) * 40, 26 + hr(k + 1) * 20, 0, Math.PI, Math.PI * 2); c.fill(); }
      else { c.fillRect(x, base3 - 46, 5, 46); c.fillRect(x + 30, base3 - 38, 5, 38); c.save(); c.translate(x, base3 - 36); c.rotate(.12); c.fillRect(0, 0, 50, 4); c.restore(); }
    }
    // 지평선 안개
    const hz = c.createLinearGradient(0, 430, 0, H);
    hz.addColorStop(0, 'rgba(255,150,110,0)'); hz.addColorStop(1, 'rgba(255,150,110,.18)');
    c.fillStyle = hz; c.fillRect(0, 430, W, H - 430);
  },
  world(c, cam, t, lv, world) {
    eachSolid(world, cam, s => {
      const xa = Math.max(s.x, cam.x - 30), xb = Math.min(s.x + s.w, cam.x + W + 30);
      const y1 = Math.min(s.y + s.h, cam.y + H + 20);
      const g = c.createLinearGradient(0, s.y, 0, s.y + 160);
      g.addColorStop(0, '#4a3438'); g.addColorStop(1, '#1e141c');
      c.fillStyle = g; c.fillRect(xa, s.y, xb - xa, y1 - s.y);
      c.fillStyle = '#7a5a4e'; c.fillRect(xa, s.y, xb - xa, 5);
      c.fillStyle = '#a07a62'; c.fillRect(xa, s.y, xb - xa, 2);
      // 자갈 · 고철
      for (let x = Math.floor(xa / 26) * 26; x < xb; x += 26) {
        if (x < s.x || x > s.x + s.w - 10) continue;
        const r = hr(x * .37 + s.y);
        if (r > .55) { c.fillStyle = '#5c4446'; ell(c, x, s.y + 12 + r * 18, 4 + r * 5, 3 + r * 2); c.fill(); }
        if (r > .93) { // 톱니바퀴 조각
          c.strokeStyle = '#6f6670'; c.lineWidth = 3; c.beginPath(); c.arc(x, s.y - 2, 7, Math.PI, Math.PI * 2); c.stroke();
          c.fillStyle = '#6f6670'; c.fillRect(x - 9, s.y - 3, 3, 3);
        } else if (r > .88) { c.fillStyle = '#6a5a52'; c.save(); c.translate(x, s.y - 2); c.rotate(-.2); c.fillRect(0, 0, 22, 4); c.restore(); }
      }
      if (!isGround(s, lv)) { c.strokeStyle = '#2a1c22'; c.lineWidth = 2; c.strokeRect(s.x + 1, s.y + 1, s.w - 2, Math.min(s.h, y1 - s.y) - 2); }
    });
    for (const s of world.oneway) {
      if (!inView(s, cam)) continue;
      c.fillStyle = '#7d4f37'; c.fillRect(s.x, s.y, s.w, 8);
      c.fillStyle = '#5a3624'; c.fillRect(s.x, s.y + 8, s.w, 3);
      c.strokeStyle = '#4a3a38'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(s.x + 10, s.y + 10); c.lineTo(s.x + 24, s.y + 60); c.moveTo(s.x + s.w - 10, s.y + 10); c.lineTo(s.x + s.w - 24, s.y + 60); c.stroke();
    }
    drawLadders(c, world, cam, '#5c4d4a', '#7a6a62');
    drawWinds(c, world, cam, t, '255,220,180');
  },
  fg(c) {
    const g = c.createLinearGradient(0, H * .6, 0, H);
    g.addColorStop(0, 'rgba(255,140,90,0)'); g.addColorStop(1, 'rgba(255,140,90,.08)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    vignette(c, .45, '30,10,30');
  },
};

// =====================================================================
// 6. 나디르 선착장 (dock)
// =====================================================================
THEMES.dock = {
  bg(c, cam, t, lv, world) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#121836'); g.addColorStop(.45, '#33285a'); g.addColorStop(.75, '#7a3f66'); g.addColorStop(1, '#b45a62');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      const x = (hr(i + 7) * 1400 - cam.x * .02 + 1400) % W, y = hr(i + 200) * 360;
      c.globalAlpha = .25 + .5 * Math.abs(Math.sin(t * 1.3 + i * 2.1)); c.fillStyle = '#fff'; c.fillRect(x, y, hr(i) > .9 ? 2 : 1, hr(i) > .9 ? 2 : 1);
    }
    c.globalAlpha = 1;
    // 제니스 (높이, 푸른 빛)
    drawZenith(c, 180 - cam.x * .04, 20 - cam.y * .04, t, .26, 'rgba(30,30,90,.45)', '150,170,255');
    // 먼 적 불빛
    if (lv.lights2) {
      for (let i = 0; i < 22; i++) {
        const x = ((hr(i + 900) * 1500 - cam.x * .1 - t * 8 * (hr(i) + .3)) % 1500 + 1500) % 1500 - 100;
        const y = 548 + hr(i + 901) * 18 - cam.y * .1;
        if (Math.sin(t * 4 + i * 1.3) > -.3) { c.fillStyle = '#ff3d4f'; c.shadowColor = '#ff3d4f'; c.shadowBlur = 8; c.fillRect(x, y, 3, 3); c.shadowBlur = 0; }
      }
    }
    // 수평선의 땅
    const oh = cam.x * .1, hb = 560 - cam.y * .1;
    c.fillStyle = '#2a1d3a';
    c.beginPath(); c.moveTo(0, H);
    for (let x = -40; x <= W + 40; x += 40) { const k = Math.floor((x + oh) / 40); c.lineTo(x - (oh % 40), hb - hr(k + 60) * 22); }
    c.lineTo(W, H); c.closePath(); c.fill();
    // 비행선 (패럴랙스 .3)
    const ax = 760 - cam.x * .3, ay = 250 - cam.y * .3 + Math.sin(t * .8) * 6, tilt = Math.sin(t * .5) * .02;
    c.save(); c.translate(ax, ay); c.rotate(tilt);
    // 계류 밧줄
    c.strokeStyle = 'rgba(30,20,40,.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-150, 30); c.lineTo(-250, 300); c.moveTo(150, 30); c.lineTo(260, 300); c.stroke();
    const eg = c.createLinearGradient(0, -80, 0, 70);
    eg.addColorStop(0, '#4a3d6a'); eg.addColorStop(1, '#221a38');
    c.fillStyle = eg; ell(c, 0, 0, 230, 72); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.ellipse(0, 0, Math.abs(230 * Math.cos(k * .42)), 72, 0, -Math.PI / 2, Math.PI / 2, k < 0); c.stroke(); }
    c.beginPath(); c.moveTo(-230, 0); c.lineTo(230, 0); c.stroke();
    c.fillStyle = '#2a2042';
    c.beginPath(); c.moveTo(-200, -20); c.lineTo(-268, -70); c.lineTo(-250, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-200, 20); c.lineTo(-268, 70); c.lineTo(-250, 0); c.closePath(); c.fill();
    c.strokeStyle = '#1a1428'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-60, 66); c.lineTo(-50, 100); c.moveTo(60, 66); c.lineTo(50, 100); c.stroke();
    c.fillStyle = '#3a2c2c'; rrect(c, -90, 96, 180, 40, 10); c.fill();
    c.fillStyle = '#ffcf7a'; c.shadowColor = '#ffcf7a'; c.shadowBlur = 10;
    for (let k = 0; k < 6; k++) c.fillRect(-74 + k * 26, 108, 14, 10);
    c.shadowBlur = 0;
    // 프로펠러
    c.fillStyle = 'rgba(200,190,220,.5)';
    const pw = 22 * Math.abs(Math.sin(t * 30));
    ell(c, 104, 116, 3, pw); c.fill(); ell(c, -104, 116, 3, pw); c.fill();
    c.restore();
    // 크레인 실루엣 (.45)
    const oc = cam.x * .45;
    for (let k = Math.floor(oc / 700) - 1; k < (oc + W) / 700 + 1; k++) {
      const x = k * 700 - oc + 80, b = 600 - cam.y * .45;
      c.strokeStyle = '#1c1428'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(x, b); c.lineTo(x, b - 220); c.lineTo(x + 160, b - 220); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(x + 140, b - 220); c.lineTo(x + 140, b - 140 + Math.sin(t + k) * 6); c.stroke();
      c.fillStyle = '#1c1428'; c.fillRect(x + 130, b - 140 + Math.sin(t + k) * 6, 20, 14);
      for (let y = b - 200; y < b; y += 30) { c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y + 30); c.stroke(); }
    }
  },
  world(c, cam, t, lv, world) {
    eachSolid(world, cam, s => {
      const xa = Math.max(s.x, cam.x - 30), xb = Math.min(s.x + s.w, cam.x + W + 30);
      const y1 = Math.min(s.y + s.h, cam.y + H + 20);
      // 부두 기둥 + 어둠
      c.fillStyle = '#120e1a'; c.fillRect(xa, s.y, xb - xa, y1 - s.y);
      for (let x = Math.floor(xa / 120) * 120; x < xb; x += 120) {
        if (x < s.x) continue;
        c.fillStyle = '#2f2230'; c.fillRect(x + 10, s.y + 20, 18, y1 - s.y);
        c.strokeStyle = '#241a26'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 28, s.y + 24); c.lineTo(x + 120, s.y + 90); c.stroke();
      }
      // 판자 갑판
      c.fillStyle = '#6a4a3a'; c.fillRect(xa, s.y, xb - xa, 18);
      c.fillStyle = '#87604a'; c.fillRect(xa, s.y, xb - xa, 3);
      c.fillStyle = 'rgba(0,0,0,.35)';
      for (let x = Math.floor(xa / 40) * 40; x < xb; x += 40) if (x >= s.x) c.fillRect(x, s.y + 2, 2, 16);
      c.fillStyle = '#4b505a'; c.fillRect(xa, s.y + 18, xb - xa, 5);
      c.fillStyle = '#8a909b';
      for (let x = Math.floor(xa / 40) * 40 + 20; x < xb; x += 40) if (x >= s.x) c.fillRect(x, s.y + 19, 3, 3);
      // 펄스스톤 상자
      if (s.w > 600) {
        for (let x = s.x + 140; x < s.x + s.w - 140; x += 520) {
          if (x < cam.x - 150 || x > cam.x + W + 150) continue;
          const r = hr(x * .013);
          drawCrate(c, x, s.y - 48, 52, 48);
          drawCrystal(c, x + 18, s.y - 56, 10, r > .5 ? '#6dff9a' : '#5aa8ff', t + x);
          drawCrystal(c, x + 34, s.y - 52, 7, r > .5 ? '#a8ffd0' : '#9ad0ff', t + x + 1);
          if (r > .35) { drawCrate(c, x + 56, s.y - 36, 38, 36); drawCrystal(c, x + 75, s.y - 42, 7, '#ffd75e', t + x + 2); }
        }
        // 계류 기둥
        for (let x = s.x + 400; x < s.x + s.w - 100; x += 800) {
          if (x < cam.x - 60 || x > cam.x + W + 60) continue;
          c.fillStyle = '#3a3440'; rrect(c, x, s.y - 30, 16, 30, 4); c.fill();
          c.fillStyle = '#4c4552'; c.fillRect(x - 4, s.y - 30, 24, 6);
          c.strokeStyle = '#8a6a4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 8, s.y - 24); c.quadraticCurveTo(x + 60, s.y - 10, x + 100, s.y - 60); c.stroke();
        }
      }
      if (!isGround(s, lv)) { c.strokeStyle = '#2a1e26'; c.lineWidth = 2; c.strokeRect(s.x + 1, s.y + 1, s.w - 2, Math.min(s.h, y1 - s.y) - 2); }
    });
    for (const s of world.oneway) {
      if (!inView(s, cam)) continue;
      c.fillStyle = '#5a5f6a'; c.fillRect(s.x, s.y, s.w, 6);
      c.fillStyle = '#3a3e47'; c.fillRect(s.x, s.y + 6, s.w, 4);
      c.strokeStyle = '#3a3e47'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(s.x + 6, s.y + 10); c.lineTo(s.x + 6, s.y + 50); c.moveTo(s.x + s.w - 6, s.y + 10); c.lineTo(s.x + s.w - 6, s.y + 50); c.stroke();
    }
    drawLadders(c, world, cam, '#4b505a', '#6a707b');
    drawWinds(c, world, cam, t);
  },
  fg(c, cam, t) {
    for (let i = 0; i < 3; i++) {
      const x = ((t * (12 + i * 6) + i * 500 - cam.x * .2) % (W + 600)) - 300;
      c.fillStyle = 'rgba(200,170,220,.05)'; ell(c, x, 560 + i * 40, 420, 40); c.fill();
    }
    vignette(c, .55, '10,5,25');
  },
};
})();

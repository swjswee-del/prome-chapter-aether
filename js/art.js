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

// 캐릭터 · 적 그리기는 art/ 폴더 (prome · npc · enemy · helte)

const NPC_LOOK = {
  eon: { hair: '#f3d36a', hairStyle: 'spiky', outfit: '#2f4f9e', coat: '#f2efe6', pants: '#22305a' },
  arron: { hair: '#4a2f5e', hairStyle: 'bob', outfit: '#c2407e', pants: '#2b2230', rifle: true },
  elyum: { hair: '#5fae6a', hairStyle: 'messy', outfit: '#3f7b4a', pants: '#3b3b44', goggles: true, blush: true },
};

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

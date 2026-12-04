'use strict';
// ===== 보스 도전: 데미우르고스 오큘러스 (하데스) — 감시와 그림자 =====
// 나디르 지하. 숨겨진 감시 카메라(카메라 눈)로 모든 것을 지켜보고 조작한다.
// 감시망: 천장에 매달린 카메라가 플레이어를 비추면 '관측도'가 오른다.
//  · 관측도 ≥ 25%일 때만 보스가 프로메의 위치를 정확히 안다 (사각지대에 숨으면 마지막 관측 위치(?)를 공격한다)
//  · 관측도 100% = 관측 완료 → 현재 위치에 그림자 창(점점 늘어남)
//  · 카메라가 살아 있는 동안 오큘러스는 감시 방벽으로 피해를 크게 덜 받고, 카메라를 모두 부수면 노출(피해 증가)
//  · 카메라는 프로메의 최근 3초 동선을 녹화해 '재방송' 유령으로 되돌려 보낸다 (가만히 서 있으면 그 자리에 유령)
// 하데스 모티프: 케르베로스(머리 셋 그림자 사냥개), 스틱스 강(발이 느려지는 검은 물), 비덴트(두 갈래 창), 어둠의 투구
// 1페이즈: 카메라 3대 + 그림자 이동/구체/분신/재방송/사냥개/스틱스 · 2페이즈(HP 50%): 조명 소등 + 카메라 불빛만, 카메라 4대, 암전 연속 창
(() => {

const hr = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const VIO = '#8f7dff', NAVY = '#1c1f4a', NAVY_D = '#11132e';

// ----- 오큘러스 그리기 (발밑 기준) -----
function drawOculus(c, x, y, face, st = {}) {
  const t = st.t || 0;
  c.save(); c.translate(x, y);
  if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
  if (st.flash) c.filter = 'brightness(2.2)';
  c.scale(face, 1);
  const hov = st.down ? 0 : Math.sin(t * 2) * 3;
  const lean = st.down ? .35 : 0;
  c.translate(0, -hov); c.rotate(lean);
  // 그림자 연기 (다리 대신)
  for (let i = 0; i < 5; i++) {
    const k = (t * .8 + i / 5) % 1;
    c.fillStyle = `rgba(30,20,70,${.35 * (1 - k)})`;
    ell(c, Math.sin(i * 2.1 + t) * 10, -4 + k * 6, 16 + k * 14, 5 + k * 3); c.fill();
  }
  // 로브
  const sway = Math.sin(t * 2.4) * 3;
  const g = c.createLinearGradient(0, -96, 0, 0);
  g.addColorStop(0, '#26295c'); g.addColorStop(1, NAVY_D);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(-12, -80); c.quadraticCurveTo(-20, -40, -22 + sway, -2); c.lineTo(22 + sway, -2); c.quadraticCurveTo(20, -40, 12, -80); c.closePath(); c.fill();
  // 로브 밑단의 작은 눈 문양
  for (let i = 0; i < 4; i++) {
    const ex = -15 + i * 10 + sway * .6, ey = -10;
    c.fillStyle = '#d9d6e8'; ell(c, ex, ey, 3.2, 1.8); c.fill();
    c.fillStyle = VIO; ell(c, ex + Math.sin(t * 1.5 + i) * .8, ey, 1.1, 1.1); c.fill();
  }
  c.strokeStyle = 'rgba(143,125,255,.5)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-21 + sway, -16); c.lineTo(21 + sway, -16); c.stroke();
  // 지팡이 (카메라 렌즈 오브) — 휘두를 때는 하데스의 비덴트(두 갈래 창)
  const sa = st.staff ?? 0; // 0 기본, 1 휘두름
  c.save(); c.translate(10, -52); c.rotate(-0.15 + sa * 1.9);
  c.strokeStyle = '#2b2d3c'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -34); c.stroke();
  if (sa > .05 || st.charge) { // 비덴트의 갈래
    c.strokeStyle = VIO; c.lineWidth = 3; c.shadowColor = VIO; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(-9, -38); c.quadraticCurveTo(-10, -52, -6, -62); c.moveTo(9, -38); c.quadraticCurveTo(10, -52, 6, -62); c.moveTo(-9, -38); c.lineTo(9, -38); c.stroke(); c.shadowBlur = 0;
  }
  c.fillStyle = '#3a3c52'; ell(c, 0, -40, 9, 9); c.fill();
  const glow = st.charge ? 1 : .5 + Math.sin(t * 4) * .2;
  c.fillStyle = '#0b0d22'; ell(c, 0, -40, 6.5, 6.5); c.fill();
  c.fillStyle = VIO; c.shadowColor = VIO; c.shadowBlur = 16 * glow; ell(c, 0, -40, 3.5 + glow * 1.2, 3.5 + glow * 1.2); c.fill();
  c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -1.8, -42, 1.2, 1.2); c.fill();
  c.restore();
  // 소매 · 팔
  c.fillStyle = '#20234f'; c.beginPath(); c.moveTo(4, -70); c.quadraticCurveTo(14, -62, 12, -50); c.lineTo(6, -52); c.closePath(); c.fill();
  // 후드
  c.fillStyle = NAVY;
  c.beginPath(); c.moveTo(-15, -76); c.quadraticCurveTo(-16, -100, 2, -112); c.quadraticCurveTo(14, -100, 15, -76); c.closePath(); c.fill();
  // 어둠의 투구 (하데스의 은신 투구): 후드 위의 뾰족한 어둠의 관
  c.fillStyle = '#0d0b22'; c.beginPath(); c.moveTo(-9, -106); c.lineTo(-11, -120); c.lineTo(-4, -111); c.lineTo(2, -124); c.lineTo(8, -111); c.lineTo(14, -120); c.lineTo(12, -106); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(143,125,255,.6)'; c.lineWidth = 1; c.stroke();
  // 창백한 얼굴 (대부분 가려짐)
  c.fillStyle = '#05060f'; ell(c, 4, -84, 8, 9); c.fill();
  c.fillStyle = '#d9d6e8'; c.beginPath(); c.moveTo(-2, -80); c.quadraticCurveTo(5, -73, 11, -80); c.lineTo(9, -76); c.quadraticCurveTo(5, -72, 0, -76); c.closePath(); c.fill();
  // 후드의 거대한 눈 문양
  const sig = st.fake ? '#7fd8ff' : VIO;
  c.fillStyle = '#e8e4ff'; ell(c, 2, -97, 6.5, 3.6); c.fill();
  c.fillStyle = sig; c.shadowColor = sig; c.shadowBlur = st.fake ? 6 : 14;
  const look = st.down ? 0 : Math.sin(t * .9) * 1.5;
  ell(c, 2 + look, -97, 2.4, 2.4); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = sig; c.lineWidth = 1; c.beginPath(); c.ellipse(2, -97, 9, 5.5, 0, 0, Math.PI * 2); c.stroke();
  if (st.down) { c.fillStyle = '#05060f'; c.fillRect(-5, -99, 14, 2.5); }
  c.restore(); c.filter = 'none';
}

// ----- 그림자 창 (표식 위치 바닥에서 솟구침) -----
class ShadowLance extends Entity {
  constructor(x, groundY, warn = .6) { super(x - 28, groundY - 150, 56, 150); this.gx = x; this.gy = groundY; this.warn = warn; this.hit = false; this.z = 6; this.played = false; }
  update(dt) {
    super.update(dt);
    const t = this.t - this.warn;
    if (t > 0 && !this.played) { this.played = true; sfx('boom'); World.shake(4, .12); Particles.burst(this.gx, this.gy, 12, { color: VIO, glow: true, max: 220, g: 300 }); }
    if (t > 0 && t < .25 && !this.hit) {
      const p = World.player, h = 150 * clamp(t / .08, 0, 1);
      if (p && overlap({ x: this.gx - 24, y: this.gy - h, w: 48, h }, p)) { if (p.damage(2, this)) this.hit = true; }
    }
    if (t > .6) this.dead = true;
  }
  draw(c) {
    const t = this.t - this.warn, x = this.gx, y = this.gy;
    if (t < 0) {
      const k = clamp(this.t / this.warn, 0, 1);
      c.save();
      c.fillStyle = `rgba(20,10,50,${.3 + .5 * k})`; ell(c, x, y, 34 + 10 * k, 7); c.fill();
      c.strokeStyle = `rgba(143,125,255,${.4 + .5 * k})`; c.lineWidth = 2;
      for (let i = 0; i < 2; i++) { const r = ((this.t * 1.8 + i * .5) % 1) * 46; c.globalAlpha = 1 - r / 46; ell(c, x, y, r, r * .2); c.stroke(); }
      c.globalAlpha = .12 + .2 * k; c.fillStyle = '#ff4d6a'; c.fillRect(x - 20, y - 150, 40, 150);
      c.globalAlpha = .7; c.strokeStyle = '#ff4d6a'; c.lineWidth = 2; const r = 24 - 10 * k;
      c.beginPath(); c.arc(x, y - 40, r, 0, Math.PI * 2); c.moveTo(x - r - 6, y - 40); c.lineTo(x + r + 6, y - 40); c.moveTo(x, y - 40 - r - 6); c.lineTo(x, y - 40 + r + 6); c.stroke();
      c.restore();
      return;
    }
    const up = clamp(t / .08, 0, 1) * (1 - clamp((t - .35) / .25, 0, 1));
    c.save(); c.shadowColor = VIO; c.shadowBlur = 18;
    const spikes = [[0, 150, 14], [-14, 100, 9], [14, 112, 10], [-24, 60, 7], [24, 70, 7]];
    for (const [ox, h, w] of spikes) {
      c.fillStyle = '#0d0b22'; c.beginPath(); c.moveTo(x + ox - w, y); c.lineTo(x + ox, y - h * up); c.lineTo(x + ox + w, y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(160,140,255,.85)'; c.lineWidth = 1.5; c.stroke();
    }
    c.restore();
  }
}

// ----- 카메라 눈 (천장에 매달려 프로메를 비춘다) -----
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
class OculusEye extends Enemy {
  constructor(boss, slotX, baseY, range, ph) {
    super(slotX - 15, baseY - 15, 30, 30, 3);
    this.boss = boss; this.slotX = slotX; this.baseX = slotX; this.baseY = baseY; this.range = range; this.ph = ph;
    this.heavy = true; this.broken = false; this.respawnT = 0; this.ang = Math.PI / 2; this.sweep = Math.PI / 2; this.z = 2; this.spawnK = 0; this.sees = false; this.lockT = 0;
  }
  get half() { return this.boss.phase2 ? .3 : .27; }
  update(dt) {
    super.update(dt);
    this.spawnK = Math.min(1, this.spawnK + dt * 2);
    this.lockT = Math.max(0, this.lockT - dt);
    if (this.broken) {
      this.respawnT -= dt; this.sees = false;
      if (Math.random() < .2) Particles.add({ x: this.cx + rand(-8, 8), y: this.cy, vx: rand(-40, 40), vy: rand(40, 120), g: 400, life: .4, size: 2, color: '#ffd27a' });
      if (this.respawnT <= 0) { this.broken = false; this.hittable = true; this.hp = this.maxHp; sfx('beep'); UI.flash('#2a1f6a', .12); }
      return;
    }
    const p = World.player, b = this.boss, sp = b.phase2 ? 1.35 : 1;
    // 천장 레일: 사각지대에 숨어도 카메라가 천천히 프로메 쪽으로 이동해 결국 다시 비춘다
    const want = p ? clamp(this.slotX + (p.cx - this.slotX) * .45, this.slotX - 170, this.slotX + 170) : this.slotX;
    this.baseX = lerp(this.baseX, want, 1 - Math.pow(.6, dt));
    this.x = this.baseX + Math.sin(this.t * .45 * sp + this.ph) * this.range - this.w / 2;
    this.y = this.baseY + Math.sin(this.t * 1.7 + this.ph) * 8 - this.h / 2;
    this.sweep = Math.PI / 2 + Math.sin(this.t * .85 * sp + this.ph * 1.7) * .55;
    // 관측도가 오르면 원뿔이 프로메를 향해 모여든다 (추적)
    this.ang = this.sweep;
    if (p && b.active && !b.down) {
      const aToP = Math.atan2(p.cy - this.cy, p.cx - this.cx), k = clamp((b.watch - .3) / .5, 0, 1) * .55;
      this.ang = this.sweep + clamp(angDiff(aToP, this.sweep), -.75, .75) * k;
    }
    this.sees = false;
    if (p && b.active && !b.down) {
      const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy);
      this.sees = Math.abs(angDiff(Math.atan2(dy, dx), this.ang)) < this.half && d < this.coneLen() + 40;
    }
  }
  coneLen() { const gy = this.boss.groundY; return Math.min(700, (gy - this.cy) / Math.max(.3, Math.sin(this.ang))); }
  floorSpot() { const L = this.coneLen(); return { x: this.cx + Math.cos(this.ang) * L, y: this.cy + Math.sin(this.ang) * L }; }
  die() {
    this.broken = true; this.hittable = false; this.respawnT = this.boss.phase2 ? 8 : 9; this.sees = false;
    sfx('boom'); World.shake(3, .12);
    Particles.burst(this.cx, this.cy, 16, { color: '#c9c3ff', glow: true, max: 260 });
    this.boss.onEyeBroken(this);
  }
  draw(c) {
    const a = this.spawnK, b = this.boss, w = b.watch || 0;
    // 천장 케이블
    c.save(); c.strokeStyle = '#2b2d3c'; c.lineWidth = 3; c.globalAlpha = a; c.beginPath(); c.moveTo(this.cx, -20); c.lineTo(this.cx, this.cy - 12); c.stroke(); c.restore();
    if (!this.broken) {
      // 서치라이트 원뿔 (관측도에 따라 보라 → 호박색 → 붉은색)
      const L = this.coneLen(), hot = this.lockT > 0 ? 1 : clamp((w - .25) / .6, 0, 1);
      const col = hot > 0 ? `255,${Math.round(190 - 130 * hot)},${Math.round(120 - 50 * hot)}` : '170,160,255';
      const al = (.3 + .25 * hot) * (this.sees ? 1.25 : 1);
      c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(this.cx, this.cy, this.cx + Math.cos(this.ang) * L, this.cy + Math.sin(this.ang) * L);
      g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},.06)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(this.cx, this.cy);
      c.lineTo(this.cx + Math.cos(this.ang - this.half) * L, this.cy + Math.sin(this.ang - this.half) * L);
      c.lineTo(this.cx + Math.cos(this.ang + this.half) * L, this.cy + Math.sin(this.ang + this.half) * L);
      c.closePath(); c.fill();
      const f = this.floorSpot(); c.fillStyle = `rgba(${col},.3)`; ell(c, f.x, f.y, 56, 9); c.fill();
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = `rgba(${col},${.35 + .4 * hot})`; c.lineWidth = 1.5; c.setLineDash([8, 8]);
      c.beginPath(); c.moveTo(this.cx, this.cy); c.lineTo(this.cx + Math.cos(this.ang - this.half) * L, this.cy + Math.sin(this.ang - this.half) * L);
      c.moveTo(this.cx, this.cy); c.lineTo(this.cx + Math.cos(this.ang + this.half) * L, this.cy + Math.sin(this.ang + this.half) * L); c.stroke(); c.setLineDash([]);
      c.restore();
    }
    // 눈 본체
    c.save(); c.globalAlpha = a; c.translate(this.cx, this.cy);
    if (this.flashT > 0) c.filter = 'brightness(2.2)';
    c.fillStyle = '#2b2d3c'; ell(c, 0, 0, 15, 13); c.fill();
    c.strokeStyle = '#4b4f6e'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#4b4f6e'; c.beginPath(); c.moveTo(-15, -2); c.lineTo(-22, -8); c.moveTo(15, -2); c.lineTo(22, -8); c.stroke();
    if (this.broken) {
      c.strokeStyle = '#ffd27a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -6); c.lineTo(2, 0); c.lineTo(-3, 5); c.lineTo(8, 8); c.stroke();
    } else {
      const lx = Math.cos(this.ang) * 4, ly = Math.sin(this.ang) * 4, hot = this.sees || this.lockT > 0;
      c.fillStyle = '#e8e4ff'; ell(c, lx * .4, ly * .4, 9, 8); c.fill();
      c.fillStyle = hot ? '#ff4d6a' : VIO; c.shadowColor = c.fillStyle; c.shadowBlur = 12;
      ell(c, lx, ly, 4.5, 4.5); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#05060f'; ell(c, lx, ly, 2, 2); c.fill();
      // REC 표시등
      if (Math.sin(G.t * 6 + this.ph) > -.2) { c.fillStyle = '#ff2d4d'; c.shadowColor = '#ff2d4d'; c.shadowBlur = 8; ell(c, -12, -14, 2.6, 2.6); c.fill(); c.shadowBlur = 0; }
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '700 8px sans-serif'; c.fillText('REC', -8, -11);
    }
    c.restore(); c.filter = 'none';
  }
}

// ----- 분신 (가짜는 바닥 그림자가 없고 눈 문양이 푸른빛) -----
class OculusDecoy extends Enemy {
  constructor(boss, x, feetY) { super(x - 18, feetY - 96, 36, 96, 1); this.boss = boss; this.heavy = true; this.alpha = 0; this.fading = false; this.z = 1; this.face = -1; }
  update(dt) {
    super.update(dt);
    const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1;
    this.alpha = this.fading ? Math.max(0, this.alpha - dt * 3) : Math.min(1, this.alpha + dt * 4);
    this.invul = this.alpha < .5;
    if (this.fading && this.alpha <= 0) this.dead = true;
  }
  fire() {
    const k = this.boss.known; if (!k || this.fading) return;
    const ox = this.cx + this.face * 14, oy = this.feet - 92, a = Math.atan2(k.y - oy, k.x - ox);
    World.add(new Bullet(ox, oy, Math.cos(a) * 220, Math.sin(a) * 220, { r: 9, color: '#7fd8ff', life: 3.5 }));
  }
  die() {
    this.dead = true; sfx('blink');
    Particles.burst(this.cx, this.cy, 18, { color: '#7fd8ff', glow: true, max: 240 });
  }
  draw(c) { drawOculus(c, this.cx, this.feet, this.face, { t: this.t + 1.3, alpha: this.alpha * .92, fake: true, charge: this.boss.state === 'decoyHold', flash: this.flashT > 0 }); }
}

// ----- 재방송 유령: 카메라가 녹화한 프로메의 최근 동선을 그대로 되짚는다 -----
class GhostStrike extends Entity {
  constructor(boss, path, delay = 0) {
    super(path[0].x - 12, path[0].f - 60, 24, 60);
    this.boss = boss; this.path = path.length > 1 ? path : [path[0], { ...path[0] }]; this.wait = .95 + delay; this.idx = 0; this.hit = false; this.fade = 0; this.z = 6; this.tele = .95 + delay;
  }
  pos() { const i = Math.min(this.path.length - 1, Math.floor(this.idx)), n = Math.min(this.path.length - 1, i + 1), f = this.idx - i; const A = this.path[i], B = this.path[n]; return { x: lerp(A.x, B.x, f), f: lerp(A.f, B.f, f), face: A.face, air: A.air }; }
  update(dt) {
    super.update(dt);
    if (this.boss.down) { this.dead = true; return; }
    if (this.wait > 0) { this.wait -= dt; return; }
    if (this.idx < this.path.length - 1) this.idx = Math.min(this.path.length - 1, this.idx + dt * 20); // 1.6배속 재생
    else { this.fade += dt; if (this.fade > .45) this.dead = true; }
    const q = this.pos(); this.x = q.x - 12; this.y = q.f - 60;
    const p = World.player;
    if (!this.hit && this.fade < .15 && p && overlap(this, p)) { if (p.damage(2, this)) this.hit = true; }
  }
  draw(c) {
    const q = this.pos();
    if (this.wait > 0) {
      const k = clamp(1 - this.wait / this.tele, 0, 1);
      c.save(); c.strokeStyle = `rgba(143,125,255,${.35 + .45 * k})`; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath();
      this.path.forEach((pt, i) => { i ? c.lineTo(pt.x, pt.f - 4) : c.moveTo(pt.x, pt.f - 4); }); c.stroke(); c.setLineDash([]);
      const s0 = this.path[0]; c.strokeStyle = `rgba(255,77,106,${.4 + .5 * k})`; ell(c, s0.x, s0.f - 4, 22 - 8 * k, 6); c.stroke();
      c.globalAlpha = .25 + .25 * k; drawProme(c, s0.x, s0.f, s0.face, { t: G.t, air: false }); c.restore();
      c.save(); c.fillStyle = `rgba(255,214,224,${.6 + .4 * Math.sin(G.t * 12)})`; c.font = font(14, true); c.textAlign = 'center'; c.fillText('▶ 재방송', s0.x, s0.f - 80); c.restore();
      return;
    }
    c.save(); c.globalAlpha = (1 - clamp(this.fade / .45, 0, 1)) * .7;
    const g = c.createRadialGradient(q.x, q.f - 30, 2, q.x, q.f - 30, 52); g.addColorStop(0, 'rgba(160,140,255,.5)'); g.addColorStop(1, 'rgba(60,40,160,0)');
    c.fillStyle = g; c.fillRect(q.x - 52, q.f - 84, 104, 108);
    drawProme(c, q.x, q.f, q.face, { t: G.t, air: !!q.air, run: 1, vx: 100 * q.face });
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(143,125,255,.35)'; rrect(c, q.x - 12, q.f - 64, 24, 64, 8); c.fill();
    c.restore();
  }
}

// ----- 케르베로스: 머리 셋 달린 그림자 사냥개가 바닥을 가로질러 돌진 -----
class CerberusWave extends Entity {
  constructor(boss, side) {
    const a = boss.arena; super(0, 0, 120, 52);
    this.boss = boss; this.side = side; this.dir = -side; this.gy = boss.groundY; this.sx = side < 0 ? a.x0 - 90 : a.x1 + 90; this.cx0 = this.sx; this.tele = .85; this.hit = false; this.z = 6; this.sp = boss.phase2 ? 820 : 680;
    this.x = this.sx - 60; this.y = this.gy - 52;
  }
  update(dt) {
    super.update(dt);
    if (this.boss.down) { this.dead = true; return; }
    if (this.t < this.tele) return;
    if (!this.ran) { this.ran = true; sfx('boom'); World.shake(4, .15); }
    this.cx0 += this.dir * this.sp * dt; this.x = this.cx0 - 60; this.y = this.gy - 52;
    const p = World.player; if (!this.hit && p && overlap(this, p)) { if (p.damage(2, this)) this.hit = true; }
    if ((this.dir > 0 && this.cx0 > this.boss.arena.x1 + 140) || (this.dir < 0 && this.cx0 < this.boss.arena.x0 - 140)) this.dead = true;
    if (Math.random() < .7) Particles.add({ x: this.cx0 - this.dir * 50, y: this.gy - rand(6, 50), vx: -this.dir * 60, vy: -rand(10, 50), life: .35, size: 3, color: VIO, glow: true });
  }
  draw(c) {
    const gy = this.gy, a = this.boss.arena;
    if (this.t < this.tele) {
      const k = this.t / this.tele;
      c.save(); c.fillStyle = `rgba(143,125,255,${.06 + .14 * k})`; c.fillRect(a.x0, gy - 58, a.x1 - a.x0, 58);
      c.strokeStyle = `rgba(255,77,106,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(a.x0, gy - 60); c.lineTo(a.x1, gy - 60); c.stroke(); c.setLineDash([]);
      const ex = this.side < 0 ? a.x0 + 50 : a.x1 - 50; c.fillStyle = `rgba(255,214,224,${.6 + .4 * Math.sin(G.t * 16)})`;
      c.beginPath(); c.moveTo(ex + this.dir * 30, gy - 100); c.lineTo(ex - this.dir * 8, gy - 116); c.lineTo(ex - this.dir * 8, gy - 84); c.closePath(); c.fill();
      c.font = font(14, true); c.textAlign = 'center'; c.fillText('점프!', ex, gy - 126); c.restore();
      return;
    }
    const x = this.cx0, d = this.dir, run = Math.sin(this.t * 22);
    c.save(); c.translate(x, gy); c.scale(d, 1);
    c.shadowColor = VIO; c.shadowBlur = 16;
    c.fillStyle = '#0d0b22'; ell(c, 0, -26, 50, 20); c.fill();                            // 몸통
    for (const lx of [-34, -14, 14, 34]) { c.fillRect(lx - 4 + run * (lx > 0 ? 1 : -1) * 6, -14, 8, 14); }   // 다리
    c.beginPath(); c.moveTo(-50, -30); c.quadraticCurveTo(-72, -40 - run * 4, -62, -20); c.lineTo(-48, -22); c.fill();  // 꼬리
    for (const [hx, hy] of [[30, -52], [44, -36], [34, -22]]) {                              // 머리 셋
      c.fillStyle = '#0d0b22'; ell(c, hx, hy, 13, 11); c.fill(); c.beginPath(); c.moveTo(hx + 8, hy - 4); c.lineTo(hx + 24, hy + 2); c.lineTo(hx + 8, hy + 7); c.closePath(); c.fill();
      c.fillStyle = '#ff4d6a'; c.shadowColor = '#ff4d6a'; ell(c, hx + 3, hy - 3, 2.6, 2.6); c.fill(); c.shadowColor = VIO;
      c.fillStyle = '#e8e4ff'; c.fillRect(hx + 14, hy + 3, 2, 4); c.fillRect(hx + 18, hy + 3, 2, 4);
    }
    c.shadowBlur = 0; c.strokeStyle = 'rgba(143,125,255,.7)'; c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-20 + i * 14, -44); c.quadraticCurveTo(-24 + i * 14, -56 - run * 3, -16 + i * 14, -64); c.stroke(); }   // 어둠의 갈기
    c.restore();
  }
}

// ----- 스틱스 강: 카메라 불빛이 닿는 바닥에 솟는 검은 물 (밟으면 느려진다) -----
class StyxZone extends Entity {
  constructor(boss, x) { super(x - 130, boss.groundY - 16, 260, 16); this.boss = boss; this.gx = x; this.gy = boss.groundY; this.tele = .85; this.life = 6.5; this.z = 0; }
  update(dt) {
    super.update(dt);
    if (this.boss.down || this.t > this.tele + this.life) { this.dead = true; return; }
    if (this.t < this.tele) return;
    const p = World.player;
    if (p && p.onGround && Math.abs(p.feet - this.gy) < 6 && p.cx > this.gx - 130 && p.cx < this.gx + 130) { p.stickyT = Math.max(p.stickyT || 0, .12); if (Math.random() < .2) Particles.add({ x: p.cx + rand(-10, 10), y: this.gy - 4, vy: -rand(20, 60), life: .5, size: 3, color: '#a99bff', glow: true }); }
    if (Math.random() < .25) Particles.add({ x: this.gx + rand(-120, 120), y: this.gy - 6, vx: rand(-10, 10), vy: -rand(20, 50), life: .8, size: 2.5, color: '#d9d6e8', glow: true });
  }
  draw(c) {
    const x0 = this.gx - 130, gy = this.gy;
    if (this.t < this.tele) {
      const k = this.t / this.tele;
      c.save(); c.strokeStyle = `rgba(143,125,255,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(x0, gy - 16, 260, 16); c.setLineDash([]);
      c.fillStyle = `rgba(20,14,50,${.2 + .4 * k})`; ell(c, this.gx, gy - 4, 130 * k, 8); c.fill();
      for (let i = 0; i < 2; i++) { const r = ((this.t * 1.6 + i * .5) % 1) * 130; c.globalAlpha = 1 - r / 130; ell(c, this.gx, gy - 4, r, r * .08); c.stroke(); }
      c.restore(); return;
    }
    const fade = clamp((this.tele + this.life - this.t) / .6, 0, 1);
    c.save(); c.globalAlpha = fade;
    const g = c.createLinearGradient(0, gy - 16, 0, gy); g.addColorStop(0, '#2b2166'); g.addColorStop(1, '#0b0820');
    c.fillStyle = g; c.fillRect(x0, gy - 16, 260, 16);
    c.strokeStyle = 'rgba(190,175,255,.7)'; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i <= 26; i++) { const xx = x0 + i * 10, yy = gy - 16 + Math.sin(this.t * 3 + i * .9) * 2; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
    c.fillStyle = 'rgba(217,214,232,.6)'; for (let i = 0; i < 5; i++) { const sx = x0 + 30 + i * 50 + Math.sin(this.t + i) * 6, sy = gy - 22 - ((this.t * 14 + i * 9) % 26); ell(c, sx, sy, 2, 3); c.fill(); }
    c.restore();
  }
}

// ----- 보스 본체 -----
class Oculus extends Enemy {
  constructor(x, feetY) {
    super(x - 18, feetY - 96, 36, 96, 150);
    this.title = '데미우르고스 오큘러스';
    this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
    this.z = 1; this.heavy = true; this.groundY = feetY;
    this.state = 'idle'; this.st = 0; this.alpha = 1; this.staff = 0; this.charge = false;
    this.history = []; this.eyes = []; this.decoys = []; this.dest = null;
    this.lowSaid = false; this.decoyTold = false; this.spawned = false; this.face = -1;
    // 감시망: 관측도(0~1) · 마지막으로 관측한 위치 · 녹화
    this.watch = 0; this.known = { x: x - 220, y: feetY - 40, t: 0 }; this.locks = 0; this.lockCD = 0; this.aliveN = 0; this.rec = []; this.recT = 0;
    this.lanceQ = []; this.wait = null; this.sightT = 0; this.exposedSaid = false; this.shieldTold = false; this.alerts = []; this.rerunPath = null; this.lastShown = 0;
  }
  bubblePos() { return { x: this.cx, y: this.y - 34 }; }
  get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
  get sp() { return this.phase2 ? 1.2 : 1; }
  setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
  facePlayer() { const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1; }

  spawnEyes(n) {
    const a = this.arena, span = a.x1 - a.x0, total = this.eyes.length + n;
    for (let k = 0; k < n; k++) {
      const i = this.eyes.length, slot = this.phase2 && n === 1 ? (a.x0 + a.x1) / 2 + 40 : a.x0 + span * (i + .5) / total;
      const by = [325, 365, 340, 372][i % 4];
      this.eyes.push(World.add(new OculusEye(this, slot, by, Math.min(200, span / total / 2.2), i * 1.9 + this.eyes.length)));
    }
  }
  // 감시 방벽: 카메라가 살아 있을수록 오큘러스가 받는 피해가 줄고, 모두 부수면 노출되어 더 아프다
  get gate() { const n = this.aliveN; return n >= 4 ? .38 : n === 3 ? .42 : n === 2 ? .62 : n === 1 ? .82 : 1.3; }
  hurt(dmg, src, o) {
    if (this.invul) return;
    const m = this.gate;
    if (this.active && m < 1 && !this.down) { Particles.burst(this.cx, this.cy - 10, 4, { color: VIO, glow: true, max: 200 }); }
    if (this.active && m > 1 && !this.down) Particles.burst(this.cx, this.cy - 10, 5, { color: '#ffd27a', glow: true, max: 220 });
    super.hurt(dmg * m, src, o);
  }
  onEyeBroken(e) {
    const left = this.eyes.filter(x => !x.broken && !x.dead).length;
    this.aliveN = left;
    this.alerts.push({ x: e.cx, y: e.cy - 20, t: 0, text: left ? `방벽 약화 (카메라 ${left}대)` : '노출!', col: left ? '#c9c3ff' : '#ffd27a' });
    if (!left && !this.exposedSaid) { this.exposedSaid = true; UI.bubble(this, '…내 눈을, 감히.', 2.2); }
    if (!left) { UI.flash('#ffd27a', .2); sfx('clear'); }
  }
  // 관측 완료: 프로메의 현재 위치에 그림자 창 (반복할수록 늘어난다)
  triggerLock() {
    this.locks++; this.lockCD = this.phase2 ? 4 : 4.8; this.watch = .4;
    const n = Math.min(3, 1 + Math.floor((this.locks - 1) / 2)), offs = n === 1 ? [0] : n === 2 ? [-120, 120] : [0, -150, 150];
    offs.forEach((o, i) => this.lanceQ.push({ at: i * .18, x: this.known.x + o, warn: this.phase2 ? .55 : .65, t: 0 }));
    for (const e of this.eyes) e.lockT = .8;
    this.alerts.push({ x: this.known.x, y: this.known.y - 60, t: 0, text: '관측 완료!', col: '#ff4d6a' }); sfx('warn'); UI.flash('#ff4d6a', .1);
    if (this.locks === 1) UI.bubble(World.teus, '카메라에 오래 비치면 그림자 창이 와! 카메라 불빛 밖으로 숨어 봐!', 3.2);
  }
  spawnLance(x, warn) { const a = this.arena; World.add(new ShadowLance(clamp(x, a.x0 + 20, a.x1 - 20), this.groundY, warn)); }
  pickAttack() {
    const opts = [['orbs', 3], ['sink', 3], ['decoy', 2], ['hound', 2.5], ['styx', 2]];
    if (this.aliveN > 0 && this.rec.length >= 14) opts.push(['rerun', 2.8]);
    if (this.phase2) opts.push(['blackout', 2.5]);
    const h = this.history;
    const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
    const pool = opts.filter(o => o[0] !== banned);
    let r = rand(0, pool.reduce((s, o) => s + o[1], 0)), pick = pool[0][0];
    for (const [n, w] of pool) { if ((r -= w) <= 0) { pick = n; break; } }
    h.push(pick); if (h.length > 4) h.shift();
    return pick;
  }
  startAttack(n) {
    if (n === 'orbs') this.setState('orbsCharge');
    else if (n === 'sink') this.setState('sinkDown');
    else if (n === 'decoy') this.setState('decoyOut');
    else if (n === 'rerun') { this.rerunPath = this.rec.slice(-34).map(r => ({ ...r })); this.setState('rerunCharge'); sfx('warn'); }
    else if (n === 'hound') { this.setState('houndCall'); sfx('warn'); }
    else if (n === 'styx') { this.setState('styxCall'); sfx('warn'); }
    else this.setState('blackout');
  }
  toGap() { this.setState('gap'); this.gapDur = this.phase2 ? rand(.45, .75) : rand(.6, 1.0); this.charge = false; this.staff = 0; this.alpha = 1; }
  recover(d) { this.setState('recover'); this.recDur = d; this.charge = false; this.staff = 0; this.alpha = 1; this.dest = null; }
  place(cx) { const a = this.arena; this.x = clamp(cx, a.x0 + 30, a.x1 - 30) - this.w / 2; this.y = this.groundY - this.h; this.vy = 0; }

  onHurt() {
    if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0) {
      this.phase2 = true;
      UI.flash('#2a1f6a', .5); sfx('blink'); World.shake(6, .3);
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, life: .6, size: 5, color: VIO, glow: true }); }
      UI.bubble(this, '…나는 처음부터 다 보고 있었다.', 2.5);
      this.spawnEyes(1);
    }
    if (!this.lowSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowSaid = true; UI.bubble(this, '…이 장면은, 내 각본에 없었다.', 3); }
  }
  clearMinions() {
    for (const e of this.eyes) e.dead = true;
    for (const d of this.decoys) d.dead = true;
    this.eyes = []; this.decoys = []; this.lanceQ = []; this.rec = []; this.alerts = [];
    for (const e of World.ents) if (e instanceof ShadowLance || e instanceof GhostStrike || e instanceof CerberusWave || e instanceof StyxZone) e.dead = true;
  }
  die() {
    this.hp = 0; this.down = true; this.active = false;
    this.recover(0); this.state = 'down';
    this.clearMinions();
    World.dark = 0; World.lights = [];
    this.flashT = .4; UI.flash('#ffffff', .6);
    World.shake(10, .4); World.hitstop = .3; sfx('boom');
    Particles.burst(this.cx, this.cy, 30, { color: VIO, glow: true, max: 360 });
  }

  // 마지막 관측 위치 (사각지대에 숨으면 오큘러스는 여기를 공격한다)
  updateSight(dt) {
    const p = World.player;
    this.alerts = this.alerts.filter(a => (a.t += dt) < 1.4);
    if (!this.active || this.down || !p) return;
    const alive = this.eyes.filter(e => !e.broken && !e.dead);
    this.aliveN = alive.length;
    const see = alive.filter(e => e.sees).length;
    const rate = see ? (.5 + .22 * (see - 1)) * (this.phase2 ? 1.3 : 1) : -.6;
    this.watch = clamp(this.watch + rate * dt, 0, 1);
    if (this.aliveN > 0) {
      if (this.watch >= .25) { this.known = { x: p.cx, y: p.cy, t: 0 }; this.lastShown = 0; }
      else this.known.t += dt;
    } else { // 카메라가 모두 꺼지면 육안으로만 (1.4초에 한 번, 오차 포함)
      this.sightT -= dt; this.known.t += dt;
      if (this.sightT <= 0) { this.sightT = 1.4; this.known = { x: p.cx + rand(-70, 70), y: p.cy, t: 0 }; }
    }
    this.lockCD = Math.max(0, this.lockCD - dt);
    if (this.watch >= 1 && this.lockCD <= 0 && this.aliveN > 0) this.triggerLock();
    // 관측 완료 예약 창
    for (const q of this.lanceQ) { q.t += dt; if (!q.done && q.t >= q.at) { q.done = true; this.spawnLance(q.x, q.warn); } }
    this.lanceQ = this.lanceQ.filter(q => !q.done);
    // 녹화 (최근 약 3초)
    this.recT -= dt;
    if (this.recT <= 0 && this.aliveN > 0) { this.recT = .08; this.rec.push({ x: p.cx, f: p.feet, face: p.face, air: !p.onGround }); if (this.rec.length > 40) this.rec.shift(); }
    // 첫 안내
    if (!this.shieldTold && this.st > 2 && this.aliveN >= 2) { this.shieldTold = true; UI.bubble(World.teus, '카메라가 살아 있는 동안은 방벽 때문에 피해가 잘 안 들어가! 천장의 카메라부터 부숴!', 3.6); }
  }

  update(dt) {
    Entity.prototype.update.call(this, dt);
    const p = World.player, a = this.arena, sp = this.sp;
    this.invul = !this.active || this.down || this.alpha < .4;
    this.st += dt;
    if (this.active && !this.spawned) { this.spawned = true; this.spawnEyes(3); if (p) this.known = { x: p.cx, y: p.cy, t: 0 }; this.st = 0; }
    this.updateSight(dt);
    this.decoys = this.decoys.filter(d => !d.dead);
    let grav = true;
    const K = this.known;

    switch (this.state) {
      case 'idle': case 'down':
        this.vx = 0; if (this.state === 'idle') this.facePlayer();
        if (this.state === 'idle' && this.active) this.toGap();
        break;
      case 'gap': {
        this.facePlayer();
        const d = p.cx - this.cx, want = Math.abs(d) < 260 ? -sign(d) : Math.abs(d) > 420 ? sign(d) : 0;
        this.vx = lerp(this.vx, want * 120 * sp, .1);
        if (this.st > this.gapDur) { this.vx = 0; this.startAttack(this.pickAttack()); }
        break;
      }
      case 'orbsCharge':
        this.vx = 0; this.facePlayer(); this.charge = true;
        if (this.st > .55 / sp) {
          const ox = this.cx + this.face * 12, oy = this.feet - 92;
          const base = Math.atan2(K.y - oy, K.x - ox), n = this.phase2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const ang = base + (i - (n - 1) / 2) * .2;
            World.add(new Bullet(ox, oy, Math.cos(ang) * 240 * sp, Math.sin(ang) * 240 * sp, { r: 10, color: VIO, life: 4 }));
          }
          sfx('shot'); this.recover(.8);
        }
        break;
      case 'sinkDown':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st / .45);
        if (Math.random() < .5) Particles.add({ x: this.cx + rand(-16, 16), y: this.feet, vy: -rand(20, 80), life: .5, size: 4, color: '#2a1f6a' });
        if (this.st > .45) {
          const side = K.x < (a.x0 + a.x1) / 2 ? 1 : -1;
          this.dest = clamp(K.x + side * 80, a.x0 + 40, a.x1 - 40);
          this.setState('sinkMove');
        }
        break;
      case 'sinkMove':
        this.alpha = 0; this.vx = 0;
        if (this.st > .62 / sp) {
          this.place(this.dest); this.facePlayer(); sfx('blink');
          Particles.burst(this.cx, this.feet, 18, { color: VIO, glow: true, max: 240, g: 200 });
          this.setState('emerge');
        }
        break;
      case 'emerge':
        this.alpha = Math.min(1, this.st / .15); this.staff = clamp((this.st - .1) / .2, 0, 1); this.dest = null;
        if (this.st > .12 && this.st < .32) this.tryHit({ x: this.cx - 85, y: this.feet - 72, w: 170, h: 72 }, 2);
        if (this.st > .5) this.recover(1.0);
        break;
      case 'decoyOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st / .3);
        if (this.st > .3) {
          const xs = [a.x0 + 220, (a.x0 + a.x1) / 2, a.x1 - 220].sort(() => Math.random() - .5);
          const realX = xs.pop();
          this.place(realX); this.facePlayer();
          for (const x of xs) this.decoys.push(World.add(new OculusDecoy(this, x, this.groundY)));
          if (!this.decoyTold) { this.decoyTold = true; UI.bubble(World.teus, '진짜는 그림자가 있어! 눈 문양 색도 달라!', 3); }
          sfx('blink'); this.setState('decoyHold');
        }
        break;
      case 'decoyHold':
        this.vx = 0; this.facePlayer(); this.alpha = Math.min(1, this.alpha + dt * 4); this.charge = true;
        if (this.st > .9 / sp && !this.fired) {
          this.fired = true; sfx('shot');
          const ox = this.cx + this.face * 12, oy = this.feet - 92, ang = Math.atan2(K.y - oy, K.x - ox);
          World.add(new Bullet(ox, oy, Math.cos(ang) * 220, Math.sin(ang) * 220, { r: 9, color: VIO, life: 3.5 }));
          for (const d of this.decoys) d.fire();
        }
        if (this.st > 3.2 || (this.fired && this.decoys.length === 0 && this.st > 1.4)) {
          this.fired = false;
          for (const d of this.decoys) d.fading = true;
          this.recover(1.0);
        }
        break;
      case 'blackout':
        this.vx = 0; this.charge = true; this.facePlayer();
        for (const tt of [.4, .95, 1.5, 2.05]) {
          if (this.st >= tt && this.st - dt < tt) this.spawnLance(K.x, .5);
        }
        if (this.st > 2.7) this.recover(.9);
        break;
      // --- 재방송: 카메라가 녹화한 프로메의 최근 동선 ---
      case 'rerunCharge':
        this.vx = 0; this.charge = true; this.facePlayer();
        if (this.st > .45 / sp && !this.spawnedG) {
          this.spawnedG = true; const path = this.rerunPath || this.rec.slice(-30);
          const g1 = World.add(new GhostStrike(this, path, 0)); this.wait = g1;
          if (this.phase2) this.wait = World.add(new GhostStrike(this, path, .5));
          sfx('blink');
        }
        if (this.spawnedG && (!this.wait || this.wait.dead || this.st > 6)) { this.spawnedG = false; this.rerunPath = null; this.recover(.8); }
        break;
      // --- 케르베로스 ---
      case 'houndCall':
        this.vx = 0; this.charge = true; this.facePlayer();
        if (this.st > .4 && !this.spawnedG) { this.spawnedG = true; const side = p.cx < (a.x0 + a.x1) / 2 ? 1 : -1; this.wait = World.add(new CerberusWave(this, side)); UI.bubble(this, '케르베로스.', 1.2); }
        if (this.spawnedG && (!this.wait || this.wait.dead || this.st > 6)) { this.spawnedG = false; this.recover(.7); }
        break;
      // --- 스틱스 강: 카메라 불빛이 닿는 바닥 ---
      case 'styxCall':
        this.vx = 0; this.charge = true; this.facePlayer(); this.staff = clamp(this.st / .4, 0, 1) * .5;
        if (this.st > .45 && !this.spawnedG) {
          this.spawnedG = true;
          const al = this.eyes.filter(e => !e.broken && !e.dead), xs = al.length ? al.sort((x, y) => (y.sees ? 1 : 0) - (x.sees ? 1 : 0)).slice(0, this.phase2 ? 2 : 1).map(e => e.floorSpot().x) : [K.x];
          for (const x of xs) World.add(new StyxZone(this, clamp(x, a.x0 + 130, a.x1 - 130)));
          sfx('wind');
        }
        if (this.st > 1.1) { this.spawnedG = false; this.recover(.9); }
        break;
      case 'recover':
        this.vx = lerp(this.vx, 0, .2); this.facePlayer(); this.charge = false;
        if (this.st > this.recDur) this.toGap();
        break;
    }
    if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }

    // 2페이즈: 조명이 꺼지고 카메라 불빛만 남는다
    if (this.phase2 && !this.down) {
      const target = this.state === 'blackout' ? .97 : .85;
      World.dark = lerp(World.dark || 0, target, 1 - Math.pow(.05, dt));
      const L = [];
      for (const e of this.eyes) {
        if (e.broken || e.dead) continue;
        L.push({ x: e.cx, y: e.cy, r: 50, a: .9 });
        const f = e.floorSpot(), m = { x: (e.cx + f.x) / 2, y: (e.cy + f.y) / 2 };
        L.push({ x: m.x, y: m.y, r: 70, a: .55 }, { x: f.x, y: f.y, r: 95, a: .75 });
      }
      L.push({ x: this.cx, y: this.feet - 92, r: 60, a: .6 * this.alpha });
      for (const e of World.ents) {
        if (e instanceof ShadowLance) L.push({ x: e.gx, y: e.gy - 40, r: 90, a: .7 });
        else if (e instanceof GhostStrike && e.wait <= 0) L.push({ x: e.x + 12, y: e.y + 30, r: 80, a: .75 });
        else if (e instanceof CerberusWave && e.t >= e.tele) L.push({ x: e.x + 60, y: e.y + 28, r: 100, a: .8 });
        else if (e instanceof StyxZone) L.push({ x: e.gx, y: e.gy - 10, r: 110, a: .55 });
      }
      World.lights = L;
    }
  }
  tryHit(box, dmg) { const p = World.player; if (!this.hitDone && p && overlap(box, p)) { if (p.damage(dmg, this)) this.hitDone = true; } }

  draw(c) {
    const p = World.player, cam = World.cam, K = this.known, w = this.watch;
    // 관측도 링 (프로메 위) + 마지막 관측 위치(?)
    if (p && this.active && !this.down) {
      const r = 32 - 6 * w, hot = w > .7;
      c.save(); c.globalAlpha = w > .02 ? .35 + .6 * w : 0; c.strokeStyle = hot ? '#ff4d6a' : w > .3 ? '#ffb347' : '#a99bff'; c.lineWidth = 2.5; c.shadowColor = c.strokeStyle; c.shadowBlur = 8;
      c.beginPath(); c.arc(p.cx, p.cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w); c.stroke(); c.restore();
      if (this.aliveN > 0 && w < .25 && Math.hypot(K.x - p.cx, K.y - p.cy) > 40) {
        c.save(); c.globalAlpha = .55 + .25 * Math.sin(G.t * 6); c.strokeStyle = '#c9c3ff'; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.arc(K.x, K.y, 20, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
        c.fillStyle = '#e8e4ff'; c.font = font(18, true); c.textAlign = 'center'; c.fillText('?', K.x, K.y + 6);
        c.font = font(11, true); c.fillText('마지막 관측', K.x, K.y - 26); c.restore();
      }
      // 재방송 예고선 (보스가 충전 중)
      if (this.state === 'rerunCharge' && this.rerunPath && !this.spawnedG) {
        c.save(); c.strokeStyle = 'rgba(143,125,255,.5)'; c.lineWidth = 2; c.setLineDash([4, 8]); c.beginPath();
        this.rerunPath.forEach((pt, i) => { i ? c.lineTo(pt.x, pt.f - 4) : c.moveTo(pt.x, pt.f - 4); }); c.stroke(); c.restore();
      }
    }
    // 화면 상단 관측도 바 (보스 체력 바 아래)
    if (this.active && !this.down && cam) {
      const bw = 300, bx = cam.x + W / 2 - bw / 2, by = cam.y + 74;
      c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; rrect(c, bx - 8, by - 16, bw + 16, 34, 8); c.fill();
      c.font = font(12, true); c.textAlign = 'left'; c.fillStyle = '#d9d6e8';
      c.fillText(this.aliveN > 0 ? `감시 방벽 · 카메라 ${this.aliveN}대 (받는 피해 ×${this.gate.toFixed(2)})` : '노출! (받는 피해 ×1.3)', bx, by - 3);
      c.fillStyle = 'rgba(40,30,90,.8)'; rrect(c, bx, by + 3, bw, 8, 4); c.fill();
      c.fillStyle = w > .7 ? '#ff4d6a' : w > .3 ? '#ffb347' : '#a99bff'; rrect(c, bx, by + 3, Math.max(8, bw * w), 8, 4); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx + bw * .25, by + 1); c.lineTo(bx + bw * .25, by + 13); c.stroke();
      c.fillStyle = '#d9d6e8'; c.font = font(10); c.textAlign = 'right'; c.fillText('관측도', bx + bw, by - 3); c.restore();
    }
    // 알림 글자
    for (const al of this.alerts) { const k = al.t / 1.4; c.save(); c.globalAlpha = 1 - k; c.fillStyle = al.col; c.strokeStyle = '#05060f'; c.lineWidth = 4; c.font = font(18, true); c.textAlign = 'center'; c.strokeText(al.text, al.x, al.y - 40 * k); c.fillText(al.text, al.x, al.y - 40 * k); c.restore(); }
    // 감시 방벽 (카메라가 살아 있는 동안)
    if (this.active && !this.down && this.aliveN > 0 && this.alpha > .3) {
      c.save(); c.globalAlpha = (.18 + .1 * Math.sin(G.t * 3)) * this.alpha * Math.min(1, this.aliveN / 2);
      c.strokeStyle = '#a99bff'; c.fillStyle = 'rgba(120,100,255,.25)'; c.lineWidth = 2; c.shadowColor = VIO; c.shadowBlur = 12; c.beginPath();
      for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + G.t * .4, px = this.cx + Math.cos(an) * 46, py = this.cy + Math.sin(an) * 62; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    // 그림자 이동 도착 예고
    if (this.state === 'sinkMove' && this.dest !== null) {
      const k = clamp(this.st / (.62 / this.sp), 0, 1);
      c.save(); c.fillStyle = `rgba(20,10,50,${.4 + .4 * k})`; ell(c, this.dest, this.groundY, 30 + 40 * k, 8); c.fill();
      c.strokeStyle = 'rgba(143,125,255,.8)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const r = ((this.st * 2 + i / 3) % 1) * 90; c.globalAlpha = 1 - r / 90; ell(c, this.dest, this.groundY, r, r * .18); c.stroke(); }
      c.restore();
    }
    if (this.alpha > .3) drawShadow(c, this.cx, this.feet, 24);
    const st = { t: this.t, alpha: this.alpha, staff: this.staff, charge: this.charge, flash: this.flashT > 0, down: this.down };
    if (this.down) { c.save(); c.translate(0, 10); drawOculus(c, this.cx, this.feet, this.face, st); c.restore(); }
    else drawOculus(c, this.cx, this.feet, this.face, st);
  }
}

// ----- 테마: 나디르 지하 -----
const _pat = {};
function pat(key, w, h, fn) {
  if (_pat[key]) return _pat[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h);
  return (_pat[key] = ctx.createPattern(cv, 'repeat'));
}
function rockPat(key, base, hi) {
  return pat(key, 160, 160, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = hr(i) * w, y = hr(i + 50) * h, r = 6 + hr(i + 99) * 18;
      g.fillStyle = hr(i + 7) > .5 ? hi : 'rgba(0,0,0,.25)';
      g.beginPath(); g.ellipse(x, y, r, r * .6, hr(i + 3) * 3, 0, Math.PI * 2); g.fill();
    }
  });
}
function fillPar(c, p, ox, oy, x, y, w, h) { c.save(); c.translate(-ox, -oy); c.fillStyle = p; c.fillRect(x + ox, y + oy, w, h); c.restore(); }

THEMES.underground = {
  bg(c, cam, t, lv, world) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07071a'); g.addColorStop(.55, '#141433'); g.addColorStop(1, '#0a0a1c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 먼 바위벽
    fillPar(c, rockPat('ug_far', '#121230', 'rgba(70,60,130,.18)'), cam.x * .3, 0, 0, 0, W, H);
    // 먼 터널 아치
    const ox = cam.x * .45;
    for (let i = -1; i < 6; i++) {
      const bx = i * 320 - (ox % 320) + 60;
      c.fillStyle = '#050512'; c.beginPath(); c.moveTo(bx, 560); c.lineTo(bx, 360); c.quadraticCurveTo(bx + 90, 260, bx + 180, 360); c.lineTo(bx + 180, 560); c.fill();
      c.strokeStyle = '#3b2a20'; c.lineWidth = 8; c.beginPath(); c.moveTo(bx - 4, 560); c.lineTo(bx - 4, 352); c.moveTo(bx + 184, 560); c.lineTo(bx + 184, 352); c.moveTo(bx - 12, 352); c.lineTo(bx + 192, 352); c.stroke();
      // 터널 안 등불
      const k = .5 + Math.sin(t * 2 + i) * .15;
      const lg = c.createRadialGradient(bx + 90, 420, 0, bx + 90, 420, 120);
      lg.addColorStop(0, `rgba(255,170,90,${.25 * k})`); lg.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = lg; c.fillRect(bx - 30, 300, 240, 260);
    }
    // 암시장 노점 실루엣
    const ox2 = cam.x * .6;
    for (let i = -1; i < 5; i++) {
      const sx = i * 420 - (ox2 % 420) + 200, id = Math.floor((cam.x * .6 + sx) / 420);
      c.fillStyle = '#0c0b1e';
      c.fillRect(sx, 470, 150, 90);
      c.beginPath(); c.moveTo(sx - 14, 474); c.lineTo(sx + 75, 438); c.lineTo(sx + 164, 474); c.fill();
      c.fillStyle = hr(id) > .5 ? 'rgba(255,150,90,.6)' : 'rgba(140,120,255,.55)';
      ell(c, sx + 30, 486, 5, 7); c.fill(); ell(c, sx + 120, 486, 5, 7); c.fill();
      c.fillStyle = 'rgba(90,80,150,.25)'; c.fillRect(sx + 10, 500, 130, 6);
    }
    // 벽 속에 숨은 카메라 렌즈 (깜빡임)
    for (let i = 0; i < 26; i++) {
      const wx = hr(i + 300) * 2400, px = wx - cam.x * .55, x = ((px % 1600) + 1600) % 1600 - 160, y = 60 + hr(i + 400) * 360;
      if (x < -20 || x > W + 20) continue;
      const on = Math.sin(t * (1 + hr(i) * 2) + i * 3) > .6;
      c.fillStyle = '#1a1a2e'; ell(c, x, y, 4, 4); c.fill();
      c.fillStyle = on ? (hr(i + 9) > .5 ? '#ff3d4f' : '#6f73ff') : 'rgba(90,90,140,.5)';
      if (on) { c.shadowColor = c.fillStyle; c.shadowBlur = 8; }
      ell(c, x, y, 1.6, 1.6); c.fill(); c.shadowBlur = 0;
    }
  },
  world(c, cam, t, lv, world) {
    // 펄스스톤 광맥 (바위 위)
    for (let i = 0; i < 14; i++) {
      const x = 80 + hr(i + 700) * (lv.w - 160), y = 200 + hr(i + 800) * 260;
      if (x < cam.x - 60 || x > cam.x + W + 60) continue;
      c.strokeStyle = 'rgba(90,168,255,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 30, y + 10); c.lineTo(x - 8, y + 2); c.lineTo(x + 26, y + 14); c.stroke();
      drawCrystal(c, x, y, 7 + hr(i) * 6, hr(i + 1) > .5 ? '#5aa8ff' : '#8f7dff', t + i);
    }
    // 바닥 (바위 + 레일)
    for (const s of world.solids) {
      if (s.x + s.w < cam.x - 40 || s.x > cam.x + W + 40) continue;
      const isGround = s.y === lv.ground && s.h > 200;
      fillPar(c, rockPat('ug_floor', '#1b1a33', 'rgba(110,100,170,.16)'), 0, 0, s.x, s.y, s.w, Math.min(s.h, 220));
      c.fillStyle = 'rgba(160,150,230,.25)'; c.fillRect(s.x, s.y, s.w, 3);
      if (isGround) {
        const x0 = Math.max(s.x, cam.x - 40), x1 = Math.min(s.x + s.w, cam.x + W + 40);
        for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) { c.fillStyle = '#3b2a20'; c.fillRect(x, s.y + 16, 26, 6); }
        c.fillStyle = '#6d6f86'; c.fillRect(x0, s.y + 13, x1 - x0, 3); c.fillRect(x0, s.y + 23, x1 - x0, 3);
      }
    }
    // 광차
    for (const mx of [200, 1320]) {
      if (mx < cam.x - 120 || mx > cam.x + W + 40) continue;
      const y = lv.ground;
      c.fillStyle = '#2f2b3e'; c.beginPath(); c.moveTo(mx, y - 46); c.lineTo(mx + 96, y - 46); c.lineTo(mx + 86, y - 12); c.lineTo(mx + 10, y - 12); c.fill();
      c.fillStyle = '#4a4560'; c.fillRect(mx - 2, y - 50, 100, 6);
      c.fillStyle = '#0e0d18'; ell(c, mx + 24, y - 8, 9, 9); c.fill(); ell(c, mx + 72, y - 8, 9, 9); c.fill();
      drawCrystal(c, mx + 34, y - 54, 8, '#5aa8ff', t); drawCrystal(c, mx + 58, y - 52, 6, '#8f7dff', t + 1);
    }
    // 나무 비계 (일방향 발판)
    for (const o of world.oneway) {
      if (o.x + o.w < cam.x - 40 || o.x > cam.x + W + 40) continue;
      c.fillStyle = '#4a3324'; c.fillRect(o.x, o.y, o.w, 10);
      c.fillStyle = '#5d412d'; for (let x = o.x; x < o.x + o.w; x += 22) c.fillRect(x + 1, o.y + 1, 19, 4);
      c.strokeStyle = '#2e2018'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(o.x + 12, o.y + 10); c.lineTo(o.x + 12, lv.ground); c.moveTo(o.x + o.w - 12, o.y + 10); c.lineTo(o.x + o.w - 12, lv.ground); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.moveTo(o.x + 12, o.y + 20); c.lineTo(o.x + o.w - 12, lv.ground - 10); c.stroke();
    }
    for (const l of world.ladders) { c.fillStyle = '#4a3324'; c.fillRect(l.x, l.y, 5, l.h); c.fillRect(l.x + l.w - 5, l.y, 5, l.h); for (let y = l.y + 10; y < l.y + l.h; y += 22) c.fillRect(l.x, y, l.w, 4); }
  },
  front(c, cam, t, lv) {
    // 앞쪽 나무 지지대
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 300;
      if (x < cam.x - 60 || x > cam.x + W + 60) continue;
      c.fillStyle = 'rgba(30,20,14,.9)'; c.fillRect(x, 0, 18, 110); c.fillRect(x - 30, 100, 78, 14);
    }
  },
  fg(c) {
    const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95);
    g.addColorStop(0, 'rgba(10,8,30,0)'); g.addColorStop(1, 'rgba(10,8,30,.55)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  },
};

// ----- 등록 -----
BOSSES.oculus = {
  id: 'oculus', order: 4, name: '오큘러스', title: '데미우르고스 오큘러스', ref: '하데스', place: '나디르 지하',
  desc: '천장의 감시 카메라로 모든 것을 지켜보는 자. 카메라가 살아 있으면 방벽으로 피해가 줄고, 불빛에 오래 비치면 그림자 창이 솟는다. 케르베로스와 스틱스 강을 부린다.',
  stars: 4, theme: 'underground', music: 'boss', spawnX: 1150, color: '#7a7dff',
  cls: () => Oculus,
  portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawOculus(c, 0, 0, -1, { t: G.t }); c.restore(); },
  intro: [['oculus', '어서 오렴, 프로메. 네가 태어난 날부터 지금까지… 전부 보고 있었단다.'], ['oculus', '이 무대에서 벗어날 수 있다고 생각했니?']],
  outro: [['oculus', '…카메라 너머의 너는, 이렇게 빛나지 않았는데.']],
  level: { oneway: [[380, 440, 180], [1040, 440, 180]] },
};
SPK.oculus = { name: '오큘러스', color: '#9ea2ff', head: (c) => drawOculus(c, 0, 88, 1, { t: G.t }) };

})();

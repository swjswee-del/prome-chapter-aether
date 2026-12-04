'use strict';
// ===== 보스 도전: 데미우르고스 오큘러스 (하데스) — 감시와 그림자 =====
// 나디르 지하. 숨겨진 감시 카메라(카메라 눈)로 모든 것을 지켜보고 조작한다.
// 1페이즈: 카메라 눈의 서치라이트에 오래 머물면 표식 → 그림자 창, 그림자 이동 + 지팡이 휘두르기, 그림자 구체, 분신(가짜는 그림자가 없다)
// 2페이즈(HP 50% 이하): 조명이 꺼지고 카메라 불빛만 남음, 눈 증가, 표식 가속, 암전 연속 창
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
  // 지팡이 (카메라 렌즈 오브)
  const sa = st.staff ?? 0; // 0 기본, 1 휘두름
  c.save(); c.translate(10, -52); c.rotate(-0.15 + sa * 1.9);
  c.strokeStyle = '#2b2d3c'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -34); c.stroke();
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

// ----- 카메라 눈 (서치라이트로 표식) -----
class OculusEye extends Enemy {
  constructor(boss, baseX, baseY, range, ph) {
    super(baseX - 15, baseY - 15, 30, 30, 3);
    this.boss = boss; this.baseX = baseX; this.baseY = baseY; this.range = range; this.ph = ph;
    this.heavy = true; this.markT = 0; this.cool = 0; this.broken = false; this.respawnT = 0; this.ang = Math.PI / 2; this.z = 2; this.spawnK = 0;
  }
  get thr() { return this.boss.phase2 ? .45 : .6; }
  get half() { return .2; }
  update(dt) {
    super.update(dt);
    this.spawnK = Math.min(1, this.spawnK + dt * 2);
    if (this.broken) {
      this.respawnT -= dt; this.markT = 0;
      if (Math.random() < .2) Particles.add({ x: this.cx + rand(-8, 8), y: this.cy, vx: rand(-40, 40), vy: rand(40, 120), g: 400, life: .4, size: 2, color: '#ffd27a' });
      if (this.respawnT <= 0) { this.broken = false; this.hittable = true; this.hp = this.maxHp; sfx('beep'); }
      return;
    }
    const sp = this.boss.phase2 ? 1.35 : 1;
    this.x = this.baseX + Math.sin(this.t * .45 * sp + this.ph) * this.range - this.w / 2;
    this.y = this.baseY + Math.sin(this.t * 1.7 + this.ph) * 8 - this.h / 2;
    this.ang = Math.PI / 2 + Math.sin(this.t * .85 * sp + this.ph * 1.7) * .55;
    this.cool = Math.max(0, this.cool - dt);
    const p = World.player, b = this.boss;
    if (!p || !b.active || b.down) { this.markT = Math.max(0, this.markT - dt * 2); return; }
    const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy);
    let da = Math.atan2(dy, dx) - this.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    const inside = Math.abs(da) < this.half && d < this.coneLen() + 40 && this.cool <= 0;
    if (inside) {
      this.markT += dt;
      if (this.markT >= this.thr) {
        if (b.requestLance(p.cx)) { this.markT = 0; this.cool = .9; sfx('warn'); } else this.markT = this.thr;
      }
    } else this.markT = Math.max(0, this.markT - dt * 1.5);
  }
  coneLen() { const gy = this.boss.groundY; return Math.min(700, (gy - this.cy) / Math.max(.3, Math.sin(this.ang))); }
  floorSpot() { const L = this.coneLen(); return { x: this.cx + Math.cos(this.ang) * L, y: this.cy + Math.sin(this.ang) * L }; }
  die() {
    this.broken = true; this.hittable = false; this.respawnT = this.boss.phase2 ? 6 : 7.5; this.markT = 0;
    sfx('boom'); World.shake(3, .12);
    Particles.burst(this.cx, this.cy, 16, { color: '#c9c3ff', glow: true, max: 260 });
  }
  draw(c) {
    const a = this.spawnK;
    if (!this.broken) {
      // 서치라이트 원뿔
      const L = this.coneLen(), k = clamp(this.markT / this.thr, 0, 1);
      const col = k > 0 ? `255,${Math.round(120 - 60 * k)},${Math.round(160 - 60 * k)}` : '170,160,255';
      c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(this.cx, this.cy, this.cx + Math.cos(this.ang) * L, this.cy + Math.sin(this.ang) * L);
      g.addColorStop(0, `rgba(${col},${.32 + .2 * k})`); g.addColorStop(1, `rgba(${col},.05)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(this.cx, this.cy);
      c.lineTo(this.cx + Math.cos(this.ang - this.half) * L, this.cy + Math.sin(this.ang - this.half) * L);
      c.lineTo(this.cx + Math.cos(this.ang + this.half) * L, this.cy + Math.sin(this.ang + this.half) * L);
      c.closePath(); c.fill();
      const f = this.floorSpot(); c.fillStyle = `rgba(${col},.25)`; ell(c, f.x, f.y, 46, 8); c.fill();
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
      const lx = Math.cos(this.ang) * 4, ly = Math.sin(this.ang) * 4;
      c.fillStyle = '#e8e4ff'; ell(c, lx * .4, ly * .4, 9, 8); c.fill();
      c.fillStyle = this.markT > 0 ? '#ff4d6a' : VIO; c.shadowColor = c.fillStyle; c.shadowBlur = 12;
      ell(c, lx, ly, 4.5, 4.5); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#05060f'; ell(c, lx, ly, 2, 2); c.fill();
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
    const p = World.player; if (!p || this.fading) return;
    const ox = this.cx + this.face * 14, oy = this.feet - 92, a = Math.atan2(p.cy - oy, p.cx - ox);
    World.add(new Bullet(ox, oy, Math.cos(a) * 220, Math.sin(a) * 220, { r: 9, color: '#7fd8ff', life: 3.5 }));
  }
  die() {
    this.dead = true; sfx('blink');
    Particles.burst(this.cx, this.cy, 18, { color: '#7fd8ff', glow: true, max: 240 });
  }
  draw(c) { drawOculus(c, this.cx, this.feet, this.face, { t: this.t + 1.3, alpha: this.alpha * .92, fake: true, charge: this.boss.state === 'decoyHold', flash: this.flashT > 0 }); }
}

// ----- 보스 본체 -----
class Oculus extends Enemy {
  constructor(x, feetY) {
    super(x - 18, feetY - 96, 36, 96, 150);
    this.title = '데미우르고스 오큘러스';
    this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
    this.z = 1; this.heavy = true; this.groundY = feetY;
    this.state = 'idle'; this.st = 0; this.alpha = 1; this.staff = 0; this.charge = false;
    this.history = []; this.eyes = []; this.decoys = []; this.lanceCD = 1.5; this.dest = null;
    this.lowSaid = false; this.decoyTold = false; this.spawned = false; this.face = -1;
  }
  bubblePos() { return { x: this.cx, y: this.y - 34 }; }
  get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
  get sp() { return this.phase2 ? 1.2 : 1; }
  setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
  facePlayer() { const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1; }

  spawnEyes(n) {
    const a = this.arena, span = a.x1 - a.x0;
    for (let i = 0; i < n; i++) {
      const bx = a.x0 + span * (i + .5) / n, by = 170 + (i % 2) * 70;
      this.eyes.push(World.add(new OculusEye(this, bx, by, Math.min(220, span / n / 2), i * 1.9 + this.eyes.length)));
    }
  }
  requestLance(x) {
    if (!this.active || this.down || this.lanceCD > 0) return false;
    const a = this.arena;
    World.add(new ShadowLance(clamp(x, a.x0 + 20, a.x1 - 20), this.groundY, this.phase2 ? .5 : .62));
    this.lanceCD = this.phase2 ? 1.3 : 2.0;
    return true;
  }
  pickAttack() {
    const opts = [['orbs', 3], ['sink', 3.5], ['decoy', 2]];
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
      this.spawnEyes(2);
    }
    if (!this.lowSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowSaid = true; UI.bubble(this, '…이 장면은, 내 각본에 없었다.', 3); }
  }
  clearMinions() {
    for (const e of this.eyes) e.dead = true;
    for (const d of this.decoys) d.dead = true;
    this.eyes = []; this.decoys = [];
    for (const e of World.ents) if (e instanceof ShadowLance) e.dead = true;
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

  update(dt) {
    Entity.prototype.update.call(this, dt);
    const p = World.player, a = this.arena, sp = this.sp;
    this.invul = !this.active || this.down || this.alpha < .4;
    this.st += dt;
    this.lanceCD = Math.max(0, this.lanceCD - dt);
    if (this.active && !this.spawned) { this.spawned = true; this.spawnEyes(2); }
    this.decoys = this.decoys.filter(d => !d.dead);
    let grav = true;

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
          const base = Math.atan2(p.cy - oy, p.cx - ox), n = this.phase2 ? 5 : 3;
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
          const side = p.cx < (a.x0 + a.x1) / 2 ? 1 : -1;
          this.dest = clamp(p.cx + side * 80, a.x0 + 40, a.x1 - 40);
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
          const ox = this.cx + this.face * 12, oy = this.feet - 92, ang = Math.atan2(p.cy - oy, p.cx - ox);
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
          if (this.st >= tt && this.st - dt < tt) { this.lanceCD = 0; this.requestLance(p.cx); this.lanceCD = .4; }
        }
        if (this.st > 2.7) this.recover(.9);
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
      for (const e of World.ents) if (e instanceof ShadowLance) L.push({ x: e.gx, y: e.gy - 40, r: 90, a: .7 });
      World.lights = L;
    }
  }
  tryHit(box, dmg) { const p = World.player; if (!this.hitDone && p && overlap(box, p)) { if (p.damage(dmg, this)) this.hitDone = true; } }

  draw(c) {
    const p = World.player;
    // 표식 진행 (플레이어 위 조준 표시)
    let mk = 0; for (const e of this.eyes) if (!e.broken) mk = Math.max(mk, e.markT / e.thr);
    if (p && mk > 0 && this.active) {
      const r = 30 - 14 * mk;
      c.save(); c.strokeStyle = '#ff4d6a'; c.globalAlpha = .4 + .6 * mk; c.lineWidth = 2; c.shadowColor = '#ff4d6a'; c.shadowBlur = 8;
      c.beginPath(); c.arc(p.cx, p.cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * mk); c.stroke();
      c.beginPath(); c.moveTo(p.cx - r - 6, p.cy); c.lineTo(p.cx - r + 3, p.cy); c.moveTo(p.cx + r - 3, p.cy); c.lineTo(p.cx + r + 6, p.cy); c.stroke();
      c.restore();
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
  desc: '나디르 곳곳의 감시 카메라로 모든 것을 지켜보는 자. 서치라이트에 오래 머물면 그림자 창이 솟는다.',
  stars: 4, theme: 'underground', music: 'boss', spawnX: 1150, color: '#7a7dff',
  cls: () => Oculus,
  portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawOculus(c, 0, 0, -1, { t: G.t }); c.restore(); },
  intro: [['oculus', '어서 오렴, 프로메. 네가 태어난 날부터 지금까지… 전부 보고 있었단다.'], ['oculus', '이 무대에서 벗어날 수 있다고 생각했니?']],
  outro: [['oculus', '…카메라 너머의 너는, 이렇게 빛나지 않았는데.']],
  level: { oneway: [[380, 440, 180], [1040, 440, 180]] },
};
SPK.oculus = { name: '오큘러스', color: '#9ea2ff', head: (c) => drawOculus(c, 0, 88, 1, { t: G.t }) };

})();

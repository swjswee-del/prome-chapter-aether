'use strict';
// ===== 보스 도전: 데미우르고스 이페스 (헤파이스토스) =====
// 컨트롤 타워 위에서 강화 판도라를 에너지선으로 번갈아 조종한다.
// 연결된 개체를 때리면 그 피해가 이페스에게 그대로 전달된다.
(function () {
  const hr = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const LINK_COLORS = ['#ff4d5e', '#5dff8f', '#6ad8ff'];
  // 연결 색상별 규칙: 빨강 = 반사 / 초록 = 수리(회복) / 하늘 = 방벽(동결)
  const LINK_NAMES = ['반사 모드', '수리 모드', '방벽 모드'];
  const LINK_DESC = ['연결 안 된 개체를 치면 피해가 줄어든 뒤 반사돼요', '연결 안 된 개체를 치면 이페스가 회복해요', '연결 안 된 개체는 방벽에 막히고, 몸이 얼어붙어요'];
  const TOWER_H = 260, TOWER_W = 70;
  const REDUCE = .35;        // 연결되지 않은 개체가 받는 피해 배율
  const rgbOf = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const [r, g, b] = rgbOf(h); return `rgba(${r},${g},${b},${a})`; };

  // ----- 떠오르는 글자 · 십자 · 링 효과 -----
  class IfesFx extends Entity {
    constructor(kind, x, y, o = {}) {
      super(x, y, 1, 1);
      this.kind = kind; this.life = o.life || .8; this.color = o.color || '#ffffff'; this.text = o.text || ''; this.size = o.size || 18;
      this.x0 = x; this.y0 = y; this.tx = o.tx ?? x; this.ty = o.ty ?? y; this.r = o.r || 40; this.z = 9;
    }
    update(dt) {
      super.update(dt);
      const k = clamp(this.t / this.life, 0, 1);
      if (this.kind === 'cross') { const e = k * k * (3 - 2 * k); this.x = lerp(this.x0, this.tx, e); this.y = lerp(this.y0, this.ty, e) - Math.sin(k * Math.PI) * 36; }
      else if (this.kind === 'text') this.y -= 46 * dt;
      if (this.t >= this.life) this.dead = true;
    }
    draw(c) {
      const k = clamp(this.t / this.life, 0, 1);
      c.save();
      if (this.kind === 'text') {
        c.globalAlpha = 1 - Math.max(0, k - .6) / .4; c.textAlign = 'center'; c.font = font(this.size, true);
        c.lineWidth = 4; c.strokeStyle = 'rgba(8,8,12,.9)'; c.strokeText(this.text, this.x, this.y); c.fillStyle = this.color; c.fillText(this.text, this.x, this.y);
      } else if (this.kind === 'cross') {
        c.globalAlpha = 1 - Math.max(0, k - .7) / .3; c.fillStyle = this.color; c.shadowColor = this.color; c.shadowBlur = 10;
        c.fillRect(this.x - 2.5, this.y - 8, 5, 16); c.fillRect(this.x - 8, this.y - 2.5, 16, 5);
      } else if (this.kind === 'ring') {
        c.globalAlpha = 1 - k; c.strokeStyle = this.color; c.lineWidth = 5 * (1 - k) + 1; c.shadowColor = this.color; c.shadowBlur = 14;
        c.beginPath(); c.arc(this.x, this.y, this.r * (.3 + .7 * easeOut(k)), 0, Math.PI * 2); c.stroke();
      }
      c.restore();
    }
  }
  // 반사 볼트: 비연결 개체에서 튕겨 나와 프로메에게 날아간다 (대시로 피할 수 있음)
  class IfesReflectBolt extends Entity {
    constructor(x, y, amt, color) {
      super(x - 7, y - 7, 14, 14); this.amt = amt; this.color = color; this.z = 7; this.trail = [];
      const p = World.player, a = p ? Math.atan2(p.cy - y, p.cx - x) : 0; this.vx = Math.cos(a) * 500; this.vy = Math.sin(a) * 500;
    }
    update(dt) {
      super.update(dt); const p = World.player; if (!p) { this.dead = true; return; }
      const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy) || 1, k = 1 - Math.pow(.0008, dt);
      this.vx = lerp(this.vx, dx / d * 820, k); this.vy = lerp(this.vy, dy / d * 820, k);
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.trail.push({ x: this.cx, y: this.cy }); if (this.trail.length > 10) this.trail.shift();
      if (overlap(this, p)) { p.damage(this.amt, { cx: this.cx, x: this.cx }); this.dead = true; Particles.burst(this.cx, this.cy, 10, { color: this.color, glow: true, max: 240 }); }
      if (this.t > 1) this.dead = true;
    }
    draw(c) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.trail.length; i++) { c.globalAlpha = i / this.trail.length * .6; c.fillStyle = this.color; ell(c, this.trail[i].x, this.trail[i].y, 5, 5); c.fill(); }
      c.globalAlpha = 1; c.shadowColor = this.color; c.shadowBlur = 16; c.fillStyle = this.color; ell(c, this.cx, this.cy, 8, 8); c.fill(); c.fillStyle = '#ffffff'; ell(c, this.cx, this.cy, 3.5, 3.5); c.fill();
      c.restore();
    }
  }
  // 모루 낙하 (헤파이스토스의 대장간): 예고 → 낙하 → 충격파
  class IfesAnvilStrike extends Entity {
    constructor(tx, gy, boss, delay) { super(tx - 32, -140, 64, 36); this.tx = tx; this.gy = gy; this.boss = boss; this.delay = delay; this.phase = 'wait'; this.pt = 0; this.vy = 0; this.z = 6; this.hitDone = false; this.ringHit = false; }
    update(dt) {
      super.update(dt); const p = World.player;
      if (this.phase === 'wait') { this.delay -= dt; if (this.delay <= 0) { this.phase = 'mark'; this.pt = 0; sfx('warn'); } return; }
      this.pt += dt;
      if (this.phase === 'mark') { if (this.pt >= .8) { this.phase = 'fall'; this.pt = 0; this.vy = 0; } }
      else if (this.phase === 'fall') {
        this.vy += 4200 * dt; this.y += this.vy * dt;
        if (!this.hitDone && p && overlap(this, p)) { if (p.damage(2, { cx: this.tx, x: this.tx })) this.hitDone = true; }
        if (this.y + this.h >= this.gy - 2) {
          this.y = this.gy - this.h - 2; this.phase = 'impact'; this.pt = 0; sfx('boom'); World.shake(7, .25);
          Particles.burst(this.tx, this.gy - 6, 20, { color: '#ffb36a', glow: true, max: 340, g: 500 });
          Particles.burst(this.tx, this.gy - 6, 8, { color: '#d4af37', max: 260, g: 600, size: 5 });
        }
      } else if (this.phase === 'impact') {
        const r = 130 * clamp(this.pt / .35, 0, 1);
        if (!this.ringHit && p && p.feet > this.gy - 34 && Math.abs(p.cx - this.tx) < r + 10 && this.pt > .04) { if (p.damage(1, { cx: this.tx, x: this.tx })) this.ringHit = true; }
        if (this.pt > .5) this.dead = true;
      }
    }
    draw(c) {
      if (this.phase === 'wait') return;
      const gy = this.gy;
      if (this.phase === 'mark' || this.phase === 'fall') {
        const k = this.phase === 'mark' ? clamp(this.pt / .8, 0, 1) : 1;
        c.save(); c.strokeStyle = `rgba(255,190,90,${.4 + .5 * k})`; c.lineWidth = 2.5; c.shadowColor = '#ffb36a'; c.shadowBlur = 10;
        ell(c, this.tx, gy - 2, 50 - 12 * k, 9); c.stroke(); c.setLineDash([10, 9]); c.beginPath(); c.moveTo(this.tx, 0); c.lineTo(this.tx, gy - 10); c.stroke(); c.setLineDash([]);
        c.globalAlpha = .25 + .45 * k; this.drawAnvil(c, this.tx, 60 + 6 * Math.sin(G.t * 12)); c.restore();
      }
      if (this.phase === 'fall' || this.phase === 'impact') { c.save(); this.drawAnvil(c, this.cx, this.y + this.h * .55); c.restore(); }
      if (this.phase === 'impact') {
        const k = clamp(this.pt / .35, 0, 1);
        c.save(); c.strokeStyle = `rgba(255,190,90,${1 - k * .7})`; c.lineWidth = 6 * (1 - k) + 2; c.shadowColor = '#ffb36a'; c.shadowBlur = 16;
        ell(c, this.tx, gy - 4, 130 * k, 12 * k + 3); c.stroke(); c.restore();
      }
    }
    drawAnvil(c, x, y) {
      c.save(); c.translate(x, y);
      c.fillStyle = '#2a2d34'; c.beginPath(); c.moveTo(-32, -18); c.lineTo(26, -18); c.lineTo(46, -10); c.lineTo(26, -5); c.lineTo(16, -5); c.lineTo(22, 14); c.lineTo(-22, 14); c.lineTo(-14, -5); c.lineTo(-32, -5); c.closePath(); c.fill();
      c.fillStyle = '#d4af37'; c.fillRect(-32, -20, 58, 4); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-28, -16, 50, 3);
      c.strokeStyle = '#ff6a4d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, 4); c.lineTo(12, 4); c.stroke();
      c.restore();
    }
  }
  // 황금 그물 (헤파이스토스가 아레스와 아프로디테를 가둔 그물): 맞으면 잠시 움직임이 둔해진다
  class IfesNetZone extends Entity {
    constructor(tx, gy, boss) { super(tx - 95, gy - 170, 190, 170); this.tx = tx; this.gy = gy; this.boss = boss; this.phase = 'mark'; this.pt = 0; this.ny = -220; this.hitDone = false; this.z = 6; sfx('warn'); }
    update(dt) {
      super.update(dt); this.pt += dt; const p = World.player;
      if (this.phase === 'mark') { if (this.pt >= .85) { this.phase = 'fall'; this.pt = 0; } }
      else if (this.phase === 'fall') {
        const k = clamp(this.pt / .22, 0, 1); this.ny = lerp(-220, this.gy - 170, k * k);
        if (k >= 1) {
          this.phase = 'lie'; this.pt = 0; sfx('land'); World.shake(4, .15);
          if (p && Math.abs(p.cx - this.tx) < 95 && p.feet > this.gy - 175) {
            if (p.damage(1, { cx: this.tx, x: this.tx })) { p.stickyT = Math.max(p.stickyT || 0, 1); World.add(new IfesFx('text', p.cx, p.y - 12, { text: '그물!', color: '#ffd27a', size: 18 })); }
          }
        }
      } else if (this.pt > .8) this.dead = true;
    }
    draw(c) {
      const gy = this.gy, x0 = this.tx - 95;
      if (this.phase === 'mark') {
        const k = clamp(this.pt / .85, 0, 1);
        c.save(); c.fillStyle = `rgba(255,210,122,${.05 + .12 * k})`; c.fillRect(x0, gy - 170, 190, 170);
        c.strokeStyle = `rgba(255,210,122,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(x0, gy - 170, 190, 170); c.setLineDash([]);
        ell(c, this.tx, gy - 2, 95 - 14 * k, 9); c.stroke(); c.restore();
        return;
      }
      const a = this.phase === 'lie' ? 1 - this.pt / .8 : 1;
      c.save(); c.globalAlpha = a; c.strokeStyle = '#d4af37'; c.lineWidth = 2; c.shadowColor = '#ffd27a'; c.shadowBlur = 8;
      const top = this.ny, h = 170;
      for (let i = 0; i <= 8; i++) { const x = x0 + i * 190 / 8; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + Math.sin(i + this.t * 3) * 5, top + h / 2, x, top + h); c.stroke(); }
      for (let j = 0; j <= 6; j++) { const y = top + j * h / 6; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(this.tx, y + 8, x0 + 190, y); c.stroke(); }
      c.restore();
    }
  }
  // 판도라의 항아리 (피토스): 2페이즈에 뚜껑이 열리며 불씨가 새어 나온다
  function drawJar(c, x, y, open, t) {
    c.save(); c.translate(x, y);
    const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#5a311e'); g.addColorStop(.5, '#b06a3c'); g.addColorStop(1, '#4a2818');
    c.fillStyle = g; c.beginPath(); c.moveTo(-15, -54); c.quadraticCurveTo(-38, -34, -27, -8); c.lineTo(-19, 0); c.lineTo(19, 0); c.lineTo(27, -8); c.quadraticCurveTo(38, -34, 15, -54); c.closePath(); c.fill();
    c.fillStyle = '#d4af37'; c.fillRect(-30, -32, 60, 3); c.fillRect(-22, -14, 44, 2);
    c.strokeStyle = '#d4af37'; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 9 - 4, -26); c.lineTo(i * 9, -20); c.lineTo(i * 9 + 4, -26); c.stroke(); }
    c.fillStyle = '#7a4527'; c.fillRect(-13, -64, 26, 11);
    if (open) {
      const gl = c.createRadialGradient(0, -66, 2, 0, -66, 34); gl.addColorStop(0, 'rgba(255,190,100,.8)'); gl.addColorStop(1, 'rgba(255,100,50,0)');
      c.fillStyle = gl; c.fillRect(-36, -100, 72, 70);
      c.fillStyle = '#b06a3c'; c.save(); c.translate(24, -70); c.rotate(.9); ell(c, 0, 0, 15, 4.5); c.fill(); c.restore();
    } else { c.fillStyle = '#b06a3c'; ell(c, 0, -64, 15, 5); c.fill(); c.fillStyle = '#d4af37'; ell(c, 0, -66, 4, 2); c.fill(); }
    c.restore();
  }

  // ----- 이페스 그리기 (발밑 중앙 기준) -----
  function drawIfes(c, x, y, face, st = {}) {
    const t = st.t || 0;
    c.save(); c.translate(x, y);
    if (st.flash) c.filter = 'brightness(2.2)';
    c.scale(face, 1);
    if (st.down) { c.translate(0, 10); c.rotate(-.18); }
    // 로브 자락 (금테)
    c.fillStyle = '#3a1f2a';
    c.beginPath(); c.moveTo(-13, -44); c.lineTo(-17, -2); c.lineTo(15, -2); c.lineTo(12, -44); c.closePath(); c.fill();
    c.fillStyle = '#d4af37'; c.fillRect(-17, -6, 32, 3);
    // 다리
    c.strokeStyle = '#2a2224'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-4, -10); c.lineTo(-5, -1); c.moveTo(5, -10); c.lineTo(6, -1); c.stroke();
    // 가죽 앞치마
    c.fillStyle = '#7a4a2a'; rrect(c, -9, -40, 18, 34, 4); c.fill();
    c.strokeStyle = '#4e2e18'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-9, -24); c.lineTo(9, -24); c.stroke();
    c.fillStyle = '#c9a24b'; c.fillRect(-2, -34, 4, 4);
    // 다리 보조기 (절뚝이는 신의 상징)
    c.strokeStyle = '#d4af37'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6.5, -14); c.lineTo(-6.5, -2); c.moveTo(-2.5, -14); c.lineTo(-2.5, -2); c.moveTo(-7, -8); c.lineTo(-2, -8); c.stroke();
    // 왼팔 (살) + 황금 지팡이
    c.strokeStyle = '#3a1f2a'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-10, -40); c.lineTo(-14, -26); c.stroke();
    c.strokeStyle = '#d4af37'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-14, -27); c.lineTo(-20, -1); c.moveTo(-14, -27); c.quadraticCurveTo(-18, -34, -10, -31); c.stroke();
    // 기계 의수 + 렌치형 컨트롤러
    const g = st.gesture || 0;
    const ang = lerp(.6, -1.25, g) + Math.sin(t * 2) * .04;
    c.save(); c.translate(10, -40); c.rotate(ang);
    c.fillStyle = '#8a8f98'; rrect(c, -3, -3, 16, 6, 3); c.fill();
    c.fillStyle = '#5a5f68'; c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#a7adb7'; rrect(c, 13, -3, 12, 6, 3); c.fill();
    c.fillStyle = '#ff6a4d'; c.fillRect(6, -1, 4, 2);
    // 렌치
    c.strokeStyle = '#6b6f78'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(24, 0); c.lineTo(42, 0); c.stroke();
    c.strokeStyle = '#9aa0aa'; c.lineWidth = 3;
    c.beginPath(); c.arc(46, 0, 6, .9, Math.PI * 2 - .9); c.stroke();
    c.fillStyle = st.linkColor || '#ff6a4d'; c.shadowColor = c.fillStyle; c.shadowBlur = 12 + g * 10;
    c.beginPath(); c.arc(46, 0, 2.8, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    c.restore();
    // 머리
    const hy = -56;
    c.fillStyle = PAL.skin; ell(c, 0, hy, 13, 13); c.fill();
    // 헝클어진 검붉은 머리
    c.fillStyle = '#6e1f24';
    c.beginPath(); c.moveTo(-15, hy + 2);
    const spikes = [[-17, hy - 12], [-10, hy - 22], [-4, hy - 14], [2, hy - 25], [7, hy - 15], [14, hy - 21], [16, hy - 6]];
    for (const [sx, sy] of spikes) c.lineTo(sx, sy + Math.sin(t * 3 + sx) * 1.2);
    c.lineTo(15, hy + 2); c.lineTo(10, hy - 6); c.lineTo(-10, hy - 6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-14, hy); c.lineTo(-19, hy + 12); c.lineTo(-10, hy + 4); c.fill();
    // 고글
    c.fillStyle = '#3b2b22'; c.fillRect(-14, hy - 4, 28, 5);
    c.fillStyle = '#ffb36a'; c.shadowColor = '#ff8a4d'; c.shadowBlur = 8;
    ell(c, 3, hy - 1.5, 4.5, 3.6); c.fill(); ell(c, 10, hy - 1.5, 3.5, 3.2); c.fill(); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(1, hy - 3, 2, 1.5);
    // 입 (호기심 가득한 미소)
    c.strokeStyle = PAL.eye; c.lineWidth = 1.3;
    c.beginPath(); if (st.down) { c.moveTo(4, hy + 7); c.lineTo(9, hy + 7); } else c.arc(6, hy + 5, 3, .2, Math.PI - .4); c.stroke();
    c.restore(); c.filter = 'none';
  }

  // ----- 강화 판도라 (이페스가 조종) -----
  class IfesUnit extends Enemy {
    constructor(boss, x, feetY, idx) {
      super(x - 22, -120, 44, 70, 8);
      this.boss = boss; this.idx = idx; this.groundY = feetY;
      this.state = 'drop'; this.st = 0; this.cd = 1.2; this.linked = false; this.linkColor = null;
      this.downT = 0; this.repairT = 0; this.stun = 0; this.hitDone = false; this.wave = null; this.sparkT = 0;
    }
    get sp() { return this.boss.phase2 ? 1.18 : 1; }
    setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
    hurt(dmg, src, o = {}) {
      if (this.state === 'off' || this.state === 'drop') return;
      if (this.state === 'downed' || this.state === 'repair') {
        // 빈사 상태: 피해 없음, 불꽃만 튐
        this.flashT = .06; Particles.burst(this.cx, this.cy, 4, { color: '#ffb36a', max: 160 }); sfx('step');
        return;
      }
      if (!this.boss.active) return;
      if (this.linked) { this.boss.linkDamage(dmg, this); super.hurt(dmg, src, o); return; }
      // 연결되지 않은 개체: 피해가 줄고(×0.35) 이페스에게는 전달되지 않는다. 연결 색상에 따라 반사 / 회복 / 방벽이 걸린다.
      const k = this.boss.offLinkHit(this, dmg, src, o);
      if (k > 0) super.hurt(k, src, o);
    }
    die() {
      // 영구 파괴 대신 빈사 상태
      this.hp = 0; this.linked = false; this.setState('downed');
      this.downT = this.boss.phase2 ? 4.5 : 6; this.vx = 0; this.wave = null;
      sfx('boom'); World.shake(4, .15);
      Particles.burst(this.cx, this.cy, 16, { color: '#ffd27a', max: 260, glow: true });
      this.boss.onUnitDowned(this);
    }
    revive() {
      this.maxHp = Math.max(3, this.maxHp - 2); this.hp = this.maxHp;
      this.setState('walk'); this.cd = 1;
      Particles.burst(this.cx, this.cy, 20, { color: '#9dffb8', max: 240, glow: true }); sfx('pickup');
    }
    shutdown() { this.linked = false; this.hittable = false; this.wave = null; this.setState('off'); }
    update(dt) {
      Entity.prototype.update.call(this, dt);
      const p = World.player, B = this.boss;
      this.st += dt; this.stun = Math.max(0, this.stun - dt);
      const ax0 = (World.lv.arena ? World.lv.arena.x0 : 60) + 10, ax1 = B.towerX - TOWER_W / 2 - 50;
      const dx = p ? p.cx - this.cx : 0, dist = Math.abs(dx);
      switch (this.state) {
        case 'drop':
          if (this.onGround) { this.setState('walk'); World.shake(3, .12); sfx('land'); Particles.burst(this.cx, this.feet, 10, { color: '#8a93a3', g: 500, max: 200 }); }
          break;
        case 'walk': {
          if (!B.active) { this.vx *= .8; break; }
          this.cd -= dt;
          if (this.stun > 0) { this.vx *= .9; break; }
          const want = this.linked ? 150 * this.sp : 45;
          if (this.linked) { if (dist > 70) this.vx = Math.sign(dx) * want; else this.vx *= .7; }
          else { this.vx = dist > 160 ? Math.sign(dx) * want : Math.sin(this.t * .8 + this.idx * 2) * 30; }
          if (p) this.face = dx > 0 ? 1 : -1;
          const reach = this.linked ? 130 : 70;
          if (this.cd <= 0 && dist < reach && Math.abs(p.cy - this.cy) < 90) { this.setState('wind'); this.vx = 0; sfx('warn'); }
          break;
        }
        case 'wind':
          this.vx = 0;
          if (this.st > (this.linked ? .5 : .75)) { this.setState('slash'); this.vx = this.face * (this.linked ? 380 : 210); }
          break;
        case 'slash': {
          this.vx *= .92;
          const box = { x: this.face > 0 ? this.cx : this.cx - 72, y: this.y + 12, w: 72, h: 44 };
          if (!this.hitDone && this.st > .04 && this.st < .26 && p && overlap(box, p)) { if (p.damage(this.linked ? 2 : 1, this)) this.hitDone = true; }
          if (this.st > .45) { this.setState('walk'); this.cd = this.linked ? 1.2 : 2.4; }
          break;
        }
        case 'downed':
          this.vx *= .85; this.downT -= dt * (B.rule === 1 ? 1.6 : 1);
          this.sparkT -= dt;
          if (this.sparkT <= 0) { this.sparkT = rand(.08, .25); Particles.add({ x: this.cx + rand(-16, 16), y: this.y + rand(10, 40), vx: rand(-80, 80), vy: rand(-200, -60), g: 600, life: .4, size: 3, color: '#ffd27a', glow: true }); }
          if (this.downT <= 0 && B.active) { this.setState('repair'); this.repairT = 1.2; sfx('open'); }
          break;
        case 'repair':
          this.repairT -= dt * (B.rule === 1 ? 1.5 : 1);
          if (Math.random() < .5) Particles.add({ x: this.cx + rand(-18, 18), y: this.y + rand(0, 60), vy: -rand(30, 80), life: .5, size: 3, color: '#9dffb8', glow: true });
          if (this.repairT <= 0) this.revive();
          break;
        case 'off':
          this.vx *= .85;
          if (this.st > 1.3 && !this.gone) { this.gone = true; this.dead = true; Particles.burst(this.cx, this.cy, 18, { color: '#8a93a3', max: 220, g: 500 }); }
          break;
      }
      // 연결 개체의 충격파 (이페스 직접 공격)
      if (this.wave) {
        const w = this.wave; w.t += dt;
        if (w.t > 0 && !w.hit && p) {
          const r = 110 * clamp(w.t / .35, 0, 1);
          if (Math.abs(p.cx - w.x) < r && p.feet > this.groundY - 26) { if (p.damage(1, this)) w.hit = true; }
        }
        if (w.t > .45) this.wave = null;
      }
      this.vy += GRAV * dt; moveBody(this, dt);
      if (this.state !== 'drop' && this.state !== 'off') this.x = clamp(this.x, ax0, ax1 - this.w);
    }
    draw(c) {
      const off = this.state === 'off', downed = this.state === 'downed' || this.state === 'repair';
      drawShadow(c, this.cx, this.feet, 24);
      // 규칙 오라 (연결되지 않은 개체): 현재 연결 색상으로 표시
      const B = this.boss, rc = B.rule !== null && B.rule !== undefined ? LINK_COLORS[B.rule] : null;
      if (!this.linked && !downed && !off && rc && B.active) {
        const tt = G.t;
        c.save(); c.translate(this.cx, this.cy);
        if (B.rule === 2) { // 방벽: 육각 방울
          c.fillStyle = rgba(rc, .12 + .05 * Math.sin(tt * 4)); c.strokeStyle = rgba(rc, .75); c.lineWidth = 2.5; c.shadowColor = rc; c.shadowBlur = 12;
          c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + tt * .5; i ? c.lineTo(Math.cos(a) * 44, Math.sin(a) * 50) : c.moveTo(Math.cos(a) * 44, Math.sin(a) * 50); } c.closePath(); c.fill(); c.stroke();
        } else if (B.rule === 0) { // 반사: 붉은 가시 고리 + 되돌아오는 화살표
          c.strokeStyle = rgba(rc, .8); c.lineWidth = 2.2; c.shadowColor = rc; c.shadowBlur = 10; c.setLineDash([7, 7]); c.lineDashOffset = -tt * 40;
          ell(c, 0, 0, 40, 48); c.stroke(); c.setLineDash([]);
          c.beginPath(); c.arc(0, -64, 9, .5, Math.PI * 1.7); c.stroke(); c.fillStyle = rc; c.beginPath(); c.moveTo(7, -69); c.lineTo(14, -62); c.lineTo(5, -60); c.fill();
        } else { // 수리: 초록 십자 + 은은한 오라
          const g = c.createRadialGradient(0, 0, 6, 0, 0, 56); g.addColorStop(0, rgba(rc, .22)); g.addColorStop(1, rgba(rc, 0)); c.fillStyle = g; c.fillRect(-56, -56, 112, 112);
          c.fillStyle = rc; c.shadowColor = rc; c.shadowBlur = 10; const pl = 1 + .15 * Math.sin(tt * 6); c.fillRect(-2.5 * pl, -72, 5 * pl, 14); c.fillRect(-7 * pl, -67.5, 14 * pl, 5);
        }
        c.restore();
      }
      // 연결 표식: 고리 + 아래를 가리키는 화살표
      if (this.linked && !downed && !off) {
        const lc = this.linkColor, bob = Math.sin(G.t * 6) * 4;
        c.save(); c.strokeStyle = lc; c.lineWidth = 3; c.shadowColor = lc; c.shadowBlur = 14;
        ell(c, this.cx, this.cy, 36, 46); c.stroke();
        c.fillStyle = lc; c.beginPath(); c.moveTo(this.cx, this.y - 6 + bob); c.lineTo(this.cx - 10, this.y - 22 + bob); c.lineTo(this.cx + 10, this.y - 22 + bob); c.closePath(); c.fill();
        c.shadowBlur = 0; c.font = font(12, true); c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(8,8,12,.9)'; c.strokeText('연결!', this.cx, this.y - 28 + bob); c.fillText('연결!', this.cx, this.y - 28 + bob);
        c.restore();
      }
      // 연결 오라
      if (this.linked && !downed) {
        const g = c.createRadialGradient(this.cx, this.cy, 4, this.cx, this.cy, 56);
        g.addColorStop(0, this.linkColor + '55'); g.addColorStop(1, this.linkColor + '00');
        c.fillStyle = g; c.fillRect(this.cx - 56, this.cy - 56, 112, 112);
      }
      c.save(); c.translate(this.cx, this.feet);
      if (downed || off) { c.rotate(this.face * (off ? .5 : .22)); c.translate(0, 6); }
      c.scale(1.12, 1.12);
      drawPandora(c, 0, 0, this.face, {
        t: this.t, walk: Math.abs(this.vx) > 10 && !downed, charge: this.state === 'wind',
        atk: this.state === 'slash' ? clamp(this.st * 5, 0, 1) : 0, flash: this.flashT > 0, barrier: !downed && !off,
      });
      // 황금 자동인형 장식 (탈로스): 투구 장식과 정강이 띠
      c.save(); c.scale(this.face, 1);
      c.fillStyle = downed || off ? '#6a5a30' : '#d4af37'; c.beginPath(); c.moveTo(-4, -57); c.lineTo(3, -74); c.lineTo(9, -57); c.closePath(); c.fill();
      c.fillRect(-15, -12, 12, 3); c.fillRect(3, -12, 12, 3); c.fillRect(-20, -34, 40, 2);
      c.restore();
      // 강화 장갑 (어깨 판)
      c.scale(this.face, 1);
      c.fillStyle = downed || off ? '#4a4f5a' : '#5a3a3a';
      c.beginPath(); c.moveTo(-24, -54); c.lineTo(-6, -60); c.lineTo(-6, -48); c.lineTo(-24, -44); c.closePath(); c.fill();
      c.fillStyle = '#d4af37'; c.fillRect(-22, -50, 14, 2);
      if (this.linked && !downed) {
        c.fillStyle = this.linkColor; c.shadowColor = this.linkColor; c.shadowBlur = 14;
        rrect(c, 0, -46, 16, 6, 3); c.fill(); c.shadowBlur = 0;
      }
      if (downed || off) { c.fillStyle = '#1b1d22'; rrect(c, 0, -46, 16, 6, 3); c.fill(); }
      c.restore();
      if (this.state === 'wind') { c.fillStyle = this.linked ? this.linkColor : '#ff3d4f'; c.font = font(22, true); c.fillText('!', this.cx - 4, this.y - 14); }
      if (downed) {
        c.fillStyle = 'rgba(255,210,122,.9)'; c.font = font(12, true); c.textAlign = 'center';
        c.fillText(this.state === 'repair' ? '수리 중' : '빈사', this.cx, this.y - 10); c.textAlign = 'left';
      }
      if (this.wave) {
        const w = this.wave, k = clamp(w.t / .35, 0, 1);
        if (w.t < 0) { // 예고: 발밑 링
          c.strokeStyle = this.linkColor || '#ff4d5e'; c.globalAlpha = .4 + .4 * Math.sin(G.t * 30); c.lineWidth = 2;
          ell(c, w.x, this.groundY, 110, 10); c.stroke(); c.globalAlpha = 1;
        } else {
          c.strokeStyle = this.linkColor || '#ff4d5e'; c.globalAlpha = 1 - k * .7; c.lineWidth = 5; c.shadowColor = c.strokeStyle; c.shadowBlur = 14;
          ell(c, w.x, this.groundY - 4, 110 * k, 12 * k + 2); c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
        }
      }
    }
  }

  // ----- 미사일 -----
  class IfesMissile extends Entity {
    constructor(x, y, tx, groundY, delay, boss) {
      super(x - 6, y - 6, 12, 12); this.tx = tx; this.groundY = groundY; this.phase = 'wait'; this.delay = delay;
      this.vx = rand(-140, -40); this.vy = -620; this.boss = boss; this.z = 6; this.trail = [];
    }
    update(dt) {
      super.update(dt);
      if (this.phase === 'wait') { this.delay -= dt; if (this.delay <= 0) { this.phase = 'rise'; this.pt = 0; sfx('shot'); } return; }
      this.pt += dt;
      this.trail.push({ x: this.cx, y: this.cy }); if (this.trail.length > 14) this.trail.shift();
      if (this.phase === 'rise') {
        this.vy += 900 * dt; this.x += this.vx * dt; this.y += this.vy * dt;
        if (this.vy > -40) {
          // 목표 재조정 (유도성): 현재 플레이어 위치 쪽으로 살짝 당김
          const p = World.player; if (p) this.tx = lerp(this.tx, p.cx, .35);
          this.phase = 'mark'; this.pt = 0; this.sx = this.cx; this.sy = this.cy; sfx('warn');
        }
      } else if (this.phase === 'mark') {
        if (this.pt > .55) { this.phase = 'fall'; this.pt = 0; }
      } else if (this.phase === 'fall') {
        const k = clamp(this.pt / .42, 0, 1), e = k * k;
        this.x = lerp(this.sx, this.tx, e) - this.w / 2; this.y = lerp(this.sy, this.groundY - 8, e) - this.h / 2;
        if (k >= 1) this.explode();
      }
    }
    explode() {
      this.dead = true; sfx('boom'); World.shake(5, .18);
      Particles.burst(this.tx, this.groundY - 10, 24, { color: '#ffb36a', max: 300, glow: true });
      Particles.burst(this.tx, this.groundY - 10, 10, { color: '#5a5f68', max: 200, g: 600, size: 5 });
      const p = World.player;
      if (p && Math.abs(p.cx - this.tx) < 58 && p.feet > this.groundY - 90) p.damage(2, { cx: this.tx, x: this.tx });
    }
    draw(c) {
      if (this.phase === 'wait') return;
      if (this.phase === 'mark' || this.phase === 'fall') {
        const pulse = .5 + .5 * Math.sin(G.t * 22);
        c.strokeStyle = `rgba(255,77,94,${.5 + .4 * pulse})`; c.lineWidth = 2.5;
        ell(c, this.tx, this.groundY - 2, 52, 9); c.stroke();
        c.beginPath(); c.moveTo(this.tx - 10, this.groundY - 2); c.lineTo(this.tx + 10, this.groundY - 2); c.moveTo(this.tx, this.groundY - 10); c.lineTo(this.tx, this.groundY + 6); c.stroke();
      }
      for (let i = 0; i < this.trail.length; i++) {
        const tr = this.trail[i]; c.globalAlpha = i / this.trail.length * .6;
        c.fillStyle = '#ffb36a'; c.fillRect(tr.x - 2, tr.y - 2, 4, 4);
      }
      c.globalAlpha = 1;
      const ang = this.phase === 'fall' ? Math.atan2(this.groundY - this.sy, this.tx - this.sx) : Math.atan2(this.vy, this.vx);
      c.save(); c.translate(this.cx, this.cy); c.rotate(ang);
      c.fillStyle = '#c9ced6'; rrect(c, -10, -4, 18, 8, 3); c.fill();
      c.fillStyle = '#ff4d5e'; c.beginPath(); c.moveTo(8, -4); c.lineTo(14, 0); c.lineTo(8, 4); c.fill();
      c.fillStyle = '#ffd27a'; c.shadowColor = '#ff8a4d'; c.shadowBlur = 10; ell(c, -12, 0, 5, 3); c.fill();
      c.restore();
    }
  }

  // ----- 이페스 (컨트롤 타워 꼭대기) -----
  class Ifes extends Enemy {
    constructor(x, feetY) {
      super(x - 17, feetY - TOWER_H - 76, 34, 76, 130);
      this.title = '데미우르고스 이페스';
      this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
      this.z = 1; this.heavy = true; this.face = -1;
      this.towerX = x; this.groundY = feetY; this.topY = feetY - TOWER_H;
      this.units = []; this.started = false;
      this.link = null; this.linkIdx = 0; this.linkT = 0; this.linkCount = 0;
      this.gestureT = 0; this.gesture = 0; this.pulse = null; this.gestureCD = 2;
      this.towerCD = 3.2; this.towerAtk = null; this.towerAlt = 0;
      this.chip = 0; this.lowSaid = false;
      this.rule = null; this.reflAcc = 0; this.reflCD = 0; this.healBank = 2; this.chillCD = 0; this.fxCD = 0; this.jarOpen = false; this.towerHist = [];
      // 타워는 단단한 구조물
      this.towerSolid = { x: x - TOWER_W / 2, y: this.topY, w: TOWER_W, h: TOWER_H + 400, custom: true };
      World.solids.push(this.towerSolid);
    }
    bubblePos() { return { x: this.cx, y: this.y - 34 }; }
    get eye() { return { x: this.towerX - TOWER_W / 2 - 4, y: this.topY + 46 }; }
    get tip() { const a = lerp(.6, -1.25, this.gesture); const hx = this.cx - 10, hy = this.y + 76 - 40; return { x: hx - Math.cos(a) * 46, y: hy + Math.sin(a) * 46 }; }
    start() {
      this.started = true;
      const a = World.lv.arena || { x0: 60 };
      this.units.push(World.add(new IfesUnit(this, a.x0 + 420, this.groundY, 0)));
      this.units.push(World.add(new IfesUnit(this, a.x0 + 820, this.groundY, 1)));
      UI.bubble(this, '자, 보여줘. 네가 어떤 변수인지!', 2.4);
    }
    // ----- 연결되지 않은 개체를 쳤을 때 (피해 감소 → 연결 색상별 규칙) -----
    fx(kind, x, y, o) { return World.add(new IfesFx(kind, x, y, o)); }
    offLinkHit(unit, dmg, src, o) {
      const p = World.player, red = dmg * REDUCE, direct = !!o && o.kb !== undefined; // 직접 공격만 (불·낙뢰 같은 지속 피해는 규칙 제외)
      const rule = this.rule, col = rule === null ? '#c9ced6' : LINK_COLORS[rule];
      if (rule === 2) { // 방벽: 완전히 막고, 때린 쪽이 잠깐 얼어붙는다
        this.fx('ring', unit.cx, unit.cy, { color: col, r: 52, life: .35 }); sfx('close');
        if (this.fxCD <= 0) { this.fxCD = .3; this.fx('text', unit.cx, unit.y - 8, { text: '방벽!', color: col, size: 17 }); }
        if (direct && p && this.chillCD <= 0) {
          this.chillCD = 1.4; p.stickyT = Math.max(p.stickyT || 0, .9);
          this.fx('text', p.cx, p.y - 12, { text: '동결', color: col, size: 17 });
          for (let i = 0; i < 10; i++) Particles.add({ x: p.cx + rand(-14, 14), y: p.cy + rand(-24, 24), vx: rand(-60, 60), vy: rand(-80, 20), life: .5, size: 3, color: col, glow: true });
        }
        return 0;
      }
      if (rule === 0 && direct) { // 반사: 줄어든 피해가 모였다가 볼트로 되돌아온다 (한 번에 최대 2, 쿨타임 0.8초)
        this.reflAcc = Math.min(2.5, this.reflAcc + red);
        if (this.reflAcc >= 1 && this.reflCD <= 0) {
          const amt = Math.min(2, Math.floor(this.reflAcc)); this.reflAcc -= amt; this.reflCD = .8;
          World.add(new IfesReflectBolt(unit.cx, unit.cy, amt, col)); sfx('blink');
          this.fx('text', unit.cx, unit.y - 8, { text: '반사!', color: col, size: 21 });
          Particles.burst(unit.cx, unit.cy, 10, { color: col, glow: true, max: 260 });
        } else if (this.fxCD <= 0) { this.fxCD = .3; this.fx('text', unit.cx, unit.y - 8, { text: '감소', color: '#c9ced6', size: 13 }); }
        return red;
      }
      if (rule === 1 && direct) { // 수리: 줄어든 피해의 2배를 이페스가 회복 (초당 최대 2, 2페이즈 이후에는 50%까지만)
        const cap = this.phase2 ? this.maxHp * .5 : this.maxHp, give = Math.min(this.healBank, red * 2, Math.max(0, cap - this.hp));
        if (give > .01 && this.hp > 0 && !this.down) {
          this.hp += give; this.healBank -= give; sfx('pickup');
          const tp = this.tip;
          for (let i = 0; i < 3; i++) this.fx('cross', unit.cx + rand(-10, 10), unit.cy + rand(-14, 6), { tx: tp.x, ty: tp.y, color: col, life: .55 + i * .08 });
          this.fx('text', this.cx, this.y - 14, { text: '+' + give.toFixed(1), color: col, size: 19 });
        } else if (this.fxCD <= 0) { this.fxCD = .3; this.fx('text', unit.cx, unit.y - 8, { text: '감소', color: '#c9ced6', size: 13 }); }
        return red;
      }
      if (direct && this.fxCD <= 0) { this.fxCD = .3; this.fx('text', unit.cx, unit.y - 8, { text: '감소', color: '#c9ced6', size: 13 }); }
      return red;
    }
    enterPhase2() {
      this.phase2 = true; this.jarOpen = true; this.jarT = 0;
      { const jx = this.towerX + 88, jy = this.groundY - 66; for (let i = 0; i < 24; i++) Particles.add({ x: jx, y: jy, vx: rand(-160, 160), vy: -rand(120, 360), g: 500, life: rand(.6, 1.2), size: rand(3, 5), color: i % 2 ? '#ffb36a' : '#ff6a4d', glow: true }); } this.flashT = .3; UI.flash('#ff6a4d', .35); World.shake(7, .3); sfx('alarm');
      for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, life: .6, size: 4, color: '#ff8a6a', glow: true }); }
      UI.bubble(this, '흥미로워… 정말 흥미로운 변수야!', 2.5);
      const a = World.lv.arena || { x0: 60 };
      this.units.push(World.add(new IfesUnit(this, a.x0 + 620, this.groundY, 2)));
    }
    afterDamage() {
      if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0) this.enterPhase2();
      if (!this.lowSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowSaid = true; UI.bubble(this, '하하… 내 계산이 틀렸다고? 이거 정말 재밌는데!', 3); }
      if (this.hp <= 0) this.die();
    }
    linkDamage(dmg, unit) {
      if (this.down || !this.active) return;
      this.hp -= dmg; this.flashT = .1;
      // 에너지선을 따라 역류하는 불꽃
      const tp = this.tip;
      for (let i = 0; i < 6; i++) { const k = Math.random(); Particles.add({ x: lerp(unit.cx, tp.x, k), y: lerp(unit.cy, tp.y, k), vx: rand(-60, 60), vy: rand(-60, 60), life: .3, size: 3, color: unit.linkColor || '#fff', glow: true }); }
      this.afterDamage();
    }
    // 이페스 본체 직접 타격은 25%만 들어간다
    hurt(dmg, src, o = {}) {
      if (this.invul || this.dead) return;
      this.chip += dmg * .25;
      const d = Math.floor(this.chip); this.chip -= d;
      this.hp -= d; this.flashT = .12; sfx('hit');
      Particles.burst(this.cx, this.cy, 6, { color: '#fff', max: 200 });
      this.afterDamage();
    }
    onUnitDowned(u) { if (this.link === u) this.unlink(); }
    unlink() { if (this.link) this.link.linked = false; this.link = null; this.pulse = null; this.rule = null; }
    nextLink() {
      const cand = this.units.filter(u => !u.dead && (u.state === 'walk' || u.state === 'wind' || u.state === 'slash'));
      this.unlink();
      if (!cand.length) { this.linkT = .6; return; }
      // 규칙적인 순환: 인덱스 순서대로
      cand.sort((a, b) => a.idx - b.idx);
      let u = cand.find(c => c.idx > this.linkIdx) || cand[0];
      this.linkIdx = u.idx;
      this.link = u; u.linked = true; u.linkColor = LINK_COLORS[this.linkCount % 3]; this.rule = this.linkCount % 3; this.linkCount++;
      this.fx('text', this.cx, this.y - 30, { text: LINK_NAMES[this.rule], color: LINK_COLORS[this.rule], size: 20, life: 1.1 });
      u.cd = Math.min(u.cd, .8);
      this.linkT = this.phase2 ? 3.8 : 5; this.linkGrow = 0; this.gestureCD = 1.2;
      sfx('blink');
    }
    die() {
      this.hp = 0; this.down = true; this.active = false;
      this.unlink(); this.towerAtk = null;
      for (const u of this.units) u.shutdown();
      for (const e of World.ents) if (e instanceof IfesMissile || e instanceof IfesAnvilStrike || e instanceof IfesNetZone || e instanceof IfesReflectBolt || e instanceof IfesFx) e.dead = true;
      this.flashT = .4; UI.flash('#ffffff', .6);
      World.shake(10, .4); World.hitstop = .3; sfx('boom');
      Particles.burst(this.cx, this.cy, 30, { color: '#ff8a6a', glow: true, max: 360 });
    }
    update(dt) {
      Entity.prototype.update.call(this, dt);
      const p = World.player;
      this.invul = !this.active || this.down;
      if (this.active && !this.started) this.start();
      if (!this.active) { this.gesture = lerp(this.gesture, this.down ? 0 : 0, .1); return; }
      this.reflCD = Math.max(0, this.reflCD - dt); this.chillCD = Math.max(0, this.chillCD - dt); this.fxCD = Math.max(0, this.fxCD - dt);
      this.healBank = Math.min(2, this.healBank + 2 * dt);
      if (this.jarOpen && Math.random() < dt * 5) Particles.add({ x: this.towerX + 88 + rand(-8, 8), y: this.groundY - 66, vx: rand(-20, 20), vy: -rand(50, 120), life: rand(.8, 1.6), size: rand(2, 4), color: Math.random() < .5 ? '#ffb36a' : '#ff6a4d', glow: true });
      // --- 에너지선 순환 ---
      this.linkT -= dt;
      if (this.link && (this.link.dead || this.link.state === 'downed' || this.link.state === 'repair')) this.unlink();
      if (!this.link && this.linkT > .8) this.linkT = .8;
      if (this.linkT <= 0) this.nextLink();
      if (this.link) this.linkGrow = Math.min(1, (this.linkGrow || 0) + dt * 2.5);
      // --- 직접 공격 모션: 손짓 → 선을 따라 펄스 → 연결 개체 충격파 ---
      this.gestureCD -= dt;
      if (this.link && this.gestureCD <= 0 && !this.pulse && this.link.onGround && this.link.state === 'walk') {
        this.pulse = { t: 0, unit: this.link }; this.gestureCD = this.phase2 ? 1.9 : 2.5; sfx('beep');
      }
      if (this.pulse) {
        this.pulse.t += dt;
        if (this.pulse.t >= .45) {
          const u = this.pulse.unit;
          if (u.linked && !u.dead) { u.wave = { x: u.cx, t: -.3, hit: false }; sfx('quake'); }
          this.pulse = null;
        }
      }
      const gTarget = this.pulse || (this.towerAtk && this.towerAtk.type !== 'laser') ? 1 : 0;
      this.gesture = lerp(this.gesture, gTarget, 1 - Math.pow(.002, dt));
      // --- 컨트롤 타워 공격 ---
      if (!this.towerAtk) {
        this.towerCD -= dt;
        if (this.towerCD <= 0) {
          this.towerAlt++;
          const kind = this.pickTower();
          const ax0 = (World.lv.arena ? World.lv.arena.x0 : 60), tx1 = this.towerX - TOWER_W / 2 - 60;
          if (kind === 'laser') { this.towerAtk = { type: 'laser', t: 0, ang: Math.PI, hit: false }; sfx('aim'); }
          else if (kind === 'anvil') { // 모루 낙하 (2페이즈에는 두 개)
            const n = this.phase2 ? 2 : 1;
            for (let i = 0; i < n; i++) World.add(new IfesAnvilStrike(clamp((p ? p.cx : 600) + (i ? (Math.random() < .5 ? -1 : 1) * 190 : 0), ax0 + 40, tx1), this.groundY, this, i * .6));
            this.towerAtk = { type: 'anvil', t: 0, dur: 1.9 + (n - 1) * .6 };
          } else if (kind === 'net') { // 황금 그물
            World.add(new IfesNetZone(clamp(p ? p.cx : 600, ax0 + 95, tx1), this.groundY, this));
            this.towerAtk = { type: 'net', t: 0, dur: 1.9 };
          } else {
            const n = this.phase2 ? 4 : (Math.random() < .5 ? 2 : 3);
            for (let i = 0; i < n; i++) {
              const off = (i - (n - 1) / 2) * 110;
              const tx = clamp((p ? p.cx : 600) + off, (World.lv.arena ? World.lv.arena.x0 : 60) + 30, this.towerX - TOWER_W / 2 - 40);
              World.add(new IfesMissile(this.towerX - 10, this.topY + 10, tx, this.groundY, i * .16, this));
            }
            this.towerAtk = { type: 'missile', t: 0 };
          }
        }
      } else {
        const A = this.towerAtk; A.t += dt;
        if (A.type === 'laser') {
          const e = this.eye;
          if (A.t < 1.0 && p) {
            const target = Math.atan2(p.cy - e.y, p.cx - e.x);
            let d = target - A.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
            A.ang += d * (1 - Math.pow(.004, dt));
          }
          if (A.t >= 1.0 && !A.locked) { A.locked = true; sfx('warn'); }
          if (A.t >= 1.45 && !A.fired) { A.fired = true; sfx('snipe'); World.shake(6, .2); }
          if (A.fired && !A.hit && A.t < 1.75 && p) {
            const end = this.laserEnd(A.ang);
            if (segDist(p.cx, p.cy, e.x, e.y, end.x, end.y) < 24) { if (p.damage(2, { cx: e.x, x: e.x })) A.hit = true; }
          }
          if (A.t >= 1.8) this.endTowerAtk();
        } else if (A.t > (A.dur || 1.0)) this.endTowerAtk();
      }
    }
    pickTower() {
      const opts = [['laser', 3], ['missile', 3], ['anvil', 2]]; if (this.phase2) opts.push(['net', 1.6]);
      const h = this.towerHist, banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
      const pool = opts.filter(o => o[0] !== banned); let r = rand(0, pool.reduce((a, o) => a + o[1], 0)), pk = pool[0][0];
      for (const [n, w] of pool) if ((r -= w) <= 0) { pk = n; break; }
      h.push(pk); if (h.length > 4) h.shift(); return pk;
    }
    endTowerAtk() { this.towerAtk = null; this.towerCD = this.phase2 ? rand(2.4, 3.0) : rand(3.6, 4.6); }
    laserEnd(ang) {
      const e = this.eye, dx = Math.cos(ang), dy = Math.sin(ang);
      let len = 1800;
      if (dy > .001) len = Math.min(len, (this.groundY - e.y) / dy);
      return { x: e.x + dx * len, y: e.y + dy * len };
    }
    drawTower(c) {
      const x = this.towerX, top = this.topY, gy = this.groundY, w = TOWER_W;
      // 기단
      c.fillStyle = '#24262c'; c.beginPath(); c.moveTo(x - w / 2 - 22, gy); c.lineTo(x - w / 2, gy - 40); c.lineTo(x + w / 2, gy - 40); c.lineTo(x + w / 2 + 22, gy); c.closePath(); c.fill();
      // 기둥
      const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      g.addColorStop(0, '#2c2f36'); g.addColorStop(.5, '#4a4f5a'); g.addColorStop(1, '#22252b');
      c.fillStyle = g; c.fillRect(x - w / 2, top + 20, w, gy - top - 20);
      // 이음새 빛 (연결 색상에 맞춰 변한다)
      const mc = this.rule !== null && this.rule !== undefined ? LINK_COLORS[this.rule] : '#ff5a3c';
      for (let y = top + 50; y < gy - 40; y += 38) {
        const a = .5 + .5 * Math.sin(G.t * 3 + y * .05);
        c.fillStyle = rgba(mc, .35 + .5 * a); c.fillRect(x - w / 2 + 6, y, w - 12, 3);
      }
      c.strokeStyle = '#1a1c21'; c.lineWidth = 2;
      for (let y = top + 30; y < gy - 40; y += 38) { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); }
      // 레이저 렌즈 (타워 눈)
      const e = this.eye, charging = this.towerAtk && this.towerAtk.type === 'laser';
      c.fillStyle = '#16181c'; rrect(c, e.x - 6, e.y - 12, 20, 24, 5); c.fill();
      c.fillStyle = charging ? '#ff4d5e' : '#7a2a2a'; c.shadowColor = '#ff4d5e'; c.shadowBlur = charging ? 18 : 4;
      c.beginPath(); c.arc(e.x, e.y, 6, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      // 미사일 포드
      c.fillStyle = '#3a3e46'; rrect(c, x + 4, top + 22, 24, 30, 4); c.fill();
      for (let i = 0; i < 3; i++) { c.fillStyle = '#16181c'; c.beginPath(); c.arc(x + 16, top + 30 + i * 8, 2.5, 0, Math.PI * 2); c.fill(); }
      // 꼭대기 플랫폼 + 난간
      c.fillStyle = '#3a3e46'; c.fillRect(x - w / 2 - 10, top, w + 20, 10);
      c.fillStyle = '#d4af37'; c.fillRect(x - w / 2 - 10, top + 8, w + 20, 2);
      c.strokeStyle = '#5a5f68'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x + w / 2 + 8, top); c.lineTo(x + w / 2 + 8, top - 22); c.lineTo(x + 6, top - 22); c.stroke();
      // 안테나
      c.beginPath(); c.moveTo(x + 24, top); c.lineTo(x + 24, top - 60); c.stroke();
      c.fillStyle = '#ff4d5e'; if (Math.sin(G.t * 4) > 0) { c.shadowColor = '#ff4d5e'; c.shadowBlur = 10; } c.beginPath(); c.arc(x + 24, top - 62, 3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      // 부유석 (이페스의 상징: 평소 붉은색, 연결 중에는 규칙 색상)
      drawCrystal(c, x + 44, top - 70 + Math.sin(G.t * 1.6) * 5, 10, mc === '#ff5a3c' ? '#ff5d4d' : mc, G.t);
      if (this.rule !== null && this.rule !== undefined) { // 타워 후광
        c.save(); c.globalCompositeOperation = 'lighter'; const hg = c.createRadialGradient(x, top + 60, 10, x, top + 60, 150); hg.addColorStop(0, rgba(mc, .22)); hg.addColorStop(1, rgba(mc, 0));
        c.fillStyle = hg; c.fillRect(x - 150, top - 90, 300, 300); c.restore();
      }
    }
    drawRuleHud(c) {
      const x = this.towerX - 10, y = this.topY - 126, r = this.rule, col = r === null || r === undefined ? '#aab0bb' : LINK_COLORS[r];
      const name = r === null || r === undefined ? '연결 대기' : LINK_NAMES[r], desc = r === null || r === undefined ? '' : LINK_DESC[r];
      c.save(); c.textAlign = 'center'; c.font = font(12);
      const w = Math.max(100, desc ? c.measureText(desc).width + 28 : 0);
      c.fillStyle = 'rgba(8,10,14,.8)'; rrect(c, x - w / 2, y - 22, w, desc ? 48 : 30, 9); c.fill();
      c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
      c.fillStyle = col; c.font = font(16, true); c.fillText(name, x, y - 1);
      if (desc) { c.font = font(12); c.fillStyle = '#e6ecf5'; c.fillText(desc, x, y + 17); }
      c.restore();
    }
    draw(c) {
      this.drawTower(c);
      drawJar(c, this.towerX + 88, this.groundY, this.jarOpen, G.t);
      if (this.active && !this.down) this.drawRuleHud(c);
      // 수리 빔
      for (const u of this.units) if (u.state === 'repair') {
        const tp = this.tip, k = 1 - u.repairT / 1.2;
        c.save(); c.strokeStyle = 'rgba(157,255,184,.8)'; c.lineWidth = 3; c.shadowColor = '#9dffb8'; c.shadowBlur = 12;
        c.setLineDash([10, 6]); c.lineDashOffset = -G.t * 120;
        c.beginPath(); c.moveTo(tp.x, tp.y); c.quadraticCurveTo((tp.x + u.cx) / 2, Math.min(tp.y, u.cy) - 80, u.cx, u.cy); c.stroke();
        c.setLineDash([]); c.fillStyle = '#9dffb8'; c.fillRect(u.cx - 24, u.y - 26, 48 * k, 4);
        c.restore();
      }
      // 에너지선
      if (this.link && !this.down) this.drawLink(c, this.link);
      // 레이저
      const A = this.towerAtk;
      if (A && A.type === 'laser') {
        const e = this.eye, end = this.laserEnd(A.ang);
        c.save();
        if (!A.fired) {
          c.strokeStyle = A.locked ? (Math.sin(G.t * 40) > 0 ? '#ffffff' : '#ff4d5e') : 'rgba(255,77,94,.7)';
          c.lineWidth = A.locked ? 2.5 : 1.5; c.setLineDash(A.locked ? [] : [10, 6]);
          c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(end.x, end.y); c.stroke(); c.setLineDash([]);
          c.strokeStyle = '#ff4d5e'; c.lineWidth = 2; c.beginPath(); c.arc(end.x, end.y - 2, A.locked ? 10 : 16, 0, Math.PI * 2); c.stroke();
        } else if (A.t < 1.8) {
          const k = 1 - clamp((A.t - 1.45) / .35, 0, 1);
          c.globalCompositeOperation = 'lighter';
          c.strokeStyle = `rgba(255,77,94,${.85 * k})`; c.lineWidth = 26 * k + 4; c.shadowColor = '#ff4d5e'; c.shadowBlur = 24;
          c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(end.x, end.y); c.stroke();
          c.strokeStyle = `rgba(255,240,240,${k})`; c.lineWidth = 6 * k + 1;
          c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(end.x, end.y); c.stroke();
          Particles.add({ x: end.x + rand(-8, 8), y: end.y - 4, vx: rand(-200, 200), vy: rand(-260, -60), g: 700, life: .35, size: 3, color: '#ffb36a', glow: true });
        }
        c.restore();
      }
      // 이페스 본인
      if (this.rule !== null && this.rule !== undefined && !this.down) { // 이페스 주변 규칙 색 후광
        const rc = LINK_COLORS[this.rule]; c.save(); c.globalCompositeOperation = 'lighter';
        const rg = c.createRadialGradient(this.cx, this.cy, 6, this.cx, this.cy, 64); rg.addColorStop(0, rgba(rc, .3)); rg.addColorStop(1, rgba(rc, 0));
        c.fillStyle = rg; c.fillRect(this.cx - 64, this.cy - 64, 128, 128); c.restore();
      }
      drawIfes(c, this.cx, this.y + this.h, this.face, {
        t: this.t, flash: this.flashT > 0, gesture: this.gesture, down: this.down,
        linkColor: this.link ? this.link.linkColor : null,
      });
    }
    drawLink(c, u) {
      const tp = this.tip, k = this.linkGrow || 0;
      const ex = lerp(tp.x, u.cx, k), ey = lerp(tp.y, u.cy - 10, k);
      const mx = (tp.x + ex) / 2, my = Math.max(tp.y, ey) + 60;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = u.linkColor; c.shadowColor = u.linkColor; c.shadowBlur = 16; c.lineWidth = 3;
      c.beginPath(); c.moveTo(tp.x, tp.y);
      const N = 18;
      for (let i = 1; i <= N; i++) {
        const s = i / N, ix = (1 - s) * (1 - s) * tp.x + 2 * (1 - s) * s * mx + s * s * ex, iy = (1 - s) * (1 - s) * tp.y + 2 * (1 - s) * s * my + s * s * ey;
        const j = i < N ? Math.sin(G.t * 40 + i * 2.3) * 3 : 0;
        c.lineTo(ix + j, iy + j);
      }
      c.stroke();
      c.lineWidth = 1; c.strokeStyle = '#ffffff'; c.globalAlpha = .6; c.stroke();
      // 펄스 (직접 공격 예고)
      if (this.pulse && this.pulse.unit === u) {
        const s = clamp(this.pulse.t / .45, 0, 1);
        const px = (1 - s) * (1 - s) * tp.x + 2 * (1 - s) * s * mx + s * s * ex, py = (1 - s) * (1 - s) * tp.y + 2 * (1 - s) * s * my + s * s * ey;
        c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, 7, 0, Math.PI * 2); c.fill();
        c.fillStyle = u.linkColor; c.beginPath(); c.arc(px, py, 12, 0, Math.PI * 2); c.globalAlpha = .5; c.fill();
      }
      c.restore();
    }
  }

  function segDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
    const t = l ? clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1) : 0;
    return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
  }

  // ===== 테마: 제니스 · 판도라 공장 =====
  let plateCache = null;
  function platePattern(c) {
    if (plateCache) return plateCache;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const d = cv.getContext('2d');
    d.fillStyle = '#2a2c32'; d.fillRect(0, 0, 64, 64);
    d.fillStyle = '#33363d'; d.fillRect(2, 2, 60, 28); d.fillRect(2, 34, 60, 28);
    d.fillStyle = '#1c1e23'; d.fillRect(0, 31, 64, 2);
    d.fillStyle = '#4a4e58';
    for (const [x, y] of [[6, 6], [56, 6], [6, 26], [56, 26], [6, 38], [56, 38], [6, 58], [56, 58]]) { d.beginPath(); d.arc(x, y, 1.6, 0, Math.PI * 2); d.fill(); }
    d.strokeStyle = 'rgba(255,255,255,.04)';
    for (let i = 0; i < 6; i++) { d.beginPath(); d.moveTo(hr(i) * 64, 4 + i * 10); d.lineTo(hr(i + 9) * 64, 8 + i * 10); d.stroke(); }
    plateCache = c.createPattern(cv, 'repeat');
    return plateCache;
  }
  function gear(c, x, y, r, teeth, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < teeth * 2; i++) { const a = i / (teeth * 2) * Math.PI * 2, rr = i % 2 ? r : r * 1.14; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, r * .35, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  function robotSil(c, x, y, s, col) {
    c.fillStyle = col;
    rrect(c, x - 14 * s, y - 50 * s, 28 * s, 34 * s, 6 * s); c.fill();
    c.fillRect(x - 11 * s, y - 16 * s, 7 * s, 16 * s); c.fillRect(x + 4 * s, y - 16 * s, 7 * s, 16 * s);
    c.fillRect(x - 6 * s, y - 60 * s, 2 * s, 10 * s);
  }

  THEMES.factory = {
    bg(c, cam, t, lv, world) {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0c0709'); g.addColorStop(.55, '#22100f'); g.addColorStop(1, '#3a1810');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 먼 거대 톱니 (.08)
      const o0 = cam.x * .08;
      for (let i = 0; i < 5; i++) {
        const x = i * 340 - o0 % 340 + 60, y = 160 + hr(i + 3) * 120;
        gear(c, x, y, 70 + hr(i) * 60, 12, t * (.08 + hr(i + 5) * .1) * (i % 2 ? 1 : -1), 'rgba(60,30,28,.55)');
      }
      // 용광로 (.2) — 붉은 아가리
      const o1 = cam.x * .2;
      for (let k = Math.floor(o1 / 420) - 1; k < (o1 + W) / 420 + 1; k++) {
        const x = k * 420 - o1 + 120, by = 560 - cam.y * .2;
        c.fillStyle = '#1a0f0e'; c.beginPath(); c.moveTo(x - 70, by); c.lineTo(x - 50, by - 230); c.lineTo(x + 50, by - 230); c.lineTo(x + 70, by); c.closePath(); c.fill();
        c.fillRect(x - 18, by - 330, 36, 100);
        const fl = .75 + .25 * Math.sin(t * 7 + k * 3) * Math.sin(t * 3.1 + k);
        const fg = c.createRadialGradient(x, by - 90, 4, x, by - 90, 120);
        fg.addColorStop(0, `rgba(255,170,80,${.75 * fl})`); fg.addColorStop(.4, `rgba(255,70,40,${.35 * fl})`); fg.addColorStop(1, 'rgba(255,40,20,0)');
        c.fillStyle = fg; c.fillRect(x - 120, by - 210, 240, 240);
        c.fillStyle = `rgba(255,200,120,${fl})`; rrect(c, x - 30, by - 120, 60, 50, 10); c.fill();
        // 굴뚝 연기
        for (let s = 0; s < 4; s++) {
          const ph = (t * .25 + s / 4 + hr(k)) % 1;
          c.fillStyle = `rgba(60,40,40,${.35 * (1 - ph)})`; ell(c, x + Math.sin(ph * 6 + k) * 14, by - 330 - ph * 160, 18 + ph * 30, 14 + ph * 20); c.fill();
        }
      }
      // 조립 라인 (.35): 컨베이어 + 판도라 실루엣이 천천히 이동
      const o2 = cam.x * .35, ly = 470 - cam.y * .35;
      c.fillStyle = '#1e1212'; c.fillRect(0, ly, W, 14);
      c.fillStyle = '#2c1a18'; for (let x = -((o2 + t * 30) % 24); x < W; x += 24) c.fillRect(x, ly + 3, 12, 3);
      for (let i = 0; i < 10; i++) {
        const x = ((i * 170 + t * 30 - o2) % 1700 + 1700) % 1700 - 120;
        robotSil(c, x, ly, .9, 'rgba(48,26,26,.95)');
        c.fillStyle = 'rgba(255,61,79,.55)'; c.fillRect(x + 1, ly - 42, 9, 3);
      }
      // 천장에 매달린 로봇 팔 (.5)
      const o3 = cam.x * .5;
      c.strokeStyle = '#140c0c'; c.lineWidth = 10; c.lineCap = 'round';
      for (let k = Math.floor(o3 / 520) - 1; k < (o3 + W) / 520 + 1; k++) {
        const x = k * 520 - o3 + 260, sw = Math.sin(t * .9 + k * 1.7);
        const a1 = .4 + sw * .25, a2 = 1.1 - sw * .35;
        const j1x = x + Math.sin(a1) * 90, j1y = 40 + Math.cos(a1) * 90, j2x = j1x + Math.sin(a2) * 80, j2y = j1y + Math.cos(a2) * 80;
        c.beginPath(); c.moveTo(x, -10); c.lineTo(x, 40); c.lineTo(j1x, j1y); c.lineTo(j2x, j2y); c.stroke();
        c.fillStyle = '#140c0c'; c.beginPath(); c.arc(j1x, j1y, 9, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,120,60,.8)'; c.beginPath(); c.arc(j2x, j2y, 3, 0, Math.PI * 2); c.fill();
      }
      c.lineCap = 'butt';
      // 떠다니는 불티 (결정적)
      for (let i = 0; i < 40; i++) {
        const ph = (t * (.12 + hr(i) * .2) + hr(i + 50)) % 1;
        const x = (hr(i + 7) * W + Math.sin(t + i) * 20 - cam.x * .3 % W + W) % W, y = H - ph * H;
        c.globalAlpha = (1 - ph) * .8; c.fillStyle = hr(i + 3) > .5 ? '#ffb36a' : '#ff6a4d'; c.fillRect(x, y, 2, 2);
      }
      c.globalAlpha = 1;
    },
    world(c, cam, t, lv, world) {
      const pat = platePattern(c);
      for (const s of world.solids) {
        if (s.x > cam.x + W + 40 || s.x + s.w < cam.x - 40) continue;
        if (s.custom) continue; // 타워 등 커스텀 구조물은 보스가 직접 그림
        const xa = Math.max(s.x, cam.x - 30), xb = Math.min(s.x + s.w, cam.x + W + 30), yb = Math.min(s.y + s.h, cam.y + H + 20);
        if (yb <= s.y) continue;
        c.save(); c.fillStyle = pat; c.translate(0, 0); c.fillRect(xa, s.y, xb - xa, yb - s.y); c.restore();
        // 경고 줄무늬 가장자리
        c.save(); c.beginPath(); c.rect(xa, s.y, xb - xa, 10); c.clip();
        c.fillStyle = '#c9a227'; c.fillRect(xa, s.y, xb - xa, 10);
        c.fillStyle = '#1c1c1c';
        for (let x = Math.floor(xa / 24) * 24 - 24; x < xb; x += 24) { c.beginPath(); c.moveTo(x, s.y + 10); c.lineTo(x + 10, s.y); c.lineTo(x + 20, s.y); c.lineTo(x + 10, s.y + 10); c.fill(); }
        c.restore();
        c.fillStyle = 'rgba(255,90,40,.12)'; c.fillRect(xa, s.y + 10, xb - xa, 4);
        // 바닥 컨베이어 레일 무늬
        if (s.y === lv.ground) {
          c.fillStyle = 'rgba(0,0,0,.35)';
          for (let x = Math.floor(xa / 48) * 48; x < xb; x += 48) c.fillRect(x - ((t * 20) % 48), s.y + 22, 28, 3);
        }
      }
      // 격자 통로 (원웨이 발판)
      for (const o of world.oneway) {
        if (o.x > cam.x + W || o.x + o.w < cam.x) continue;
        c.fillStyle = '#3a3e46'; c.fillRect(o.x, o.y, o.w, 6);
        c.strokeStyle = '#22252b'; c.lineWidth = 1;
        for (let x = o.x + 4; x < o.x + o.w; x += 8) { c.beginPath(); c.moveTo(x, o.y); c.lineTo(x, o.y + 6); c.stroke(); }
        c.fillStyle = '#ff6a4d'; c.globalAlpha = .5 + .3 * Math.sin(t * 3 + o.x); c.fillRect(o.x, o.y + 6, o.w, 2); c.globalAlpha = 1;
        c.strokeStyle = '#2a2c32'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(o.x + 10, o.y + 6); c.lineTo(o.x + 10, o.y - 900); c.moveTo(o.x + o.w - 10, o.y + 6); c.lineTo(o.x + o.w - 10, o.y - 900); c.stroke();
      }
    },
    fg(c, cam, t, lv, world) {
      // 열기 비네트 + 아지랑이 띠
      const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,4,2,.6)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const hg = c.createLinearGradient(0, H - 160, 0, H);
      hg.addColorStop(0, 'rgba(255,80,30,0)'); hg.addColorStop(1, `rgba(255,80,30,${.1 + .04 * Math.sin(t * 2)})`);
      c.fillStyle = hg; c.fillRect(0, H - 160, W, 160);
    },
  };

  // ===== 대화 초상 =====
  SPK.ifes = { name: '이페스', color: '#ff8a6a', head: (c) => drawIfes(c, 0, 58, 1, { t: G.t }) };

  // ===== 보스 등록 =====
  BOSSES.ifes = {
    id: 'ifes', order: 3, name: '이페스', title: '데미우르고스 이페스', ref: '헤파이스토스', place: '제니스 · 판도라 시스템',
    desc: '컨트롤 타워 위에서 강화 판도라를 에너지선으로 조종하는 판도라 시스템의 설계자. 연결된 개체만 유효타 — 아닌 개체를 치면 반사·회복·방벽이 걸린다.',
    stars: 4, theme: 'factory', music: 'boss', spawnX: 1380, color: '#ff6a4d',
    cls: () => Ifes,
    portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawIfes(c, 0, 0, -1, { t: G.t, gesture: .3 + .2 * Math.sin(G.t * 2) }); c.restore(); },
    intro: [
      ['ifes', '오, 네가 그 프로메구나! 판도라 데이터에 없던 움직임… 궁금해서 견딜 수가 없었어.'],
      ['ifes', '내 작품들과 놀아 줘. 에너지선이 이어진 녀석만 노려 봐 — 그 충격은 전부 나한테 오거든!'],
      ['ifes', '선 색깔을 잘 봐. 이어지지 않은 녀석을 건드리면… 색깔대로 벌을 받을 거야.'],
    ],
    outro: [
      ['ifes', '하하… 졌어, 완전히 졌어. 그래도 이 데이터는 정말 아름다워.'],
    ],
    level: { oneway: [[1040, 460, 150], [1180, 330, 140]] },
  };
})();

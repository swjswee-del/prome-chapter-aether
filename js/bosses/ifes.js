'use strict';
// ===== 보스 도전: 데미우르고스 이페스 (헤파이스토스) =====
// 컨트롤 타워 위에서 강화 판도라를 에너지선으로 번갈아 조종한다.
// 연결된 개체를 때리면 그 피해가 이페스에게 그대로 전달된다.
(function () {
  const hr = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const LINK_COLORS = ['#ff4d5e', '#5dff8f', '#6ad8ff'];
  const TOWER_H = 260, TOWER_W = 70;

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
    // 왼팔 (살)
    c.strokeStyle = '#3a1f2a'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-10, -40); c.lineTo(-14, -26); c.stroke();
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
      if (this.linked) this.boss.linkDamage(dmg, this);
      super.hurt(dmg, src, o);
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
          this.vx *= .85; this.downT -= dt;
          this.sparkT -= dt;
          if (this.sparkT <= 0) { this.sparkT = rand(.08, .25); Particles.add({ x: this.cx + rand(-16, 16), y: this.y + rand(10, 40), vx: rand(-80, 80), vy: rand(-200, -60), g: 600, life: .4, size: 3, color: '#ffd27a', glow: true }); }
          if (this.downT <= 0 && B.active) { this.setState('repair'); this.repairT = 1.2; sfx('open'); }
          break;
        case 'repair':
          this.repairT -= dt;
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
    enterPhase2() {
      this.phase2 = true; this.flashT = .3; UI.flash('#ff6a4d', .35); World.shake(7, .3); sfx('alarm');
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
    unlink() { if (this.link) this.link.linked = false; this.link = null; this.pulse = null; }
    nextLink() {
      const cand = this.units.filter(u => !u.dead && (u.state === 'walk' || u.state === 'wind' || u.state === 'slash'));
      this.unlink();
      if (!cand.length) { this.linkT = .6; return; }
      // 규칙적인 순환: 인덱스 순서대로
      cand.sort((a, b) => a.idx - b.idx);
      let u = cand.find(c => c.idx > this.linkIdx) || cand[0];
      this.linkIdx = u.idx;
      this.link = u; u.linked = true; u.linkColor = LINK_COLORS[this.linkCount % 3]; this.linkCount++;
      u.cd = Math.min(u.cd, .8);
      this.linkT = this.phase2 ? 3.8 : 5; this.linkGrow = 0; this.gestureCD = 1.2;
      sfx('blink');
    }
    die() {
      this.hp = 0; this.down = true; this.active = false;
      this.unlink(); this.towerAtk = null;
      for (const u of this.units) u.shutdown();
      for (const e of World.ents) if (e instanceof IfesMissile) e.dead = true;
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
      const gTarget = this.pulse || (this.towerAtk && this.towerAtk.type === 'missile') ? 1 : 0;
      this.gesture = lerp(this.gesture, gTarget, 1 - Math.pow(.002, dt));
      // --- 컨트롤 타워 공격 ---
      if (!this.towerAtk) {
        this.towerCD -= dt;
        if (this.towerCD <= 0) {
          this.towerAlt++;
          const kind = (this.towerAlt % 2 === 0) !== (Math.random() < .25) ? 'laser' : 'missile';
          if (kind === 'laser') { this.towerAtk = { type: 'laser', t: 0, ang: Math.PI, hit: false }; sfx('aim'); }
          else {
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
        } else if (A.t > 1.0) this.endTowerAtk();
      }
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
      // 붉은 이음새 빛
      for (let y = top + 50; y < gy - 40; y += 38) {
        const a = .5 + .5 * Math.sin(G.t * 3 + y * .05);
        c.fillStyle = `rgba(255,90,60,${.35 + .5 * a})`; c.fillRect(x - w / 2 + 6, y, w - 12, 3);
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
      // 붉은 부유석 (이페스의 상징)
      drawCrystal(c, x + 44, top - 70 + Math.sin(G.t * 1.6) * 5, 10, '#ff5d4d', G.t);
    }
    draw(c) {
      this.drawTower(c);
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
    desc: '컨트롤 타워 위에서 강화 판도라를 에너지선으로 번갈아 조종하는, 판도라 시스템의 설계자.',
    stars: 4, theme: 'factory', music: 'boss', spawnX: 1380, color: '#ff6a4d',
    cls: () => Ifes,
    portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawIfes(c, 0, 0, -1, { t: G.t, gesture: .3 + .2 * Math.sin(G.t * 2) }); c.restore(); },
    intro: [
      ['ifes', '오, 네가 그 프로메구나! 판도라 데이터에 없던 움직임… 궁금해서 견딜 수가 없었어.'],
      ['ifes', '내 작품들과 놀아 줘. 연결된 녀석을 노려 봐 — 그 충격은 전부 나한테 오거든!'],
    ],
    outro: [
      ['ifes', '하하… 졌어, 완전히 졌어. 그래도 이 데이터는 정말 아름다워.'],
    ],
    level: { oneway: [[1040, 460, 150], [1180, 330, 140]] },
  };
})();

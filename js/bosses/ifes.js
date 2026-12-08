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
  const HOLD_FEET = 232;     // 집게에 들린 판도라의 발 높이
  const REDUCE = .35;        // 연결되지 않은 개체가 받는 피해 배율
  const NAVY = '#141a38';
  const HEAL_MUL = 5, HEAL_BANK = 5, HEAL_REGEN = 4;          // 수리 모드: 줄어든 피해 x 배수 회복 · 적립 상한 · 초당 충전
  const CHILL_SEC = 2.0, CHILL_CD = 2.6;                      // 방벽 모드: 동결(둔화) 시간 · 재적용 간격
  const AZ = 55, ANVIL_STUN = 1.2;                            // 2페이즈 모루: 타격 범위 반폭 · 프로메 기절 시간
  const FRENZY_MAX = 2;                                       // 동시에 강화되는 판도라 수
  const EYE_LOCK = .55, EYE_FIRE = .85, EYE_CD = 4;           // 눈 레이저: 조준 고정 · 발사 시점 · 재사용 간격
  const DRONE_FEET = 450, DRONE_WIND = .8;                    // 비행 판도라: 평소 고도 · 사격 예고
  const COLLAPSE_SEC = 1.5;                                   // 2페이즈 발판 붕괴 예고
  const EV_FIRST = 14, EV_EVERY = 38, EV_WARN = 2.4, EV_RISE = 6.5, EV_LAVA = 96, EV_MINFLOOR = 70, EV_OPEN = 7, EV_CAP = 24, EV_CRACK = 1.3, EV_SURGE = 1.1, EV_FLOOD = 200, EV_FLOOD_DMG = 3;
  const VALVE_X = 380, VALVE_Y = 422, CRATES = [[500, 480, 130], [760, 480, 130], [1020, 480, 130]];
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
      const p = World.aim(), a = p ? Math.atan2(p.cy - y, p.cx - x) : 0; this.vx = Math.cos(a) * 500; this.vy = Math.sin(a) * 500;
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
  // volley(2페이즈 5연): 표식이 한꺼번에 뜨고 차례로 떨어진다. 충격파 없이 표시된 칸만 위험하며, 맞으면 기절 · 칸 안의 판도라는 강화
  class IfesAnvilStrike extends Entity {
    constructor(tx, gy, boss, delay, volley = null) { super(tx - 32, -140, 64, 36); this.tx = tx; this.gy = gy; this.boss = boss; this.delay = delay; this.volley = volley; this.phase = volley ? 'mark' : 'wait'; this.markT = volley ? .9 + delay : .8; this.pt = 0; this.vy = 0; this.z = 6; this.hitDone = false; this.ringHit = false; }
    strike(p) {
      if (this.hitDone || !p.damage(2, { cx: this.tx, x: this.tx })) return;
      this.hitDone = true; if (this.volley) this.boss.anvilStun(this.volley);
    }
    update(dt) {
      super.update(dt); const p = World.player;
      if (this.phase === 'wait') { this.delay -= dt; if (this.delay <= 0) { this.phase = 'mark'; this.pt = 0; sfx('warn'); } return; }
      this.pt += dt;
      if (this.phase === 'mark') { if (this.pt >= this.markT) { this.phase = 'fall'; this.pt = 0; this.vy = 0; } }
      else if (this.phase === 'fall') {
        this.vy += 4200 * dt; this.y += this.vy * dt;
        if (p && overlap(this, p)) this.strike(p);
        if (this.y + this.h >= this.gy - 2) {
          this.y = this.gy - this.h - 2; this.phase = 'impact'; this.pt = 0; sfx('boom'); World.shake(7, .25);
          Particles.burst(this.tx, this.gy - 6, 20, { color: '#ffb36a', glow: true, max: 340, g: 500 });
          Particles.burst(this.tx, this.gy - 6, 8, { color: '#d4af37', max: 260, g: 600, size: 5 });
          if (this.volley) {
            if (p && Math.abs(p.cx - this.tx) < AZ + p.w / 2 && p.feet > this.gy - 100) this.strike(p);
            for (const u of this.boss.units) if (!u.dead && Math.abs(u.cx - this.tx) < AZ + u.w / 2) this.boss.empower(u);
          }
        }
      } else if (this.phase === 'impact') {
        const r = 130 * clamp(this.pt / .35, 0, 1);
        if (!this.volley && !this.ringHit && p && p.feet > this.gy - 34 && Math.abs(p.cx - this.tx) < r + 10 && this.pt > .04) { if (p.damage(1, { cx: this.tx, x: this.tx })) this.ringHit = true; }
        if (this.pt > .5) this.dead = true;
      }
    }
    draw(c) {
      if (this.phase === 'wait') return;
      const gy = this.gy;
      if (this.phase === 'mark' || this.phase === 'fall') {
        const k = this.phase === 'mark' ? clamp(this.pt / this.markT, 0, 1) : 1;
        c.save();
        if (this.volley) {
          c.fillStyle = `rgba(255,150,60,${.14 + .22 * k})`; c.fillRect(this.tx - AZ, gy - 100, AZ * 2, 100);
          c.setLineDash([9, 7]); c.lineWidth = 2.5; c.strokeStyle = '#ffd27a'; c.strokeRect(this.tx - AZ, gy - 100, AZ * 2, 100); c.setLineDash([]);
          c.fillStyle = NAVY; c.fillRect(this.tx - AZ, gy - 7, AZ * 2, 9); c.fillStyle = k > .75 && Math.sin(G.t * 30) > 0 ? '#ffffff' : '#ff8a3c'; c.fillRect(this.tx - AZ + 2, gy - 5, (AZ * 2 - 4) * k, 5);
          label(c, '기절', this.tx, gy - 80, '#ffe14d', 14);
        }
        c.strokeStyle = `rgba(255,190,90,${.4 + .5 * k})`; c.lineWidth = 2.5;
        ell(c, this.tx, gy - 2, 50 - 12 * k, 9); c.stroke(); c.setLineDash([10, 9]); c.beginPath(); c.moveTo(this.tx, 0); c.lineTo(this.tx, gy - (this.volley ? 100 : 10)); c.stroke(); c.setLineDash([]);
        c.globalAlpha = .25 + .45 * k; this.drawAnvil(c, this.tx, 60 + 6 * Math.sin(G.t * 12)); c.restore();
      }
      if (this.phase === 'fall' || this.phase === 'impact') { c.save(); this.drawAnvil(c, this.cx, this.y + this.h * .55); c.restore(); }
      if (this.phase === 'impact') {
        const k = clamp(this.pt / .35, 0, 1);
        c.save(); c.strokeStyle = `rgba(255,190,90,${1 - k * .7})`; c.lineWidth = 6 * (1 - k) + 2;
        ell(c, this.tx, gy - 4, (this.volley ? AZ : 130) * k, 12 * k + 3); c.stroke(); c.restore();
      }
    }
    drawAnvil(c, x, y) {
      c.save(); c.translate(x, y);
      shaded(c, c2 => { c2.moveTo(-32, -18); c2.lineTo(26, -18); c2.lineTo(46, -10); c2.lineTo(26, -5); c2.lineTo(16, -5); c2.lineTo(22, 14); c2.lineTo(-22, 14); c2.lineTo(-14, -5); c2.lineTo(-32, -5); c2.closePath(); }, '#3a3e46', [-32, -18, 46, 14]);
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
  // ===== 공용 그리기 도구: 부드러운 남색 외곽선 + 3톤 셀 셰이딩 (왼쪽 위 광원) =====
  const OUT = 'rgba(28,31,51,.62)';
  // 경로를 닫아 두는 둥근 사각형 (beginPath 하지 않음)
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // path(c): 경로만 만든다. 바탕색 → 왼쪽 위 하이라이트 + 오른쪽 아래 그늘 → 외곽선
  function shaded(c, path, base, bb, o = {}) {
    c.beginPath(); path(c); c.fillStyle = base; c.fill();
    if (o.shade !== false) {
      c.save(); c.clip();
      const [x0, y0, x1, y1] = bb, g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, o.hi || 'rgba(255,240,220,.15)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, o.sh || 'rgba(24,8,28,.32)');
      c.fillStyle = g; c.fillRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6); c.restore();
    }
    if (o.line !== false) { c.beginPath(); path(c); c.strokeStyle = o.ol || OUT; c.lineWidth = o.lw || 1.3; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  const stroke = (c, col, w, fn) => { c.beginPath(); fn(c); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };

  // 겨눌 위치(미끼 모듈 대비). 피해 판정은 항상 World.player
  const tgt = () => World.aim ? World.aim() : World.player;
  // 한 줄 배치: n 개를 gap 간격으로, 하나는 center 위에 오게 하되 [lo, hi] 안에 넣는다
  function rowXs(center, n, gap, lo, hi) {
    const span = (n - 1) * gap, cx = clamp(center, lo, hi);
    const kmin = Math.max(0, Math.ceil((cx + span - hi) / gap)), kmax = Math.min(n - 1, Math.floor((cx - lo) / gap));
    const x0 = kmin <= kmax ? cx - clamp(Math.floor((n - 1) / 2), kmin, kmax) * gap : clamp(cx - span / 2, lo, hi - span);
    return Array.from({ length: n }, (_, i) => x0 + i * gap);
  }
  // 외곽선 글자
  function label(c, s, x, y, col, size) {
    c.save(); c.textAlign = 'center'; c.lineJoin = 'round'; c.font = font(size, true); c.lineWidth = 5; c.strokeStyle = NAVY; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); c.restore();
  }
  // 인형 뽑기식 집게: 천장 줄 + 모터 상자 + 두 갈래 발톱 (x, y = 잡는 지점)
  function drawClaw(c, x, y, closed) {
    const top = World.cam.y - 30;
    c.save();
    stroke(c, NAVY, 7, c2 => { c2.moveTo(x, top); c2.lineTo(x, y - 24); }); stroke(c, '#8d94a1', 3, c2 => { c2.moveTo(x, top); c2.lineTo(x, y - 24); });
    shaded(c, c2 => rr(c2, x - 16, y - 28, 32, 18, 5), '#e0b84a', [x - 16, y - 28, x + 16, y - 10], { ol: NAVY, lw: 2.5 });
    const spread = closed ? 18 : 30;
    for (const s of [-1, 1]) {
      stroke(c, NAVY, 10, c2 => { c2.moveTo(x + s * 10, y - 12); c2.quadraticCurveTo(x + s * (spread + 12), y, x + s * spread, y + 20); c2.lineTo(x + s * (spread - 9), y + 27); });
      stroke(c, '#c9ced6', 5, c2 => { c2.moveTo(x + s * 10, y - 12); c2.quadraticCurveTo(x + s * (spread + 12), y, x + s * spread, y + 20); c2.lineTo(x + s * (spread - 9), y + 27); });
    }
    c.fillStyle = NAVY; ell(c, x, y - 19, 4, 4); c.fill();
    c.restore();
  }

  // 본체를 직접 때리면: 판도라가 눈에서 레이저를 한 번 쏜다 (점선 조준 0.55초 → 고정 0.3초 → 발사)
  class IfesEyeLaser extends Entity {
    constructor(unit) { super(unit.cx, unit.y, 1, 1); this.unit = unit; this.ang = unit.face > 0 ? 0 : Math.PI; this.hitDone = false; this.fired = false; this.z = 7; this.aimAt(); }
    get eye() { const u = this.unit; return u.flying ? { x: u.cx + u.face * 6, y: u.y + 15 } : { x: u.cx + u.face * 8, y: u.feet - 64 }; }
    aimAt() { const t = tgt(); if (!t) return; const e = this.eye; this.ang = Math.atan2(t.cy - e.y, t.cx - e.x); }
    end() { const e = this.eye, dx = Math.cos(this.ang), dy = Math.sin(this.ang); let len = 1500; if (dy > .001) len = Math.min(len, Math.max(0, this.unit.groundY - e.y) / dy); return { x: e.x + dx * len, y: e.y + dy * len }; }
    update(dt) {
      super.update(dt);
      const u = this.unit, p = World.player;
      if (u.dead || u.state === 'downed' || u.state === 'repair' || u.state === 'off' || u.state === 'held') { this.dead = true; return; }
      if (this.t < EYE_LOCK) this.aimAt();
      if (!this.fired && this.t >= EYE_FIRE) { this.fired = true; sfx('snipe'); }
      if (this.fired && !this.hitDone && this.t < EYE_FIRE + .18 && p) {
        const e = this.eye, end = this.end();
        if (segDist(p.cx, p.cy, e.x, e.y, end.x, end.y) < 20) { if (p.damage(1, { cx: e.x, x: e.x })) this.hitDone = true; }
      }
      if (this.t >= EYE_FIRE + .25) this.dead = true;
    }
    draw(c) {
      const e = this.eye, end = this.end(), locked = this.t >= EYE_LOCK;
      c.save(); c.lineCap = 'round';
      if (!this.fired) {
        c.setLineDash(locked ? [] : [9, 7]);
        stroke(c, NAVY, locked ? 6 : 4.5, c2 => { c2.moveTo(e.x, e.y); c2.lineTo(end.x, end.y); });
        stroke(c, locked && Math.sin(G.t * 40) > 0 ? '#ffffff' : '#ff4d5e', locked ? 3 : 2, c2 => { c2.moveTo(e.x, e.y); c2.lineTo(end.x, end.y); });
        c.setLineDash([]); c.fillStyle = '#ff4d5e'; ell(c, e.x, e.y, 5 + 4 * clamp(this.t / EYE_FIRE, 0, 1), 4); c.fill();
      } else {
        const k = 1 - clamp((this.t - EYE_FIRE) / .25, 0, 1);
        stroke(c, NAVY, 13 * k + 3, c2 => { c2.moveTo(e.x, e.y); c2.lineTo(end.x, end.y); });
        stroke(c, '#ff4d5e', 9 * k + 1, c2 => { c2.moveTo(e.x, e.y); c2.lineTo(end.x, end.y); });
        stroke(c, '#ffffff', 3 * k + .5, c2 => { c2.moveTo(e.x, e.y); c2.lineTo(end.x, end.y); });
      }
      c.restore();
    }
  }

  // 냉각 밸브 (용광로 사건): 저격 1발 또는 근접 3타로 연다
  class IfesValve extends Enemy {
    constructor(boss) { super(VALVE_X - 24, VALVE_Y - 24, 48, 48, 999); this.boss = boss; this.heavy = true; this.hittable = false; this.gauge = 0; this.spin = 0; this.z = 3; this.opened = false; }
    hurt(dmg, src, o = {}) {
      if (!this.hittable || o.kb === undefined) return;
      this.gauge += o.shot ? 3 : 1; this.flashT = .12; sfx('hit'); World.shake(3, .1);
      Particles.burst(this.cx, this.cy, 10, { color: '#cfefff', glow: true, max: 240 });
      if (this.gauge >= 3) { this.hittable = false; this.opened = true; this.boss.valveOpened(); }
    }
    update(dt) { Entity.prototype.update.call(this, dt); this.spin += dt * (this.opened ? 9 : 0); }
    draw(c) {
      const E = this.boss.ev, rise = E && E.phase === 'warn' ? clamp((E.t - .5) / 1.2, 0, 1) : 1, x = this.cx, y = lerp(this.boss.groundY + 20, this.cy, rise), gy = this.boss.groundY;
      c.save();
      stroke(c, NAVY, 16, c2 => { c2.moveTo(x, gy); c2.lineTo(x, y); }); stroke(c, '#7c828e', 10, c2 => { c2.moveTo(x, gy); c2.lineTo(x, y); }); stroke(c, '#c9ced6', 3, c2 => { c2.moveTo(x - 3, gy); c2.lineTo(x - 3, y); });
      c.translate(x, y); c.rotate(this.spin + this.gauge * .8);
      const col = this.opened ? '#6ad8ff' : (this.flashT > 0 ? '#ffffff' : '#e8483f');
      stroke(c, NAVY, 11, c2 => c2.arc(0, 0, 21, 0, Math.PI * 2)); stroke(c, col, 6, c2 => c2.arc(0, 0, 21, 0, Math.PI * 2));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; stroke(c, NAVY, 7, c2 => { c2.moveTo(0, 0); c2.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); }); stroke(c, col, 3.5, c2 => { c2.moveTo(0, 0); c2.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); }); }
      c.fillStyle = '#e0b84a'; ell(c, 0, 0, 6, 6); c.fill();
      c.restore();
      if (this.hittable) {
        const k = .5 + .5 * Math.sin(G.t * 10);
        stroke(c, `rgba(207,239,255,${.4 + .6 * k})`, 3, c2 => c2.arc(x, y, 30 + 5 * k, 0, Math.PI * 2));
        label(c, '냉각 밸브 · 저격!', x, y - 46, '#cfefff', 17);
        for (let i = 0; i < 3; i++) { c.fillStyle = NAVY; c.fillRect(x - 29 + i * 20, y - 40, 18, 8); c.fillStyle = i < this.gauge ? '#ffd34d' : '#4a5070'; c.fillRect(x - 27 + i * 20, y - 38, 14, 4); }
      }
    }
  }

  // 쇳물: 차오르는 동안은 프로메 앞(z 6), 굳으면 발판(z 2)
  class IfesLava extends Entity {
    constructor(boss) { const x0 = (World.lv.arena ? World.lv.arena.x0 : 60); super(x0, boss.groundY, boss.towerX - TOWER_W / 2 - x0, 0); this.boss = boss; this.level = 0; this.hard = false; this.crack = 0; this.z = 6; }
    get top() { return this.boss.groundY - this.level; }
    draw(c) {
      if (this.level <= .5) return;
      const x0 = this.x, w = this.w, gy = this.boss.groundY, y0 = this.top, T = G.t;
      const wave = (x, off) => y0 + off + (this.hard ? Math.sin(x * .11) * 1.5 : Math.sin(x * .045 + T * 5 + off) * 4);
      const body = (off, col) => { c.beginPath(); c.moveTo(x0, gy + 2); for (let x = 0; x <= w; x += 14) c.lineTo(x0 + x, wave(x, off)); c.lineTo(x0 + w, wave(w, off)); c.lineTo(x0 + w, gy + 2); c.closePath(); c.fillStyle = col; c.fill(); };
      c.save();
      const cols = this.hard ? ['#8a869a', '#5f5b6e', '#3d394a'] : ['#ffd65a', '#ff7a28', '#b8341c'];
      body(0, cols[0]); body(Math.min(12, this.level * .2), cols[1]); body(this.level * .6, cols[2]);
      c.beginPath(); for (let x = 0; x <= w; x += 14) c.lineTo(x0 + x, wave(x, 0)); c.lineTo(x0 + w, wave(w, 0)); c.strokeStyle = NAVY; c.lineWidth = 3.5; c.stroke();
      if (this.hard) {
        c.fillStyle = '#cfefff'; c.fillRect(x0, y0 - 2, w, 3);
        const blink = this.crack > 0 && Math.sin(T * 26) > 0;
        for (let x = 40; x < w; x += this.crack > 0 ? 46 : 92) stroke(c, blink ? '#ffd65a' : (this.crack > 0 ? '#ff7a28' : NAVY), this.crack > 0 ? 3 : 2, c2 => { c2.moveTo(x0 + x, y0 + 2); c2.lineTo(x0 + x + 12, y0 + this.level * .4); c2.lineTo(x0 + x + 2, y0 + this.level * .75); });
      } else {
        c.fillStyle = '#fff2b8'; for (let i = 0; i < 14; i++) { const k = (T * .9 + hr(i)) % 1; ell(c, x0 + hr(i + 20) * w, y0 + 10 - k * 8, 5 * (1 - k) + 1, 4 * (1 - k) + 1); c.fill(); }
      }
      c.restore();
    }
  }

  // ----- 판도라의 항아리 (피토스): 2페이즈에 뚜껑이 열리며 불씨가 새어 나온다 -----
  function drawJar(c, x, y, open, t) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.28)'; ell(c, 0, -1, 30, 5); c.fill();
    if (open) { const gl = c.createRadialGradient(0, -68, 2, 0, -68, 42); gl.addColorStop(0, 'rgba(255,200,110,.5)'); gl.addColorStop(1, 'rgba(255,100,50,0)'); c.fillStyle = gl; c.fillRect(-44, -112, 88, 84); }
    // 몸통
    shaded(c, c2 => { c2.moveTo(-14, -54); c2.quadraticCurveTo(-40, -34, -28, -8); c2.lineTo(-20, 0); c2.lineTo(20, 0); c2.lineTo(28, -8); c2.quadraticCurveTo(40, -34, 14, -54); c2.closePath(); }, '#b8693a', [-36, -56, 36, 2], { hi: 'rgba(255,225,170,.38)', sh: 'rgba(40,10,10,.5)' });
    // 금 띠 + 그리스식 문양
    c.fillStyle = '#e0b84a'; c.fillRect(-31, -33, 62, 4); c.fillRect(-23, -15, 46, 3);
    c.strokeStyle = '#e8c868'; c.lineWidth = 1.3; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 8 - 3.5, -27); c.lineTo(i * 8, -21); c.lineTo(i * 8 + 3.5, -27); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-24, -38); c.quadraticCurveTo(-30, -24, -23, -12); c.stroke();
    // 손잡이 + 목
    stroke(c, OUT, 4.4, c2 => { c2.moveTo(-31, -40); c2.quadraticCurveTo(-46, -34, -30, -20); }); stroke(c, '#a05a30', 2.6, c2 => { c2.moveTo(-31, -40); c2.quadraticCurveTo(-46, -34, -30, -20); });
    stroke(c, OUT, 4.4, c2 => { c2.moveTo(31, -40); c2.quadraticCurveTo(46, -34, 30, -20); }); stroke(c, '#a05a30', 2.6, c2 => { c2.moveTo(31, -40); c2.quadraticCurveTo(46, -34, 30, -20); });
    shaded(c, c2 => rr(c2, -13, -66, 26, 13, 4), '#8a4e2a', [-13, -66, 13, -53]);
    if (open) {
      c.save(); c.translate(26, -72); c.rotate(.9 + Math.sin(t * 3) * .05); shaded(c, c2 => { c2.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2); }, '#c07a42', [-16, -5, 16, 5]); c.restore();
      for (let i = 0; i < 3; i++) { const k = (t * .8 + i / 3) % 1; c.globalAlpha = 1 - k; c.fillStyle = i % 2 ? '#ffd27a' : '#ff8a4d'; ell(c, Math.sin(t * 3 + i * 2) * 8, -70 - k * 40, 2.2, 2.2); c.fill(); c.globalAlpha = 1; }
    } else { shaded(c, c2 => { c2.ellipse(0, -66, 15, 5, 0, 0, Math.PI * 2); }, '#c07a42', [-15, -71, 15, -61]); c.fillStyle = '#e0b84a'; ell(c, 0, -67, 4, 2); c.fill(); }
    c.restore();
  }

  // ----- 이페스 그리기 (발밑 중앙 기준) -----
  // 지켜야 할 기하: 의수 피벗 (10,-40), 렌치 고리 중심 = 피벗에서 회전각 ang 방향으로 46 (에너지선 시작점 tip 과 일치)
  function drawIfes(c, x, y, face, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2.2)', x - 130, y - 180, 260, 220, g => drawIfes(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, g = st.gesture || 0, lc = st.linkColor || '#ff8a4d', down = !!st.down;
    const br = down ? 0 : Math.sin(t * 2.2) * .7, sway = Math.sin(t * 2) * 1.6;
    c.save(); c.translate(x, y);
    c.scale(face, 1);
    if (down) { c.translate(0, 10); c.rotate(-.18); }
    // 화로 불빛이 만드는 아래쪽 따뜻한 림라이트용 바닥 그림자
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, -2, -1, 20, 3.5); c.fill();
    // 등에 멘 대장장이 망치 (뒤)
    c.save(); c.translate(-9, -42 + br); c.rotate(-.55);
    stroke(c, OUT, 4.2, c2 => { c2.moveTo(0, 0); c2.lineTo(0, -22); }); stroke(c, '#8a5a34', 2.4, c2 => { c2.moveTo(0, 0); c2.lineTo(0, -22); });
    shaded(c, c2 => rr(c2, -6, -30, 12, 9, 2), '#7c828e', [-6, -30, 6, -21]); c.fillStyle = '#e0b84a'; c.fillRect(-6, -27, 12, 2); c.restore();
    // 로브 자락 (포도주색 + 금테 + 접힘)
    shaded(c, c2 => { c2.moveTo(-13, -46 + br); c2.lineTo(-20 + sway, -2); c2.quadraticCurveTo(-2, 1, 16 + sway * .5, -2); c2.lineTo(13, -46 + br); c2.closePath(); }, '#5a1f33', [-20, -46, 16, 0]);
    stroke(c, 'rgba(24,6,24,.45)', 1.2, c2 => { c2.moveTo(-4, -30); c2.lineTo(-7 + sway * .4, -4); c2.moveTo(5, -30); c2.lineTo(7 + sway * .3, -4); });
    c.fillStyle = '#e0b84a'; c.beginPath(); c.moveTo(-20 + sway, -6); c.lineTo(16 + sway * .5, -6); c.lineTo(16 + sway * .5, -3); c.lineTo(-20 + sway, -3); c.fill();
    c.fillStyle = '#fff2b8'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 7 - 1 + sway * .2, -4.5); c.lineTo(i * 7 + 1 + sway * .2, -4.5); c.lineTo(i * 7 + sway * .2, -3.2); c.fill(); }
    // 다리: 보조기를 찬 왼다리 + 장화
    shaded(c, c2 => rr(c2, -8, -16, 6, 15, 2.5), '#3a2a30', [-8, -16, -2, -1]); shaded(c, c2 => rr(c2, 2, -16, 6, 15, 2.5), '#3a2a30', [2, -16, 8, -1]);
    shaded(c, c2 => rr(c2, -9.5, -4, 9, 5, 2), '#2a1c20', [-9.5, -4, -0.5, 1]); shaded(c, c2 => rr(c2, 1.5, -4, 10, 5, 2), '#2a1c20', [1.5, -4, 11.5, 1]);
    c.fillStyle = '#9aa0aa'; c.fillRect(-9.5, -2, 4, 2); c.fillRect(7.5, -2, 4, 2);
    stroke(c, '#e0b84a', 1.5, c2 => { c2.moveTo(-9, -15); c2.lineTo(-9, -3); c2.moveTo(-1.5, -15); c2.lineTo(-1.5, -3); c2.moveTo(-9, -9); c2.lineTo(-1.5, -9); });
    c.fillStyle = '#ff9a5a'; c.shadowColor = '#ff7a3c'; c.shadowBlur = 6; c.beginPath(); c.arc(-5.2, -9, 1.7, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    // 외투 + 가죽 앞치마 (리벳 · 주머니 · 그을음)
    const ty = br * .5;
    shaded(c, c2 => rr(c2, -12, -48 + ty, 24, 40, 5), '#6a2638', [-12, -48, 12, -8]);
    shaded(c, c2 => { c2.moveTo(-8, -41 + ty); c2.lineTo(8, -41 + ty); c2.lineTo(9, -9); c2.lineTo(-9, -9); c2.closePath(); }, '#9a6538', [-9, -41, 9, -9], { hi: 'rgba(255,225,170,.3)' });
    c.fillStyle = '#3b2a22'; c.fillRect(-9.5, -23 + ty, 19, 3.5); c.fillStyle = '#e0b84a'; rrect(c, -3, -24 + ty, 6, 5.5, 1.5); c.fill();
    c.fillStyle = '#6a3a1c'; c.beginPath(); c.moveTo(-1.6, -22.5 + ty); c.lineTo(1.6, -22.5 + ty); c.lineTo(1.6, -21 + ty); c.lineTo(-1.6, -21 + ty); c.fill();
    shaded(c, c2 => rr(c2, -7, -19, 14, 9, 2), '#80532d', [-7, -19, 7, -10], { hi: 'rgba(255,230,180,.2)' });
    stroke(c, '#9aa0aa', 1.8, c2 => { c2.moveTo(-3, -19); c2.lineTo(-3, -25); }); stroke(c, '#c9ced6', 1.8, c2 => { c2.moveTo(2, -19); c2.lineTo(3.5, -26); });
    c.fillStyle = '#d4a94a'; for (const [rx, ry] of [[-6.5, -39], [6.5, -39], [-6.5, -12], [6.5, -12]]) { c.beginPath(); c.arc(rx, ry + ty, .9, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(30,12,10,.35)'; ell(c, 4, -32 + ty, 3.2, 2); c.fill(); ell(c, -4, -16, 2.2, 1.4); c.fill();
    // 가슴 모루 엠블럼
    c.fillStyle = '#e0b84a'; c.beginPath(); c.moveTo(-3.5, -36 + ty); c.lineTo(3.5, -36 + ty); c.lineTo(4.5, -34 + ty); c.lineTo(1.5, -33 + ty); c.lineTo(1, -30.5 + ty); c.lineTo(-1, -30.5 + ty); c.lineTo(-1.5, -33 + ty); c.lineTo(-4.5, -34 + ty); c.fill();
    // 왼팔(살): 걷어 올린 소매 + 장갑, 황금 지팡이
    shaded(c, c2 => { c2.moveTo(-11, -45 + ty); c2.lineTo(-16, -33); c2.lineTo(-12, -30); c2.lineTo(-7, -42 + ty); c2.closePath(); }, '#6a2638', [-16, -45, -7, -30]);
    shaded(c, c2 => rr(c2, -17, -33, 6.5, 8, 2.5), PAL.skin, [-17, -33, -10, -25], { hi: 'rgba(255,255,255,.3)', sh: 'rgba(120,50,30,.4)' });
    shaded(c, c2 => rr(c2, -18.5, -27, 8.5, 6, 3), '#4a3228', [-18.5, -27, -10, -21]);
    stroke(c, OUT, 4.2, c2 => { c2.moveTo(-14.5, -24); c2.lineTo(-22, -1); }); stroke(c, '#e0b84a', 2.4, c2 => { c2.moveTo(-14.5, -24); c2.lineTo(-22, -1); });
    stroke(c, OUT, 4.2, c2 => { c2.moveTo(-14.5, -24); c2.quadraticCurveTo(-19, -33, -9, -30); }); stroke(c, '#e0b84a', 2.4, c2 => { c2.moveTo(-14.5, -24); c2.quadraticCurveTo(-19, -33, -9, -30); });
    c.fillStyle = '#ff9a5a'; c.shadowColor = '#ff7a3c'; c.shadowBlur = 6; c.beginPath(); c.arc(-9.2, -30, 1.8, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#7c6a30'; c.fillRect(-24, -2, 4, 2);
    // 오른쪽 기계 의수 + 렌치 컨트롤러 (피벗 (10,-40))
    shaded(c, c2 => { c2.moveTo(2, -50 + ty); c2.quadraticCurveTo(10, -53 + ty, 16, -46 + ty); c2.lineTo(14, -40 + ty); c2.lineTo(4, -41 + ty); c2.closePath(); }, '#8d94a1', [2, -53, 16, -40], { hi: 'rgba(255,255,255,.4)' });
    c.fillStyle = '#e0b84a'; c.fillRect(4, -47 + ty, 11, 2); c.fillStyle = '#5a5f6a'; ell(c, 9, -44 + ty, 2.4, 2.4); c.fill();
    const ang = lerp(.6, -1.25, g) + Math.sin(t * 2) * .04;
    c.save(); c.translate(10, -40); c.rotate(ang);
    // 팔꿈치 톱니 + 관절 불빛
    c.fillStyle = '#5a5f6a'; c.beginPath(); c.arc(0, 0, 5.4, 0, Math.PI * 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    c.save(); c.rotate(t * 1.6); c.fillStyle = '#9aa0aa'; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.fillRect(-1.1, -5.4, 2.2, 2.6); } c.restore();
    c.fillStyle = lc; c.shadowColor = lc; c.shadowBlur = 8 + g * 8; c.beginPath(); c.arc(0, 0, 2, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    // 팔뚝 피스톤
    shaded(c, c2 => rr(c2, 3, -4, 15, 8, 3), '#a0a7b4', [3, -4, 18, 4], { hi: 'rgba(255,255,255,.45)' });
    c.fillStyle = '#e0b84a'; c.fillRect(8, -4, 2.2, 8); c.fillStyle = '#6b707c'; c.fillRect(12.5, -2, 5, 4);
    stroke(c, '#c9ced6', 1.6, c2 => { c2.moveTo(4, -5.5); c2.lineTo(16, -5.5); });
    // 손: 집게
    shaded(c, c2 => { c2.moveTo(17, -5); c2.lineTo(26, -4); c2.lineTo(27, -1.5); c2.lineTo(21, 0); c2.lineTo(27, 1.5); c2.lineTo(26, 4); c2.lineTo(17, 5); c2.closePath(); }, '#7c828e', [17, -5, 27, 5]);
    // 렌치 자루 (금 띠)
    stroke(c, OUT, 5, c2 => { c2.moveTo(24, 0); c2.lineTo(41, 0); }); stroke(c, '#8a909c', 3.2, c2 => { c2.moveTo(24, 0); c2.lineTo(41, 0); });
    c.fillStyle = '#e0b84a'; c.fillRect(29, -2, 2.4, 4); c.fillRect(35, -2, 2.4, 4); stroke(c, 'rgba(255,255,255,.5)', 1, c2 => { c2.moveTo(25, -1.1); c2.lineTo(40, -1.1); });
    // 렌치 머리 (벌어진 턱) + 핵
    stroke(c, OUT, 7.4, c2 => c2.arc(46, 0, 6.4, .9, Math.PI * 2 - .9)); stroke(c, '#b8bfca', 4.6, c2 => c2.arc(46, 0, 6.4, .9, Math.PI * 2 - .9));
    c.fillStyle = lc; c.shadowColor = lc; c.shadowBlur = 12 + g * 12; c.beginPath(); c.arc(46, 0, 3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(45.2, -.8, 1, 0, Math.PI * 2); c.fill();
    if (g > .45) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2.1; c.fillStyle = lc; c.globalAlpha = .7; c.beginPath(); c.arc(46 + Math.cos(a) * 9, Math.sin(a) * 9, 1.4, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    c.restore();
    // ----- 머리 (큰 머리 · 고글 속 큰 눈) -----
    const hy = -63 + br * .6, hx = 1 + (down ? -2 : 0);
    // 뒤쪽 헝클어진 머리 덩어리
    const hairBase = '#7a1f2c', hairHi = '#c8483c', wob = Math.sin(t * 3) * 1.2;
    shaded(c, c2 => { c2.moveTo(hx - 17, hy + 2); c2.lineTo(hx - 24, hy - 9 + wob); c2.lineTo(hx - 15, hy - 14); c2.lineTo(hx - 19, hy - 26 + wob); c2.lineTo(hx - 8, hy - 21); c2.lineTo(hx - 6, hy - 33 + wob); c2.lineTo(hx + 2, hy - 22); c2.lineTo(hx + 9, hy - 29 + wob); c2.lineTo(hx + 12, hy - 17); c2.lineTo(hx + 20, hy - 18 + wob); c2.lineTo(hx + 17, hy - 5); c2.lineTo(hx + 16, hy + 6); c2.lineTo(hx - 4, hy + 12); c2.closePath(); }, hairBase, [hx - 24, hy - 33, hx + 20, hy + 12], { hi: 'rgba(255,170,120,.28)', sh: 'rgba(20,4,14,.5)' });
    // 얼굴
    shaded(c, c2 => { c2.ellipse(hx + .5, hy + 1, 14.4, 14.2, 0, 0, Math.PI * 2); }, PAL.skin, [hx - 15, hy - 14, hx + 15, hy + 15], { hi: 'rgba(255,255,255,.32)', sh: 'rgba(150,70,50,.45)' });
    // 귀 + 기어 귀걸이
    shaded(c, c2 => { c2.ellipse(hx - 13.5, hy + 3, 3.2, 4.2, 0, 0, Math.PI * 2); }, PAL.skinS, [hx - 17, hy - 1, hx - 10, hy + 8], { shade: false });
    c.fillStyle = '#e0b84a'; c.beginPath(); c.arc(hx - 13.5, hy + 8.5, 1.6, 0, Math.PI * 2); c.fill();
    // 볼 · 그을음
    c.fillStyle = 'rgba(255,120,110,.35)'; ell(c, hx + 8, hy + 7, 3.4, 2); c.fill();
    c.fillStyle = 'rgba(60,34,30,.4)'; ell(c, hx - 4, hy + 8.5, 3, 1.5); c.fill(); c.fillRect(hx + 10, hy + 9, 2, 1);
    // 앞머리 (가시 + 하이라이트)
    shaded(c, c2 => { c2.moveTo(hx - 15, hy - 3); c2.lineTo(hx - 13, hy - 14 + wob * .4); c2.lineTo(hx - 7, hy - 9); c2.lineTo(hx - 4, hy - 19 + wob * .5); c2.lineTo(hx + 2, hy - 10); c2.lineTo(hx + 8, hy - 18 + wob * .5); c2.lineTo(hx + 10, hy - 9); c2.lineTo(hx + 16, hy - 10); c2.lineTo(hx + 14, hy - 4); c2.lineTo(hx - 13, hy - 4); c2.closePath(); }, hairBase, [hx - 15, hy - 19, hx + 16, hy - 3], { hi: 'rgba(255,170,120,.3)', sh: 'rgba(20,4,14,.45)' });
    stroke(c, hairHi, 1.2, c2 => { c2.moveTo(hx - 11, hy - 12); c2.lineTo(hx - 5, hy - 16); c2.moveTo(hx + 3, hy - 12); c2.lineTo(hx + 7, hy - 15); });
    // 고글 끈 + 두 개의 고글
    c.fillStyle = '#3b2a22'; c.fillRect(hx - 15, hy - 6.5, 31, 4.2); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(hx - 15, hy - 6.5, 31, 1.2);
    const lens = (ex, ey, r, dir) => {
      shaded(c, c2 => { c2.arc(ex, ey, r + 1.6, 0, Math.PI * 2); }, '#c99a3b', [ex - r, ey - r, ex + r, ey + r], { hi: 'rgba(255,245,200,.5)', sh: 'rgba(60,30,10,.5)' });
      const lg = c.createRadialGradient(ex - 1, ey - 1, .5, ex, ey, r); lg.addColorStop(0, '#fff2c8'); lg.addColorStop(.55, '#ffb36a'); lg.addColorStop(1, '#e0762c');
      c.fillStyle = lg; c.beginPath(); c.arc(ex, ey, r, 0, Math.PI * 2); c.fill();
      if (down) { stroke(c, '#6a2a1a', 1.4, c2 => { c2.moveTo(ex - 2.5, ey - 2.5); c2.lineTo(ex + 2.5, ey + 2.5); c2.moveTo(ex + 2.5, ey - 2.5); c2.lineTo(ex - 2.5, ey + 2.5); }); }
      else {
        const look = Math.sin(t * .8) * .4;
        c.fillStyle = '#fff'; ell(c, ex + dir * .8 + look, ey + .3, r * .62, r * .7); c.fill();
        c.fillStyle = g > .4 ? '#d4321c' : '#b8321c'; ell(c, ex + dir * 1.4 + look, ey + .4, r * .38, r * .42); c.fill();
        c.fillStyle = '#2a0d10'; ell(c, ex + dir * 1.6 + look, ey + .4, r * .2, r * .24); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + dir * .2 + look, ey - r * .25, r * .17, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; c.beginPath(); c.arc(ex, ey, r - 1, 3.7, 4.6); c.stroke();
    };
    lens(hx + 6.2, hy - 3.8, 5.4, 1); lens(hx - 4.6, hy - 3.8, 4.7, 1);
    c.fillStyle = '#c99a3b'; c.fillRect(hx - 0.4, hy - 4.6, 2.2, 1.8);
    // 눈썹 (제스처 때 치켜올림)
    stroke(c, '#4a1218', 1.8, c2 => { c2.moveTo(hx + 2.5, hy - 12.5 - g * 2); c2.lineTo(hx + 10, hy - 13.5 - g * 3); c2.moveTo(hx - 9, hy - 12.8 - g * 2); c2.lineTo(hx - 2, hy - 12 - g * 1.5); });
    // 코 · 입
    stroke(c, 'rgba(150,70,50,.7)', 1.2, c2 => { c2.moveTo(hx + 3.5, hy + 3.6); c2.lineTo(hx + 5.4, hy + 4.8); c2.lineTo(hx + 3.8, hy + 5.4); });
    if (down) stroke(c, PAL.eye, 1.4, c2 => { c2.moveTo(hx + 1, hy + 10); c2.lineTo(hx + 7, hy + 9.2); });
    else if (g > .55) { c.fillStyle = '#5a1620'; ell(c, hx + 4.5, hy + 9, 3.2, 2.5); c.fill(); c.fillStyle = '#ff8a8a'; ell(c, hx + 4.8, hy + 9.8, 1.8, 1); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; ell(c, hx + 4.5, hy + 9, 3.2, 2.5); c.stroke(); }
    else { stroke(c, PAL.eye, 1.5, c2 => c2.arc(hx + 4.5, hy + 7.6, 4, .15, Math.PI - .35)); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(hx + 7.6, hy + 9.6); c.lineTo(hx + 8.8, hy + 9.2); c.lineTo(hx + 8.2, hy + 11); c.fill(); }
    // 머리 윤곽
    stroke(c, OUT, 1.5, c2 => c2.ellipse(hx + .5, hy + 1, 14.4, 14.2, 0, 0.25, Math.PI * 2 - .25));
    c.restore(); c.filter = 'none';
  }

  // ----- 강화 판도라 그리기: 창백한 강판 + 건메탈 관절 + 붉은 바이저, 황금 강화 장식(탈로스) -----
  // 발밑 중앙 기준, face 방향 (몸 높이 약 74)
  function drawUnit(c, face, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2.4)', -90, -130, 180, 160, g => drawUnit(g, face, { ...st, flash: false }));
    const t = st.t || 0, dead = !!(st.downed || st.off), lc = st.linkColor || null, core = dead ? '#2a2c32' : (lc || '#ff3d4f');
    const gold = dead ? '#6a5a30' : '#e0b84a', steel = dead ? '#6a707c' : '#d4dae6', steelS = dead ? '#4a4f5a' : '#aab2c0', gun = dead ? '#2a2d34' : '#434955';
    const walk = st.walk ? Math.sin(t * 10) : 0, bob = st.walk ? Math.abs(Math.sin(t * 10)) * 1.6 : Math.sin(t * 2) * .5, sh = st.charge ? Math.sin(t * 60) * .7 : 0;
    c.save(); c.scale(face, 1); c.translate(sh, 0);
    // 뒤쪽 팔 (집게)
    const bk = st.walk ? -walk * 3 : 0;
    shaded(c, c2 => rr(c2, -22 + bk, -50 - bob, 7, 18, 3), gun, [-22, -50, -15, -32]);
    shaded(c, c2 => { c2.moveTo(-23 + bk, -33 - bob); c2.lineTo(-14 + bk, -33 - bob); c2.lineTo(-15 + bk, -26 - bob); c2.lineTo(-18.5 + bk, -29 - bob); c2.lineTo(-22 + bk, -26 - bob); c2.closePath(); }, steelS, [-23, -33, -14, -26]);
    // 다리: 건메탈 피스톤 + 정강이 보호대(금 띠) + 발판
    for (const [i, lx] of [[0, -9], [1, 5]]) {
      const sw = (i ? -walk : walk) * 4, kx = lx + sw * .4;
      shaded(c, c2 => rr(c2, kx - 2.5, -26, 5, 14, 2), gun, [kx - 3, -26, kx + 3, -12]);
      c.fillStyle = dead ? '#3a3e46' : '#7a818e'; c.beginPath(); c.arc(kx, -22, 3.1, 0, Math.PI * 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      shaded(c, c2 => rr(c2, lx - 5 + sw * .5, -17, 11, 13, 3), steel, [lx - 5, -17, lx + 6, -4]);
      c.fillStyle = gold; c.fillRect(lx - 5 + sw * .5, -13, 11, 2.2);
      shaded(c, c2 => rr(c2, lx - 7 + sw, -5, 15, 5.5, 2.5), steelS, [lx - 7, -5, lx + 8, 0]);
    }
    // 허리 보호판
    shaded(c, c2 => { c2.moveTo(-15, -27 - bob); c2.lineTo(15, -27 - bob); c2.lineTo(13, -20 - bob); c2.lineTo(-13, -20 - bob); c2.closePath(); }, gun, [-15, -27, 15, -20]);
    c.fillStyle = gold; for (let i = -2; i <= 2; i++) c.fillRect(i * 5.5 - 1, -26 - bob, 2, 4);
    // 몸통 장갑 (창백한 강판) + 패널 선 + 가슴 코어 + 금 갈매기
    shaded(c, c2 => { c2.moveTo(-17, -52 - bob); c2.lineTo(17, -52 - bob); c2.lineTo(15, -27 - bob); c2.lineTo(-15, -27 - bob); c2.closePath(); }, steel, [-17, -52, 17, -27]);
    stroke(c, 'rgba(60,70,90,.55)', 1, c2 => { c2.moveTo(-13, -45 - bob); c2.lineTo(13, -45 - bob); c2.moveTo(0, -52 - bob); c2.lineTo(0, -45 - bob); c2.moveTo(-12, -33 - bob); c2.lineTo(12, -33 - bob); });
    c.fillStyle = gold; c.beginPath(); c.moveTo(-10, -42 - bob); c.lineTo(0, -37 - bob); c.lineTo(10, -42 - bob); c.lineTo(10, -39.5 - bob); c.lineTo(0, -34.5 - bob); c.lineTo(-10, -39.5 - bob); c.closePath(); c.fill();
    c.shadowColor = core; c.shadowBlur = dead ? 0 : 10 + (st.charge ? 8 : 0); c.fillStyle = core; c.beginPath(); c.arc(0, -30.5 - bob, 3.3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-1, -31.4 - bob, 1, 0, Math.PI * 2); c.fill();
    // 어깨 판 (금 테두리)
    for (const sx of [-1, 1]) { shaded(c, c2 => { c2.moveTo(sx * 15, -54 - bob); c2.quadraticCurveTo(sx * 27, -55 - bob, sx * 25, -44 - bob); c2.lineTo(sx * 15, -42 - bob); c2.closePath(); }, dead ? '#4a4f5a' : '#e4e9f2', [sx * 15 - 10, -56, sx * 15 + 12, -42]); c.strokeStyle = gold; c.lineWidth = 2; c.beginPath(); c.moveTo(sx * 15, -43 - bob); c.lineTo(sx * 24.6, -45 - bob); c.stroke(); }
    // 앞 팔: 칼날 팔 (공격 시 휘두름)
    const a = st.atk || 0, swing = lerp(.95, -.5, a * a * (3 - 2 * a));
    c.save(); c.translate(14, -46 - bob); c.rotate(st.atk > 0 ? swing : .55 + Math.sin(t * 2) * .05);
    shaded(c, c2 => rr(c2, -3, -3, 14, 6.5, 3), steelS, [-3, -3, 11, 4]); c.fillStyle = gold; c.fillRect(2, -3, 2, 6.5);
    c.fillStyle = gun; c.beginPath(); c.arc(0, 0, 3.6, 0, Math.PI * 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
    shaded(c, c2 => { c2.moveTo(10, -3.4); c2.lineTo(31, -1.4); c2.lineTo(37, 0.6); c2.lineTo(31, 2.6); c2.lineTo(10, 3.4); c2.closePath(); }, dead ? '#9aa0aa' : '#f2f5fb', [10, -3, 37, 3], { hi: 'rgba(255,255,255,.7)' });
    if (!dead) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = st.atk > .1 ? 'rgba(255,240,240,.9)' : 'rgba(255,90,100,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(12, 0); c.lineTo(36, .4); c.stroke(); c.globalCompositeOperation = 'source-over'; }
    c.restore();
    // 머리: 둥근 투구 + 바이저 + 금 볏(탈로스) + 안테나
    const hy = -63 - bob, flare = st.charge ? 1 : .75 + Math.sin(t * 5) * .15;
    shaded(c, c2 => { c2.ellipse(1, hy, 15.5, 13.5, 0, 0, Math.PI * 2); }, steel, [-14, hy - 14, 17, hy + 14]);
    shaded(c, c2 => rr(c2, -2, hy - 5, 17, 9, 4.5), '#16181c', [-2, hy - 5, 15, hy + 4], { shade: false });
    if (!dead) { c.shadowColor = core; c.shadowBlur = 12 * flare; c.fillStyle = core; rrect(c, 1, hy - 2.6, 13.5, 4.2, 2.1); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.65)'; c.fillRect(3, hy - 1.9, 5, 1); }
    else { c.fillStyle = '#3a2224'; rrect(c, 1, hy - 2.6, 13.5, 4.2, 2.1); c.fill(); }
    c.strokeStyle = 'rgba(60,70,90,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, hy - 9); c.lineTo(-2, hy - 12.2); c.moveTo(-14, hy + 4); c.lineTo(-8, hy + 8); c.stroke();
    shaded(c, c2 => { c2.moveTo(-5, hy - 12); c2.lineTo(2, hy - 27 - Math.sin(t * 3) * .5); c2.lineTo(10, hy - 11); c2.closePath(); }, gold, [-5, hy - 27, 10, hy - 11], { hi: 'rgba(255,250,200,.6)' });
    c.strokeStyle = steelS; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-9, hy - 10); c.lineTo(-13, hy - 20); c.stroke();
    c.fillStyle = dead ? '#3a3e46' : (Math.sin(t * 4) > 0 ? '#ff4d5e' : '#7a2a2a'); c.shadowColor = '#ff4d5e'; c.shadowBlur = dead ? 0 : 6; c.beginPath(); c.arc(-13, hy - 21, 2, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    // 쓰러짐/정지: 스파크 + 연기
    if (dead && (st.downed)) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { const k = (t * 2 + i * .5) % 1; c.globalAlpha = 1 - k; c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(-4 + i * 10 + Math.sin(t * 9 + i) * 3, -50 - k * 16, 1.5, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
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
    // 모루에 맞은 판도라: 잠깐 강화되어 프로메에게 다가오며 3연속 베기
    empower() {
      if (this.state !== 'walk' && this.state !== 'wind' && this.state !== 'slash') return false;
      this.setState('frenzy'); this.fz = { step: 'charge', t: 0, n: 0 }; this.vx = 0; this.wave = null; sfx('alarm');
      this.boss.fx('text', this.cx, this.y - 24, { text: '강화!', color: '#ffb347', size: 20 });
      return true;
    }
    frenzy(dt) {
      const F = this.fz, p = World.player, t = tgt(), dx = t ? t.cx - this.cx : 0;
      F.t += dt;
      if (F.step === 'charge') { this.vx = 0; this.face = dx > 0 ? 1 : -1; if (F.t > .8) { F.step = 'wind'; F.t = 0; sfx('warn'); } }
      else if (F.step === 'wind') {
        this.face = dx > 0 ? 1 : -1; this.vx = Math.abs(dx) > 70 ? this.face * 300 : this.vx * .6;
        if (F.t > .38) { F.step = 'slash'; F.t = 0; this.hitDone = false; this.vx = this.face * 520; sfx('slash'); }
      } else if (F.step === 'slash') {
        this.vx *= .9;
        const box = { x: this.face > 0 ? this.cx : this.cx - 72, y: this.y + this.h / 2 - 24, w: 72, h: 44 };
        if (!this.hitDone && F.t < .24 && p && overlap(box, p)) { if (p.damage(1, this)) this.hitDone = true; }
        if (F.t > .3) { F.n++; F.t = 0; F.step = F.n < 3 ? 'wind' : 'rest'; if (F.n < 3) sfx('warn'); }
      } else {
        this.vx *= .8;
        if (F.t > 1) { this.fz = null; this.setState('walk'); this.cd = 1.5; }
      }
    }
    // 집게에 잡혀 위로 끌려 올라간다 (용광로 사건의 예고). 잡힌 동안은 때릴 수 없다
    grab(slotX) {
      const was = this.state === 'downed' || this.state === 'repair';
      this.wasDown = was; this.linked = false; this.wave = null; this.fz = null; this.koT = 0; this.hittable = false; this.frenzyOnLand = false;
      this.setState('held'); this.vx = 0; this.vy = 0; this.from = { x: this.x, y: this.y }; this.slotX = slotX - this.w / 2;
    }
    release(frenzy) {
      if (this.state !== 'held') return;
      this.hittable = true; this.onGround = false; this.vy = 0; this.frenzyOnLand = frenzy && !this.wasDown;
      this.setState(this.wasDown ? 'downed' : 'drop'); this.cd = 1.2;
    }
    hurt(dmg, src, o = {}) {
      if (this.state === 'off' || this.state === 'drop' || this.state === 'held') return;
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
      const p = World.player, B = this.boss, t = tgt();
      this.st += dt; this.stun = Math.max(0, this.stun - dt);
      const ax0 = (World.lv.arena ? World.lv.arena.x0 : 60) + 10, ax1 = B.towerX - TOWER_W / 2 - 50;
      const dx = t ? t.cx - this.cx : 0, dist = Math.abs(dx);
      if (this.state === 'held') {
        const k = clamp((this.st - .7) / 1, 0, 1), e = k * k * (3 - 2 * k);
        this.x = lerp(this.from.x, this.slotX, e); this.y = lerp(this.from.y, HOLD_FEET - this.h, e) + (k >= 1 ? Math.sin(this.t * 3 + this.idx) * 3 : 0); this.onGround = false;
        return;
      }
      switch (this.state) {
        case 'drop':
          if (this.onGround) { this.setState('walk'); World.shake(3, .12); sfx('land'); Particles.burst(this.cx, this.feet, 10, { color: '#8a93a3', g: 500, max: 200 }); if (this.frenzyOnLand) { this.frenzyOnLand = false; this.empower(); } }
          break;
        case 'frenzy':
          this.frenzy(dt);
          break;
        case 'walk': {
          if (!B.active) { this.vx *= .8; break; }
          this.cd -= dt;
          if (this.stun > 0) { this.vx *= .9; break; }
          const want = this.linked ? 150 * this.sp : 45;
          if (this.linked) { if (dist > 70) this.vx = Math.sign(dx) * want; else this.vx *= .7; }
          else { this.vx = dist > 160 ? Math.sign(dx) * want : Math.sin(this.t * .8 + this.idx * 2) * 30; }
          if (t) this.face = dx > 0 ? 1 : -1;
          const reach = this.linked ? 130 : 70;
          if (this.cd <= 0 && dist < reach && t && Math.abs(t.cy - this.cy) < 90) { this.setState('wind'); this.vx = 0; sfx('warn'); }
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
      if (this.state === 'frenzy') this.drawFrenzy(c);
      this.drawBody(c, downed, off);
      if (downed) label(c, this.state === 'repair' ? '수리 중' : '빈사', this.cx, this.y - 10, '#ffd27a', 12);
      // 충격파 예고: 선을 타고 펄스가 내려오는 동안 발밑에 위험 범위를 미리 표시
      const P = B.pulse;
      if (P && P.unit === this && !this.flying) drawWaveZone(c, this.cx, this.groundY, this.linkColor || '#ff4d5e', clamp(P.t / .45, 0, 1) * .5);
      if (this.wave) {
        const w = this.wave, col = w.color || '#ff4d5e';
        if (w.t < 0) drawWaveZone(c, w.x, this.groundY, col, 1);
        else drawWaveFront(c, w.x, this.groundY, col, w.t);
      }
    }
    drawBody(c, downed, off) {
      c.save(); c.translate(this.cx, this.feet);
      if (downed || off) { c.rotate(this.face * (off ? .5 : .22)); c.translate(0, 6); }
      const F = this.state === 'frenzy' ? this.fz : null;
      drawUnit(c, this.face, {
        t: this.t, walk: Math.abs(this.vx) > 10 && !downed, charge: this.state === 'wind' || !!F && (F.step === 'charge' || F.step === 'wind'),
        atk: this.state === 'slash' ? clamp(this.st * 5, 0, 1) : F && F.step === 'slash' ? clamp(F.t * 6, 0, 1) : 0, flash: this.flashT > 0,
        downed, off, linkColor: this.linked ? this.linkColor : null,
      });
      c.restore();
      if (this.state === 'wind') label(c, '!', this.cx, this.y - 14, this.linked ? this.linkColor : '#ff3d4f', 22);
    }
    drawFrenzy(c) {
      const F = this.fz, x = this.cx, y = this.feet, T = G.t;
      if (!F || F.step === 'rest') { label(c, '과열…', x, this.y - 16, '#c9ced6', 13); return; }
      c.save();
      for (const [h, col, w] of [[104, '#ff4d2e', 40], [82, '#ff9a3c', 30], [56, '#ffd65a', 20]]) {
        c.beginPath(); c.moveTo(x - w, y);
        for (let i = 0; i <= 6; i++) c.lineTo(x - w + i * w / 3, y - (i % 2 ? h * (.82 + .18 * Math.sin(T * 17 + i * 2 + h)) : h * .45));
        c.lineTo(x + w, y); c.closePath(); c.globalAlpha = .55; c.fillStyle = col; c.fill(); c.globalAlpha = 1; c.strokeStyle = NAVY; c.lineWidth = 1.5; c.stroke();
      }
      c.restore();
      label(c, F.step === 'charge' ? '강화!' : '!'.repeat(3 - F.n), x, this.y - 44, '#ffb347', 20);
    }
  }

  // 충격파 예고: 두꺼운 위험 띠(점프로 넘는 높이) + 양끝 표식
  function drawWaveZone(c, x, gy, col, a) {
    if (a <= 0) return;
    const blink = .5 + .5 * Math.sin(G.t * 30);
    c.save(); c.globalAlpha = a;
    c.fillStyle = rgba(col, .22 + .2 * blink); c.fillRect(x - 110, gy - 26, 220, 26);
    c.setLineDash([12, 7]); stroke(c, NAVY, 5, c2 => { c2.moveTo(x - 110, gy - 26); c2.lineTo(x + 110, gy - 26); }); stroke(c, '#ffffff', 2.5, c2 => { c2.moveTo(x - 110, gy - 26); c2.lineTo(x + 110, gy - 26); }); c.setLineDash([]);
    stroke(c, NAVY, 11, c2 => c2.ellipse(x, gy - 3, 110, 13, 0, 0, Math.PI * 2)); stroke(c, blink > .5 ? '#ffffff' : col, 6, c2 => c2.ellipse(x, gy - 3, 110, 13, 0, 0, Math.PI * 2));
    for (const s of [-1, 1]) { stroke(c, NAVY, 9, c2 => { c2.moveTo(x + s * 110, gy); c2.lineTo(x + s * 110, gy - 34); }); stroke(c, col, 4.5, c2 => { c2.moveTo(x + s * 110, gy); c2.lineTo(x + s * 110, gy - 34); }); }
    if (a >= 1) label(c, '▲ 점프!', x, gy - 38, '#ffffff', 17);
    c.restore();
  }
  // 충격파 본체: 양쪽으로 달려 나가는 솟구친 파면 (판정 높이 26 과 같거나 조금 높게)
  function drawWaveFront(c, x, gy, col, t) {
    const k = clamp(t / .35, 0, 1), r = 110 * k, fade = 1 - clamp((t - .35) / .1, 0, 1);
    c.save(); c.globalAlpha = fade;
    c.fillStyle = rgba(col, .35 * (1 - k * .5)); c.fillRect(x - r, gy - 16, r * 2, 16);
    stroke(c, NAVY, 10, c2 => c2.ellipse(x, gy - 4, r + 1, 12 * k + 3, 0, 0, Math.PI * 2)); stroke(c, col, 6, c2 => c2.ellipse(x, gy - 4, r + 1, 12 * k + 3, 0, 0, Math.PI * 2));
    for (const s of [-1, 1]) {
      const fx = x + s * r, h = 44 - 12 * k;
      const crest = () => { c.beginPath(); c.moveTo(fx - s * 34, gy); c.quadraticCurveTo(fx - s * 6, gy - h * .45, fx + s * 3, gy - h); c.quadraticCurveTo(fx + s * 15, gy - h * .4, fx + s * 12, gy); c.closePath(); };
      crest(); c.fillStyle = col; c.fill(); c.strokeStyle = NAVY; c.lineWidth = 4; c.stroke();
      stroke(c, '#ffffff', 4, c2 => { c2.moveTo(fx - s * 12, gy - h * .35); c2.quadraticCurveTo(fx - s * 1, gy - h * .55, fx + s * 3, gy - h + 5); });
    }
    c.restore();
  }

  // ----- 비행 판도라 (2페이즈 증원): 날아다니며 눈에서 탄을 쏜다. 연결되면 바닥 가까이 내려온다 -----
  function drawDrone(c, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2.4)', -60, -70, 120, 100, g => drawDrone(g, { ...st, flash: false }));
    const t = st.t || 0, dead = !!st.dead, core = dead ? '#2a2c32' : (st.linkColor || '#ff3d4f');
    const gold = dead ? '#6a5a30' : '#e0b84a', steel = dead ? '#6a707c' : '#d4dae6', gun = dead ? '#2a2d34' : '#434955';
    c.save(); c.scale(st.face || 1, 1);
    for (const s of [-1, 1]) {
      shaded(c, c2 => rr(c2, s * 22 - 8, -30, 16, 18, 5), gun, [s * 22 - 8, -30, s * 22 + 8, -12], { ol: NAVY, lw: 1.8 });
      c.fillStyle = gold; c.fillRect(s * 22 - 8, -24, 16, 3);
      if (!dead) { const f = 8 + Math.sin(t * 30 + s) * 3; c.fillStyle = '#ff8a4d'; c.beginPath(); c.moveTo(s * 22 - 6, -12); c.lineTo(s * 22, -12 + f + 5); c.lineTo(s * 22 + 6, -12); c.fill(); c.fillStyle = '#fff2b8'; c.beginPath(); c.moveTo(s * 22 - 3, -12); c.lineTo(s * 22, -12 + f * .6); c.lineTo(s * 22 + 3, -12); c.fill(); }
      shaded(c, c2 => { c2.moveTo(s * 12, -34); c2.lineTo(s * 38, -44 + Math.sin(t * 8) * 3); c2.lineTo(s * 30, -30); c2.closePath(); }, steel, [s * 38 - 20, -46, s * 12 + 20, -30], { ol: NAVY, lw: 1.8 });
    }
    shaded(c, c2 => { c2.moveTo(-13, -20); c2.lineTo(13, -20); c2.lineTo(6, -6); c2.lineTo(-6, -6); c2.closePath(); }, gun, [-13, -20, 13, -6], { ol: NAVY, lw: 1.8 });
    shaded(c, c2 => { c2.ellipse(0, -28, 17, 15, 0, 0, Math.PI * 2); }, steel, [-17, -43, 17, -13], { ol: NAVY, lw: 2 });
    shaded(c, c2 => rr(c2, -3, -33, 19, 10, 5), '#16181c', [-3, -33, 16, -23], { shade: false, ol: NAVY });
    c.fillStyle = dead ? '#3a2224' : core; rrect(c, 0, -30.5, 14, 5, 2.5); c.fill(); if (!dead) { c.fillStyle = '#ffffff'; c.fillRect(3, -29.5, 5, 1.2); }
    shaded(c, c2 => { c2.moveTo(-6, -41); c2.lineTo(1, -54); c2.lineTo(8, -41); c2.closePath(); }, gold, [-6, -54, 8, -41], { ol: NAVY });
    c.restore();
  }

  class IfesDrone extends IfesUnit {
    constructor(boss, x, idx) {
      super(boss, x, boss.groundY, idx);
      this.flying = true; this.w = 40; this.h = 40; this.x = x - 20; this.y = -90; this.hp = this.maxHp = 6; this.cd = 2.2 + (idx - 3) * 2.2; this.aimAng = 0;
    }
    hoverFeet() { return this.linked ? this.groundY - 6 : DRONE_FEET + Math.sin(this.t * 2 + this.idx) * 10; }
    glide(dt, tx, feet, max) {
      const k = 1 - Math.pow(.05, dt);
      this.vx = lerp(this.vx, clamp((tx - this.cx) * 2.4, -max, max), k); this.vy = lerp(this.vy, clamp((feet - this.feet) * 3, -340, 340), 1 - Math.pow(.01, dt));
      this.x += this.vx * dt; this.y += this.vy * dt; this.onGround = false;
    }
    update(dt) {
      if (this.state === 'downed' || this.state === 'repair' || this.state === 'off' || this.state === 'held') return super.update(dt);
      Entity.prototype.update.call(this, dt);
      const p = World.player, B = this.boss, t = tgt(), ax0 = (World.lv.arena ? World.lv.arena.x0 : 60) + 10, ax1 = B.towerX - TOWER_W / 2 - 50;
      this.st += dt; this.stun = Math.max(0, this.stun - dt);
      const side = this.idx % 2 ? -1 : 1, want = clamp((t ? t.cx : 600) + side * (this.linked ? 90 : 210), ax0 + 30, ax1 - 30);
      if (t) this.face = t.cx > this.cx ? 1 : -1;
      if (this.state === 'drop') {
        this.glide(dt, want, this.hoverFeet(), 220);
        if (this.st > 1.2) { this.setState('walk'); if (this.frenzyOnLand) { this.frenzyOnLand = false; this.empower(); } }
      } else if (this.state === 'frenzy') {
        this.frenzy(dt); this.y = lerp(this.y, this.groundY - this.h - 6, 1 - Math.pow(.001, dt)); this.x += this.vx * dt; this.vy = 0;
      } else if (this.state === 'wind') {
        this.vx *= .85; this.vy *= .85; this.x += this.vx * dt; this.y += this.vy * dt;
        if (this.st < .5 && t) this.aimAng = Math.atan2(t.cy - (this.y + 15), t.cx - this.cx);
        if (this.st >= DRONE_WIND) {
          World.add(new Bullet(this.cx + Math.cos(this.aimAng) * 18, this.y + 15 + Math.sin(this.aimAng) * 18, Math.cos(this.aimAng) * 430, Math.sin(this.aimAng) * 430, { r: 9, dmg: 1, color: this.linked ? this.linkColor : '#ff3d4f' }));
          sfx('shot'); this.setState('walk'); this.cd = this.linked ? 3.2 : 4.5;
        }
      } else {
        if (this.stun > 0) { this.vx *= .9; this.vy *= .9; this.x += this.vx * dt; this.y += this.vy * dt; }
        else this.glide(dt, want, this.hoverFeet(), this.linked ? 190 : 150);
        if (B.active) this.cd -= dt;
        if (this.state !== 'walk') this.setState('walk');
        else if (this.cd <= 0 && B.active && this.stun <= 0) { this.setState('wind'); sfx('aim'); }
      }
      if (this.state !== 'drop') this.x = clamp(this.x, ax0, ax1 - this.w);
    }
    drawBody(c, downed, off) {
      c.save(); c.translate(this.cx, this.feet);
      if (downed || off) c.rotate(this.face * .35);
      drawDrone(c, { t: this.t, face: this.face, dead: downed || off, flash: this.flashT > 0, linkColor: this.linked ? this.linkColor : null });
      c.restore();
      if (this.state === 'wind') {
        const ex = this.cx, ey = this.y + 15, locked = this.st >= .5;
        c.save(); c.setLineDash(locked ? [] : [8, 7]);
        stroke(c, NAVY, 4.5, c2 => { c2.moveTo(ex, ey); c2.lineTo(ex + Math.cos(this.aimAng) * 260, ey + Math.sin(this.aimAng) * 260); });
        stroke(c, locked ? '#ffffff' : '#ff4d5e', 2, c2 => { c2.moveTo(ex, ey); c2.lineTo(ex + Math.cos(this.aimAng) * 260, ey + Math.sin(this.aimAng) * 260); });
        c.restore(); label(c, '!', this.cx, this.y - 20, '#ff4d5e', 22);
      }
    }
  }

  // ----- 미사일 -----
  class IfesMissile extends Entity {
    constructor(x, y, tx, groundY, delay, boss, fixed = false) {
      super(x - 6, y - 6, 12, 12); this.fixed = fixed; this.tx = tx; this.groundY = groundY; this.phase = 'wait'; this.delay = delay;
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
          const p = World.aim(); if (p && !this.fixed) this.tx = lerp(this.tx, p.cx, .35);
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
      this.rule = null; this.reflAcc = 0; this.reflCD = 0; this.healBank = HEAL_BANK; this.chillCD = 0; this.chillT = 0; this.eyeCD = 0; this.ev = null; this.evCD = EV_FIRST; this.evCount = 0; this.collapse = null; this.volleyQ = null; this.fxCD = 0; this.jarOpen = false; this.towerHist = [];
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
          this.chillCD = CHILL_CD; p.stickyT = Math.max(p.stickyT || 0, CHILL_SEC); this.chillT = CHILL_SEC;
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
      if (rule === 1 && direct) { // 수리: 줄어든 피해의 5배를 이페스가 회복 (적립 5 · 초당 4 충전, 2페이즈 이후에는 50%까지만)
        const cap = this.phase2 ? this.maxHp * .5 : this.maxHp, give = Math.min(this.healBank, red * HEAL_MUL, Math.max(0, cap - this.hp));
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
      this.units.push(World.add(new IfesDrone(this, a.x0 + 360, 3)));
      this.units.push(World.add(new IfesDrone(this, a.x0 + 860, 4)));
      // 이페스에게 가는 발판이 예고 뒤 무너진다
      if (World.oneway.length) { this.collapse = { t: 0, plats: World.oneway.slice() }; sfx('quake'); }
      this.evCD = EV_FIRST;
    }
    // 타워 꼭대기에 올라와 있으면 증기로 밀어낸다 (피해 없음)
    shoveOff() {
      const p = World.player;
      if (!p || p.feet > this.topY + 4 || p.x + p.w < this.towerX - TOWER_W / 2 - 4 || p.x > this.towerX + TOWER_W / 2 + 4) return;
      p.x = Math.min(p.x, this.towerX - TOWER_W / 2 - p.w - 4); p.vx = -620; p.vy = -260; p.knock = .35;
      for (let i = 0; i < 18; i++) Particles.add({ x: this.towerX - TOWER_W / 2 + rand(-8, 20), y: this.topY - rand(0, 40), vx: -rand(80, 300), vy: rand(-100, 40), life: .5, size: rand(4, 8), color: 'rgba(220,235,245,.7)' });
    }
    updateCollapse(dt) {
      const C = this.collapse; C.t += dt;
      if (Math.random() < dt * 30) { const o = C.plats[(Math.random() * C.plats.length) | 0]; Particles.add({ x: o.x + rand(0, o.w), y: o.y + 8, vx: rand(-20, 20), vy: rand(20, 90), g: 600, life: .6, size: 3, color: '#ffb36a' }); }
      if (C.t < COLLAPSE_SEC) return;
      World.oneway = World.oneway.filter(o => !C.plats.includes(o));
      for (const o of C.plats) for (let i = 0; i < 22; i++) Particles.add({ x: o.x + rand(0, o.w), y: o.y + rand(0, 10), vx: rand(-90, 90), vy: rand(-120, 60), g: 900, life: rand(.6, 1.1), size: rand(4, 9), color: i % 3 ? '#5a5f6a' : '#c9a227' });
      this.shoveOff(); this.collapse = null; sfx('boom'); World.shake(9, .35);
    }
    // 모루 범위에 든 판도라를 강화 (동시에 최대 2기)
    empower(u) {
      if (this.units.filter(v => !v.dead && v.state === 'frenzy').length >= FRENZY_MAX) return false;
      return u.empower();
    }
    // 모루에 맞은 프로메: 기절 + 그 틈에 미사일 1발 (한 번의 연속 낙하에 한 번만)
    anvilStun(volley) {
      const p = World.player; if (!p || volley.stunned || p.downed) return;
      volley.stunned = true; p.stun(ANVIL_STUN);
      const t = tgt();
      World.add(new IfesMissile(this.towerX - 10, this.topY + 10, t.cx, this.groundY, 0, this));
      this.fx('text', this.towerX - 20, this.topY - 90, { text: '미사일 발사!', color: '#ff8a8a', size: 20, life: 1.1 });
    }
    // 본체 직접 타격에 대한 반격: 살아 있는 판도라 전부가 눈 레이저를 한 번
    eyeVolley() {
      const us = this.units.filter(u => !u.dead && !(u.koT > 0) && ['walk', 'wind', 'slash', 'frenzy'].includes(u.state));
      if (!us.length) return;
      this.eyeCD = EYE_CD; sfx('aim');
      for (const u of us) World.add(new IfesEyeLaser(u));
      this.fx('text', this.cx - 20, this.y - 20, { text: '판도라, 지켜!', color: '#ff8a8a', size: 17 });
    }

    // ----- 용광로 사건: 집게가 판도라를 들어 올림(예고) → 쇳물 상승 → 밸브를 열면 굳은 발판 + 이페스 노출 / 못 열면 범람 -----
    startEvent() {
      this.unlink(); this.towerAtk = null; this.evCount++;
      for (const e of World.ents) if (e instanceof IfesMissile || e instanceof IfesAnvilStrike || e instanceof IfesNetZone || e instanceof IfesEyeLaser) e.dead = true;
      const us = this.units.filter(u => !u.dead).sort((a, b) => a.cx - b.cx), gap = Math.min(190, 760 / Math.max(1, us.length - 1));
      us.forEach((u, i) => u.grab(540 + i * gap));
      this.ev = { phase: 'warn', t: 0, dealt: 0, lava: World.add(new IfesLava(this)), valve: World.add(new IfesValve(this)), crates: [] };
      for (const [x, y, w] of CRATES) { const o = { x: x - w / 2, y, w, h: 14 }; World.oneway.push(o); this.ev.crates.push(o); }
      UI.bubble(this, '용광로 개방! 내 아이들은 잠깐 올려 둘게.', 2.4); sfx('alarm'); World.shake(5, .3);
    }
    setEv(phase) { this.ev.phase = phase; this.ev.t = 0; }
    dropCrates() {
      const E = this.ev; if (!E.crates.length) return;
      World.oneway = World.oneway.filter(o => !E.crates.includes(o));
      for (const o of E.crates) Particles.burst(o.x + o.w / 2, o.y, 16, { color: '#5a5f6a', max: 240, g: 700, size: 6 });
      E.crates = [];
    }
    valveOpened() {
      const E = this.ev; if (!E || E.phase !== 'rise') return;
      const L = E.lava, p = World.player;
      L.level = Math.max(EV_MINFLOOR, L.level); L.hard = true; L.z = 2;
      E.solid = { x: L.x, y: L.top, w: L.w, h: L.level, custom: true }; World.solids.push(E.solid);
      if (p && p.feet > L.top && p.x < L.x + L.w) { p.y = L.top - p.h; p.vy = 0; }
      for (let i = 0; i < 60; i++) Particles.add({ x: rand(L.x, L.x + L.w), y: L.top, vx: rand(-30, 30), vy: -rand(60, 200), life: rand(.5, 1.2), size: rand(4, 9), color: 'rgba(220,235,245,.55)' });
      this.setEv('open'); UI.flash('#9fe6ff', .35); World.shake(8, .35); sfx('boom');
      UI.bubble(this, '냉, 냉각수?! 타워까지 얼어붙잖아!', 2.4);
    }
    endEvent(frenzy) {
      const E = this.ev; if (!E) return;
      this.dropCrates();
      if (E.solid) World.solids.splice(World.solids.indexOf(E.solid), 1);
      E.lava.dead = true; E.valve.dead = true; this.ev = null;
      let n = 0;
      for (const u of this.units) { const f = frenzy && n < FRENZY_MAX && !u.flying && !u.wasDown && u.state === 'held'; if (f) n++; u.release(f); }
      this.evCD = EV_EVERY; this.linkT = 1.6; this.towerCD = 2.5; this.gestureCD = 2;
    }
    updateEvent(dt) {
      const E = this.ev, p = World.player, L = E.lava; E.t += dt;
      if (E.phase === 'warn') {
        if (E.t >= EV_WARN) { this.setEv('rise'); E.valve.hittable = true; sfx('quake'); }
      } else if (E.phase === 'rise') {
        L.level = EV_LAVA * clamp(E.t / 2.4, 0, 1);
        if (p && L.level > 12 && p.feet > L.top + 8 && p.x < L.x + L.w) { if (p.damage(1, { cx: p.cx, x: p.cx })) { p.vy = -780; p.jumpsUsed = 1; } }
        if (Math.random() < dt * 24) Particles.add({ x: rand(L.x, L.x + L.w), y: L.top, vy: -rand(60, 160), g: 400, life: .6, size: 4, color: '#ffb36a', glow: true });
        if (E.t >= EV_RISE) { this.setEv('surge'); E.valve.hittable = false; sfx('alarm'); UI.bubble(this, '시간 초과! 전부 녹아 버려!', 2); }
      } else if (E.phase === 'surge') {
        World.shake(3, .1);
        if (E.t >= EV_SURGE) { this.setEv('flood'); this.dropCrates(); sfx('boom'); World.shake(10, .5); UI.flash('#ff7a28', .35); }
      } else if (E.phase === 'flood') {
        L.level = lerp(EV_LAVA, EV_FLOOD, clamp(E.t / .3, 0, 1));
        if (p && !E.burned && p.feet > L.top + 8 && p.x < L.x + L.w) { if (p.damage(EV_FLOOD_DMG, { cx: p.cx, x: p.cx })) { E.burned = true; p.vy = -820; p.jumpsUsed = 1; } }
        if (E.t >= .9) this.setEv('drain');
      } else if (E.phase === 'drain') {
        L.level = EV_FLOOD * (1 - clamp(E.t / .9, 0, 1));
        if (E.t >= .9) this.endEvent(true);
      } else if (E.phase === 'open') {
        if (Math.random() < dt * 14) Particles.add({ x: this.cx + rand(-30, 30), y: this.y + rand(0, 70), vy: -rand(10, 50), life: .7, size: 3, color: '#cfefff', glow: true });
        if (E.t >= EV_OPEN || E.dealt >= EV_CAP) { this.setEv('crack'); sfx('quake'); }
      } else if (E.phase === 'crack') {
        L.crack = E.t;
        if (E.t >= EV_CRACK) {
          for (let i = 0; i < 50; i++) Particles.add({ x: rand(L.x, L.x + L.w), y: rand(L.top, this.groundY), vx: rand(-80, 80), vy: rand(-140, 20), g: 900, life: rand(.5, 1), size: rand(4, 9), color: '#5f5b6e' });
          this.shoveOff(); sfx('boom'); World.shake(7, .3); this.endEvent(false);
        }
      }
    }
    afterDamage() {
      if (this.dead || this.down) return;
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
    // 이페스 본체 직접 타격은 25%만 들어간다 (냉각 노출 중에는 100%, 한 번에 최대 EV_CAP)
    hurt(dmg, src, o = {}) {
      if (this.invul || this.dead) return;
      const E = this.ev, exposed = !!E && (E.phase === 'open' || E.phase === 'crack') && E.dealt < EV_CAP;
      if (exposed) { dmg = Math.min(dmg, EV_CAP - E.dealt); E.dealt += dmg; }
      else if (!E && this.eyeCD <= 0 && o.kb !== undefined) this.eyeVolley();
      this.chip += dmg * (exposed ? 1 : .25);
      const d = Math.floor(this.chip); this.chip -= d;
      this.hp -= d; this.flashT = .12; sfx('hit');
      Particles.burst(this.cx, this.cy, 6, { color: '#fff', max: 200 });
      this.afterDamage();
    }
    onUnitDowned(u) { if (this.link === u) this.unlink(); }
    unlink() { if (this.link) this.link.linked = false; this.link = null; this.pulse = null; this.rule = null; }
    nextLink() {
      const cand = this.units.filter(u => !u.dead && (u.state === 'walk' || u.state === 'wind' || u.state === 'slash' || u.state === 'frenzy'));
      this.unlink();
      if (!cand.length) { this.linkT = .6; return; }
      // 규칙적인 순환: 인덱스 순서대로
      cand.sort((a, b) => a.idx - b.idx);
      let u = cand.find(c => c.idx > this.linkIdx) || cand[0];
      this.linkIdx = u.idx;
      this.link = u; u.linked = true; u.linkColor = LINK_COLORS[this.linkCount % 3]; this.rule = this.linkCount % 3; this.linkCount++;
      this.fx('text', this.towerX - 10, this.topY - 160, { text: LINK_NAMES[this.rule], color: LINK_COLORS[this.rule], size: 20, life: 1.1 });
      u.cd = Math.min(u.cd, .8);
      this.linkT = this.phase2 ? 3.8 : 5; this.linkGrow = 0; this.gestureCD = 1.2;
      sfx('blink');
    }
    die() {
      this.hp = 0; this.down = true; this.active = false;
      this.unlink(); this.towerAtk = null;
      for (const u of this.units) u.onGround = false;
      if (this.ev) this.endEvent(false);
      for (const u of this.units) u.shutdown();
      for (const e of World.ents) if (e instanceof IfesMissile || e instanceof IfesAnvilStrike || e instanceof IfesNetZone || e instanceof IfesReflectBolt || e instanceof IfesFx || e instanceof IfesEyeLaser || e instanceof Bullet) e.dead = true;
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
      this.healBank = Math.min(HEAL_BANK, this.healBank + HEAL_REGEN * dt);
      this.eyeCD = Math.max(0, this.eyeCD - dt);
      if (this.chillT > 0 && p) { this.chillT -= dt; if (Math.random() < dt * 18) Particles.add({ x: p.cx + rand(-16, 16), y: p.y + rand(8, 60), vy: -rand(10, 40), life: .4, size: 3, color: '#6ad8ff', glow: true }); }
      if (this.collapse) this.updateCollapse(dt);
      if (this.jarOpen && Math.random() < dt * 5) Particles.add({ x: this.towerX + 88 + rand(-8, 8), y: this.groundY - 66, vx: rand(-20, 20), vy: -rand(50, 120), life: rand(.8, 1.6), size: rand(2, 4), color: Math.random() < .5 ? '#ffb36a' : '#ff6a4d', glow: true });
      // --- 용광로 사건 (2페이즈): 첫 발동은 14초 뒤(또는 HP 35%), 이후 38초마다. 진행 중에는 평소 패턴을 멈춘다 ---
      if (this.phase2 && !this.ev) {
        this.evCD -= dt;
        if (!this.evCount && this.hp <= this.maxHp * .35) this.evCD = Math.min(this.evCD, 0);
        if (this.evCD <= 0 && !this.collapse && !this.towerAtk) this.startEvent();
      }
      if (this.ev) { this.gesture = lerp(this.gesture, 0, .1); this.updateEvent(dt); return; }
      // --- 에너지선 순환 ---
      this.linkT -= dt;
      if (this.link && (this.link.dead || this.link.state === 'downed' || this.link.state === 'repair')) this.unlink();
      if (!this.link && this.linkT > .8) this.linkT = .8;
      if (this.linkT <= 0) this.nextLink();
      if (this.link) this.linkGrow = Math.min(1, (this.linkGrow || 0) + dt * 2.5);
      // --- 직접 공격 모션: 손짓 → 선을 따라 펄스 → 연결 개체 충격파 ---
      this.gestureCD -= dt;
      if (this.link && this.gestureCD <= 0 && !this.pulse && this.link.onGround && !this.link.flying && this.link.state === 'walk') {
        this.pulse = { t: 0, unit: this.link }; this.gestureCD = this.phase2 ? 1.9 : 2.5; sfx('beep');
      }
      if (this.pulse) {
        this.pulse.t += dt;
        if (this.pulse.t >= .45) {
          const u = this.pulse.unit;
          if (u.linked && !u.dead) { u.wave = { x: u.cx, t: -.3, hit: false, color: u.linkColor }; sfx('quake'); }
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
          const aim = tgt(), ax = aim ? aim.cx : 600;
          if (kind === 'laser') { this.towerAtk = { type: 'laser', t: 0, ang: Math.PI, hit: false }; sfx('aim'); }
          else if (kind === 'anvil') { // 모루 낙하 (2페이즈에는 220 간격 5개, 프로메 위치부터 가까운 순서로)
            if (this.phase2) {
              const volley = { stunned: false }, xs = rowXs(ax, 5, 220, ax0 + 60, tx1).sort((a, b) => Math.abs(a - ax) - Math.abs(b - ax));
              xs.forEach((x, i) => World.add(new IfesAnvilStrike(x, this.groundY, this, i * .28, volley)));
              sfx('warn'); this.towerAtk = { type: 'anvil', t: 0, dur: 3.1 };
            } else {
              World.add(new IfesAnvilStrike(clamp(ax, ax0 + 40, tx1), this.groundY, this, 0));
              this.towerAtk = { type: 'anvil', t: 0, dur: 1.9 };
            }
          } else if (kind === 'net') { // 황금 그물
            World.add(new IfesNetZone(clamp(ax, ax0 + 95, tx1), this.groundY, this));
            this.towerAtk = { type: 'net', t: 0, dur: 1.9 };
          } else if (this.phase2) { // 8발 = 4발 두 차례. 두 번째는 첫 번째의 빈칸(+90)에 떨어진다
            const xs = rowXs(ax, 4, 180, ax0 + 30, this.towerX - TOWER_W / 2 - 130);
            for (let w = 0; w < 2; w++) xs.forEach((x, i) => World.add(new IfesMissile(this.towerX - 10, this.topY + 10, x + w * 90, this.groundY, w * 1 + i * .12, this, true)));
            this.towerAtk = { type: 'missile', t: 0, dur: 2.6 };
          } else {
            const n = Math.random() < .5 ? 2 : 3;
            for (let i = 0; i < n; i++) {
              const off = (i - (n - 1) / 2) * 110;
              const tx = clamp(ax + off, ax0 + 30, this.towerX - TOWER_W / 2 - 40);
              World.add(new IfesMissile(this.towerX - 10, this.topY + 10, tx, this.groundY, i * .16, this));
            }
            this.towerAtk = { type: 'missile', t: 0 };
          }
        }
      } else {
        const A = this.towerAtk; A.t += dt;
        if (A.type === 'laser') {
          const e = this.eye;
          const q = tgt();
          if (A.t < 1.0 && q) {
            const target = Math.atan2(q.cy - e.y, q.cx - e.x);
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
      const x = this.towerX, top = this.topY, gy = this.groundY, w = TOWER_W, T = G.t;
      const mc = this.rule !== null && this.rule !== undefined ? LINK_COLORS[this.rule] : '#ff5a3c';
      // 기단: 계단식 + 경고 띠 + 화로 입구
      shaded(c, c2 => { c2.moveTo(x - w / 2 - 28, gy); c2.lineTo(x - w / 2 - 6, gy - 34); c2.lineTo(x + w / 2 + 6, gy - 34); c2.lineTo(x + w / 2 + 28, gy); c2.closePath(); }, '#2e3138', [x - 60, gy - 34, x + 60, gy]);
      c.save(); c.beginPath(); c.moveTo(x - w / 2 - 28, gy); c.lineTo(x - w / 2 - 6, gy - 34); c.lineTo(x + w / 2 + 6, gy - 34); c.lineTo(x + w / 2 + 28, gy); c.closePath(); c.clip();
      for (let i = -6; i < 8; i++) { c.fillStyle = i % 2 ? '#e8b923' : '#1c1d22'; c.beginPath(); c.moveTo(x - 70 + i * 14, gy); c.lineTo(x - 56 + i * 14, gy); c.lineTo(x - 46 + i * 14, gy - 9); c.lineTo(x - 60 + i * 14, gy - 9); c.closePath(); c.fill(); } c.restore();
      // 화로 (대장간): 아치형 입구 + 일렁이는 불꽃
      const fl = .75 + Math.sin(T * 9) * .12 + Math.sin(T * 17) * .08;
      shaded(c, c2 => { c2.moveTo(x - 16, gy - 9); c2.lineTo(x - 16, gy - 24); c2.quadraticCurveTo(x, gy - 40, x + 16, gy - 24); c2.lineTo(x + 16, gy - 9); c2.closePath(); }, '#15161a', [x - 16, gy - 36, x + 16, gy - 9], { shade: false });
      c.save(); c.beginPath(); c.moveTo(x - 14, gy - 9); c.lineTo(x - 14, gy - 24); c.quadraticCurveTo(x, gy - 37, x + 14, gy - 24); c.lineTo(x + 14, gy - 9); c.closePath(); c.clip();
      const fg = c.createRadialGradient(x, gy - 9, 2, x, gy - 14, 30); fg.addColorStop(0, `rgba(255,245,190,${fl})`); fg.addColorStop(.35, `rgba(255,150,50,${.9 * fl})`); fg.addColorStop(1, 'rgba(160,30,10,.7)'); c.fillStyle = fg; c.fillRect(x - 16, gy - 40, 32, 34);
      c.fillStyle = `rgba(255,220,120,${.8 * fl})`; for (let i = 0; i < 3; i++) { const k = (T * 1.7 + i / 3) % 1; c.beginPath(); c.moveTo(x - 9 + i * 9, gy - 9); c.quadraticCurveTo(x - 12 + i * 9 + Math.sin(T * 6 + i) * 3, gy - 18 - k * 4, x - 9 + i * 9, gy - 22 - 6 * fl); c.quadraticCurveTo(x - 6 + i * 9, gy - 16, x - 9 + i * 9, gy - 9); c.fill(); }
      c.restore();
      stroke(c, '#5a5f6a', 2, c2 => { c2.moveTo(x - 16, gy - 9); c2.lineTo(x - 16, gy - 24); c2.quadraticCurveTo(x, gy - 40, x + 16, gy - 24); c2.lineTo(x + 16, gy - 9); });
      c.save(); c.globalCompositeOperation = 'lighter'; const fh = c.createRadialGradient(x, gy - 10, 6, x, gy - 10, 90); fh.addColorStop(0, `rgba(255,120,40,${.1 * fl})`); fh.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = fh; c.fillRect(x - 90, gy - 100, 180, 100); c.restore();
      // 기둥: 강판 + 패널 선 + 리벳
      const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#2c2f36'); g.addColorStop(.35, '#555b68'); g.addColorStop(.6, '#434854'); g.addColorStop(1, '#22252b');
      c.fillStyle = g; c.fillRect(x - w / 2, top + 20, w, gy - top - 54); c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(x - w / 2, top + 20, w, gy - top - 54);
      c.fillStyle = 'rgba(255,240,220,.1)'; c.fillRect(x - w / 2 + 2, top + 21, 5, gy - top - 56);
      for (let y = top + 30; y < gy - 40; y += 38) {
        c.strokeStyle = '#17191e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke();
        c.fillStyle = '#9aa0aa'; for (const rx of [x - w / 2 + 5, x + w / 2 - 5]) { c.beginPath(); c.arc(rx, y + 5, 1.4, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(rx, y + 33, 1.4, 0, Math.PI * 2); c.fill(); }
      }
      // 이음새 빛 (연결 색상에 맞춰 변한다)
      for (let y = top + 50; y < gy - 40; y += 38) {
        const a = .5 + .5 * Math.sin(T * 3 + y * .05);
        c.fillStyle = rgba(mc, .35 + .5 * a); c.fillRect(x - w / 2 + 8, y, w - 16, 3);
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(mc, .12 * a); c.fillRect(x - w / 2 + 4, y - 3, w - 8, 9); c.restore();
      }
      // 왼쪽 압력 배관 + 계기판 (바늘은 연결 규칙에 따라 흔들림)
      stroke(c, OUT, 7, c2 => { c2.moveTo(x - w / 2 - 6, gy - 40); c2.lineTo(x - w / 2 - 6, top + 56); c2.quadraticCurveTo(x - w / 2 - 6, top + 40, x - w / 2 + 6, top + 36); });
      stroke(c, '#7c6a4a', 4.4, c2 => { c2.moveTo(x - w / 2 - 6, gy - 40); c2.lineTo(x - w / 2 - 6, top + 56); c2.quadraticCurveTo(x - w / 2 - 6, top + 40, x - w / 2 + 6, top + 36); });
      stroke(c, 'rgba(255,230,170,.35)', 1.2, c2 => { c2.moveTo(x - w / 2 - 7.5, gy - 42); c2.lineTo(x - w / 2 - 7.5, top + 58); });
      for (const [gyy, k] of [[top + 92, 0], [top + 168, 1]]) {
        const gx = x - w / 2 - 6; c.fillStyle = '#d9dfe9'; c.beginPath(); c.arc(gx, gyy, 8.5, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#c99a3b'; c.lineWidth = 2.4; c.stroke();
        c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.arc(gx, gyy, 10, 0, Math.PI * 2); c.stroke();
        const na = -2.3 + (.5 + .5 * Math.sin(T * (k ? 1.3 : 2.1))) * 1.8; stroke(c, '#c0392b', 1.6, c2 => { c2.moveTo(gx, gyy); c2.lineTo(gx + Math.cos(na) * 6.5, gyy + Math.sin(na) * 6.5); });
        c.fillStyle = '#16181c'; c.beginPath(); c.arc(gx, gyy, 1.4, 0, Math.PI * 2); c.fill();
        for (let i = 0; i < 5; i++) { const a2 = -2.3 + i * .45; stroke(c, 'rgba(40,40,50,.6)', .8, c2 => { c2.moveTo(gx + Math.cos(a2) * 6.8, gyy + Math.sin(a2) * 6.8); c2.lineTo(gx + Math.cos(a2) * 8, gyy + Math.sin(a2) * 8); }); }
      }
      // 오른쪽 배기구 + 김
      for (const vy of [top + 120]) {
        shaded(c, c2 => rr(c2, x + w / 2 - 2, vy, 12, 14, 2), '#3a3e46', [x + w / 2 - 2, vy, x + w / 2 + 10, vy + 14]);
        for (let i = 0; i < 3; i++) { c.fillStyle = '#16181c'; c.fillRect(x + w / 2 + 1, vy + 3 + i * 4, 7, 1.6); }
        for (let i = 0; i < 2; i++) { const k = (T * .5 + i / 2 + vy * .01) % 1; c.fillStyle = `rgba(225,228,235,${(1 - k) * .2})`; c.beginPath(); c.arc(x + w / 2 + 14 + k * 10, vy + 4 - k * 36, 3 + k * 9, 0, Math.PI * 2); c.fill(); }
      }
      // 모루 엠블럼 판
      shaded(c, c2 => rr(c2, x - 14, top + 214, 28, 20, 4), '#3a3e46', [x - 14, top + 214, x + 14, top + 234]);
      c.fillStyle = '#e0b84a'; c.beginPath(); c.moveTo(x - 9, top + 221); c.lineTo(x + 9, top + 221); c.lineTo(x + 11, top + 224); c.lineTo(x + 4, top + 226); c.lineTo(x + 3, top + 230); c.lineTo(x - 3, top + 230); c.lineTo(x - 4, top + 226); c.lineTo(x - 11, top + 224); c.fill();
      // 레이저 렌즈 (타워 눈): 둥근 하우징 + 포신
      const e = this.eye, charging = this.towerAtk && this.towerAtk.type === 'laser';
      shaded(c, c2 => rr(c2, e.x - 6, e.y - 4.5, 36, 9, 3), '#3a3e46', [e.x - 6, e.y - 5, e.x + 30, e.y + 5]);
      shaded(c, c2 => { c2.arc(e.x, e.y, 13, 0, Math.PI * 2); }, '#2a2d34', [e.x - 13, e.y - 13, e.x + 13, e.y + 13]);
      c.strokeStyle = '#c99a3b'; c.lineWidth = 2.2; c.beginPath(); c.arc(e.x, e.y, 9.5, 0, Math.PI * 2); c.stroke();
      const lg = c.createRadialGradient(e.x - 2, e.y - 2, 1, e.x, e.y, 7); lg.addColorStop(0, charging ? '#fff0f0' : '#d46a6a'); lg.addColorStop(.5, charging ? '#ff4d5e' : '#7a2a2a'); lg.addColorStop(1, '#2a0d10');
      c.shadowColor = '#ff4d5e'; c.shadowBlur = charging ? 20 : 4; c.fillStyle = lg; c.beginPath(); c.arc(e.x, e.y, 6.5, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(e.x - 2.2, e.y - 2.4, 1.5, 0, Math.PI * 2); c.fill();
      // 미사일 포드: 경고 띠 + 탄두 끝
      shaded(c, c2 => rr(c2, x + 2, top + 20, 28, 34, 4), '#3f434c', [x + 2, top + 20, x + 30, top + 54]);
      for (let i = 0; i < 3; i++) { c.fillStyle = '#15171b'; c.beginPath(); c.arc(x + 16, top + 29 + i * 9, 3.6, 0, Math.PI * 2); c.fill(); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(x + 16, top + 29 + i * 9, 1.8, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#e8b923'; c.fillRect(x + 2, top + 51, 28, 2.4);
      // 꼭대기 플랫폼: 격자 바닥 + 하부 트러스 + 금 테두리 + 난간 + 등불 + 모루 소품
      shaded(c, c2 => { c2.moveTo(x - w / 2 - 12, top); c2.lineTo(x + w / 2 + 12, top); c2.lineTo(x + w / 2 + 6, top + 12); c2.lineTo(x - w / 2 - 6, top + 12); c2.closePath(); }, '#3a3e46', [x - 46, top, x + 46, top + 12]);
      c.fillStyle = '#e0b84a'; c.fillRect(x - w / 2 - 12, top, w + 24, 2.4);
      stroke(c, 'rgba(10,10,14,.6)', 1, c2 => { for (let i = -5; i <= 5; i++) { c2.moveTo(x + i * 8, top + 3); c2.lineTo(x + i * 8 - 2, top + 11); } });
      stroke(c, '#2a2d34', 2.4, c2 => { c2.moveTo(x - w / 2 - 4, top + 12); c2.lineTo(x - 14, top + 24); c2.lineTo(x + 14, top + 24); c2.lineTo(x + w / 2 + 4, top + 12); });
      stroke(c, OUT, 3.6, c2 => { c2.moveTo(x + w / 2 + 8, top); c2.lineTo(x + w / 2 + 8, top - 22); c2.lineTo(x + 6, top - 22); c2.moveTo(x + w / 2 + 8, top - 11); c2.lineTo(x + 6, top - 11); });
      stroke(c, '#7c828e', 2, c2 => { c2.moveTo(x + w / 2 + 8, top); c2.lineTo(x + w / 2 + 8, top - 22); c2.lineTo(x + 6, top - 22); c2.moveTo(x + w / 2 + 8, top - 11); c2.lineTo(x + 6, top - 11); });
      stroke(c, OUT, 3.6, c2 => { c2.moveTo(x - w / 2 - 8, top); c2.lineTo(x - w / 2 - 8, top - 18); }); stroke(c, '#7c828e', 2, c2 => { c2.moveTo(x - w / 2 - 8, top); c2.lineTo(x - w / 2 - 8, top - 18); });
      // 작은 모루 + 공구 걸이 (대장간 소품)
      shaded(c, c2 => { c2.moveTo(x + 18, top); c2.lineTo(x + 20, top - 6); c2.lineTo(x + 36, top - 6); c2.lineTo(x + 40, top - 9); c2.lineTo(x + 20, top - 10); c2.lineTo(x + 17, top - 7); c2.lineTo(x + 17, top); c2.closePath(); }, '#4a4f5a', [x + 16, top - 10, x + 40, top]);
      stroke(c, '#c9ced6', 1.2, c2 => { c2.moveTo(x + 21, top - 9); c2.lineTo(x + 38, top - 8.6); });
      stroke(c, '#8a5a34', 2, c2 => { c2.moveTo(x - 30, top - 4); c2.lineTo(x - 30, top - 18); }); shaded(c, c2 => rr(c2, x - 34, top - 22, 8, 5, 1.5), '#7c828e', [x - 34, top - 22, x - 26, top - 17]);
      c.fillStyle = `rgba(255,180,80,${.55 + .15 * Math.sin(T * 7)})`; c.shadowColor = '#ffa24d'; c.shadowBlur = 12; c.beginPath(); c.arc(x + w / 2 + 8, top - 25, 2.6, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      // 안테나: 접시 + 점멸등
      stroke(c, '#5a5f6a', 2, c2 => { c2.moveTo(x + 24, top); c2.lineTo(x + 24, top - 58); });
      c.save(); c.translate(x + 24, top - 50); c.rotate(Math.sin(T * .8) * .5); shaded(c, c2 => { c2.moveTo(-9, 0); c2.quadraticCurveTo(0, 8, 9, 0); c2.quadraticCurveTo(0, -3, -9, 0); c2.closePath(); }, '#aab2c0', [-9, -3, 9, 6]); c.restore();
      c.fillStyle = '#ff4d5e'; if (Math.sin(T * 4) > 0) { c.shadowColor = '#ff4d5e'; c.shadowBlur = 10; } c.beginPath(); c.arc(x + 24, top - 61, 3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      // 부유석 (이페스의 상징: 평소 붉은색, 연결 중에는 규칙 색상)
      drawCrystal(c, x + 44, top - 70 + Math.sin(T * 1.6) * 5, 10, mc === '#ff5a3c' ? '#ff5d4d' : mc, T);
      if (this.rule !== null && this.rule !== undefined) { // 타워 후광
        c.save(); c.globalCompositeOperation = 'lighter'; const hg = c.createRadialGradient(x, top + 60, 10, x, top + 60, 150); hg.addColorStop(0, rgba(mc, .22)); hg.addColorStop(1, rgba(mc, 0));
        c.fillStyle = hg; c.fillRect(x - 150, top - 90, 300, 300);
        const pulse = .5 + .5 * Math.sin(T * 3); c.strokeStyle = rgba(mc, .35 + .35 * pulse); c.lineWidth = 3; c.shadowColor = mc; c.shadowBlur = 14; c.beginPath(); c.moveTo(x - w / 2 - 12, top + 1); c.lineTo(x + w / 2 + 12, top + 1); c.stroke();
        c.restore();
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
      if (this.active && !this.down && !this.ev) this.drawRuleHud(c);
      if (this.collapse) this.drawCollapse(c);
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
        const rg = c.createRadialGradient(this.cx, this.cy, 4, this.cx, this.cy, 70); rg.addColorStop(0, rgba(rc, .2)); rg.addColorStop(.55, rgba(rc, .07)); rg.addColorStop(1, rgba(rc, 0));
        c.fillStyle = rg; c.fillRect(this.cx - 72, this.cy - 72, 144, 144); c.restore();
      }
      const E = this.ev, open = !!E && (E.phase === 'open' || E.phase === 'crack');
      drawIfes(c, this.cx, this.y + this.h, this.face, {
        t: this.t, flash: this.flashT > 0, gesture: this.gesture, down: this.down || open,
        linkColor: this.link ? this.link.linkColor : null,
      });
      if (E) this.drawEvent(c);
    }
    drawCollapse(c) {
      const k = this.collapse.t / COLLAPSE_SEC, blink = Math.sin(G.t * (14 + 22 * k)) > 0;
      for (const o of this.collapse.plats) {
        c.save(); c.fillStyle = blink ? 'rgba(255,77,94,.75)' : 'rgba(255,214,90,.45)'; c.fillRect(o.x, o.y - 3, o.w, 14);
        c.strokeStyle = NAVY; c.lineWidth = 3; c.strokeRect(o.x, o.y - 3, o.w, 14);
        for (let x = 22; x < o.w; x += 34) stroke(c, NAVY, 2.5, c2 => { c2.moveTo(o.x + x, o.y - 3); c2.lineTo(o.x + x - 7, o.y + 4); c2.lineTo(o.x + x + 1, o.y + 11); });
        label(c, '붕괴!', o.x + o.w / 2, o.y - 12, '#ff8a8a', 17);
        c.restore();
      }
    }
    drawEvent(c) {
      const E = this.ev, x = World.cam.x + W / 2, y = World.cam.y + 132;
      for (const o of E.crates) {
        shaded(c, c2 => rr(c2, o.x, o.y + 4, o.w, 22, 4), '#6a707e', [o.x, o.y + 4, o.x + o.w, o.y + 26], { ol: NAVY, lw: 2.5 });
        stroke(c, '#e0b84a', 3, c2 => { c2.moveTo(o.x + 6, o.y + 21); c2.lineTo(o.x + o.w - 6, o.y + 21); });
        drawClaw(c, o.x + o.w / 2, o.y - 18, true);
      }
      for (const u of this.units) {
        if (u.dead || u.state !== 'held') continue;
        const k = clamp(u.st / .7, 0, 1), top = u.flying ? u.y : u.feet - 78;
        drawClaw(c, u.cx, lerp(World.cam.y - 40, top + 4, k * k), k >= 1);
      }
      let s = '', sub = '', col = '#ffd27a', gauge = null;
      if (E.phase === 'warn') { s = '⚠ 용광로 개방 ⚠'; sub = '쇳물이 차오른다 — 발판 위로!'; }
      else if (E.phase === 'rise') { s = '냉각 밸브를 저격하라 (S)'; sub = '못 열면 쇳물이 범람한다'; gauge = 1 - E.t / EV_RISE; col = '#cfefff'; }
      else if (E.phase === 'surge') { s = '쇳물 범람! 높이 뛰어라'; col = '#ff8a8a'; }
      else if (E.phase === 'flood') { s = '범람!'; col = '#ff8a8a'; }
      else if (E.phase === 'open') { s = '냉각 노출! 이페스를 직접 쳐라'; sub = '피해 100% · 누적 ' + Math.floor(E.dealt) + ' / ' + EV_CAP; gauge = 1 - E.t / EV_OPEN; col = '#cfefff'; }
      else if (E.phase === 'crack') { s = '발판 균열!'; col = '#ffb36a'; }
      if (s) label(c, s, x, y, col, 26);
      if (sub) label(c, sub, x, y + 24, '#ffffff', 15);
      if (gauge !== null) { c.fillStyle = NAVY; c.fillRect(x - 122, y + 34, 244, 10); c.fillStyle = col; c.fillRect(x - 120, y + 36, 240 * clamp(gauge, 0, 1), 6); }
      if (E.phase === 'surge') {
        const sy = this.groundY - EV_FLOOD, x0 = E.lava.x, w = E.lava.w;
        c.fillStyle = `rgba(255,90,30,${.1 + .12 * Math.abs(Math.sin(G.t * 12))})`; c.fillRect(x0, sy, w, this.groundY - sy);
        c.setLineDash([16, 10]); stroke(c, '#ff4d2e', 4, c2 => { c2.moveTo(x0, sy); c2.lineTo(x0 + w, sy); }); c.setLineDash([]);
      }
      if (E.phase === 'open' || E.phase === 'crack') {
        for (let i = 0; i < 5; i++) { const a = G.t * 2 + i * 1.26, px = this.cx + Math.cos(a) * 34, py = this.cy + Math.sin(a) * 26; stroke(c, NAVY, 5, c2 => { c2.moveTo(px - 6, py); c2.lineTo(px + 6, py); c2.moveTo(px, py - 6); c2.lineTo(px, py + 6); }); stroke(c, '#cfefff', 2, c2 => { c2.moveTo(px - 6, py); c2.lineTo(px + 6, py); c2.moveTo(px, py - 6); c2.lineTo(px, py + 6); }); }
        label(c, '▼ 약점 노출', this.cx - 4, this.y - 30 + Math.sin(G.t * 8) * 3, '#ffd34d', 17);
      }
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
    c.closePath();
    // 축 구멍은 evenodd 로 비운다 (destination-out 은 뒤 배경까지 뚫어 버린다)
    c.moveTo(r * .35, 0); c.arc(0, 0, r * .35, 0, Math.PI * 2); c.fill('evenodd');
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
  SPK.ifes = { name: '이페스', color: '#ff8a6a', head: (c) => { c.save(); c.translate(0, 62); c.scale(.88, .88); drawIfes(c, 0, 0, 1, { t: G.t, gesture: .15 }); c.restore(); } };

  // ===== 보스 등록 =====
  BOSSES.ifes = {
    id: 'ifes', order: 3, name: '이페스', title: '데미우르고스 이페스', ref: '헤파이스토스', place: '제니스 · 판도라 시스템',
    desc: '컨트롤 타워 위에서 강화 판도라를 에너지선으로 조종하는 판도라 시스템의 설계자. 연결된 개체만 유효타 — 아닌 개체를 치면 반사·회복·방벽이 걸린다. 후반에는 발판이 무너지고, 용광로가 열리면 냉각 밸브를 노린다.',
    stars: 4, theme: 'factory', music: 'boss', spawnX: 1380, color: '#ff6a4d',
    cls: () => Ifes,
    portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawIfes(c, 10, 0, -1, { t: G.t, gesture: .5 + .05 * Math.sin(G.t * 2) }); c.restore(); }, // 렌치가 카드 밖으로 잘리지 않게 오른쪽으로 10
    intro: [
      ['ifes', '오, 네가 그 프로메구나! 판도라 데이터에 없던 움직임… 궁금해서 견딜 수가 없었어.'],
      ['ifes', '내 작품들과 놀아 줘. 에너지선이 이어진 녀석만 노려 봐 — 그 충격은 전부 나한테 오거든!'],
      ['ifes', '선 색깔을 잘 봐. 이어지지 않은 녀석을 건드리면… 색깔대로 벌을 받을 거야.'],
    ],
    outro: [
      ['ifes', '하하… 졌어, 완전히 졌어. 그래도 이 데이터는 정말 아름다워.'],
    ],
    level: { oneway: [[1040, 460, 150], [1180, 330, 140]] },
    _drawIfes: drawIfes, _drawUnit: drawUnit, _drawDrone: drawDrone, _rowXs: rowXs, // QA 렌더링용
  };
})();

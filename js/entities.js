'use strict';
// ===== 물리 · 엔티티 =====
const GRAV = 2200;

// 몸체 이동 + 충돌 (e: {x,y,w,h,vx,vy}) — x,y는 히트박스 좌상단
function moveBody(e, dt, opt = {}) {
  // 블링크 대시(2600px/s) · 낮은 프레임레이트에서도 얇은 벽을 뚫지 않도록 이동량이 크면 나눠서 처리
  const d = Math.max(Math.abs(e.vx), Math.abs(e.vy)) * dt;
  const n = d > 24 ? Math.min(10, Math.ceil(d / 24)) : 1;
  if (n === 1) return moveBody1(e, dt, opt);
  let grounded = false, wall = false;
  for (let i = 0; i < n; i++) { moveBody1(e, dt / n, opt); grounded = grounded || e.onGround; wall = wall || !!e.hitWall; }
  e.onGround = grounded; if (wall) e.hitWall = true;
}
function moveBody1(e, dt, opt = {}) {
  const L = World;
  e.onGround = false;
  // X
  e.x += e.vx * dt;
  for (const s of L.solids) {
    if (overlap(e, s)) {
      if (e.vx > 0) e.x = s.x - e.w; else if (e.vx < 0) e.x = s.x + s.w;
      e.hitWall = true; e.vx = 0;
    }
  }
  // Y
  const prevBottom = e.y + e.h;
  e.y += e.vy * dt;
  for (const s of L.solids) {
    if (overlap(e, s)) {
      if (e.vy > 0) { e.y = s.y - e.h; e.onGround = true; }
      else if (e.vy < 0) e.y = s.y + s.h;
      e.vy = 0;
    }
  }
  if (e.vy >= 0 && !opt.dropThrough) {
    for (const s of L.oneway) {
      if (e.x + e.w > s.x && e.x < s.x + s.w && prevBottom <= s.y + 1 && e.y + e.h >= s.y) {
        e.y = s.y - e.h; e.vy = 0; e.onGround = true;
      }
    }
  }
  if (L.lv.walls !== false) {
    if (e.x < (L.minX ?? 0)) { e.x = L.minX ?? 0; e.vx = 0; }
    if (e.x + e.w > (L.maxX ?? L.lv.w)) { e.x = (L.maxX ?? L.lv.w) - e.w; e.vx = 0; }
  }
}

class Entity {
  constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; this.vx = 0; this.vy = 0; this.t = 0; this.dead = false; this.face = 1; this.flashT = 0; }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get feet() { return this.y + this.h; }
  bubblePos() { return { x: this.cx, y: this.y - 34 }; }
  update(dt) { this.t += dt; this.flashT = Math.max(0, this.flashT - dt); }
  draw(c) { }
}

// ----- 플레이어 (프로메) -----
// 엎드리기: 지상에서 ↓ 를 누르고 있으면 몸이 낮아진다 (낮은 높이의 틈을 지나는 공격을 피한다)
const PLAYER_H = 62, CROUCH_H = 34;
const PLAYER_MAX_HP = 15;   // 프로메 최대 체력 (기존 10 → 15, QA 결과 반영)
const BOSS_DMG_MULT = 1.5;  // 보스전(battle · bossrush)에서 프로메가 주는 피해 배율 (기존 1.0)
class Player extends Entity {
  constructor(x, y) {
    super(x, y, 24, PLAYER_H);
    this.crouch = false; this.crK = 0;
    this.ctrl = true; this.hp = PLAYER_MAX_HP; this.maxHp = PLAYER_MAX_HP;
    this.jumpsUsed = 0; this.glide = false; this.glideArmed = false;
    this.dashT = 0; this.dashCD = 0; this.airDash = 1;
    this.atk = null; this.comboWin = 0; this.comboStep = 0;
    this.shootT = 0; this.skillCD = 0; this.skillMax = 1; this.readyT = 0;
    this.invT = 0; this.hurtT = 0; this.climb = null;
    this.blinkT = 3; this.stat = { combo3: 0, dash: 0, djump: 0, glideT: 0, pierce: 0, jumpOver: 0 };
    this.coyote = 0; this.jumpBuf = 0; this.stepT = 0; this.knock = 0;
    // 모듈 효과 상태 (장면 이동 · 재도전 시 항상 깨끗하게 시작)
    this.boostT = 0; this.surge = 0; this.surgeT = 0; this.dodgeWin = 0; this.stickyT = 0; this.honeyT = 0;
    this.barrier = false; this.barrierT = undefined; this.repairT = 8; this.drainN = 0; this.windLift = false; this.downed = false; this.dashSpd = 920;
  }
  // 엎드리기/일어서기. 일어설 자리가 막혀 있으면(낮은 천장) 계속 엎드려 있는다. 발 위치는 그대로.
  setCrouch(on) {
    if (on === this.crouch) return;
    if (on) { this.y += PLAYER_H - CROUCH_H; this.h = CROUCH_H; this.crouch = true; return; }
    const r = { x: this.x, y: this.y - (PLAYER_H - CROUCH_H), w: this.w, h: PLAYER_H };
    if (World.solids.some(s => overlap(r, s))) return;
    this.y = r.y; this.h = PLAYER_H; this.crouch = false;
  }
  get canDouble() { return !!(G.flags && G.flags.boots) || World.mode === 'bossrush'; } // 부츠 업그레이드(훈련장) 이후 상시
  dmgMult() { return (World.mode === 'battle' || World.mode === 'bossrush' ? BOSS_DMG_MULT : 1) * (this.boostT > 0 ? 2 : 1) * (1 + .12 * (this.surge || 0)) * (Mods.has('moonwake') && this.hp <= this.maxHp / 2 && World.mode !== 'tutorial' ? 1.2 : 1); }
  cdMult() { return Mods.has('gaze') ? .6 : 1; }
  heal(n, col = '#6dff9a') { if (this.hp >= this.maxHp) return; this.hp = Math.min(this.maxHp, this.hp + n); sfx('pickup'); for (let i = 0; i < 10; i++) Particles.add({ x: this.cx + rand(-14, 14), y: this.cy + rand(-20, 20), vy: -rand(40, 100), life: .7, size: 4, color: col, glow: true }); }
  // 공격 적중 시 모듈 효과
  onHit(e, kind) {
    if (Mods.has('surge')) { this.surge = Math.min(5, (this.surge || 0) + 1); this.surgeT = 2.5; }
    if (Mods.has('solar') && !e.dead) { e.burnT = 2; e.burnAcc = e.burnAcc || 0; }
    if (Mods.has('drain') && kind === 'melee') {
      this.drainN = (this.drainN || 0) + 1;
      if (this.drainN >= 5) {
        this.drainN = 0;
        if (World.mode !== 'tutorial' && this.hp < this.maxHp && !this.downed) { this.hp++; sfx('pickup'); for (let i = 0; i < 12; i++) Particles.add({ x: e.cx + rand(-10, 10), y: e.cy + rand(-20, 20), vx: (this.cx - e.cx) * 2.5, vy: (this.cy - e.cy) * 2.5, life: .45, size: 4, color: '#a78bff', glow: true }); }
      }
    }
    if (Mods.has('blast') && kind === 'shot') World.add(new Blast(e.cx, e.cy, e));
  }
  bubblePos() { return { x: this.cx, y: this.y - 26 }; }
  update(dt) {
    super.update(dt);
    this.surgeT = Math.max(0, (this.surgeT || 0) - dt); if (this.surgeT <= 0) this.surge = 0;
    this.boostT = Math.max(0, (this.boostT || 0) - dt); this.dodgeWin = Math.max(0, (this.dodgeWin || 0) - dt); this.dropT = Math.max(0, (this.dropT || 0) - dt);
    // 보조 모듈: 방벽 · 수리 · 크림치즈허니
    const fighting = (World.mode === 'battle' || World.mode === 'bossrush') && !this.downed;
    if (Mods.has('barrier') && fighting) { if (!this.barrier) { this.barrierT = (this.barrierT ?? 15) - dt; if (this.barrierT <= 0) { this.barrier = true; this.barrierT = 15; sfx('open'); } } } else this.barrier = false;
    if (Mods.has('repair') && fighting && this.hp < this.maxHp) { this.repairT = (this.repairT ?? 8) - dt; if (this.repairT <= 0) { this.repairT = 8; this.heal(1); } } else this.repairT = 8;
    if (this.honeyT > 0) { this.honeyT -= dt; if (this.honeyT <= 0 && Mods.has('honeyheal') && fighting) this.heal(1, '#ffb43d'); }
    for (const e of World.ents) {
      if (!(e.burnT > 0) || e.dead) continue;
      e.burnT -= dt; e.burnAcc += dt;
      if (Math.random() < dt * 24) Particles.add({ x: e.cx + rand(-e.w / 3, e.w / 3), y: e.y + rand(0, e.h * .6), vx: rand(-15, 15), vy: -rand(50, 110), life: .45, size: rand(3, 5), color: Math.random() < .5 ? '#ff9a3c' : '#ffd05a', glow: true });
      if (e.burnAcc >= 1) { e.burnAcc -= 1; if (e.hittable && !(e.active === false && e.showBar !== undefined)) e.hurt(1, { cx: e.cx }, {}); }
    }
    const I = Input, ctl = this.ctrl && !UI.busy() && !this.downed;
    this.invT = Math.max(0, this.invT - dt); this.hurtT = Math.max(0, this.hurtT - dt);
    this.dashCD = Math.max(0, this.dashCD - dt);
    if (this.skillCD > 0 && !this.aim) { this.skillCD = Math.max(0, this.skillCD - dt); if (this.skillCD === 0) { this.readyT = .35; sfx('ready'); } }
    this.readyT = Math.max(0, this.readyT - dt);
    this.shootT = Math.max(0, this.shootT - dt); this.comboWin = Math.max(0, this.comboWin - dt);
    this.blinkT -= dt; if (this.blinkT < -0.12) this.blinkT = rand(2, 4);
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.aim && !ctl) this.cancelAim(); // 대화 · 모듈 창 · 컷신으로 조작이 막히면 조준도 취소 (자동 발사 방지)
    const L = ctl && I.held('left'), R = ctl && I.held('right');
    if (ctl && I.hit('jump')) this.jumpBuf = .12;

    // 사다리
    if (this.climb) {
      this.setCrouch(false);
      const lad = this.climb;
      this.vx = 0; this.vy = 0;
      if (ctl && I.held('up')) this.vy = -230;
      if (ctl && I.held('down')) this.vy = 230;
      this.x = lad.x + lad.w / 2 - this.w / 2;
      this.y += this.vy * dt;
      this.climbMoving = this.vy !== 0;
      if (this.y + this.h < lad.y + 4 && this.vy < 0) { this.y = lad.y - this.h; this.climb = null; }
      else if (this.y + this.h > lad.y + lad.h && this.vy > 0 && !lad.open) { this.climb = null; }
      if (ctl && this.jumpBuf > 0) { this.climb = null; this.vy = -520; this.jumpBuf = 0; this.vx = (R - L) * 260; }
      if (this.climb) return;
    }
    for (const lad of World.ladders) {
      const near = this.cx > lad.x - 6 && this.cx < lad.x + lad.w + 6 && this.y + this.h > lad.y - 2 && this.y < lad.y + lad.h;
      if (near && ctl && ((I.held('up') && this.y + this.h > lad.y + 6) || (I.held('down') && this.y + this.h < lad.y + lad.h - 6))) { this.climb = lad; this.atk = null; this.cancelAim(); this.glide = false; return; }
    }

    // 엎드리기 (지상에서 ↓, 공격 · 조준 · 대시 중에는 풀림)
    this.setCrouch(ctl && I.held('down') && this.onGround && !this.atk && !this.aim && this.dashT <= 0);
    this.crK += ((this.crouch ? 1 : 0) - this.crK) * Math.min(1, dt * 18);

    // 대시
    if (ctl && I.hit('dash') && this.dashCD <= 0 && (this.onGround || this.airDash > 0)) {
      const blink = Mods.has('blink');
      this.dashT = blink ? .09 : .18; this.dashCD = blink ? .35 : .45; this.invT = Math.max(this.invT, blink ? .3 : .22); this.dashSpd = blink ? 2600 : 920; this.dodgeWin = .3;
      if (!this.onGround) this.airDash--;
      if (blink) { sfx('blink'); for (let i = 0; i < 12; i++) Particles.add({ x: this.cx + rand(-10, 10), y: this.y + rand(0, 60), vx: rand(-40, 40), vy: rand(-40, 40), life: .35, size: 4, color: '#9dffb8', glow: true }); }
      if (L) this.face = -1; if (R) this.face = 1;
      this.atk = null; this.cancelAim(); this.glide = false; this.stat.dash++; sfx('dash');
      World.onPlayerDash && World.onPlayerDash();
    }
    if (this.dashT > 0) {
      this.dashT -= dt; this.vx = this.face * (this.dashSpd || 920); this.vy = 0;
      if (this.dashT <= 0) this.vx = this.face * 300; // 대시가 끝나면 미끄러지지 않게
      if (Math.random() < .8) Particles.add({ x: this.cx - this.face * 10, y: this.y + rand(10, 55), vx: -this.face * 60, life: .25, size: 4, color: 'rgba(95,243,255,.8)' });
      moveBody(this, dt);
      return;
    }

    // 좌우 이동
    this.stickyT = Math.max(0, (this.stickyT || 0) - dt);
    const speed = (this.stickyT > 0 ? 150 : 300) * (Mods.has('swift') ? 1.35 : 1) * (this.glide && Mods.has('gale') ? 1.7 : 1), accel = this.onGround ? 3200 : 2000;
    let want = (R ? 1 : 0) - (L ? 1 : 0);
    if ((this.atk && this.onGround) || this.aim || this.crouch) want = 0;
    if (this.knock > 0) { this.knock -= dt; }
    else {
      const target = want * speed;
      if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt);
      else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);
    }
    if (want && !this.atk && !this.aim) this.face = want;

    // 하향 점프: 공중에 뜬 발판 위에서 ↓ + 점프
    if (ctl && this.jumpBuf > 0 && I.held('down') && this.onGround && this.onOneway()) {
      this.dropT = .22; this.y += 3; this.vy = 160; this.onGround = false; this.coyote = 0; this.jumpBuf = 0; sfx('step');
      Particles.burst(this.cx, this.feet, 5, { color: '#cbb', max: 70, g: 300 });
    }
    // 점프 · 더블점프 · 활공
    if (this.onGround) { this.coyote = .1; this.jumpsUsed = 0; this.airDash = Mods.has('blink') ? 2 : 1; this.glideArmed = false; }
    else this.coyote -= dt;
    if (this.jumpBuf > 0) {
      if (this.coyote > 0) { this.vy = this.stickyT > 0 ? -560 : -760; this.coyote = 0; this.jumpsUsed = 1; this.jumpBuf = 0; sfx('jump'); Particles.burst(this.cx, this.feet, 6, { color: '#cbb', max: 90, g: 300 }); }
      else {
        this.glideArmed = true; // 공중에서 누르면 활공 준비. 더블 점프를 쓰지 않았다면 입력을 남겨 두어, 착지 직전에 누른 점프가 착지 즉시 이어지게 한다(점프 버퍼)
        if (this.canDouble && this.jumpsUsed < 2) {
          this.jumpBuf = 0; this.vy = -680; this.jumpsUsed = 2; this.stat.djump++; sfx('djump');
          for (let i = 0; i < 10; i++) Particles.add({ x: this.cx + rand(-10, 10), y: this.feet, vx: rand(-80, 80), vy: rand(60, 160), life: .35, size: 4, color: '#5ff3ff', glow: true });
        }
      }
    }
    if (!I.held('jump') || !ctl) this.glideArmed = false;
    if (ctl && I.held('jump') && this.vy < 0 && !this.onGround) this.vy += 0; // 가변 점프는 아래에서
    if (!I.held('jump') && this.vy < -300 && !this.onGround && !this.windLift) this.vy += 2600 * dt; // 짧게 누르면 낮게
    this.glide = !this.onGround && this.glideArmed && (this.vy > -60 || this.windLift) && !this.atk && !this.aim;

    // 바람(상승 기류)
    this.windLift = false;
    for (const wz of World.winds) {
      if (overlap(this, wz)) {
        if (this.glide) { this.vy -= wz.power * dt; this.vy = Math.max(this.vy, -(wz.max || 380)); this.windLift = true; }
        else if (wz.always) { this.vy -= wz.always * dt; this.vy = Math.max(this.vy, -160); this.windLift = true; }
      }
    }
    // 중력
    const grav = this.glide ? 560 : GRAV;
    this.vy += grav * dt;
    const maxFall = this.glide ? (Mods.has('gale') ? 56 : 96) : 950;
    if (this.vy > maxFall) this.vy = this.glide ? lerp(this.vy, maxFall, .25) : maxFall;
    if (this.glide) this.stat.glideT += dt;
    if (this.aim && this.vy > 60) this.vy = 60; // 공중 조준 중에는 천천히 떨어짐

    // 공격 (3콤보)
    if (ctl && I.hit('attack') && !this.aim && (!this.atk || this.atk.t > .16)) {
      const step = this.comboWin > 0 ? (this.comboStep % 3) + 1 : 1;
      const spd = Mods.has('twin') ? .67 : 1;
      this.atk = { step, t: 0, dur: (step === 3 ? .34 : .24) * spd, hit: new Set(), landed: false };
      this.comboStep = step; this.comboWin = .55; this.glide = false;
      if (this.onGround) this.vx = this.face * (step === 3 ? 260 : 120);
      sfx(step === 3 ? 'slash3' : 'slash');
    }
    if (this.atk) {
      const a = this.atk; a.t += dt; a.p = a.t / a.dur;
      if (a.t > a.dur * .2 && a.t < a.dur * .7) {
        const reach = (a.step === 3 ? 104 : 80) + (Mods.has('twin') ? 22 : 0);
        const box = { x: this.face > 0 ? this.cx : this.cx - reach, y: this.y - 6, w: reach, h: this.h + 6 };
        if (a.step === 3 && !a.blast && Mods.has('lboom')) { World.add(new PlayerBoomerang(this.cx + this.face * 30, this.y + 26, this.face)); sfx('slash'); }
        if (a.step === 3 && !a.blast && Mods.has('cannon')) { World.add(new FanBlast(this.cx + this.face * 56, this.y + 30, this.face)); sfx('cannon'); World.shake(7, .18); }
        if (a.step === 3 && !a.blast) { a.blast = true; sfx('shot'); for (let i = 0; i < 8; i++) Particles.add({ x: this.cx + this.face * 70, y: this.y + 30 + rand(-6, 6), vx: this.face * rand(200, 420), vy: rand(-60, 60), life: .25, size: 4, color: '#9ff', glow: true }); }
        for (const e of World.ents) {
          if (e.hittable && !e.dead && !a.hit.has(e) && overlap(box, e)) {
            a.hit.add(e); a.landed = true;
            e.hurt((a.step === 3 ? 2 : 1) * this.dmgMult(), this, { kb: a.step === 3 ? 380 : 140, combo: a.step });
            this.onHit(e, 'melee');
            World.hitstop = a.step === 3 ? .08 : .04;
            if (a.step === 3) { this.stat.combo3++; World.shake(6, .15); }
          }
        }
      }
      if (a.t >= a.dur) { this.atk = null; this.comboWin = .4; }
    }
    // 원거리 스킬 (관통탄)
    if (ctl && I.hit('skill') && this.skillCD <= 0 && !this.aim) {
      if (Mods.has('spread')) {
        this.skillCD = this.skillMax = .9 * this.cdMult(); this.shootT = .25; sfx('shot');
        for (const a of [-.16, -.05, .05, .16]) World.add(new PlayerPellet(this.cx + this.face * 40, this.y + 29, this.face, a));
      } else {
        this.aim = { t: 0, dur: Mods.has('eclipse') ? .28 : .55 }; this.atk = null; this.skillCD = 1; sfx('aim');
      }
    }
    if (this.aim) {
      const a = this.aim; a.t += dt;
      const mx = this.cx + this.face * 62, my = this.y + 17;
      if (Math.random() < .9) { const ang = rand(0, Math.PI * 2), r = rand(18, 34); Particles.add({ x: mx + Math.cos(ang) * r, y: my + Math.sin(ang) * r, vx: -Math.cos(ang) * r * 4, vy: -Math.sin(ang) * r * 4, life: .22, size: 3, color: '#9ff', glow: true }); }
      if (a.t >= a.dur) {
        this.aim = null; this.skillCD = this.skillMax = .9 * this.cdMult(); this.shootT = .3; UI.flash('#dffcff', .12); this.knock = .12;
        this.vx = -this.face * 230; sfx('snipe'); World.shake(5, .12);
        World.add(new PlayerShot(mx, my, this.face));
        for (let i = 0; i < 10; i++) Particles.add({ x: mx, y: my, vx: this.face * rand(80, 300), vy: rand(-80, 80), life: .25, size: 3, color: '#dff', glow: true });
      }
    }

    moveBody(this, dt, { dropThrough: this.dropT > 0 });
    if (this.onGround && Math.abs(this.vx) > 50) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = .26; sfx('step'); } }
    if (this.onGround && !this.wasGround && this.lastVy > 400) { sfx('land'); Particles.burst(this.cx, this.feet, 5, { color: '#bba', max: 80 }); }
    this.wasGround = this.onGround; this.lastVy = this.vy;
    // 화면 밖으로 떨어짐 방지
    if (this.y > World.lv.h + 200) { this.x = World.lastSafe.x; this.y = World.lastSafe.y - 80; this.vy = 0; }
    if (this.onGround) World.lastSafe = { x: this.x, y: this.y };
  }
  // 얇은 발판(one-way) 위에만 서 있는지 (단단한 바닥 위가 아니어야 한다)
  onOneway() {
    const f = this.y + this.h;
    for (const s of World.solids) if (this.x + this.w > s.x && this.x < s.x + s.w && Math.abs(f - s.y) < 3) return false;
    for (const s of World.oneway) if (this.x + this.w > s.x && this.x < s.x + s.w && Math.abs(f - s.y) < 3) return true;
    return false;
  }
  // 조준 취소 (대시 · 피격) → 짧은 쿨다운만 남김
  cancelAim() { if (this.aim) { this.aim = null; this.skillCD = this.skillMax = .25; } }
  // 원거리 공격 링: 집중 게이지(가득 차면 자동 발사) / 쿨타임 / 준비 완료
  drawSkillRing(c) {
    const x = this.cx, y = this.y + 30, r = 44, top = -Math.PI / 2;
    c.save(); c.lineCap = 'round';
    if (this.aim) {
      const k = clamp(this.aim.t / this.aim.dur, 0, 1);
      const rr = r + (1 - k) * 14;
      c.globalAlpha = .35; c.strokeStyle = '#0b2f36'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = .9; c.strokeStyle = k > .92 ? '#ffffff' : '#7ffcff'; c.shadowColor = '#5ff3ff'; c.shadowBlur = 12; c.lineWidth = 3.5;
      c.beginPath(); c.arc(x, y, rr, top, top + Math.PI * 2 * k); c.stroke();
      for (let i = 0; i < 4; i++) { const a = top + i * Math.PI / 2; c.beginPath(); c.moveTo(x + Math.cos(a) * (rr + 4), y + Math.sin(a) * (rr + 4)); c.lineTo(x + Math.cos(a) * (rr + 10), y + Math.sin(a) * (rr + 10)); c.stroke(); }
      c.shadowBlur = 0; c.font = font(11, true); c.textAlign = 'center'; c.fillStyle = '#dffcff';
      c.fillText(k > .92 ? 'MAX' : '집중', x, y - rr - 12);
    } else if (this.skillCD > 0) {
      const k = 1 - this.skillCD / this.skillMax;
      c.globalAlpha = .3; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = .75; c.strokeStyle = '#5ff3ff'; c.beginPath(); c.arc(x, y, r, top, top + Math.PI * 2 * k); c.stroke();
    } else if (this.readyT > 0) {
      const k = 1 - this.readyT / .35;
      c.globalAlpha = 1 - k; c.strokeStyle = '#bffcff'; c.lineWidth = 3; c.shadowColor = '#5ff3ff'; c.shadowBlur = 10;
      c.beginPath(); c.arc(x, y, r + k * 14, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }
  // 조준 레이저 사이트 + 조준선 위 적 표시
  drawSight(c, k) {
    const f = this.face, x0 = this.cx + f * 62, y0 = this.y + 17;
    let len = 900;
    for (const s of World.solids) if (y0 > s.y && y0 < s.y + s.h) { const d = f > 0 ? s.x - x0 : x0 - (s.x + s.w); if (d >= 0 && d < len) len = d; }
    const x1 = x0 + f * len;
    c.save();
    c.globalAlpha = .25 + .6 * k; c.strokeStyle = k > .8 ? '#ffffff' : '#7ffcff'; c.lineWidth = 1 + k;
    c.shadowColor = '#5ff3ff'; c.shadowBlur = 8; c.setLineDash([14, 6]); c.lineDashOffset = -G.t * 60;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.stroke(); c.setLineDash([]);
    for (const e of World.ents) {
      if (!e.hittable || e.dead || y0 < e.y || y0 > e.y + e.h) continue;
      const d = (e.cx - x0) * f; if (d < 0 || d > len) continue;
      const r = 22 - 8 * k;
      c.strokeStyle = '#ff5d6c'; c.shadowColor = '#ff5d6c'; c.lineWidth = 2; c.globalAlpha = .5 + .5 * k;
      c.beginPath(); c.arc(e.cx, y0, r, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(e.cx - r - 6, y0); c.lineTo(e.cx - r + 4, y0); c.moveTo(e.cx + r - 4, y0); c.lineTo(e.cx + r + 6, y0); c.moveTo(e.cx, y0 - r - 6); c.lineTo(e.cx, y0 - r + 4); c.stroke();
    }
    c.restore();
  }
  damage(dmg, from) {
    // 그림자 회피 모듈: 대시로 아슬아슬하게 피하면 적의 시간만 느려진다. 그동안 프로메는 제 속도 · 무적 · 피해 2배
    if (this.invT > 0 && this.dodgeWin > 0 && !this.dead && World.mode !== 'peace' && !(World.slowT > 0) && Mods.has('shadow')) {
      this.dodgeWin = 0; World.slowT = SHADOW_SLOW_SEC;
      this.invT = Math.max(this.invT, SHADOW_SLOW_SEC); this.boostT = Math.max(this.boostT, SHADOW_SLOW_SEC);
      sfx('blink'); UI.flash('#6a4dff', .25); UI.bubble(this, '그림자 회피!', 1);
    }
    if (this.invT > 0 || this.dead || this.hidden || World.mode === 'peace') return false;
    if (this.barrier) { // 부유석 방벽이 피해를 막음
      this.barrier = false; this.barrierT = 15; this.invT = .6; sfx('close'); World.shake(3, .1);
      for (let i = 0; i < 16; i++) { const a = rand(0, 6.28); Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, life: .4, size: 4, color: '#7fb8ff', glow: true }); }
      UI.bubble(this, '방벽!', .9); return false;
    }
    const grace = Mods.has('grace') ? 1.8 : .9;
    this.invT = grace; this.hurtT = Math.min(grace, 1.2); this.knock = .18;
    this.vx = (this.cx < (from?.cx ?? from?.x ?? this.cx) ? -1 : 1) * 320; this.vy = -360;
    this.atk = null; this.cancelAim(); this.glide = false; this.dashT = 0;
    sfx('hurt'); World.shake(5, .2); UI.flash('#ff3040', .25);
    if (Mods.has('honeyheal')) this.honeyT = 3;
    if (Mods.has('ltaunt') && World.mode !== 'tutorial') { this.boostT = 2.5; sfx('taunt'); UI.bubble(this, 'L을 돌려주마!', 1.4); }
    if (World.mode === 'battle') this.hp = Math.max(1, this.hp - dmg); // 사망 방지: 체력 1 아래로 내려가지 않음
    else if (World.mode === 'bossrush') { // 보스 도전에서는 쓰러질 수 있음
      this.hp = Math.max(G.hpFloor ? this.maxHp * .1 : 0, this.hp - dmg); // Shift+P 로 켠 경우에만 체력이 10% 밑으로 내려가지 않음
      if (this.hp <= 0 && !this.downed) { this.downed = true; this.ctrl = false; this.vx = 0; World.onPlayerDown && World.onPlayerDown(); }
    }
    if (World.boss && World.boss.onPlayerHurt) World.boss.onPlayerHurt(dmg, from); // 보스 피격 카운터 훅 (로나스 분노 게이지 등)
    return true;
  }
  draw(c) {
    if (this.hidden) return;
    if (this.downed) { drawProme(c, this.cx, this.feet, this.face, { t: this.t, downed: true }); return; }
    const st = { t: this.t, run: this.onGround ? clamp(Math.abs(this.vx) / 300, 0, 1) : 0, air: !this.onGround && !this.climb, vx: this.vx, vy: this.vy,
      glide: this.glide, atk: this.atk, shoot: this.shootT > 0, shootK: this.shootT / .3, aim: this.aim ? clamp(this.aim.t / this.aim.dur, 0, 1) : null, hurt: this.hurtT > 0, climb: !!this.climb, blink: this.blinkT < 0, boots: this.canDouble };
    // 그래픽 전용 상태 (art/prome.js): 대시 기울기 · 피격 경련 · 착지 스쿼시 · 저격 사격 여부
    st.dash = this.dashT > 0 ? clamp(this.dashT / .09, 0, 1) : 0;
    st.flinch = this.hurtT > 0 ? clamp((this.hurtT - (this.invT > 1.2 ? .9 : .6)) / .3, 0, 1) : 0;
    if (this.onGround && !this._wasG && (this._lastVy || 0) > 420) this._landT = .16;
    this._landT = Math.max(0, (this._landT || 0) - Math.max(0, this.t - (this._drawT ?? this.t))); this._drawT = this.t; this._wasG = this.onGround; this._lastVy = this.vy;
    st.land = this._landT / .16;
    st.sniper = this.shootT > 0 && !Mods.has('spread');
    st.crouch = this.crK;
    if (this.climb && !this.climbMoving) st.t = 0;
    if (this.onGround) drawShadow(c, this.cx, this.feet);
    if (this.aim) this.drawSight(c, st.aim);
    this.drawSkillRing(c);
    if (this.boostT > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 + Math.sin(this.t * 18) * .15;
      const g = c.createRadialGradient(this.cx, this.cy, 4, this.cx, this.cy, 56); g.addColorStop(0, 'rgba(255,217,61,.7)'); g.addColorStop(1, 'rgba(255,79,139,0)');
      c.fillStyle = g; c.beginPath(); c.arc(this.cx, this.cy, 56, 0, Math.PI * 2); c.fill(); c.restore();
      if (Mods.has('ltaunt')) { c.save(); c.fillStyle = '#ffd93d'; c.shadowColor = '#ffd93d'; c.shadowBlur = 12; const hx = this.cx + this.face * 4, hy = this.y + 2; c.fillRect(hx - 4, hy - 8, 3, 10); c.fillRect(hx - 4, hy, 8, 3); c.restore(); }
      c.save(); c.fillStyle = '#ffe08a'; c.font = font(12, true); c.textAlign = 'center'; c.fillText('피해 ×2', this.cx, this.y - 16); c.restore();
    }
    if (this.barrier) { c.save(); c.globalAlpha = .55 + Math.sin(this.t * 6) * .15; c.strokeStyle = '#7fb8ff'; c.fillStyle = 'rgba(127,184,255,.12)'; c.shadowColor = '#7fb8ff'; c.shadowBlur = 14; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + this.t; const px = this.cx + Math.cos(a) * 46, py = this.cy + Math.sin(a) * 46; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (this.surge > 0) { c.save(); c.fillStyle = '#ffd36a'; c.shadowColor = '#ffb43d'; c.shadowBlur = 8; c.font = font(12, true); c.textAlign = 'center'; c.fillText('위광 ' + '◆'.repeat(this.surge), this.cx, this.y - (this.boostT > 0 ? 30 : 16)); c.restore(); }
    if (this.dashT > 0) { c.globalAlpha = .35; drawProme(c, this.cx - this.face * 24, this.feet, this.face, st); c.globalAlpha = 1; }
    drawProme(c, this.cx, this.feet, this.face, st);
  }
}

class PlayerShot extends Entity {
  constructor(x, y, dir) { super(x - 14, y - 7, 28, 14); this.vx = dir * 1600; this.dir = dir; this.life = .6; this.hits = new Set(); this.x0 = x; }
  update(dt) {
    super.update(dt);
    this.x += this.vx * dt; this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const s of World.solids) if (overlap(this, s)) { this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#5ff3ff', glow: true }); }
    for (const e of World.ents) {
      if (e.hittable && !e.dead && !this.hits.has(e) && overlap(this, e)) {
        this.hits.add(e); e.hurt((Mods.has('eclipse') ? 2 : 1) * World.player.dmgMult(), this, { kb: 120, shot: true });
        World.player.onHit(e, 'shot');
        if (Mods.has('thunder')) World.add(new ThunderStrike(e));
        World.player.stat.pierce = Math.max(World.player.stat.pierce, this.hits.size);
        Particles.burst(e.cx, e.cy, 6, { color: '#9ff', glow: true });
      }
    }
    Particles.add({ x: this.cx - this.dir * 10, y: this.cy + rand(-3, 3), vx: -this.dir * 40, life: .2, size: 5, color: 'rgba(95,243,255,.7)' });
  }
  draw(c) {
    const tail = Math.min(160, Math.abs(this.cx - this.x0));
    c.save(); c.shadowColor = '#5ff3ff'; c.shadowBlur = 16;
    const g = c.createLinearGradient(this.cx - this.dir * tail, 0, this.cx, 0);
    g.addColorStop(0, 'rgba(95,243,255,0)'); g.addColorStop(1, 'rgba(200,255,255,.95)');
    c.strokeStyle = g; c.lineWidth = 4; c.beginPath(); c.moveTo(this.cx - this.dir * tail, this.cy); c.lineTo(this.cx, this.cy); c.stroke();
    c.fillStyle = '#ffffff'; ell(c, this.cx, this.cy, 11, 3.5); c.fill();
    c.restore();
  }
}

// 확산탄 (관통하지 않는 탄알)
class PlayerPellet extends Entity {
  constructor(x, y, dir, ang) { super(x - 5, y - 5, 10, 10); this.vx = Math.cos(ang) * 900 * dir; this.vy = Math.sin(ang) * 900; this.life = .42; }
  update(dt) {
    super.update(dt); this.x += this.vx * dt; this.y += this.vy * dt; this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const s of World.solids) if (overlap(this, s)) this.dead = true;
    for (const e of World.ents) if (!this.dead && e.hittable && !e.dead && overlap(this, e)) { e.hurt(1 * World.player.dmgMult(), this, { kb: 90, shot: true }); World.player.onHit(e, 'pellet'); this.dead = true; Particles.burst(this.cx, this.cy, 5, { color: '#ffd27a', glow: true }); }
  }
  draw(c) { c.save(); c.shadowColor = '#ffd27a'; c.shadowBlur = 10; c.fillStyle = '#fff3c4'; ell(c, this.cx, this.cy, 6, 3, Math.atan2(this.vy, this.vx)); c.fill(); c.restore(); }
}

const GY_DEFAULT = () => (World.lv && World.lv.ground) || 600;

// 판도라 캐논: 부채꼴 에너지 포 (드론 레이저와 같은 붉은 계열)
class FanBlast extends Entity {
  constructor(x, y, dir) { super(x, y, 1, 1); this.ox = x; this.oy = y; this.dir = dir; this.life = .3; this.R = 70; this.half = .5; this.hits = new Set(); this.z = 6; }
  update(dt) {
    super.update(dt);
    const k = easeOut(clamp(this.t / .2, 0, 1)), r = this.R * k;
    for (const e of World.ents) {
      if (!e.hittable || e.dead || this.hits.has(e)) continue;
      const dx = e.cx - this.ox, dy = e.cy - this.oy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx * this.dir);
      if (d < r + e.w / 2 && (Math.abs(a) < this.half + .25 || d < 40) && dx * this.dir > -20) { this.hits.add(e); e.hurt(2 * World.player.dmgMult(), { cx: this.ox }, { kb: 260 }); }
    }
    if (this.t < .15) for (let i = 0; i < 2; i++) { const a = rand(-this.half, this.half), sp = rand(160, 320); Particles.add({ x: this.ox, y: this.oy, vx: Math.cos(a) * sp * this.dir, vy: Math.sin(a) * sp, life: .22, size: 3, color: '#ff7a86', glow: true, drag: 4 }); }
    if (this.t >= this.life) this.dead = true;
  }
  draw(c) {
    const k = easeOut(clamp(this.t / .2, 0, 1)), fade = 1 - clamp((this.t - .14) / (this.life - .14), 0, 1), r = this.R * k;
    if (r < 2) return;
    c.save(); c.translate(this.ox, this.oy); c.scale(this.dir, 1); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(255,240,240,${.9 * fade})`); g.addColorStop(.35, `rgba(255,61,79,${.7 * fade})`); g.addColorStop(1, 'rgba(255,61,79,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -this.half, this.half); c.closePath(); c.fill();
    c.strokeStyle = `rgba(255,140,150,${fade})`; c.lineWidth = 2.5; c.shadowColor = '#ff3d4f'; c.shadowBlur = 14;
    c.beginPath(); c.arc(0, 0, r, -this.half, this.half); c.stroke();
    c.lineWidth = 1.5; c.globalAlpha = fade * .8;
    for (const a of [-.3, -.1, .1, .3]) { c.beginPath(); c.moveTo(Math.cos(a) * r * .3, Math.sin(a) * r * .3); c.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); c.stroke(); }
    c.restore();
  }
}

// 폭렬 탄두: 저격탄 적중 지점의 폭발 (주변 적 피해)
class Blast extends Entity {
  constructor(x, y, primary) { super(x, y, 1, 1); this.px = x; this.py = y; this.primary = primary; this.R = 110; this.done = false; this.z = 7; sfx('boom'); World.shake(5, .12); }
  update(dt) {
    super.update(dt);
    if (!this.done) {
      this.done = true;
      for (const e of World.ents) {
        if (e === this.primary || !e.hittable || e.dead) continue;
        if (Math.hypot(e.cx - this.px, e.cy - this.py) < this.R + e.w / 2) e.hurt(2 * World.player.dmgMult(), { cx: this.px }, { kb: 200 });
      }
      Particles.burst(this.px, this.py, 22, { color: '#ffb43d', glow: true, max: 380 });
    }
    if (this.t > .3) this.dead = true;
  }
  draw(c) {
    const k = easeOut(clamp(this.t / .22, 0, 1)), a = 1 - this.t / .3;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(this.px, this.py, 0, this.px, this.py, this.R * k);
    g.addColorStop(0, `rgba(255,240,200,${.9 * a})`); g.addColorStop(.5, `rgba(255,140,50,${.6 * a})`); g.addColorStop(1, 'rgba(255,80,30,0)');
    c.fillStyle = g; c.beginPath(); c.arc(this.px, this.py, this.R * k, 0, Math.PI * 2); c.fill();
    c.strokeStyle = `rgba(255,200,120,${a})`; c.lineWidth = 3; c.beginPath(); c.arc(this.px, this.py, this.R * k, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// L 부메랑: 앞으로 날아갔다가 돌아오며 지나는 적을 때림
class PlayerBoomerang extends Entity {
  constructor(x, y, dir) { super(x - 18, y - 18, 36, 36); this.dir = dir; this.vx = dir * 820; this.ret = false; this.hits = new Set(); this.z = 6; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    if (!this.ret) { this.vx -= this.dir * 1500 * dt; if (Math.sign(this.vx) !== this.dir) { this.ret = true; this.hits = new Set(); } }
    else { const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy) || 1; this.vx = dx / d * 900; this.vy = dy / d * 900; if (d < 34) this.dead = true; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.t > 3) this.dead = true;
    for (const e of World.ents) if (e.hittable && !e.dead && !this.hits.has(e) && overlap(this, e)) { this.hits.add(e); e.hurt(1 * p.dmgMult(), this, { kb: 120 }); p.onHit(e, 'boom'); }
  }
  draw(c) {
    c.save(); c.translate(this.cx, this.cy); c.rotate(this.t * 18); c.fillStyle = '#ffd93d'; c.shadowColor = '#ffd93d'; c.shadowBlur = 14;
    c.fillRect(-12, -18, 9, 36); c.fillRect(-12, 10, 26, 8); c.restore();
  }
}

// 심판의 번개: 저격탄이 맞힌 적 위로 낙뢰
class ThunderStrike extends Entity {
  constructor(e) { super(e.cx, e.y, 1, 1); this.e = e; this.done = false; this.z = 7; }
  update(dt) {
    super.update(dt);
    if (!this.done && this.t > .12) { this.done = true; sfx('snipe'); World.shake(4, .1); if (!this.e.dead && this.e.hittable) this.e.hurt(2 * World.player.dmgMult(), { cx: this.e.cx }, {}); Particles.burst(this.e.cx, this.e.feet - 4, 14, { color: '#9fd4ff', glow: true, max: 260 }); }
    if (this.t > .35) this.dead = true;
  }
  draw(c) {
    const x = this.e.cx, y1 = this.e.feet, a = this.t < .12 ? .4 : 1 - (this.t - .12) / .23;
    c.save(); c.globalAlpha = clamp(a, 0, 1); c.strokeStyle = '#dff1ff'; c.shadowColor = '#7fb8ff'; c.shadowBlur = 18; c.lineWidth = this.t < .12 ? 1 : 4;
    c.beginPath(); let px = x, py = y1 - 520; c.moveTo(px, py);
    for (let i = 1; i <= 8; i++) { px = x + (i < 8 ? Math.sin(i * 7.3 + this.e.t) * 18 : 0); py = y1 - 520 + i * 65; c.lineTo(px, py); }
    c.stroke(); c.restore();
  }
}

// 프로메의 공격은 그림자 회피 슬로 중에도 느려지지 않는다
for (const C of [PlayerShot, PlayerPellet, FanBlast, Blast, PlayerBoomerang, ThunderStrike]) C.prototype.ally = true;

// ----- 테우스 -----
class Teus extends Entity {
  constructor(x, y) { super(x, y, 20, 20); this.mode = 'follow'; this.target = null; this.red = false; this.light = 0; this.dizzy = false; this.hidden = false; }
  bubblePos() { return { x: this.x, y: this.y - 30 }; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    let tx, ty;
    if (this.mode === 'follow' && p) { tx = p.cx - p.face * 46; ty = p.y - 22; }
    else if (this.target) { tx = this.target.x; ty = this.target.y; }
    else { tx = this.x; ty = this.y; }
    ty += Math.sin(this.t * 2.4) * 6;
    const k = 1 - Math.pow(this.mode === 'follow' ? .02 : .05, dt);
    this.x = lerp(this.x, tx, k); this.y = lerp(this.y, ty, k);
    if (p && this.mode === 'follow') this.face = p.cx > this.x ? 1 : -1;
    else if (this.target && Math.abs(tx - this.x) > 4) this.face = tx > this.x ? 1 : -1;
    // 테우스 포탑 모듈
    this.beamT = Math.max(0, (this.beamT || 0) - dt);
    if (Mods.has('turret') && (World.mode === 'battle' || World.mode === 'bossrush') && !UI.busy() && p && !p.downed) {
      this.turretT = (this.turretT ?? 1.8) - dt;
      if (this.turretT <= 0) {
        let best = null, bd = 520;
        for (const e of World.ents) { if (!e.hittable || e.dead || e.hp <= 0 || (e.active === false && e.showBar !== undefined)) continue; const d = Math.hypot(e.cx - this.x, e.cy - this.y); if (d < bd) { bd = d; best = e; } }
        if (best) { this.turretT = 1.8; this.beam = { x: best.cx, y: best.cy }; this.beamT = .15; this.face = best.cx > this.x ? 1 : -1; best.hurt(1, this, {}); sfx('beep'); }
        else this.turretT = .3;
      }
    }
  }
  goTo(x, y) { this.mode = 'goto'; this.target = { x, y }; return until(() => Math.hypot(this.x - x, this.y - y) < 12); }
  follow() { this.mode = 'follow'; this.target = null; }
  draw(c) {
    if (this.hidden) return;
    if (this.light > 0) {
      // 손전등 (자동차 전조등처럼)
      c.save(); c.globalCompositeOperation = 'lighter';
      const len = 420 * this.light, f = this.face;
      const g = c.createRadialGradient(this.x, this.y, 0, this.x, this.y, len);
      g.addColorStop(0, 'rgba(255,245,200,.35)'); g.addColorStop(1, 'rgba(255,245,200,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(this.x + f * 8, this.y);
      c.lineTo(this.x + f * len, this.y - 130 * this.light); c.lineTo(this.x + f * len, this.y + 170 * this.light); c.closePath(); c.fill();
      c.restore();
    }
    drawTeus(c, this.x, this.y, this.t, { face: this.face, red: this.red || UI.teusRed, dizzy: this.dizzy });
    if (this.beamT > 0 && this.beam) {
      c.save(); c.globalAlpha = this.beamT / .15; c.strokeStyle = '#5ff3ff'; c.shadowColor = '#5ff3ff'; c.shadowBlur = 14; c.lineWidth = 3;
      c.beginPath(); c.moveTo(this.x + this.face * 8, this.y); c.lineTo(this.beam.x, this.beam.y); c.stroke(); c.restore();
    }
  }
}

// ----- NPC -----
class NPC extends Entity {
  constructor(who, x, feetY, face = 1, extra = {}) { super(x - 12, feetY - 60, 24, 60); this.who = who; this.face = face; this.extra = extra; this.look = { ...NPC_LOOK[who], ...extra }; }
  bubblePos() { return { x: this.cx, y: this.y - (this.look.sit ? 10 : 20) }; }
  // 대화: npc.talk = [[[화자, 대사], ...], ...] (여러 번 말을 걸면 다음 대화가 나오고, 끝까지 가면 처음부터 반복)
  update(dt) {
    super.update(dt);
    const p = World.player;
    this.near = !!(this.talk && !this.hidden && !this.talking && p && p.ctrl && !UI.busy() && Math.abs(p.cx - this.cx) < 90 && Math.abs(p.feet - this.feet) < 80);
    if (this.near && Input.hit('interact')) { for (const k of KEYMAP.interact) Input.pressed[k] = false; this.startTalk(); }
  }
  startTalk() {
    const p = World.player, key = 'talk_' + this.who;
    const n = G.flags[key] = (G.flags[key] || 0) + 1;
    const round = this.talk[(n - 1) % this.talk.length], baseFace = this.face;
    this.talking = true; p.ctrl = false; p.vx = 0; p.atk = null; p.face = this.cx > p.cx ? 1 : -1; this.face = -p.face; sfx('confirm');
    Script.run(async () => {
      for (const [who, text] of round) await UI.say(who, text);
      p.ctrl = true; this.talking = false; this.face = baseFace;
    });
  }
  draw(c) {
    if (this.hidden) return;
    drawShadow(c, this.cx, this.feet);
    drawChibi(c, this.cx, this.feet, this.face, this.look, this.t + this.x);
    if (this.near) {
      const y = this.feet - 104 + Math.sin(this.t * 5) * 2;
      drawKey(c, this.cx - 28, y, 'F', 30);
      c.fillStyle = '#e8fdff'; c.font = font(13, true); c.fillText('대화', this.cx + 8, y + 19);
    }
  }
}

// ----- 적 공통 -----
class Enemy extends Entity {
  constructor(x, y, w, h, hp) { super(x, y, w, h); this.hp = hp; this.maxHp = hp; this.hittable = true; this.team = 'enemy'; }
  hurt(dmg, src, o = {}) {
    if (this.dead || this.invul) return;
    this.hp -= dmg; this.flashT = .12;
    sfx('hit'); Particles.burst(this.cx, this.cy, 8, { color: '#fff', max: 220 });
    if (o.kb && !this.heavy) { this.vx = (src.cx < this.cx ? 1 : -1) * o.kb; this.vy = -140; this.stun = .25; }
    this.onHurt && this.onHurt(dmg, src, o);
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; sfx('boom'); World.shake(5, .2);
    Particles.burst(this.cx, this.cy, 24, { color: '#ffd27a', max: 340, glow: true });
    Particles.burst(this.cx, this.cy, 12, { color: '#8a93a3', max: 200, g: 600, size: 6 });
    this.onDie && this.onDie();
    const p = World.player;
    if (Mods.has('regen') && (World.mode === 'battle' || World.mode === 'bossrush') && p && p.hp < p.maxHp && !p.downed) {
      p.hp++; for (let i = 0; i < 10; i++) Particles.add({ x: p.cx + rand(-14, 14), y: p.cy + rand(-20, 20), vy: -rand(40, 100), life: .7, size: 4, color: '#6dff9a', glow: true });
    }
  }
  touchPlayer(dmg = 1) {
    const p = World.player;
    if (p && overlap(this, p)) p.damage(dmg, this);
  }
}

// 훈련용 에너미 (홀로그램)
class Dummy extends Enemy {
  constructor(x, feetY, hp = 999) { super(x - 20, feetY - 66, 40, 66, hp); this.heavy = hp > 100; this.spawnT = 0; }
  update(dt) {
    super.update(dt); this.spawnT = Math.min(1, this.spawnT + dt * 2);
    if (!this.heavy) { this.vy += GRAV * dt; this.vx *= .9; moveBody(this, dt); }
    if (this.heavy && this.hp < 900) this.hp = 999;
  }
  draw(c) {
    c.save();
    c.beginPath(); c.rect(this.x - 40, this.feet - 90 * this.spawnT, this.w + 80, 100); c.clip();
    drawPandora(c, this.cx, this.feet, -1, { t: this.t, holo: true, flash: this.flashT > 0 });
    c.restore();
    if (this.spawnT < 1) { c.fillStyle = 'rgba(95,243,255,.6)'; c.fillRect(this.x - 10, this.feet - 90 * this.spawnT, this.w + 20, 2); }
  }
}

// 판도라 순찰형
class Patrol extends Enemy {
  constructor(x, feetY, o = {}) { super(x - 20, feetY - 66, 40, 66, o.hp || (o.elite ? 12 : 5)); this.elite = !!o.elite; this.dir = -1; this.state = 'walk'; this.st = 0; this.speed = o.speed || (this.elite ? 95 : 80); this.atkT = 0; this.stun = 0; this.range = o.range || 220; this.home = x; this.aggro = o.aggro || 420; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    this.stun = Math.max(0, this.stun - dt);
    this.st += dt;
    if (this.stun > 0) { this.vx *= .9; }
    else if (this.state === 'walk') {
      const d = p ? p.cx - this.cx : 0;
      if (p && Math.abs(d) < this.aggro && Math.abs(p.cy - this.cy) < 140 && World.mode !== 'peace') {
        this.dir = sign(d); this.vx = this.dir * this.speed * 1.4;
        if (Math.abs(d) < 70) { this.state = 'wind'; this.st = 0; this.vx = 0; sfx('warn'); }
      } else {
        this.vx = this.dir * this.speed;
        if (this.cx > this.home + this.range) this.dir = -1;
        if (this.cx < this.home - this.range) this.dir = 1;
        if (this.hitWall) this.dir *= -1;
      }
      this.face = this.dir;
    } else if (this.state === 'wind') {
      this.vx = 0; if (this.st > .5) { this.state = 'slash'; this.st = 0; this.vx = this.face * 260; }
    } else if (this.state === 'slash') {
      this.vx *= .9;
      const box = { x: this.face > 0 ? this.cx : this.cx - 70, y: this.y + 10, w: 70, h: 40 };
      if (this.st > .05 && this.st < .2 && p && overlap(box, p)) p.damage(1, this);
      if (this.st > .55) { this.state = 'walk'; this.st = 0; }
    }
    this.hitWall = false;
    this.vy += GRAV * dt; moveBody(this, dt);
    if (this.state !== 'slash') this.touchPlayer(1);
  }
  draw(c) {
    drawShadow(c, this.cx, this.feet, 22);
    if (this.elite) { c.save(); c.translate(this.cx, this.feet); c.scale(1.25, 1.25); c.translate(-this.cx, -this.feet); }
    const body = c => drawPandora(c, this.cx, this.feet, this.face, { t: this.t, walk: Math.abs(this.vx) > 10, charge: this.state === 'wind', atk: this.state === 'slash' ? clamp(this.st * 5, 0, 1) : 0, flash: this.flashT > 0, barrier: true });
    if (this.elite) { drawFiltered(c, 'hue-rotate(160deg) saturate(1.6)', this.cx - 110, this.feet - 150, 220, 180, body); c.restore(); } else body(c);
    if (this.state === 'wind') { c.fillStyle = '#ff3d4f'; c.font = font(22, true); c.fillText('!', this.cx - 4, this.y - 14); }
  }
}

// 판도라 정찰 드론
class Drone extends Enemy {
  constructor(x, y, o = {}) { super(x - 18, y - 12, 36, 24, o.hp || 3); this.baseY = y; this.home = x; this.fireT = rand(1.2, 2.2); this.heavy = true; this.range = o.range || 160; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    this.x = this.home - this.w / 2 + Math.sin(this.t * .8) * this.range;
    this.y = this.baseY - this.h / 2 + Math.sin(this.t * 2.2) * 14;
    if (p) this.face = p.cx > this.cx ? 1 : -1;
    if (World.mode === 'peace') return;
    this.fireT -= dt;
    if (this.fireT < .5) this.charge = true;
    if (this.fireT <= 0 && p && Math.abs(p.cx - this.cx) < 700) {
      this.fireT = rand(2.2, 3); this.charge = false;
      const a = Math.atan2(p.cy - this.cy, p.cx - this.cx);
      World.add(new Bullet(this.cx, this.cy, Math.cos(a) * 260, Math.sin(a) * 260));
      sfx('beep');
    }
  }
  draw(c) { drawDrone(c, this.cx, this.cy, this.face, { t: this.t, charge: this.charge, flash: this.flashT > 0 }); }
}

// 적 투사체
class Bullet extends Entity {
  constructor(x, y, vx, vy, o = {}) { super(x - (o.r || 8), y - (o.r || 8), (o.r || 8) * 2, (o.r || 8) * 2); this.vx = vx; this.vy = vy; this.life = o.life || 4; this.color = o.color || '#ff3d4f'; this.dmg = o.dmg || 1; this.g = o.g || 0; this.draw2 = o.draw; }
  update(dt) {
    super.update(dt); this.vy += this.g * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const s of World.solids) if (overlap(this, s)) { this.dead = true; Particles.burst(this.cx, this.cy, 6, { color: this.color }); }
    const p = World.player;
    if (p && !this.dead && overlap(this, p)) { if (p.damage(this.dmg, this)) this.dead = true; }
  }
  draw(c) {
    if (this.draw2) return this.draw2(c, this);
    c.save(); c.shadowColor = this.color; c.shadowBlur = 14; c.fillStyle = this.color;
    ell(c, this.cx, this.cy, this.w / 2, this.h / 2); c.fill();
    c.fillStyle = '#fff'; ell(c, this.cx, this.cy, this.w / 5, this.h / 5); c.fill(); c.restore();
  }
}

// 상호작용 가능한 오브젝트 (상자 · 패스키 등)
class Pickup extends Entity {
  constructor(x, y, kind, o = {}) { super(x - 20, y - 20, 40, 40); this.kind = kind; this.o = o; this.taken = false; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    if (this.kind === 'module' && !this.taken) {
      if (this.t < .6) { this.vy += 900 * dt; this.y += this.vy * dt; if (this.y + this.h > GY_DEFAULT()) { this.y = GY_DEFAULT() - this.h; this.vy = 0; } }
      else { this.x = lerp(this.x, p.cx - this.w / 2, 1 - Math.pow(.002, dt)); this.y = lerp(this.y, p.cy - this.h / 2, 1 - Math.pow(.002, dt)); }
    }
    if (!this.taken && p && overlap(this, p) && (this.o.auto || Input.hit('interact'))) { this.taken = true; for (const k of KEYMAP.interact) Input.pressed[k] = false; this.o.onTake && this.o.onTake(this); }
  }
  draw(c) {
    if (this.kind === 'passkey' && !this.taken) drawPasskey(c, this.cx, this.cy, this.t);
    if (this.kind === 'module' && !this.taken) { const g = c.createRadialGradient(this.cx, this.cy, 0, this.cx, this.cy, 34); const mc = { red: '255,93,108', green: '109,255,154', blue: '90,168,255' }[MODULES[this.o.id].slot]; g.addColorStop(0, `rgba(${mc},.5)`); g.addColorStop(1, `rgba(${mc},0)`); c.fillStyle = g; c.fillRect(this.cx - 34, this.cy - 34, 68, 68); drawModIcon(c, this.cx, this.cy, this.o.id, 14); }
    if (this.kind === 'box') {
      drawModuleBox(c, this.cx, this.feet + 20, this.t, this.taken);
      const p = World.player;
      if (!this.taken && p && Math.abs(p.cx - this.cx) < 90) drawKey(c, this.cx - 15, this.y - 70, 'F', 30, false);
    }
  }
}

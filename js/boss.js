'use strict';
// ===== 보스: 데미우르고스 헬테 (이도류 + 블링크 + 고속 대시) =====
class Helte extends Enemy {
  constructor(x, feetY) {
    super(x - 17, feetY - 76, 34, 76, 100);
    this.title = '데미우르고스 헬테';
    this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
    this.z = 1; this.heavy = true;
    this.groundY = feetY;
    this.state = 'idle'; this.st = 0;
    this.history = []; this.after = []; this.afterT = 0;
    this.alpha = 1; this.swing = undefined; this.glow = false; this.dashing = false; this.running = false;
    this.hitDone = false; this.hitsOutside = 0; this.lowHpSaid = false;
    this.tele = null; // {type:'line'|'mark', ...}
    this.gapDur = .8;
  }
  bubblePos() { return { x: this.cx, y: this.y - 30 }; }
  get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
  get sp() { return this.phase2 ? 1.2 : 1; }

  setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
  facePlayer() { const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1; }

  // --- 다음 공격 고르기 (가중치 랜덤, 같은 공격 3연속 금지) ---
  pickAttack() {
    const opts = [['slash', 4], ['dash', 3], ['blink', 3]];
    if (this.phase2) opts.push(['blink3', 2.5], ['dashWave', 2.5]);
    const h = this.history;
    const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
    const pool = opts.filter(o => o[0] !== banned);
    let r = rand(0, pool.reduce((s, o) => s + o[1], 0));
    let pick = pool[0][0];
    for (const [n, w] of pool) { if ((r -= w) <= 0) { pick = n; break; } }
    h.push(pick); if (h.length > 4) h.shift();
    return pick;
  }
  startAttack(name) {
    this.cur = name;
    if (name === 'slash') this.setState('approach');
    else if (name === 'dash' || name === 'dashWave') this.setState('dashOut');
    else if (name === 'blink') { this.blinkLeft = 1; this.setState('blinkOut'); }
    else if (name === 'blink3') { this.blinkLeft = 3; this.setState('blinkOut'); }
  }
  toGap() {
    this.setState('gap');
    this.gapDur = this.phase2 ? rand(.35, .6) : rand(.5, .9);
    this.strafe = Math.random() < .5 ? -1 : 1;
  }
  recover(d) { this.setState('recover'); this.recDur = d; this.glow = false; this.swing = undefined; this.dashing = false; this.running = false; this.tele = null; this.alpha = 1; }

  // 앞쪽 공격 판정
  frontBox(w = 90, h = 60) { return { x: this.face > 0 ? this.cx : this.cx - w, y: this.feet - 70, w, h }; }
  tryHit(box, dmg) {
    const p = World.player;
    if (!this.hitDone && p && overlap(box, p)) { if (p.damage(dmg, this)) this.hitDone = true; }
  }
  // 순간이동
  teleport(cx, feetY) {
    const a = this.arena;
    this.x = clamp(cx, a.x0 + this.w / 2, a.x1 - this.w / 2) - this.w / 2;
    this.y = feetY - this.h;
    Particles.burst(this.cx, this.cy, 14, { color: '#7dffa8', glow: true, max: 220 });
    sfx('blink');
  }
  pushAfter() { this.after.push({ x: this.cx, feet: this.feet, face: this.face, a: .5, dash: this.dashing, swing: this.swing }); if (this.after.length > 14) this.after.shift(); }

  onHurt(dmg) {
    if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0) {
      this.phase2 = true;
      UI.flash('#9dffb8', .35); sfx('blink'); World.shake(6, .3);
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, life: .6, size: 5, color: '#7dffa8', glow: true }); }
      UI.bubble(this, '…제법이구나, 프로메.', 2.5);
    }
    if (!this.lowHpSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowHpSaid = true; UI.bubble(this, '(숨을 몰아쉬며) ...정말 안 봐줄 생각이구나.', 3); }
    if (this.state !== 'recover') {
      this.hitsOutside++;
      if (this.hitsOutside >= 6 && (this.state === 'gap' || this.state === 'approach')) { this.hitsOutside = 0; this.setState('evade'); }
    } else this.hitsOutside = 0;
  }
  die() {
    this.hp = 0; this.down = true; this.active = false;
    this.recover(0); this.state = 'down';
    this.flashT = .4; UI.flash('#ffffff', .6);
    World.shake(10, .4); World.hitstop = .3; sfx('boom');
    Particles.burst(this.cx, this.cy, 30, { color: '#7dffa8', glow: true, max: 360 });
  }

  update(dt) {
    Entity.prototype.update.call(this, dt);
    const p = World.player, a = this.arena, sp = this.sp;
    this.invul = !this.active || this.down || this.alpha < .3;
    this.st += dt;
    // 잔상 갱신
    for (const f of this.after) f.a -= dt * 1.6;
    this.after = this.after.filter(f => f.a > 0);
    if (this.dashing || this.state === 'blinkDrop') { this.afterT -= dt; if (this.afterT <= 0) { this.afterT = .03; this.pushAfter(); } }

    let grav = true;
    switch (this.state) {
      case 'idle': case 'down':
        this.vx = 0; if (this.state === 'idle') this.facePlayer();
        if (this.active && this.state === 'idle') this.toGap();
        break;
      case 'gap': {
        this.facePlayer();
        const d = p ? Math.abs(p.cx - this.cx) : 300;
        let dir = this.strafe;
        if (d < 120) dir = -this.face; else if (d > 420) dir = this.face;
        this.vx = dir * 120 * sp; this.running = true;
        if (this.x < a.x0 + 20 || this.x + this.w > a.x1 - 20) this.strafe *= -1;
        if (this.st >= this.gapDur) { this.running = false; this.startAttack(this.pickAttack()); }
        break;
      }
      case 'evade': // 연타당하면 블링크로 거리 벌리기
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          const side = p && p.cx < (a.x0 + a.x1) / 2 ? 1 : -1;
          this.teleport(side > 0 ? a.x1 - 120 : a.x0 + 120, this.groundY); this.alpha = 1; this.toGap();
        }
        break;
      // --- a) 쌍검 연격 ---
      case 'approach': {
        this.facePlayer(); this.running = true;
        const d = p ? Math.abs(p.cx - this.cx) : 0;
        this.vx = this.face * 300 * sp;
        if (d < 90 || this.st > 1.5) { this.running = false; this.vx = 0; this.setState('slashWind'); sfx('warn'); }
        break;
      }
      case 'slashWind':
        this.vx = 0; this.glow = true; this.swing = 0; this.facePlayer();
        if (this.st >= Math.max(.4, .45 / sp)) { this.setState('slash'); this.slashN = 0; this.vx = this.face * 240; sfx('slash'); }
        break;
      case 'slash': {
        const dur = .2 / sp;
        this.swing = clamp(this.st / (dur * .7), 0, 1);
        this.vx *= .88;
        if (this.st > dur * .2 && this.st < dur * .75) this.tryHit(this.frontBox(), 2);
        if (this.st >= dur) {
          this.slashN++;
          if (this.slashN < 2) { this.st = 0; this.hitDone = false; this.vx = this.face * 240; sfx('slash3'); }
          else this.recover(.9);
        }
        break;
      }
      // --- b) 고속 대시 ---
      case 'dashOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          // 플레이어를 사이에 두도록 먼 쪽 끝으로 이동
          const toRight = p ? p.cx < (a.x0 + a.x1) / 2 : true;
          this.teleport(toRight ? a.x1 - 30 : a.x0 + 30, this.groundY);
          this.dashDir = toRight ? -1 : 1; this.face = this.dashDir; this.alpha = 1;
          this.setState('dashTele'); sfx('warn');
          this.tele = { type: 'line', y: this.groundY - 30, x0: a.x0, x1: a.x1 };
        }
        break;
      case 'dashTele':
        this.vx = 0; this.glow = true; this.face = this.dashDir;
        if (this.st >= Math.max(.45, .6 / sp)) { this.tele = null; this.setState('dash'); this.dashing = true; sfx('dash'); }
        break;
      case 'dash':
        grav = false; this.vy = 0; this.y = this.groundY - this.h;
        this.vx = this.dashDir * 1400 * sp;
        this.tryHit(this, 2);
        if (Math.random() < .9) Particles.add({ x: this.cx - this.dashDir * 20, y: this.feet - rand(10, 60), vx: -this.dashDir * 80, life: .3, size: 4, color: 'rgba(125,255,168,.8)' });
        if ((this.dashDir > 0 && this.x + this.w >= a.x1 - 10) || (this.dashDir < 0 && this.x <= a.x0 + 10)) {
          this.x = this.dashDir > 0 ? a.x1 - 10 - this.w : a.x0 + 10;
          this.vx = 0; this.dashing = false; this.glow = false;
          if (this.cur === 'dashWave') { this.setState('wave'); this.waveN = 0; this.facePlayer(); }
          else this.recover(1.1);
        }
        break;
      // --- d) 칼바람 (대시 후 검기 2발) ---
      case 'wave':
        this.vx = 0; this.facePlayer(); this.glow = true;
        this.swing = clamp((this.st % .35) / .2, 0, 1);
        if (this.st >= .3 + this.waveN * .35 && this.waveN < 2) {
          const low = (this.waveN + (this.waveHigh ? 1 : 0)) % 2 === 0;
          const y = low ? this.groundY - 24 : this.groundY - 80;
          World.add(new Bullet(this.cx + this.face * 30, y, this.face * 520, 0, { color: '#7dffa8', r: 12, dmg: 1, life: 3, draw: drawWave }));
          sfx('slash3'); this.waveN++;
        }
        if (this.waveN >= 2 && this.st >= 1.1) { this.waveHigh = !this.waveHigh; this.recover(1.0); }
        break;
      // --- c) 블링크 습격 / 3연속 ---
      case 'blinkOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) { this.setState('blinkMark'); this.markX = p ? p.cx : this.cx; sfx('warn'); }
        break;
      case 'blinkMark': {
        this.alpha = 0; this.vx = 0;
        const tel = (this.blinkLeft > 1 || this.cur === 'blink3') ? .45 : .55;
        if (p && this.st < tel * .4) this.markX = lerp(this.markX, p.cx, .2); // 앞부분만 추적, 이후 고정
        this.markX = clamp(this.markX, a.x0 + 20, a.x1 - 20);
        this.tele = { type: 'mark', x: this.markX, y: this.groundY };
        if (this.st >= Math.max(.4, tel / sp)) {
          this.tele = null;
          this.teleport(this.markX, this.groundY - 260); this.alpha = 1;
          this.setState('blinkDrop'); this.vy = 0;
        }
        break;
      }
      case 'blinkDrop':
        grav = false; this.vx = 0; this.vy = 1500 * sp; this.swing = 1;
        this.tryHit(this, 2);
        moveBody(this, dt);
        if (this.onGround || this.feet >= this.groundY) {
          this.y = this.groundY - this.h; this.vy = 0;
          World.shake(7, .2); sfx('boom');
          for (let i = 0; i < 16; i++) { const s = i < 8 ? -1 : 1; Particles.add({ x: this.cx, y: this.feet - 4, vx: s * rand(150, 380), vy: rand(-80, -10), g: 400, life: .45, size: 5, color: '#7dffa8', glow: true }); }
          this.setState('slam');
        }
        break;
      case 'slam':
        this.vx = 0;
        if (this.st < .12) this.tryHit({ x: this.cx - 75, y: this.feet - 40, w: 150, h: 40 }, 2);
        if (this.st >= .15) {
          this.blinkLeft--;
          if (this.blinkLeft > 0) { this.swing = undefined; this.setState('blinkGap'); }
          else this.recover(this.cur === 'blink3' ? 1.2 : 1.0);
        }
        break;
      case 'blinkGap':
        this.vx = 0; if (this.st >= .25) this.setState('blinkOut');
        break;
      case 'recover':
        this.vx *= .85; this.glow = false; this.swing = undefined; this.alpha = 1;
        if (this.st >= this.recDur) { this.hitsOutside = 0; this.toGap(); }
        break;
    }
    if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }
    else if (this.state === 'dash') { this.x += this.vx * dt; }
    if (this.state !== 'dash' && this.state !== 'blinkDrop' && this.state !== 'blinkMark' && this.state !== 'blinkOut' && this.state !== 'dashOut' && this.state !== 'evade') {
      if (this.x < a.x0) this.x = a.x0; if (this.x + this.w > a.x1) this.x = a.x1 - this.w;
    }
  }

  draw(c) {
    // 텔레그래프
    const tl = this.tele;
    if (tl && tl.type === 'line') {
      const k = .5 + Math.sin(this.t * 30) * .3;
      c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 4; c.shadowColor = '#7dffa8'; c.shadowBlur = 14;
      c.setLineDash([24, 12]); c.beginPath(); c.moveTo(tl.x0, tl.y); c.lineTo(tl.x1, tl.y); c.stroke(); c.restore();
      c.fillStyle = `rgba(125,255,168,${k * .15})`; c.fillRect(tl.x0, tl.y - 40, tl.x1 - tl.x0, 70);
    }
    if (tl && tl.type === 'mark') {
      const k = .5 + Math.sin(this.t * 25) * .4;
      c.save(); c.globalAlpha = .35 + k * .3;
      drawHelte(c, tl.x, tl.y - 230, this.face, { t: this.t, swing: 1, glow: true });
      c.restore();
      c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 3; c.shadowColor = '#7dffa8'; c.shadowBlur = 12;
      ell(c, tl.x, tl.y - 2, 60, 10); c.stroke();
      c.beginPath(); c.moveTo(tl.x, tl.y - 210); c.lineTo(tl.x, tl.y - 20); c.setLineDash([8, 8]); c.stroke(); c.restore();
    }
    // 잔상
    for (const f of this.after) {
      c.save(); c.globalAlpha = f.a * .6; c.filter = 'sepia(1) hue-rotate(70deg) saturate(3)';
      drawHelte(c, f.x, f.feet, f.face, { t: this.t, dash: f.dash, swing: f.swing });
      c.restore(); c.filter = 'none';
    }
    if (this.alpha > .05) drawShadow(c, this.cx, this.groundY, 20);
    const st = { t: this.t, run: this.running, dash: this.dashing, glow: this.glow, swing: this.swing, alpha: this.alpha, flash: this.flashT > 0, down: this.down };
    if (this.down) {
      c.save(); c.translate(this.cx, this.feet); c.rotate(-.22 * this.face);
      drawHelte(c, 0, 10, this.face, st); c.restore();
    } else drawHelte(c, this.cx, this.feet, this.face, st);
  }
}

// 칼바람 검기 (초승달 모양)
function drawWave(c, b) {
  const d = sign(b.vx);
  c.save(); c.translate(b.cx, b.cy); c.scale(d, 1);
  c.shadowColor = '#7dffa8'; c.shadowBlur = 16;
  c.fillStyle = 'rgba(125,255,168,.9)';
  c.beginPath(); c.arc(0, 0, 22, -Math.PI / 2, Math.PI / 2); c.arc(-8, 0, 18, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
  c.fillStyle = 'rgba(230,255,240,.9)';
  c.beginPath(); c.arc(2, 0, 16, -Math.PI / 2.4, Math.PI / 2.4); c.arc(-4, 0, 14, Math.PI / 2.4, -Math.PI / 2.4, true); c.closePath(); c.fill();
  c.restore();
}

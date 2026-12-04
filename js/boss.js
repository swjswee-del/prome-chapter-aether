'use strict';
// ===== 보스: 데미우르고스 헬테 (이도류 + 블링크 + 고속 대시) =====
// 스토리 모드(World.mode === 'battle')의 헬테는 기존 그대로이고,
// 보스 도전(World.mode === 'bossrush')에서만 헤르메스 모티프의 추가 기믹이 켜진다:
//   윙슈즈 대시 연쇄 · 카두케우스(수면/둔화 파동) · 환영 분신(트릭스터) · 도둑질(대시 훔치기) · 두루마리 예고 · 20% 이하 격앙

// ----- 헤르메스 모티프 그리기 헬퍼 (보스 도전 전용 오버레이) -----
function heFeather(c, x, y, t, sz = 1) {
  c.save(); c.translate(x, y + Math.sin(t * 6) * 3); c.rotate(-.5 + Math.sin(t * 4) * .2); c.scale(sz, sz);
  c.shadowColor = '#e6fff0'; c.shadowBlur = 12; c.fillStyle = '#f4fff8'; c.strokeStyle = '#7dffa8'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(7, -2, 0, 12); c.quadraticCurveTo(-7, -2, 0, -12); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 12); c.stroke();
  c.restore();
}
// 날개 달린 모자(페타소스) + 날개 달린 신발
function drawHermesGear(c, x, feet, face, t, run) {
  c.save(); c.translate(x, feet); c.scale(face, 1);
  const flap = Math.sin(t * (run ? 22 : 9)) * (run ? .5 : .28);
  // 신발 날개 (발목)
  for (const fx of [-4, 8]) {
    c.save(); c.translate(fx, -6); c.rotate(-.7 - flap);
    c.fillStyle = '#f4fff8'; c.strokeStyle = '#2b6a41'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-8, -10, -20, -12); c.quadraticCurveTo(-12, -4, -14, 2); c.quadraticCurveTo(-6, 0, 0, 0); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-3, -2); c.lineTo(-14, -9); c.stroke();
    c.restore();
  }
  // 페타소스 (챙 넓은 모자 + 양옆 작은 날개)
  const hy = -72;
  c.fillStyle = '#2f6b4a'; c.strokeStyle = '#1d4430'; c.lineWidth = 1.5;
  c.beginPath(); c.ellipse(0, hy + 2, 21, 5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-11, hy); c.quadraticCurveTo(-11, hy - 14, 0, hy - 15); c.quadraticCurveTo(11, hy - 14, 11, hy); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#e9c46a'; c.fillRect(-11, hy - 4, 22, 3);
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 11, hy - 6); c.rotate(s * (-.5 + flap * .6)); c.scale(s, 1);
    c.fillStyle = '#f4fff8'; c.strokeStyle = '#7dffa8'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -10, 20, -6); c.quadraticCurveTo(12, -2, 14, 3); c.quadraticCurveTo(6, 1, 0, 0); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  c.restore();
}
// 카두케우스: 날개 달린 지팡이 + 뱀 두 마리가 휘감은 모양 (x,y = 지팡이 아래 끝)
function drawCaduceus(c, x, y, len, t, glow = 0) {
  c.save(); c.translate(x, y);
  if (glow > 0) { c.shadowColor = '#7dffa8'; c.shadowBlur = 10 + 16 * glow; }
  c.strokeStyle = '#e9c46a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
  c.strokeStyle = '#1d4430'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
  for (const ph of [0, Math.PI]) { // 두 마리 뱀
    c.strokeStyle = ph ? '#7dffa8' : '#2f6b4a'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i <= 24; i++) { const k = i / 24, yy = -k * (len - 14), xx = Math.sin(k * 11 + ph + t * 3) * 7 * (1 - k * .25); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.fillStyle = '#e9c46a'; c.beginPath(); c.arc(0, -len - 3, 5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f4fff8'; c.strokeStyle = '#7dffa8'; c.lineWidth = 1;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3, -len); c.quadraticCurveTo(s * 15, -len - 14, s * 26, -len - 6); c.quadraticCurveTo(s * 16, -len - 2, s * 4, -len + 2); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
// 두루마리(메시지) 아이콘
function drawScroll(c, x, y, ang, t) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = '#f6eed2'; c.strokeStyle = '#6b4f2a'; c.lineWidth = 1.5;
  c.fillRect(-14, -8, 28, 16); c.strokeRect(-14, -8, 28, 16);
  c.fillStyle = '#e9c46a'; c.fillRect(-16, -10, 5, 20); c.fillRect(11, -10, 5, 20); c.strokeRect(-16, -10, 5, 20); c.strokeRect(11, -10, 5, 20);
  c.fillStyle = '#d23a3a'; c.font = '900 12px sans-serif'; c.textAlign = 'center'; c.fillText('!', 0, 5);
  c.shadowColor = '#7dffa8'; c.shadowBlur = 12; c.strokeStyle = 'rgba(125,255,168,.8)'; c.strokeRect(-14, -8, 28, 16);
  c.restore();
}

// 카두케우스 파동: 뱀이 휘감긴 둔화 파동 (피해 1 + 1초 둔화, 연속 둔화는 막는다)
class HeSleepWave extends Entity {
  constructor(boss, x, y, dir, sp) { super(x - 20, y - 16, 40, 32); this.boss = boss; this.dir = dir; this.vx = dir * sp; this.life = 3.2; this.z = 6; }
  update(dt) {
    super.update(dt); this.x += this.vx * dt; this.life -= dt;
    const p = World.player;
    if (p && !this.dead && overlap(this, p)) {
      if (p.damage(1, this)) {
        const b = this.boss;
        if (!(b.slowCD > 0)) { p.stickyT = Math.max(p.stickyT || 0, 1.0); b.slowCD = 3.5; UI.bubble(p, '몸이 무겁다!', 1.1); }
        this.dead = true; Particles.burst(this.cx, this.cy, 10, { color: '#7dffa8', glow: true, max: 220 });
      }
    }
    const a = this.boss.arena;
    if (this.life <= 0 || this.x < a.x0 - 80 || this.x > a.x1 + 80) this.dead = true;
  }
  draw(c) {
    const t = this.t, cx = this.cx, cy = this.cy;
    c.save(); c.translate(cx, cy); c.scale(this.dir, 1);
    c.shadowColor = '#7dffa8'; c.shadowBlur = 18;
    // 어두운 외곽 + 밝은 파동
    c.fillStyle = 'rgba(14,50,30,.85)'; c.beginPath(); c.arc(0, 0, 24, -Math.PI / 2, Math.PI / 2); c.arc(-10, 0, 20, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
    c.fillStyle = 'rgba(160,255,190,.95)'; c.beginPath(); c.arc(0, 0, 19, -Math.PI / 2, Math.PI / 2); c.arc(-8, 0, 15, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
    // 휘감긴 뱀 두 줄
    c.shadowBlur = 0; c.lineWidth = 2.4;
    for (const ph of [0, Math.PI]) { c.strokeStyle = ph ? '#fff7c2' : '#1d4430'; c.beginPath(); for (let i = 0; i <= 14; i++) { const k = i / 14, yy = (k - .5) * 40, xx = Math.sin(k * 7 + ph + t * 14) * 7; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
    c.restore();
  }
}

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
    // 보스 도전 전용 기믹 (스토리 모드의 헬테는 그대로)
    this.hard = World.mode === 'bossrush';
    this.enrage = false; this.slowCD = 0; this.stealCD = 6; this.stealT = 0; this.stole = false;
    this.figs = []; this.scrollFrom = null; this.legs = 3; this.legN = 0; this.side = 1;
  }
  bubblePos() { return { x: this.cx, y: this.y - 30 }; }
  get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
  get sp() { return (this.phase2 ? 1.2 : 1) * (this.enrage ? 1.12 : 1); }

  setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
  facePlayer() { const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1; }

  // --- 다음 공격 고르기 (가중치 랜덤, 같은 공격 3연속 금지) ---
  pickAttack() {
    const opts = [['slash', 4], ['dash', 3], ['blink', 3]];
    if (this.phase2) opts.push(['blink3', 2.5], ['dashWave', 2.5]);
    if (this.hard) {
      const p = World.player;
      opts.push(['chain', this.phase2 ? 3 : 2.2], ['caduceus', 2.2], ['mirage', this.phase2 ? 2.6 : 2]);
      if (this.stealCD <= 0 && this.stealT <= 0 && p && !(p.dashCD > 0)) opts.push(['steal', 2.5]);
    }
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
    else if (name === 'blink') { this.blinkLeft = 1; this.setState('blinkOut'); this.scrollFrom = { x: this.cx, y: this.cy }; }
    else if (name === 'blink3') { this.blinkLeft = 3; this.setState('blinkOut'); this.scrollFrom = { x: this.cx, y: this.cy }; }
    else if (name === 'chain') { this.legN = 0; this.legs = this.enrage ? 4 : 3; this.side = Math.random() < .5 ? -1 : 1; this.setState('chainOut'); }
    else if (name === 'caduceus') { this.waveLow = Math.random() < .5; this.setState('cadTele'); }
    else if (name === 'mirage') this.setState('mirageOut');
    else if (name === 'steal') { this.stole = false; this.setState('stealOut'); }
  }
  toGap() {
    this.setState('gap');
    this.gapDur = (this.phase2 ? rand(.35, .6) : rand(.5, .9)) * (this.enrage ? .8 : 1);
    this.strafe = Math.random() < .5 ? -1 : 1;
  }
  recover(d) { this.setState('recover'); this.recDur = d; this.glow = false; this.swing = undefined; this.dashing = false; this.running = false; this.tele = null; this.alpha = 1; }

  // 앞쪽 공격 판정
  frontBox(w = 90, h = 60) { return { x: this.face > 0 ? this.cx : this.cx - w, y: this.feet - 70, w, h }; }
  tryHit(box, dmg) {
    const p = World.player;
    if (!this.hitDone && p && overlap(box, p)) { if (p.damage(dmg, this)) { this.hitDone = true; return true; } }
    return false;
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
    if (this.hard) {
      // 20% 이하: 격앙 (속도 ↑, 연쇄 대시 +1, 공백 ↓)
      if (!this.enrage && this.hp <= this.maxHp * .2 && this.hp > 0) {
        this.enrage = true; UI.flash('#9dffb8', .3); sfx('alarm'); World.shake(5, .25);
        UI.bubble(this, '바람보다 빠르게 — 따라와 봐!', 2.6);
      }
      // 훔친 대시는 헬테를 때리면 되찾는다
      if (this.stealT > 0 && dmg > 0) this.returnDash();
    }
    if (this.state !== 'recover') {
      this.hitsOutside++;
      if (this.hitsOutside >= 6 && (this.state === 'gap' || this.state === 'approach')) { this.hitsOutside = 0; this.setState('evade'); }
    } else this.hitsOutside = 0;
  }
  returnDash() {
    const p = World.player; this.stealT = 0; if (p) p.dashCD = 0;
    sfx('pickup'); if (p) UI.bubble(p, '대시를 되찾았다!', 1.2);
    Particles.burst(this.cx, this.cy - 20, 12, { color: '#e9c46a', glow: true, max: 260 });
  }
  die() {
    this.hp = 0; this.down = true; this.active = false;
    this.recover(0); this.state = 'down';
    // 보스 도전 기믹 정리 (분신 · 파동 · 훔친 대시)
    this.figs = []; this.tele = null;
    if (this.stealT > 0) { const p = World.player; if (p) p.dashCD = 0; this.stealT = 0; }
    for (const e of World.ents) if (e instanceof HeSleepWave) e.dead = true;
    this.flashT = .4; UI.flash('#ffffff', .6);
    World.shake(10, .4); World.hitstop = .3; sfx('boom');
    Particles.burst(this.cx, this.cy, 30, { color: '#7dffa8', glow: true, max: 360 });
  }

  // ----- 환영 분신(미라지): 분신도 본체도 같은 동작 (달려서 베기) -----
  figStep(f, dt) {
    const p = World.player, a = this.arena;
    f.t += dt;
    if (f.state === 'wait') {
      if (this.st >= f.at) { f.state = 'run'; f.t = 0; f.face = p && p.cx > f.x ? 1 : -1; sfx('dash'); }
    } else if (f.state === 'run') {
      f.x = clamp(f.x + f.face * 1000 * dt, a.x0 + 20, a.x1 - 20);
      if (f.t >= .24) { f.state = 'slash'; f.t = 0; f.hit = false; sfx('slash'); }
    } else if (f.state === 'slash') {
      const box = { x: f.face > 0 ? f.x : f.x - 100, y: this.feet - 70, w: 100, h: 60 };
      if (!f.hit && f.t > .04 && f.t < .16 && p && overlap(box, p)) { if (p.damage(2, { cx: f.x })) f.hit = true; }
      if (f.t >= .2) {
        f.state = f.real ? 'done' : 'gone';
        if (!f.real) { Particles.burst(f.x, this.feet - 40, 12, { color: '#f4fff8', glow: true, max: 200 }); sfx('blink'); }
      }
    }
  }

  update(dt) {
    Entity.prototype.update.call(this, dt);
    const p = World.player, a = this.arena, sp = this.sp;
    this.invul = !this.active || this.down || this.alpha < .3;
    this.st += dt;
    if (this.hard) {
      this.slowCD = Math.max(0, this.slowCD - dt); this.stealCD = Math.max(0, this.stealCD - dt);
      if (this.stealT > 0 && p) { this.stealT -= dt; p.dashCD = Math.max(p.dashCD, this.stealT); if (this.stealT <= 0) { this.stealT = 0; p.dashCD = 0; } }
    }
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
        this.tele = { type: 'mark', x: this.markX, y: this.groundY, scroll: this.hard ? { from: this.scrollFrom || { x: this.markX, y: this.groundY - 200 }, k: clamp(this.st / Math.max(.4, tel / sp), 0, 1) } : null };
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
      // --- e) [보스 도전] 윙슈즈 대시 연쇄: 플레이어 양옆을 오가며 3~4번 가로지른다 ---
      case 'chainOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) this.chainSetup();
        break;
      case 'chainTele':
        this.vx = 0; this.glow = true; this.face = this.dashDir;
        if (this.st >= Math.max(.45, (this.legN === 0 ? .6 : .5) / sp)) { this.tele = null; this.setState('chainDash'); this.dashing = true; sfx('dash'); }
        break;
      case 'chainDash': {
        grav = false; this.vy = 0; this.y = this.groundY - this.h;
        this.vx = this.dashDir * 1500 * sp; this.x += this.vx * dt;
        this.tryHit(this, 2);
        if (Math.random() < .9) Particles.add({ x: this.cx - this.dashDir * 20, y: this.feet - rand(10, 60), vx: -this.dashDir * 80, life: .3, size: 4, color: 'rgba(125,255,168,.8)' });
        const passed = this.dashDir > 0 ? this.cx >= this.endX : this.cx <= this.endX;
        if (passed) {
          this.vx = 0; this.dashing = false; this.legN++;
          if (this.legN < this.legs) { this.side = -this.side; this.alpha = 0; this.setState('chainOut'); this.st = .1; }
          else { this.glow = false; this.recover(1.0); }
        }
        break;
      }
      // --- f) [보스 도전] 카두케우스: 뱀이 휘감긴 지팡이의 둔화 파동 2발 (낮게 → 높게) ---
      case 'cadTele':
        this.vx = 0; this.facePlayer(); this.glow = true; this.swing = undefined;
        this.tele = { type: 'cad', y: this.groundY - 24 };
        if (this.st >= Math.max(.5, .65 / sp)) { this.tele = null; this.setState('cadFire'); this.waveN = 0; sfx('quake'); }
        break;
      case 'cadFire':
        this.vx = 0; this.facePlayer(); this.glow = true;
        if (this.st >= .1 + this.waveN * .6 && this.waveN < 2) {
          const low = (this.waveN % 2 === 0) === this.waveLow, y = low ? this.groundY - 22 : this.groundY - 84;
          World.add(new HeSleepWave(this, this.cx + this.face * 34, y, this.face, 400 * sp));
          sfx('beep'); this.waveN++;
        }
        if (this.waveN >= 2 && this.st >= 1.35) this.recover(.85);
        break;
      // --- g) [보스 도전] 환영 분신: 3명이 시차를 두고 달려와 벤다 (깃털이 달린 쪽이 본체) ---
      case 'mirageOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) this.mirageSetup();
        break;
      case 'mirageTele':
        this.vx = 0; this.facePlayer();
        for (const f of this.figs) if (!f.real) f.face = p && p.cx > f.x ? 1 : -1;
        if (this.st >= .75) { this.setState('mirageStrike'); sfx('warn'); }
        break;
      case 'mirageStrike': {
        grav = false; this.vy = 0; this.y = this.groundY - this.h; this.vx = 0;
        for (const f of this.figs) {
          this.figStep(f, dt);
          if (f.real) {
            this.x = f.x - this.w / 2; this.face = f.face; this.running = f.state === 'run';
            this.swing = f.state === 'slash' ? clamp(f.t / .14, 0, 1) : undefined; this.glow = f.state === 'slash';
          }
        }
        if (this.figs.every(f => f.state === 'done' || f.state === 'gone')) { this.figs = []; this.running = false; this.recover(.95); }
        break;
      }
      // --- h) [보스 도전] 도둑질: 뒤로 돌아가 낚아채 대시를 훔친다 ---
      case 'stealOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) { this.setState('stealMark'); this.markX = clamp(p ? p.cx - p.face * 150 : this.cx, a.x0 + 30, a.x1 - 30); sfx('warn'); this.scrollFrom = { x: this.cx, y: this.cy }; }
        break;
      case 'stealMark': {
        this.alpha = 0; this.vx = 0;
        const tel = Math.max(.5, .6 / sp);
        this.tele = { type: 'mark', steal: true, x: this.markX, y: this.groundY, scroll: { from: this.scrollFrom || { x: this.markX, y: this.groundY - 200 }, k: clamp(this.st / tel, 0, 1) } };
        if (this.st >= tel) {
          this.tele = null; this.teleport(this.markX, this.groundY); this.alpha = 1;
          if (p) this.face = p.cx > this.cx ? 1 : -1;
          this.setState('stealSwipe'); this.swing = 0; this.stole = false;
        }
        break;
      }
      case 'stealSwipe':
        this.vx = 0; this.swing = clamp(this.st / .12, 0, 1);
        if (this.st > .05 && this.st < .2 && this.tryHit(this.frontBox(100, 60), 1) && !this.stole) {
          this.stole = true; this.stealT = 2.4; this.stealCD = 9;
          sfx('hurt'); if (p) UI.bubble(p, '대시를 빼앗겼다!', 1.6); UI.bubble(this, '이건 내가 맡아 두지!', 1.8);
        }
        if (this.st >= .3) { this.swing = undefined; if (this.stole) { this.setState('stealFlee'); } else this.recover(1.0); }
        break;
      case 'stealFlee':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          const far = p && p.cx < (a.x0 + a.x1) / 2 ? a.x1 - 140 : a.x0 + 140;
          this.teleport(far, this.groundY); this.alpha = 1; this.toGap();
        }
        break;
      case 'recover':
        this.vx *= .85; this.glow = false; this.swing = undefined; this.alpha = 1;
        if (this.st >= this.recDur) { this.hitsOutside = 0; this.toGap(); }
        break;
    }
    if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }
    else if (this.state === 'dash') { this.x += this.vx * dt; }
    const free = ['dash', 'blinkDrop', 'blinkMark', 'blinkOut', 'dashOut', 'evade', 'chainOut', 'chainDash', 'chainTele', 'mirageOut', 'mirageStrike', 'stealOut', 'stealMark', 'stealFlee'];
    if (!free.includes(this.state)) {
      if (this.x < a.x0) this.x = a.x0; if (this.x + this.w > a.x1) this.x = a.x1 - this.w;
    }
  }

  // 대시 연쇄 한 번의 출발/도착 위치 (플레이어 양옆 300px, 도착은 반대편 300px)
  chainSetup() {
    const p = World.player, a = this.arena, px = p ? p.cx : this.cx;
    let sx = clamp(px + this.side * 300, a.x0 + 40, a.x1 - 40), ex = clamp(px - this.side * 300, a.x0 + 40, a.x1 - 40);
    if (Math.abs(ex - sx) < 260) { sx = clamp(px + this.side * 300, a.x0 + 40, a.x1 - 40); ex = sx - this.side * 560; ex = clamp(ex, a.x0 + 40, a.x1 - 40); if (Math.abs(ex - sx) < 260) { this.side = -this.side; sx = clamp(px + this.side * 300, a.x0 + 40, a.x1 - 40); ex = clamp(px - this.side * 300, a.x0 + 40, a.x1 - 40); } }
    this.teleport(sx, this.groundY); this.alpha = 1;
    this.dashDir = ex > sx ? 1 : -1; this.face = this.dashDir; this.endX = ex;
    this.tele = { type: 'line', y: this.groundY - 30, x0: sx, x1: ex, arrows: true };
    this.setState('chainTele'); sfx('warn');
  }
  // 환영 분신 배치: 본체 1 + 분신 2, 각자 다른 시차로 달려든다
  mirageSetup() {
    const p = World.player, a = this.arena, px = p ? p.cx : this.cx;
    const xs = [px - 260, px + 260, px + (Math.random() < .5 ? -1 : 1) * 520].map(x => clamp(x, a.x0 + 40, a.x1 - 40));
    // 겹치는 위치는 밀어낸다
    for (let i = 1; i < 3; i++) for (let j = 0; j < i; j++) if (Math.abs(xs[i] - xs[j]) < 110) xs[i] = clamp(xs[j] + (xs[j] < (a.x0 + a.x1) / 2 ? 140 : -140), a.x0 + 40, a.x1 - 40);
    const order = [0, 1, 2].sort(() => Math.random() - .5), realIdx = Math.floor(rand(0, 3));
    this.figs = xs.map((x, i) => ({ x, face: x < px ? 1 : -1, at: order[i] * .3, state: 'wait', t: 0, real: i === realIdx, hit: false }));
    const rf = this.figs[realIdx];
    this.teleport(rf.x, this.groundY); this.alpha = 1; this.face = rf.face;
    for (const f of this.figs) if (!f.real) Particles.burst(f.x, this.feet - 40, 10, { color: '#f4fff8', glow: true, max: 180 });
    this.setState('mirageTele'); sfx('warn');
  }

  draw(c) {
    const hard = this.hard, t = this.t, gy = this.groundY;
    // 텔레그래프
    const tl = this.tele;
    if (tl && tl.type === 'line') {
      const k = .5 + Math.sin(this.t * 30) * .3;
      c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 4; c.shadowColor = '#7dffa8'; c.shadowBlur = 14;
      c.setLineDash([24, 12]); c.beginPath(); c.moveTo(tl.x0, tl.y); c.lineTo(tl.x1, tl.y); c.stroke(); c.restore();
      c.fillStyle = `rgba(125,255,168,${k * .15})`; c.fillRect(tl.x0, tl.y - 40, tl.x1 - tl.x0, 70);
      if (tl.arrows) { // 진행 방향 화살표
        const d = sign(tl.x1 - tl.x0); c.save(); c.fillStyle = `rgba(230,255,240,${.5 + k * .4})`;
        for (let i = 1; i <= 4; i++) { const ax = lerp(tl.x0, tl.x1, i / 5); c.beginPath(); c.moveTo(ax + d * 14, tl.y); c.lineTo(ax - d * 6, tl.y - 12); c.lineTo(ax - d * 6, tl.y + 12); c.closePath(); c.fill(); }
        c.restore();
      }
    }
    if (tl && tl.type === 'mark') {
      const k = .5 + Math.sin(this.t * 25) * .4;
      c.save(); c.globalAlpha = .35 + k * .3;
      if (tl.steal) drawHelte(c, tl.x, tl.y, this.face, { t: this.t, swing: .5, glow: true });
      else drawHelte(c, tl.x, tl.y - 230, this.face, { t: this.t, swing: 1, glow: true });
      c.restore();
      c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 3; c.shadowColor = '#7dffa8'; c.shadowBlur = 12;
      ell(c, tl.x, tl.y - 2, 60, 10); c.stroke();
      if (!tl.steal) { c.beginPath(); c.moveTo(tl.x, tl.y - 210); c.lineTo(tl.x, tl.y - 20); c.setLineDash([8, 8]); c.stroke(); }
      c.restore();
      if (tl.scroll) { // 두루마리가 먼저 날아가 습격 지점을 알린다
        const s = tl.scroll, kk = easeOut(s.k), tx = tl.x, ty = tl.steal ? tl.y - 70 : tl.y - 210;
        const sx = lerp(s.from.x, tx, kk), sy = lerp(s.from.y, ty, kk) - Math.sin(kk * Math.PI) * 60;
        drawScroll(c, sx, sy, kk * 6.28 * (kk < 1 ? 1 : 0), this.t);
      }
    }
    if (tl && tl.type === 'cad') { // 카두케우스 파동 예고: 낮은 선 + 높은 선
      const k = clamp(this.st / .6, 0, 1), d = this.face, x0 = this.cx + d * 40, x1 = d > 0 ? this.arena.x1 : this.arena.x0;
      c.save(); c.shadowColor = '#7dffa8'; c.shadowBlur = 10; c.lineWidth = 3; c.setLineDash([14, 10]);
      for (const [yy, lab] of [[gy - 22, this.waveLow ? '① 점프' : '② 점프'], [gy - 84, this.waveLow ? '② 낮게' : '① 낮게']]) {
        c.strokeStyle = `rgba(125,255,168,${.25 + .6 * k})`; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
        c.setLineDash([]); c.fillStyle = `rgba(230,255,240,${.5 + .4 * Math.sin(this.t * 18)})`; c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillText(lab, x0 + d * 90, yy - 8); c.setLineDash([14, 10]);
      }
      c.restore();
    }
    // 분신 (환영): 본체와 똑같이 그린다. 본체에만 깃털이 달린다.
    if (hard && this.figs.length) {
      const hint = this.state === 'mirageTele';
      for (const f of this.figs) {
        if (f.state === 'gone') continue;
        if (f.state === 'wait' || hint) { // 달려들 방향 예고선
          const d = f.face, k = .4 + Math.sin(t * 24) * .25; c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 3; c.setLineDash([12, 10]); c.shadowColor = '#7dffa8'; c.shadowBlur = 8;
          c.beginPath(); c.moveTo(f.x, gy - 30); c.lineTo(f.x + d * 340, gy - 30); c.stroke(); c.restore();
        }
        if (!f.real) {
          drawShadow(c, f.x, gy, 20);
          const st = { t, run: f.state === 'run', swing: f.state === 'slash' ? clamp(f.t / .14, 0, 1) : undefined, glow: f.state === 'slash', dash: false, alpha: 1 };
          drawHelte(c, f.x, this.feet, f.face, st); drawHermesGear(c, f.x, this.feet, f.face, t, f.state === 'run');
        }
      }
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
    // 보스 도전: 헤르메스 장비 (날개 모자 · 날개 신발 · 카두케우스) + 상태 표시
    if (hard && !this.down && this.alpha > .05) {
      c.save(); c.globalAlpha = this.alpha;
      drawHermesGear(c, this.cx, this.feet, this.face, t, this.running || this.dashing);
      const casting = this.state === 'cadTele' || this.state === 'cadFire';
      if (casting) drawCaduceus(c, this.cx + this.face * 30, this.feet - 4, 84, t, this.state === 'cadFire' ? .5 : Math.min(1, this.st / .6));
      else { c.save(); c.translate(this.cx, this.feet - 30); c.rotate(this.face * -.9); drawCaduceus(c, -this.face * 10, 0, 56, t, 0); c.restore(); } // 등에 멘 지팡이
      if (this.state === 'mirageTele' || this.state === 'mirageStrike') { const rf = this.figs.find(f => f.real); if (rf && rf.state !== 'done') heFeather(c, this.cx, this.feet - 112, t); }
      c.restore();
      if (this.stealT > 0) { // 훔친 날개 신발이 헬테 옆에 떠 있다
        const bx = this.cx + Math.cos(t * 4) * 34, by = this.feet - 96 + Math.sin(t * 4) * 8;
        c.save(); c.translate(bx, by); c.shadowColor = '#e9c46a'; c.shadowBlur = 14; c.fillStyle = '#e9c46a'; c.fillRect(-9, -3, 18, 8); c.fillStyle = '#f4fff8'; c.beginPath(); c.moveTo(-6, -3); c.quadraticCurveTo(-16, -14, -22, -10); c.quadraticCurveTo(-14, -6, -9, 0); c.closePath(); c.fill(); c.restore();
        const p = World.player;
        if (p) { // 플레이어 머리 위: 대시 봉인 표시
          c.save(); c.translate(p.cx, p.y - 46); c.fillStyle = 'rgba(20,10,10,.8)'; c.beginPath(); c.arc(0, 0, 13, 0, 6.3); c.fill(); c.strokeStyle = '#ff6a6a'; c.lineWidth = 2.5; c.stroke();
          c.fillStyle = '#ffd1d1'; c.font = '900 12px sans-serif'; c.textAlign = 'center'; c.fillText('Shift', 0, 4); c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 9); c.stroke();
          c.fillStyle = '#ffe08a'; c.font = '700 11px sans-serif'; c.fillText('헬테를 때려 되찾기 ' + this.stealT.toFixed(1) + 's', 0, -20); c.restore();
        }
      }
    }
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

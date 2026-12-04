'use strict';
// ===== 보스 도전: 데미우르고스 아르제안 (제우스) — 제니스 정상 =====
// 1페이즈: 높은 옥좌에서 내려다보며 낙뢰 · 심판의 고리 · 푸른 부유석 빔을 명령한다.
//          공격 두 번마다 옥좌를 낮춰 "내려다보는" 순간에만 공격이 통한다.
// 2페이즈: 옥좌가 빛으로 부서지고 지상으로 내려와 순간이동 · 번개창 찌르기 · 연쇄 번개.
(function () {
  const hr = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const GOLD = '#d9b25a', GOLD_D = '#a8843a', COAT = '#f4f2ec', COAT_S = '#d9dce6', NAVY = '#22304f';
  const HAIR = '#e9edf3', HAIR_S = '#bfc7d3', EYE = '#c9b6ff', BOLT = '#bfe3ff', BOLT_C = '#5aa8ff';
  const STONE_Y = 110;
  const stonePos = (lv, t) => ({ x: (lv ? lv.w : 1600) / 2, y: STONE_Y + Math.sin(t * .9) * 8 });

  function zap(big) {
    const A = Audio2; if (!A.ac) return;
    A.noise(big ? .5 : .28, big ? .45 : .3, big ? 2200 : 3200, 'bandpass', 0, null, .7);
    A.tone(big ? 90 : 140, big ? .4 : .2, 'sawtooth', big ? .14 : .08, 40);
  }
  function hum() { const A = Audio2; if (A.ac) A.tone(220, .5, 'sine', .05, 660); }

  // 지그재그 번개
  function drawBolt(c, x1, y1, x2, y2, w = 3, col = BOLT, seg = 10, amp = 14) {
    c.save(); c.strokeStyle = col; c.lineWidth = w; c.shadowColor = BOLT_C; c.shadowBlur = 18; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x1, y1);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 1; i < seg; i++) { const k = i / seg, o = rand(-1, 1) * amp; c.lineTo(x1 + dx * k + nx * o, y1 + dy * k + ny * o); }
    c.lineTo(x2, y2); c.stroke();
    c.lineWidth = Math.max(1, w * .4); c.strokeStyle = '#ffffff'; c.stroke();
    c.restore();
  }

  // ----- 아르제안 그리기 (발밑 기준) -----
  function drawArgean(c, x, y, face, st = {}) {
    const t = st.t || 0;
    c.save(); c.translate(x, y);
    if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
    if (st.flash) c.filter = 'brightness(2.2)';
    c.scale(face, 1);
    const sit = st.sit, flap = Math.sin(t * 2.2) * 2;
    // 코트 자락 (뒤)
    c.fillStyle = COAT_S;
    if (sit) { c.beginPath(); c.moveTo(-12, -46); c.lineTo(-18, -4 + flap); c.lineTo(-4, -4); c.lineTo(2, -40); c.fill(); }
    else { c.beginPath(); c.moveTo(-12, -70); c.lineTo(-20 + flap, -6); c.lineTo(10, -6); c.lineTo(10, -70); c.fill(); }
    // 다리
    c.strokeStyle = '#2a2d38'; c.lineWidth = 5; c.lineCap = 'round';
    if (sit) { c.beginPath(); c.moveTo(-2, -30); c.lineTo(16, -30); c.lineTo(17, -4); c.moveTo(4, -28); c.lineTo(22, -28); c.lineTo(23, -2); c.stroke(); }
    else if (st.down) { c.beginPath(); c.moveTo(-3, -26); c.lineTo(6, -12); c.lineTo(-4, -2); c.moveTo(5, -26); c.lineTo(14, -4); c.stroke(); }
    else { const k = st.walk ? Math.sin(t * 6) * 4 : 0; c.beginPath(); c.moveTo(-3, -26); c.lineTo(-3 + k, -1); c.moveTo(5, -26); c.lineTo(5 - k, -1); c.stroke(); }
    c.fillStyle = '#1d1f27'; if (!sit) { c.fillRect(-7, -4, 8, 4); c.fillRect(2, -4, 9, 4); }
    // 몸 (긴 흰 코트 + 금 문양)
    const top = sit ? -66 : -76, bot = sit ? -28 : -10;
    c.fillStyle = COAT; rrect(c, -12, top, 24, bot - top, 6); c.fill();
    c.fillStyle = NAVY; c.fillRect(-4, top + 2, 8, 22);
    c.strokeStyle = GOLD; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-12, top + 6); c.lineTo(12, top + 6); c.stroke();
    for (let i = 0; i < 3; i++) { const yy = top + 30 + i * 12; if (yy > bot - 4) break; c.beginPath(); c.moveTo(-10, yy); c.lineTo(-6, yy - 4); c.lineTo(-2, yy); c.moveTo(2, yy); c.lineTo(6, yy - 4); c.lineTo(10, yy); c.stroke(); }
    c.strokeStyle = GOLD_D; c.beginPath(); c.moveTo(-12, bot - 2); c.lineTo(12, bot - 2); c.stroke();
    // 견장 (어깨)
    c.fillStyle = GOLD; rrect(c, -14, top, 7, 5, 2); c.fill(); rrect(c, 7, top, 7, 5, 2); c.fill();
    // 팔 + 창
    c.strokeStyle = COAT_S; c.lineWidth = 5;
    if (st.spear !== undefined) {
      const thr = st.spear;                       // 0 = 준비, 1 = 완전히 찌름
      const hx = 8 + thr * 18, hy = top + 20;
      c.beginPath(); c.moveTo(6, top + 8); c.lineTo(hx, hy); c.stroke();
      c.save(); c.translate(hx, hy);
      c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.moveTo(-40, 0); c.lineTo(34, 0); c.stroke();
      c.fillStyle = BOLT; c.shadowColor = BOLT_C; c.shadowBlur = st.glow ? 22 : 10;
      c.beginPath(); c.moveTo(34, -6); c.lineTo(58, 0); c.lineTo(34, 6); c.closePath(); c.fill();
      if (st.glow) drawBolt(c, 36, 0, 70 + Math.random() * 20, rand(-10, 10), 1.5, BOLT, 5, 6);
      c.restore();
    } else if (st.cast) {
      c.beginPath(); c.moveTo(6, top + 8); c.lineTo(14, top - 14); c.stroke();
      c.fillStyle = BOLT; c.shadowColor = BOLT_C; c.shadowBlur = 20; ell(c, 15, top - 18, 4 + Math.sin(t * 30) * 1.5, 4); c.fill(); c.shadowBlur = 0;
    } else if (sit) {
      c.beginPath(); c.moveTo(6, top + 8); c.lineTo(14, top + 26); c.stroke();
    } else {
      c.beginPath(); c.moveTo(6, top + 8); c.lineTo(7, top + 30); c.stroke();
    }
    // 머리
    const hy = top - 13;
    c.fillStyle = PAL.skin; ell(c, 0, hy, 12.5, 13); c.fill();
    // 은발 (단정하게 뒤로 넘김)
    c.fillStyle = HAIR;
    c.beginPath(); c.moveTo(10, hy - 6); c.quadraticCurveTo(4, hy - 17, -6, hy - 15); c.quadraticCurveTo(-16, hy - 12, -15, hy + 2);
    c.quadraticCurveTo(-14, hy + 9, -10, hy + 10); c.lineTo(-9, hy - 2); c.quadraticCurveTo(0, hy - 10, 10, hy - 6); c.fill();
    c.strokeStyle = HAIR_S; c.lineWidth = 1; c.beginPath(); c.moveTo(8, hy - 8); c.quadraticCurveTo(-2, hy - 14, -13, hy - 6); c.moveTo(6, hy - 11); c.quadraticCurveTo(-4, hy - 16, -14, hy - 2); c.stroke();
    // 눈 (기이한 빛깔) · 무표정
    c.fillStyle = EYE; c.shadowColor = EYE; c.shadowBlur = st.down ? 0 : 6;
    if (st.down) c.fillRect(3, hy + 1, 6, 1.3); else { c.fillRect(3.5, hy, 5, 2.4); }
    c.shadowBlur = 0; c.fillStyle = '#8a6f68'; c.fillRect(4, hy + 7, 4, 1);
    c.restore(); c.filter = 'none';
  }

  // ----- 옥좌 -----
  function drawThrone(c, x, seatY, t, o = {}) {
    c.save(); c.translate(x, seatY);
    if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
    const g = c.createRadialGradient(0, 30, 4, 0, 30, 90);
    g.addColorStop(0, 'rgba(90,168,255,.55)'); g.addColorStop(1, 'rgba(90,168,255,0)');
    c.fillStyle = g; c.fillRect(-90, -20, 180, 140);
    // 떠 있는 받침
    c.fillStyle = '#e9ecf2'; rrect(c, -46, 8, 92, 16, 5); c.fill();
    c.fillStyle = GOLD; c.fillRect(-46, 8, 92, 3); c.fillRect(-40, 22, 80, 2);
    c.fillStyle = '#cfd5e2'; c.beginPath(); c.moveTo(-36, 24); c.lineTo(36, 24); c.lineTo(0, 46); c.closePath(); c.fill();
    // 등받이 · 좌석
    c.fillStyle = '#f2f3f7';
    c.beginPath(); c.moveTo(-26, 8); c.lineTo(-26, -58); c.quadraticCurveTo(-26, -86, 0, -92); c.quadraticCurveTo(26, -86, 26, -58); c.lineTo(26, 8); c.closePath(); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = GOLD_D; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-18, -54); c.lineTo(0, -76); c.lineTo(18, -54); c.moveTo(-18, -40); c.lineTo(18, -40); c.stroke();
    c.fillStyle = '#e3e7ef'; rrect(c, -30, -4, 60, 12, 4); c.fill(); c.fillStyle = GOLD; c.fillRect(-30, -4, 60, 2);
    // 팔걸이
    c.fillStyle = '#e3e7ef'; rrect(c, -34, -22, 10, 22, 3); c.fill(); rrect(c, 24, -22, 10, 22, 3); c.fill();
    // 꼭대기 푸른 보석
    c.fillStyle = BOLT_C; c.shadowColor = BOLT_C; c.shadowBlur = 14 + Math.sin(t * 3) * 4;
    c.beginPath(); c.moveTo(0, -104); c.lineTo(6, -94); c.lineTo(0, -86); c.lineTo(-6, -94); c.closePath(); c.fill();
    c.restore();
  }

  // ===== 보스 클래스 =====
  class Argean extends Enemy {
    constructor(x, feetY) {
      super(x - 20, feetY - 160, 40, 62, 85);
      this.title = '데미우르고스 아르제안';
      this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
      this.z = 1; this.heavy = true;
      this.homeX = x; this.groundY = feetY;
      this.highY = feetY - 350; this.lowY = feetY - 130; // 옥좌 좌석 높이 (높음 / 내려다봄)
      this.throneY = this.highY; this.throneOn = true; this.throneA = 1;
      this.state = 'idle'; this.st = 0; this.atkCount = 0; this.history = [];
      this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null; this.thrust = null;
      this.alpha = 1; this.cast = false; this.spear = undefined; this.glow = false; this.walk = false;
      this.ghost = null; this.hitDone = false; this.lowSaid = false; this.qT = 0;
      this.face = -1;
      this.syncSeat();
    }
    bubblePos() { return { x: this.cx, y: this.y - 34 }; }
    get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
    get gy() { return this.groundY; }
    syncSeat() { this.w = 40; this.h = 62; this.x = this.homeX - 20; this.y = this.throneY - 62; }
    setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
    facePlayer() { const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1; }
    hazardsIdle() { return !this.marks.length && !this.queue.length && !this.waves.length && !this.beam && !this.chain; }

    // 막혔을 때 피드백 (옥좌의 장벽)
    hurt(dmg, src, o) {
      if (this.invul) {
        if (this.active && !this.down && !this.phase2) { Particles.burst(this.cx, this.cy, 6, { color: BOLT, glow: true, max: 160 }); if (Audio2.ac) Audio2.tone(1800, .06, 'square', .04); }
        return;
      }
      super.hurt(dmg, src, o);
    }
    onHurt() {
      if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0 && this.state !== 'transition') this.startTransition();
      if (!this.lowSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowSaid = true; UI.bubble(this, '…그래. 그것이 너희의 답인가.', 3); }
    }
    die() {
      this.hp = 0; this.down = true; this.active = false;
      this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null; this.thrust = null;
      this.spear = undefined; this.cast = false; this.glow = false; this.alpha = 1; this.ghost = null;
      if (!this.phase2) { this.phase2 = true; this.throneOn = false; this.landGround(); }
      this.setState('down');
      this.flashT = .4; UI.flash('#ffffff', .7);
      World.shake(12, .5); World.hitstop = .35; sfx('boom'); zap(true);
      Particles.burst(this.cx, this.cy, 36, { color: BOLT, glow: true, max: 380 });
    }
    landGround() { this.w = 36; this.h = 88; this.y = this.gy - this.h; this.x = clamp(this.x + 2, this.arena.x0, this.arena.x1 - this.w); }

    // ----- 공격 선택 -----
    pick(opts) {
      const h = this.history;
      const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
      const pool = opts.filter(o => o[0] !== banned);
      let r = rand(0, pool.reduce((s, o) => s + o[1], 0)), pk = pool[0][0];
      for (const [n, w] of pool) if ((r -= w) <= 0) { pk = n; break; }
      h.push(pk); if (h.length > 4) h.shift();
      return pk;
    }

    // ----- 낙뢰 패턴 예약 -----
    queueBolts(fast) {
      const a = this.arena, p = World.player, tele = fast ? .6 : .7;
      const kind = ['track', 'sweep', 'grid'][Math.floor(rand(0, 3))];
      this.qT = 0;
      if (kind === 'track') { const n = fast ? 5 : 4; for (let i = 0; i < n; i++) this.queue.push({ at: i * (fast ? .38 : .45), x: null, tele }); }
      else if (kind === 'sweep') {
        const dir = p && p.cx < (a.x0 + a.x1) / 2 ? 1 : -1, n = 8;
        for (let i = 0; i < n; i++) { const k = i / (n - 1); this.queue.push({ at: i * .16, x: dir > 0 ? lerp(a.x0 + 60, a.x1 - 60, k) : lerp(a.x1 - 60, a.x0 + 60, k), tele }); }
      } else {
        const off = rand(0, 1) < .5 ? 0 : 150;
        for (let x = a.x0 + 90 + off; x < a.x1 - 40; x += 300) this.queue.push({ at: 0, x, tele: tele + .1 });
        for (let x = a.x0 + 90 + ((off + 150) % 300); x < a.x1 - 40; x += 300) this.queue.push({ at: 1.15, x, tele });
      }
      sfx('warn');
    }
    spawnMark(q) {
      const p = World.player;
      const x = q.x === null ? clamp((p ? p.cx : this.cx) + rand(-24, 24), this.arena.x0 + 20, this.arena.x1 - 20) : q.x;
      this.marks.push({ x, t: 0, tele: q.tele, hit: false });
    }
    updateHazards(dt) {
      const p = World.player, gy = this.gy;
      // 낙뢰
      if (this.queue.length) { this.qT += dt; for (const q of this.queue.slice()) if (this.qT >= q.at) { this.spawnMark(q); this.queue.splice(this.queue.indexOf(q), 1); } }
      for (const m of this.marks) {
        m.t += dt;
        if (!m.hit && m.t >= m.tele) {
          m.hit = true; zap(false); World.shake(4, .12);
          Particles.burst(m.x, gy - 4, 10, { color: BOLT, glow: true, max: 240, g: 400 });
          if (p && overlap({ x: m.x - 26, y: 0, w: 52, h: gy }, p)) p.damage(2, { cx: m.x });
        }
      }
      this.marks = this.marks.filter(m => m.t < m.tele + .25);
      // 심판의 고리 (바닥을 따라 퍼지는 전격파)
      for (const w of this.waves) {
        if (w.delay > 0) { w.delay -= dt; continue; }
        w.x += w.dir * w.sp * dt; w.t += dt;
        if (!w.hit && p && overlap({ x: w.x - 14, y: gy - 34, w: 28, h: 34 }, p)) { if (p.damage(2, { cx: w.x - w.dir * 10 })) w.hit = true; }
      }
      this.waves = this.waves.filter(w => w.x > this.arena.x0 - 40 && w.x < this.arena.x1 + 40);
      // 푸른 부유석 빔
      const b = this.beam;
      if (b) {
        b.t += dt;
        if (b.t >= b.tele) {
          const k = clamp((b.t - b.tele) / b.dur, 0, 1);
          b.tx = lerp(b.x0, b.x1, easeInOut(k));
          if (!b.fired) { b.fired = true; zap(true); }
          const o = stonePos(World.lv, World.t);
          if (!b.hit && p) {
            const pts = [[p.cx, p.y + 8], [p.cx, p.cy], [p.cx, p.y + p.h - 6]];
            for (const [px, py] of pts) {
              const vx = b.tx - o.x, vy = gy - o.y, L2 = vx * vx + vy * vy;
              const u = clamp(((px - o.x) * vx + (py - o.y) * vy) / L2, 0, 1);
              if (Math.hypot(o.x + vx * u - px, o.y + vy * u - py) < 20) { if (p.damage(2, { cx: b.tx })) b.hit = true; break; }
            }
          }
          if (Math.random() < .6) Particles.add({ x: b.tx + rand(-10, 10), y: gy - 2, vx: rand(-120, 120), vy: -rand(80, 260), g: 600, life: .4, size: 3, color: BOLT, glow: true });
          if (k >= 1) this.beam = null;
        }
      }
      // 연쇄 번개 (2페이즈)
      const ch = this.chain;
      if (ch) {
        ch.t += dt;
        if (ch.t >= ch.tele && !ch.on) { ch.on = true; zap(true); World.shake(4, .2); }
        if (ch.on && !ch.hit && p && overlap({ x: ch.xs[0], y: ch.y - 8, w: ch.xs[ch.xs.length - 1] - ch.xs[0], h: 16 }, p)) { if (p.damage(2, { cx: p.cx - 1 })) ch.hit = true; }
        if (ch.t >= ch.tele + ch.dur) {
          if (ch.next) { const n = ch.next; this.chain = { ...ch, y: n.y, low: n.low, t: 0, tele: n.tele, on: false, hit: false, next: null }; sfx('warn'); }
          else this.chain = null;
        }
      }
      // 번개창 찌르기 판정
      const th = this.thrust;
      if (th && th.active && !this.hitDone && p && overlap(th.box, p)) { if (p.damage(2, this)) this.hitDone = true; }
    }

    // ----- 1페이즈 -----
    startP1Attack() {
      const pk = this.pick([['bolts', 4], ['ring', 2.5], ['beam', 2.5]]);
      this.cur = pk; this.setState('p1cast'); this.cast = true;
      if (pk === 'bolts') this.queueBolts(false);
      else if (pk === 'ring') { hum(); this.ringPending = .7; }
      else if (pk === 'beam') {
        const p = World.player, a = this.arena, mid = (a.x0 + a.x1) / 2, left = p && p.cx < mid;
        this.beam = { t: 0, tele: .95, dur: 1.4, x0: mid, x1: left ? a.x0 + 30 : a.x1 - 30, tx: mid }; hum();
      }
    }
    startTransition() {
      this.marks = []; this.queue = []; this.waves = []; this.beam = null; this.chain = null;
      this.cast = false; this.setState('transition'); this.invul = true;
      sfx('quake'); World.shake(8, .7);
    }

    // ----- 2페이즈 -----
    startP2Attack() {
      const pk = this.pick([['step', 4], ['bolts', 3], ['ring', 2], ['chain', 2.5], ['beam', 1.5]]);
      this.cur = pk;
      if (pk === 'step') { this.setState('stepOut'); sfx('blink'); }
      else {
        this.setState('cast2'); this.cast = true; this.facePlayer();
        if (pk === 'bolts') this.queueBolts(true);
        else if (pk === 'ring') { hum(); this.ringPending = .5; this.ring2 = true; }
        else if (pk === 'beam') { const a = this.arena, p = World.player, l2r = p && p.cx > (a.x0 + a.x1) / 2; this.beam = { t: 0, tele: 1.0, dur: 1.8, x0: l2r ? a.x0 + 30 : a.x1 - 30, x1: l2r ? a.x1 - 30 : a.x0 + 30, tx: l2r ? a.x0 + 30 : a.x1 - 30 }; hum(); }
        else if (pk === 'chain') {
          const a = this.arena, gy = this.gy, lowFirst = Math.random() < .5;
          const L = { y: gy - 26, low: true }, Hh = { y: gy - 104, low: false };
          const f = lowFirst ? L : Hh, s = lowFirst ? Hh : L;
          this.chain = { xs: [a.x0 + 40, (a.x0 + a.x1) / 2, a.x1 - 40], y: f.y, low: f.low, t: 0, tele: .9, dur: .8, on: false, hit: false, next: { ...s, tele: .75 } };
          sfx('warn');
        }
      }
    }
    toGap() { this.setState('gap'); this.gapDur = rand(.5, .8); this.cast = false; this.spear = undefined; this.glow = false; this.thrust = null; }

    update(dt) {
      Entity.prototype.update.call(this, dt);
      const p = World.player, a = this.arena;
      this.st += dt;
      this.invul = !this.active || this.down || this.state === 'transition' || this.alpha < .3 ||
        (!this.phase2 && !(this.state === 'window' || (this.state === 'descend' && this.st > .4)));
      this.updateHazards(dt);
      if (this.ringPending !== undefined && this.ringPending !== null) {
        this.ringPending -= dt;
        if (this.ringPending <= 0) {
          this.ringPending = null; zap(true); World.shake(5, .2);
          const ox = this.phase2 ? this.cx : this.homeX;
          this.waves.push({ x: ox, dir: 1, sp: 420, t: 0, delay: 0 }, { x: ox, dir: -1, sp: 420, t: 0, delay: 0 });
          if (this.ring2) { this.waves.push({ x: ox, dir: 1, sp: 420, t: 0, delay: .55 }, { x: ox, dir: -1, sp: 420, t: 0, delay: .55 }); this.ring2 = false; }
        }
      }
      if (!this.phase2) {
        this.throneY = this.state === 'descend' ? lerp(this.highY, this.lowY, easeInOut(clamp(this.st / .6, 0, 1)))
          : this.state === 'window' ? this.lowY + Math.sin(this.t * 2) * 3
          : this.state === 'ascend' ? lerp(this.lowY, this.highY, easeInOut(clamp(this.st / .6, 0, 1)))
          : this.state === 'transition' ? this.throneY : this.highY + Math.sin(this.t * 1.2) * 6;
        if (this.state !== 'transition' || this.st < .7) this.syncSeat();
        this.facePlayer();
      }
      switch (this.state) {
        case 'idle': if (this.active) this.setState(this.phase2 ? 'gap' : 'p1wait'); break;
        case 'down': this.cast = false; this.spear = undefined; break;
        // --- 1페이즈 ---
        case 'p1wait': if (this.st > .85) this.startP1Attack(); break;
        case 'p1cast':
          if (this.st > .6) this.cast = false;
          if (this.st > .8 && this.hazardsIdle() && this.ringPending == null) {
            this.atkCount++;
            if (this.atkCount % 2 === 0) { this.setState('descend'); if (Audio2.ac) Audio2.tone(330, .6, 'sine', .06, 160); }
            else this.setState('p1wait');
          }
          break;
        case 'descend': if (this.st >= .6) this.setState('window'); break;
        case 'window':
          if (this.st > 1.7 && !this.winBolt) { this.winBolt = true; this.queue.push({ at: 0, x: null, tele: .8 }); this.qT = 0; }
          if (this.st >= 2.9) { this.winBolt = false; this.setState('ascend'); }
          break;
        case 'ascend': if (this.st >= .6) this.setState('p1wait'); break;
        case 'transition':
          if (this.st < .7) { if (Math.random() < .5) Particles.add({ x: this.homeX + rand(-30, 30), y: this.throneY + rand(-90, 20), vx: rand(-40, 40), vy: rand(-60, 20), life: .5, size: 3, color: GOLD, glow: true }); }
          else if (this.throneOn) {
            this.throneOn = false; this.phase2 = true; UI.flash('#ffffff', .9); zap(true); sfx('boom'); World.shake(12, .5);
            for (let i = 0; i < 40; i++) { const an = i / 40 * Math.PI * 2, sp = rand(120, 420); Particles.add({ x: this.homeX, y: this.throneY - 40, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rand(.5, 1), size: rand(3, 6), color: i % 3 ? '#f4f2ec' : (i % 2 ? GOLD : BOLT), glow: true, g: 200 }); }
            this.vy = 0;
          }
          if (!this.throneOn) {
            // 천천히 지상으로 강림
            this.vy = Math.min(this.vy + 900 * dt, 520); this.y += this.vy * dt;
            if (this.y + this.h >= this.gy) { this.landGround(); if (!this.landed) { this.landed = true; World.shake(6, .25); Particles.burst(this.cx, this.gy, 18, { color: BOLT, glow: true, max: 260 }); } }
            if (this.landed && this.st > 2.1) { UI.bubble(this, '…왜 진작 막지 않았느냐고 묻고 싶은 얼굴이군.', 3); this.toGap(); }
          }
          break;
        // --- 2페이즈 ---
        case 'gap': {
          this.facePlayer();
          const d = p ? p.cx - this.cx : 0;
          this.walk = Math.abs(d) > 300;
          if (this.walk) this.x = clamp(this.x + sign(d) * 55 * dt, a.x0, a.x1 - this.w);
          if (this.st >= this.gapDur) { this.walk = false; this.startP2Attack(); }
          break;
        }
        case 'cast2':
          if (this.st > .5) this.cast = false;
          if (this.st > .7 && this.hazardsIdle() && this.ringPending == null) { this.setState('recover'); this.recDur = .6; }
          break;
        case 'stepOut':
          this.alpha = Math.max(0, 1 - this.st / .25);
          if (this.st >= .25) {
            const side = Math.random() < .5 ? -1 : 1, tx = clamp((p ? p.cx : this.cx) + side * 150, a.x0 + 30, a.x1 - 30);
            this.ghost = { x: tx }; this.setState('stepMark');
          }
          break;
        case 'stepMark':
          if (this.st >= .4) {
            this.x = this.ghost.x - this.w / 2; this.y = this.gy - this.h; this.ghost = null; this.alpha = 1;
            Particles.burst(this.cx, this.cy, 14, { color: BOLT, glow: true, max: 220 }); sfx('blink');
            this.facePlayer(); this.spear = 0; this.setState('thrustTele');
          }
          break;
        case 'thrustTele':
          this.glow = true; this.spear = 0;
          if (this.st >= .5) { this.setState('thrust'); zap(false); }
          break;
        case 'thrust': {
          this.spear = clamp(this.st / .1, 0, 1);
          const L = 230, box = { x: this.face > 0 ? this.cx : this.cx - L, y: this.feet - 58, w: L, h: 34 };
          this.thrust = { box, active: this.st < .18 };
          if (this.st >= .3) { this.thrust = null; this.glow = false; this.setState('recover'); this.recDur = 1.0; }
          break;
        }
        case 'recover':
          this.cast = false; this.glow = false;
          if (this.st > .25) this.spear = undefined;
          if (this.st >= this.recDur) this.toGap();
          break;
      }
    }

    draw(c) {
      const gy = this.gy, t = this.t, lv = World.lv;
      // 낙뢰 예고 · 낙뢰
      for (const m of this.marks) {
        if (m.t < m.tele) {
          const k = m.t / m.tele, pulse = .5 + Math.sin(t * 30) * .3;
          c.save(); c.strokeStyle = `rgba(191,227,255,${.4 + k * .5})`; c.lineWidth = 2 + k * 2; c.shadowColor = BOLT_C; c.shadowBlur = 12;
          ell(c, m.x, gy - 2, 30 - k * 10, 7 - k * 2); c.stroke();
          c.globalAlpha = .25 + k * .35 * pulse; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(m.x, 0); c.lineTo(m.x, gy - 8); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(90,168,255,${.08 + k * .14})`; c.fillRect(m.x - 26, gy - 160, 52, 158);
          c.restore();
        } else {
          const k = 1 - (m.t - m.tele) / .25;
          c.save(); c.globalAlpha = k; drawBolt(c, m.x + rand(-20, 20), World.cam.y - 10, m.x, gy, 5, BOLT, 12, 18);
          c.fillStyle = `rgba(220,240,255,${.5 * k})`; ell(c, m.x, gy - 4, 46, 12); c.fill(); c.restore();
        }
      }
      // 심판의 고리
      for (const w of this.waves) {
        if (w.delay > 0) continue;
        c.save(); c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(w.x - w.dir * 60, 0, w.x, 0);
        g.addColorStop(0, 'rgba(90,168,255,0)'); g.addColorStop(1, 'rgba(191,227,255,.85)');
        c.fillStyle = g; c.fillRect(Math.min(w.x, w.x - w.dir * 60), gy - 34, 60, 34);
        c.restore();
        drawBolt(c, w.x, gy - 34, w.x + w.dir * 4, gy, 3, BOLT, 5, 8);
      }
      // 부유석 빔
      const b = this.beam;
      if (b) {
        const o = stonePos(lv, World.t);
        if (b.t < b.tele) {
          const k = b.t / b.tele;
          c.save(); c.fillStyle = `rgba(90,168,255,${.07 + .1 * k})`;
          c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(b.x0, gy); c.lineTo(b.x1, gy); c.closePath(); c.fill();
          c.strokeStyle = `rgba(191,227,255,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([12, 8]);
          c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(b.x0, gy); c.stroke(); c.setLineDash([]);
          // 진행 방향 화살표
          const dir = sign(b.x1 - b.x0), ax = lerp(b.x0, b.x1, .5);
          c.fillStyle = `rgba(191,227,255,${.5 + .4 * Math.sin(t * 20)})`;
          c.beginPath(); c.moveTo(ax + dir * 18, gy - 20); c.lineTo(ax - dir * 6, gy - 32); c.lineTo(ax - dir * 6, gy - 8); c.closePath(); c.fill();
          c.restore();
        } else {
          c.save(); c.globalCompositeOperation = 'lighter';
          c.strokeStyle = 'rgba(90,168,255,.45)'; c.lineWidth = 26; c.shadowColor = BOLT_C; c.shadowBlur = 30;
          c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(b.tx, gy); c.stroke();
          c.strokeStyle = 'rgba(235,248,255,.95)'; c.lineWidth = 7; c.stroke();
          c.restore();
        }
      }
      // 연쇄 번개
      const ch = this.chain;
      if (ch) {
        for (const x of ch.xs) {
          c.save(); c.fillStyle = GOLD; c.fillRect(x - 3, gy - 130, 6, 130);
          c.fillStyle = BOLT; c.shadowColor = BOLT_C; c.shadowBlur = 16; ell(c, x, gy - 134, 7, 7); c.fill(); c.restore();
        }
        if (!ch.on) {
          const k = ch.t / ch.tele;
          c.save(); c.strokeStyle = `rgba(191,227,255,${.3 + .6 * k})`; c.lineWidth = 2; c.setLineDash([10, 8]);
          c.beginPath(); c.moveTo(ch.xs[0], ch.y); c.lineTo(ch.xs[ch.xs.length - 1], ch.y); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(191,227,255,${.6 + .4 * Math.sin(t * 20)})`; c.font = font(15, true); c.textAlign = 'center';
          for (let i = 0; i < ch.xs.length - 1; i++) c.fillText(ch.low ? '▲ 점프' : '▼ 지상', (ch.xs[i] + ch.xs[i + 1]) / 2, ch.y - 14);
          c.restore();
        } else for (let i = 0; i < ch.xs.length - 1; i++) drawBolt(c, ch.xs[i], ch.y, ch.xs[i + 1], ch.y, 3.5, BOLT, 16, 10);
      }
      // 찌르기 예고
      if (this.state === 'thrustTele') {
        const k = this.st / .5, y = this.feet - 41;
        c.save(); c.strokeStyle = `rgba(191,227,255,${.3 + .6 * k})`; c.lineWidth = 3; c.shadowColor = BOLT_C; c.shadowBlur = 12; c.setLineDash([16, 8]);
        c.beginPath(); c.moveTo(this.cx, y); c.lineTo(this.cx + this.face * 230, y); c.stroke(); c.restore();
      }
      if (this.state === 'thrust' && this.st < .2) {
        const y = this.feet - 41; drawBolt(c, this.cx + this.face * 50, y, this.cx + this.face * 230, y, 4, BOLT, 8, 8);
      }
      // 순간이동 목표 잔상
      if (this.ghost) {
        c.save(); c.globalAlpha = .3 + .25 * Math.sin(t * 30); c.filter = 'brightness(1.6) hue-rotate(180deg)';
        drawArgean(c, this.ghost.x, gy, World.player && World.player.cx > this.ghost.x ? 1 : -1, { t, spear: 0 }); c.restore(); c.filter = 'none';
      }
      // 옥좌 + 본체
      if (!this.phase2 || (this.state === 'transition' && this.throneOn)) {
        const shake = this.state === 'transition' ? rand(-3, 3) : 0;
        drawThrone(c, this.homeX + shake, this.throneY, t);
        drawArgean(c, this.homeX + shake, this.throneY, this.face, { t, sit: true, cast: this.cast, flash: this.flashT > 0 });
        // 높이 있을 때의 장벽
        if (this.invul && this.active && !this.down) {
          c.save(); c.strokeStyle = `rgba(90,168,255,${.35 + .15 * Math.sin(t * 4)})`; c.lineWidth = 2; c.shadowColor = BOLT_C; c.shadowBlur = 14;
          ell(c, this.homeX, this.throneY - 40, 62, 74); c.stroke(); c.restore();
        }
        if (this.state === 'window') {
          c.save(); c.fillStyle = `rgba(255,224,138,${.6 + .4 * Math.sin(t * 8)})`; c.font = font(14, true); c.textAlign = 'center';
          c.fillText('지금이야!', this.homeX, this.throneY - 120); c.restore();
        }
      } else {
        if (this.alpha > .05) drawShadow(c, this.cx, gy, 20);
        if (this.down) { c.save(); c.translate(this.cx, this.feet); drawArgean(c, 0, 0, this.face, { t, down: true }); c.restore(); }
        else drawArgean(c, this.cx, this.feet, this.face, { t, spear: this.spear, glow: this.glow, cast: this.cast, alpha: this.alpha, walk: this.walk, flash: this.flashT > 0 });
      }
    }
  }

  // ===== 테마: 제니스 정상 =====
  let marbleTile = null;
  function getMarble() {
    if (marbleTile) return marbleTile;
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120;
    const d = cv.getContext('2d');
    const g = d.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#f1f3f8'); g.addColorStop(1, '#d6dbe6');
    d.fillStyle = g; d.fillRect(0, 0, 160, 120);
    d.strokeStyle = 'rgba(150,160,185,.35)'; d.lineWidth = 1;
    for (let i = 0; i < 6; i++) { d.beginPath(); let x = hr(i) * 160, y = hr(i + 9) * 120; d.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (hr(i * 7 + k) - .5) * 60; y += (hr(i * 3 + k + 2) - .3) * 30; d.lineTo(x, y); } d.stroke(); }
    d.strokeStyle = 'rgba(168,132,58,.55)'; d.lineWidth = 2; d.strokeRect(1, 1, 158, 118);
    d.fillStyle = 'rgba(217,178,90,.6)'; d.beginPath(); d.moveTo(80, 50); d.lineTo(90, 60); d.lineTo(80, 70); d.lineTo(70, 60); d.closePath(); d.fill();
    marbleTile = cv; return cv;
  }
  function drawOcta(c, x, y, s, t, col = BOLT_C) {
    c.save(); c.translate(x, y);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 3.2);
    g.addColorStop(0, 'rgba(90,168,255,.45)'); g.addColorStop(1, 'rgba(90,168,255,0)');
    c.fillStyle = g; c.fillRect(-s * 3.2, -s * 3.2, s * 6.4, s * 6.4);
    const w = s * .62 * (0.8 + .2 * Math.cos(t * .7));
    c.shadowColor = col; c.shadowBlur = 30;
    c.fillStyle = '#3d7fd6'; c.beginPath(); c.moveTo(0, -s); c.lineTo(w, 0); c.lineTo(0, s); c.lineTo(-w, 0); c.closePath(); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(200,230,255,.55)'; c.beginPath(); c.moveTo(0, -s); c.lineTo(w * .35, 0); c.lineTo(0, s); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(230,245,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.stroke();
    c.restore();
  }
  function drawThroneSil(c, x, y, s, col) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x - 16 * s, y); c.lineTo(x - 16 * s, y - 50 * s); c.quadraticCurveTo(x, y - 74 * s, x + 16 * s, y - 50 * s); c.lineTo(x + 16 * s, y); c.closePath(); c.fill();
    c.fillRect(x - 22 * s, y - 6 * s, 44 * s, 8 * s);
  }

  THEMES.summit = {
    bg(c, cam, t, lv, world) {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a1530'); g.addColorStop(.45, '#24406f'); g.addColorStop(.75, '#8fa6cf'); g.addColorStop(1, '#dfe7f4');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 먼 번개 섬광
      const cyc = (t * .37) % 1, seed = Math.floor(t * .37);
      if (cyc < .06) {
        const fx = hr(seed) * W, fl = 1 - cyc / .06;
        c.fillStyle = `rgba(200,225,255,${.18 * fl})`; c.fillRect(0, 0, W, H);
        c.save(); c.globalAlpha = fl * .8; drawBolt(c, fx, 0, fx + (hr(seed + 3) - .5) * 120, 220 + hr(seed + 5) * 80, 2, '#dbeaff', 9, 16); c.restore();
      }
      // 폭풍 구름 (위)
      for (let L = 0; L < 2; L++) {
        const par = .08 + L * .08, off = -(cam.x * par + t * (6 + L * 5)) % 260;
        c.fillStyle = L ? 'rgba(18,28,56,.75)' : 'rgba(30,44,80,.6)';
        for (let i = -1; i < 7; i++) { const x = off + i * 260, y = 30 + L * 40 + hr(i + L * 20) * 30; ell(c, x + 130, y, 170, 40 + hr(i + 4) * 18); c.fill(); }
      }
      // 다섯 옥좌 (반원, 가운데가 가장 큼)
      const bx = W / 2 - cam.x * .18 + (lv.w / 2) * .18 - W * .18 * 0, by = 470 - cam.y * .1;
      const col = 'rgba(214,222,240,.55)';
      c.fillStyle = 'rgba(200,210,232,.35)'; ell(c, bx, by + 6, 330, 26); c.fill();
      const pos = [[-260, 0, .9], [-140, -28, 1.05], [0, -46, 1.5], [140, -28, 1.05], [260, 0, .9]];
      for (const [dx, dy, s] of pos) drawThroneSil(c, bx + dx, by + dy, s, col);
      const gems = ['#6dff9a', '#ffd166', '#5aa8ff', '#ff5d6c', '#2c3e7a'];
      pos.forEach(([dx, dy, s], i) => { c.fillStyle = [gems[0], gems[1], gems[2], gems[3], gems[4]][i]; c.globalAlpha = .7; ell(c, bx + dx, by + dy - 66 * s, 3 * s, 4 * s); c.fill(); c.globalAlpha = 1; });
      // 구름 바다
      for (let L = 0; L < 3; L++) {
        const par = .25 + L * .2, yy = 540 + L * 40 - cam.y * .2, off = -(cam.x * par + t * (4 + L * 3)) % 220;
        c.fillStyle = `rgba(${236 - L * 10},${242 - L * 8},255,${.6 + L * .12})`;
        for (let i = -1; i < 8; i++) { ell(c, off + i * 220 + 110, yy + hr(i + L * 9) * 16, 150, 34 + hr(i + L) * 12); c.fill(); }
      }
    },
    world(c, cam, t, lv, world) {
      const x0 = cam.x - 40, x1 = cam.x + W + 40;
      // 푸른 부유석 (제니스 중심 상공)
      const sp = stonePos(lv, t);
      drawOcta(c, sp.x, sp.y, 54, t);
      // 대리석 바닥
      const pat = c.createPattern(getMarble(), 'repeat');
      for (const s of world.solids) {
        if (s.x + s.w < x0 || s.x > x1) continue;
        const top = Math.max(s.y, cam.y - 20), bot = Math.min(s.y + s.h, cam.y + H + 20);
        if (bot <= top) continue;
        c.save(); c.translate(0, s.y); c.fillStyle = pat; c.fillRect(s.x, top - s.y, s.w, bot - top); c.restore();
        c.fillStyle = GOLD; c.fillRect(s.x, s.y, s.w, 4);
        c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(s.x, s.y + 4, s.w, 2);
      }
      // 기둥 (양 끝)
      for (const px of [30, lv.w - 30]) {
        if (px < x0 - 60 || px > x1 + 60) continue;
        const gy = lv.ground ?? 600;
        c.fillStyle = '#e6e9f1'; c.fillRect(px - 22, gy - 300, 44, 300);
        c.fillStyle = 'rgba(150,160,185,.35)'; for (let k = -14; k <= 14; k += 10) c.fillRect(px + k, gy - 290, 3, 280);
        c.fillStyle = GOLD; c.fillRect(px - 30, gy - 308, 60, 10); c.fillRect(px - 28, gy - 12, 56, 12);
      }
      // 떠 있는 대리석 발판
      for (const o of world.oneway) {
        if (o.x + o.w < x0 || o.x > x1) continue;
        const gg = c.createRadialGradient(o.x + o.w / 2, o.y + 20, 2, o.x + o.w / 2, o.y + 20, o.w * .6);
        gg.addColorStop(0, 'rgba(90,168,255,.4)'); gg.addColorStop(1, 'rgba(90,168,255,0)');
        c.fillStyle = gg; c.fillRect(o.x - 20, o.y, o.w + 40, 60);
        c.fillStyle = '#eef1f7'; rrect(c, o.x, o.y, o.w, 14, 4); c.fill();
        c.fillStyle = GOLD; c.fillRect(o.x, o.y, o.w, 3);
        c.fillStyle = '#cfd5e2'; c.beginPath(); c.moveTo(o.x + 10, o.y + 14); c.lineTo(o.x + o.w - 10, o.y + 14); c.lineTo(o.x + o.w / 2, o.y + 30); c.closePath(); c.fill();
      }
      for (const l of world.ladders) { c.fillStyle = GOLD; c.fillRect(l.x, l.y, 4, l.h); c.fillRect(l.x + l.w - 4, l.y, 4, l.h); for (let y = l.y + 10; y < l.y + l.h; y += 22) c.fillRect(l.x, y, l.w, 3); }
    },
    fg(c, cam, t, lv, world) {
      const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H);
      g.addColorStop(0, 'rgba(10,20,48,0)'); g.addColorStop(1, 'rgba(10,20,48,.45)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 위에서 내려오는 빛줄기
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .06 + .03 * Math.sin(t * .8);
      c.fillStyle = '#bfe3ff';
      for (let i = 0; i < 3; i++) { const x = (lv.w / 2 - cam.x) + (i - 1) * 140; c.beginPath(); c.moveTo(x - 20, 0); c.lineTo(x + 20, 0); c.lineTo(x + 90 + i * 30, H); c.lineTo(x - 90 - i * 30, H); c.closePath(); c.fill(); }
      c.restore();
    },
  };

  // ===== 대화 초상 · 등록 =====
  SPK.argean = { name: '아르제안', color: '#cfe3ff', head: (c) => drawArgean(c, 0, 92, 1, { t: G.t }) };

  BOSSES.argean = {
    id: 'argean', order: 5, name: '아르제안', title: '데미우르고스 아르제안', ref: '제우스', place: '제니스 정상',
    desc: '다섯 왕좌의 정점에서 모든 것을 내려다보는 아에테르의 최고 권력자. 낙뢰와 푸른 부유석의 빛으로 심판한다.',
    stars: 5, theme: 'summit', music: 'boss', spawnX: 800, color: '#7fb8ff',
    cls: () => Argean,
    portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawArgean(c, 0, 0, -1, { t: G.t }); c.restore(); },
    intro: [
      ['argean', '여기까지 오는 길도, 네가 할 말도. 이미 알고 있다.'],
      ['argean', '그러니 증명해 보아라, 프로메. 오류가 아니라는 것을.'],
    ],
    outro: [['argean', '…그래. 그렇다면 이 결말은, 내가 보지 못한 것이군.']],
    level: { oneway: [[580, 470, 150], [870, 470, 150]] },
  };
})();

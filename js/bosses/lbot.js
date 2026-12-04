'use strict';
// ===== 이벤트 보스: 엘봇 (「L을 가져가」 밈) =====
(function () {
  const GYL = 600;
  const COL = { head: '#dfe3ea', headS: '#b9bfcb', torso: '#ff4f8b', torsoS: '#d23a6f', arm: '#ff7aa6', leg: '#2d3150', legS: '#22263f', L: '#ffd93d', shade: '#16161c' };

  // ----- 블록 아바타 그리기 -----
  function drawLBot(c, x, y, face, st = {}) {
    const t = st.t || 0, s = st.scale || 1;
    c.save(); c.translate(x, y); c.scale(face * s, s);
    if (st.alpha !== undefined) c.globalAlpha = st.alpha;
    if (st.flash) c.filter = 'brightness(2)';
    let hop = 0, tilt = 0, legA = 0, legB = 0, armL = 0, armR = 0, lHand = false;
    if (st.shimmy) {
      const k = t * 11;
      hop = Math.abs(Math.sin(k)) * 6; tilt = Math.sin(k * .5) * .18;
      armL = -2.2 + Math.sin(k) * 1.0; armR = -2.2 - Math.sin(k) * 1.0;
      legA = Math.sin(k) * .35; legB = -Math.sin(k) * .35;
    } else if (st.dance) {
      // 놀림 댄스: 이마에 L + 깡충깡충 다리 차기
      const k = t * 9;
      hop = Math.abs(Math.sin(k)) * 14;
      tilt = Math.sin(k) * .12;
      legA = Math.sin(k) > 0 ? -1.1 : 0.15; legB = Math.sin(k) > 0 ? 0.15 : 1.1;
      armR = -2.6 + Math.sin(k * 2) * .15; lHand = true;
      armL = 0.9 + Math.sin(k) * .9;
    } else if (st.walk) { const k = t * 10; legA = Math.sin(k) * .6; legB = -Math.sin(k) * .6; armL = -Math.sin(k) * .5; armR = Math.sin(k) * .5; }
    else if (st.throw) { armR = lerp(-2.2, 1.2, st.throw); }
    else if (st.crouch) { hop = -8 * st.crouch; armL = armR = -.8 * st.crouch; }
    else if (st.lpose) { armR = -2.6; lHand = true; }
    else if (st.down) { tilt = .5; hop = -18; }
    else { armL = Math.sin(t * 2) * .08; armR = -Math.sin(t * 2) * .08; }
    c.translate(0, -hop); c.rotate(tilt);
    // 다리
    const leg = (ox, a) => { c.save(); c.translate(ox, -30); c.rotate(a); c.fillStyle = COL.leg; c.fillRect(-7, 0, 14, 30); c.fillStyle = COL.legS; c.fillRect(-7, 24, 14, 6); c.restore(); };
    leg(-8, legA); leg(8, legB);
    // 몸통
    c.fillStyle = COL.torso; c.fillRect(-17, -64, 34, 36);
    c.fillStyle = COL.torsoS; c.fillRect(-17, -34, 34, 6);
    c.fillStyle = '#fff'; c.font = '900 16px sans-serif'; c.textAlign = 'center'; c.fillText('L', 0, -40); c.textAlign = 'left';
    // 팔
    const arm = (ox, a, hand) => {
      c.save(); c.translate(ox, -60); c.rotate(a);
      c.fillStyle = COL.arm; c.fillRect(-6, 0, 12, 30);
      c.fillStyle = COL.head; c.fillRect(-6, 28, 12, 8);
      if (hand) { c.fillStyle = COL.L; c.shadowColor = COL.L; c.shadowBlur = 12; c.fillRect(-6, 34, 4, 14); c.fillRect(-6, 34, 12, 4); c.shadowBlur = 0; }
      c.restore();
    };
    arm(-23, armL, false); arm(23, armR, lHand);
    // 머리 (큐브)
    c.fillStyle = COL.head; c.fillRect(-16, -96, 32, 32);
    c.fillStyle = COL.headS; c.fillRect(-16, -70, 32, 6);
    // 이마의 L
    c.fillStyle = COL.L; c.shadowColor = COL.L; c.shadowBlur = st.dance || st.lpose ? 16 : 6;
    c.fillRect(-6, -93, 4, 12); c.fillRect(-6, -84, 10, 3); c.shadowBlur = 0;
    // 선글라스 + 씩 웃는 입
    if (st.down) { c.fillStyle = COL.shade; c.font = '700 11px sans-serif'; c.fillText('x  x', -11, -74); }
    else {
      c.fillStyle = COL.shade; c.fillRect(-14, -80, 12, 7); c.fillRect(2, -80, 12, 7); c.fillRect(-2, -79, 4, 2);
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-12, -79, 4, 2); c.fillRect(4, -79, 4, 2);
      c.strokeStyle = COL.shade; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -69); c.quadraticCurveTo(2, -64, 9, -71); c.stroke();
    }
    c.restore(); c.filter = 'none';
  }

  // ----- 떠오르는 글자 -----
  class FText extends Entity {
    constructor(x, y, text, o = {}) { super(x, y, 1, 1); this.text = text; this.col = o.color || '#ffd93d'; this.size = o.size || 26; this.life = o.life || 1.2; this.vy = o.vy ?? -60; this.vx = o.vx || 0; this.z = 9; }
    update(dt) { super.update(dt); this.x += this.vx * dt; this.y += this.vy * dt; if (this.t > this.life) this.dead = true; }
    draw(c) {
      const k = this.t / this.life, pop = this.t < .15 ? easeOut(this.t / .15) * 1.25 : 1.25 - Math.min(.25, (this.t - .15) * 2);
      c.save(); c.globalAlpha = 1 - Math.max(0, k - .6) / .4; c.translate(this.x, this.y); c.scale(pop, pop);
      c.font = `900 ${this.size}px ${FONT}`; c.textAlign = 'center';
      c.lineWidth = 6; c.strokeStyle = '#1b1b24'; c.strokeText(this.text, 0, 0);
      c.fillStyle = this.col; c.fillText(this.text, 0, 0);
      c.restore();
    }
  }

  // L 도형 (부메랑 · 블록 공용)
  function drawLShape(c, s, col, glow) {
    c.fillStyle = col; if (glow) { c.shadowColor = col; c.shadowBlur = 14; }
    c.fillRect(-s, -s * 1.5, s * .8, s * 3); c.fillRect(-s, s * .7, s * 2, s * .8);
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-s + 2, -s * 1.5 + 2, s * .25, s * 2.6);
  }

  // L자 부메랑
  class LBoomerang extends Entity {
    constructor(boss, dir) { super(boss.cx - 18, boss.y + 30, 36, 36); this.boss = boss; this.dir = dir; this.vx = dir * 720; this.hit = 0; this.ret = false; this.z = 6; }
    update(dt) {
      super.update(dt);
      if (!this.ret) { this.vx -= this.dir * 900 * dt; if (Math.sign(this.vx) !== this.dir) this.ret = true; }
      else { const dx = this.boss.cx - this.cx, dy = this.boss.cy - this.cy, d = Math.hypot(dx, dy); this.vx = dx / d * 760; this.vy = dy / d * 760; if (d < 30) this.dead = true; }
      this.x += this.vx * dt; this.y += this.vy * dt;
      const p = World.player; this.hit -= dt;
      if (this.hit <= 0 && overlap(this, p)) { if (this.boss.hitP(2, this)) this.hit = .5; }
      if (this.boss.down) this.dead = true;
    }
    draw(c) { c.save(); c.translate(this.cx, this.cy); c.rotate(this.t * 16); drawLShape(c, 12, '#ffd93d', true); c.restore(); }
  }

  // 떨어지는 L 블록
  class LBlock extends Entity {
    constructor(boss, x) { super(x - 26, -140, 52, 64); this.boss = boss; this.warn = .7; this.vy = 0; this.col = ['#ff4f8b', '#4fc3ff', '#7dff6a', '#ffd93d'][Math.floor(rand(0, 4))]; this.z = 6; }
    update(dt) {
      super.update(dt);
      if (this.warn > 0) { this.warn -= dt; return; }
      this.vy += 2600 * dt; this.y += this.vy * dt;
      const p = World.player;
      if (!this.hitDone && overlap(this, p)) { this.hitDone = true; this.boss.hitP(2, this); }
      if (this.y + this.h >= GYL) { this.dead = true; sfx('land'); World.shake(4, .12); Particles.burst(this.cx, GYL - 10, 14, { color: this.col, g: 700, max: 260, size: 6 }); }
    }
    draw(c) {
      if (this.warn > 0 || this.y < GYL - 200) { const k = 1 - Math.max(0, this.warn) / .7; c.fillStyle = `rgba(255,217,61,${.25 + .35 * k})`; ell(c, this.cx, GYL, 18 + 16 * k, 5); c.fill(); }
      c.save(); c.translate(this.cx, this.cy); drawLShape(c, 16, this.col, false); c.restore();
    }
  }

  // 바닥 충격파
  class Shock extends Entity {
    constructor(boss, x, dir) { super(x - 14, GYL - 26, 28, 26); this.boss = boss; this.vx = dir * 520; this.life = 1.6; this.z = 6; }
    update(dt) {
      super.update(dt); this.x += this.vx * dt; if (this.t > this.life || this.x < 40 || this.x > World.lv.w - 40) this.dead = true;
      if (!this.hitDone && overlap(this, World.player)) { this.hitDone = true; this.boss.hitP(2, this); }
    }
    draw(c) { c.save(); c.globalAlpha = 1 - this.t / this.life; c.fillStyle = '#ffd93d'; c.shadowColor = '#ffd93d'; c.shadowBlur = 14; c.beginPath(); c.moveTo(this.x, GYL); c.lineTo(this.cx, GYL - 26); c.lineTo(this.x + this.w, GYL); c.fill(); c.restore(); }
  }

  // 거대 L 레이저 (세로 → 바닥 가로)
  class LLaser extends Entity {
    constructor(boss, x, dir) { super(0, 0, 1, 1); this.boss = boss; this.lx = x; this.dir = dir; this.warn = .85; this.beam = .4; this.z = 7; sfx('warn'); }
    update(dt) {
      super.update(dt);
      if (this.t > this.warn && !this.fired) { this.fired = true; sfx('snipe'); World.shake(8, .3); UI.flash('#fff3a0', .25); }
      if (this.fired && this.t < this.warn + this.beam) {
        const p = World.player;
        const v = { x: this.lx - 22, y: 0, w: 44, h: GYL }, hz = { x: this.dir > 0 ? this.lx : this.lx - 520, y: GYL - 40, w: 520, h: 40 };
        if (!this.hitDone && (overlap(p, v) || overlap(p, hz))) { this.hitDone = true; this.boss.hitP(2, this); }
      }
      if (this.t > this.warn + this.beam + .1 || this.boss.down) this.dead = true;
    }
    draw(c) {
      const x0 = this.dir > 0 ? this.lx : this.lx - 520;
      if (!this.fired) {
        const a = .3 + .5 * Math.abs(Math.sin(this.t * 18));
        c.strokeStyle = `rgba(255,217,61,${a})`; c.lineWidth = 2; c.setLineDash([12, 8]);
        c.beginPath(); c.moveTo(this.lx, 0); c.lineTo(this.lx, GYL - 20); c.lineTo(this.lx + this.dir * 520, GYL - 20); c.stroke(); c.setLineDash([]);
        c.fillStyle = `rgba(255,217,61,${a * .25})`; c.fillRect(this.lx - 22, 0, 44, GYL); c.fillRect(x0, GYL - 40, 520, 40);
        return;
      }
      const k = 1 - (this.t - this.warn) / this.beam;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, k);
      const g = c.createLinearGradient(this.lx - 22, 0, this.lx + 22, 0); g.addColorStop(0, 'rgba(255,217,61,0)'); g.addColorStop(.5, '#fffbe0'); g.addColorStop(1, 'rgba(255,217,61,0)');
      c.fillStyle = g; c.fillRect(this.lx - 22, 0, 44, GYL);
      const g2 = c.createLinearGradient(0, GYL - 40, 0, GYL); g2.addColorStop(0, 'rgba(255,217,61,0)'); g2.addColorStop(.5, '#fffbe0'); g2.addColorStop(1, 'rgba(255,217,61,0)');
      c.fillStyle = g2; c.fillRect(x0, GYL - 40, 520, 40);
      c.restore();
    }
  }

  // 꿀단지: 포물선 → 바닥에 끈적한 꿀 웅덩이 (이동 · 점프 느려짐)
  class HoneyJar extends Entity {
    constructor(boss, tx) { super(boss.cx - 10, boss.y + 10, 20, 22); this.boss = boss; const T = .85; this.vx = (tx - boss.cx) / T; this.vy = -(GYL - boss.y) / T - 380; this.z = 6; }
    update(dt) {
      super.update(dt); this.vy += 1100 * dt; this.x += this.vx * dt; this.y += this.vy * dt;
      if (!this.hitDone && overlap(this, World.player)) { this.hitDone = true; this.boss.hitP(1, this); }
      if (this.y + this.h >= GYL) { this.dead = true; World.add(new HoneyPuddle(this.boss, this.cx)); Particles.burst(this.cx, GYL - 6, 12, { color: '#ffb43d', g: 700, max: 200 }); sfx('land'); }
      if (this.boss.down) this.dead = true;
    }
    draw(c) {
      c.save(); c.translate(this.cx, this.cy); c.rotate(this.t * 8);
      c.fillStyle = '#ffb43d'; rrect(c, -9, -8, 18, 18, 5); c.fill();
      c.fillStyle = '#c8812a'; c.fillRect(-10, -11, 20, 5);
      c.fillStyle = '#fff'; c.font = '700 7px sans-serif'; c.textAlign = 'center'; c.fillText('HONEY', 0, 4); c.restore();
    }
  }
  class HoneyPuddle extends Entity {
    constructor(boss, x) { super(x - 60, GYL - 10, 120, 12); this.boss = boss; this.life = 4.5; this.z = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player;
      if (p.onGround && p.cx > this.x && p.cx < this.x + this.w && Math.abs(p.feet - GYL) < 4) p.stickyT = .12;
      if (this.t > this.life || this.boss.down) this.dead = true;
    }
    draw(c) {
      const a = Math.min(1, (this.life - this.t) * 2);
      c.save(); c.globalAlpha = a * .9;
      const g = c.createLinearGradient(0, GYL - 8, 0, GYL + 4); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, '#d9902a');
      c.fillStyle = g; ell(c, this.cx, GYL - 1, this.w / 2, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, this.cx - 20, GYL - 4, 14, 2); c.fill();
      for (let i = 0; i < 3; i++) { const bx = this.x + 20 + i * 40, by = GYL - 6 - Math.abs(Math.sin(this.t * 3 + i)) * 4; c.fillStyle = '#ffcf6a'; ell(c, bx, by, 3, 3); c.fill(); }
      c.restore();
    }
  }
  // 크림치즈 덩어리: 통통 튀며 굴러옴
  class CheeseBlob extends Entity {
    constructor(boss, tx) { super(boss.cx - 14, boss.y + 10, 28, 22); this.boss = boss; const T = .8; this.vx = (tx - boss.cx) / T; this.vy = -(GYL - boss.y) / T - 340; this.bounce = 0; this.z = 6; }
    update(dt) {
      super.update(dt); this.vy += 1100 * dt; this.x += this.vx * dt; this.y += this.vy * dt;
      if (this.y + this.h >= GYL) { this.y = GYL - this.h; this.vy = -360 * Math.pow(.6, this.bounce); this.vx *= .8; this.bounce++; sfx('land'); if (this.bounce > 3) { this.dead = true; Particles.burst(this.cx, GYL - 8, 10, { color: '#fff8e1', g: 600, max: 180 }); } }
      if (!this.hitDone && overlap(this, World.player)) { this.hitDone = true; this.boss.hitP(1, this); }
      if (this.boss.down || this.x < 0 || this.x > World.lv.w) this.dead = true;
    }
    draw(c) {
      c.save(); c.translate(this.cx, this.cy); const sq = 1 + Math.max(0, .25 - Math.abs(this.vy) / 1600);
      c.scale(sq, 1 / sq);
      c.fillStyle = '#fff8e1'; c.beginPath(); c.moveTo(-14, 10); c.quadraticCurveTo(-16, -10, 0, -11); c.quadraticCurveTo(16, -10, 14, 10); c.closePath(); c.fill();
      c.strokeStyle = '#e8dcbf'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#ffb43d'; c.beginPath(); c.moveTo(-6, -9); c.quadraticCurveTo(0, -4, 6, -9); c.quadraticCurveTo(4, 0, 0, 2); c.quadraticCurveTo(-4, 0, -6, -9); c.fill();
      c.restore();
    }
  }

  // 미니 엘봇 (2페이즈)
  class MiniL extends Enemy {
    constructor(boss, x) { super(x - 14, GYL - 50, 28, 50, 3); this.boss = boss; this.atk = 0; this.danceT = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player, d = p.cx - this.cx;
      if (this.danceT > 0) { this.danceT -= dt; this.vx = 0; }
      else { this.face = sign(d); this.vx = Math.abs(d) > 30 ? this.face * 150 : 0; }
      this.vy += GRAV * dt; moveBody(this, dt);
      this.atk -= dt;
      if (this.atk <= 0 && overlap(this, p) && this.danceT <= 0) { this.atk = 1.2; if (p.damage(1, this)) { this.danceT = 1.2; World.add(new FText(this.cx, this.y - 20, Math.random() < .5 ? 'L!' : '크림치즈~', { size: 20, color: '#ffb43d' })); sfx('taunt'); } }
      if (this.boss.down) this.dead = true;
    }
    draw(c) { drawLBot(c, this.cx, this.feet, this.face, { t: this.t, scale: .55, walk: Math.abs(this.vx) > 5, dance: this.danceT > 0, flash: this.flashT > 0 }); }
  }

  // ----- 엘봇전 노래 (특정 상황에서만 흘러나옴) -----
  // 재생 시점: ① 엘봇의 공격에 맞았을 때(놀림 댄스) ② 크림치즈허니 타임 ③ 2페이즈 진입 ④ 프로메가 쓰러졌을 때
  // assets/event/ 에 음원(l_song.mp3 / .m4a / .ogg / .wav)을 넣으면 그 노래가, 없으면 합성 놀림 멜로디가 나온다.
  // 노래가 나오는 동안 배경음은 작아진다.
  const Song = { el: null, ok: false, left: 0 };
  (function loadSong(i) {
    const names = ['l_song.mp3', 'l_song.m4a', 'l_song.ogg', 'l_song.wav'];
    if (i >= names.length) return;
    const a = new Audio(); a.loop = true; a.preload = 'auto';
    a.addEventListener('canplaythrough', () => { if (!Song.ok) { Song.el = a; Song.ok = true; } }, { once: true });
    a.addEventListener('error', () => loadSong(i + 1), { once: true });
    a.src = 'assets/event/' + names[i];
  })(0);
  // 음원이 없을 때: 누구나 아는 놀림 선율(솔-미-솔-미-라-솔-미)을 합성
  function jingle() {
    if (!Audio2.ac) return;
    [67, 64, 67, 64, 69, 67, 64].forEach((n, i) => { Audio2.tone(N(n), .16, 'square', .09, 0, i * .19); Audio2.tone(N(n + 12), .16, 'triangle', .04, 0, i * .19); });
  }
  function cueSong(sec) {
    if (Song.left <= 0 && !Song.ok) jingle();
    Song.left = Math.max(Song.left, sec);
  }
  setInterval(() => {
    const b = World.boss, live = G.scene === GameScene && b && b.isLBot && !UI.pause;
    if (live && World.player && World.player.downed) Song.left = Math.max(Song.left, 1);
    const on = live && Song.left > 0;
    if (on) Song.left -= .15;
    if (Audio2.bgmG) Audio2.bgmG.gain.value = Audio2.vol.bgm * (on ? .3 : 1);
    if (!Song.ok) return;
    Song.el.volume = clamp(Audio2.vol.bgm * 1.6, 0, 1);
    if (on) { if (Song.el.paused) Song.el.play().catch(() => { }); }
    else if (!Song.el.paused) Song.el.pause();
  }, 150);

  // ----- 엘봇 본체 -----
  class LBot extends Enemy {
    constructor(x, feetY) {
      super(x - 20, feetY - 96, 40, 96, 165);
      this.title = '이벤트 보스 · 엘봇'; this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
      this.z = 1; this.heavy = true; this.isLBot = true; Song.left = 0; if (Song.ok) Song.el.currentTime = 0; this.state = 'idle'; this.st = 0; this.cd = 1; this.face = -1; this.hats = 0; this.last = []; this.tauntCount = 0;
    }
    bubblePos() { return { x: this.cx, y: this.y - 40 }; }
    // 플레이어에게 맞히면 → 놀림 댄스
    hitP(dmg, src) {
      const ok = World.player.damage(dmg, src || this);
      if (ok && !this.down) {
        this.tauntCount++;
        World.lHatT = 1.8;
        const cch = this.tauntCount % 2 === 0;
        World.add(new FText(World.player.cx, World.player.y - 40, cch ? '크림치즈허니~!' : 'L을 가져가!', { size: 30, life: 1.4, color: cch ? '#ffb43d' : '#ffd93d' }));
        this.danceKind = cch ? 'shimmy' : 'dance';
        if (this.state !== 'laser' && this.state !== 'slamAir') { this.state = 'dance'; this.st = 0; this.vx = 0; }
        sfx('taunt'); cueSong(2.4);
        for (let i = 0; i < 5; i++) World.add(new FText(this.cx + rand(-120, 120), this.y + rand(-40, 20), 'ㅋ'.repeat(2 + Math.floor(rand(0, 3))), { size: 16, color: '#ffffff', vy: -rand(40, 90), life: 1 }));
      }
      return ok;
    }
    hurt(dmg, src, o = {}) {
      if (!this.active || this.down) return;
      const vuln = this.state === 'dance';
      super.hurt(vuln ? dmg * 2 : dmg, src, o);
      if (vuln && !this.dead) World.add(new FText(this.cx, this.y - 20, '역관광!', { size: 20, color: '#7dff6a', life: .8 }));
    }
    onHurt() {
      if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0) {
        this.phase2 = true; this.state = 'p2intro'; this.st = 0; cueSong(3.6);
        UI.flash('#ffd93d', .5); World.shake(8, .4); sfx('alarm');
        World.add(new FText(this.cx, this.y - 60, 'L을 가져가!!', { size: 48, life: 2, vy: -20 }));
        for (let i = 0; i < 60; i++) Particles.add({ x: this.cx, y: this.cy, vx: rand(-420, 420), vy: rand(-520, -120), g: 600, life: rand(1, 2), size: rand(4, 7), color: ['#ff4f8b', '#4fc3ff', '#7dff6a', '#ffd93d'][i % 4], shrink: false });
        UI.bubble(this, '삐빅. 최신 밈 데이터 과부하. L을 가져가~ 크림치즈허니~!', 2.8);
      }
    }
    die() {
      if (this.down) return;
      this.hp = 0; this.down = true; this.active = false; this.state = 'down'; Song.left = 0;
      UI.flash('#ffffff', .8); World.shake(10, .4); World.hitstop = .3; sfx('boom');
      World.add(new FText(this.cx, this.y - 40, 'L 회수 완료', { size: 30, color: '#7dff6a', life: 2 }));
      for (const e of World.ents) if (e instanceof LBoomerang || e instanceof LBlock || e instanceof LLaser || e instanceof Shock || e instanceof MiniL || e instanceof HoneyJar || e instanceof HoneyPuddle || e instanceof CheeseBlob) e.dead = true;
    }
    pick() {
      const pool = this.phase2 ? ['boomerang', 'blocks', 'slam', 'laser', 'laser', 'minis', 'honey', 'honey'] : ['boomerang', 'blocks', 'slam', 'honey', 'boomerang', 'blocks'];
      let s; do { s = pool[Math.floor(rand(0, pool.length))]; } while (this.last.length >= 2 && this.last[0] === s && this.last[1] === s);
      if (s === 'minis' && World.ents.some(e => e instanceof MiniL && !e.dead)) s = 'laser';
      this.last.unshift(s); this.last.length = 2;
      return s;
    }
    update(dt) {
      super.update(dt);
      const p = World.player, ar = World.lv.arena || { x0: 60, x1: World.lv.w - 60 }, sp = this.phase2 ? 1.25 : 1;
      this.st += dt;
      if (World.lHatT > 0) World.lHatT -= dt;
      if (!this.active) { if (!this.down) this.face = p.cx > this.cx ? 1 : -1; this.vy += GRAV * dt; moveBody(this, dt); return; }
      switch (this.state) {
        case 'idle': {
          this.face = p.cx > this.cx ? 1 : -1;
          const d = p.cx - this.cx;
          this.vx = Math.abs(d) > 260 ? this.face * 140 * sp : Math.abs(d) < 140 ? -this.face * 120 : 0;
          this.cd -= dt * sp;
          if (this.cd <= 0) { this.state = this.pick(); this.st = 0; this.vx = 0; this.n = 0; }
          break;
        }
        case 'dance': // 놀림 댄스 — 이때 때리면 2배 피해
          this.vx = 0;
          if (this.st > 1.6) { this.state = 'idle'; this.cd = .5; }
          break;
        case 'boomerang':
          this.vx = 0; this.face = p.cx > this.cx ? 1 : -1;
          if (this.st > .45 && this.n < (this.phase2 ? 2 : 1)) { this.n++; World.add(new LBoomerang(this, this.face)); sfx('slash'); this.st = .1; }
          if (this.n >= (this.phase2 ? 2 : 1) && this.st > 1.2) { this.state = 'idle'; this.cd = rand(.7, 1.1); }
          break;
        case 'blocks':
          this.vx = 0;
          if (this.st > .35 && this.n < (this.phase2 ? 6 : 4)) {
            this.n++; this.st = .35 - (this.phase2 ? .22 : .3);
            const x = this.n === 1 ? p.cx : clamp(p.cx + rand(-260, 260), ar.x0 + 40, ar.x1 - 40);
            World.add(new LBlock(this, x));
          }
          if (this.n >= (this.phase2 ? 6 : 4) && this.st > 1) { this.state = 'idle'; this.cd = rand(.6, 1); }
          break;
        case 'slam':
          this.vx = 0;
          if (this.st > .45) { this.state = 'slamAir'; this.st = 0; this.tx = clamp(p.cx, ar.x0 + 30, ar.x1 - 30); this.sx = this.cx; sfx('jump'); }
          break;
        case 'slamAir': {
          const k = clamp(this.st / .7, 0, 1);
          this.x = lerp(this.sx, this.tx, k) - this.w / 2;
          this.y = GYL - this.h - Math.sin(k * Math.PI) * 260;
          this.vx = 0; this.vy = 0;
          if (k >= 1) {
            this.y = GYL - this.h; this.state = 'slamLand'; this.st = 0; sfx('boom'); World.shake(9, .3);
            World.add(new Shock(this, this.cx, 1)); World.add(new Shock(this, this.cx, -1));
            if (Math.abs(p.cx - this.cx) < 70 && p.onGround && Math.abs(p.feet - GYL) < 24) this.hitP(2, this);
          }
          return;
        }
        case 'slamLand': if (this.st > .8) { this.state = 'idle'; this.cd = rand(.5, .9); } break;
        case 'laser':
          this.vx = 0;
          if (this.st > .3 && !this.n) { this.n = 1; World.add(new LLaser(this, clamp(p.cx, ar.x0 + 40, ar.x1 - 40), p.cx > this.cx ? -1 : 1)); }
          if (this.st > 1.6) { this.state = 'idle'; this.cd = rand(.5, .8); }
          break;
        case 'minis':
          this.vx = 0;
          if (this.st > .5 && !this.n) { this.n = 1; World.add(new MiniL(this, clamp(this.cx - 120, ar.x0 + 30, ar.x1 - 30))); World.add(new MiniL(this, clamp(this.cx + 120, ar.x0 + 30, ar.x1 - 30))); sfx('taunt'); }
          if (this.st > 1.2) { this.state = 'idle'; this.cd = .8; }
          break;
        case 'honey': { // 크림치즈허니 타임: 셔플 춤 → 꿀단지 · 크림치즈 투척
          this.vx = 0; this.face = p.cx > this.cx ? 1 : -1;
          if (this.st < .05 && !this.n) { World.add(new FText(this.cx, this.y - 50, '크림치즈허니 타임!', { size: 28, color: '#ffb43d', life: 1.4, vy: -30 })); sfx('taunt'); this.n = 0.5; cueSong(3.2); }
          const total = this.phase2 ? 5 : 3;
          if (this.st > .7 && Math.floor(this.n) < total && this.st > .7 + (this.n - .5) * .28) {
            const i = Math.floor(this.n); this.n = i + 1.5;
            const tx = clamp(p.cx + (i - (total - 1) / 2) * 110, ar.x0 + 40, ar.x1 - 40);
            World.add(i % 2 === 0 ? new HoneyJar(this, tx) : new CheeseBlob(this, tx)); sfx('jump');
          }
          if (Math.floor(this.n) >= total && this.st > 2.4) { this.state = 'idle'; this.cd = rand(.6, 1); }
          break;
        }
        case 'p2intro': this.vx = 0; if (this.st > 1.4) { this.state = 'idle'; this.cd = .4; } break;
      }
      this.vy += GRAV * dt; moveBody(this, dt);
      this.x = clamp(this.x, ar.x0, ar.x1 - this.w);
    }
    draw(c) {
      drawShadow(c, this.cx, GYL, 26);
      const st = { t: this.t, flash: this.flashT > 0, down: this.down };
      if (this.state === 'dance' || this.state === 'p2intro' || (!this.active && !this.down)) st.dance = this.state === 'dance' || this.state === 'p2intro';
      if (this.state === 'dance' && this.danceKind === 'shimmy') { st.dance = false; st.shimmy = true; }
      if (this.state === 'honey') st.shimmy = true;
      if (!this.active && !this.down) st.lpose = true;
      if (this.state === 'idle') st.walk = Math.abs(this.vx) > 10;
      if (this.state === 'boomerang') st.throw = clamp(this.st / .45, 0, 1);
      if (this.state === 'slam' || this.state === 'slamLand') st.crouch = this.state === 'slam' ? clamp(this.st / .45, 0, 1) : clamp(1 - this.st / .4, 0, 1);
      if (this.state === 'blocks' || this.state === 'laser' || this.state === 'minis') st.lpose = true;
      drawLBot(c, this.cx, this.feet, this.face, st);
      if (Song.left > 0) { c.save(); c.textAlign = 'center'; c.font = `900 18px ${FONT}`; c.lineWidth = 4; c.strokeStyle = '#1b1b24'; const lyric = Math.floor(this.t * 2.2) % 2 ? '♪ 크림치즈허니~ ♪' : '♪ L을 가져가~ ♪'; const ly = this.y - 62 + Math.sin(this.t * 8) * 3; c.strokeText(lyric, this.cx, ly); c.fillStyle = '#ffd93d'; c.fillText(lyric, this.cx, ly); c.restore(); }
      if (this.state === 'dance') { c.save(); c.globalAlpha = .6 + Math.sin(this.t * 12) * .3; c.fillStyle = '#7dff6a'; c.font = font(14, true); c.textAlign = 'center'; c.fillText('지금이야! 2배 피해', this.cx, this.y - 34); c.restore(); }
      // 플레이어 머리 위 L
      if (World.lHatT > 0) {
        const p = World.player; c.save(); c.translate(p.cx, p.y - 30 + Math.sin(this.t * 10) * 3); c.globalAlpha = Math.min(1, World.lHatT * 2);
        drawLShape(c, 9, '#ffd93d', true); c.restore();
      }
    }
  }

  // ----- 경기장 테마 (블록 경기장) -----
  const hr = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  let studPat = null;
  function stud(c) {
    if (studPat) return studPat;
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const d = cv.getContext('2d');
    d.fillStyle = '#7d8696'; d.fillRect(0, 0, 32, 32);
    d.fillStyle = '#8b94a5'; d.beginPath(); d.arc(16, 16, 9, 0, Math.PI * 2); d.fill();
    d.fillStyle = '#a3acbc'; d.beginPath(); d.arc(14, 14, 6, 0, Math.PI * 2); d.fill();
    d.strokeStyle = 'rgba(0,0,0,.15)'; d.strokeRect(.5, .5, 31, 31);
    studPat = c.createPattern(cv, 'repeat'); return studPat;
  }
  THEMES.lbarena = {
    bg(c, cam, t) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb8ff'); g.addColorStop(1, '#bfe8ff');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 블록 구름
      for (let i = 0; i < 8; i++) {
        const x = ((hr(i) * 1800 - cam.x * .1 + t * 12) % 1700) - 200, y = 50 + hr(i + 9) * 160;
        c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x, y, 120, 30); c.fillRect(x + 24, y - 22, 70, 24); c.fillRect(x + 80, y - 10, 60, 20);
      }
      // 멀리 있는 알록달록 블록 탑 · 장애물 코스
      for (let i = 0; i < 12; i++) {
        const x = i * 170 - cam.x * .3 + hr(i) * 60, h = 120 + hr(i + 3) * 200, col = ['#ff6f9e', '#5fd0ff', '#8be07a', '#ffd93d', '#b18cff'][i % 5];
        c.fillStyle = col; c.globalAlpha = .55; c.fillRect(x, 470 - h, 60, h); c.fillRect(x - 20, 470 - h, 100, 16); c.globalAlpha = 1;
      }
      // 거대 L 간판 · ㅋㅋㅋ 전광판
      const sx = 900 - cam.x * .45;
      c.save(); c.translate(sx, 200 + Math.sin(t) * 6); c.rotate(-.08); drawLShape(c, 40, '#ffd93d', true); c.restore();
      const bx = 300 - cam.x * .45;
      c.fillStyle = '#1b1b24'; rrect(c, bx, 120, 220, 80, 8); c.fill();
      c.fillStyle = Math.floor(t * 3) % 2 ? '#ffd93d' : '#ff4f8b'; c.font = `900 34px ${FONT}`; c.textAlign = 'center'; c.fillText('L을 가져가', bx + 110, 172); c.textAlign = 'left';
    },
    world(c, cam, t, lv, world) {
      for (const s of world.solids) {
        if (s.x > cam.x + W || s.x + s.w < cam.x) continue;
        c.fillStyle = stud(c); c.save(); c.translate(0, 0); c.fillRect(Math.max(s.x, cam.x - 40), s.y, Math.min(s.w, W + 80), Math.min(s.h, 200)); c.restore();
        c.fillStyle = '#5c6474'; c.fillRect(Math.max(s.x, cam.x - 40), s.y, Math.min(s.w, W + 80), 4);
      }
      for (const o of world.oneway) {
        const col = ['#ff6f9e', '#5fd0ff', '#8be07a', '#ffd93d'][Math.floor(o.x / 97) % 4];
        c.fillStyle = col; c.fillRect(o.x, o.y, o.w, 16);
        c.fillStyle = 'rgba(255,255,255,.35)'; for (let x = o.x + 8; x < o.x + o.w - 6; x += 20) { c.beginPath(); c.arc(x + 4, o.y - 2, 5, Math.PI, 0); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(o.x, o.y + 12, o.w, 4);
      }
    },
  };

  if (typeof SPK !== 'undefined') SPK.lbot = { name: '엘봇', color: '#ffd93d', head: (c) => { c.save(); c.translate(0, 70); c.scale(.9, .9); drawLBot(c, 0, 0, 1, { lpose: true, t: G.t }); c.restore(); } };

  BOSSES.lbot = {
    id: 'lbot', order: 6, event: true, name: '엘봇', title: '이벤트 보스 · 엘봇', ref: 'EVENT · L을 가져가 · 크림치즈허니', place: '블록 경기장',
    desc: 'L을 가져가 · 크림치즈허니! 맞히면 춤추며 놀린다(그 틈에 2배 피해). 꿀 웅덩이를 밟으면 느려진다.',
    stars: 3, theme: 'lbarena', music: 'event', spawnX: 1150, color: '#ffd93d',
    cls: () => LBot,
    portrait: (c, x, y, s = 1) => drawLBot(c, x, y - 6, -1, { dance: true, t: G.t, scale: s * .7 }),
    intro: [['lbot', '삐빅. 나디르 어린이들에게 배운 최신 인사법을 실행합니다.'], ['lbot', '...L을 가져가! 크림치즈허니~!'], ['prome', '...뭐?'], ['teus', '프로메, 저거 그냥 놀리는 거야! 춤출 때 혼내 줘!']],
    outro: [['prome', 'L은 네가 가져가. 크림치즈허니도.'], ['lbot', '삐... 삐빅... L... 회수... 완료...'], ['teus', 'ㅋㅋㅋㅋ 오늘의 W는 프로메!']],
    level: { oneway: [[300, 450, 180], [1120, 450, 180], [700, 340, 200]] },
  };
})();

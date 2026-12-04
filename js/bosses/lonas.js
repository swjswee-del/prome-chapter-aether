'use strict';
// ===== 보스: 데미우르고스 로나스 (레퍼런스: 아폴로 / 아르테미스) =====
// 페이즈 1 (태양): 태양 마차를 타고 하늘에서 활 공격 — 기본 화살 / 빛의 화살 / 태양 장판 / 급강하
// 페이즈 2 (달빛): 마차에서 내려 지상전 — 달빛 화살(원뿔 5발) / 백스텝 / 달빛 사슴 돌진
(function () {
  // ---------- 색 유틸 ----------
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  const hr = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- 로나스 그리기 (발밑 기준) ----------
  function drawLonas(c, x, y, face, st = {}) {
    const t = st.t || 0, n = st.night || 0;
    const hair = mix('#f6d77a', '#cfdcf2', n), hairD = mix('#d9b354', '#9fb2d6', n);
    const robe = mix('#fbf7ec', '#e2e9f6', n), trim = mix('#e2b84a', '#a9c2ec', n), trimD = mix('#b8892c', '#7f98c4', n);
    c.save(); c.translate(x, y);
    if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
    if (st.flash) c.filter = 'brightness(2)';
    c.scale(face, 1);
    if (st.down) { c.translate(0, 10); c.rotate(-.12); }
    const sway = Math.sin(t * 2.4) * 3 + (st.run ? -4 : 0);
    const hy = st.down ? -52 : -60;
    // 뒷머리 (길게 흘러내림)
    c.fillStyle = hairD;
    c.beginPath(); c.moveTo(-12, hy - 6);
    c.quadraticCurveTo(-26 - sway, hy + 26, -20 - sway * 1.5, hy + 56);
    c.quadraticCurveTo(-8 - sway, hy + 48, 2, hy + 14); c.closePath(); c.fill();
    // 다리 (로브 아래 살짝)
    c.strokeStyle = '#4a3a2c'; c.lineWidth = 4; c.lineCap = 'round';
    const k = st.run ? Math.sin(t * 16) * 5 : 0;
    if (!st.down) { c.beginPath(); c.moveTo(-3, -10); c.lineTo(-3 + k, -1); c.moveTo(4, -10); c.lineTo(4 - k, -1); c.stroke(); }
    // 로브 (긴 드레스)
    const g = c.createLinearGradient(0, -48, 0, -6); g.addColorStop(0, robe); g.addColorStop(1, mix('#efe4c8', '#c3d0ea', n));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-9, -48); c.lineTo(9, -48); c.lineTo(15 + (st.run ? 2 : 0), -6); c.quadraticCurveTo(0, -2, -15, -6); c.closePath(); c.fill();
    c.fillStyle = trim; c.fillRect(-13, -11, 26, 3); c.fillRect(-9, -32, 18, 3);
    c.fillStyle = trimD; c.beginPath(); c.moveTo(-2, -48); c.lineTo(2, -48); c.lineTo(3, -32); c.lineTo(-3, -32); c.fill();
    // 어깨 망토 자락
    c.fillStyle = trim; c.beginPath(); c.moveTo(-10, -48); c.lineTo(-18 + sway * .5, -26); c.lineTo(-8, -30); c.fill();
    // 팔 + 장궁
    const dk = st.draw || 0, sh = { x: 2, y: -42 };
    c.strokeStyle = '#ffe4d4'; c.lineWidth = 3.5;
    if (st.down) {
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(10, -20); c.stroke();
      c.strokeStyle = trimD; c.lineWidth = 2.5; c.beginPath(); c.arc(22, -6, 24, Math.PI * .9, Math.PI * 1.6); c.stroke();
    } else if (st.cast) {
      const ck = st.cast;
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(8, -42 - 22 * ck); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter';
      const col = n > .5 ? '190,215,255' : '255,214,90';
      const rg = c.createRadialGradient(9, -66 - 22 * ck, 0, 9, -66 - 22 * ck, 26 * ck + 4);
      rg.addColorStop(0, `rgba(${col},.9)`); rg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = rg; c.fillRect(-30, -120, 80, 90); c.restore();
      // 활은 몸 옆에
      c.strokeStyle = trimD; c.lineWidth = 2.5; c.beginPath(); c.arc(-14, -30, 24, -Math.PI * .45, Math.PI * .45); c.stroke();
    } else {
      // 앞손: 활을 앞으로 / 뒷손: 시위를 당김
      const bx = 18, top = -64, bot = -12, mid = (top + bot) / 2;
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(bx - 2, mid + 4); c.stroke();
      // 활대
      c.strokeStyle = trimD; c.lineWidth = 3;
      c.beginPath(); c.moveTo(bx - 2, top); c.quadraticCurveTo(bx + 14, mid, bx - 2, bot); c.stroke();
      c.strokeStyle = trim; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(bx - 2, top); c.quadraticCurveTo(bx + 13, mid, bx - 2, bot); c.stroke();
      c.fillStyle = trim; ell(c, bx + 5, mid, 3, 4); c.fill();
      // 시위
      const px = bx - 2 - 16 * dk;
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(bx - 2, top); c.lineTo(px, mid); c.lineTo(bx - 2, bot); c.stroke();
      c.strokeStyle = '#ffe4d4'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(-1, -40); c.lineTo(px, mid); c.stroke();
      if (dk > .05) {
        const col = n > .5 ? '#d8e8ff' : '#ffe58a';
        c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 8 * dk;
        c.beginPath(); c.moveTo(px, mid); c.lineTo(bx + 22, mid); c.stroke();
        c.fillStyle = col; c.beginPath(); c.moveTo(bx + 22, mid - 3); c.lineTo(bx + 28, mid); c.lineTo(bx + 22, mid + 3); c.fill();
        c.shadowBlur = 0;
      }
    }
    // 머리
    c.fillStyle = '#ffe4d4'; ell(c, 0, hy, 13, 13); c.fill();
    c.fillStyle = hair;
    c.beginPath(); c.arc(0, hy - 2, 15, Math.PI * .95, Math.PI * 2.05); c.lineTo(14, hy + 6); c.lineTo(9, hy - 3); c.lineTo(-9, hy - 4); c.lineTo(-13, hy + 14); c.lineTo(-16, hy + 6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(4, hy - 12); c.quadraticCurveTo(15, hy - 4, 12, hy + 8); c.lineTo(8, hy - 2); c.fill();
    // 태양 서클릿
    const sc = n > .5 ? mix('#ffd65a', '#dfe9ff', n) : '#ffd65a';
    c.strokeStyle = sc; c.lineWidth = 2; c.beginPath(); c.arc(0, hy - 1, 14.5, Math.PI * 1.1, Math.PI * 1.95); c.stroke();
    c.save(); c.translate(9, hy - 11);
    c.fillStyle = sc; c.shadowColor = sc; c.shadowBlur = 10;
    ell(c, 0, 0, 3.4, 3.4); c.fill();
    c.strokeStyle = sc; c.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * .8; c.beginPath(); c.moveTo(Math.cos(a) * 4.5, Math.sin(a) * 4.5); c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); c.stroke(); }
    c.restore();
    // 눈 (차분하게 반쯤 감김)
    c.fillStyle = PAL.eye;
    if (st.down) c.fillRect(3, hy + 2, 6, 1.5);
    else { ell(c, 6, hy + 2.5, 2, 2.2); c.fill(); c.fillStyle = hairD; c.fillRect(3.5, hy - .5, 5.5, 1.4); }
    c.restore(); c.filter = 'none';
  }

  // ---------- 태양 마차 + 빛의 백조 ----------
  function drawChariot(c, x, y, face, t, a = 1, glow = 0) {
    if (a <= 0) return;
    c.save(); c.translate(x, y); c.scale(face, 1); c.globalAlpha *= a;
    // 아래 빛 꼬리
    c.save(); c.globalCompositeOperation = 'lighter';
    const tg = c.createRadialGradient(-6, 24, 0, -6, 24, 70);
    tg.addColorStop(0, `rgba(255,214,90,${.45 + glow * .4})`); tg.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = tg; ell(c, -20, 26, 70, 22); c.fill();
    // 고삐 (빛)
    const sx = 92, sy = -16 + Math.sin(t * 5) * 4;
    c.strokeStyle = `rgba(255,236,170,${.7})`; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(38, -18); c.quadraticCurveTo(64, -4, sx - 12, sy + 2); c.stroke();
    // 빛의 백조
    const fl = Math.sin(t * 9);
    const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 40);
    sg.addColorStop(0, 'rgba(255,250,225,.95)'); sg.addColorStop(.5, 'rgba(255,220,120,.55)'); sg.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = sg; ell(c, sx, sy, 40, 26); c.fill();
    c.fillStyle = 'rgba(255,252,238,.95)';
    ell(c, sx, sy, 16, 9); c.fill();
    c.strokeStyle = 'rgba(255,252,238,.95)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx + 10, sy - 2); c.quadraticCurveTo(sx + 22, sy - 6, sx + 18, sy - 18); c.quadraticCurveTo(sx + 16, sy - 26, sx + 24, sy - 26); c.stroke();
    c.fillStyle = '#ffd65a'; c.beginPath(); c.moveTo(sx + 24, sy - 28); c.lineTo(sx + 31, sy - 25); c.lineTo(sx + 24, sy - 23); c.fill();
    // 날개 (퍼덕임)
    c.fillStyle = 'rgba(255,240,190,.8)';
    c.beginPath(); c.moveTo(sx - 4, sy - 4); c.quadraticCurveTo(sx - 18, sy - 30 - fl * 14, sx - 34, sy - 18 - fl * 18); c.quadraticCurveTo(sx - 18, sy - 12, sx + 4, sy - 2); c.fill();
    c.globalAlpha *= .6;
    c.beginPath(); c.moveTo(sx - 2, sy - 2); c.quadraticCurveTo(sx - 10, sy - 24 + fl * 10, sx - 26, sy - 12 + fl * 12); c.quadraticCurveTo(sx - 12, sy - 8, sx + 4, sy); c.fill();
    c.restore();
    // 마차 몸체
    const g = c.createLinearGradient(0, -30, 0, 20); g.addColorStop(0, '#fff0b8'); g.addColorStop(.5, '#ffd65a'); g.addColorStop(1, '#c48d2a');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-38, -20); c.lineTo(-38, 8); c.quadraticCurveTo(-20, 22, 20, 16); c.quadraticCurveTo(46, 8, 42, -28);
    c.lineTo(32, -26); c.quadraticCurveTo(30, -2, 10, 0); c.lineTo(-28, 0); c.lineTo(-30, -20); c.closePath(); c.fill();
    c.strokeStyle = '#fff6d6'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = 'rgba(160,110,30,.8)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-34, 6); c.quadraticCurveTo(0, 16, 36, 4); c.stroke();
    for (let i = 0; i < 4; i++) { ell(c, -24 + i * 15, 8, 2.2, 2.2); c.stroke(); }
    // 태양 바퀴
    c.save(); c.translate(-12, 16);
    c.shadowColor = '#ffd65a'; c.shadowBlur = 14 + glow * 16;
    c.strokeStyle = '#ffe58a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 14, 0, Math.PI * 2); c.stroke();
    c.rotate(t * 4);
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(4, 0); c.lineTo(19, 0); c.stroke(); }
    c.fillStyle = '#fff6d6'; ell(c, 0, 0, 4, 4); c.fill();
    c.restore();
    if (glow > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= glow;
      c.strokeStyle = '#fff2b0'; c.lineWidth = 3; c.shadowColor = '#ffd65a'; c.shadowBlur = 20;
      c.beginPath(); c.moveTo(-38, -20); c.lineTo(-38, 8); c.quadraticCurveTo(-20, 22, 20, 16); c.quadraticCurveTo(46, 8, 42, -28); c.stroke();
      c.restore();
    }
    c.restore();
  }

  // ---------- 화살 그리기 ----------
  function drawArrow(c, b, col, len = 18) {
    const a = Math.atan2(b.vy, b.vx);
    c.save(); c.translate(b.cx, b.cy); c.rotate(a);
    c.shadowColor = col; c.shadowBlur = 10;
    c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-len, 0); c.lineTo(len * .6, 0); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(len * .6, -4); c.lineTo(len, 0); c.lineTo(len * .6, 4); c.fill();
    c.strokeStyle = col; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-len, 0); c.lineTo(-len - 5, -4); c.moveTo(-len, 0); c.lineTo(-len - 5, 4); c.stroke();
    c.restore();
  }
  const drawSunArrow = (c, b) => drawArrow(c, b, '#ffd65a');
  const drawMoonArrow = (c, b) => drawArrow(c, b, '#cfe2ff', 14);
  const drawLightArrow = (c, b) => {
    const a = Math.atan2(b.vy, b.vx);
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(-110, 0, 20, 0); g.addColorStop(0, 'rgba(255,214,90,0)'); g.addColorStop(1, 'rgba(255,245,200,1)');
    c.strokeStyle = g; c.lineWidth = 8; c.lineCap = 'round'; c.shadowColor = '#ffd65a'; c.shadowBlur = 22;
    c.beginPath(); c.moveTo(-110, 0); c.lineTo(16, 0); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(12, -7); c.lineTo(30, 0); c.lineTo(12, 7); c.fill();
    c.restore();
  };

  // ---------- 태양 장판 ----------
  class SunZone extends Entity {
    constructor(x, groundY) { super(x - 90, groundY - 260, 180, 260); this.gx = x; this.gy = groundY; this.phase = 'tele'; this.tick = 0; this.z = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player;
      if (this.phase === 'tele' && this.t >= .85) { this.phase = 'on'; Audio2.tone(520, .5, 'triangle', .08, 1200); World.shake(3, .15); Particles.burst(this.gx, this.gy, 18, { color: '#ffe58a', glow: true, max: 260 }); }
      if (this.phase === 'on') {
        this.tick -= dt;
        if (p && overlap(this, p) && this.tick <= 0) { if (p.damage(1, { cx: this.gx, x: this.gx })) this.tick = .8; }
        if (Math.random() < .5) Particles.add({ x: this.gx + rand(-80, 80), y: this.gy - rand(0, 20), vy: -rand(80, 200), life: .7, size: 3, color: '#fff2b0', glow: true });
        if (this.t >= .85 + 3) this.phase = 'off';
      }
      if (this.phase === 'off' && this.t >= .85 + 3.35) this.dead = true;
    }
    draw(c) {
      const x = this.gx, y = this.gy;
      c.save(); c.globalCompositeOperation = 'lighter';
      if (this.phase === 'tele') {
        const k = this.t / .85;
        c.strokeStyle = `rgba(255,214,90,${.4 + .5 * Math.abs(Math.sin(this.t * 14))})`; c.lineWidth = 3;
        ell(c, x, y, 90 * k, 14 * k); c.stroke();
        c.strokeStyle = 'rgba(255,214,90,.35)'; c.setLineDash([8, 6]); ell(c, x, y, 90, 14); c.stroke(); c.setLineDash([]);
        const g = c.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, `rgba(255,214,90,${.35 * k})`); g.addColorStop(1, 'rgba(255,214,90,0)');
        c.fillStyle = g; ell(c, x, y, 90, 16); c.fill();
      } else {
        const fade = this.phase === 'off' ? 1 - (this.t - 3.85) / .35 : Math.min(1, (this.t - .85) * 6);
        const g = c.createLinearGradient(0, y - 260, 0, y);
        g.addColorStop(0, 'rgba(255,214,90,0)'); g.addColorStop(.6, `rgba(255,226,140,${.28 * fade})`); g.addColorStop(1, `rgba(255,245,210,${.55 * fade})`);
        c.fillStyle = g; c.fillRect(x - 90, y - 260, 180, 260);
        c.strokeStyle = `rgba(255,240,180,${.5 * fade})`; c.lineWidth = 2;
        for (let i = 0; i < 5; i++) { const xx = x - 70 + i * 35 + Math.sin(this.t * 3 + i) * 6; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx + 8, y - 240); c.stroke(); }
        const rg = c.createRadialGradient(x, y, 0, x, y, 100); rg.addColorStop(0, `rgba(255,245,200,${.6 * fade})`); rg.addColorStop(1, 'rgba(255,214,90,0)');
        c.fillStyle = rg; ell(c, x, y, 100, 18); c.fill();
      }
      c.restore();
    }
  }

  // ---------- 달빛 사슴 (페이즈 2 소환) ----------
  class MoonDeer extends Entity {
    constructor(dir, groundY, a) {
      const sx = dir > 0 ? a.x0 - 20 : a.x1 - 76;
      super(sx, groundY - 74, 96, 74);
      this.dir = dir; this.gy = groundY; this.ar = a; this.phase = 'tele'; this.hitDone = false; this.z = 2;
      Audio2.tone(700, .8, 'sine', .06, 1400);
    }
    update(dt) {
      super.update(dt);
      if (this.phase === 'tele' && this.t >= .85) { this.phase = 'run'; Audio2.noise(.5, .2, 900, 'bandpass'); World.shake(3, .2); }
      if (this.phase === 'run') {
        this.x += this.dir * 820 * dt;
        const p = World.player;
        if (!this.hitDone && p && overlap({ x: this.x + 8, y: this.y + 10, w: this.w - 16, h: this.h - 10 }, p)) { if (p.damage(2, this)) this.hitDone = true; }
        if (Math.random() < .8) Particles.add({ x: this.cx - this.dir * 40, y: this.y + rand(10, 70), vx: -this.dir * 60, life: .4, size: 3, color: '#cfe2ff', glow: true });
        if ((this.dir > 0 && this.x > this.ar.x1 + 60) || (this.dir < 0 && this.x + this.w < this.ar.x0 - 60)) this.dead = true;
      }
    }
    draw(c) {
      const run = this.phase === 'run';
      const a = run ? .85 : Math.min(.7, this.t / .85 * .7);
      if (!run) {
        c.save(); c.strokeStyle = `rgba(207,226,255,${.35 + .4 * Math.abs(Math.sin(this.t * 12))})`; c.lineWidth = 2; c.setLineDash([12, 8]);
        c.beginPath(); c.moveTo(this.ar.x0, this.gy - 36); c.lineTo(this.ar.x1, this.gy - 36); c.stroke(); c.setLineDash([]); c.restore();
      }
      c.save(); c.translate(this.cx, this.gy); c.scale(this.dir, 1); c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
      const col = '#cfe2ff', leg = run ? Math.sin(this.t * 26) * 10 : 0;
      c.shadowColor = '#9fc3ff'; c.shadowBlur = 18;
      c.fillStyle = 'rgba(190,215,255,.55)';
      ell(c, -4, -44, 30, 14); c.fill();               // 몸
      c.beginPath(); c.moveTo(18, -50); c.lineTo(30, -70); c.lineTo(38, -68); c.lineTo(30, -46); c.fill(); // 목
      ell(c, 38, -72, 9, 6); c.fill();                  // 머리
      c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round';
      c.beginPath();                                    // 다리
      c.moveTo(-24, -36); c.lineTo(-28 + leg, -2); c.moveTo(-14, -36); c.lineTo(-10 - leg, -2);
      c.moveTo(10, -36); c.lineTo(14 + leg, -2); c.moveTo(18, -38); c.lineTo(22 - leg, -2); c.stroke();
      c.lineWidth = 2;                                  // 뿔
      c.beginPath(); c.moveTo(36, -78); c.lineTo(30, -96); c.lineTo(22, -104); c.moveTo(31, -92); c.lineTo(40, -102);
      c.moveTo(40, -78); c.lineTo(46, -94); c.lineTo(54, -100); c.moveTo(45, -90); c.lineTo(38, -100); c.stroke();
      c.restore();
    }
  }

  // ---------- 보스 본체 ----------
  class Lonas extends Enemy {
    constructor(x, feetY) {
      super(x - 48, feetY - 330, 96, 112, 70);
      this.title = '데미우르고스 로나스';
      this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
      this.z = 1; this.heavy = true;
      this.groundY = feetY; this.hoverY = feetY - 240; this.lowY = feetY - 145;
      this.px = x; this.fy = this.hoverY; this.face = -1;
      this.grounded = false; this.state = 'idle'; this.st = 0;
      this.history = []; this.atkCount = 0; this.fireLeft = 0;
      this.drawK = 0; this.cast = 0; this.chAlpha = 1; this.chGlow = 0; this.tele = null;
      this.glideTarget = x; this.gapDur = .9; this.lowHpSaid = false; this.wobble = 0;
      this.nightTarget = 0; this.backCD = 0; this.deerCD = 0; this.recDur = .6;
      World.lonasNight = 0;
      this.syncBox();
    }
    bubblePos() { return { x: this.px, y: this.fy - 96 }; }
    get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
    syncBox() { if (!this.grounded) { this.w = 96; this.h = 112; this.x = this.px - 48; this.y = this.fy - 82; } }
    setState(s) { this.state = s; this.st = 0; this.done = false; this.hitDone = false; }
    facePlayer() { const p = World.player; if (p) this.face = p.cx > this.px ? 1 : -1; }
    pick(opts) {
      const h = this.history;
      const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
      const pool = opts.filter(o => o[0] !== banned && o[1] > 0);
      let r = rand(0, pool.reduce((s, o) => s + o[1], 0)), pk = pool[0][0];
      for (const [nm, w] of pool) { if ((r -= w) <= 0) { pk = nm; break; } }
      h.push(pk); if (h.length > 4) h.shift();
      return pk;
    }
    toGap() {
      if (this.grounded) { this.setState('gap2'); this.gapDur = rand(.5, .85); return; }
      this.setState('gap'); this.gapDur = rand(.7, 1.1);
    }
    bowPos() { return { x: this.px + this.face * 26, y: this.fy - 38 }; }

    shootArrow(tx, ty, speed, kind) {
      const b = this.bowPos(), a = Math.atan2(ty - b.y, tx - b.x);
      if (kind === 'light') {
        World.add(new Bullet(b.x, b.y, Math.cos(a) * speed, Math.sin(a) * speed, { r: 10, dmg: 2, life: 1.6, color: '#ffd65a', draw: drawLightArrow }));
        Audio2.tone(1800, .35, 'sawtooth', .08, 300); Audio2.noise(.3, .25, 3000, 'bandpass'); World.shake(4, .12);
      } else {
        World.add(new Bullet(b.x, b.y, Math.cos(a) * speed, Math.sin(a) * speed, { r: 6, dmg: 1, life: 2.4, color: '#ffd65a', draw: drawSunArrow }));
        Audio2.tone(1100, .12, 'triangle', .06, 500);
      }
    }

    onHurt(dmg, src, o) {
      if (!this.phase2 && this.active && this.hp <= this.maxHp / 2 && this.hp > 0) this.startTransform();
      else if (!this.grounded && o && o.shot && this.state === 'gap') this.wobble = .4; // 저격에 맞으면 마차가 휘청
      if (!this.lowHpSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowHpSaid = true; UI.bubble(this, '...교정이, 되지 않아.', 2.6); }
    }
    startTransform() {
      this.phase2 = true; this.nightTarget = 1; this.tele = null; this.drawK = 0; this.cast = 0;
      this.fyStart = this.fy; this.setState('transform');
      UI.flash('#fff6d6', .4); Audio2.tone(900, 1.2, 'sine', .08, 220);
      for (const e of World.ents) if (e instanceof SunZone) e.phase = 'off', e.t = Math.max(e.t, 3.85);
    }
    die() {
      this.hp = 0; this.down = true; this.active = false; this.tele = null; this.drawK = 0; this.cast = 0;
      if (!this.grounded) { this.grounded = true; this.w = 34; this.h = 76; this.x = this.px - 17; this.y = this.groundY - 76; this.chAlpha = 0; }
      this.vx = 0; this.setState('down');
      this.flashT = .4; UI.flash('#ffffff', .6);
      World.shake(10, .4); World.hitstop = .3; sfx('boom');
      Particles.burst(this.cx, this.cy, 30, { color: this.phase2 ? '#cfe2ff' : '#ffd65a', glow: true, max: 360 });
    }

    update(dt) {
      Entity.prototype.update.call(this, dt);
      const p = World.player, a = this.arena;
      this.st += dt;
      this.invul = !this.active || this.down || this.state === 'transform';
      World.lonasNight = lerp(World.lonasNight || 0, this.nightTarget, 1 - Math.pow(.3, dt));
      this.backCD = Math.max(0, this.backCD - dt); this.deerCD = Math.max(0, this.deerCD - dt);
      this.wobble = Math.max(0, this.wobble - dt);
      if (this.tele) this.tele.t += dt;
      if (!this.grounded) this.updateAir(dt, p, a); else this.updateGround(dt, p, a);
    }

    // ----- 페이즈 1: 하늘 -----
    updateAir(dt, p, a) {
      const bob = Math.sin(this.t * 2.2) * 8 + (this.wobble > 0 ? Math.sin(this.wobble * 40) * 6 + 20 * this.wobble : 0);
      const ease = k => 1 - Math.pow(k, dt);
      const glideTo = (spd) => {
        const d = this.glideTarget - this.px;
        this.px += clamp(d, -spd * dt, spd * dt);
        if (Math.abs(d) < 8) {
          const left = this.px > (a.x0 + a.x1) / 2;
          this.glideTarget = clamp((left ? a.x0 + 300 : a.x1 - 300) + rand(-120, 120), a.x0 + 120, a.x1 - 120);
        }
      };
      this.chGlow = lerp(this.chGlow, 0, ease(.05));
      switch (this.state) {
        case 'idle':
          this.facePlayer(); this.fy = lerp(this.fy, this.hoverY + bob, ease(.05));
          if (this.active) this.toGap();
          break;
        case 'gap':
          glideTo(170); this.facePlayer();
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          if (this.st > this.gapDur) {
            if (this.atkCount >= 3) { this.atkCount = 0; this.setState('dip'); break; }
            this.atkCount++;
            const nm = this.pick([['arrow', 4], ['light', 2.5], ['sun', 2.5], ['swoop', 2]]);
            if (nm === 'arrow') { this.fireLeft = 3; this.setState('arrow'); }
            else if (nm === 'light') { this.setState('lightAim'); this.tele = { type: 'line', t: 0, tx: p.cx, ty: p.cy }; Audio2.tone(400, .7, 'sine', .06, 1600); }
            else if (nm === 'sun') this.setState('sunCast');
            else { this.setState('swoopWind'); sfx('warn'); }
          }
          break;
        case 'arrow':
          glideTo(60); this.facePlayer();
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          this.drawK = clamp(this.st / .35, 0, 1);
          if (this.st >= .35 && p) {
            this.shootArrow(p.cx, p.cy - 6, 540);
            this.drawK = 0; this.fireLeft--;
            if (this.fireLeft > 0) this.setState('arrow'); else this.toGap();
          }
          break;
        case 'lightAim': {
          this.fy = lerp(this.fy, this.hoverY + bob * .3, ease(.08));
          this.drawK = clamp(this.st / .6, 0, 1);
          if (this.st < .45 && p) { this.facePlayer(); this.tele.tx = p.cx; this.tele.ty = p.cy; }
          if (this.st >= .75) {
            this.shootArrow(this.tele.tx, this.tele.ty, 1350, 'light');
            this.tele = null; this.drawK = 0; this.setState('lightRec');
          }
          break;
        }
        case 'lightRec':
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          if (this.st > .45) this.toGap();
          break;
        case 'sunCast':
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08)); this.facePlayer();
          this.cast = clamp(this.st / .4, 0, 1);
          if (this.st >= .5 && !this.done && p) {
            this.done = true;
            World.add(new SunZone(clamp(p.cx, a.x0 + 90, a.x1 - 90), this.groundY));
            const other = p.cx < (a.x0 + a.x1) / 2 ? p.cx + rand(260, 420) : p.cx - rand(260, 420);
            if (Math.random() < .6) World.add(new SunZone(clamp(other, a.x0 + 90, a.x1 - 90), this.groundY));
          }
          if (this.st >= .95) { this.cast = 0; this.toGap(); }
          break;
        case 'swoopWind':
          this.chGlow = clamp(this.st / .6, 0, 1);
          this.fy = lerp(this.fy, this.hoverY - 30, ease(.05));
          if (this.st > .6) { this.swoopDir = this.px < (a.x0 + a.x1) / 2 ? 1 : -1; this.face = this.swoopDir; this.setState('swoop'); Audio2.noise(.6, .2, 1200, 'bandpass'); }
          break;
        case 'swoop': {
          this.chGlow = 1;
          this.px += this.swoopDir * 600 * dt;
          this.fy = lerp(this.fy, this.lowY + 18, ease(.0005));
          const body = { x: this.px - 48, y: this.fy - 12, w: 96, h: 40 };
          if (!this.hitDone && p && overlap(body, p)) { if (p.damage(1, { cx: this.px, x: this.px })) this.hitDone = true; }
          if (Math.random() < .9) Particles.add({ x: this.px - this.swoopDir * 40, y: this.fy + rand(0, 24), vx: -this.swoopDir * 80, life: .45, size: 4, color: '#ffe58a', glow: true });
          if ((this.swoopDir > 0 && this.px > a.x1 - 140) || (this.swoopDir < 0 && this.px < a.x0 + 140)) this.setState('dip');
          break;
        }
        case 'dip': // 경직: 낮게 떠서 숨 고르기 (공격 기회)
          this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 3) * 4, ease(.02));
          this.facePlayer();
          if (Math.random() < .25) Particles.add({ x: this.px + rand(-30, 30), y: this.fy + rand(0, 20), vy: rand(-40, 40), vx: rand(-60, 60), life: .4, size: 3, color: '#fff2b0', glow: true });
          if (this.st > 1.9) this.setState('rise');
          break;
        case 'rise':
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.03));
          if (this.st > .7) { this.atkCount = 0; this.toGap(); }
          break;
        case 'transform': {
          const k = clamp(this.st / 1.4, 0, 1);
          this.chAlpha = 1 - k; this.drawK = 0;
          this.fy = lerp(this.fyStart, this.groundY, easeInOut(k));
          if (Math.random() < .9) Particles.add({ x: this.px + rand(-50, 90), y: this.fy + rand(-10, 30), vy: -rand(40, 140), vx: rand(-40, 40), life: .8, size: 4, color: Math.random() < .5 ? '#ffe58a' : '#cfe2ff', glow: true });
          if (this.st >= 1.4) {
            this.grounded = true; this.chAlpha = 0;
            this.w = 34; this.h = 76; this.x = this.px - 17; this.y = this.groundY - 76; this.vx = 0; this.vy = 0;
            UI.flash('#cfe0ff', .6); sfx('blink'); World.shake(6, .3);
            for (let i = 0; i < 28; i++) { const an = i / 28 * Math.PI * 2; Particles.add({ x: this.px, y: this.groundY - 30, vx: Math.cos(an) * 300, vy: Math.sin(an) * 300, life: .6, size: 5, color: '#cfe2ff', glow: true }); }
            UI.bubble(this, '…이 결말도 이미 보았어.', 2.5);
            this.setState('p2rec'); this.recDur = .8;
          }
          break;
        }
        case 'down':
          break;
      }
      this.syncBox();
    }

    // ----- 페이즈 2: 지상 (달빛) -----
    updateGround(dt, p, a) {
      let grav = true;
      this.drawK = Math.max(0, this.drawK - (this.state === 'coneDraw' ? 0 : dt * 4));
      this.cast = this.state === 'deerCall' ? this.cast : Math.max(0, this.cast - dt * 4);
      switch (this.state) {
        case 'gap2': {
          this.facePlayer();
          const d = p ? p.cx - this.cx : 0, ad = Math.abs(d);
          let dir = 0;
          if (ad < 220) dir = -sign(d); else if (ad > 440) dir = sign(d);
          if ((dir < 0 && this.x < a.x0 + 30) || (dir > 0 && this.x + this.w > a.x1 - 30)) dir = 0;
          this.vx = dir * 170; this.running = dir !== 0;
          if (ad < 130 && this.backCD <= 0 && this.st > .2) { this.startBackstep(); break; }
          if (this.st > this.gapDur) {
            this.running = false;
            const nm = this.pick([['cone', 4], ['deer', this.deerCD <= 0 ? 2.2 : 0]]);
            if (nm === 'deer') { this.setState('deerCall'); this.deerCD = 4; }
            else this.setState('coneDraw');
          }
          break;
        }
        case 'coneDraw':
          this.vx = 0; this.running = false;
          if (this.st < .25) this.facePlayer();
          this.drawK = clamp(this.st / .45, 0, 1);
          if (this.st >= .45 && p) {
            const b = this.bowPos();
            let base = Math.atan2(p.cy - b.y, p.cx - b.x);
            // 앞쪽 원뿔로 제한
            const fwd = this.face > 0 ? 0 : Math.PI;
            let diff = Math.atan2(Math.sin(base - fwd), Math.cos(base - fwd));
            base = fwd + clamp(diff, -.45, .45);
            for (const o of [-.36, -.18, 0, .18, .36]) {
              const an = base + o;
              World.add(new Bullet(b.x, b.y, Math.cos(an) * 620, Math.sin(an) * 620, { r: 6, dmg: 1, life: .5, color: '#cfe2ff', draw: drawMoonArrow }));
            }
            Audio2.tone(1500, .2, 'triangle', .07, 700); Audio2.noise(.15, .12, 4000, 'highpass');
            this.drawK = 0; this.setState('p2rec'); this.recDur = .55;
          }
          break;
        case 'backstep':
          if (!this.done) { this.done = true; this.vx = -this.face * 380; this.vy = -560; Audio2.tone(600, .15, 'sine', .05, 900); }
          if (this.st > .15 && this.onGround) {
            this.vx = 0;
            if (Math.random() < .6) this.setState('coneDraw'); else this.toGap();
          }
          break;
        case 'deerCall':
          this.vx = 0; this.running = false;
          this.cast = clamp(this.st / .5, 0, 1);
          if (this.st >= .6 && !this.done && p) {
            this.done = true;
            const dir = p.cx < this.cx ? -1 : 1;
            World.add(new MoonDeer(dir, this.groundY, a));
          }
          if (this.st >= 1.0) { this.cast = 0; this.setState('p2rec'); this.recDur = 1.0; }
          break;
        case 'p2rec':
          this.vx *= .8; this.running = false;
          if (this.st > this.recDur) this.toGap();
          break;
        case 'down':
          this.vx = 0; this.running = false;
          break;
      }
      if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }
      this.px = this.cx; this.fy = this.feet;
    }
    startBackstep() { this.backCD = 2.4; this.setState('backstep'); }

    draw(c) {
      const night = World.lonasNight || 0;
      // 빛의 화살 조준선
      if (this.tele && this.tele.type === 'line') {
        const b = this.bowPos(), an = Math.atan2(this.tele.ty - b.y, this.tele.tx - b.x);
        const locked = this.st >= .45, k = clamp(this.tele.t / .75, 0, 1);
        c.save(); c.globalCompositeOperation = 'lighter';
        c.strokeStyle = locked ? `rgba(255,250,220,${.6 + .4 * Math.abs(Math.sin(this.t * 30))})` : `rgba(255,214,90,${.25 + .35 * k})`;
        c.lineWidth = locked ? 3 : 1.5; c.setLineDash(locked ? [] : [10, 8]);
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(an) * 1800, b.y + Math.sin(an) * 1800); c.stroke();
        c.setLineDash([]); c.restore();
      }
      // 그림자
      const hgt = this.groundY - this.fy;
      c.fillStyle = `rgba(0,0,0,${clamp(.28 - hgt / 1200, .06, .28)})`;
      ell(c, this.px, this.groundY, clamp(40 - hgt / 12, 16, 40), 5); c.fill();
      const st = { t: this.t, draw: this.drawK, night, run: this.grounded && this.running && this.onGround, cast: this.cast, down: this.down, flash: this.flashT > 0 };
      drawLonas(c, this.px, this.fy, this.face, st);
      if (!this.grounded || this.state === 'transform') drawChariot(c, this.px, this.fy, this.face, this.t, this.chAlpha, this.chGlow);
    }
  }

  // ---------- 테마: 제니스 (밝은 지상 낙원 / 달빛 밤) ----------
  const STONES = [['#4be37f', .18, .2], ['#ffd65a', .34, .12], ['#ff5d6c', .66, .14], ['#2b3a8f', .82, .22], ['#5aa8ff', .5, .07]];
  let cloudSpr = null;
  function getClouds() {
    if (cloudSpr) return cloudSpr;
    cloudSpr = [];
    for (let i = 0; i < 3; i++) {
      const cv = document.createElement('canvas'); cv.width = 360; cv.height = 140;
      const x = cv.getContext('2d');
      for (let j = 0; j < 9; j++) {
        const cx = 60 + hr(i * 20 + j) * 240, cy = 70 + (hr(i * 20 + j + 5) - .5) * 40, r = 30 + hr(i * 20 + j + 9) * 34;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.7, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      }
      cloudSpr.push(cv);
    }
    return cloudSpr;
  }
  function tower(c, x, base, h, w, col, dome, n) {
    c.fillStyle = col; c.fillRect(x - w / 2, base - h, w, h);
    c.fillStyle = dome; c.beginPath(); c.arc(x, base - h, w / 2 + 2, Math.PI, 0); c.fill();
    c.fillRect(x - 1, base - h - w / 2 - 12, 2, 12);
    c.fillStyle = n > .5 ? `rgba(255,230,160,${.5 * n})` : 'rgba(120,150,190,.25)';
    for (let i = 0; i < 3; i++) c.fillRect(x - 2, base - h + 10 + i * 18, 4, 8);
  }

  THEMES.zenith = {
    bg(c, cam, t, lv, world) {
      const n = (world && world.lonasNight) || 0;
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, mix('#6db6ff', '#060b22', n)); g.addColorStop(.55, mix('#bfe6ff', '#18234d', n)); g.addColorStop(1, mix('#fff2d4', '#34406e', n));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 태양
      if (n < 1) {
        const sx = W * .8 - cam.x * .02, sy = 118;
        c.save(); c.globalAlpha = 1 - n; c.globalCompositeOperation = 'lighter';
        const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 220); sg.addColorStop(0, 'rgba(255,250,220,.9)'); sg.addColorStop(.25, 'rgba(255,230,150,.45)'); sg.addColorStop(1, 'rgba(255,230,150,0)');
        c.fillStyle = sg; c.fillRect(sx - 220, sy - 220, 440, 440);
        c.translate(sx, sy); c.rotate(t * .05); c.strokeStyle = 'rgba(255,240,190,.25)'; c.lineWidth = 10;
        for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(60, 0); c.lineTo(180, 0); c.stroke(); }
        c.restore();
        c.save(); c.globalAlpha = 1 - n; c.fillStyle = '#fffbe8'; ell(c, sx, sy, 44, 44); c.fill(); c.restore();
      }
      // 별 · 달
      if (n > 0) {
        c.save(); c.globalAlpha = n;
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 110; i++) { const x = hr(i) * W, y = hr(i + 300) * H * .62; c.globalAlpha = n * (.3 + .7 * Math.abs(Math.sin(t * (.5 + hr(i + 7)) + i))); c.fillRect(x, y, 1.6, 1.6); }
        c.globalAlpha = n;
        const mx = W * .24 - cam.x * .02, my = 132;
        const mg = c.createRadialGradient(mx, my, 0, mx, my, 200); mg.addColorStop(0, 'rgba(220,232,255,.55)'); mg.addColorStop(1, 'rgba(220,232,255,0)');
        c.fillStyle = mg; c.fillRect(mx - 200, my - 200, 400, 400);
        c.fillStyle = '#eef3ff'; ell(c, mx, my, 68, 68); c.fill();
        c.fillStyle = 'rgba(170,185,220,.35)'; ell(c, mx - 18, my - 10, 14, 12); c.fill(); ell(c, mx + 20, my + 16, 10, 9); c.fill(); ell(c, mx + 8, my - 26, 7, 6); c.fill();
        c.restore();
      }
      // 구름
      const cl = getClouds();
      for (let i = 0; i < 7; i++) {
        const spd = 6 + hr(i + 50) * 10, par = .05 + hr(i + 60) * .1;
        const x = ((hr(i + 40) * (W + 500) + t * spd - cam.x * par) % (W + 500) + W + 500) % (W + 500) - 380;
        const y = 60 + hr(i + 70) * 260;
        c.globalAlpha = (1 - n) * .85 + n * .25;
        c.drawImage(cl[i % 3], x, y, 360 * (.8 + hr(i) * .6), 140 * (.8 + hr(i) * .6));
      }
      c.globalAlpha = 1;
      // 부유석 다섯
      STONES.forEach(([col, fx, fy], i) => {
        const x = fx * W - cam.x * .06, y = fy * H + Math.sin(t * 1.2 + i) * 8;
        drawCrystal(c, x, y, i === 4 ? 20 : 13, col, t);
      });
      // 먼 공중 건축물 (패럴랙스)
      const far = mix('#f6f1e4', '#4f5c86', n), farD = mix('#e5c46a', '#8a9ccc', n);
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 420 + 160 - cam.x * .15) % 2520 + 2520) % 2520 - 260, by = 330 + hr(i + 90) * 50;
        c.fillStyle = mix('#dfe9f2', '#2a3560', n);
        c.beginPath(); c.moveTo(bx - 120, by); c.lineTo(bx + 120, by); c.lineTo(bx + 60, by + 46); c.lineTo(bx - 60, by + 46); c.closePath(); c.fill();
        tower(c, bx - 40, by, 70 + hr(i) * 40, 22, far, farD, n);
        tower(c, bx + 30, by, 110 + hr(i + 3) * 50, 28, far, farD, n);
        tower(c, bx + 80, by, 50, 18, far, farD, n);
      }
      // 중경: 정원 · 열주
      const base = (lv.ground || 600) - cam.y;
      const tree = mix('#7fd18b', '#28435a', n), trunk = mix('#b08a5a', '#3a3f55', n), col = mix('#ffffff', '#7e8bb4', n);
      for (let i = 0; i < 14; i++) {
        const x = ((i * 210 + 60 - cam.x * .45) % 2940 + 2940) % 2940 - 200;
        if (i % 3 === 0) {
          c.fillStyle = col; for (let k = 0; k < 4; k++) c.fillRect(x + k * 26, base - 150, 10, 150);
          c.fillRect(x - 6, base - 160, 100, 12);
          c.fillStyle = mix('#e8c770', '#8696c4', n); c.fillRect(x - 6, base - 150, 100, 3);
        } else {
          c.fillStyle = trunk; c.fillRect(x + 36, base - 70, 8, 70);
          c.fillStyle = tree; ell(c, x + 40, base - 90, 34 + hr(i) * 10, 30); c.fill(); ell(c, x + 22, base - 72, 22, 18); c.fill(); ell(c, x + 58, base - 74, 22, 18); c.fill();
          if (n < .5) { c.fillStyle = 'rgba(255,170,200,.8)'; for (let k = 0; k < 5; k++) { ell(c, x + 20 + hr(i * 9 + k) * 44, base - 110 + hr(i * 7 + k) * 40, 2.2, 2.2); c.fill(); } }
        }
      }
      // 낮은 정원 산울타리
      c.fillStyle = mix('#5fb873', '#1d3346', n);
      c.fillRect(0, base - 26, W, 26);
      for (let x = -((cam.x * .6) % 40); x < W; x += 40) { ell(c, x + 20, base - 26, 24, 12); c.fill(); }
    },
    world(c, cam, t, lv, world) {
      const n = (world && world.lonasNight) || 0;
      const x0 = cam.x - 40, x1 = cam.x + W + 40;
      for (const s of world.solids) {
        if (s.x + s.w < x0 || s.x > x1) continue;
        const ground = s.y === lv.ground && s.h > 200;
        const L = Math.max(s.x, x0), R = Math.min(s.x + s.w, x1), hh = ground ? Math.min(s.h, H) : s.h;
        const g = c.createLinearGradient(0, s.y, 0, s.y + hh);
        g.addColorStop(0, mix('#f3ecdc', '#5d6a94', n)); g.addColorStop(1, mix('#b7a989', '#252e4c', n));
        c.fillStyle = g; c.fillRect(L, s.y, R - L, hh);
        c.fillStyle = mix('#fffaf0', '#9fb0dc', n); c.fillRect(L, s.y, R - L, ground ? 10 : 6);
        c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.fillRect(L, s.y + (ground ? 10 : 6), R - L, 3);
        if (ground) {
          c.strokeStyle = mix('#cbbd9c', '#3a4570', n); c.lineWidth = 1;
          for (let x = Math.floor(L / 64) * 64; x < R; x += 64) {
            c.beginPath(); c.moveTo(x, s.y + 13); c.lineTo(x, s.y + 60); c.stroke();
            c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.beginPath(); c.moveTo(x + 32, s.y + 26); c.lineTo(x + 38, s.y + 32); c.lineTo(x + 32, s.y + 38); c.lineTo(x + 26, s.y + 32); c.fill();
          }
          // 꽃
          for (let x = Math.floor(L / 46) * 46; x < R; x += 46) {
            const i = Math.round(x / 46);
            if (hr(i) < .45) { c.fillStyle = ['#ff9ec4', '#fff2a8', '#b7e3ff'][i % 3]; ell(c, x + hr(i + 4) * 30, s.y - 3, 3, 3); c.fill(); c.fillStyle = '#6cc27e'; c.fillRect(x + hr(i + 4) * 30 - .5, s.y - 2, 1, 4); }
          }
        } else { c.strokeStyle = mix('#e2b84a', '#a9c2ec', n); c.lineWidth = 2; c.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2); }
      }
      for (const o of world.oneway) {
        if (o.x + o.w < x0 || o.x > x1) continue;
        // 떠 있는 대리석 발판 + 노란 부유석
        c.fillStyle = 'rgba(0,0,0,.12)'; ell(c, o.x + o.w / 2, o.y + 30, o.w * .4, 5); c.fill();
        c.fillStyle = mix('#fbf6ea', '#8a99c6', n); rrect(c, o.x, o.y, o.w, 14, 5); c.fill();
        c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.fillRect(o.x + 4, o.y + 10, o.w - 8, 3);
        c.fillStyle = mix('#d9cdb0', '#4c5a86', n); c.beginPath(); c.moveTo(o.x + 10, o.y + 14); c.lineTo(o.x + o.w - 10, o.y + 14); c.lineTo(o.x + o.w / 2, o.y + 34); c.closePath(); c.fill();
        drawCrystal(c, o.x + o.w / 2, o.y + 30 + Math.sin(t * 2 + o.x) * 3, 6, '#ffd65a', t);
      }
      for (const l of world.ladders) { c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.fillRect(l.x + 4, l.y, 4, l.h); c.fillRect(l.x + l.w - 8, l.y, 4, l.h); for (let y = l.y + 10; y < l.y + l.h; y += 20) c.fillRect(l.x + 4, y, l.w - 8, 3); }
    },
    fg(c, cam, t, lv, world) {
      const n = (world && world.lonasNight) || 0;
      if (n < 1) {
        c.save(); c.globalAlpha = (1 - n) * .5; c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(W, 0, W * .4, H * .7); g.addColorStop(0, 'rgba(255,240,190,.35)'); g.addColorStop(1, 'rgba(255,240,190,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
      }
      if (n > 0) {
        const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H);
        g.addColorStop(0, 'rgba(10,20,60,0)'); g.addColorStop(1, `rgba(10,20,60,${.45 * n})`);
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
    },
  };

  // ---------- 대화 초상화 ----------
  SPK.lonas = { name: '로나스', color: '#ffd65a', head: (c) => drawLonas(c, 0, 66, 1, { t: G.t, night: World.lonasNight || 0 }) };

  // ---------- 등록 ----------
  BOSSES.lonas = {
    id: 'lonas', order: 2, name: '로나스', title: '데미우르고스 로나스', ref: '아폴로 / 아르테미스', place: '제니스 · 물류 선착장',
    desc: '태양 마차를 타고 하늘에서 활을 쏘는 궁수. 힘이 절반으로 꺾이면 달빛 아래 땅으로 내려와 싸운다.',
    stars: 3, theme: 'zenith', music: 'boss', spawnX: 1150, color: '#ffd65a',
    cls: () => Lonas,
    portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawLonas(c, 0, 0, -1, { t: G.t, draw: .4 }); c.restore(); },
    intro: [
      ['lonas', '...왔구나, 프로메. 네가 여기 서 있는 결말도, 나는 이미 보았어.'],
      ['lonas', '너는 적이 아니야. 교정이 필요한 오류일 뿐. 화살 몇 대면 충분하겠지.'],
    ],
    outro: [
      ['lonas', '...이상하네. 이 결말은, 본 적이 없는데.'],
      ['lonas', '프로메. 너는 정말로... 오류일까?'],
    ],
    level: { oneway: [[340, 440, 170], [1090, 440, 170], [700, 330, 200]] },
  };
})();

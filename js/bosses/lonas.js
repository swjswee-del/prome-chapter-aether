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
    if (st.flash) return drawFiltered(c, 'brightness(2)', x - 130, y - 170, 260, 210, g => drawLonas(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, n = st.night || 0;
    const hair = mix('#f6d77a', '#cfdcf2', n), hairD = mix('#d9b354', '#9fb2d6', n);
    const robe = mix('#fbf7ec', '#e2e9f6', n), trim = mix('#e2b84a', '#a9c2ec', n), trimD = mix('#b8892c', '#7f98c4', n);
    c.save(); c.translate(x, y);
    if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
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
    // 아폴론의 황금 리라 (등 뒤에 떠 있음)
    if (n < .5 && !st.down) {
      c.save(); c.translate(-22, -34 + Math.sin(t * 2) * 2); c.rotate(-.25); c.strokeStyle = '#7a4a10'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-7, -11); c.quadraticCurveTo(-13, 3, -4, 12); c.moveTo(7, -11); c.quadraticCurveTo(13, 3, 4, 12); c.moveTo(-7, -11); c.lineTo(7, -11); c.stroke();
      c.strokeStyle = '#ffd65a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .9;
      for (const sx of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(sx, -11); c.lineTo(sx * .6, 11); c.stroke(); }
      c.restore();
    }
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
    // 월계관(아폴로) / 초승달 머리장식(아르테미스)
    if (n < .5) {
      c.strokeStyle = '#2b6b34'; c.lineWidth = 1; c.fillStyle = '#6fc46a';
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * .105); c.save(); c.translate(Math.cos(a) * 14.5, hy - 1 + Math.sin(a) * 14.5); c.rotate(a + Math.PI / 2 + (i % 2 ? .5 : -.5)); ell(c, 0, 0, 1.8, 4.2); c.fill(); c.stroke(); c.restore(); }
    } else {
      c.save(); c.translate(-9, hy - 12); c.fillStyle = '#eaf2ff'; c.shadowColor = '#9fc3ff'; c.shadowBlur = 8; ell(c, 0, 0, 5, 5); c.fill(); c.shadowBlur = 0; c.fillStyle = mix('#cfdcf2', '#9fb2d6', n); ell(c, 1.8, -.6, 4.4, 4.4); c.fill(); c.restore();
    }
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
    c.strokeStyle = '#5b3a0c'; c.lineWidth = 3.4; c.stroke();   // 어두운 윤곽 (밝은 하늘에서도 보이게)
    c.strokeStyle = '#fff6d6'; c.lineWidth = 1.4; c.stroke();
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
  // 밝은 낮 하늘 · 어두운 밤하늘 어디서나 보이도록: 어두운 윤곽 + 밝은 코어 + 색 글로우 + 꼬리 궤적
  function drawArrow(c, b, o) {
    const a = Math.atan2(b.vy, b.vx), len = o.len || 20;
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round';
    // 꼬리 궤적
    const tg = c.createLinearGradient(-len - 56, 0, -len, 0); tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, o.trail);
    c.strokeStyle = tg; c.lineWidth = 8; c.beginPath(); c.moveTo(-len - 56, 0); c.lineTo(-len, 0); c.stroke();
    // 윤곽 → 코어
    c.strokeStyle = o.rim; c.lineWidth = 8; c.beginPath(); c.moveTo(-len, 0); c.lineTo(len * .6, 0); c.stroke();
    c.shadowColor = o.glow; c.shadowBlur = 14; c.strokeStyle = o.core; c.lineWidth = 3.8;
    c.beginPath(); c.moveTo(-len, 0); c.lineTo(len * .6, 0); c.stroke(); c.shadowBlur = 0;
    // 깃
    c.strokeStyle = o.rim; c.lineWidth = 5; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-len - 7, -6); c.moveTo(-len, 0); c.lineTo(-len - 7, 6); c.stroke();
    c.strokeStyle = o.core; c.lineWidth = 2; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-len - 7, -6); c.moveTo(-len, 0); c.lineTo(-len - 7, 6); c.stroke();
    // 촉 (큰 윤곽 + 흰 코어)
    c.fillStyle = o.rim; c.beginPath(); c.moveTo(len * .5, -8.5); c.lineTo(len + 9, 0); c.lineTo(len * .5, 8.5); c.closePath(); c.fill();
    c.fillStyle = o.head; c.beginPath(); c.moveTo(len * .55, -5); c.lineTo(len + 3, 0); c.lineTo(len * .55, 5); c.closePath(); c.fill();
    c.restore();
  }
  const SUN_ARROW = { len: 20, rim: '#5b1a05', core: '#ffe27a', glow: '#ff8a1f', trail: 'rgba(255,110,20,.6)', head: '#fff7d0' };
  const MOON_ARROW = { len: 15, rim: '#0a1448', core: '#f4f9ff', glow: '#6ea8ff', trail: 'rgba(110,170,255,.55)', head: '#ffffff' };
  const POISON_ARROW = { len: 21, rim: '#2a0a3a', core: '#c8ff5a', glow: '#7dff3a', trail: 'rgba(120,255,60,.5)', head: '#f2ffc8' };
  const drawSunArrow = (c, b) => drawArrow(c, b, SUN_ARROW);
  const drawMoonArrow = (c, b) => drawArrow(c, b, MOON_ARROW);
  const drawPoisonArrow = (c, b) => {
    // 피톤의 독: 뱀처럼 굽이치는 꼬리
    const a = Math.atan2(b.vy, b.vx);
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.lineCap = 'round';
    for (const [w, col] of [[7, '#2a0a3a'], [3.2, '#a6f23a']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let i = 0; i <= 14; i++) { const x = -26 - i * 5, y = Math.sin(i * .9 - b.t * 22) * (2 + i * .5); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
    c.restore();
    drawArrow(c, b, POISON_ARROW);
  };
  const drawLightArrow = (c, b) => {
    const a = Math.atan2(b.vy, b.vx);
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.lineCap = 'round';
    const g0 = c.createLinearGradient(-150, 0, 24, 0); g0.addColorStop(0, 'rgba(91,26,5,0)'); g0.addColorStop(1, 'rgba(91,26,5,.9)');
    c.strokeStyle = g0; c.lineWidth = 19; c.beginPath(); c.moveTo(-150, 0); c.lineTo(18, 0); c.stroke();
    const g1 = c.createLinearGradient(-130, 0, 20, 0); g1.addColorStop(0, 'rgba(255,150,20,0)'); g1.addColorStop(1, 'rgba(255,176,40,1)');
    c.strokeStyle = g1; c.lineWidth = 12; c.beginPath(); c.moveTo(-130, 0); c.lineTo(18, 0); c.stroke();
    c.shadowColor = '#ff7a10'; c.shadowBlur = 22; c.strokeStyle = '#fffbe8'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-110, 0); c.lineTo(18, 0); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#5b1a05'; c.beginPath(); c.moveTo(8, -14); c.lineTo(42, 0); c.lineTo(8, 14); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(12, -8); c.lineTo(32, 0); c.lineTo(12, 8); c.closePath(); c.fill();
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
      c.save();
      if (this.phase === 'tele') {
        const k = this.t / .85, pulse = .5 + .5 * Math.abs(Math.sin(this.t * 14));
        // 낙하 구역(180 폭) 예고: 어두운 + 밝은 이중 점선
        c.setLineDash([12, 9]);
        for (const [w, col] of [[5, 'rgba(91,26,5,.85)'], [2.2, `rgba(255,${190 + 40 * pulse},70,1)`]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath();
          c.moveTo(x - 90, y); c.lineTo(x - 90, y - 260); c.moveTo(x + 90, y); c.lineTo(x + 90, y - 260); c.stroke();
        }
        c.setLineDash([]);
        c.fillStyle = `rgba(255,120,20,${.12 + .16 * k})`; c.fillRect(x - 90, y - 260, 180, 260);
        c.fillStyle = `rgba(255,90,10,${.2 + .3 * k})`; ell(c, x, y, 90, 14); c.fill();
        c.strokeStyle = 'rgba(91,26,5,.95)'; c.lineWidth = 6; ell(c, x, y, 90 * Math.max(.15, k), 14 * Math.max(.15, k)); c.stroke();
        c.strokeStyle = `rgba(255,${210 + 40 * pulse},90,1)`; c.lineWidth = 2.6; ell(c, x, y, 90 * Math.max(.15, k), 14 * Math.max(.15, k)); c.stroke();
        c.strokeStyle = 'rgba(91,26,5,.7)'; c.lineWidth = 4; ell(c, x, y, 90, 14); c.stroke();
      } else {
        const fade = this.phase === 'off' ? clamp(1 - (this.t - 3.85) / .35, 0, 1) : Math.min(1, (this.t - .85) * 6);
        const g = c.createLinearGradient(0, y - 260, 0, y);
        g.addColorStop(0, 'rgba(255,170,40,0)'); g.addColorStop(.55, `rgba(255,140,20,${.3 * fade})`); g.addColorStop(1, `rgba(255,90,10,${.6 * fade})`);
        c.fillStyle = g; c.fillRect(x - 90, y - 260, 180, 260);
        // 기둥 테두리: 어두운 진홍 + 밝은 안쪽선
        for (const [w, col] of [[5, `rgba(91,26,5,${.9 * fade})`], [2, `rgba(255,236,150,${fade})`]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - 90, y - 260); c.lineTo(x - 90, y); c.moveTo(x + 90, y - 260); c.lineTo(x + 90, y); c.stroke();
        }
        c.strokeStyle = `rgba(255,246,200,${.7 * fade})`; c.lineWidth = 2.5;
        for (let i = 0; i < 5; i++) { const xx = x - 70 + i * 35 + Math.sin(this.t * 3 + i) * 6; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx + 8, y - 240); c.stroke(); }
        c.fillStyle = `rgba(255,80,10,${.55 * fade})`; ell(c, x, y, 100, 18); c.fill();
        c.strokeStyle = `rgba(91,26,5,${.95 * fade})`; c.lineWidth = 5; ell(c, x, y, 100, 18); c.stroke();
        c.fillStyle = `rgba(255,250,215,${.85 * fade})`; ell(c, x, y, 58, 9); c.fill();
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
      const a = run ? .9 : Math.min(.75, this.t / .85 * .75);
      if (!run) {
        c.save(); c.setLineDash([12, 8]);
        for (const [w, col] of [[5, 'rgba(8,16,70,.7)'], [2.2, `rgba(225,238,255,${.55 + .4 * Math.abs(Math.sin(this.t * 12))})`]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(this.ar.x0, this.gy - 36); c.lineTo(this.ar.x1, this.gy - 36); c.stroke();
        }
        c.setLineDash([]); c.restore();
      }
      const leg = run ? Math.sin(this.t * 26) * 10 : 0;
      const shape = (fillA, lineW, col) => {
        c.fillStyle = fillA; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
        ell(c, -4, -44, 30, 14); c.fill();                  // 몸
        c.beginPath(); c.moveTo(18, -50); c.lineTo(30, -70); c.lineTo(38, -68); c.lineTo(30, -46); c.fill(); // 목
        ell(c, 38, -72, 9, 6); c.fill();                    // 머리
        c.lineWidth = lineW; c.beginPath();                 // 다리
        c.moveTo(-24, -36); c.lineTo(-28 + leg, -2); c.moveTo(-14, -36); c.lineTo(-10 - leg, -2);
        c.moveTo(10, -36); c.lineTo(14 + leg, -2); c.moveTo(18, -38); c.lineTo(22 - leg, -2); c.stroke();
        c.lineWidth = lineW * .8;                           // 뿔
        c.beginPath(); c.moveTo(36, -78); c.lineTo(30, -96); c.lineTo(22, -104); c.moveTo(31, -92); c.lineTo(40, -102);
        c.moveTo(40, -78); c.lineTo(46, -94); c.lineTo(54, -100); c.moveTo(45, -90); c.lineTo(38, -100); c.stroke();
      };
      c.save(); c.translate(this.cx, this.gy); c.scale(this.dir, 1); c.globalAlpha = a;
      shape('rgba(8,18,80,.85)', 7, 'rgba(8,18,80,.9)');      // 어두운 윤곽 (낮 하늘에서도 보이게)
      c.globalCompositeOperation = 'lighter'; c.shadowColor = '#9fc3ff'; c.shadowBlur = 18;
      shape('rgba(190,215,255,.7)', 3, '#e8f1ff');
      c.restore();
    }
  }

  const gy0 = () => (World.lv && World.lv.ground) || 600;

  // ---------- 피톤의 독화살: 땅에 꽂히면 독기 장판을 남긴다 ----------
  class PythonArrow extends Entity {
    constructor(x, y, vx, vy) { super(x - 8, y - 8, 16, 16); this.vx = vx; this.vy = vy; this.z = 3; }
    update(dt) {
      super.update(dt); this.x += this.vx * dt; this.y += this.vy * dt;
      const p = World.player, a = World.lv.arena || { x0: 60, x1: World.lv.w - 60 };
      if (p && overlap(this, p)) { if (p.damage(1, this)) { this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#a6f23a', glow: true, max: 220 }); return; } }
      if (this.y + this.h >= gy0() - 4) { this.dead = true; World.add(new PoisonPatch(clamp(this.cx, a.x0 + 50, a.x1 - 50))); Audio2.noise(.25, .18, 700, 'lowpass'); return; }
      if (this.x < a.x0 - 120 || this.x > a.x1 + 120 || this.y < -200 || this.t > 4) this.dead = true;
    }
    draw(c) { drawPoisonArrow(c, this); }
  }
  class PoisonPatch extends Entity {
    constructor(x) { const g = gy0(); super(x - 75, g - 50, 150, 50); this.gx = x; this.gyy = g; this.tick = 0; this.z = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player, on = this.t >= .5 && this.t < 4.5;
      if (on) {
        this.tick -= dt;
        if (p && overlap(this, p) && this.tick <= 0) { if (p.damage(1, { cx: this.gx, x: this.gx })) this.tick = .8; }
        if (Math.random() < .35) Particles.add({ x: this.gx + rand(-60, 60), y: this.gyy - rand(0, 14), vy: -rand(30, 90), life: .7, size: 3, color: Math.random() < .5 ? '#a6f23a' : '#e9c24a', glow: true });
      }
      if (this.t > 4.9) this.dead = true;
    }
    draw(c) {
      const x = this.gx, y = this.gyy, t = this.t;
      const a = t < .5 ? t / .5 * .55 : t > 4.5 ? Math.max(0, 1 - (t - 4.5) / .4) : 1, on = t >= .5;
      if (a <= 0) return;
      c.save(); c.globalAlpha = a;
      const g = c.createLinearGradient(0, y - 50, 0, y); g.addColorStop(0, 'rgba(150,230,60,0)'); g.addColorStop(1, on ? 'rgba(110,210,40,.5)' : 'rgba(110,210,40,.25)');
      c.fillStyle = g; c.fillRect(x - 75, y - 50, 150, 50);
      c.fillStyle = on ? 'rgba(88,190,30,.9)' : 'rgba(88,190,30,.5)'; ell(c, x, y, 78, 10); c.fill();
      c.strokeStyle = '#2a0a3a'; c.lineWidth = 5; ell(c, x, y, 78, 10); c.stroke();
      c.strokeStyle = on ? '#e9c24a' : 'rgba(233,194,74,.6)'; c.lineWidth = 2; ell(c, x, y, 78, 10); c.stroke();
      // 피톤(뱀)의 S자 문양
      c.strokeStyle = '#2a0a3a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i <= 16; i++) { const px = x - 52 + i * 6.5, py = y - 5 + Math.sin(i * .8 + t * 4) * 5; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke(); c.strokeStyle = '#e9c24a'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#2a0a3a'; ell(c, x + 54, y - 5 + Math.sin(16 * .8 + t * 4) * 5, 5, 4); c.fill();
      c.restore();
    }
  }

  // ---------- 아폴론의 리라: 음표 파동 ----------
  class LyreNote extends Entity {
    constructor(x, y0, lane, dir) { super(x - 12, y0 - 12, 24, 24); this.x0 = x; this.y0 = y0; this.lane = lane; this.dir = dir; this.z = 3; this.cx0 = x; }
    update(dt) {
      super.update(dt);
      this.cx0 += this.dir * 340 * dt;
      const k = clamp(this.t / .5, 0, 1), ey = lerp(this.y0, this.lane, easeOut(k)) + Math.sin(this.t * 8) * 30 * k;
      this.x = this.cx0 - 12; this.y = ey - 12;
      const p = World.player, a = World.lv.arena || { x0: 60, x1: World.lv.w - 60 };
      if (p && !this.hitDone && overlap({ x: this.cx - 10, y: this.cy - 10, w: 20, h: 20 }, p)) { if (p.damage(1, this)) { this.hitDone = true; this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#ffd65a', glow: true, max: 240 }); } }
      if (this.cx < a.x0 - 60 || this.cx > a.x1 + 60 || this.t > 6) this.dead = true;
    }
    draw(c) {
      const x = this.cx, y = this.cy;
      c.save(); c.translate(x, y); c.scale(this.dir, 1);
      // 음파 (어두운 + 밝은 호)
      for (let i = 0; i < 3; i++) for (const [w, col] of [[4.5, 'rgba(91,26,5,.8)'], [1.8, `rgba(255,230,130,${.9 - i * .25})`]]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(-4, 0, 16 + i * 8, -.7, .7); c.stroke();
      }
      // ♪ : 머리 + 줄기 + 꼬리 (윤곽 → 금색)
      for (const [grow, fillc] of [[2.5, '#5b1a05'], [0, '#ffd65a']]) {
        c.fillStyle = fillc; c.strokeStyle = fillc;
        ell(c, -5, 7, 7 + grow, 5 + grow); c.fill();
        c.lineWidth = 3 + grow * 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(1, 6); c.lineTo(1, -14); c.quadraticCurveTo(10, -12, 10, -4); c.stroke();
      }
      c.restore();
    }
  }

  // ---------- 지평 섬광 / 달빛 지평 (엎드려 피하기): 지면 위 HZ.gap 보다 높은 곳 전부를 가로질러 쓸고 가는 빛의 띠. 바닥 쪽 HZ.gap 높이만 틈이다 ----------
  // 판정 = 그려진 띠(박스) 그대로. 틈(38) 이 엎드린 키(CROUCH_H=34) 보다 4px 크다. 서 있기 · 점프 · 활공은 맞고, 엎드리기 · 대시(무적)는 피한다.
  const HZ = { gap: 38, tele: .9, speed: 520, w: 40, dmg: 1 };
  class HorizonWave extends Entity {
    constructor(boss, cx, dir, gy, moon) {
      const top = -240; // 화면 위쪽 끝 너머까지
      super(cx - HZ.w / 2, top, HZ.w, gy - HZ.gap - top);
      this.boss = boss; this.dir = dir; this.vx = dir * HZ.speed; this.hit = false; this.moon = !!moon; this.z = 6;
    }
    update(dt) {
      super.update(dt); this.x += this.vx * dt;
      const p = World.player;
      if (p && !this.hit && overlap(this, p) && p.damage(HZ.dmg, this)) {
        this.hit = true; Particles.burst(p.cx, p.cy, 10, { color: this.moon ? '#cfe2ff' : '#ffd65a', glow: true, max: 220 });
      }
      if (Math.random() < .5) Particles.add({ x: this.cx - this.dir * 6, y: rand(Math.max(0, this.y), this.feet), vx: -this.dir * rand(40, 140), vy: rand(-20, 20), life: .3, size: 3, color: this.moon ? 'rgba(200,225,255,.85)' : 'rgba(255,226,130,.85)' });
      const a = this.boss.arena;
      if (this.dir > 0 ? this.cx > a.x1 + 60 : this.cx < a.x0 - 60) this.dead = true;
    }
    draw(c) {
      const x = this.x, y = this.y, w = this.w, h = this.h, d = this.dir, t = this.t, by = y + h, m = this.moon;
      c.fillStyle = m ? 'rgba(10,20,72,.5)' : 'rgba(91,26,5,.45)'; c.fillRect(x, y, w, h);                 // 바깥 띠 (판정 박스 전체)
      c.fillStyle = m ? 'rgba(110,168,255,.62)' : 'rgba(255,150,30,.62)'; c.fillRect(x + 7, y, w - 14, h);  // 안쪽 띠
      c.fillStyle = m ? 'rgba(244,249,255,.95)' : 'rgba(255,250,215,.95)'; c.fillRect(x + w / 2 - 3, y, 6, h); // 중심선
      c.fillRect(d > 0 ? x + w - 4 : x, y, 4, h);                                                          // 진행 방향 날
      c.fillStyle = m ? 'rgba(225,238,255,.7)' : 'rgba(255,236,160,.7)';
      for (let i = 0; i < 16; i++) { const yy = by - 14 - ((i * 53 + t * 700) % 640); const o = (i * 7) % 14; c.fillRect(d > 0 ? x + 2 : x + 2 + o, yy, w - 4 - o, 2); } // 빛줄기
      c.fillStyle = m ? '#e8f1ff' : '#fff6d0'; c.fillRect(x, by - 3, w, 3);                                 // 아랫변(= 틈 윗선)
    }
  }
  // 예고: 바닥 틈은 초록(안전), 위쪽은 붉은 줄무늬가 차오른다. 면과 선으로만 (그림자 · 블러 없음)
  function drawHorizonTele(c, ar, gy, k, dir, t, moon, startX, pl) {
    const gapY = gy - HZ.gap, rise = 640 * easeOut(k), W2 = ar.x1 - ar.x0;
    c.save();
    c.fillStyle = `rgba(255,60,70,${.08 + .12 * k})`; c.fillRect(ar.x0, gapY - rise, W2, rise);
    c.beginPath(); c.rect(ar.x0, gapY - rise, W2, rise); c.clip(); // 붉은 줄무늬 (사선)
    c.strokeStyle = `rgba(255,90,100,${.2 + .35 * k})`; c.lineWidth = 7; c.beginPath();
    for (let x = ar.x0 - 640; x < ar.x1; x += 30) { c.moveTo(x, gapY); c.lineTo(x + 640, gapY - 640); }
    c.stroke(); c.restore();
    const pulse = .5 + Math.sin(t * 14) * .5;
    c.fillStyle = `rgba(90,235,140,${.26 + .12 * pulse})`; c.fillRect(ar.x0, gapY, W2, HZ.gap); // 안전한 틈
    c.fillStyle = 'rgba(190,255,210,.95)'; c.fillRect(ar.x0, gapY - 1.5, W2, 3);
    // 띠가 출발할 자리 (지평선에서 차오르는 빛)
    c.fillStyle = moon ? `rgba(190,215,255,${.2 + .4 * k})` : `rgba(255,214,90,${.2 + .4 * k})`; c.fillRect(startX - HZ.w / 2, gapY - 640 * easeOut(k), HZ.w, 640 * easeOut(k));
    c.fillStyle = moon ? `rgba(235,244,255,${.45 + .4 * k})` : `rgba(255,246,208,${.45 + .4 * k})`; // 진행 방향 화살표
    for (let i = 1; i <= 5; i++) { const ax = lerp(ar.x0, ar.x1, dir > 0 ? i / 6 : 1 - i / 6), ay = gapY - 70; c.beginPath(); c.moveTo(ax + dir * 16, ay); c.lineTo(ax - dir * 8, ay - 13); c.lineTo(ax - dir * 8, ay + 13); c.closePath(); c.fill(); }
    if (pl) { // "엎드려!(↓)"
      c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,25,20,.85)';
      const tx = clamp(pl.cx, ar.x0 + 60, ar.x1 - 60), ty = gy - 104 - (Math.sin(t * 10) > 0 ? 2 : 0);
      c.strokeText('엎드려!(↓)', tx, ty); c.fillStyle = '#c8ffd9'; c.fillText('엎드려!(↓)', tx, ty);
    }
  }

  // ---------- 신탁(Delphi) 문양: 다음 공격을 알려준다 ----------
  function drawOracle(c, x, y, kind, k, t) {
    const r = 24 * (.7 + .3 * easeOut(clamp(k * 2, 0, 1)));
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(40,14,4,.78)'; ell(c, 0, 0, r + 3, r + 3); c.fill();
    c.strokeStyle = '#5b1a05'; c.lineWidth = 5; ell(c, 0, 0, r, r); c.stroke();
    c.strokeStyle = `rgba(255,${210 + 30 * Math.sin(t * 20)},90,1)`; c.lineWidth = 2.4; ell(c, 0, 0, r, r); c.stroke();
    c.setLineDash([3, 5]); c.lineDashOffset = -t * 30; c.lineWidth = 1.4; ell(c, 0, 0, r - 5, r - 5); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#ffe27a'; c.fillStyle = '#ffe27a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
    if (kind === 'arrow') { c.beginPath(); c.moveTo(-12, 8); c.lineTo(12, -8); c.stroke(); c.beginPath(); c.moveTo(12, -8); c.lineTo(5, -8); c.moveTo(12, -8); c.lineTo(12, -1); c.stroke(); c.beginPath(); c.arc(-3, 3, 12, -2.3, -.2); c.stroke(); }
    else if (kind === 'light') { c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke(); c.beginPath(); c.moveTo(8, -6); c.lineTo(15, 0); c.lineTo(8, 6); c.stroke(); ell(c, -8, 0, 4, 4); c.fill(); }
    else if (kind === 'sun') { ell(c, 0, 0, 5, 5); c.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke(); } }
    else if (kind === 'swoop') { ell(c, 0, 0, 9, 9); c.stroke(); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + t * 3; c.beginPath(); c.moveTo(Math.cos(a) * 2, Math.sin(a) * 2); c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); c.stroke(); } c.beginPath(); c.moveTo(-15, 11); c.lineTo(15, 11); c.stroke(); }
    else if (kind === 'python') { c.strokeStyle = '#b8f24a'; c.beginPath(); for (let i = 0; i <= 12; i++) { const px = -12 + i * 2, py = Math.sin(i * .9) * 7; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); ell(c, 12, Math.sin(12 * .9) * 7, 2.6, 2.6); c.fill(); }
    else if (kind === 'lyre') { c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(-14, 4, -4, 12); c.moveTo(8, -10); c.quadraticCurveTo(14, 4, 4, 12); c.moveTo(-8, -10); c.lineTo(8, -10); c.stroke(); c.lineWidth = 1.2; for (const sx of [-4, 0, 4]) { c.beginPath(); c.moveTo(sx, -10); c.lineTo(sx * .6, 11); c.stroke(); } }
    c.restore();
  }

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
      this.oracle = null; this.lyreN = 0; this.lyreDir = 1; this.lanes = [];
      this.blocks = []; this.pend = []; this.blockT = 1.5; this.blockWave = 0;
      this.horizonCD = 12; this.horizonSaid = false; this.horizon = null; this.hzDir = 1; this.hzTx = x; // 지평 섬광: 쿨다운은 update(dt) 의 dt 로만 줄어든다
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

    // ===== 태양 블록: 공중에 무작위로 생겼다가 태양 빛에 불타 사라지는 발판 (페이즈 2에서는 달석으로 굳어 영구 유지) =====
    // 지금 올라설 수 있는 면: 바닥 + 정적 발판 + 살아 있는 블록(남은 수명 포함)
    surfaces() {
      const a = this.arena, list = [{ x: a.x0, w: a.x1 - a.x0, y: this.groundY, rem: 1e9, ground: true }];
      for (const o of World.oneway) list.push({ x: o.x, w: o.w, y: o.y, rem: o.sunBlk && !o.perm ? o.rem : 1e9, o });
      return list;
    }
    // 더블 점프(상승 최대 약 219px, 보수적으로 175px) · 수평 이동(약 200px) 기준 도달 가능성. 반환: 가장 믿을 만한 지지면
    reachSupport(x, w, y, surfaces) {
      let best = null, bestBlk = null;
      for (const S of surfaces) {
        if (S.rem < 3.5) continue;
        const rise = S.y - y, gap = Math.max(0, Math.max(S.x - (x + w), x - (S.x + S.w)));
        if (rise < 30 || gap > 165 || rise > 175 - gap * .3) continue;
        if (!best || S.rem > best.rem) best = S;
        if (S.rem < 1e8 && S.rem >= 5 && (!bestBlk || S.rem > bestBlk.rem)) bestBlk = S;   // 다른 태양 블록 위에서 이어 뛰는 경로
      }
      return bestBlk && Math.random() < .55 ? bestBlk : best;   // 블록→블록 징검다리도 자주 나오게
    }
    findSpawn() {
      const a = this.arena, gy = this.groundY, surf = this.surfaces();
      for (let tries = 0; tries < 40; tries++) {
        const w = Math.round(rand(110, 150));
        let x = Math.round(rand(a.x0 + 30, a.x1 - 30 - w));
        // 절반은 단일 점프(약 115px 이하)로도 닿는 낮은 블록, 절반은 더블 점프가 필요한 높이
        const lowMode = Math.random() < .5;
        let y = Math.round(gy - (lowMode ? rand(100, 190) : rand(190, 300)));
        // 살아 있는 블록 근처에 이어 붙여 '블록 → 블록' 징검다리를 만든다
        const alive = this.blocks.filter(o => !o.perm && o.rem >= 6);
        if (alive.length && Math.random() < .5) {
          const B = alive[Math.floor(rand(0, alive.length))], side = Math.random() < .5 ? -1 : 1;
          x = Math.round(clamp(side > 0 ? B.x + B.w + rand(10, 110) : B.x - w - rand(10, 110), a.x0 + 30, a.x1 - 30 - w));
          y = Math.round(clamp(B.y - rand(45, 125), gy - 300, gy - 90));
        }
        let ok = true;
        for (const S of surf) { if (S.ground) continue; if (x < S.x + S.w + 30 && x + w > S.x - 30 && Math.abs(y - S.y) < 70) { ok = false; break; } }
        if (!ok) continue;
        for (const q of this.pend) if (x < q.x + q.w + 30 && x + w > q.x - 30 && Math.abs(y - q.y) < 70) { ok = false; break; }
        if (!ok) continue;
        if (!this.grounded && overlap({ x, y: y - 10, w, h: 34 }, { x: this.px - 70, y: this.fy - 100, w: 140, h: 150 })) continue;
        if (lowMode) { const S1 = surf.filter(S => S.rem >= 3.5 && S.y - y >= 30 && S.y - y <= 115 && Math.max(0, Math.max(S.x - (x + w), x - (S.x + S.w))) <= 160); if (!S1.length) continue; }
        const S = this.reachSupport(x, w, y, surf);
        if (!S) continue;
        const life = Math.min(rand(7.5, 10), S.rem - .5);
        if (life < 5) continue;
        return { x, y, w, life, sup: S, low: lowMode };
      }
      return null;
    }
    updateBlocks(dt) {
      // 페이즈 1: 대기열 → 햇빛 예고 → 생성 → 수명 → 불타 소멸
      if (this.active && !this.phase2 && !this.down && this.state !== 'transform') {
        this.blockT -= dt;
        if (this.blockT <= 0) {
          const n = 1 + Math.floor(rand(0, 3));
          for (let i = 0; i < n && this.blocks.length + this.pend.length < 4; i++) { const sp = this.findSpawn(); if (sp) this.pend.push({ x: sp.x, y: sp.y, w: sp.w, life: sp.life, t: 0 }); }
          this.blockT = rand(3.5, 5);
        }
      }
      for (const q of this.pend) {
        q.t += dt;
        if (q.t >= .65) {
          q.done = true;
          const o = { x: q.x, y: q.y, w: q.w, h: 14, sunBlk: true, perm: false, life: q.life, rem: q.life, burn: 0, spawnK: 0 };
          World.oneway.push(o); this.blocks.push(o);
          Particles.burst(q.x + q.w / 2, q.y, 14, { color: '#ffe27a', glow: true, max: 260 }); Audio2.tone(900, .25, 'triangle', .06, 1500);
        }
      }
      this.pend = this.pend.filter(q => !q.done);
      for (const o of this.blocks) {
        if (o.perm) continue;
        o.rem -= dt; o.spawnK = clamp((o.life - o.rem) / .35, 0, 1);
        o.burn = o.rem <= 1.2 ? clamp(1 - o.rem / 1.2, 0, 1) : 0;
        if (o.burn > 0 && Math.random() < dt * 40 * o.burn) Particles.add({ x: o.x + rand(0, o.w), y: o.y + rand(-4, 12), vx: rand(-20, 20), vy: -rand(30, 120), life: .6, size: rand(2, 4), color: Math.random() < .5 ? '#ff7a1a' : '#ffd05a', glow: true });
        if (o.rem <= 0) {
          o.dead = true;
          Particles.burst(o.x + o.w / 2, o.y + 4, 22, { color: '#ff7a1a', glow: true, max: 300, g: 300 }); Particles.burst(o.x + o.w / 2, o.y + 4, 10, { color: '#6b5b52', max: 160, g: -80 });
          Audio2.noise(.35, .2, 1400, 'bandpass');
        }
      }
      for (const o of this.blocks) if (o.dead) { const i = World.oneway.indexOf(o); if (i >= 0) World.oneway.splice(i, 1); }
      this.blocks = this.blocks.filter(o => !o.dead);
    }
    // 페이즈 2 진입(또는 사망): 남은 블록은 달석으로 굳어 영구 유지
    freezeBlocks() {
      this.pend = [];
      for (const o of this.blocks) { if (!o.perm) { o.perm = true; o.moon = true; o.burn = 0; o.spawnK = 1; Particles.burst(o.x + o.w / 2, o.y, 12, { color: '#cfe2ff', glow: true, max: 240 }); } }
    }
    killHazards() { for (const e of World.ents) if (e instanceof SunZone || e instanceof PoisonPatch || e instanceof PythonArrow || e instanceof LyreNote || e instanceof HorizonWave) e.dead = true; this.horizon = null; }

    beginAttack(nm, p) {
      if (nm === 'arrow') { this.fireLeft = 3; this.setState('arrow'); }
      else if (nm === 'light') { this.setState('lightAim'); this.tele = { type: 'line', t: 0, tx: p.cx, ty: p.cy, col: 'sun' }; Audio2.tone(400, .7, 'sine', .06, 1600); }
      else if (nm === 'sun') this.setState('sunCast');
      else if (nm === 'python') { this.setState('pyAim'); this.tele = { type: 'line', t: 0, tx: p.cx, ty: p.cy, col: 'poison' }; Audio2.tone(300, .8, 'sawtooth', .05, 700); }
      else if (nm === 'lyre') { this.setState('lyreCast'); this.lyreN = 0; this.facePlayer(); this.lyreDir = this.face; const L = [this.groundY - 40, this.groundY - 92, this.groundY - 150]; this.lanes = L.sort(() => Math.random() - .5); sfx('warn'); }
      else { this.setState('swoopWind'); sfx('warn'); }
    }
    // ===== 지평 섬광 / 달빛 지평 (엎드려 피하기) : 한 번에 하나만 — 다른 위험(장판 · 화살 · 음표 · 사슴)이 모두 사라진 뒤에만 시작 =====
    hzReady() { return this.active && !this.down && this.horizonCD <= 0 && (this.phase2 || this.hp <= this.maxHp * .9); }
    hzClear() { for (const e of World.ents) if (!e.dead && (e instanceof SunZone || e instanceof PoisonPatch || e instanceof PythonArrow || e instanceof LyreNote || e instanceof MoonDeer || e instanceof Bullet || e instanceof HorizonWave)) return false; return true; }
    hzStart(p) { // 플레이어에게서 먼 쪽 끝으로 가서 반대편으로 쓸어낸다 (도착 전까지는 예고도 위험도 없음)
      const a = this.arena, right = p ? p.cx < (a.x0 + a.x1) / 2 : this.px < (a.x0 + a.x1) / 2;
      this.hzTx = right ? a.x1 - 90 : a.x0 + 90; this.hzDir = right ? -1 : 1;
      this.horizonCD = this.phase2 ? rand(14, 19) : rand(20, 26);
      this.oracle = null; this.setState(this.grounded ? 'hzOut2' : 'hzOut');
    }
    hzTeleBegin(p) {
      this.tele = { type: 'horizon', dir: this.hzDir, moon: this.phase2, t: 0 }; this.face = this.hzDir; sfx('warn');
      if (!this.horizonSaid && p) { this.horizonSaid = true; UI.bubble(p, '지평선을 따라 빛이 쓸고 와! 아래 틈으로 — ↓ 로 엎드려!', 2.4); }
    }
    hzFire() {
      this.tele = null; this.cast = 0; this.chGlow = 1; sfx('slash3'); World.shake(4, .2);
      this.horizon = World.add(new HorizonWave(this, this.px + this.hzDir * 30, this.hzDir, this.groundY, this.phase2));
    }
    shootPython(tx, ty) {
      const b = this.bowPos(), a = Math.atan2(ty - b.y, tx - b.x);
      World.add(new PythonArrow(b.x, b.y, Math.cos(a) * 860, Math.sin(a) * 860));
      Audio2.tone(500, .3, 'sawtooth', .07, 150); Audio2.noise(.25, .2, 1200, 'bandpass');
    }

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
      this.oracle = null; this.freezeBlocks(); this.killHazards();
      this.horizonCD = Math.min(this.horizonCD, rand(6, 10));
    }
    die() {
      this.hp = 0; this.down = true; this.active = false; this.tele = null; this.drawK = 0; this.cast = 0;
      if (!this.grounded) { this.grounded = true; this.w = 34; this.h = 76; this.x = this.px - 17; this.y = this.groundY - 76; this.chAlpha = 0; }
      this.vx = 0; this.setState('down'); this.oracle = null; this.freezeBlocks(); this.killHazards();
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
      if (this.active && !this.down) this.horizonCD = Math.max(0, this.horizonCD - dt);
      if (this.tele) this.tele.t += dt;
      this.updateBlocks(dt);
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
          this.facePlayer();
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          if (this.oracle) { // 신탁: 다음 공격을 0.55초 동안 문양으로 알려 준다
            this.oracle.t += dt;
            if (this.oracle.t >= .55) { const nm = this.oracle.nm; this.oracle = null; if (p) this.beginAttack(nm, p); }
            break;
          }
          glideTo(170);
          if (this.st > this.gapDur) {
            if (this.hzReady()) { if (p && this.hzClear()) this.hzStart(p); break; } // 지평 섬광 차례면 다른 위험이 모두 사라질 때까지 기다린다
            if (this.atkCount >= 3) { this.atkCount = 0; this.setState('dip'); break; }
            this.atkCount++;
            const nm = this.pick([['arrow', 3.6], ['light', 2.3], ['sun', 2.3], ['swoop', 1.8], ['python', 1.9], ['lyre', 2]]);
            this.oracle = { nm, t: 0 }; Audio2.tone(880, .3, 'sine', .05, 1320);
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
        case 'pyAim': {
          this.fy = lerp(this.fy, this.hoverY + bob * .3, ease(.08));
          this.drawK = clamp(this.st / .6, 0, 1);
          if (this.st < .5 && p) { this.facePlayer(); this.tele.tx = p.cx; this.tele.ty = p.cy; }
          if (this.st >= .8) { this.shootPython(this.tele.tx, this.tele.ty); this.tele = null; this.drawK = 0; this.setState('lightRec'); }
          break;
        }
        case 'lyreCast': {
          this.fy = lerp(this.fy, this.hoverY + bob * .4, ease(.08));
          this.cast = clamp(this.st / .45, 0, 1);
          const times = [.6, .9, 1.2];
          while (this.lyreN < 3 && this.st >= times[this.lyreN]) {
            const b = this.bowPos(); World.add(new LyreNote(this.px + this.lyreDir * 44, this.fy - 36, this.lanes[this.lyreN], this.lyreDir));
            Audio2.tone(660 + this.lyreN * 220, .4, 'triangle', .08, 0); this.lyreN++;
          }
          if (this.st >= 1.6) { this.cast = 0; this.toGap(); }
          break;
        }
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
        // --- 지평 섬광: 마차가 먼 쪽 지평으로 날아가 → 0.9초 예고 → 지평 빔이 가로로 쓸고 감 (무방비로 낮게 내려앉는 보상 구간) ---
        case 'hzOut': {
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08)); this.chGlow = clamp(this.st / .3, 0, 1);
          const d = this.hzTx - this.px; this.px += clamp(d, -2400 * dt, 2400 * dt); this.face = d ? sign(d) : this.hzDir;
          if (Math.random() < .9) Particles.add({ x: this.px - this.face * 40, y: this.fy + rand(0, 24), vx: -this.face * 80, life: .4, size: 4, color: '#ffe58a', glow: true });
          if (Math.abs(d) < 6 || this.st > 1.2) { this.px = this.hzTx; this.hzTeleBegin(p); this.setState('hzTele'); }
          break;
        }
        case 'hzTele':
          this.fy = lerp(this.fy, this.hoverY + bob * .3, ease(.08)); this.face = this.hzDir;
          this.chGlow = clamp(this.st / .6, 0, 1); this.cast = clamp(this.st / .4, 0, 1);
          if (this.st >= HZ.tele) { this.hzFire(); this.setState('hzWave'); }
          break;
        case 'hzWave': // 띠가 지나가는 동안 마차는 낮게 내려앉는다
          this.chGlow = 1; this.face = this.hzDir; this.cast = Math.max(0, this.cast - dt * 4);
          this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 3) * 4, ease(.02));
          if (!this.horizon || this.horizon.dead || this.st > 6) { this.horizon = null; this.setState('hzRec'); }
          break;
        case 'hzRec': // 띠가 지나간 뒤에도 잠시 낮게 머문다 (공격 기회)
          this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 3) * 4, ease(.02)); this.facePlayer();
          if (this.st > 1.4) this.toGap();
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
            if (this.hzReady()) { if (p && this.hzClear()) this.hzStart(p); break; } // 달빛 지평 차례면 다른 위험이 모두 사라질 때까지 기다린다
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
        // --- 달빛 지평: 아르테미스가 먼 쪽 끝으로 달려가 → 0.9초 예고 → 달빛 띠가 쓸고 감 ---
        case 'hzOut2': {
          const d = this.hzTx - this.cx; this.vx = clamp(d / Math.max(dt, 1 / 120), -1100, 1100); this.running = true; this.face = d ? sign(d) : this.hzDir;
          if (Math.abs(d) < 24 || this.st > 1.4) { this.vx = 0; this.running = false; this.x = this.hzTx - this.w / 2; this.hzTeleBegin(p); this.setState('hzTele2'); }
          break;
        }
        case 'hzTele2':
          this.vx = 0; this.running = false; this.face = this.hzDir; this.cast = clamp(this.st / .4, 0, 1);
          if (this.st >= HZ.tele) { this.hzFire(); this.setState('hzWave2'); }
          break;
        case 'hzWave2':
          this.vx = 0; this.running = false; this.face = this.hzDir; this.cast = Math.max(0, this.cast - dt * 4);
          if (!this.horizon || this.horizon.dead || this.st > 6) { this.horizon = null; this.setState('p2rec'); this.recDur = 1.2; }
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
      // 태양 블록 생성 예고: 하늘에서 내려오는 햇빛 기둥
      for (const q of this.pend) {
        const k = clamp(q.t / .65, 0, 1), cx = q.x + q.w / 2, top = World.cam.y - 20;
        c.save();
        c.fillStyle = `rgba(255,120,20,${.15 + .3 * k})`; c.fillRect(cx - 10 - 8 * k, top, 20 + 16 * k, q.y - top);
        c.strokeStyle = 'rgba(91,26,5,.9)'; c.lineWidth = 4; c.setLineDash([10, 8]); c.strokeRect(q.x, q.y - 4, q.w, 18); c.setLineDash([]);
        c.strokeStyle = `rgba(255,${220 + 30 * Math.sin(this.t * 30)},90,1)`; c.lineWidth = 2; c.strokeRect(q.x, q.y - 4, q.w, 18);
        c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,236,160,${.35 * k})`; c.fillRect(cx - 4, top, 8, q.y - top);
        c.restore();
      }
      // 지평 섬광 / 달빛 지평 예고 (엎드려 피하기)
      if (this.tele && this.tele.type === 'horizon') drawHorizonTele(c, this.arena, this.groundY, clamp(this.st / HZ.tele, 0, 1), this.tele.dir, this.t, this.tele.moon, this.px + this.tele.dir * 30, World.player);
      // 조준선 (빛의 화살 / 피톤의 독화살): 어두운 선 + 밝은 선 이중 선
      if (this.tele && this.tele.type === 'line') {
        const b = this.bowPos(), an = Math.atan2(this.tele.ty - b.y, this.tele.tx - b.x), poison = this.tele.col === 'poison';
        const lockT = poison ? .5 : .45, locked = this.st >= lockT, k = clamp(this.tele.t / .75, 0, 1);
        const rim = poison ? 'rgba(42,10,58,.85)' : 'rgba(91,26,5,.85)', hot = poison ? `rgba(190,255,80,${locked ? 1 : .6 + .3 * k})` : `rgba(255,${locked ? 250 : 200},${locked ? 200 : 60},${locked ? 1 : .6 + .3 * k})`;
        c.save(); c.setLineDash(locked ? [] : [12, 9]);
        for (const [w, col] of [[locked ? 7 : 5, rim], [locked ? 3.2 : 2, hot]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(an) * 1800, b.y + Math.sin(an) * 1800); c.stroke();
        }
        c.setLineDash([]); c.restore();
      }
      // 리라 음표 경로 예고 (3개의 높이)
      if (this.state === 'lyreCast' && this.st < 1.25) {
        const x0 = this.px + this.lyreDir * 44, x1 = this.lyreDir > 0 ? this.arena.x1 : this.arena.x0;
        c.save(); c.setLineDash([6, 10]);
        for (let i = this.lyreN; i < 3; i++) for (const [w, col] of [[4, 'rgba(91,26,5,.6)'], [1.8, 'rgba(255,226,120,.95)']]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, this.lanes[i]); c.lineTo(x1, this.lanes[i]); c.stroke();
        }
        c.setLineDash([]); c.restore();
      }
      // 신탁 문양 (다음 공격 예고)
      if (this.oracle) drawOracle(c, this.px, this.fy - 118, this.oracle.nm, this.oracle.t / .55, this.t);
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

  // 태양 블록(페이즈 1): 짙은 윤곽 + 황금빛 돌 + 태양 문양. 불타기 직전에는 균열 · 아지랑이 · 깜빡임. 달석(페이즈 2 이후 영구): 은청색 석판 + 초승달.
  function drawSunBlock(c, o, t) {
    const x = o.x, y = o.y, w = o.w, cx = x + w / 2, k = o.spawnK === undefined ? 1 : o.spawnK;
    c.save();
    if (o.moon) {
      c.fillStyle = 'rgba(160,190,255,.25)'; ell(c, cx, y + 26, w * .5, 8); c.fill();
      const g = c.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#f1f6ff'); g.addColorStop(1, '#8aa0d8');
      c.fillStyle = g; rrect(c, x, y, w, 14, 5); c.fill();
      c.strokeStyle = '#0d1a4a'; c.lineWidth = 2.5; rrect(c, x, y, w, 14, 5); c.stroke();
      c.fillStyle = '#7f98d8'; c.beginPath(); c.moveTo(x + 10, y + 14); c.lineTo(x + w - 10, y + 14); c.lineTo(cx, y + 34); c.closePath(); c.fill();
      c.strokeStyle = '#0d1a4a'; c.lineWidth = 2; c.stroke();
      // 초승달 문양
      c.fillStyle = '#0d1a4a'; ell(c, cx, y + 7, 4.4, 4.4); c.fill(); c.fillStyle = '#e8f0ff'; ell(c, cx - .8, y + 7, 3.2, 3.2); c.fill(); c.fillStyle = '#8aa0d8'; ell(c, cx + 1.4, y + 6.4, 2.8, 2.8); c.fill();
      drawCrystal(c, cx, y + 30 + Math.sin(t * 2 + x) * 3, 6, '#9fc3ff', t);
      c.restore(); return;
    }
    const burn = o.burn || 0, flash = burn > 0 ? .5 + .5 * Math.sin(t * (14 + 14 * burn)) : 0;
    c.globalAlpha = .2 + .8 * k; c.translate(cx, y + 7); c.scale(.85 + .15 * k, .85 + .15 * k); c.translate(-cx, -(y + 7));
    // 햇빛 기둥 (불타는 중): 하늘에서 블록으로 모이는 빛
    if (burn > 0) {
      const top = (World.cam ? World.cam.y : 0) - 20;
      c.save(); c.fillStyle = `rgba(255,${150 - 60 * burn},20,${.12 + .28 * burn})`; c.fillRect(cx - 14, top, 28, y - top);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,236,170,${.3 * burn})`; c.fillRect(cx - 4, top, 8, y - top); c.restore();
    }
    c.fillStyle = 'rgba(255,120,20,.18)'; ell(c, cx, y + 26, w * .45, 7); c.fill();
    const hot = clamp(burn, 0, 1), g = c.createLinearGradient(0, y, 0, y + 14);
    g.addColorStop(0, mix('#fff0b8', '#ff9a50', hot)); g.addColorStop(1, mix('#e49a2a', '#d4301a', hot));
    c.fillStyle = g; rrect(c, x, y, w, 14, 5); c.fill();
    c.strokeStyle = '#5b1a05'; c.lineWidth = 3; rrect(c, x, y, w, 14, 5); c.stroke();
    c.fillStyle = mix('#c88a2a', '#8a2410', hot); c.beginPath(); c.moveTo(x + 10, y + 14); c.lineTo(x + w - 10, y + 14); c.lineTo(cx, y + 34); c.closePath(); c.fill();
    c.strokeStyle = '#5b1a05'; c.lineWidth = 2.4; c.stroke();
    // 태양 문양
    c.strokeStyle = '#7a3a08'; c.fillStyle = '#7a3a08'; c.lineWidth = 1.6; ell(c, cx, y + 7, 3, 3); c.fill();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t * .6; c.beginPath(); c.moveTo(cx + Math.cos(a) * 4.5, y + 7 + Math.sin(a) * 4.5); c.lineTo(cx + Math.cos(a) * 6.5, y + 7 + Math.sin(a) * 6.5); c.stroke(); }
    if (burn > 0) {
      // 균열 + 붉은 발광 + 깜빡임 + 아지랑이
      c.strokeStyle = `rgba(255,${200 - 120 * burn},40,${.5 + .5 * burn})`; c.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const bx = x + w * (.15 + .22 * i); c.beginPath(); c.moveTo(bx, y); c.lineTo(bx + 5, y + 5); c.lineTo(bx - 3, y + 9); c.lineTo(bx + 4, y + 14); c.stroke(); }
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,${120 + 80 * flash},30,${.25 * burn + .35 * burn * flash})`; rrect(c, x, y, w, 14, 5); c.fill(); c.restore();
      c.strokeStyle = `rgba(255,150,40,${.5 * burn})`; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { c.beginPath(); for (let j = 0; j <= 10; j++) { const px = x + 6 + j * (w - 12) / 10, py = y - 8 - i * 8 + Math.sin(t * 9 + j * .9 + i) * 3; j ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    } else drawCrystal(c, cx, y + 30 + Math.sin(t * 2 + x) * 3, 6, '#ff9a1a', t);
    c.restore();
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
        if (o.sunBlk) { drawSunBlock(c, o, t); continue; }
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

  // ---------- 보스 선택용 초상화: 아폴로와 아르테미스가 등을 맞대고 서 있다 (폭 약 ±54 · 높이 약 90, 발밑 기준) ----------
  // 다른 보스와 같은 단순한 스타일(drawLonas)로 그린다. 아폴로(낮)는 왼쪽을, 아르테미스(밤)는 오른쪽을 보며 등이 맞닿아 있다.
  function drawTwinPortrait(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    // 은은한 해 · 달 문장 (왼쪽은 따뜻하게, 오른쪽은 차갑게)
    c.save(); c.beginPath(); c.arc(0, -46, 44, 0, Math.PI * 2); c.clip();
    const lg = c.createLinearGradient(-44, 0, 44, 0); lg.addColorStop(0, 'rgba(255,214,110,.26)'); lg.addColorStop(.5, 'rgba(255,255,255,.08)'); lg.addColorStop(1, 'rgba(150,185,255,.28)');
    c.fillStyle = lg; c.fillRect(-44, -90, 88, 88); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -46, 44, 0, Math.PI * 2); c.stroke();
    // 바닥 그림자
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 0, 1, 40, 4.5); c.fill();
    const k = 1.15, off = 17;
    c.save(); c.translate(-off, Math.sin(t * 2) * .8); c.scale(k, k); drawLonas(c, 0, 0, -1, { t, night: 0 }); c.restore();
    c.save(); c.translate(off, Math.sin(t * 2 + 1.6) * .8); c.scale(k, k); drawLonas(c, 0, 0, 1, { t: t + 1.3, night: 1 }); c.restore();
    // 황금 리라: 등 뒤 리라는 맞댄 자세에서 아르테미스에게 가려지므로, 초상에서는 아폴로 머리 왼쪽 위에 띄운다
    c.save(); c.translate(-42, -86 + Math.sin(t * 2) * 1.2); c.rotate(-.25); c.strokeStyle = '#7a4a10'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-7, -11); c.quadraticCurveTo(-13, 3, -4, 12); c.moveTo(7, -11); c.quadraticCurveTo(13, 3, 4, 12); c.moveTo(-7, -11); c.lineTo(7, -11); c.stroke();
    c.strokeStyle = '#ffd65a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .9;
    for (const sx of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(sx, -11); c.lineTo(sx * .6, 11); c.stroke(); }
    c.restore();
    c.restore();
  }

  // ---------- 대화 초상화 ----------
  SPK.lonas = { name: '로나스', color: '#ffd65a', head: (c) => drawLonas(c, 0, 66, 1, { t: G.t, night: World.lonasNight || 0 }) };

  // ---------- 등록 ----------
  BOSSES.lonas = {
    id: 'lonas', order: 2, name: '로나스', title: '데미우르고스 로나스', ref: '아폴로 / 아르테미스', place: '제니스 · 물류 선착장',
    desc: '쌍둥이 신 아폴로와 아르테미스. 태양 마차에서 화살·독화살·리라 음표를 쏘고, 가끔 지평선을 따라 쓸고 오는 빛의 띠는 ↓ 로 엎드려 피해야 한다. 힘이 절반으로 꺾이면 달빛 아래 땅으로 내려온다. 하늘에 생기는 태양 블록은 곧 불타 사라진다.',
    stars: 3, theme: 'zenith', music: 'boss', spawnX: 1150, color: '#ffd65a',
    cls: () => Lonas,
    portrait: (c, x, y, s = 1) => drawTwinPortrait(c, x, y, s, G.t),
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

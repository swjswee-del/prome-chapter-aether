'use strict';
// ===== 이벤트 보스: 엘봇 (「L을 가져가」 밈) =====
(function () {
  const GYL = 600;
  const OL = 'rgba(28,31,51,.72)';
  const COL = { head: '#e4e8f0', torso: '#ff4f8b', pants: '#35407a', shoe: '#f4f6ff', L: '#ffd93d', shade: '#14141c' };

  // ----- 그래픽 헬퍼 (3톤 셀 셰이딩 · 어두운 외곽선 · 광택) -----
  const hex2 = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, k) => { const A = hex2(a), B = hex2(b), f = i => Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0'); return '#' + f(0) + f(1) + f(2); };
  const tones = col => ({ hi: mixHex(col, '#ffffff', .5), lo: mixHex(col, '#1c1f33', .32) });
  // 장난감 블록처럼 광택 있는 둥근 상자
  function cel(c, x, y, w, h, col, r = 3, o = {}) {
    const T = tones(col);
    c.save();
    rrect(c, x, y, w, h, r); c.fillStyle = col; c.fill();
    c.save(); rrect(c, x, y, w, h, r); c.clip();
    const sh = o.sh ?? 1, sw = Math.min(w * .3 * sh, 12); c.fillStyle = T.lo; c.fillRect(x + w - sw, y, sw, h); c.fillRect(x, y + h * (1 - .2 * sh), w, h * .2 * sh);
    c.fillStyle = T.hi; c.globalAlpha = .75; c.fillRect(x, y, Math.min(w * .16, 6), h); c.fillRect(x, y, w, Math.min(3, h * .16)); c.globalAlpha = 1;
    if (o.gloss) { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(x + w * .1, y + h * .06); c.lineTo(x + w * .5, y + h * .06); c.lineTo(x + w * .1, y + h * .55); c.closePath(); c.fill(); }
    c.restore();
    rrect(c, x, y, w, h, r); c.strokeStyle = OL; c.lineWidth = o.lw || 1.5; c.stroke();
    c.restore();
  }
  // 블록 위의 돌기(스터드)
  function stud3d(c, x, y, r, col) {
    const T = tones(col);
    c.fillStyle = T.lo; ell(c, x, y, r, r * .45); c.fill();
    c.fillStyle = col; c.fillRect(x - r, y - r * .8, r * 2, r * .8);
    c.fillStyle = T.hi; ell(c, x, y - r * .8, r, r * .45); c.fill();
    c.strokeStyle = OL; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y - r * .8, r, r * .45, 0, 0, Math.PI * 2); c.stroke();
  }
  // 외곽선이 있는 L 글리프 (이마 · 가슴 · 손)
  function lGlyph(c, x, y, h, col = '#ffd93d', glow = 0, flip = false) {
    const w = h * .72, t = h * .3;
    c.save(); if (flip) { c.translate(x + w / 2, 0); c.scale(-1, 1); c.translate(-(x + w / 2), 0); }
    if (glow) { c.shadowColor = col; c.shadowBlur = glow; }
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + t, y); c.lineTo(x + t, y + h - t); c.lineTo(x + w, y + h - t); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath();
    c.fillStyle = col; c.fill(); c.shadowBlur = 0;
    c.strokeStyle = OL; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 1, y + 1, Math.max(1, t * .28), h - 2);
    c.restore();
  }

  // ----- 블록 아바타 그리기 -----
  function drawLBot(c, x, y, face, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2)', x - 100 * (st.scale || 1), y - 160 * (st.scale || 1), 200 * (st.scale || 1), 200 * (st.scale || 1), g => drawLBot(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, s = st.scale || 1, mini = !!st.mini;
    c.save(); c.translate(x, y); c.scale(face * s, s);
    if (st.alpha !== undefined) c.globalAlpha = st.alpha;
    let hop = 0, tilt = 0, legA = 0, legB = 0, armL = 0, armR = 0, lHand = false, sy = 1, open = !!st.talk, glow = 6, lie = false;
    if (st.shimmy) {
      // 크림치즈허니 셔플: 양팔을 번갈아 위아래로 + 어깨 흔들기
      const k = t * 11, hh = Math.abs(Math.sin(k));
      hop = hh * 6; tilt = Math.sin(k * .5) * .18; open = true; glow = 12;
      armL = -2.2 + Math.sin(k) * 1.0; armR = -2.2 - Math.sin(k) * 1.0;
      legA = Math.sin(k) * .35; legB = -Math.sin(k) * .35;
      sy = 1 - .05 * (1 - hh) + .03 * hh;
    } else if (st.dance) {
      // 놀림 댄스: 이마에 L + 깡충깡충 다리 차기
      const k = t * 9, hh = Math.abs(Math.sin(k));
      hop = hh * 14; tilt = Math.sin(k) * .12; open = true; glow = 16;
      legA = Math.sin(k) > 0 ? -1.1 : 0.15; legB = Math.sin(k) > 0 ? 0.15 : 1.1;
      armR = -2.6 + Math.sin(k * 2) * .15; lHand = true;
      armL = 0.9 + Math.sin(k) * .9;
      sy = 1 - .09 * (1 - hh) + .06 * hh;
    } else if (st.walk) { const k = t * 10; legA = Math.sin(k) * .6; legB = -Math.sin(k) * .6; armL = -Math.sin(k) * .5; armR = Math.sin(k) * .5; hop = Math.abs(Math.sin(k)) * 3; }
    else if (st.throw !== undefined) { const p = st.throw; armR = lerp(-2.2, 1.2, p); armL = lerp(.5, -.6, p); tilt = lerp(-.14, .16, easeOut(p)); legA = lerp(.3, -.5, p); legB = lerp(-.3, .5, p); }
    else if (st.crouch !== undefined) { sy = 1 - .18 * st.crouch; armL = armR = -.8 * st.crouch; legA = .35 * st.crouch; legB = -.35 * st.crouch; }
    else if (st.air !== undefined) { armL = armR = -2.9; legA = .55; legB = -.45; sy = 1.07; tilt = .05; }
    else if (st.lpose) { armR = -2.6; lHand = true; glow = 16; sy = 1 + Math.sin(t * 6) * .012; }
    else if (st.down) { lie = true; open = true; }
    else { armL = Math.sin(t * 2) * .08; armR = -Math.sin(t * 2) * .08; sy = 1 + Math.sin(t * 3) * .012; }
    // 누운 자세: 바닥에 길게 눕는다
    if (lie) { c.translate(-47, -9); c.rotate(1.35); }
    else { c.scale(1 + (1 - sy) * .6, sy); c.translate(0, -hop); c.rotate(tilt); }
    const body = mini ? '#ff9a3c' : COL.torso;
    // 뒤쪽 팔
    const arm = (ox, a, hand) => {
      c.save(); c.translate(ox, -60); c.rotate(a);
      cel(c, -6.5, 0, 13, 22, body, 4, { gloss: true });
      c.fillStyle = '#ffffff'; c.fillRect(-6.5, 19, 13, 3); c.strokeStyle = OL; c.lineWidth = 1; c.strokeRect(-6.5, 19, 13, 3);
      cel(c, -6, 21, 12, 12, COL.head, 4);
      if (hand) { c.save(); c.translate(0, 41); c.rotate(-(a + tilt)); if (face < 0) c.scale(-1, 1); lGlyph(c, -5, -9, 15, COL.L, 12); c.restore(); }
      c.restore();
    };
    arm(-23, armL, false);
    // 다리 + 운동화
    const leg = (ox, a) => {
      c.save(); c.translate(ox, -31); c.rotate(a);
      cel(c, -7, 0, 14, 25, COL.pants, 3);
      cel(c, -8.5, 22, 17, 9, COL.shoe, 3, { gloss: true }); c.fillStyle = body; c.fillRect(-8, 27.5, 16, 2.2);
      c.restore();
    };
    leg(-8, legA); leg(8, legB);
    // 몸통: 광택 핑크 + 허리띠 + L 배지 + 어깨 스터드
    stud3d(c, -10, -66, 4, body); stud3d(c, 10, -66, 4, body);
    cel(c, -18, -67, 36, 38, body, 5, { gloss: true });
    c.fillStyle = COL.pants; c.fillRect(-18, -35, 36, 6); c.strokeStyle = OL; c.lineWidth = 1; c.strokeRect(-18, -35, 36, 6);
    c.fillStyle = COL.L; c.fillRect(-4, -35, 8, 6); c.strokeRect(-4, -35, 8, 6);
    c.fillStyle = mixHex(COL.L, '#ffffff', .4); ell(c, 0, -52, 10.5, 10.5); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = COL.L; ell(c, 0, -52, 8.5, 8.5); c.fill();
    lGlyph(c, -3.6, -57, 10, '#2b2250', 0, face < 0);
    // 앞쪽 팔
    arm(23, armR, lHand);
    // 머리: 큐브 (윗면 · 옆면으로 입체감)
    const hc = mini ? '#cfe9ff' : COL.head, HT = tones(hc), hy = -99;
    c.save(); c.translate(0, -66); c.scale(1.1, 1.1); c.translate(0, 66); // 머리를 조금 크게
    c.fillStyle = HT.lo; c.fillRect(-6, -70, 12, 5); // 목
    c.fillStyle = HT.hi; c.beginPath(); c.moveTo(-17, hy); c.lineTo(-12, hy - 5); c.lineTo(22, hy - 5); c.lineTo(17, hy); c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = HT.lo; c.beginPath(); c.moveTo(17, hy); c.lineTo(22, hy - 5); c.lineTo(22, hy + 28); c.lineTo(17, hy + 33); c.closePath(); c.fill(); c.stroke();
    cel(c, -17, hy, 34, 33, hc, 4, { gloss: true, sh: .55 });
    // 볼트와 패널 이음새
    c.fillStyle = '#6c7487'; ell(c, -13, -70, 1.6, 1.6); c.fill(); ell(c, 13, -70, 1.6, 1.6); c.fill();
    // 안테나 (스프링처럼 흔들림)
    const bend = -tilt * 10 + Math.sin(t * 6) * 3 + (hop > 2 ? -2 : 0), on = Math.floor(t * 4) % 2 === 0;
    c.strokeStyle = OL; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(2, hy - 5); c.quadraticCurveTo(2 + bend * .3, hy - 14, 2 + bend, hy - 21); c.stroke();
    c.strokeStyle = '#8b94a8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(2, hy - 5); c.quadraticCurveTo(2 + bend * .3, hy - 14, 2 + bend, hy - 21); c.stroke();
    c.fillStyle = on ? '#ffe25a' : '#d6a300'; if (on) { c.shadowColor = '#ffd93d'; c.shadowBlur = 10; }
    ell(c, 2 + bend, hy - 23, 3.6, 3.6); c.fill(); c.shadowBlur = 0; c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke();
    // 이마의 L (발광)
    const pulse = glow + (st.dance || st.shimmy || st.lpose ? Math.sin(t * 12) * 4 : 0);
    lGlyph(c, -9, hy + 3, 13, COL.L, Math.max(4, pulse), face < 0);
    // 눈: 선글라스 / 쓰러지면 X 눈
    if (st.down) {
      c.strokeStyle = OL; c.lineWidth = 4.2; c.lineCap = 'round';
      for (const ex of [-7, 7]) { c.beginPath(); c.moveTo(ex - 4, hy + 18); c.lineTo(ex + 4, hy + 26); c.moveTo(ex + 4, hy + 18); c.lineTo(ex - 4, hy + 26); c.stroke(); }
      c.strokeStyle = '#ff4f8b'; c.lineWidth = 2.2;
      for (const ex of [-7, 7]) { c.beginPath(); c.moveTo(ex - 4, hy + 18); c.lineTo(ex + 4, hy + 26); c.moveTo(ex + 4, hy + 18); c.lineTo(ex - 4, hy + 26); c.stroke(); }
      // 빙글빙글 도는 별
      for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; c.fillStyle = '#ffd93d'; c.strokeStyle = OL; c.lineWidth = 1; const sx = Math.cos(a) * 16, sy2 = hy - 16 + Math.sin(a) * 4; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 2.2 : 5, an = k / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(sx + Math.cos(an) * r, sy2 + Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke(); }
    } else {
      const vg = c.createLinearGradient(0, hy + 14, 0, hy + 25); vg.addColorStop(0, '#2c3568'); vg.addColorStop(1, '#101018');
      c.fillStyle = vg; rrect(c, -15.5, hy + 14, 31, 11, 4); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#101018'; c.fillRect(-1.5, hy + 18, 3, 2.5);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(-12, hy + 16); c.lineTo(-7, hy + 16); c.lineTo(-10, hy + 23); c.lineTo(-13, hy + 23); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(4, hy + 16); c.lineTo(9, hy + 16); c.lineTo(6, hy + 23); c.lineTo(3, hy + 23); c.closePath(); c.fill();
    }
    // 입: 씩 웃음 / 크게 웃는 입(혀 쏙)
    if (open || st.down) {
      c.fillStyle = '#2a1020'; c.beginPath(); c.moveTo(-8, hy + 27); c.quadraticCurveTo(0, hy + 36, 8, hy + 27); c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#ffffff'; c.fillRect(-6.5, hy + 27, 13, 2.4);
      c.fillStyle = '#ff7aa6'; ell(c, 2, hy + 32.5, 3.6, 2.2); c.fill();
    } else {
      c.strokeStyle = COL.shade; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-7, hy + 29); c.quadraticCurveTo(1, hy + 33, 9, hy + 27); c.stroke();
      c.strokeStyle = 'rgba(28,31,51,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(10, hy + 26); c.lineTo(11.5, hy + 28.5); c.stroke();
    }
    c.restore(); // 머리 그룹 끝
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

  // L 도형 (부메랑 · 블록 공용): 광택 있는 장난감 L 블록
  function drawLShape(c, s, col, glow, studs) {
    const T = tones(col), x0 = -s, y0 = -1.5 * s, bw = .8 * s;
    const path = () => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + bw, y0); c.lineTo(x0 + bw, .7 * s); c.lineTo(s, .7 * s); c.lineTo(s, 1.5 * s); c.lineTo(x0, 1.5 * s); c.closePath(); };
    c.save();
    if (glow) { c.shadowColor = col; c.shadowBlur = 16; }
    path(); c.fillStyle = col; c.fill(); c.shadowBlur = 0;
    c.save(); path(); c.clip();
    c.fillStyle = T.lo; c.fillRect(x0 + bw * .7, y0, bw * .3, 3 * s); c.fillRect(x0, 1.5 * s - s * .18, 2 * s, s * .18);
    c.fillStyle = T.hi; c.globalAlpha = .8; c.fillRect(x0, y0, bw * .2, 3 * s); c.fillRect(x0, y0, bw, s * .1); c.fillRect(x0 + bw, .7 * s, s - x0 - bw, s * .09); c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x0 + bw * .32, y0 + s * .18, bw * .12, 1.7 * s);
    c.restore();
    path(); c.strokeStyle = OL; c.lineWidth = Math.max(1.3, s * .09); c.lineJoin = 'round'; c.stroke();
    if (studs) { stud3d(c, x0 + bw / 2, y0 + s * .02, s * .28, col); stud3d(c, x0 + bw + (s - x0 - bw) * .3, .7 * s + s * .02, s * .24, col); stud3d(c, x0 + bw + (s - x0 - bw) * .72, .7 * s + s * .02, s * .24, col); }
    c.restore();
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
    draw(c) {
      const a = this.t * 16;
      for (let i = 3; i >= 1; i--) { c.save(); c.translate(this.cx, this.cy); c.rotate(a - i * .4); c.globalAlpha = .16 * (4 - i); drawLShape(c, 12, '#ffb800', false); c.restore(); }
      c.save(); c.translate(this.cx, this.cy); c.rotate(a); drawLShape(c, 12, '#ffd93d', true); c.restore();
    }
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
      if (this.warn > 0 || this.y < GYL - 200) {
        const k = 1 - Math.max(0, this.warn) / .7;
        c.save(); c.strokeStyle = `rgba(28,31,51,${.25 + .3 * k})`; c.lineWidth = 2; c.setLineDash([7, 8]); c.beginPath(); c.moveTo(this.cx, 0); c.lineTo(this.cx, GYL - 6); c.stroke(); c.setLineDash([]);
        c.fillStyle = `rgba(255,217,61,${.28 + .4 * k})`; ell(c, this.cx, GYL, 18 + 18 * k, 5 + 2 * k); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke(); c.restore();
      }
      if (this.warn <= 0) { c.save(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(this.cx + i * 14, this.cy - 40 - Math.abs(i) * 8); c.lineTo(this.cx + i * 14, this.cy - 78 - Math.abs(i) * 8); c.stroke(); } c.restore(); }
      c.save(); c.translate(this.cx, this.cy); drawLShape(c, 16, this.col, false, true); c.restore();
    }
  }

  // 바닥 충격파
  class Shock extends Entity {
    constructor(boss, x, dir) { super(x - 14, GYL - 26, 28, 26); this.boss = boss; this.vx = dir * 520; this.life = 1.6; this.z = 6; }
    update(dt) {
      super.update(dt); this.x += this.vx * dt; if (this.t > this.life || this.x < 40 || this.x > World.lv.w - 40) this.dead = true;
      if (!this.hitDone && overlap(this, World.player)) { this.hitDone = true; this.boss.hitP(2, this); }
    }
    draw(c) {
      c.save(); c.globalAlpha = 1 - this.t / this.life;
      const g = c.createLinearGradient(0, GYL - 28, 0, GYL); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffb800');
      c.beginPath(); c.moveTo(this.x, GYL); c.lineTo(this.x + this.w * .3, GYL - 12); c.lineTo(this.cx, GYL - 28); c.lineTo(this.x + this.w * .7, GYL - 12); c.lineTo(this.x + this.w, GYL); c.closePath();
      c.fillStyle = g; c.fill(); c.strokeStyle = OL; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke(); c.restore();
    }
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
      const Lpath = (pad) => { c.beginPath(); c.rect(this.lx - 22 - pad, 0, 44 + pad * 2, GYL); c.rect(x0 - pad, GYL - 40 - pad, 520 + pad * 2, 40 + pad * 2); };
      if (!this.fired) {
        const a = .35 + .5 * Math.abs(Math.sin(this.t * 18));
        // 노랑·검정 경고 줄무늬
        c.save(); Lpath(0); c.clip(); c.fillStyle = `rgba(255,217,61,${a * .45})`; c.fillRect(x0 - 10, 0, 640, GYL);
        c.strokeStyle = `rgba(28,31,51,${a * .55})`; c.lineWidth = 8; for (let i = -GYL; i < 700; i += 28) { c.beginPath(); c.moveTo(this.lx - 30 + i, 0); c.lineTo(this.lx - 30 + i - GYL, GYL); c.stroke(); c.beginPath(); c.moveTo(x0 + i, GYL - 40); c.lineTo(x0 + i - 40, GYL); c.stroke(); }
        c.restore();
        Lpath(0); c.strokeStyle = OL; c.lineWidth = 3; c.setLineDash([12, 8]); c.stroke(); c.setLineDash([]);
        Lpath(0); c.strokeStyle = `rgba(255,236,120,${.6 + .4 * a})`; c.lineWidth = 1.4; c.stroke();
        c.fillStyle = '#ffd93d'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(this.lx, 36); c.lineTo(this.lx + 14, 62); c.lineTo(this.lx - 14, 62); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#1c1f33'; c.font = '900 13px sans-serif'; c.textAlign = 'center'; c.fillText('!', this.lx, 59); c.textAlign = 'left';
        return;
      }
      const k = Math.max(0, 1 - (this.t - this.warn) / this.beam);
      c.save(); c.globalAlpha = Math.min(1, k * 1.4);
      Lpath(9); c.fillStyle = 'rgba(28,31,51,.55)'; c.fill();           // 어두운 바깥 테두리
      Lpath(5); c.fillStyle = '#ff9a00'; c.fill();                       // 주황
      Lpath(2); c.fillStyle = '#ffe14d'; c.fill();                       // 노랑
      Lpath(-6); c.fillStyle = '#fffbe6'; c.fill();                      // 흰 중심
      c.globalCompositeOperation = 'lighter'; c.globalAlpha *= .35;
      const g = c.createLinearGradient(this.lx - 40, 0, this.lx + 40, 0); g.addColorStop(0, 'rgba(255,200,60,0)'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, 'rgba(255,200,60,0)');
      c.fillStyle = g; c.fillRect(this.lx - 40, 0, 80, GYL);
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
      // 유리병 + 꿀 + 라벨 + 뚜껑 (꿀이 한 방울 흘러내림)
      rrect(c, -10, -8, 20, 20, 6); c.fillStyle = '#ffb43d'; c.fill();
      c.save(); rrect(c, -10, -8, 20, 20, 6); c.clip();
      c.fillStyle = '#d9902a'; c.fillRect(-10, 6, 20, 8); c.fillStyle = '#ffd27a'; c.globalAlpha = .8; c.fillRect(-10, -8, 4, 20); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(160,90,10,.35)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .5; c.lineTo(-3 + i * 5 + Math.cos(a) * 3, 3 + (i % 2) * 4 + Math.sin(a) * 3); } c.closePath(); c.stroke(); }
      c.restore();
      rrect(c, -10, -8, 20, 20, 6); c.strokeStyle = OL; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#fff7e0'; rrect(c, -9, -1, 18, 8, 2); c.fill(); c.strokeStyle = OL; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#b3541a'; c.font = '900 5px sans-serif'; c.textAlign = 'center'; c.fillText('HONEY', 0, 5, 16);
      cel(c, -8, -13, 16, 6, '#c8812a', 2);
      c.fillStyle = '#ff4f8b'; c.fillRect(-8, -11, 16, 2); c.strokeStyle = OL; c.lineWidth = .8; c.strokeRect(-8, -11, 16, 2);
      c.fillStyle = '#ffb43d'; c.beginPath(); c.moveTo(6, -7); c.quadraticCurveTo(8, -3, 6.5, 1); c.quadraticCurveTo(5, -3, 6, -7); c.fill();
      c.restore();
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
      const a = Math.min(1, (this.life - this.t) * 2), grow = Math.min(1, this.t * 6);
      c.save(); c.globalAlpha = a;
      // 바닥에 퍼진 끈적한 꿀 (외곽선 · 광택 · 기포 · 늘어난 가닥)
      const g = c.createLinearGradient(0, GYL - 9, 0, GYL + 4); g.addColorStop(0, '#ffe08a'); g.addColorStop(.6, '#ffb43d'); g.addColorStop(1, '#c97b17');
      c.beginPath(); c.ellipse(this.cx, GYL - 1, this.w / 2 * grow, 7.5, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill(); c.strokeStyle = OL; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, this.cx - 22, GYL - 4, 15 * grow, 2.2); c.fill(); ell(c, this.cx + 14, GYL - 3.4, 6 * grow, 1.4); c.fill();
      for (let i = 0; i < 4; i++) { const bx = this.x + 16 + i * 29, ph = this.t * 2.6 + i * 1.7, r = 1.5 + Math.abs(Math.sin(ph)) * 2.6, by = GYL - 5 - Math.abs(Math.sin(ph)) * 2; c.fillStyle = 'rgba(255,235,160,.9)'; ell(c, bx, by, r, r * .8); c.fill(); c.strokeStyle = 'rgba(160,90,10,.6)'; c.lineWidth = .8; c.stroke(); }
      c.strokeStyle = 'rgba(255,200,90,.7)'; c.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const sx = this.x + 24 + i * 36, h = 5 + Math.abs(Math.sin(this.t * 2 + i)) * 7; c.beginPath(); c.moveTo(sx, GYL - 7); c.quadraticCurveTo(sx + 2, GYL - 7 - h * .6, sx + 4, GYL - 7 - h); c.stroke(); }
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
      c.scale(sq, 1 / sq); c.rotate(Math.sin(this.t * 6) * .06);
      // 크림치즈 큐브 + 윗면 + 꿀 드리즐 + 귀여운 얼굴
      c.fillStyle = '#fff1c8'; c.beginPath(); c.moveTo(-13, -8); c.lineTo(-9, -13); c.lineTo(17, -13); c.lineTo(13, -8); c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.lineJoin = 'round'; c.stroke();
      c.fillStyle = '#e8d29e'; c.beginPath(); c.moveTo(13, -8); c.lineTo(17, -13); c.lineTo(17, 6); c.lineTo(13, 11); c.closePath(); c.fill(); c.stroke();
      cel(c, -13, -8, 26, 19, '#fff8e1', 5, { gloss: true, sh: .55 });
      c.fillStyle = '#ffb43d'; c.beginPath(); c.moveTo(-13, -8); c.quadraticCurveTo(-4, -2, 3, -8); c.quadraticCurveTo(8, -4, 13, -8); c.lineTo(13, -6); c.quadraticCurveTo(10, 0, 8, -4); c.quadraticCurveTo(4, 1, 1, -4); c.quadraticCurveTo(-6, 3, -9, -3); c.quadraticCurveTo(-12, 0, -13, -4); c.closePath(); c.fill(); c.strokeStyle = 'rgba(160,90,10,.8)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#4a3a2a'; ell(c, -5, 4, 1.4, 1.8); c.fill(); ell(c, 4, 4, 1.4, 1.8); c.fill();
      c.fillStyle = 'rgba(255,130,150,.55)'; ell(c, -8.5, 6.5, 2.2, 1.3); c.fill(); ell(c, 7.5, 6.5, 2.2, 1.3); c.fill();
      c.strokeStyle = '#4a3a2a'; c.lineWidth = 1; c.beginPath(); c.arc(-.5, 5.5, 2, .15 * Math.PI, .85 * Math.PI); c.stroke();
      c.restore();
    }
  }

  // 미니 엘봇 (2페이즈)
  class MiniL extends Enemy {
    constructor(boss, x) { super(x - 14, GYL - 50, 28, 50, 3); this.boss = boss; this.atk = 0; this.danceT = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player, d = World.aim().cx - this.cx;
      if (this.danceT > 0) { this.danceT -= dt; this.vx = 0; }
      else { this.face = sign(d); this.vx = Math.abs(d) > 30 ? this.face * 150 : 0; }
      this.vy += GRAV * dt; moveBody(this, dt);
      this.atk -= dt;
      if (this.atk <= 0 && overlap(this, p) && this.danceT <= 0) { this.atk = 1.2; if (p.damage(1, this)) { this.danceT = 1.2; World.add(new FText(this.cx, this.y - 20, Math.random() < .5 ? 'L!' : '크림치즈~', { size: 20, color: '#ffb43d' })); sfx('taunt'); } }
      if (this.boss.down) this.dead = true;
    }
    draw(c) { drawShadow(c, this.cx, this.feet, 14); drawLBot(c, this.cx, this.feet, this.face, { t: this.t, scale: .55, mini: true, walk: Math.abs(this.vx) > 5, dance: this.danceT > 0, flash: this.flashT > 0 }); }
  }

  // ----- 댄스 배틀 · 가짜 승리 화면 수치 -----
  // 배틀: 제한 시간 · 화살표 수 · 다시 열리기까지 · 강탈 추가 피해 · 휘청이는 시간(2배 피해)
  const BATTLE_T = 2.6, BATTLE_N = 4, BATTLE_CD = 6, STEAL_DMG = 15, ROBBED_T = 1.6;
  // 가짜 승리: 발동 체력 비율 · 화면 지속 · 간파에 필요한 이동 시간 (처음 .4초는 세지 않는다) · 속았을 때 L 도장 예고
  const FAKE_HP = .3, FAKE_T = 2.2, FAKE_NEED = 1, STAMP_WARN = .8;
  const ARROWS = ['left', 'right', 'up', 'down'], ARROW_ROT = { left: Math.PI, right: 0, up: -Math.PI / 2, down: Math.PI / 2 };

  // 속았을 때 떨어지는 거대 L 도장 (바닥 예고 → 낙하)
  class LStamp extends Entity {
    constructor(boss, x) { super(x - 60, GYL - 150, 120, 150); this.boss = boss; this.warn = STAMP_WARN; this.z = 7; this.fired = false; }
    update(dt) {
      super.update(dt);
      if (this.boss.down) { this.dead = true; return; }
      if (this.t >= this.warn && !this.fired) {
        this.fired = true; sfx('boom'); World.shake(9, .3); Particles.burst(this.cx, GYL - 8, 22, { color: '#ffd93d', g: 700, max: 320, size: 6 });
        if (overlap(this, World.player)) this.boss.hitP(2, this);
      }
      if (this.t > this.warn + .4) this.dead = true;
    }
    draw(c) {
      if (!this.fired) {
        const k = clamp(this.t / this.warn, 0, 1), a = .35 + .4 * Math.abs(Math.sin(this.t * 16));
        c.save(); c.fillStyle = `rgba(255,217,61,${a * .4})`; c.fillRect(this.x, this.y, this.w, this.h);
        c.strokeStyle = OL; c.lineWidth = 3; c.setLineDash([12, 8]); c.strokeRect(this.x, this.y, this.w, this.h); c.setLineDash([]);
        c.fillStyle = `rgba(28,31,51,${.2 + .35 * k})`; ell(c, this.cx, GYL, 20 + 40 * k, 7); c.fill();
        c.translate(this.cx, -60 + (GYL - 240) * k * k); drawLShape(c, 40, '#ff4f8b', false, true); c.restore();
        return;
      }
      c.save(); c.globalAlpha = 1 - clamp((this.t - this.warn - .2) / .2, 0, 1); c.translate(this.cx, GYL - 60); drawLShape(c, 40, '#ff4f8b', false, true); c.restore();
    }
  }

  // 화면 위에 덮는 것들: 댄스 배틀 화살표 · 강탈한 춤 · 가짜 승리 화면
  class LOverlay extends Entity {
    constructor(boss) { super(0, 0, 1, 1); this.boss = boss; this.z = 20; }
    update(dt) { super.update(dt); const b = this.boss; if (b.down || !(b.battle || b.fake || b.stealT > 0)) { this.dead = true; b.overlay = null; } }
    draw(c) {
      const b = this.boss, p = World.player, cam = World.cam;
      if (b.battle) this.drawBattle(c, b.battle, cam.x + W / 2, cam.y + 170);
      if (b.fake) this.drawFake(c, b, p, cam);
      if (b.stealT > 0) {
        c.save(); c.textAlign = 'center'; c.font = `900 24px ${FONT}`; c.lineWidth = 4; c.strokeStyle = '#1b1b24';
        for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1, x = p.cx + Math.cos(a) * 30, y = p.y + 4 + Math.sin(a) * 12; c.strokeText('♪', x, y); c.fillStyle = ['#ff4f8b', '#4fc3ff', '#ffd93d'][i]; c.fillText('♪', x, y); }
        c.restore();
      }
    }
    drawBattle(c, bt, x, y) {
      const n = bt.seq.length;
      c.save(); c.textAlign = 'center';
      cel(c, x - 160, y - 62, 320, 112, '#23263f', 10, { sh: .6, lw: 1.8 });
      c.font = `900 17px ${FONT}`; c.fillStyle = '#ffd93d'; c.fillText('화살표 따라 입력!', x, y - 38);
      bt.seq.forEach((k, i) => {
        const bx = x - (n - 1) * 36 + i * 72, done = i < bt.i, next = i === bt.i;
        cel(c, bx - 28, y - 26, 56, 56, done ? '#5ee86a' : next ? (bt.miss > 0 ? '#ff5a7a' : '#ffd93d') : '#e8ecf5', 8, { lw: 1.8 });
        c.save(); c.translate(bx, y + 2 - (next ? 2 : 0)); c.rotate(ARROW_ROT[k]);
        c.beginPath(); c.moveTo(18, 0); c.lineTo(1, -16); c.lineTo(1, -7); c.lineTo(-16, -7); c.lineTo(-16, 7); c.lineTo(1, 7); c.lineTo(1, 16); c.closePath();
        c.fillStyle = '#1c1f33'; c.fill(); c.restore();
      });
      c.fillStyle = '#14141c'; c.fillRect(x - 140, y + 38, 280, 6); c.fillStyle = bt.t < .8 ? '#ff5a7a' : '#7dff6a'; c.fillRect(x - 140, y + 38, 280 * clamp(bt.t / BATTLE_T, 0, 1), 6);
      c.restore();
    }
    // 실제 클리어 화면(UI.choiceBox)과 무관한 그림일 뿐이다: 누를 수 없고 기록도 남지 않는다
    drawFake(c, b, p, cam) {
      const x = cam.x + W / 2, y = cam.y + 150, u = clamp(b.st / .25, 0, 1);
      c.save(); c.fillStyle = `rgba(8,10,24,${.45 * u})`; c.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40);
      c.globalAlpha = u; c.textAlign = 'center';
      cel(c, x - 190, y, 380, 190, '#23263f', 12, { sh: .6, lw: 2 });
      c.strokeStyle = '#ffd93d'; c.lineWidth = 3; rrect(c, x - 182, y + 8, 364, 174, 8); c.stroke();
      c.fillStyle = '#ffd93d'; c.font = `900 64px ${FONT}`; c.fillText('승리!', x, y + 84);
      c.fillStyle = '#ffffff'; c.font = `700 18px ${FONT}`; c.fillText('엘봇 L 회수 완료', x, y + 120);
      cel(c, x - 70, y + 136, 140, 32, '#ff4f8b', 6, { lw: 1.4 }); c.fillStyle = '#ffffff'; c.fillText('보스 선택', x, y + 158);
      if (Math.sin(b.st * 9) > .4) { c.fillStyle = '#ff4f8b'; c.font = `900 30px ${FONT}`; c.fillText('L', x + 108, y + 68); }
      if (b.st > .6) {
        const py = p.y - 26, k = clamp(b.fake.moved / FAKE_NEED, 0, 1);
        c.font = `900 14px ${FONT}`; c.lineWidth = 4; c.strokeStyle = '#1b1b24'; c.strokeText('수상해… 움직여!', p.cx, py - 8); c.fillStyle = '#7dff6a'; c.fillText('수상해… 움직여!', p.cx, py - 8);
        c.fillStyle = '#14141c'; c.fillRect(p.cx - 40, py - 2, 80, 7); c.fillStyle = '#7dff6a'; c.fillRect(p.cx - 39, py - 1, 78 * k, 5);
      }
      c.restore();
    }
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
      this.battle = null; this.battleCD = 0; this.stealT = 0; this.fake = null; this.faked = false; this.overlay = null;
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
        if (this.state !== 'laser' && this.state !== 'slamAir' && this.state !== 'fake') { this.state = 'dance'; this.st = 0; this.vx = 0; this.startBattle(); }
        sfx('taunt'); cueSong(2.4);
        for (let i = 0; i < 5; i++) World.add(new FText(this.cx + rand(-120, 120), this.y + rand(-40, 20), 'ㅋ'.repeat(2 + Math.floor(rand(0, 3))), { size: 16, color: '#ffffff', vy: -rand(40, 90), life: 1 }));
      }
      return ok;
    }
    // 약점: 놀림 댄스의 처음 1.6초(배틀이 더 길어도 이 시간은 그대로) · 춤을 뺏기거나 속임수를 들켜 휘청일 때
    get vuln() { return (this.state === 'dance' && this.st <= 1.6) || this.state === 'robbed'; }
    showOverlay() { if (!this.overlay || this.overlay.dead) this.overlay = World.add(new LOverlay(this)); }
    startBattle() {
      const p = World.player;
      if (this.battle || this.battleCD > 0 || p.dead || p.downed || p.hp <= 0) return;
      const seq = [];
      while (seq.length < BATTLE_N) { const k = ARROWS[Math.floor(rand(0, ARROWS.length))]; if (k !== seq[seq.length - 1]) seq.push(k); }
      this.battle = { seq, i: 0, t: BATTLE_T, miss: 0 }; this.showOverlay();
    }
    endBattle() { this.battle = null; this.battleCD = BATTLE_CD; }
    // 틀리면 처음부터. 시간이 다 되거나 춤이 끊기면 그냥 끝난다 (벌점 없음)
    updateBattle(dt) {
      const bt = this.battle, p = World.player;
      if (!bt) return;
      if (this.state !== 'dance' || p.downed) return this.endBattle();
      bt.t -= dt; bt.miss = Math.max(0, bt.miss - dt);
      const k = ARROWS.find(a => Input.hit(a));
      if (k) {
        if (k === bt.seq[bt.i]) { bt.i++; sfx('beep'); Particles.burst(p.cx, p.y - 4, 10, { color: '#7dff6a', glow: true, max: 200 }); }
        else { bt.i = k === bt.seq[0] ? 1 : 0; bt.miss = .25; }
      }
      if (bt.i >= bt.seq.length) return this.stealDance();
      if (bt.t <= 0) this.endBattle();
    }
    stealDance() {
      this.endBattle(); this.stealT = ROBBED_T; this.showOverlay(); World.lHatT = 0; Song.left = 0;
      this.stagger('춤 강탈!');
      UI.flash('#ffd93d', .4); World.shake(8, .35); sfx('boom');
      for (let i = 0; i < 36; i++) Particles.add({ x: this.cx, y: this.cy, vx: rand(-420, 420), vy: rand(-480, -80), g: 600, life: rand(.7, 1.3), size: rand(4, 7), color: ['#ff4f8b', '#4fc3ff', '#7dff6a', '#ffd93d'][i % 4] });
      Enemy.prototype.hurt.call(this, STEAL_DMG, World.player, {}); // 정해진 추가 피해 (2배 적용 없음)
    }
    stagger(text) { this.state = 'robbed'; this.st = 0; this.vx = 0; World.add(new FText(this.cx, this.y - 52, text, { size: 34, color: '#7dff6a', life: 1.4 })); }
    // 가짜 승리: down 은 절대 건드리지 않는다 (bossFight 가 down 을 보고 클리어 · 기록을 처리한다)
    startFake() {
      this.faked = true; this.state = 'fake'; this.st = 0; this.vx = 0; this.fake = { moved: 0, bar: this.showBar };
      this.invul = true; this.hittable = false; this.showBar = false; this.battle = null; World.lHatT = 0; Song.left = 0;
      this.clearAttacks(); this.showOverlay();
      sfx('boom'); sfx('clear'); World.shake(6, .3); UI.flash('#ffffff', .6);
    }
    endFake(seen) {
      const p = World.player, ar = World.lv.arena || { x0: 60, x1: World.lv.w - 60 };
      this.invul = false; this.hittable = true; this.showBar = this.fake.bar; this.fake = null;
      if (seen) { this.stagger('간파!'); sfx('alarm'); UI.flash('#ffffff', .4); World.shake(8, .3); UI.bubble(this, '삐빅?! 어떻게 알았지…', 1.6); return; }
      this.state = 'fakeAtk'; this.st = 0; sfx('warn'); sfx('taunt');
      World.add(new FText(this.cx, this.y - 50, '뻥이지롱~!', { size: 34, color: '#ff4f8b', life: 1.3 }));
      World.add(new LStamp(this, clamp(World.aim().cx || p.cx, ar.x0 + 60, ar.x1 - 60)));
    }
    clearAttacks() { for (const e of World.ents) if (e instanceof LBoomerang || e instanceof LBlock || e instanceof LLaser || e instanceof Shock || e instanceof MiniL || e instanceof HoneyJar || e instanceof HoneyPuddle || e instanceof CheeseBlob || e instanceof LStamp) e.dead = true; }
    hurt(dmg, src, o = {}) {
      if (!this.active || this.down || this.state === 'fake') return;
      const vuln = this.vuln;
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
      this.battle = null; this.fake = null; this.stealT = 0;
      this.clearAttacks();
    }
    pick() {
      if (!this.faked && this.hp <= this.maxHp * FAKE_HP) return 'fake'; // 한 전투에 한 번
      const pool = this.phase2 ? ['boomerang', 'blocks', 'slam', 'laser', 'laser', 'minis', 'honey', 'honey'] : ['boomerang', 'blocks', 'slam', 'honey', 'boomerang', 'blocks'];
      let s; do { s = pool[Math.floor(rand(0, pool.length))]; } while (this.last.length >= 2 && this.last[0] === s && this.last[1] === s);
      if (s === 'minis' && World.ents.some(e => e instanceof MiniL && !e.dead)) s = 'laser';
      this.last.unshift(s); this.last.length = 2;
      return s;
    }
    update(dt) {
      super.update(dt);
      const p = World.player, ar = World.lv.arena || { x0: 60, x1: World.lv.w - 60 }, sp = this.phase2 ? 1.25 : 1;
      const q = World.aim(); // 겨눌 대상(미끼가 있으면 미끼). 피해 판정은 p
      this.st += dt;
      if (World.lHatT > 0) World.lHatT -= dt;
      this.battleCD = Math.max(0, this.battleCD - dt); this.stealT = Math.max(0, this.stealT - dt);
      if (!this.active) { if (!this.down) this.face = p.cx > this.cx ? 1 : -1; this.vy += GRAV * dt; moveBody(this, dt); return; }
      this.updateBattle(dt);
      switch (this.state) {
        case 'idle': {
          this.face = q.cx > this.cx ? 1 : -1;
          const d = q.cx - this.cx;
          this.vx = Math.abs(d) > 260 ? this.face * 140 * sp : Math.abs(d) < 140 ? -this.face * 120 : 0;
          this.cd -= dt * sp;
          if (this.cd <= 0) { const s = this.pick(); if (s === 'fake') this.startFake(); else { this.state = s; this.st = 0; this.vx = 0; this.n = 0; } }
          break;
        }
        case 'dance': // 놀림 댄스 — 이때 때리면 2배 피해
          this.vx = 0;
          if (this.st > 1.6 && !this.battle) { this.state = 'idle'; this.cd = .5; }
          break;
        case 'robbed': this.vx = 0; if (this.st > ROBBED_T) { this.state = 'idle'; this.cd = .5; } break;
        case 'fake':
          this.vx = 0;
          if (this.st > .4 && (Math.abs(p.vx) > 60 || !p.onGround)) this.fake.moved += dt;
          if (this.fake.moved >= FAKE_NEED) this.endFake(true);
          else if (this.st > FAKE_T) this.endFake(false);
          break;
        case 'fakeAtk': this.vx = 0; if (this.st > 1.5) { this.state = 'idle'; this.cd = .5; } break;
        case 'boomerang':
          this.vx = 0; this.face = q.cx > this.cx ? 1 : -1;
          if (this.st > .45 && this.n < (this.phase2 ? 2 : 1)) { this.n++; World.add(new LBoomerang(this, this.face)); sfx('slash'); this.st = .1; }
          if (this.n >= (this.phase2 ? 2 : 1) && this.st > 1.2) { this.state = 'idle'; this.cd = rand(.7, 1.1); }
          break;
        case 'blocks':
          this.vx = 0;
          if (this.st > .35 && this.n < (this.phase2 ? 6 : 4)) {
            this.n++; this.st = .35 - (this.phase2 ? .22 : .3);
            const x = this.n === 1 ? q.cx : clamp(q.cx + rand(-260, 260), ar.x0 + 40, ar.x1 - 40);
            World.add(new LBlock(this, x));
          }
          if (this.n >= (this.phase2 ? 6 : 4) && this.st > 1) { this.state = 'idle'; this.cd = rand(.6, 1); }
          break;
        case 'slam':
          this.vx = 0;
          if (this.st > .45) { this.state = 'slamAir'; this.st = 0; this.tx = clamp(q.cx, ar.x0 + 30, ar.x1 - 30); this.sx = this.cx; sfx('jump'); }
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
          if (this.st > .3 && !this.n) { this.n = 1; World.add(new LLaser(this, clamp(q.cx, ar.x0 + 40, ar.x1 - 40), q.cx > this.cx ? -1 : 1)); }
          if (this.st > 1.6) { this.state = 'idle'; this.cd = rand(.5, .8); }
          break;
        case 'minis':
          this.vx = 0;
          if (this.st > .5 && !this.n) { this.n = 1; World.add(new MiniL(this, clamp(this.cx - 120, ar.x0 + 30, ar.x1 - 30))); World.add(new MiniL(this, clamp(this.cx + 120, ar.x0 + 30, ar.x1 - 30))); sfx('taunt'); }
          if (this.st > 1.2) { this.state = 'idle'; this.cd = .8; }
          break;
        case 'honey': { // 크림치즈허니 타임: 셔플 춤 → 꿀단지 · 크림치즈 투척
          this.vx = 0; this.face = q.cx > this.cx ? 1 : -1;
          if (this.st < .05 && !this.n) { World.add(new FText(this.cx, this.y - 50, '크림치즈허니 타임!', { size: 28, color: '#ffb43d', life: 1.4, vy: -30 })); sfx('taunt'); this.n = 0.5; cueSong(3.2); }
          const total = this.phase2 ? 5 : 3;
          if (this.st > .7 && Math.floor(this.n) < total && this.st > .7 + (this.n - .5) * .28) {
            const i = Math.floor(this.n); this.n = i + 1.5;
            const tx = clamp(q.cx + (i - (total - 1) / 2) * 110, ar.x0 + 40, ar.x1 - 40);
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
      if (this.state === 'honey' || this.state === 'fakeAtk') st.shimmy = true;
      if (this.state === 'fake') st.down = true;
      if (this.state === 'robbed') st.crouch = .7 + Math.sin(this.st * 14) * .2;
      if (!this.active && !this.down) st.lpose = true;
      if (this.state === 'idle') st.walk = Math.abs(this.vx) > 10;
      if (this.state === 'boomerang') st.throw = clamp(this.st / .45, 0, 1);
      if (this.state === 'slam' || this.state === 'slamLand') st.crouch = this.state === 'slam' ? clamp(this.st / .45, 0, 1) : clamp(1 - this.st / .4, 0, 1);
      if (this.state === 'slamAir') st.air = clamp(this.st / .7, 0, 1);
      if (this.state === 'blocks' || this.state === 'laser' || this.state === 'minis') st.lpose = true;
      // 2페이즈 진입: 색색의 광선 버스트 + 퍼지는 링
      if (this.state === 'p2intro') {
        const k = clamp(this.st / 1.4, 0, 1), cx = this.cx, cy = this.feet - 52;
        c.save(); c.translate(cx, cy); c.rotate(this.t * .8); c.globalAlpha = .5 * (1 - k * .5);
        for (let i = 0; i < 16; i++) { c.rotate(Math.PI * 2 / 16); c.fillStyle = ['#ff4f8b', '#ffd93d', '#4fc3ff'][i % 3]; c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, -(130 + 80 * easeOut(k))); c.lineTo(9, -(130 + 80 * easeOut(k))); c.closePath(); c.fill(); }
        c.restore();
        c.save(); c.strokeStyle = `rgba(255,217,61,${1 - k})`; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.arc(cx, cy, 30 + 220 * easeOut(k), 0, Math.PI * 2); c.stroke(); c.restore();
      }
      // 약점(춤추는 중): 발밑에 은은한 초록 빛
      if (this.vuln) { c.save(); const g = c.createRadialGradient(this.cx, GYL, 2, this.cx, GYL, 46); g.addColorStop(0, 'rgba(125,255,106,.45)'); g.addColorStop(1, 'rgba(125,255,106,0)'); c.fillStyle = g; ell(c, this.cx, GYL, 46, 12); c.fill(); c.restore(); }
      drawLBot(c, this.cx, this.feet, this.face, st);
      // 내려찍기 착지: 먼지 링
      if (this.state === 'slamLand' && this.st < .4) { const k = this.st / .4; c.save(); c.strokeStyle = `rgba(255,255,255,${.8 * (1 - k)})`; c.lineWidth = 3 * (1 - k) + 1; c.beginPath(); c.ellipse(this.cx, GYL - 3, 20 + 70 * k, 5 + 6 * k, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
      if (Song.left > 0) { c.save(); c.textAlign = 'center'; c.font = `900 18px ${FONT}`; c.lineWidth = 4; c.strokeStyle = '#1b1b24'; const lyric = Math.floor(this.t * 2.2) % 2 ? '♪ 크림치즈허니~ ♪' : '♪ L을 가져가~ ♪'; const ly = this.y - 62 + Math.sin(this.t * 8) * 3; c.strokeText(lyric, this.cx, ly); c.fillStyle = '#ffd93d'; c.fillText(lyric, this.cx, ly); c.restore(); }
      if (this.vuln) { c.save(); c.globalAlpha = .85 + Math.sin(this.t * 12) * .15; c.fillStyle = '#7dff6a'; c.font = font(14, true); c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#1b1b24'; c.strokeText('지금이야! 2배 피해', this.cx, this.y - 34); c.fillText('지금이야! 2배 피해', this.cx, this.y - 34); c.restore(); }
      // 플레이어 머리 위 L
      if (World.lHatT > 0) {
        const p = World.player; c.save(); c.translate(p.cx, p.y - 30 + Math.sin(this.t * 10) * 3); c.globalAlpha = Math.min(1, World.lHatT * 2);
        drawLShape(c, 9, '#ffd93d', true); c.restore();
      }
    }
  }

  // ----- 경기장 테마 (블록 경기장) -----
  const hr = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  // 베이스플레이트: 입체 스터드가 있는 바닥 패턴 (한 번만 만들어 재사용)
  let studPat = null;
  function stud(c) {
    if (studPat) return studPat;
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const d = cv.getContext('2d');
    d.fillStyle = '#8c9db2'; d.fillRect(0, 0, 32, 32);
    d.fillStyle = 'rgba(0,0,0,.14)'; d.beginPath(); d.ellipse(18, 22, 10, 5, 0, 0, Math.PI * 2); d.fill();
    d.fillStyle = '#7a8ca3'; d.fillRect(8, 12, 16, 8); d.beginPath(); d.ellipse(16, 20, 8, 3.5, 0, 0, Math.PI * 2); d.fill();
    d.fillStyle = '#b4c3d4'; d.beginPath(); d.ellipse(16, 12, 8, 3.8, 0, 0, Math.PI * 2); d.fill();
    d.strokeStyle = 'rgba(28,31,51,.35)'; d.lineWidth = 1; d.beginPath(); d.ellipse(16, 12, 8, 3.8, 0, 0, Math.PI * 2); d.stroke();
    d.strokeStyle = 'rgba(255,255,255,.18)'; d.strokeRect(.5, .5, 31, 31);
    studPat = c.createPattern(cv, 'repeat'); return studPat;
  }
  // 둥둥 떠 있는 블록 구름 (흰 블록 + 스터드)
  function blockCloud(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    const bl = [[0, 0, 120, 30], [24, -22, 70, 24], [80, -10, 60, 20]];
    for (const [bx, by, bw, bh] of bl) cel(c, bx, by, bw, bh, '#ffffff', 6, { sh: .5, lw: 1.2 });
    for (const sx of [40, 62]) stud3d(c, sx, -22, 6, '#ffffff');
    c.restore();
  }
  // 멀리 보이는 알록달록 벽돌 탑
  function tower(c, x, base, w, h, col, alpha, bricks) {
    const T = tones(col);
    c.save(); c.globalAlpha = alpha;
    c.fillStyle = col; c.fillRect(x, base - h, w, h);
    c.fillStyle = T.lo; c.fillRect(x + w * .72, base - h, w * .28, h);
    c.fillStyle = T.hi; c.globalAlpha = alpha * .7; c.fillRect(x, base - h, w * .14, h); c.globalAlpha = alpha;
    if (bricks) { c.strokeStyle = 'rgba(28,31,51,.18)'; c.lineWidth = 1; for (let y = base - h + 14, r = 0; y < base; y += 14, r++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); for (let bx = x + (r % 2 ? 10 : 20); bx < x + w; bx += 20) { c.beginPath(); c.moveTo(bx, y - 14); c.lineTo(bx, y); c.stroke(); } } }
    cel(c, x - 8, base - h - 12, w + 16, 14, col, 3, { lw: 1.2, sh: .8 });
    for (let sx = x + 6; sx < x + w; sx += 22) stud3d(c, sx + 6, base - h - 12, 4.5, col);
    c.restore();
  }
  THEMES.lbarena = {
    bg(c, cam, t) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3d9bff'); g.addColorStop(.55, '#86cdff'); g.addColorStop(1, '#dff3ff');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 햇살
      const sunx = 1050 - cam.x * .04, sg = c.createRadialGradient(sunx, 90, 6, sunx, 90, 190); sg.addColorStop(0, 'rgba(255,250,200,.95)'); sg.addColorStop(.25, 'rgba(255,240,160,.5)'); sg.addColorStop(1, 'rgba(255,240,160,0)');
      c.fillStyle = sg; c.fillRect(sunx - 200, -110, 400, 400);
      c.fillStyle = '#fff6b0'; c.beginPath(); c.arc(sunx, 90, 30, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(28,31,51,.25)'; c.lineWidth = 1.5; c.stroke();
      // 블록 구름 (느리게 흐름, 2겹)
      for (let i = 0; i < 7; i++) { const x = ((hr(i) * 1800 - cam.x * (.06 + (i % 2) * .05) + t * (8 + (i % 2) * 6)) % 1700) - 200; blockCloud(c, x, 60 + hr(i + 9) * 150, .7 + (i % 3) * .18); }
      // 먼 탑(연하게) → 가까운 탑(선명하게)
      const cols = ['#ff6f9e', '#5fd0ff', '#8be07a', '#ffd93d', '#b18cff'];
      for (let i = 0; i < 14; i++) tower(c, i * 150 - cam.x * .2 + hr(i + 20) * 50 - 40, GYL, 44, 220 + hr(i + 30) * 130, mixHex(cols[i % 5], '#cfe6ff', .55), .75, false);
      for (let i = 0; i < 11; i++) tower(c, i * 175 - cam.x * .38 + hr(i) * 60, GYL, 62, 240 + hr(i + 3) * 190, cols[i % 5], .95, true);
      // 거대 L 간판 (줄에 매달려 흔들림) + 전광판
      const sx = 900 - cam.x * .45, sw = Math.sin(t) * .05;
      c.save(); c.translate(sx, 0); c.strokeStyle = 'rgba(28,31,51,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, 0); c.lineTo(-28, 128 + Math.sin(t) * 6); c.moveTo(24, 0); c.lineTo(24, 138 + Math.sin(t) * 6); c.stroke();
      c.translate(0, 200 + Math.sin(t) * 6); c.rotate(-.08 + sw); c.fillStyle = 'rgba(28,31,51,.12)'; c.fillRect(-36, 70, 88, 10); drawLShape(c, 40, '#ffd93d', false, true); c.restore();
      const bx = 300 - cam.x * .45, by = 120;
      c.fillStyle = 'rgba(28,31,51,.2)'; rrect(c, bx + 4, by + 6, 220, 80, 8); c.fill();
      cel(c, bx, by, 220, 80, '#23263f', 8, { sh: .6, lw: 1.6 });
      for (let i = 0; i < 14; i++) { const on = (Math.floor(t * 4) + i) % 2 === 0; c.fillStyle = on ? '#ffd93d' : '#7a6a2a'; c.beginPath(); c.arc(bx + 8 + i * 15.5, by + 6, 2.2, 0, 6.3); c.arc(bx + 8 + i * 15.5, by + 74, 2.2, 0, 6.3); c.fill(); }
      c.textAlign = 'center'; c.font = `900 33px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#14141c'; const mq = Math.floor(t * 3) % 2 ? '#ffd93d' : '#ff4f8b'; c.strokeText('L을 가져가', bx + 110, by + 52); c.fillStyle = mq; c.fillText('L을 가져가', bx + 110, by + 52); c.textAlign = 'left';
      // 지평선 안개
      const hz = c.createLinearGradient(0, 430, 0, GYL); hz.addColorStop(0, 'rgba(223,243,255,0)'); hz.addColorStop(1, 'rgba(223,243,255,.85)'); c.fillStyle = hz; c.fillRect(0, 430, W, H - 430);
    },
    world(c, cam, t, lv, world) {
      for (const s of world.solids) {
        if (s.x > cam.x + W || s.x + s.w < cam.x) continue;
        const x0 = Math.max(s.x, cam.x - 40), ww = Math.min(s.x + s.w, cam.x + W + 40) - x0, hh = Math.min(s.h, 200);
        c.fillStyle = stud(c); c.fillRect(x0, s.y, ww, hh);
        const dg = c.createLinearGradient(0, s.y + 24, 0, s.y + hh); dg.addColorStop(0, 'rgba(20,30,60,0)'); dg.addColorStop(1, 'rgba(20,30,60,.5)'); c.fillStyle = dg; c.fillRect(x0, s.y + 24, ww, hh - 24);
        c.fillStyle = '#b4c3d4'; c.fillRect(x0, s.y, ww, 5); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x0, s.y, ww, 1.5);
        c.fillStyle = 'rgba(28,31,51,.55)'; c.fillRect(x0, s.y + 5, ww, 1.5);
      }
      // 떠 있는 장난감 블록 발판
      for (const o of world.oneway) {
        if (o.x > cam.x + W || o.x + o.w < cam.x) continue;
        const col = ['#ff6f9e', '#5fd0ff', '#8be07a', '#ffd93d'][Math.floor(o.x / 97) % 4];
        c.fillStyle = 'rgba(28,31,51,.14)'; ell(c, o.x + o.w / 2, o.y + 28, o.w * .42, 5); c.fill();
        cel(c, o.x, o.y, o.w, 16, col, 4, { gloss: true, sh: .8 });
        for (let x = o.x + 14; x < o.x + o.w - 8; x += 24) stud3d(c, x, o.y, 5, col);
      }
    },
  };

  if (typeof SPK !== 'undefined') SPK.lbot = { name: '엘봇', color: '#ffd93d', head: (c) => { c.save(); c.translate(0, 72); c.scale(.85, .85); drawLBot(c, 0, 0, 1, { lpose: true, talk: Math.sin(G.t * 14) > 0, t: G.t }); c.restore(); } };

  BOSSES.lbot = {
    id: 'lbot', order: 6, event: true, name: '엘봇', title: '이벤트 보스 · 엘봇', ref: 'EVENT · L을 가져가 · 크림치즈허니', place: '블록 경기장',
    desc: 'L을 가져가 · 크림치즈허니! 맞히면 춤추며 놀린다(그 틈에 2배 피해, 화살표를 따라 누르면 춤 강탈). 꿀 웅덩이를 밟으면 느려진다.',
    stars: 3, theme: 'lbarena', music: 'event', spawnX: 1150, color: '#ffd93d',
    cls: () => LBot,
    portrait: (c, x, y, s = 1) => {
      // 보스 선택 카드: 색색의 광선 + 떠다니는 L 블록 + 춤추는 엘봇
      const sc = s * .7, cx = x, cy = y - 6 - 46 * sc, t = G.t;
      c.save(); c.translate(cx, cy); c.rotate(t * .25); c.globalAlpha = .22;
      for (let i = 0; i < 12; i++) { c.rotate(Math.PI * 2 / 12); c.fillStyle = ['#ff4f8b', '#ffd93d', '#4fc3ff'][i % 3]; c.beginPath(); c.moveTo(0, 0); c.lineTo(-10 * sc, -76 * sc); c.lineTo(10 * sc, -76 * sc); c.closePath(); c.fill(); }
      c.restore();
      c.save(); c.translate(cx - 54 * sc, cy + 22 * sc + Math.sin(t * 2) * 3); c.rotate(-.35 + Math.sin(t) * .1); c.scale(sc * .65, sc * .65); drawLShape(c, 12, '#4fc3ff', false, true); c.restore();
      c.save(); c.translate(cx + 50 * sc, cy - 34 * sc + Math.sin(t * 2 + 1) * 3); c.rotate(.4 - Math.sin(t) * .1); c.scale(sc * .6, sc * .6); drawLShape(c, 12, '#7dff6a', false, true); c.restore();
      c.fillStyle = 'rgba(28,31,51,.22)'; ell(c, x, y - 2, 30 * sc, 5 * sc); c.fill();
      drawLBot(c, x, y - 6, -1, { dance: true, t, scale: sc });
    },
    intro: [['lbot', '삐빅. 나디르 어린이들에게 배운 최신 인사법을 실행합니다.'], ['lbot', '...L을 가져가! 크림치즈허니~!'], ['prome', '...뭐?'], ['teus', '프로메, 저거 그냥 놀리는 거야! 춤출 때 혼내 줘!']],
    outro: [['prome', 'L은 네가 가져가. 크림치즈허니도.'], ['lbot', '삐... 삐빅... L... 회수... 완료...'], ['teus', 'ㅋㅋㅋㅋ 오늘의 W는 프로메!']],
    level: { oneway: [[300, 450, 180], [1120, 450, 180], [700, 340, 200]] },
  };
  // 그래픽 점검용 (qa 렌더 스크립트에서 사용)
  BOSSES.lbot.__gfx = { drawLBot, drawLShape, lGlyph, cel, stud3d, LBoomerang, LBlock, Shock, LLaser, HoneyJar, HoneyPuddle, CheeseBlob, MiniL, LBot, FText, LStamp, LOverlay };
})();

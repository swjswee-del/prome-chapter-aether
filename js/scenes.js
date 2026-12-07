'use strict';
// ===== 타이틀 · 로딩 · 엔딩 씬 =====

// 결정적 난수 (정적 배치용)
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// 부드러운 구름 스프라이트 (오프스크린 캔버스에 미리 그려 둠)
function makeCloudSprite(seed, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'), r = mulberry32(seed);
  const n = 12 + Math.floor(r() * 6);
  for (let i = 0; i < n; i++) {
    const x = w * (.18 + r() * .64), y = h * (.42 + r() * .3) - (Math.abs(x - w / 2) < w * .25 ? h * .12 * r() : 0);
    const rad = h * (.18 + r() * .22);
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.55, 'rgba(250,252,255,.45)'); g.addColorStop(1, 'rgba(240,248,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
  }
  // 아래쪽 푸른 음영
  c.globalCompositeOperation = 'source-atop';
  const sg = c.createLinearGradient(0, h * .4, 0, h);
  sg.addColorStop(0, 'rgba(160,190,230,0)'); sg.addColorStop(1, 'rgba(150,180,225,.45)');
  c.fillStyle = sg; c.fillRect(0, 0, w, h);
  return cv;
}

const CREDITS = [
  ['프로메: 챕터 아에테르', '기말과제 웹 데모'],
  ['원작 기획 · 일러스트', '팀 아다마스 (노션 기획서)'],
  ['구현', 'HTML5 Canvas'],
  ['사운드', 'Web Audio 합성'],
];

// 마우스 버튼 상태 (슬라이더 드래그용)
const MouseBtn = { down: false };
cvs.addEventListener('mousedown', () => { MouseBtn.down = true; });
addEventListener('mouseup', () => { MouseBtn.down = false; });

// 자간을 준 글자 그리기 (가운데 정렬)
function spacedText(c, text, cx, y, spacing) {
  const chars = [...text];
  const widths = chars.map(ch => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  const prev = c.textAlign; c.textAlign = 'left';
  chars.forEach((ch, i) => { c.fillText(ch, x, y); x += widths[i] + spacing; });
  c.textAlign = prev;
}

// =========================================================
// 타이틀
// =========================================================
const TitleScene = {
  inited: false,
  start() {
    G.scene = this;
    Music.play('title');
    UI.reset();
    this.t = 0; this.loopT = 0; this.sel = 0; this.hoverK = [0, 0, 0, 0];
    this.modal = null; this.leaving = 0; this.enterFade = 1;
    if (!this.inited) this.init();
  },
  init() {
    this.inited = true;
    const r = mulberry32(7);
    this.cloudSprites = [0, 1, 2, 3, 4, 5].map(i => makeCloudSprite(100 + i * 17, 420, 180));
    // 구름 두 층
    this.clouds = [];
    for (let i = 0; i < 6; i++) this.clouds.push({ layer: 0, x: r() * 1700 - 200, y: 60 + r() * 330, s: .45 + r() * .4, spr: i % 6, a: .28 + r() * .18, sp: 6 + r() * 6 });
    for (let i = 0; i < 5; i++) this.clouds.push({ layer: 1, x: r() * 1700 - 200, y: 430 + r() * 150, s: .7 + r() * .5, spr: (i + 3) % 6, a: .42 + r() * .18, sp: 14 + r() * 10 });
    // 풀잎
    this.grass = [];
    for (let i = 0; i < 90; i++) {
      const x = 885 + r() * 400;
      const base = 640 + (x < 960 ? (960 - x) * .35 : 0) + r() * 70;
      this.grass.push({ x, y: base, h: 10 + r() * 18, ph: r() * 6, col: ['#6f9a4a', '#88b05a', '#5c8a3d', '#9cc46a'][Math.floor(r() * 4)] });
    }
    // 빛 입자
    this.motes = [];
    for (let i = 0; i < 46; i++) this.motes.push({ x: r() * W, y: r() * H, sp: 6 + r() * 16, ph: r() * 6, s: 1 + r() * 2.4 });
  },
  items: ['게임 시작', '보스 도전', '설정', '크레딧'],
  itemRect(i) { return { x: 990, y: 292 + i * 60 - 22, w: 180, h: 44 }; },

  // 배경 루프 (정지 → 하늘섬 오른쪽/배경 왼쪽 → 페이드 → 반복)
  loopState() {
    const L = 14.6, t = this.loopT % L;
    let drift = 0, fade = 0;
    if (t < 4) drift = 0;
    else if (t < 13) drift = easeInOut((t - 4) / 9);
    else if (t < 13.8) { drift = 1; fade = (t - 13) / .8; }
    else { drift = 0; fade = 1 - (t - 13.8) / .8; }
    return { drift, fade };
  },

  update(dt) {
    this.t += dt; this.loopT += dt;
    this.enterFade = Math.max(0, this.enterFade - dt * 1.2);
    for (const cl of this.clouds) { cl.x += cl.sp * dt; if (cl.x > W + 80) cl.x = -420 * cl.s - 60; }
    for (const m of this.motes) { m.y -= m.sp * dt; m.x += Math.sin(this.t * .6 + m.ph) * 6 * dt; if (m.y < -10) { m.y = H + 10; m.x = rand(0, W); } }
    for (let i = 0; i < this.items.length; i++) this.hoverK[i] = lerp(this.hoverK[i], i === this.sel && !this.modal ? 1 : 0, 1 - Math.pow(.0005, dt));

    if (this.leaving) {
      this.leaving += dt;
      if (this.leaving > .8 && !this.left) { this.left = true; if (typeof Game !== 'undefined') (this.bossRush ? Game.bossRush() : Game.newGame()); }
      return;
    }
    if (this.modal) return this.updateModal(dt);

    // 메뉴 선택
    const prev = this.sel;
    const NI = this.items.length;
    if (Input.hit('up')) this.sel = (this.sel + NI - 1) % NI;
    if (Input.hit('down')) this.sel = (this.sel + 1) % NI;
    let clicked = -1;
    const m = Input.mouse;
    for (let i = 0; i < NI; i++) {
      const r = this.itemRect(i);
      const over = m.x > r.x && m.x < r.x + r.w && m.y > r.y && m.y < r.y + r.h;
      if (over && m.moved) this.sel = i;
      if (over && m.click) clicked = i;
    }
    if (this.sel !== prev) sfx('hover');
    if (clicked >= 0 || Input.hit('confirm')) this.activate(clicked >= 0 ? clicked : this.sel);
  },
  activate(i) {
    sfx('confirm');
    const label = this.items[i];
    if (label === '보스 도전') { this.leaving = .001; this.left = false; this.bossRush = true; return; }
    if (label === '설정') i = 1; else if (label === '크레딧') i = 2;
    if (i === 0) { this.leaving = .001; this.left = false; this.bossRush = false; }
    else if (i === 1) this.modal = { kind: 'settings', t: 0, row: 0 };
    else this.modal = { kind: 'credits', t: 0 };
  },
  sliderRect(row) { return { x: W / 2 - 60, y: 318 + row * 64, w: 220, h: 10 }; },
  updateModal(dt) {
    const md = this.modal; md.t += dt;
    if (md.kind === 'credits') {
      if (md.t > .25 && (Input.anyPressed)) { this.modal = null; sfx('close'); }
      return;
    }
    // 설정
    if (Input.hit('back')) { this.modal = null; sfx('close'); return; }
    if (Input.hit('up')) { md.row = (md.row + 2) % 3; sfx('hover'); }
    if (Input.hit('down')) { md.row = (md.row + 1) % 3; sfx('hover'); }
    const kinds = ['bgm', 'sfx'];
    if (md.row < 2) {
      const k = kinds[md.row];
      if (Input.hit('left')) { Audio2.setVol(k, clamp(Math.round((Audio2.vol[k] - .05) * 100) / 100, 0, 1)); sfx('blip'); }
      if (Input.hit('right')) { Audio2.setVol(k, clamp(Math.round((Audio2.vol[k] + .05) * 100) / 100, 0, 1)); sfx('blip'); }
    } else if (md.t > .2 && (Input.pressed['Enter'] || Input.pressed['Space'] || Input.pressed['KeyF'])) { this.modal = null; sfx('close'); return; }
    // 마우스
    const m = Input.mouse;
    for (let r = 0; r < 2; r++) {
      const s = this.sliderRect(r);
      const over = m.x > s.x - 10 && m.x < s.x + s.w + 10 && m.y > s.y - 16 && m.y < s.y + s.h + 16;
      if (over && m.click) { md.drag = r; md.row = r; }
    }
    if (md.drag !== undefined && md.drag !== null) {
      if (!MouseBtn.down) md.drag = null;
      else { const s = this.sliderRect(md.drag); Audio2.setVol(kinds[md.drag], clamp((m.x - s.x) / s.w, 0, 1)); }
    }
    const cb = { x: W / 2 - 60, y: 440, w: 120, h: 38 };
    if (m.x > cb.x && m.x < cb.x + cb.w && m.y > cb.y && m.y < cb.y + cb.h) {
      if (m.moved) md.row = 2;
      if (m.click) { this.modal = null; sfx('close'); }
    }
  },

  // ----- 그리기 -----
  bgTransform(c, panX) {
    c.translate(W / 2 + panX, H / 2); c.scale(1.08, 1.08); c.translate(-W / 2, -H / 2);
  },
  draw(c) {
    const { drift, fade } = this.loopState();
    const t = this.t, k = 2 / 3;
    const panX = -45 * drift, islX = 110 * drift;
    c.fillStyle = '#7fb6e6'; c.fillRect(0, 0, W, H);
    c.save();
    this.bgTransform(c, panX);
    const plate = IMG.sky || IMG.full;
    if (plate) c.drawImage(plate, 0, 0, W, H);
    else {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3f7fc7'); g.addColorStop(.6, '#a9d3f2'); g.addColorStop(1, '#e8f4fb');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    // 뒤쪽 구름
    for (const cl of this.clouds) if (cl.layer === 0) this.drawCloud(c, cl, -panX * .4);
    // 하늘섬 (제니스) — 위아래로 둥실
    if (IMG.island && IMG.sky) {
      const bob = Math.sin(t * .9) * 7;
      c.drawImage(IMG.island, 150 * k + islX, 213 * k + bob, 870 * k, 587 * k);
    }
    // 앞쪽 구름 (하늘섬 아래를 지나감)
    for (const cl of this.clouds) if (cl.layer === 1) this.drawCloud(c, cl, -panX * .9);
    // 풀잎
    this.drawGrass(c, t);
    // 테우스 — 위아래로
    if (IMG.teus && IMG.sky) {
      const bob = Math.sin(t * 2.1) * 5;
      c.drawImage(IMG.teus, 1577 * k, 800 * k + bob, 80 * k, 71 * k); // 메뉴(크레딧) 아래에 띄운다
    }
    c.restore();

    // 빛줄기 (좌상단)
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const a = (.05 + Math.sin(t * .7 + i * 1.7) * .03);
      const ang = -.35 + i * .17 + Math.sin(t * .2 + i) * .03;
      c.save(); c.translate(140, -60); c.rotate(ang);
      const g = c.createLinearGradient(0, 0, 0, 700);
      g.addColorStop(0, `rgba(255,250,225,${a})`); g.addColorStop(1, 'rgba(255,250,225,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(-20, 0); c.lineTo(20, 0); c.lineTo(90 + i * 20, 700); c.lineTo(-90 - i * 20, 700); c.closePath(); c.fill();
      c.restore();
    }
    // 빛 입자
    for (const m of this.motes) {
      const tw = .45 + Math.sin(t * 2.4 + m.ph) * .4;
      const g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.s * 4);
      g.addColorStop(0, `rgba(255,236,190,${.55 * tw})`); g.addColorStop(1, 'rgba(255,236,190,0)');
      c.fillStyle = g; c.fillRect(m.x - m.s * 4, m.y - m.s * 4, m.s * 8, m.s * 8);
    }
    c.restore();

    // 루프 페이드
    if (fade > 0) { c.fillStyle = `rgba(6,10,20,${fade})`; c.fillRect(0, 0, W, H); }

    this.drawTitle(c, t);
    this.drawMenu(c, t);

    // 하단 힌트
    c.font = font(14); c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.75)';
    c.fillText('↑ ↓ / Enter 선택', W - 26, H - 24);
    if (!Audio2.ac) { c.fillStyle = `rgba(255,255,255,${.45 + Math.sin(t * 3) * .25})`; c.font = font(13); c.fillText('클릭하면 소리가 켜져요', W - 26, H - 46); }
    c.textAlign = 'left';

    if (this.modal) this.drawModal(c);

    const black = Math.max(this.enterFade, this.leaving ? clamp(this.leaving / .7, 0, 1) : 0);
    if (black > 0) { c.fillStyle = `rgba(0,0,0,${black})`; c.fillRect(0, 0, W, H); }
  },
  drawCloud(c, cl, par) {
    const spr = this.cloudSprites[cl.spr];
    c.globalAlpha = cl.a;
    c.drawImage(spr, cl.x + par, cl.y, 420 * cl.s, 180 * cl.s);
    c.globalAlpha = 1;
  },
  drawGrass(c, t) {
    c.save();
    for (const b of this.grass) {
      const sway = Math.sin(t * 1.7 + b.x * .035 + b.ph * .3) * .22 + .08;
      const tipX = b.x + Math.sin(sway) * b.h, tipY = b.y - Math.cos(sway) * b.h;
      c.fillStyle = b.col; c.globalAlpha = .82;
      c.beginPath(); c.moveTo(b.x - 2, b.y);
      c.quadraticCurveTo(b.x + (tipX - b.x) * .3 - 1, b.y - b.h * .55, tipX, tipY);
      c.quadraticCurveTo(b.x + (tipX - b.x) * .3 + 1, b.y - b.h * .5, b.x + 2, b.y);
      c.closePath(); c.fill();
    }
    c.restore();
  },
  drawTitle(c, t) {
    const a = clamp((this.t - .3) / 1.2, 0, 1);
    const cx = 1020, y0 = 118;
    c.save(); c.globalAlpha = a; c.textAlign = 'center';
    // 메인 타이틀
    c.font = font(88, true, true);
    c.shadowColor = 'rgba(150,235,255,.85)'; c.shadowBlur = 28;
    c.fillStyle = 'rgba(255,255,255,.95)'; c.fillText('프로메', cx, y0);
    c.shadowBlur = 8; c.shadowColor = 'rgba(255,255,255,.9)'; c.fillText('프로메', cx, y0);
    // 부제
    c.font = font(30, true, true);
    c.shadowColor = 'rgba(120,220,255,.7)'; c.shadowBlur = 14; c.fillStyle = '#f4fbff';
    spacedText(c, '챕터 아에테르', cx, y0 + 50, 9);
    c.shadowBlur = 0;
    // 영문 + 장식선
    c.font = font(13, true); c.fillStyle = 'rgba(225,245,255,.85)';
    spacedText(c, 'PROME · CHAPTER AETHER', cx, y0 + 80, 4);
    c.strokeStyle = 'rgba(225,245,255,.6)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(cx - 210, y0 + 76); c.lineTo(cx - 140, y0 + 76); c.moveTo(cx + 140, y0 + 76); c.lineTo(cx + 210, y0 + 76); c.stroke();
    c.fillStyle = 'rgba(225,245,255,.85)';
    for (const dx of [-214, 214]) { c.beginPath(); c.moveTo(cx + dx, y0 + 72); c.lineTo(cx + dx + 4, y0 + 76); c.lineTo(cx + dx, y0 + 80); c.lineTo(cx + dx - 4, y0 + 76); c.closePath(); c.fill(); }
    c.restore();
  },
  drawMenu(c, t) {
    const a = clamp((this.t - .8) / .8, 0, 1);
    c.save(); c.globalAlpha = a;
    this.items.forEach((label, i) => {
      const r = this.itemRect(i), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const hk = this.hoverK[i], s = 1 + .1 * hk;
      // 후광
      if (hk > .02) {
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, 120);
        g.addColorStop(0, `rgba(140,230,255,${.38 * hk})`); g.addColorStop(1, 'rgba(140,230,255,0)');
        c.fillStyle = g; c.fillRect(cx - 130, cy - 50, 260, 100);
      }
      c.save(); c.translate(cx, cy); c.scale(s, s);
      c.font = font(26, true); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = hk > .5 ? 'rgba(120,230,255,.95)' : 'rgba(0,30,60,.6)'; c.shadowBlur = 8 + 14 * hk;
      c.fillStyle = hk > .5 ? '#ffffff' : 'rgba(255,255,255,.88)';
      c.fillText(label, 0, 0);
      c.shadowBlur = 0;
      const tw = c.measureText(label).width;
      if (hk > .02) {
        // 다이아몬드 마커 + 밑줄
        c.globalAlpha = a * hk;
        c.fillStyle = '#bff6ff';
        const dx = -tw / 2 - 20 - Math.sin(t * 4) * 2;
        c.beginPath(); c.moveTo(dx, -6); c.lineTo(dx + 6, 0); c.lineTo(dx, 6); c.lineTo(dx - 6, 0); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(190,246,255,.8)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(-tw / 2 * hk, 20); c.lineTo(tw / 2 * hk, 20); c.stroke();
      }
      c.restore();
    });
    c.restore();
  },
  drawModal(c) {
    const md = this.modal, k = easeOut(clamp(md.t * 5, 0, 1));
    c.save();
    c.fillStyle = `rgba(0,0,0,${.5 * k})`; c.fillRect(0, 0, W, H);
    c.globalAlpha = k;
    c.translate(W / 2, H / 2); c.scale(.92 + .08 * k, .92 + .08 * k); c.translate(-W / 2, -H / 2);
    const w = 480, h = md.kind === 'settings' ? 300 : 320, x = W / 2 - w / 2, y = H / 2 - h / 2;
    c.fillStyle = 'rgba(6,24,34,.95)'; rrect(c, x, y, w, h, 14); c.fill();
    c.shadowColor = '#5ff3ff'; c.shadowBlur = 14; c.strokeStyle = '#5ff3ff'; c.lineWidth = 2; rrect(c, x, y, w, h, 14); c.stroke(); c.shadowBlur = 0;
    c.textAlign = 'center';
    if (md.kind === 'settings') {
      c.fillStyle = '#fff'; c.font = font(24, true); c.fillText('설정', W / 2, y + 48);
      const labels = ['배경음', '효과음'], kinds = ['bgm', 'sfx'];
      for (let r = 0; r < 2; r++) {
        const s = this.sliderRect(r), v = Audio2.vol[kinds[r]], on = md.row === r;
        c.textAlign = 'right'; c.font = font(18, true); c.fillStyle = on ? '#bff6ff' : 'rgba(255,255,255,.75)';
        c.fillText(labels[r], s.x - 24, s.y + 10);
        c.fillStyle = 'rgba(255,255,255,.15)'; rrect(c, s.x, s.y, s.w, s.h, 5); c.fill();
        c.fillStyle = on ? '#5ff3ff' : '#4fb7c2'; rrect(c, s.x, s.y, Math.max(10, s.w * v), s.h, 5); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x + s.w * v, s.y + 5, on ? 10 : 8, 0, Math.PI * 2); c.fill();
        c.textAlign = 'left'; c.font = font(15); c.fillStyle = 'rgba(255,255,255,.8)';
        c.fillText(Math.round(v * 100) + '%', s.x + s.w + 18, s.y + 10);
      }
      const on = md.row === 2, cb = { x: W / 2 - 60, y: 440, w: 120, h: 38 };
      c.fillStyle = on ? 'rgba(95,243,255,.9)' : 'rgba(255,255,255,.1)'; rrect(c, cb.x, cb.y, cb.w, cb.h, 8); c.fill();
      c.textAlign = 'center'; c.font = font(17, true); c.fillStyle = on ? '#062028' : '#fff'; c.fillText('닫기', W / 2, cb.y + 25);
      c.font = font(13); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText('↑↓ 선택 · ←→ 조절 · Esc 닫기', W / 2, y + h - 12);
    } else {
      c.fillStyle = '#fff'; c.font = font(24, true); c.fillText('크레딧', W / 2, y + 48);
      CREDITS.forEach(([a1, b1], i) => {
        c.font = font(14, true); c.fillStyle = '#8feaf2'; c.fillText(a1, W / 2, y + 96 + i * 52);
        c.font = font(19); c.fillStyle = '#f2fbff'; c.fillText(b1, W / 2, y + 120 + i * 52);
      });
      c.font = font(13); c.fillStyle = `rgba(255,255,255,${.4 + Math.sin(this.t * 4) * .25})`; c.fillText('아무 키나 눌러 닫기', W / 2, y + h - 14);
    }
    c.textAlign = 'left';
    c.restore();
  },
};

// =========================================================
// 로딩 (세계관 정보 한 장)
// =========================================================
const LOADING_TIPS = [
  { name: '제니스', desc: '하늘에 떠 있는 섬. 전체 둘레는 나디르와 비슷해 보인다.', icon: 'zenith' },
  { name: '부유석', desc: '제니스를 둘러싼 다섯 개의 부유석은 데미우르고스 이페스가 만들었다.', icon: 'stone' },
  { name: '나디르', desc: '제니스 아래의 지상 섬. 짙은 안개에 둘러싸여 바깥과 단절되어 있다.', icon: 'nadir' },
  { name: '펄스스톤', desc: '나디르 지하에서만 자라는 살아 있는 광물. 에너지를 품고 있다.', icon: 'pulse' },
  { name: '송신탑', desc: '판도라 로봇과 공장을 잇고, 로봇의 자기장 베리어를 충전한다.', icon: 'tower' },
  { name: '판도라 시스템', desc: '데미우르고스가 나디르를 통제하기 위해 운용하는 억압 도구.', icon: 'pandora' },
];
const LoadingScene = {
  HOLD: 3.1, OUT: .5,
  start(onDone, idx) {
    G.scene = this;
    Music.play('none');
    this.onDone = onDone; this.t = 0; this.done = false;
    this.tip = LOADING_TIPS[idx !== undefined ? ((idx % LOADING_TIPS.length) + LOADING_TIPS.length) % LOADING_TIPS.length : Math.floor(Math.random() * LOADING_TIPS.length)];
  },
  update(dt) {
    this.t += dt;
    if (this.t > 1 && this.t < this.HOLD && Input.anyPressed) this.t = this.HOLD;
    if (this.t >= this.HOLD + this.OUT && !this.done) { this.done = true; this.onDone && this.onDone(); }
  },
  drawIcon(c, kind, x, y, t) {
    c.save(); c.translate(x, y);
    const gray = '#a3a3a3';
    c.fillStyle = gray; c.strokeStyle = gray; c.lineWidth = 2; c.lineJoin = 'round';
    if (kind === 'zenith') {
      c.beginPath(); c.moveTo(-44, 16); c.lineTo(-10, -18); c.quadraticCurveTo(0, -24, 10, -18); c.lineTo(44, 16); c.closePath(); c.fill();
      c.strokeStyle = '#eee'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(-6, -8); c.lineTo(-12, 4); c.moveTo(8, -10); c.lineTo(14, 0); c.stroke();
    } else if (kind === 'nadir') {
      c.beginPath(); c.moveTo(-44, -16); c.lineTo(44, -16); c.lineTo(10, 18); c.quadraticCurveTo(0, 24, -10, 18); c.closePath(); c.fill();
      c.strokeStyle = '#eee'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-10, -6); c.lineTo(-4, 6); c.stroke();
    } else if (kind === 'stone') {
      const r = 26, s = Math.sin(t * 1.2) * 8;
      c.lineWidth = 1.5; c.strokeStyle = '#cfcfcf';
      c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(-14, 0); c.lineTo(0, r * 1.3); c.lineTo(14, 0); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(-14, 0); c.lineTo(s, 4); c.lineTo(14, 0); c.moveTo(0, -r * 1.3); c.lineTo(s, 4); c.lineTo(0, r * 1.3); c.stroke();
      c.globalAlpha = .4; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-s, -4); c.lineTo(14, 0); c.stroke();
    } else if (kind === 'pulse') {
      drawCrystal(c, 0, 4, 26, '#5ff3ff', t);
    } else if (kind === 'tower') {
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(-18, 26); c.lineTo(-4, -24); c.lineTo(4, -24); c.lineTo(18, 26); c.stroke();
      for (let i = 0; i < 4; i++) { const yy = 20 - i * 12, wx = 16 - i * 3.5; c.beginPath(); c.moveTo(-wx, yy); c.lineTo(wx, yy - 12); c.moveTo(wx, yy); c.lineTo(-wx, yy - 12); c.stroke(); }
      const p = (t * 1.5) % 1;
      c.globalAlpha = 1 - p; c.beginPath(); c.arc(0, -28, 6 + p * 18, -Math.PI * .85, -Math.PI * .15); c.stroke();
      c.globalAlpha = 1; c.beginPath(); c.arc(0, -28, 3, 0, Math.PI * 2); c.fill();
    } else if (kind === 'pandora') {
      c.rotate(t * .5);
      c.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 22 : 28; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill();
      c.rotate(-t * .5);
      c.fillStyle = '#000'; ell(c, 0, 0, 14, 8); c.fill();
      c.fillStyle = '#ff3d4f'; c.shadowColor = '#ff3d4f'; c.shadowBlur = 10; ell(c, 0, 0, 4, 4); c.fill();
    }
    c.restore();
  },
  draw(c) {
    const t = this.t;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const a = t < .5 ? t / .5 : t > this.HOLD ? 1 - (t - this.HOLD) / this.OUT : 1;
    c.save(); c.globalAlpha = clamp(a, 0, 1);
    this.drawIcon(c, this.tip.icon, W / 2, 300, t);
    c.textAlign = 'center';
    c.font = font(24, true); c.fillStyle = '#c4c4c4'; c.fillText(this.tip.name, W / 2, 378);
    c.font = font(20); c.fillStyle = '#9a9a9a'; c.fillText(this.tip.desc, W / 2, 418);
    // 진행 바
    const p = clamp(t / this.HOLD, 0, 1);
    c.textAlign = 'right'; c.font = font(12, true); c.fillStyle = '#7a7a7a';
    c.fillText('LOADING', W - 40, H - 52);
    c.fillStyle = '#222'; c.fillRect(W - 200, H - 42, 160, 3);
    c.fillStyle = '#9adfe6'; c.fillRect(W - 200, H - 42, 160 * easeOut(p), 3);
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = clamp(a, 0, 1) * (.3 + .7 * Math.max(0, Math.sin(t * 5 - i * .6)));
      c.fillStyle = '#9adfe6'; c.beginPath(); c.arc(W - 128 - i * 12, H - 56, 2.5, 0, Math.PI * 2); c.fill();
    }
    c.restore(); c.textAlign = 'left';
  },
};

// =========================================================
// 엔딩 (DEMO 종료)
// =========================================================
const EndingScene = {
  ROLL: 8, FINAL: 19,
  start() {
    UI.reset(); Script.cancel();
    G.scene = this;
    Music.play('ending');
    this.t = 0; this.leaving = 0;
    const r = mulberry32(42);
    this.stars = [];
    for (let i = 0; i < 120; i++) this.stars.push({ x: r() * W, y: r() * H * .75, s: .5 + r() * 1.6, ph: r() * 6 });
    if (!TitleScene.inited) TitleScene.init();
  },
  update(dt) {
    this.t += dt;
    if (this.leaving) {
      this.leaving += dt;
      if (this.leaving > .7 && !this.left) { this.left = true; TitleScene.start(); }
      return;
    }
    if (Input.anyPressed) {
      if (this.t < this.FINAL && this.t > 2) this.t = this.FINAL;
      else if (this.t >= this.FINAL + .5) { this.leaving = .001; this.left = false; sfx('confirm'); }
    }
  },
  draw(c) {
    const t = this.t;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04060f'); g.addColorStop(.55, '#141b3a'); g.addColorStop(1, '#3a2848');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const s of this.stars) {
      c.globalAlpha = .35 + Math.sin(t * 1.8 + s.ph) * .3;
      c.fillStyle = '#fff'; c.fillRect(s.x, s.y, s.s, s.s);
    }
    c.globalAlpha = 1;
    // 제니스 (하늘 높이)
    const zx = W / 2, zy = 120 + Math.sin(t * .8) * 6;
    const glow = c.createRadialGradient(zx, zy + 20, 0, zx, zy + 20, 220);
    glow.addColorStop(0, 'rgba(150,200,255,.28)'); glow.addColorStop(1, 'rgba(150,200,255,0)');
    c.fillStyle = glow; c.fillRect(zx - 240, zy - 200, 480, 440);
    if (IMG.island) {
      const iw = 870 * .32, ih = 587 * .32;
      c.save(); c.filter = 'brightness(.75) saturate(.8)';
      c.drawImage(IMG.island, zx - iw / 2, zy - ih / 2, iw, ih);
      c.restore(); c.filter = 'none';
    } else drawCrystal(c, zx, zy, 30, '#8fb8ff', t);
    // 구름 띠
    if (TitleScene.cloudSprites) {
      c.globalAlpha = .12;
      for (let i = 0; i < 4; i++) c.drawImage(TitleScene.cloudSprites[i], ((i * 360 + t * 10) % (W + 400)) - 400, 210 + i * 18, 420, 180);
      c.globalAlpha = 1;
    }
    // 지평선 (나디르)
    c.fillStyle = '#0b0a14';
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) c.lineTo(x, 600 + Math.sin(x * .013) * 14 + Math.sin(x * .041) * 6);
    c.lineTo(W, H); c.closePath(); c.fill();
    // 제니스를 올려다보는 프로메와 테우스
    c.save(); c.translate(300, 600); c.scale(1.4, 1.4);
    drawFiltered(c, 'brightness(.55)', -90, -150, 200, 180, g => {
      drawProme(g, 0, 0, 1, { t });
      drawTeus(g, 34, -74 + Math.sin(t * 2.2) * 4, t, { face: 1 });
    });
    c.restore();

    // 텍스트
    c.textAlign = 'center';
    const fadeIn = (t0, d = 1) => clamp((t - t0) / d, 0, 1);
    const rollOut = t > this.ROLL ? clamp(1 - (t - this.ROLL) / 1, 0, 1) : 1;
    c.save();
    c.globalAlpha = fadeIn(1) * rollOut;
    c.font = font(54, true, true); c.fillStyle = '#fff'; c.shadowColor = 'rgba(150,220,255,.8)'; c.shadowBlur = 20;
    c.fillText('DEMO 종료', W / 2, 340);
    c.shadowBlur = 0;
    c.globalAlpha = fadeIn(2.5) * rollOut; c.font = font(30, true, true); c.fillStyle = '#dff6ff';
    c.fillText('프로메: 챕터 아에테르', W / 2, 392);
    c.globalAlpha = fadeIn(4) * rollOut; c.font = font(20); c.fillStyle = '#b8c6e0';
    c.fillText('프로메의 여정은 제니스로 이어집니다...', W / 2, 438);
    c.restore();
    // 크레딧 롤
    if (t > this.ROLL && t < this.FINAL + 1) {
      const p = (t - this.ROLL) / (this.FINAL - this.ROLL);
      const baseY = H + 20 - p * (H + 260);
      CREDITS.forEach(([a1, b1], i) => {
        const y = baseY + i * 90;
        const edge = clamp(Math.min((y - 230) / 80, (H - 60 - y) / 80), 0, 1);
        c.globalAlpha = edge;
        c.font = font(15, true); c.fillStyle = '#8feaf2'; c.fillText(a1, W / 2, y);
        c.font = font(24); c.fillStyle = '#f2fbff'; c.fillText(b1, W / 2, y + 32);
      });
      c.globalAlpha = 1;
    }
    if (t >= this.FINAL) {
      const a = clamp((t - this.FINAL) / .8, 0, 1);
      c.globalAlpha = a;
      c.font = font(40, true, true); c.fillStyle = '#fff'; c.fillText('프로메: 챕터 아에테르', W / 2, 360);
      c.globalAlpha = a * (.45 + Math.sin(t * 4) * .35);
      c.font = font(17); c.fillStyle = '#cfefff'; c.fillText('아무 키나 눌러 타이틀로', W / 2, 420);
      c.globalAlpha = 1;
    }
    c.textAlign = 'left';
    if (t < 1) { c.fillStyle = `rgba(0,0,0,${1 - t})`; c.fillRect(0, 0, W, H); }
    if (this.leaving) { c.fillStyle = `rgba(0,0,0,${clamp(this.leaving / .6, 0, 1)})`; c.fillRect(0, 0, W, H); }
  },
};

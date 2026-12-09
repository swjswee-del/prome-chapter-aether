'use strict';
// ===== UI: 대화창 · 설명창 · 말풍선 · 홀로그램 · 페이드 · 모듈 창 =====
// 아군 초상화: 머리 주변 소품까지 보이도록 살짝 뒤로 뺀다
const npcBust = (who, extra) => c => { c.scale(.86, .86); drawChibi(c, 0, 59, 1, { ...NPC_LOOK[who], ...extra }, G.t); };
const SPK = {
  prome: { name: '프로메', color: '#ff8a93', head: (c) => drawProme(c, 0, 52, 1, { t: G.t }) },
  teus: { name: '테우스', color: '#5ff3ff', head: (c) => drawTeus(c, 0, 4, G.t, { red: UI.teusRed }), blip: 'teus' },
  eon: { name: '에온', color: '#8fa8ff', head: npcBust('eon') },
  arron: { name: '아르온', color: '#ff8cc6', head: npcBust('arron', { rifle: false }) },
  elyum: { name: '엘륨', color: '#8fe39a', head: npcBust('elyum') },
  helte: { name: '헬테', color: '#9dffb8', head: (c) => drawHelte(c, 0, 66, 1, { t: G.t }) },
  pandora: { name: 'PANDORA UNIT', color: '#ff5d6c', head: (c) => drawPandora(c, 0, 58, 1, { t: G.t }) },
  sys: { name: '', color: '#cfd8dc' },
};

const UI = {
  dlg: null, info: null, bubbles: [], arrow: null, quest: null, toastQ: [], toastCur: null,
  fade: 0, flashA: 0, flashC: '#fff', cinema: 0, cinemaTarget: 0, teusRed: false, modules: null, hint: null,
  busy() { return !!(this.dlg || this.info || this.modules); },
  reset() { this.dlg = null; this.info = null; this.bubbles = []; this.arrow = null; this.quest = null; this.modules = null; this.toastQ = []; this.toastCur = null; this.cinemaTarget = 0; this.teusRed = false; this.hint = null; },

  // --- 대화 ---
  say(who, text, opt = {}) {
    this.dlg = { who, text, shown: 0, t: 0, done: false, opt };
    return until(() => this.dlg === null || this.dlg.closed).then(() => { this.dlg = null; });
  },
  // --- 설명창 ---
  infoBox(o) {
    this.info = { ...o, t: 0, phase: 'open', k: 0 };
    sfx('open');
    return until(() => this.info === null);
  },
  bubble(target, text, dur = 3.5) {
    this.bubbles = this.bubbles.filter(b => b.target !== target);
    const b = { target, text, t: 0, dur };
    this.bubbles.push(b);
    sfx('teus');
    return b;
  },
  toast(text, sub) { this.toastQ.push({ text, sub, t: 0 }); },
  fadeTo(v, dur = .45) {
    const from = this.fade; let t = 0;
    return Script.wait(dt => { t += dt; this.fade = lerp(from, v, clamp(t / dur, 0, 1)); return t >= dur; });
  },
  flash(color = '#fff', a = .8) { this.flashC = color; this.flashA = a; },
  update(dt) {
    G.t; // noop
    this.flashA = Math.max(0, this.flashA - dt * 2.5);
    this.cinema = lerp(this.cinema, this.cinemaTarget, 1 - Math.pow(.001, dt));
    // 대화
    const d = this.dlg;
    if (d && !d.closed) {
      d.t += dt;
      if (!d.done) {
        const before = Math.floor(d.shown);
        d.shown += dt * (d.opt.speed || 38);
        if (Math.floor(d.shown) !== before && Math.floor(d.shown) % 2 === 0) sfx(SPK[d.who]?.blip || 'blip');
        if (d.shown >= d.text.length) { d.shown = d.text.length; d.done = true; d.doneT = 0; }
        if (d.t > .15 && Input.anyPressed && !Input.mouse.moved) { d.shown = d.text.length; d.done = true; d.doneT = 0; Input.anyPressed = false; }
      } else {
        d.doneT += dt;
        if (d.opt.auto && d.doneT > d.opt.auto) d.closed = true;
        if (Input.anyPressed && d.doneT > .08) { d.closed = true; Input.anyPressed = false; }
      }
    }
    // 설명창
    const f = this.info;
    if (f) {
      f.t += dt;
      if (f.phase === 'open') { f.k = Math.min(1, f.k + dt * 4); if (f.k >= 1) { f.phase = 'show'; f.t = 0; } }
      else if (f.phase === 'show') { if (f.t > (f.wait ?? 1.4) && Input.anyPressed) { f.phase = 'close'; sfx('close'); Input.anyPressed = false; } }
      else { f.k -= dt * 4.5; if (f.k <= 0) this.info = null; }
    }
    if (this.modules) this.updateModules(dt);
    // 말풍선
    for (const b of this.bubbles) b.t += dt;
    this.bubbles = this.bubbles.filter(b => b.t < b.dur);
    // 토스트
    if (!this.toastCur && this.toastQ.length) this.toastCur = this.toastQ.shift();
    if (this.toastCur) { this.toastCur.t += dt; if (this.toastCur.t > 2.6) this.toastCur = null; }
  },

  // 월드 좌표 위에 그리는 것 (카메라 변환 안에서 호출)
  drawWorld(c) {
    for (const b of this.bubbles) {
      const p = b.target.bubblePos ? b.target.bubblePos() : b.target;
      const a = Math.min(1, b.t * 6, (b.dur - b.t) * 4);
      c.save(); c.globalAlpha = a; c.font = font(16);
      const lines = wrapText(c, b.text, 260);
      const w = Math.max(...lines.map(l => c.measureText(l).width)) + 24, h = lines.length * 22 + 14;
      const x = clamp(p.x - w / 2, World.cam.x + 8, World.cam.x + W - w - 8), y = p.y - h - 14 - (1 - Math.min(1, b.t * 6)) * 6;
      c.fillStyle = 'rgba(8,30,38,.9)'; rrect(c, x, y, w, h, 10); c.fill();
      c.strokeStyle = '#5ff3ff'; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.moveTo(p.x - 7, y + h); c.lineTo(p.x, y + h + 9); c.lineTo(p.x + 7, y + h); c.fillStyle = 'rgba(8,30,38,.9)'; c.fill();
      c.fillStyle = '#e8fdff'; lines.forEach((l, i) => c.fillText(l, x + 12, y + 27 + i * 22));
      c.restore();
    }
    if (this.arrow && this.arrow.target) {
      const p = this.arrow.target.bubblePos ? this.arrow.target.bubblePos() : this.arrow.target;
      const off = { left: -46, right: 46, up: 0, down: 0 }[this.arrow.dir];
      drawArrowHolo(c, p.x + off, p.y - 6 + (this.arrow.dir === 'up' ? -30 : this.arrow.dir === 'down' ? 30 : 0), this.arrow.dir, G.t);
    }
  },

  // 화면 좌표 UI
  draw(c) {
    // 시네마 바
    if (this.cinema > .01) {
      c.fillStyle = '#000'; const bh = 70 * this.cinema;
      c.fillRect(0, 0, W, bh); c.fillRect(0, H - bh, W, bh);
    }
    // 퀘스트
    if (this.quest && !this.dlg) {
      const q = this.quest;
      c.font = font(17, true);
      const txt = q.text + (q.max ? `  (${q.n}/${q.max})` : '');
      const w = c.measureText(txt).width + 46;
      c.fillStyle = 'rgba(6,26,32,.78)'; rrect(c, 20, 20, w, 40, 8); c.fill();
      c.strokeStyle = 'rgba(95,243,255,.6)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#5ff3ff'; c.beginPath(); c.moveTo(32, 33); c.lineTo(40, 40); c.lineTo(32, 47); c.fill();
      c.fillStyle = '#e8fdff'; c.fillText(txt, 48, 46);
    }
    // 조작 힌트
    if (this.hint && !this.dlg && !this.info) this.drawHint(c, this.hint);
    // 토스트
    if (this.toastCur) {
      const tc = this.toastCur, a = Math.min(1, tc.t * 5, (2.6 - tc.t) * 3);
      c.save(); c.globalAlpha = a;
      const y = 110 - (1 - Math.min(1, tc.t * 5)) * 20;
      const g = c.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
      g.addColorStop(0, 'rgba(10,40,50,0)'); g.addColorStop(.2, 'rgba(10,40,50,.88)'); g.addColorStop(.8, 'rgba(10,40,50,.88)'); g.addColorStop(1, 'rgba(10,40,50,0)');
      c.fillStyle = g; c.fillRect(W / 2 - 260, y - 34, 520, tc.sub ? 70 : 50);
      c.textAlign = 'center'; c.fillStyle = '#ffe08a'; c.font = font(24, true); c.fillText(tc.text, W / 2, y);
      if (tc.sub) { c.fillStyle = '#cfefff'; c.font = font(15); c.fillText(tc.sub, W / 2, y + 26); }
      c.textAlign = 'left'; c.restore();
    }
    if (this.dlg) this.drawDialog(c, this.dlg);
    if (this.info) this.drawInfo(c, this.info);
    if (this.modules) this.drawModules(c, this.modules);
    // 플래시 · 페이드
    if (this.flashA > 0) { c.globalAlpha = this.flashA; c.fillStyle = this.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (this.fade > 0) { c.globalAlpha = this.fade; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  },

  drawHint(c, keys) {
    let x = W - 24; const y = H - 52;
    c.font = font(14);
    for (let i = keys.length - 1; i >= 0; i--) {
      const [k, label] = keys[i];
      const lw = c.measureText(label).width, kw = Math.max(30, c.measureText(k).width + 16);
      x -= lw + 8; c.fillStyle = 'rgba(0,0,0,.45)'; rrect(c, x - kw - 10, y - 4, kw + lw + 22, 36, 8); c.fill();
      c.fillStyle = '#e8fdff'; c.fillText(label, x, y + 19);
      x -= kw + 4; drawKey(c, x, y, k, kw); x -= 22;
    }
  },

  drawDialog(c, d) {
    const sp = SPK[d.who] || SPK.sys;
    const x = 110, y = 18 + this.cinema * 62, w = W - 220, h = 150;
    const a = Math.min(1, d.t * 8);
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(8,14,22,.9)'; rrect(c, x, y, w, h, 14); c.fill();
    c.strokeStyle = d.opt.radio ? 'rgba(255,190,90,.7)' : 'rgba(255,255,255,.25)'; c.lineWidth = 2; c.stroke();
    let tx = x + 30;
    if (sp.head) {
      // 초상화
      c.save(); rrect(c, x + 18, y + 18, 114, 114, 12); c.fillStyle = 'rgba(255,255,255,.06)'; c.fill(); c.clip();
      c.translate(x + 75, y + 78); c.scale(2.4, 2.4);
      if (d.opt.radio) c.globalAlpha = .55 + Math.random() * .3;
      sp.head(c);
      c.restore();
      if (d.opt.radio) { c.fillStyle = 'rgba(255,190,90,.12)'; for (let i = 0; i < 6; i++) c.fillRect(x + 18, y + 18 + rand(0, 110), 114, 2); }
      tx = x + 152;
    }
    if (sp.name) {
      c.font = font(20, true); c.fillStyle = sp.color;
      c.fillText(sp.name + (d.opt.radio ? ' (무전)' : ''), tx, y + 40);
    }
    c.font = font(21); c.fillStyle = sp.name ? '#f2f6f8' : '#cfd8dc';
    if (!sp.name) c.font = font(21, false);
    const lines = wrapText(c, d.text.slice(0, Math.floor(d.shown)), w - (tx - x) - 40);
    lines.forEach((l, i) => c.fillText(l, tx, y + (sp.name ? 76 : 58) + i * 30));
    if (d.done) { c.fillStyle = '#5ff3ff'; const by = y + h - 22 + Math.sin(G.t * 6) * 3; c.beginPath(); c.moveTo(x + w - 34, by); c.lineTo(x + w - 22, by); c.lineTo(x + w - 28, by + 8); c.fill(); }
    c.restore();
  },

  // 설명창 바탕: 짙은 청록 + 홀로그램 격자 (노션 컬러 레퍼런스). 호출한 쪽에서 c.restore() 한다
  infoFrame(c, f, w, h) {
    const x = W / 2 - w / 2, y = H / 2 - h / 2 - 20;
    const k = easeOut(clamp(f.k, 0, 1));
    c.save();
    c.fillStyle = `rgba(0,0,0,${.45 * k})`; c.fillRect(0, 0, W, H);
    c.translate(0, H / 2 - 20); c.scale(1, Math.max(.001, k)); c.translate(0, -(H / 2 - 20));
    c.fillStyle = 'rgba(4,34,38,.95)'; rrect(c, x, y, w, h, 12); c.fill();
    c.save(); rrect(c, x, y, w, h, 12); c.clip();
    c.strokeStyle = 'rgba(95,243,255,.12)'; c.lineWidth = 1;
    const off = (G.t * 12) % 28;
    for (let gx = x - 28 + off; gx < x + w; gx += 28) { c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke(); }
    for (let gy = y - 28 + off; gy < y + h; gy += 28) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke(); }
    c.restore();
    c.shadowColor = '#5ff3ff'; c.shadowBlur = 18; c.strokeStyle = '#5ff3ff'; c.lineWidth = 3; rrect(c, x, y, w, h, 12); c.stroke(); c.shadowBlur = 0;
    return { x, y };
  },
  infoPrompt(c, f, x, y) {
    if (f.phase !== 'show' || f.t <= (f.wait ?? 1.4)) return;
    c.textAlign = 'center'; c.globalAlpha = .55 + Math.sin(G.t * 5) * .45; c.fillStyle = '#5ff3ff'; c.font = font(15, true);
    c.fillText('아무 키나 누르세요', x, y); c.globalAlpha = 1; c.textAlign = 'left';
  },
  // 인물 소개 창: 왼쪽 전신 그림, 오른쪽 이름 · 계보 · 설명
  drawProfile(c, f) {
    const w = 780, h = 340, { x, y } = this.infoFrame(c, f, w, h), sp = SPK[f.who];
    c.save(); rrect(c, x + 22, y + 22, 236, h - 44, 10); c.fillStyle = 'rgba(255,255,255,.07)'; c.fill(); c.clip();
    c.translate(x + 140, y + h - 40); drawShadow(c, 0, 0); c.scale(2.8, 2.8); drawChibi(c, 0, 0, 1, NPC_LOOK[f.who], G.t);
    c.restore();
    const tx = x + 290;
    c.textAlign = 'left';
    c.fillStyle = '#ffffff'; c.font = font(34, true); c.fillText(f.title, tx, y + 70);
    c.fillStyle = sp.color; c.font = font(18, true); c.fillText(f.en, tx, y + 104);
    c.fillStyle = 'rgba(95,243,255,.4)'; c.fillRect(tx, y + 122, w - 320, 2);
    c.fillStyle = '#e6fbff'; c.font = font(18);
    wrapText(c, f.body, w - 320).forEach((l, i) => c.fillText(l, tx, y + 158 + i * 30));
    this.infoPrompt(c, f, tx + (w - 320) / 2, y + h - 22);
    c.restore();
  },

  drawInfo(c, f) {
    if (f.who) return this.drawProfile(c, f);
    const w = 560, h = 300 + (f.extraH || 0), { x, y } = this.infoFrame(c, f, w, h);
    c.textAlign = 'center';
    let ty = y + 46;
    if (f.icon) { f.icon(c, W / 2, y + 52); ty = y + 112; }
    c.fillStyle = '#ffffff'; c.font = font(26, true); c.fillText(f.title, W / 2, ty);
    if (f.en) { c.fillStyle = '#8feaf2'; c.font = font(15, true); c.fillText(f.en, W / 2, ty + 24); }
    c.textAlign = 'left'; c.fillStyle = '#e6fbff'; c.font = font(18);
    const lines = wrapText(c, f.body, w - 70);
    lines.forEach((l, i) => c.fillText(l, x + 35, ty + 64 + i * 28));
    this.infoPrompt(c, f, W / 2, y + h - 18);
    c.restore();
  },

};

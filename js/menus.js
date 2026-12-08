'use strict';
// ===== 일시정지 메뉴 (Esc) · 선택지 상자 =====

// --- 선택지 상자: UI.choiceBox(title, sub, ['다시 도전', '보스 선택']) → 고른 번호 ---
UI.choiceBox = function (title, sub, options) {
  this.choice = { title, sub, options, sel: 0, t: 0, result: -1 };
  sfx('open');
  return until(() => this.choice && this.choice.result >= 0).then(() => { const r = this.choice.result; this.choice = null; return r; });
};
UI.updateChoice = function (dt) {
  const ch = this.choice; ch.t += dt;
  if (ch.result >= 0 || ch.t < .3) return;
  const n = ch.options.length;
  if (Input.hit('left') || Input.hit('up')) { ch.sel = (ch.sel + n - 1) % n; sfx('hover'); }
  if (Input.hit('right') || Input.hit('down')) { ch.sel = (ch.sel + 1) % n; sfx('hover'); }
  if (Input.pressed['Enter'] || Input.pressed['Space'] || Input.pressed['KeyF']) { ch.result = ch.sel; sfx('confirm'); return; }
  // 마우스: 올리면 선택, 클릭하면 결정
  const m = Input.mouse;
  for (let i = 0; i < n; i++) {
    const r = this.choiceRect(ch, i), over = m.x > r.x && m.x < r.x + r.w && m.y > r.y && m.y < r.y + r.h;
    if (over && m.moved && ch.sel !== i) { ch.sel = i; sfx('hover'); }
    if (over && m.click) { ch.sel = i; ch.result = i; sfx('confirm'); return; }
  }
};
UI.choiceRect = function (ch, i) {
  const h = 230, y = H / 2 - h / 2, bw = 180, gap = 24, total = ch.options.length * bw + (ch.options.length - 1) * gap;
  return { x: W / 2 - total / 2 + i * (bw + gap), y: y + h - 76, w: bw, h: 48 };
};
UI.drawChoice = function (c, ch) {
  const a = Math.min(1, ch.t * 5);
  c.save(); c.globalAlpha = a;
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, W, H);
  const w = 560, h = 230, x = W / 2 - w / 2, y = H / 2 - h / 2;
  c.fillStyle = 'rgba(8,20,28,.96)'; rrect(c, x, y, w, h, 14); c.fill();
  c.strokeStyle = '#5ff3ff'; c.lineWidth = 2; c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#fff'; c.font = font(30, true, true); c.fillText(ch.title, W / 2, y + 62);
  if (ch.sub) { c.fillStyle = '#9fdfe8'; c.font = font(16); c.fillText(ch.sub, W / 2, y + 96); }
  const bw = 180, gap = 24, total = ch.options.length * bw + (ch.options.length - 1) * gap;
  ch.options.forEach((o, i) => {
    const bx = W / 2 - total / 2 + i * (bw + gap), by = y + h - 76, on = i === ch.sel;
    c.fillStyle = on ? 'rgba(95,243,255,.22)' : 'rgba(255,255,255,.06)'; rrect(c, bx, by, bw, 48, 10); c.fill();
    c.strokeStyle = on ? '#5ff3ff' : 'rgba(255,255,255,.2)'; c.lineWidth = on ? 2.5 : 1; c.stroke();
    c.fillStyle = on ? '#ffffff' : '#bcd'; c.font = font(18, true); c.fillText(o, bx + bw / 2, by + 31);
  });
  c.textAlign = 'left'; c.restore();
};

// --- 일시정지 메뉴 ---
UI.openPause = function () {
  const items = ['계속하기', '설정', '조작법'];
  if (G.bossRush) items.push('보스 선택으로');
  items.push('타이틀로');
  this.pause = { items, sel: 0, t: 0, sub: null, row: 0 };
  sfx('open');
};
UI.closePause = function () { this.pause = null; sfx('close'); };
UI.updatePause = function (dt) {
  const p = this.pause; p.t += dt;
  const n = p.items.length;
  if (p.sub === 'settings') {
    if (Input.hit('back')) { p.sub = null; sfx('close'); return; }
    if (Input.hit('up') || Input.hit('down')) { p.row = 1 - p.row; sfx('hover'); }
    const k = ['bgm', 'sfx'][p.row];
    if (Input.hit('left')) { Audio2.setVol(k, clamp(Math.round((Audio2.vol[k] - .05) * 100) / 100, 0, 1)); sfx('blip'); }
    if (Input.hit('right')) { Audio2.setVol(k, clamp(Math.round((Audio2.vol[k] + .05) * 100) / 100, 0, 1)); sfx('blip'); }
    return;
  }
  if (p.sub === 'controls') { if (Input.anyPressed && p.subT > .2) { p.sub = null; sfx('close'); } p.subT += dt; return; }
  if (p.sub === 'confirm') {
    if (Input.hit('left') || Input.hit('right')) { p.yes = !p.yes; sfx('hover'); }
    if (Input.hit('back')) { p.sub = null; sfx('close'); return; }
    if (Input.pressed['Enter'] || Input.pressed['Space'] || Input.pressed['KeyF']) {
      if (!p.yes) { p.sub = null; sfx('close'); return; }
      sfx('confirm'); this.pause = null;
      Script.cancel(); this.reset(); this.fade = 0; World.player = null;
      if (p.target === 'boss') BossRush.select(); else { G.bossRush = false; TitleScene.start(); }
    }
    return;
  }
  if (p.t > .15 && Input.hit('back')) { this.closePause(); return; }
  if (Input.hit('up')) { p.sel = (p.sel + n - 1) % n; sfx('hover'); }
  if (Input.hit('down')) { p.sel = (p.sel + 1) % n; sfx('hover'); }
  if (p.t > .15 && (Input.pressed['Enter'] || Input.pressed['Space'] || Input.pressed['KeyF'])) {
    const it = p.items[p.sel]; sfx('confirm');
    if (it === '계속하기') this.closePause();
    else if (it === '설정') { p.sub = 'settings'; p.row = 0; }
    else if (it === '조작법') { p.sub = 'controls'; p.subT = 0; }
    else { p.sub = 'confirm'; p.yes = false; p.target = it === '타이틀로' ? 'title' : 'boss'; }
  }
};
UI.drawPause = function (c) {
  const p = this.pause, a = Math.min(1, p.t * 6);
  c.save(); c.globalAlpha = a;
  c.fillStyle = 'rgba(2,8,14,.72)'; c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  c.fillStyle = '#fff'; c.font = font(40, true, true); c.fillText('일시정지', W / 2, 150);
  c.fillStyle = '#7fd8e0'; c.font = font(14); c.fillText(World.lv ? World.lv.name : '', W / 2, 180);
  if (!p.sub) {
    p.items.forEach((it, i) => {
      const y = 250 + i * 62, on = i === p.sel;
      if (on) {
        c.fillStyle = 'rgba(95,243,255,.14)'; rrect(c, W / 2 - 150, y - 30, 300, 46, 10); c.fill();
        c.strokeStyle = '#5ff3ff'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#5ff3ff'; c.beginPath(); c.moveTo(W / 2 - 130, y - 7); c.lineTo(W / 2 - 122, y - 13); c.lineTo(W / 2 - 114, y - 7); c.lineTo(W / 2 - 122, y - 1); c.fill();
      }
      c.fillStyle = on ? '#fff' : '#9bb'; c.font = font(on ? 23 : 21, on); c.fillText(it, W / 2, y);
    });
    c.fillStyle = 'rgba(207,239,255,.6)'; c.font = font(14); c.fillText('↑ ↓ 선택    Enter 결정    Esc 돌아가기', W / 2, H - 40);
  } else if (p.sub === 'settings') {
    ['배경음', '효과음'].forEach((n, i) => {
      const y = 290 + i * 80, k = ['bgm', 'sfx'][i], on = i === p.row;
      c.fillStyle = on ? '#fff' : '#9bb'; c.font = font(20, on); c.fillText(n, W / 2 - 180, y + 6);
      c.fillStyle = 'rgba(255,255,255,.15)'; rrect(c, W / 2 - 100, y - 4, 260, 10, 5); c.fill();
      c.fillStyle = on ? '#5ff3ff' : '#6aa'; rrect(c, W / 2 - 100, y - 4, 260 * Audio2.vol[k], 10, 5); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2 - 100 + 260 * Audio2.vol[k], y + 1, on ? 10 : 7, 0, Math.PI * 2); c.fill();
      c.font = font(15); c.fillText(Math.round(Audio2.vol[k] * 100) + '%', W / 2 + 205, y + 6);
    });
    c.fillStyle = 'rgba(207,239,255,.6)'; c.font = font(14); c.fillText('↑ ↓ 항목    ← → 조절    Esc 돌아가기', W / 2, H - 40);
  } else if (p.sub === 'controls') {
    const rows = [['← →', '이동'], ['D · Space', '점프 · 공중에서 한 번 더 = 더블 점프(부츠 업그레이드)'], ['D 꾹', '활공 (나르텍스)'], ['↓ 꾹', '지상에서 엎드리기 (낮게 지나가는 공격을 피함)'], ['↓ + D', '공중 발판에서 아래로 내려가기'], ['벽 + D', '공중에서 벽 쪽 방향키로 미끄러지다 점프 = 벽 박차기'], ['Shift', '대시 (무적 시간)'], ['A', '근접 공격 3콤보'], ['S', '원거리 사격 (집중 후 자동 발사)'], ['F', '상호작용 · 대화 · 모듈 장착 선택'], ['E', '모듈 창 (← →로 계열 전환)'], ['C', '테우스 미끼 세우기 · 회수 (테우스 미끼 모듈)'], ['↑ ↓', '사다리'], ['Esc', '일시정지']];
    rows.forEach(([k, d], i) => {
      const y = 210 + i * 33;
      const kw = Math.max(44, c.measureText(k).width + 22);
      drawKey(c, W / 2 - 60 - kw, y - 20, k, kw);
      c.textAlign = 'left'; c.fillStyle = '#e8fdff'; c.font = font(17); c.fillText(d, W / 2 - 40, y);
      c.textAlign = 'center';
    });
    c.fillStyle = 'rgba(207,239,255,.6)'; c.font = font(14); c.fillText('아무 키나 눌러 돌아가기', W / 2, H - 30);
  } else if (p.sub === 'confirm') {
    c.fillStyle = '#fff'; c.font = font(22, true);
    c.fillText(p.target === 'title' ? '타이틀로 나갈까요?' : '보스 선택 화면으로 나갈까요?', W / 2, 300);
    c.fillStyle = '#9fdfe8'; c.font = font(15); c.fillText('지금 진행 중인 내용은 저장되지 않아요.', W / 2, 334);
    ['아니오', '예'].forEach((o, i) => {
      const on = (i === 1) === !!p.yes, bx = W / 2 - 170 + i * 190;
      c.fillStyle = on ? 'rgba(95,243,255,.22)' : 'rgba(255,255,255,.06)'; rrect(c, bx, 380, 150, 46, 10); c.fill();
      c.strokeStyle = on ? '#5ff3ff' : 'rgba(255,255,255,.2)'; c.lineWidth = on ? 2.5 : 1; c.stroke();
      c.fillStyle = on ? '#fff' : '#9bb'; c.font = font(18, true); c.fillText(o, bx + 75, 410);
    });
  }
  c.textAlign = 'left'; c.restore();
};

// UI 기본 동작에 선택지 상자 연결
(function () {
  const busy0 = UI.busy.bind(UI), upd0 = UI.update.bind(UI), draw0 = UI.draw.bind(UI), reset0 = UI.reset.bind(UI);
  UI.busy = function () { return busy0() || !!this.choice; };
  UI.update = function (dt) { upd0(dt); if (this.choice) this.updateChoice(dt); };
  UI.draw = function (c) { draw0(c); if (this.choice) this.drawChoice(c, this.choice); };
  UI.reset = function () { reset0(); this.choice = null; this.pause = null; };
})();

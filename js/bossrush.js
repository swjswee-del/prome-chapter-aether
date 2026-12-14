'use strict';
// ===== 보스 도전: 보스 선택 → 모듈 선택 → 전투 =====
const BossRush = {
  sel: 0,
  list() { return Object.values(BOSSES).sort((a, b) => a.order - b.order); },
  recs() { try { return JSON.parse(localStorage.getItem('prome_boss_rec') || '{}'); } catch (e) { return {}; } },
  saveRec(id, sec) {
    const r = this.recs(); const best = r[id] === undefined || sec < r[id];
    if (best) { r[id] = sec; try { localStorage.setItem('prome_boss_rec', JSON.stringify(r)); } catch (e) { } }
    return best;
  },
  // ----- 모듈 수집: 보스 모듈(출처가 「○○의 …」인 것)은 그 보스를 쓰러뜨려야 얻는다. 나머지는 기본 제공 -----
  rng: Math.random, // QA 에서 바꿔 끼운다
  pool(def) { return Object.keys(MODULES).filter(id => MODULES[id].from.startsWith(def.name + '의 ')); },
  got() { try { const a = JSON.parse(localStorage.getItem('prome_mods_got') || '[]'); return Array.isArray(a) ? a.filter(id => MODULES[id]) : []; } catch (e) { return []; } },
  saveGot(id) { const a = this.got(); if (!a.includes(id)) { a.push(id); try { localStorage.setItem('prome_mods_got', JSON.stringify(a)); } catch (e) { } } },
  // 보스 격파 보상: 그 보스의 모듈 N종 중 하나를 1/N 로 뽑는다 (이미 가진 것이 나오면 '이미 보유 중')
  roll(def) {
    const pool = this.pool(def); if (!pool.length) return null;
    const id = pool[Math.min(pool.length - 1, Math.floor(this.rng() * pool.length))], dup = Mods.owned.includes(id);
    if (!dup) { Mods.give(id, true); this.saveGot(id); }
    return { id, dup, have: pool.filter(k => Mods.owned.includes(k)).length, total: pool.length };
  },
  // 타이틀 → 보스 도전
  start() {
    G.flags = {}; World.player = null;
    if (!G.bossRushLoadout) { Mods.reset(); Mods.eq = { red: 'cannon', green: 'regen', blue: 'swift' }; G.bossRushLoadout = true; }
    // 기본 제공 모듈 + 보스 도전에서 모은 모듈만 보유. 모듈 창에는 전체를 계열별로 보여 주고 얻지 못한 것은 ???
    const order = { red: 0, green: 1, blue: 2 }, got = this.got();
    Mods.known = Object.keys(MODULES).sort((a, b) => order[MODULES[a].slot] - order[MODULES[b].slot]);
    Mods.owned = Mods.known.filter(id => !modSource(id) || got.includes(id));
    for (const k of Object.keys(Mods.eq)) if (Mods.eq[k] && !Mods.owned.includes(Mods.eq[k])) Mods.eq[k] = null;
    this.select();
  },
  select() { G.bossRush = null; Mods.locked = {}; Music.play('title'); BossSelectScene.start(); },
  levelFor(def) {
    const id = 'BR_' + def.id;
    LEVELS[id] = Object.assign({ name: def.place, w: 1600, h: 720, ground: GY, theme: def.theme, music: def.music || 'boss', mode: 'bossrush', spawn: { x: 300, face: 1 }, arena: { x0: 60, x1: 1540 } }, def.level || {});
    LEVELS[id].mode = 'bossrush';
    SCRIPTS[id] = () => bossFight(def);
    return id;
  },
  fight(def) {
    G.bossRush = def.id; Mods.locked = {};
    const id = this.levelFor(def);
    LoadingScene.start(() => Game.goto(id, { fromBlack: true }), def.order % 6);
  },
};

// 모듈의 출처 보스 이름 (보스 도전 격파 보상이면). 기본 제공 모듈이면 null
function modSource(id) { const d = Object.values(BOSSES).find(b => MODULES[id].from.startsWith(b.name + '의 ')); return d ? d.name : null; }

async function bossFight(def) {
  const Cls = def.cls();
  const b = World.add(new Cls(def.spawnX, GY)); b.face = -1; World.boss = b;
  World.minX = 60; World.maxX = 1540;
  const p = P(); p.hp = p.maxHp;
  let lost = false; World.onPlayerDown = () => { lost = true; };
  lock(true); await wait(.6);
  for (const [who, text] of def.intro || []) await say(who, text);
  UI.hint = [['Esc', '일시정지'], ['E', '모듈 창']];
  Script.run(async () => { await wait(4); UI.hint = null; });
  const t0 = World.t;
  b.showBar = true; b.active = true; lock(false);
  await until(() => b.down || lost);
  const sec = World.t - t0;
  lock(true); UI.hint = null; b.active = false;
  for (const e of World.ents) if (e instanceof Bullet) e.dead = true;
  let r;
  if (lost) {
    Music.play('none'); sfx('boom'); World.shake(8, .4);
    await wait(1.4);
    r = await UI.choiceBox('패배...', `${def.name}의 남은 체력 ${Math.ceil(b.hp / b.maxHp * 100)}%`, ['다시 도전', '보스 선택']);
  } else {
    b.showBar = false; Music.play('ending');
    await wait(1.2);
    for (const [who, text] of def.outro || []) await say(who, text);
    const best = BossRush.saveRec(def.id, sec);
    const pool = BossRush.pool(def), before = pool.filter(k => Mods.owned.includes(k)).length;
    if (pool.length && before < pool.length) {
      const g = BossRush.roll(def), md = MODULES[g.id], slot = SLOTS.find(s => s.key === md.slot).name;
      if (g.dup) { sfx('close'); await UI.choiceBox('이미 보유 중인 모듈입니다', `${md.name} · ${def.name}의 모듈 ${g.have}/${g.total}`, ['확인']); }
      else { sfx('pickup'); UI.flash('#fff', .4); await UI.choiceBox('새 모듈 획득!', `${md.name} [${slot}] · ${def.name}의 모듈 ${g.have}/${g.total}`, ['확인']); }
    }
    const all = pool.length && pool.every(k => Mods.owned.includes(k));
    sfx('clear');
    r = await UI.choiceBox('클리어!', `기록 ${sec.toFixed(1)}초${best ? '  · 최고 기록!' : `  (최고 ${BossRush.recs()[def.id].toFixed(1)}초)`}${all ? '  · 모듈 전부 수집' : ''}`, ['다시 도전', '보스 선택']);
  }
  World.onPlayerDown = null;
  if (r === 0) return Game.goto('BR_' + def.id);
  await UI.fadeTo(1, .5);
  Script.cancel(); UI.reset(); World.player = null;
  BossRush.select();
  return new Promise(() => { });
}

// ----- 보스 선택 화면 -----
const BossSelectScene = {
  start() { G.scene = this; this.t = 0; this.list = BossRush.list(); this.sel = clamp(BossRush.sel, 0, this.list.length - 1); this.leaving = 0; this.k = this.list.map(() => 0); UI.reset(); UI.fade = 0; },
  update(dt) {
    this.t += dt;
    const n = this.list.length;
    for (let i = 0; i < n; i++) this.k[i] = lerp(this.k[i], i === this.sel ? 1 : 0, 1 - Math.pow(.001, dt));
    if (this.leaving) { this.leaving += dt; if (this.leaving > .5) { this.leaving = 0; this.next(); } return; }
    const prev = this.sel;
    if (Input.hit('left')) this.sel = (this.sel + n - 1) % n;
    if (Input.hit('right')) this.sel = (this.sel + 1) % n;
    const m = Input.mouse;
    for (let i = 0; i < n; i++) { const r = this.cardRect(i); const over = m.x > r.x && m.x < r.x + r.w && m.y > r.y && m.y < r.y + r.h; if (over && m.moved) this.sel = i; if (over && m.click) { this.sel = i; this.pick(); } }
    if (this.sel !== prev) sfx('hover');
    if (Input.pressed['Enter'] || Input.pressed['Space'] || Input.pressed['KeyF']) this.pick();
    if (Input.hit('back')) { sfx('close'); TitleScene.start(); }
  },
  pick() { sfx('confirm'); BossRush.sel = this.sel; this.leaving = .001; this.next = () => ModuleSelectScene.start(this.list[this.sel]); },
  cardRect(i) { const n = this.list.length, gap = 16, cw = Math.min(206, (W - 60 - (n - 1) * gap) / n), x0 = W / 2 - (n * cw + (n - 1) * gap) / 2; return { x: x0 + i * (cw + gap), y: 150, w: cw, h: 330 }; },
  draw(c) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1426'); g.addColorStop(1, '#1d1230');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (IMG.island) { c.globalAlpha = .18; c.drawImage(IMG.island, W / 2 - 290, 30 + Math.sin(this.t * .6) * 6, 580, 391); c.globalAlpha = 1; }
    c.textAlign = 'center';
    c.fillStyle = '#fff'; c.font = font(38, true, true); c.fillText('보스 도전', W / 2, 78);
    c.fillStyle = '#8fd8e0'; c.font = font(15); c.fillText('데미우르고스와의 대결 · 보스를 고른 뒤 모듈을 정하고 시작합니다', W / 2, 108);
    const recs = BossRush.recs();
    this.list.forEach((d, i) => {
      const r = this.cardRect(i), k = this.k[i], on = i === this.sel;
      c.save(); c.translate(r.x + r.w / 2, r.y + r.h / 2); c.scale(1 + .05 * k, 1 + .05 * k); c.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
      c.fillStyle = on ? 'rgba(20,34,50,.95)' : 'rgba(14,20,32,.85)'; rrect(c, r.x, r.y, r.w, r.h, 14); c.fill();
      c.strokeStyle = on ? d.color : 'rgba(255,255,255,.15)'; c.lineWidth = on ? 3 : 1;
      if (on) { c.shadowColor = d.color; c.shadowBlur = 18; } c.stroke(); c.shadowBlur = 0;
      // 초상
      c.save(); rrect(c, r.x + 10, r.y + 10, r.w - 20, 190, 10); c.clip();
      const pg = c.createRadialGradient(r.x + r.w / 2, r.y + 130, 10, r.x + r.w / 2, r.y + 130, 130);
      pg.addColorStop(0, d.color + '55'); pg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = pg; c.fillRect(r.x, r.y, r.w, 210);
      try { d.portrait(c, r.x + r.w / 2, r.y + 186, r.w < 200 ? 1.55 : 1.7); } catch (e) { }
      c.restore();
      const pl = BossRush.pool(d);
      if (pl.length) { const hv = pl.filter(k => Mods.owned.includes(k)).length; c.fillStyle = hv === pl.length ? '#ffe08a' : 'rgba(0,0,0,.55)'; rrect(c, r.x + 12, r.y + 14, 64, 22, 6); c.fill(); c.fillStyle = hv === pl.length ? '#1b1b24' : '#cfefff'; c.font = font(12, true); c.fillText(`◆ ${hv}/${pl.length}`, r.x + 44, r.y + 30); }
      if (d.event) { c.fillStyle = '#ffd93d'; rrect(c, r.x + r.w - 64, r.y + 14, 52, 22, 6); c.fill(); c.fillStyle = '#1b1b24'; c.font = font(12, true); c.fillText('EVENT', r.x + r.w - 38, r.y + 30); }
      c.fillStyle = '#fff'; c.font = font(22, true, true); c.fillText(d.name, r.x + r.w / 2, r.y + 230);
      c.fillStyle = 'rgba(220,235,255,.75)'; c.font = font(13); c.fillText(d.ref, r.x + r.w / 2, r.y + 252);
      c.fillStyle = 'rgba(220,235,255,.5)'; c.font = font(12); c.fillText(d.place, r.x + r.w / 2, r.y + 270);
      c.fillStyle = d.color; c.font = font(16, true); c.fillText('★'.repeat(d.stars) + '☆'.repeat(5 - d.stars), r.x + r.w / 2, r.y + 294);
      c.fillStyle = recs[d.id] !== undefined ? '#ffe08a' : 'rgba(255,255,255,.35)'; c.font = font(13);
      c.fillText(recs[d.id] !== undefined ? `최고 기록 ${recs[d.id].toFixed(1)}초` : '기록 없음', r.x + r.w / 2, r.y + 316);
      c.restore();
    });
    const d = this.list[this.sel];
    if (d) {
      c.fillStyle = 'rgba(0,0,0,.4)'; rrect(c, W / 2 - 440, 514, 880, 74, 12); c.fill();
      c.fillStyle = d.color; c.font = font(18, true); c.fillText(d.title, W / 2, 544);
      c.fillStyle = '#e6f6ff'; c.font = font(15); c.fillText(d.desc, W / 2, 570);
    }
    c.fillStyle = 'rgba(207,239,255,.6)'; c.font = font(14); c.fillText('← → 선택    Enter 결정    Esc 타이틀', W / 2, H - 34);
    c.textAlign = 'left';
    if (this.leaving) { c.globalAlpha = Math.min(1, this.leaving * 2); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  },
};

// ----- 전투 전 모듈 선택 -----
const ModuleSelectScene = {
  start(def) { G.scene = this; this.def = def; this.t = 0; this.m = { t: 1, sel: 0, tab: 0, scroll: 0, k: 1, closing: false, msg: '', msgT: 0 }; this.leaving = 0; this.ask = null; },
  askRect(i) { return { x: W / 2 - 230 + i * 240, y: 466, w: 220, h: 52 }; }, // 확인 창 버튼: 0 다시 고르기, 1 전투 시작
  updateAsk(dt) {
    const a = this.ask, m = Input.mouse; a.t += dt;
    if (a.t < .15) return;
    if (Input.hit('left') || Input.hit('right')) { a.yes = !a.yes; sfx('hover'); }
    let go = Input.pressed['Enter'] || Input.pressed['Space'] || Input.pressed['KeyF'];
    for (let i = 0; i < 2; i++) if (inRect(m, this.askRect(i))) { if (m.moved) a.yes = i === 1; if (m.click) { a.yes = i === 1; go = true; } }
    if (Input.hit('back') || (go && !a.yes)) { this.ask = null; sfx('close'); }
    else if (go) { this.ask = null; sfx('confirm'); this.leaving = .001; }
  },
  update(dt) {
    this.t += dt; const m = this.m; m.t += dt; m.msgT -= dt;
    if (this.leaving) { this.leaving += dt; if (this.leaving > .5) { this.leaving = 0; BossRush.fight(this.def); } return; }
    if (this.t < .25) return;
    if (this.ask) return this.updateAsk(dt);
    UI.modInput(m, Input.hit('interact'), true);
    if (Input.pressed['Enter'] || Input.pressed['Space']) { sfx('open'); this.ask = { t: 0, yes: true }; return; }
    if (Input.hit('back')) { sfx('close'); BossSelectScene.start(); }
  },
  draw(c) {
    const d = this.def;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1426'); g.addColorStop(1, '#1d1230');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 왼쪽 위: 상대 보스
    UI.drawModules(c, this.m);
    c.save(); try { d.portrait(c, 130, 330, 2.0); } catch (e) { } c.restore();
    c.textAlign = 'center';
    c.fillStyle = '#000'; c.fillRect(0, H - 66, W, 66);
    c.fillStyle = d.color; c.font = font(17, true); c.fillText(`VS ${d.title}`, W / 2, H - 38);
    c.fillStyle = 'rgba(207,239,255,.75)'; c.font = font(14); c.fillText('← → 계열    ↑ ↓ · 휠 선택    [F] 장착 / 해제    [Enter] 전투 시작    [Esc] 보스 선택', W / 2, H - 14);
    c.textAlign = 'left';
    if (this.ask) this.drawAsk(c);
    if (this.leaving) { c.globalAlpha = Math.min(1, this.leaving * 2); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  },
  drawAsk(c) {
    const d = this.def, x = W / 2 - 280, y = 160;
    c.save(); c.globalAlpha = Math.min(1, this.ask.t * 8);
    c.fillStyle = 'rgba(2,8,14,.78)'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(8,20,28,.98)'; rrect(c, x, y, 560, 400, 14); c.fill(); c.strokeStyle = d.color; c.lineWidth = 2; c.stroke();
    c.textAlign = 'center';
    c.fillStyle = '#fff'; c.font = font(24, true); c.fillText('이 구성으로 전투를 시작할까요?', W / 2, y + 46);
    c.fillStyle = d.color; c.font = font(16, true); c.fillText(`VS ${d.title}`, W / 2, y + 76);
    c.textAlign = 'left';
    SLOTS.forEach((s, i) => {
      const sy = y + 96 + i * 62, id = Mods.eq[s.key];
      c.fillStyle = 'rgba(255,255,255,.05)'; rrect(c, x + 40, sy, 480, 52, 10); c.fill(); c.strokeStyle = s.color; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = s.color; c.font = font(14, true); c.fillText(s.name, x + 56, sy + 32);
      if (id) { drawModIcon(c, x + 124, sy + 26, id, 14); c.fillStyle = '#fff'; fitText(c, MODULES[id].name, x + 150, sy + 32, 354, 17, true); }
      else { c.fillStyle = 'rgba(255,255,255,.35)'; c.font = font(15); c.fillText('비어 있음', x + 150, sy + 32); }
    });
    c.textAlign = 'center';
    ['모듈 다시 고르기', '전투 시작'].forEach((t, i) => {
      const r = this.askRect(i), on = (i === 1) === this.ask.yes;
      c.fillStyle = on ? 'rgba(95,243,255,.2)' : 'rgba(255,255,255,.05)'; rrect(c, r.x, r.y, r.w, r.h, 10); c.fill();
      c.strokeStyle = on ? '#5ff3ff' : 'rgba(255,255,255,.2)'; c.lineWidth = on ? 2.5 : 1; c.stroke();
      c.fillStyle = on ? '#fff' : '#9bb'; c.font = font(18, on); c.fillText(t, r.x + r.w / 2, r.y + 33);
    });
    c.fillStyle = 'rgba(207,239,255,.6)'; c.font = font(13); c.fillText('← → 선택    Enter 결정    Esc 닫기', W / 2, y + 384);
    c.textAlign = 'left'; c.restore();
  },
};

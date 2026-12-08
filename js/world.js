'use strict';
// ===== 월드 (현재 맵 런타임) =====
const LEVELS = {};   // levels.js 에서 채움
const THEMES = {};   // themes.js 에서 채움

// 그림자 회피 모듈: 슬로 지속 시간(초) · 슬로 중 적의 속도 배율
const SHADOW_SLOW_SEC = 2, SHADOW_SLOW_RATE = .2;

const World = {
  lv: null, solids: [], oneway: [], ladders: [], winds: [], ents: [],
  player: null, teus: null, boss: null, mode: 'tutorial',
  cam: { x: 0, y: 0 }, shakeM: 0, shakeT: 0, hitstop: 0, alarm: 0, dark: 0, lights: [], dust: 0,
  minX: null, maxX: null, lastSafe: { x: 0, y: 0 }, camLock: null, t: 0,

  load(id, opt = {}) {
    const lv = LEVELS[id];
    if (!lv) throw new Error('no level ' + id);
    this.lv = lv; this.id = id; this.t = 0;
    const R = a => ({ x: a[0], y: a[1], w: a[2], h: a[3] });
    this.solids = (lv.solids || []).map(R);
    if (lv.ground !== undefined && lv.ground !== null) {
      for (const seg of (lv.groundSegs || [[0, lv.w]])) this.solids.push({ x: seg[0], y: lv.ground, w: seg[1] - seg[0], h: lv.h - lv.ground + 400 });
    }
    this.oneway = (lv.oneway || []).map(a => ({ x: a[0], y: a[1], w: a[2], h: 14 }));
    this.ladders = (lv.ladders || []).map(a => ({ x: a[0], y: a[1], w: a[2], h: a[3], open: !!a[4] }));
    this.winds = (lv.winds || []).map(o => ({ ...o }));
    this.ents = []; this.boss = null; this.decoy = null; this.slowT = 0; this.minX = null; this.maxX = null; this.camLock = null;
    // 이전 장면에서 남은 연출 상태 초기화 (재도전 · 장면 이동 시 누수 방지)
    this.hitstop = 0; this.shakeT = 0; this.shakeM = 0; this.lHatT = 0; this.focusK = 0; this.onPlayerDown = null; this.noModWindow = false; this.trainOn = 0;
    this.alarm = opt.alarm ?? 0; this.dark = lv.dark ?? 0; this.lights = (lv.lights || []).slice(); this.dust = opt.dust ?? 0;
    this.mode = lv.mode || 'tutorial';
    Particles.list = [];
    const sp = opt.spawn || lv.spawn || { x: 100 };
    const fy = sp.y ?? (lv.ground ?? lv.h - 120);
    const keep = this.player;
    this.player = new Player(sp.x - 12, fy - 62);
    if (keep) { this.player.hp = keep.hp; }
    this.player.face = sp.face || 1;
    this.teus = new Teus(this.player.cx - this.player.face * 46, this.player.y - 22);
    this.lastSafe = { x: this.player.x, y: this.player.y };
    this.snapCam();
    this.onPlayerDash = null;
  },
  add(e) { this.ents.push(e); return e; },
  // 보스의 조준형 공격이 노리는 대상: 미끼(decoy)가 있으면 미끼, 없으면 프로메. 위치를 겨눌 때만 쓰고 피해 판정은 player 로 한다
  aim() { return this.decoy && !this.decoy.dead ? this.decoy : this.player; },
  shake(m, d) { if (m >= this.shakeM || this.shakeT <= 0) { this.shakeM = m; this.shakeT = d; } },
  snapCam() { const p = this.player; this.cam.x = clamp(p.cx - W / 2, 0, Math.max(0, this.lv.w - W)); this.cam.y = clamp(p.cy - H * .58, 0, Math.max(0, this.lv.h - H)); },
  // 화면 끝 도달 여부 (규칙 2)
  atEdge(side, margin = 30) {
    const p = this.player;
    return side === 'left' ? p.x <= margin : side === 'right' ? p.x + p.w >= this.lv.w - margin : side === 'bottom' ? p.y > this.lv.h - 140 : false;
  },

  update(dt) {
    this.t += dt;
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    // 전투 중 모듈 창을 열어 두는 동안은 월드를 멈춘다 (보스가 계속 공격하지 않도록)
    if (UI.modules && (this.mode === 'battle' || this.mode === 'bossrush')) return;
    // 그림자 회피 슬로: 적 · 적의 공격 · 지형 기믹만 느려지고 프로메와 프로메의 공격은 제 속도
    const edt = this.slowT > 0 ? dt * SHADOW_SLOW_RATE : dt; this.slowT = Math.max(0, this.slowT - dt);
    this.player.update(dt);
    this.teus.update(dt);
    for (const e of this.ents) if (!e.dead || e.keepDead) {
      // 기절(koT): 살아 있는 적은 그 시간 동안 움직이지도 공격하지도 않는다. 맞기는 한다
      if (e.koT > 0 && e.hp > 0 && !e.down && !e.dead) { e.koT -= edt; e.flashT = Math.max(0, (e.flashT || 0) - edt); continue; }
      e.update(e.ally ? dt : edt);
    }
    this.ents = this.ents.filter(e => !e.dead || e.keepDead);
    Particles.update(dt);
    // 카메라: 플레이어 추적, 맵 끝에서는 추적 정지 (카메라 바운드)
    const p = this.player;
    let tx = p.cx - W / 2 + p.face * 60, ty = p.cy - (p.crouch ? (PLAYER_H - CROUCH_H) / 2 : 0) - H * .58; // 엎드려도 화면이 내려가지 않게
    if (this.camLock) { tx = this.camLock.x; ty = this.camLock.y ?? ty; }
    tx = clamp(tx, 0, Math.max(0, this.lv.w - W)); ty = clamp(ty, 0, Math.max(0, this.lv.h - H));
    const k = 1 - Math.pow(.004, dt);
    this.cam.x = lerp(this.cam.x, tx, k); this.cam.y = lerp(this.cam.y, ty, k);
    this.shakeT -= dt;
    // 천장 먼지 (습격 연출)
    if (this.dust > 0 && Math.random() < this.dust * dt * 30) {
      Particles.add({ x: this.cam.x + rand(0, W), y: this.cam.y + rand(-10, 40), vx: rand(-10, 10), vy: rand(40, 120), g: 200, life: rand(1, 2), size: rand(2, 4), color: 'rgba(180,160,140,.8)' });
    }
    if (this.lv.update) this.lv.update(edt, this);
  },

  draw(c) {
    const th = THEMES[this.lv.theme] || {};
    let sx = 0, sy = 0;
    if (this.shakeT > 0) { sx = rand(-1, 1) * this.shakeM; sy = rand(-1, 1) * this.shakeM; }
    const cam = { x: Math.round(this.cam.x + sx), y: Math.round(this.cam.y + sy), w: W, h: H };
    // 배경 (화면 좌표, 패럴랙스)
    if (th.bg) th.bg(c, cam, this.t, this.lv, this); else { c.fillStyle = '#223'; c.fillRect(0, 0, W, H); }
    c.save(); c.translate(-cam.x, -cam.y);
    if (th.world) th.world(c, cam, this.t, this.lv, this); else this.debugGeom(c);
    if (this.lv.drawProps) this.lv.drawProps(c, this.t, this);
    if (this.mode !== 'bossrush' && !this.dark) drawObstacleMarks(c, this, cam);
    const order = [...this.ents].sort((a, b) => (a.z || 0) - (b.z || 0));
    for (const e of order) if ((e.z || 0) < 5) e.draw(c);
    this.player.draw(c);
    this.teus.draw(c);
    for (const e of order) if ((e.z || 0) >= 5) e.draw(c);
    Particles.draw(c);
    if (this.player.koT > 0) drawStun(c, this.player, this.t);
    for (const e of this.ents) if (e.koT > 0 && e.hp > 0 && !e.down && !e.dead && !e.unseen) drawStun(c, e, this.t);
    if (th.front) th.front(c, cam, this.t, this.lv, this);
    c.restore();
    if (th.fg) th.fg(c, cam, this.t, this.lv, this);
    if (this.slowT > 0) { c.fillStyle = `rgba(70,40,160,${.22 * Math.min(1, this.slowT * 3)})`; c.fillRect(0, 0, W, H); }
    // 집중(저격 조준) 비네트
    const ak = this.player.aim ? clamp(this.player.aim.t / this.player.aim.dur, 0, 1) : 0;
    this.focusK = lerp(this.focusK || 0, ak > 0 ? .55 + .45 * ak : 0, .25);
    if (this.focusK > .01) {
      const g = c.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .85);
      g.addColorStop(0, 'rgba(0,10,16,0)'); g.addColorStop(1, `rgba(0,10,16,${.55 * this.focusK})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    // 어둠 (숨겨진 방)
    if (this.dark > 0) this.drawDark(c, cam);
    // 어두운 방에서는 장애물 표시가 암전에 묻히지 않도록 그 위에 그린다
    if (this.mode !== 'bossrush' && this.dark) { c.save(); c.translate(-cam.x, -cam.y); drawObstacleMarks(c, this, cam); c.restore(); }
    // 경보등
    if (this.alarm > 0) {
      const a = (.18 + Math.sin(this.t * 6) * .12) * this.alarm;
      const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H);
      g.addColorStop(0, `rgba(255,20,30,${a * .5})`); g.addColorStop(1, `rgba(255,20,30,${a * 1.6})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    c.save(); c.translate(-cam.x, -cam.y); UI.drawWorld(c); c.restore();
    this.drawHUD(c);
  },

  drawDark(c, cam) {
    if (!this._dk) { this._dk = document.createElement('canvas'); this._dk.width = W; this._dk.height = H; }
    const d = this._dk.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
    d.fillStyle = `rgba(2,3,8,${.94 * this.dark})`; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => {
      const g = d.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();
    };
    const tu = this.teus, p = this.player;
    hole(p.cx - cam.x, p.cy - cam.y, 120, .7);
    hole(tu.x - cam.x, tu.y - cam.y, 90 + 140 * tu.light, .9);
    if (tu.light > 0) {
      const f = tu.face, len = 460 * tu.light, x = tu.x - cam.x, y = tu.y - cam.y;
      const g = d.createRadialGradient(x, y, 0, x, y, len);
      g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.7, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.beginPath(); d.moveTo(x, y); d.lineTo(x + f * len, y - 150 * tu.light); d.lineTo(x + f * len, y + 200 * tu.light); d.closePath(); d.fill();
    }
    for (const l of this.lights) hole((l.x) - cam.x, l.y - cam.y, l.r || 120, l.a || .8);
    c.drawImage(this._dk, 0, 0);
  },

  drawHUD(c) {
    const p = this.player;
    if (this.mode === 'battle' || this.boss) {
      // 체력 바 (전투 구간에서만 표시)
      c.fillStyle = 'rgba(0,0,0,.5)'; rrect(c, 20, H - 70, 290, 50, 10); c.fill();
      c.save(); c.beginPath(); c.arc(46, H - 45, 18, 0, Math.PI * 2); c.fillStyle = '#2a1d26'; c.fill(); c.clip();
      c.translate(46, H - 45); c.scale(.9, .9); drawProme(c, 0, 40, 1, { t: G.t }); c.restore();
      c.fillStyle = '#3a1a22'; rrect(c, 74, H - 56, 220, 14, 7); c.fill();
      const hpw = 220 * p.hp / p.maxHp;
      c.fillStyle = p.hp <= 3 ? '#ff5d6c' : '#ff8a93'; rrect(c, 74, H - 56, Math.max(14, hpw), 14, 7); c.fill();
      c.font = font(12, true); c.fillStyle = '#fff'; c.fillText('HP', 78, H - 30);
      // 원거리 공격 종류 (쿨타임은 캐릭터 주위 링으로 표시)
      c.fillStyle = '#cfefff'; c.font = font(11); c.fillText(Mods.has('spread') ? 'S 확산탄' : Mods.has('clockmag') ? 'S 태엽 탄창' : 'S 저격 관통탄', 220, H - 30);
    }
    // 장착 모듈 슬롯
    if (Mods.owned.length) {
      const by = (this.mode === 'battle' || this.boss) ? H - 118 : H - 64;
      c.fillStyle = 'rgba(0,0,0,.45)'; rrect(c, 20, by, 168, 42, 9); c.fill();
      SLOTS.forEach((s, i) => {
        const x = 30 + i * 40, id = Mods.eq[s.key];
        c.strokeStyle = s.color; c.globalAlpha = id ? 1 : .35; c.lineWidth = 2; rrect(c, x, by + 6, 30, 30, 6); c.stroke(); c.globalAlpha = 1;
        if (id) drawModIcon(c, x + 15, by + 23, id, 9);
      });
      drawKey(c, 152, by + 7, 'E', 28);
      const st = p.modStatus();
      if (st) { c.font = font(12, true); const w = c.measureText(st).width + 20; c.fillStyle = 'rgba(0,0,0,.45)'; rrect(c, 194, by + 10, w, 24, 8); c.fill(); c.fillStyle = '#d8ffe6'; c.fillText(st, 204, by + 27); }
    }
    const b = this.boss;
    if (b && b.showBar) {
      const bw = 640, bx = W / 2 - bw / 2, by = 34;
      c.fillStyle = 'rgba(0,0,0,.55)'; rrect(c, bx - 10, by - 26, bw + 20, 52, 10); c.fill();
      c.textAlign = 'center'; c.fillStyle = '#9dffb8'; c.font = font(16, true); c.fillText(b.title || '데미우르고스 헬테', W / 2, by - 6); c.textAlign = 'left';
      c.fillStyle = '#16301f'; rrect(c, bx, by + 2, bw, 12, 6); c.fill();
      c.fillStyle = b.phase2 ? '#5dff8f' : '#3fcf6e'; rrect(c, bx, by + 2, Math.max(12, bw * clamp(b.hp / b.maxHp, 0, 1)), 12, 6); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; for (const mk of (b.phaseMarks || [.5])) { c.beginPath(); c.moveTo(bx + bw * mk, by); c.lineTo(bx + bw * mk, by + 16); c.stroke(); }
    }
  },

  debugGeom(c) {
    c.fillStyle = '#556'; for (const s of this.solids) c.fillRect(s.x, s.y, s.w, s.h);
    c.fillStyle = '#88a'; for (const s of this.oneway) c.fillRect(s.x, s.y, s.w, 8);
    c.fillStyle = '#a86'; for (const s of this.ladders) c.fillRect(s.x, s.y, s.w, s.h);
  },
};

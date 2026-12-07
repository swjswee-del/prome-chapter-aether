'use strict';
// ===== 아르제안 추가 기믹 (제우스 신화) =====
// 기믹을 빼려면: 아래 ZG 에서 false 로 바꾸거나, `// [ZG:<id>] 시작` ~ `// [ZG:<id>] 끝` 블록과 ZG 의 키를 지운다.
// 검토 모드: 주소에 ?zg=<id> (쉼표로 여러 개) → 그 기믹만 켜지고 짧은 간격으로 나온다. ?zg=off → 새 기믹 전부 끔.
// 규칙: 공용 스케줄러가 한 번에 하나만 실행한다 (보스 상태 'zg' 동안 기존 공격은 멈춘다). 타이머는 모두 update(dt) 의 dt.
//       오브젝트는 World.ents 에 넣지 않고 기믹 상태(cur) 또는 boss.zgc.p 에 둔다.
const ZEUS = (() => {
  const ZG = { chains: true, bull: true, goldrain: true, swan: true, jar: true, scales: true, mirage: true, gale: true, seals: true, livefloor: true, eaglehunt: true, stakes: true };
  let review = false;
  const zq = typeof location !== 'undefined' && /[?&]zg=([^&#]*)/.exec(location.search || '');
  if (zq) { const want = zq[1].split(/,|%2C/i); for (const k in ZG) ZG[k] = want.includes(k); review = want[0] !== 'off'; }
  // 스케줄러: 단계 첫 등장 · 기믹 사이 간격(초) · 검토 모드 간격 · 안전 상한
  const SCHED = { first: 6, min: 8, max: 14, reviewFirst: 1.5, reviewCd: 3, maxDur: 30 };

  const api = BOSSES.argean.api, Boss = BOSSES.argean.cls(), P = Boss.prototype;
  const { cup, INK, ink, spark, boilT, drawBolt, textOut, zap, hum, zHit, drawArgean, TW, EZAP } = api;
  const GIM = {};
  const OL = 'rgba(28,31,51,.85)', GOLD = '#eab72e', BRASS = '#d9a441', BRASS_D = '#8d5e1f', BOLT = '#bfe3ff';

  // ----- 공용 그리기 (Cuphead 풍 / 기본 화풍) -----
  function blob(c, path, bb, col, lw = 2.6) {
    if (cup) { ink(c, path, bb, col, lw, true); return; }
    c.save(); c.beginPath(); path(c); c.fillStyle = col; c.fill(); c.strokeStyle = OL; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(); c.restore();
  }
  const disc = (c, x, y, r, col, lw) => blob(c, k => k.arc(x, y, r, 0, 6.3), [x - r, y - r, x + r, y + r], col, lw);
  const oval = (c, x, y, rx, ry, col, rot = 0, lw) => blob(c, k => k.ellipse(x, y, rx, ry, rot, 0, 6.3), [x - rx, y - ry, x + rx, y + ry], col, lw);
  const poly = (c, pts, col, lw) => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    blob(c, k => { pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); }, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], col, lw);
  };
  // 먹선을 깐 선 (점선 가능)
  function stroke(c, pts, col, w = 2.4, dash) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (dash) c.setLineDash(dash);
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.strokeStyle = cup ? INK : OL; c.lineWidth = w + (cup ? 3.5 : 2); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore();
  }
  // 위험(붉은) · 안전(초록) 구역
  function zone(c, x, y, w, h, rgb, a) {
    c.save(); c.fillStyle = `rgba(${rgb},${a})`; c.fillRect(x, y, w, h);
    c.setLineDash([10, 8]); c.strokeStyle = cup ? INK : OL; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); c.restore();
  }
  function arcMeter(c, x, y, r, k, col) {
    c.save(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.strokeStyle = 'rgba(20,16,26,.6)'; c.lineWidth = 7; c.stroke();
    c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * clamp(k, 0, 1)); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); c.restore();
  }
  const blink = (t, a, b, f = 8) => Math.floor(t * f) % 2 ? a : b;
  // 정적 파츠 오프스크린 캐시 (만들 수 없는 환경이면 그때그때 그린다)
  const SPR = {};
  function sprite(c, key, w, h, x, y, paint, rot = 0, sx = 1) {
    let s = SPR[key];
    if (s === undefined) {
      try { const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const g = cv.getContext('2d'); g.scale(2, 2); g.translate(w / 2, h / 2); paint(g); s = cv; } catch (e) { s = null; }
      SPR[key] = s;
    }
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1) c.scale(sx, 1);
    if (s) c.drawImage(s, -w / 2, -h / 2, w, h); else paint(c);
    c.restore();
  }

  // ----- 공용 규칙 -----
  const stageOf = b => b.phase3 ? 3 : b.phase2 ? 2 : 1;
  const stateOf = b => b.zgc || (b.zgc = { cd: review ? SCHED.reviewFirst : SCHED.first, stage: 1, cur: null, uses: {}, said: {}, p: {}, fx: [] });
  const puff = (x, y, n, color, max = 240, g = 0) => { if (Particles.list.length < 420) Particles.burst(x, y, n, { color, glow: true, max, g }); };
  function say(b, id) { const s = stateOf(b); if (!s.said[id]) { s.said[id] = true; UI.toast('기믹: ' + GIM[id].name, GIM[id].tip); } }
  // 하늘에서 내리치는 짧은 번개 연출
  function bolt(b, x, y = b.gy) { stateOf(b).fx.push({ x, y, t: 0 }); zap(false); World.shake(5, .18); puff(x, y - 4, 12, BOLT, 260, 400); }
  // 보상: 3단계 에너지 고갈 카운트
  function energy(b, n) { b.dodged += n; b.flashT = .2; sfx('confirm'); puff(b.cx, b.cy, 12, '#ffe08a', 300); UI.bubble(b, `에너지 -${n}`, 1.1); }
  // 보상: 1단계 피뢰탑 충전 (3번 차면 기존 방전)
  function chargeTower(b, x) {
    let bi = 0; b.towers.forEach((t, i) => { if (Math.abs(t.x - x) < Math.abs(b.towers[bi].x - x)) bi = i; });
    b.lureStrike({ lure: bi }); sfx('confirm');
  }
  // 보상: 2단계 기절 (dur 초 동안 무방비)
  function stun(b, dur, msg) { b.startStun(); b.st = TW.stun - dur; b.stunMsg = msg; }
  // 지연 폭발 (전조 원 → 피해 1)
  const mine = (x, y, r) => ({ x, y, r, t: 0, tele: .8, done: false });
  function mineTick(list, dt) {
    const p = World.player;
    for (const m of list) {
      m.t += dt;
      if (!m.done && m.t >= m.tele) {
        m.done = true; zap(false); puff(m.x, m.y, 14, BOLT, 300);
        if (p && Math.hypot(m.x - clamp(m.x, p.x, p.x + p.w), m.y - clamp(m.y, p.y, p.y + p.h)) <= m.r) p.damage(1, { cx: m.x });
      }
    }
  }
  function mineDraw(c, list, t) {
    for (const m of list) {
      const k = clamp(m.t / m.tele, 0, 1);
      c.save();
      if (!m.done) {
        c.fillStyle = `rgba(255,80,90,${.12 + .25 * k})`; ell(c, m.x, m.y, m.r * k, m.r * k); c.fill();
        c.setLineDash([9, 7]); ell(c, m.x, m.y, m.r, m.r); c.strokeStyle = cup ? INK : OL; c.lineWidth = 4; c.stroke(); c.strokeStyle = blink(t, '#ffd0d0', '#ff6a74', 14); c.lineWidth = 2; c.stroke();
      } else if (m.t < m.tele + .25) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; drawBolt(c, m.x, m.y, m.x + Math.cos(a) * m.r, m.y + Math.sin(a) * m.r, 3, BOLT, 5, 9); }
      c.restore();
    }
  }
  // 이번 프레임에 box 가 프로메의 공격에 맞은 세기. key(대상 객체)마다 같은 스윙 · 탄은 한 번만 센다.
  // 근접(1, 게임 마스터 사거리 포함) · 저격(3) · 확산탄/위성탄/부메랑/추적 광선(1) · 지면 파동(3) · 부채꼴 포/폭발(2) · 모루(3) · 급강하(2) · 위성 접촉(1)
  // once: 한 공격이 여러 대상을 지나도 처음 닿은 대상 하나만 세고 싶을 때 쓰는 이름
  function hits(box, key, once) {
    const p = World.player; if (!p) return 0;
    let pw = 0;
    const take = (src, n) => {
      const set = src.zgHit || (src.zgHit = new Set());
      if (set.has(key) || (once && set.has(once))) return;
      set.add(key); if (once) set.add(once); pw += n;
    };
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2, near = (x, y, r) => Math.hypot(cx - x, cy - y) < r + box.w / 2;
    const a = p.atk;
    if (a && a.t > a.dur * .2 && a.t < a.dur * .7) {
      const reach = ((a.fin ? 104 : 80) + (Mods.has('twin') ? 22 : 0)) * (a.gm ? REDBOLT.reach : 1);
      if (overlap({ x: p.face > 0 ? p.cx : p.cx - reach, y: p.y - 6, w: reach, h: p.h + 6 }, box)) take(a, 1);
    }
    if (p.diveStun > 0 && p.lastDive && near(p.cx, p.feet, SKY_R)) take(p.lastDive, 2);
    for (let i = 0; i < p.sats; i++) { const an = p.satA + i * Math.PI * 2 / p.sats; if (overlap({ x: p.cx + Math.cos(an) * SAT_R - 12, y: p.cy + Math.sin(an) * SAT_R - 12, w: 24, h: 24 }, box)) { const k = Math.floor(World.t / SAT_TICK); if (!p.satSrc || p.satSrc.k !== k) p.satSrc = { k }; take(p.satSrc, 1); } }
    for (const e of World.ents) {
      if (e instanceof PlayerShot) { if (overlap(e, box)) take(e, 3); }
      else if (e instanceof PlayerPellet || e instanceof RedLaser || e instanceof PlayerBoomerang) { if (overlap(e, box)) take(e, 1); }
      else if (e instanceof RedQuake) { if (e.run && overlap({ x: e.front - 40, y: e.gy - e.height, w: 60, h: e.height + 4 }, box)) take(e, 3); }
      else if (e instanceof FanBlast) { if (near(e.ox, e.oy, e.R * Math.min(1, e.t / .2)) && (cx - e.ox) * e.dir > -20) take(e, 2); }
      else if (e instanceof Blast) { if (near(e.px, e.py, e.R)) take(e, 2); }
      else if (e instanceof ModAnvil) { if (e.done && near(e.cx, e.cy, ANVIL_R * (e.heat ? ANVIL_HEAT_MUL : 1))) take(e, 3); }
    }
    return pw;
  }

  // [ZG:chains] 시작
  // 프로메테우스의 사슬: 조준 원이 따라오다 0.75초에 멈추고 1.1초에 사슬이 내리꽂힌다. 묶이면 이동·점프·대시 불가, A 5번이면 끊는다.
  const CHAIN = { tele: 1.1, lock: .75, w: 84, hold: 3.5, need: 5, dmg: 2, reward: 1 };
  GIM.chains = {
    name: '프로메테우스의 사슬', tip: '조준 원이 멈추면 비키거나 대시하세요. 묶이면 A 를 5번 연타해 끊으세요 (에너지 -1)', stages: [3],
    start(b, s) { const p = World.player; s.mode = 'aim'; s.mt = 0; s.x = p.cx; s.n = 0; },
    update(b, s, dt) {
      const p = World.player; s.mt += dt;
      if (s.mode === 'aim') {
        if (s.mt < CHAIN.lock) s.x = p.cx;
        if (s.mt < CHAIN.tele) return false;
        const caught = Math.abs(p.cx - s.x) < CHAIN.w / 2 && p.dashT <= 0 && p.invT <= 0;
        s.mode = caught ? 'bound' : 'miss'; s.mt = 0; s.lx = p.x; s.ly = p.y; zap(false); sfx('boom'); World.shake(5, .2); puff(s.x, b.gy - 6, 12, BRASS, 260, 500);
        if (caught) UI.bubble(p, 'A 를 연타해!', 1.6);
        return false;
      }
      if (s.mode === 'bound') {
        // 프로메 갱신 뒤에 불리므로 위치를 되돌리는 것만으로 묶인다 (플레이어에 남는 상태가 없어 기믹이 끝나면 바로 풀린다)
        p.x = s.lx; p.vx = 0; p.dashT = 0; p.dashCD = Math.max(p.dashCD, .1); p.jumpBuf = 0; p.glide = false; p.glideArmed = false;
        if (p.y < s.ly) p.y = s.ly; else s.ly = p.y;
        if (p.vy < 0) p.vy = 0;
        if (p.ctrl && Input.hit('attack')) { s.n++; sfx('hit'); puff(p.cx, p.cy, 6, '#ffe08a', 220); World.shake(3, .08); }
        if (s.n >= CHAIN.need) { s.mode = 'broken'; s.mt = 0; sfx('open'); puff(p.cx, p.cy, 20, BRASS, 380, 500); UI.bubble(p, '끊었다!', 1.1); energy(b, CHAIN.reward); }
        else if (s.mt >= CHAIN.hold) { s.mode = 'zap'; s.mt = 0; bolt(b, p.cx, p.feet); p.damage(CHAIN.dmg, { cx: p.cx }); }
        return false;
      }
      return s.mt >= .5;
    },
    draw(b, s, c, t) {
      const p = World.player, gy = b.gy, top = World.cam.y - 20;
      const links = (x0, y0, x1, y1) => {
        const d = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(d / 15), an = Math.atan2(y1 - y0, x1 - x0);
        for (let i = 0; i <= n; i++) {
          const k = i / Math.max(1, n), thin = i % 2;
          sprite(c, 'link' + thin, 28, 20, lerp(x0, x1, k), lerp(y0, y1, k), g => { g.lineWidth = 7; g.strokeStyle = cup ? INK : OL; g.beginPath(); g.ellipse(0, 0, 10, thin ? 2 : 6, 0, 0, 6.3); g.stroke(); g.lineWidth = 3; g.strokeStyle = BRASS; g.stroke(); }, an);
        }
      };
      if (s.mode === 'aim') {
        const k = s.mt / CHAIN.tele, locked = s.mt >= CHAIN.lock;
        zone(c, s.x - CHAIN.w / 2, gy - 8, CHAIN.w, 8, '255,80,90', .35 + .4 * k);
        stroke(c, [[s.x, top], [s.x, gy - 10]], locked ? blink(t, '#ffffff', '#ff6a74', 16) : '#ffd0a0', 2, [10, 10]);
        textOut(c, '사슬! (대시)', s.x, gy - 120, blink(t, '#ffe08a', '#fff4c8'), 15);
      } else if (s.mode === 'miss') links(s.x, top, s.x, gy - 4 - s.mt * 500);
      else if (s.mode === 'bound') {
        const j = Math.sin(t * 40) * 2;
        links(p.cx - 130, top, p.cx - 12 + j, p.cy); links(p.cx + 130, top, p.cx + 12 + j, p.cy);
        links(p.cx - 16 + j, p.cy - 8, p.cx + 16 + j, p.cy + 6); links(p.cx - 16 + j, p.cy + 14, p.cx + 16 + j, p.cy);
        arcMeter(c, p.cx, p.y - 30, 15, 1 - s.mt / CHAIN.hold, blink(t, '#ff6a74', '#ffd0d0', 6));
        textOut(c, `A 연타! ${s.n}/${CHAIN.need}`, p.cx, p.y - 52, blink(t, '#ffe08a', '#ffffff', 10), 16);
      }
    },
  };
  // [ZG:chains] 끝

  // [ZG:bull] 시작
  // 황금 황소 돌진: 프로메가 있던 곳 너머 over px 까지 달린다. 그 사이에 탑이나 벽이 있으면 들이받고 기절 (= 탑·벽을 등지고 서서 피한다).
  const BULL = { morph: 1.1, aim: .85, lock: .6, sp: 620, over: 150, stun: 2.5, runs: 3, w: 100, h: 72, hitW: 80, hitH: 60, dmg: 2, rest: .5 };
  GIM.bull = {
    name: '황금 황소 돌진', tip: '피뢰탑이나 벽을 등지고 서서 점프·대시로 피하세요. 황소가 들이받으면 기절해요', stages: [2],
    start(b, s) {
      const p = World.player, a = b.arena;
      s.mode = 'morph'; s.mt = 0; s.n = 0; s.x = clamp(b.cx, a.x0 + 60, a.x1 - 60);
      if (Math.abs(s.x - p.cx) < 260) s.x = p.cx < (a.x0 + a.x1) / 2 ? Math.min(a.x1 - 60, p.cx + 420) : Math.max(a.x0 + 60, p.cx - 420);
      s.x = clamp(s.x, p.cx - 480, p.cx + 480);
      s.dir = sign(p.cx - s.x); s.tx = p.cx; b.zHide = true; puff(b.cx, b.cy, 20, GOLD, 300);
    },
    update(b, s, dt) {
      const p = World.player, a = b.arena, gy = b.gy; s.mt += dt;
      b.invul = s.mode !== 'stun';
      if (s.mode !== 'stun') b.x = s.x - b.w / 2;
      if (s.mode === 'morph') { if (s.mt >= BULL.morph) { s.mode = 'aim'; s.mt = 0; sfx('warn'); } }
      else if (s.mode === 'aim') {
        if (s.mt < BULL.lock) { s.dir = sign(p.cx - s.x); s.tx = p.cx; }
        if (s.mt >= BULL.aim) { s.mode = 'run'; s.mt = 0; s.hit = false; s.end = s.tx + s.dir * BULL.over; sfx('quake'); }
      } else if (s.mode === 'run') {
        const prev = s.x; s.x += s.dir * BULL.sp * dt;
        if (Math.random() < dt * 30) Particles.add({ x: s.x - s.dir * 40, y: gy - 4, vx: -s.dir * rand(40, 160), vy: -rand(20, 120), g: 400, life: .4, size: 4, color: '#d9c08a' });
        if (!s.hit && p && overlap({ x: Math.min(prev, s.x) - BULL.hitW / 2, y: gy - BULL.hitH, w: BULL.hitW + Math.abs(s.x - prev), h: BULL.hitH }, p) && p.damage(BULL.dmg, { cx: s.x - s.dir * 40 })) s.hit = true;
        const front = s.x + s.dir * BULL.w / 2;
        // 들이받을 곳: 프로메가 있던 자리 뒤 over 안의 탑, 또는 벽
        const tw = b.towers.find(t => (t.x - s.tx) * s.dir > 0 && Math.abs(t.x - s.tx) <= BULL.over && (front - t.x) * s.dir >= 0);
        const wall = s.dir > 0 ? front >= a.x1 : front <= a.x0;
        if (tw || wall) {
          s.x = (tw ? tw.x : s.dir > 0 ? a.x1 : a.x0) - s.dir * BULL.w / 2; s.mode = 'stun'; s.mt = 0; s.n = BULL.runs;
          if (tw) tw.fx = .8;
          zap(true); sfx('boom'); World.shake(10, .35); puff(front, gy - 50, 26, '#ffe08a', 380, 400); UI.bubble(b, '…크윽!', 1.4);
          b.w = BULL.w; b.h = BULL.h; b.x = s.x - BULL.w / 2; b.y = gy - BULL.h; b.invul = false;
          return false;
        }
        if ((s.x - s.end) * s.dir >= 0) { s.mode = 'rest'; s.mt = 0; s.n++; }
      } else if (s.mode === 'rest') { if (s.mt >= BULL.rest) { if (s.n >= BULL.runs) return true; s.mode = 'aim'; s.mt = 0; sfx('warn'); } }
      else if (s.mode === 'stun') return s.mt >= BULL.stun;
      return false;
    },
    draw(b, s, c, t) {
      const gy = b.gy, x = s.x, d = s.dir, run = s.mode === 'run', st = s.mode === 'stun';
      if (s.mode === 'aim') {
        const k = s.mt / BULL.aim, end = clamp(s.tx + d * BULL.over, b.arena.x0, b.arena.x1);
        stroke(c, [[x + d * 56, gy - 36], [end, gy - 36]], s.mt >= BULL.lock ? blink(t, '#ffffff', '#ff6a74', 16) : '#ffd0a0', 3, [18, 12]);
        poly(c, [[end + d * 14, gy - 36], [end - d * 8, gy - 50], [end - d * 8, gy - 22]], '#ff8a8a');
        c.fillStyle = `rgba(255,80,90,${.2 + .3 * k})`; c.fillRect(Math.min(x, end), gy - 6, Math.abs(end - x), 6);
      }
      const a = s.mode === 'morph' ? clamp(s.mt / BULL.morph, 0, 1) : 1, step = run ? t * 22 : s.mode === 'aim' ? t * 9 : 0;
      c.save(); c.translate(x, gy); c.scale(d * (.5 + .5 * a), .5 + .5 * a); c.globalAlpha = .35 + .65 * a;
      if (st) c.rotate(-.12);
      for (const [lx, ph] of [[-32, 0], [-18, 2], [18, 1], [32, 3]]) { const sw = Math.sin(step + ph) * (run ? 13 : lx > 0 && s.mode === 'aim' ? 6 : 0); stroke(c, [[lx, -30], [lx + sw, -3]], '#c4902a', 8); }
      stroke(c, [[-48, -52], [-66, -40 + Math.sin(t * 9) * 8], [-62, -24]], '#c4902a', 4);
      oval(c, -4, -42, 50, 26, GOLD, 0, 3); oval(c, 14, -56, 24, 18, '#f4cf55');
      const hy = run ? -34 : -52;
      oval(c, 46, hy, 20, 19, GOLD, .25, 3); oval(c, 59, hy + 10, 11, 9, '#f8dc86');
      poly(c, [[40, hy - 14], [30, hy - 34], [38, hy - 34], [50, hy - 16]], '#fff4d6'); poly(c, [[52, hy - 14], [66, hy - 30], [70, hy - 22], [59, hy - 10]], '#fff4d6');
      if (st) stroke(c, [[46, hy - 6], [54, hy + 2]], '#ffffff', 2); else disc(c, 50, hy - 3, 3.6, run || s.mode === 'aim' ? '#ff5d6c' : '#ffffff', 1.5);
      c.restore();
      if (st) {
        for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1; spark(c, x + d * 40 + Math.cos(an) * 24, gy - 92 + Math.sin(an) * 7, 5, '#ffe08a', 4); }
        textOut(c, '황소가 박았다! 지금이야!', x, gy - 118, blink(t, '#ffe08a', '#fff4c8', 9), 15);
      } else if (s.mode === 'morph') textOut(c, '황금 황소!', x, gy - 120, '#ffe08a', 15);
    },
  };
  // [ZG:bull] 끝

  // [ZG:goldrain] 시작
  // 황금 비 (다나에): 전조 뒤 황금 방울이 쏟아진다. 발판이 방울을 막으므로 발판 아래가 안전. 한 번도 맞지 않으면 피뢰탑 충전.
  const RAIN = { tele: 1.2, dur: 4.2, every: .3, gap: 58, sp: 520, dmg: 1 };
  GIM.goldrain = {
    name: '황금 비', tip: '발판 아래로 들어가면 방울이 막혀요. 끝까지 안 맞으면 피뢰탑이 충전돼요', stages: [1],
    start(b, s) { s.drops = []; s.next = RAIN.tele; s.row = 0; s.clean = true; },
    update(b, s, dt) {
      const p = World.player, a = b.arena, gy = b.gy;
      if (s.t >= s.next && s.t < RAIN.tele + RAIN.dur) {
        s.next += RAIN.every; s.row++;
        for (let x = a.x0 + 14 + (s.row % 2) * RAIN.gap / 2; x < a.x1 - 6; x += RAIN.gap) s.drops.push({ x: x + rand(-9, 9), y: -30 - rand(0, 40) });
      }
      for (const d of s.drops) {
        const y0 = d.y; d.y += RAIN.sp * dt;
        const roof = World.oneway.find(o => d.x >= o.x && d.x <= o.x + o.w && y0 + 8 <= o.y && d.y + 8 >= o.y);
        if (roof || d.y >= gy - 6) { d.gone = true; if (Math.random() < .25) puff(d.x, roof ? roof.y : gy - 3, 3, GOLD, 120, 300); continue; }
        if (p && overlap({ x: d.x - 5, y: Math.min(y0, d.y) - 8, w: 10, h: d.y - y0 + 16 }, p) && p.damage(RAIN.dmg, { cx: d.x })) { d.gone = true; s.clean = false; }
      }
      s.drops = s.drops.filter(d => !d.gone);
      if (s.t < RAIN.tele + RAIN.dur || s.drops.length) return false;
      if (s.clean && p) { UI.bubble(p, '한 방울도 안 맞았어!', 1.3); chargeTower(b, p.cx); }
      return true;
    },
    draw(b, s, c, t) {
      const gy = b.gy, tele = s.t < RAIN.tele;
      for (const o of World.oneway) {
        zone(c, o.x, o.y + o.h, o.w, gy - o.y - o.h, '109,255,154', tele ? .22 + .2 * (Math.floor(t * 8) % 2) : .14);
        if (tele) textOut(c, '▲ 발판 아래!', o.x + o.w / 2, o.y + 62, '#d8ffe6', 14);
      }
      if (tele) for (let x = b.arena.x0 + 40; x < b.arena.x1; x += 116) { if (!World.oneway.some(o => x > o.x - 6 && x < o.x + o.w + 6)) stroke(c, [[x, 24], [x, 90 + 40 * (s.t / RAIN.tele)]], '#ffe08a', 2, [6, 10]); }
      if (s.t < RAIN.tele + RAIN.dur) for (let x = World.cam.x - 20; x < World.cam.x + W + 40; x += 120) sprite(c, 'goldcloud', 140, 64, x + Math.sin(t + x) * 8, World.cam.y + 18, g => { oval(g, -30, 4, 34, 18, '#f4cf55'); oval(g, 30, 6, 34, 17, '#f4cf55'); oval(g, 0, -4, 40, 24, '#ffe08a'); });
      for (const d of s.drops) sprite(c, 'golddrop', 20, 28, d.x, d.y, g => { blob(g, k => { k.moveTo(0, -11); k.quadraticCurveTo(7, 0, 6, 4); k.arc(0, 4, 6, 0, Math.PI); k.quadraticCurveTo(-7, 0, 0, -11); k.closePath(); }, [-6, -11, 6, 10], '#ffd84a', 2); g.fillStyle = '#fff7cf'; g.beginPath(); g.arc(-2, 3, 2, 0, 6.3); g.fill(); });
    },
  };
  // [ZG:goldrain] 끝

  // [ZG:swan] 시작
  // 백조 변신 (레다): 백조가 활강하며 깃털 장막을 뿌린다(맞으면 1). 빛나는 깃털을 어떤 공격으로든 맞히면 변신이 풀리고 기절.
  const SWAN = { morph: 1.1, pass: 2.4, passes: 3, y: 330, gap: 118, vy: 165, shineVy: 105, shineY: 46, rest: 2, dmg: 1, stun: 2.5 };
  GIM.swan = {
    name: '백조 변신', tip: '하얀 깃털은 피하고, 빛나는 금빛 깃털을 A 나 S 로 맞히세요. 변신이 풀리고 기절해요', stages: [2],
    start(b, s) {
      const p = World.player, a = b.arena;
      s.n = 0; s.mt = 0; s.mode = 'morph'; s.dir = p.cx > (a.x0 + a.x1) / 2 ? 1 : -1; s.x = clamp(b.cx, p.cx - 480, p.cx + 480); s.y = b.gy - SWAN.y; s.fs = []; b.zHide = true; puff(b.cx, b.cy, 20, '#ffffff', 300);
    },
    update(b, s, dt) {
      const p = World.player, a = b.arena, gy = b.gy; s.mt += dt; b.invul = true;
      const newPass = () => {
        s.mode = 'fly'; s.mt = 0; s.x = s.dir > 0 ? a.x0 : a.x1; s.nextX = s.dir > 0 ? a.x0 + rand(40, 100) : a.x1 - rand(40, 100);
        s.shineAt = clamp(p.cx + rand(-160, 160), a.x0 + 120, a.x1 - 120); s.shone = false; sfx('blink');
      };
      if (s.mode === 'morph') { if (s.mt >= SWAN.morph) newPass(); }
      else if (s.mode === 'fly') {
        s.x += s.dir * (a.x1 - a.x0) / SWAN.pass * dt; s.y = gy - SWAN.y + Math.sin(s.mt * 5) * 14;
        while ((s.x - s.nextX) * s.dir >= 0 && s.nextX > a.x0 && s.nextX < a.x1) { s.fs.push({ x0: s.nextX, x: s.nextX, y: s.y + 20, t: 0, shine: false }); s.nextX += s.dir * SWAN.gap; }
        if (!s.shone && (s.x - s.shineAt) * s.dir >= 0) { s.shone = true; s.fs.push({ x0: s.shineAt, x: s.shineAt, y: s.y + 20, t: 0, shine: true }); }
        if (s.mt >= SWAN.pass) { s.n++; s.dir = -s.dir; if (s.n >= SWAN.passes) { s.mode = 'out'; s.mt = 0; } else newPass(); }
      }
      for (const f of s.fs) {
        f.t += dt;
        const floor = f.shine ? gy - SWAN.shineY : gy - 8;
        if (f.y < floor) { f.y = Math.min(floor, f.y + (f.shine ? SWAN.shineVy : SWAN.vy) * dt); f.x = f.x0 + Math.sin(f.t * 3 + f.x0) * 14; } else f.rest = (f.rest || 0) + dt;
        if (f.shine) {
          if (hits({ x: f.x - 18, y: f.y - 20, w: 36, h: 40 }, f)) {
            puff(f.x, f.y, 26, '#ffe08a', 360); sfx('open'); World.shake(6, .2);
            b.x = clamp(f.x, a.x0 + 60, a.x1 - 60) - b.w / 2; b.y = gy - b.h; b.zHide = false; b.invul = false; puff(b.cx, b.cy, 24, '#ffffff', 340);
            stun(b, SWAN.stun, '변신이 풀렸다! 지금이야!'); return true;
          }
          if (f.rest > SWAN.rest) f.gone = true;
        } else if (p && overlap({ x: f.x - 7, y: f.y - 11, w: 14, h: 22 }, p) && p.damage(SWAN.dmg, { cx: f.x })) f.gone = true;
        else if (f.rest > .15) f.gone = true;
      }
      s.fs = s.fs.filter(f => !f.gone);
      return s.mode === 'out' && !s.fs.length;
    },
    draw(b, s, c, t) {
      const gy = b.gy;
      for (const f of s.fs) {
        if (f.shine) {
          c.save(); c.globalAlpha = .3 + .2 * Math.sin(t * 9); c.fillStyle = '#ffe08a'; ell(c, f.x, f.y, 24, 28); c.fill(); c.restore();
          textOut(c, '이 깃털!', f.x, f.y - 32, blink(t, '#ffe08a', '#ffffff'), 13);
        }
        sprite(c, f.shine ? 'feather_g' : 'feather_w', 22, 38, f.x, f.y, g => { oval(g, 0, -2, 7, 14, f.shine ? '#ffd84a' : '#f8f4ea', 0, 2); g.strokeStyle = f.shine ? '#8d5e1f' : '#8a97b4'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -13); g.lineTo(0, 17); g.stroke(); }, Math.sin(f.t * 3 + f.x0) * .5);
      }
      if (s.mode === 'out') return;
      const k = s.mode === 'morph' ? clamp(s.mt / SWAN.morph, 0, 1) : 1, d = s.dir, flap = Math.sin(t * 11);
      if (s.mode === 'morph') { textOut(c, '백조 변신!', s.x, s.y - 66, '#ffffff', 15); zone(c, b.arena.x0, gy - 6, b.arena.x1 - b.arena.x0, 6, '255,255,255', .25 * k); }
      c.save(); c.translate(s.x, s.y); c.scale(d * (.5 + .5 * k), .5 + .5 * k); c.globalAlpha = .4 + .6 * k;
      poly(c, [[-6, -6], [-44, -30 - flap * 26], [-30, -6 - flap * 12], [-50, -2 - flap * 10], [-14, 8]], '#e6e9f2');
      oval(c, 0, 4, 30, 15, '#ffffff', 0, 3); poly(c, [[-26, 0], [-48, -8], [-28, 12]], '#ffffff');
      stroke(c, [[22, 0], [38, -6], [34, -22], [44, -30]], '#ffffff', 8); disc(c, 46, -31, 8, '#ffffff'); poly(c, [[52, -34], [66, -29], [52, -26]], '#f5a300'); disc(c, 48, -33, 1.8, '#14101a', 1);
      poly(c, [[2, -4], [-20, -40 - flap * 30], [0, -22 - flap * 18], [-8, -30 - flap * 20], [16, 2]], '#ffffff');
      poly(c, [[40, -38], [44, -46], [48, -39], [53, -45], [53, -36]], GOLD, 1.6);
      c.restore();
    },
  };
  // [ZG:swan] 끝

  // [ZG:jar] 시작
  // 판도라의 항아리: 그림자 예고 → 낙하 → fuse 초 안에 부수면 보상(회복 1, 체력이 가득이면 1단계 탑 충전 · 2단계 기절). 늦으면 번개 정령 3마리.
  const JAR = { tele: 1, fall: .4, fuse: 3.8, need: 3, dmg: 1, wisps: 3, wispWait: .9, wispSp: 95, wispLife: 5, w: 48, h: 62 };
  GIM.jar = {
    name: '판도라의 항아리', tip: '열리기 전에 A 3번 · S 1발로 부수면 보상! 늦으면 번개 정령이 나와요 (정령도 때려 없앨 수 있어요)', stages: [1, 2],
    start(b, s) {
      const p = World.player, a = b.arena;
      const side = p.cx < (a.x0 + a.x1) / 2 ? 1 : -1;
      s.x = clamp(p.cx + side * rand(150, 260), a.x0 + 90, a.x1 - 90); s.y = -60; s.mode = 'tele'; s.mt = 0; s.pw = 0; s.ws = []; s.flash = 0;
    },
    update(b, s, dt) {
      const p = World.player, gy = b.gy; s.mt += dt; s.flash = Math.max(0, s.flash - dt);
      const box = () => ({ x: s.x - JAR.w / 2, y: s.y - JAR.h, w: JAR.w, h: JAR.h });
      if (s.mode === 'tele') { if (s.mt >= JAR.tele) { s.mode = 'fall'; s.mt = 0; sfx('slash3'); } }
      else if (s.mode === 'fall') {
        s.y = lerp(-60, gy, Math.pow(clamp(s.mt / JAR.fall, 0, 1), 2));
        if (!s.hit && p && overlap(box(), p) && p.damage(JAR.dmg, { cx: s.x })) s.hit = true;
        if (s.mt >= JAR.fall) { s.mode = 'fuse'; s.mt = 0; s.y = gy; World.shake(5, .2); sfx('boom'); puff(s.x, gy - 6, 10, '#d9c08a', 220, 500); }
      } else if (s.mode === 'fuse') {
        const pw = hits(box(), s);
        if (pw) { s.pw += pw; s.flash = .15; sfx('hit'); puff(s.x, s.y - 30, 5, '#e8b070', 200); }
        if (s.pw >= JAR.need) {
          s.mode = 'broken'; s.mt = 0; sfx('open'); World.shake(5, .2); puff(s.x, s.y - 30, 24, '#e8b070', 360, 600); puff(s.x, s.y - 30, 14, '#6dff9a', 240);
          if (p && p.hp < p.maxHp) { p.heal(1); UI.bubble(p, '희망이 남아 있었어! (회복 1)', 1.5); }
          else if (!b.phase2) { chargeTower(b, s.x); if (p) UI.bubble(p, '탑이 충전됐어!', 1.3); }
          else { stun(b, 1.8, '항아리의 희망! 지금이야!'); return true; }
        } else if (s.mt >= JAR.fuse) {
          s.mode = 'open'; s.mt = 0; zap(true); sfx('alarm'); puff(s.x, gy - 60, 20, '#b58cff', 300);
          for (let i = 0; i < JAR.wisps; i++) s.ws.push({ x: s.x + (i - 1) * 56, y: gy - 100 - (i === 1 ? 40 : 0), t: 0 });
        }
      } else if (s.mode === 'broken') return s.mt >= .5;
      else {
        for (const w of s.ws) {
          w.t += dt;
          if (w.t >= JAR.wispWait && p) { const dx = p.cx - w.x, dy = p.cy - w.y, d = Math.hypot(dx, dy) || 1; w.x += dx / d * JAR.wispSp * dt; w.y += dy / d * JAR.wispSp * dt; }
          const wb = { x: w.x - 13, y: w.y - 13, w: 26, h: 26 };
          if (hits(wb, w)) { w.gone = true; puff(w.x, w.y, 10, '#b58cff', 260); }
          else if (w.t >= JAR.wispWait && p && overlap(wb, p) && p.damage(JAR.dmg, { cx: w.x })) w.gone = true;
          if (w.t >= JAR.wispLife) { w.gone = true; puff(w.x, w.y, 6, '#b58cff', 120); }
        }
        s.ws = s.ws.filter(w => !w.gone);
        return !s.ws.length;
      }
      return false;
    },
    draw(b, s, c, t) {
      const gy = b.gy;
      if (s.mode === 'tele') {
        const k = s.mt / JAR.tele;
        c.save(); c.fillStyle = `rgba(255,70,80,${.2 + .35 * k})`; ell(c, s.x, gy - 2, 18 + 14 * k, 7); c.fill(); c.restore();
        stroke(c, [[s.x, World.cam.y], [s.x, gy - 12]], '#ffb4b4', 2, [10, 10]); textOut(c, '항아리!', s.x, gy - 100, '#ffe08a', 14);
      }
      if (s.mode === 'fall' || s.mode === 'fuse') {
        const k = s.mode === 'fuse' ? s.mt / JAR.fuse : 0, j = s.mode === 'fuse' ? Math.sin(t * (20 + 30 * k)) * k * 4 : 0;
        sprite(c, 'jar', 66, 80, s.x + j, s.y - 34, g => {
          oval(g, 0, 8, 24, 26, '#c0683c', 0, 3); poly(g, [[-11, -14], [11, -14], [9, -26], [-9, -26]], '#c0683c'); poly(g, [[-14, 30], [14, 30], [10, 36], [-10, 36]], '#8d4a2a');
          stroke(g, [[-11, -22], [-27, -14], [-21, 0]], '#c0683c', 4); stroke(g, [[11, -22], [27, -14], [21, 0]], '#c0683c', 4);
          g.fillStyle = '#2b1a14'; g.fillRect(-22, 2, 44, 8); g.strokeStyle = '#eab72e'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(-20 + i * 5, i % 2 ? 4 : 8); g.stroke();
        });
        oval(c, s.x + j, s.y - 63 - k * 5 * (Math.floor(t * 12) % 2), 13, 5, s.flash > 0 ? '#ffffff' : GOLD);
        if (s.mode === 'fuse') {
          arcMeter(c, s.x, s.y - 92, 13, 1 - k, k > .6 ? blink(t, '#ff6a74', '#ffd0d0', 10) : '#ffe08a');
          textOut(c, `부숴! ${Math.min(JAR.need, s.pw)}/${JAR.need}`, s.x, s.y - 112, '#fff4c8', 13);
        }
      }
      for (const w of s.ws) {
        const warm = w.t < JAR.wispWait;
        c.save(); c.globalAlpha = warm ? .45 + .3 * (Math.floor(t * 10) % 2) : 1;
        disc(c, w.x, w.y, 12, '#b58cff'); disc(c, w.x - 4, w.y - 2, 2.4, '#14101a', 1); disc(c, w.x + 4, w.y - 2, 2.4, '#14101a', 1);
        drawBolt(c, w.x - 4, w.y - 10, w.x + 5, w.y - 24 - Math.sin(t * 12 + w.x) * 4, 2, '#e6d6ff', 3, 5);
        c.restore();
      }
    },
  };
  // [ZG:jar] 끝

  // [ZG:scales] 시작
  // 운명의 저울: 흔들리던 저울이 멈추면 올라간(가벼운) 쪽 접시에 선다. 맞으면 에너지 -2, 틀린 접시는 심판 번개 2, 어느 접시도 아니면 1.
  const SCALE = { sway: 1.3, think: 3.5, off: 320, hw: 115, reward: 2, wrong: 2, none: 1 };
  GIM.scales = {
    name: '운명의 저울', tip: '저울이 멈추면 위로 올라간(가벼운) 쪽 접시로 가세요. 맞으면 에너지 -2, 틀리면 심판 번개', stages: [3],
    start(b, s) { s.mode = 'sway'; s.mt = 0; s.light = Math.random() < .5 ? -1 : 1; s.res = ''; },
    update(b, s, dt) {
      const p = World.player, mid = (b.arena.x0 + b.arena.x1) / 2; s.mt += dt;
      if (s.mode === 'sway') { if (s.mt >= SCALE.sway) { s.mode = 'think'; s.mt = 0; sfx('warn'); } }
      else if (s.mode === 'think') {
        if (s.mt < SCALE.think) return false;
        const at = side => Math.abs(p.cx - (mid + side * SCALE.off)) <= SCALE.hw;
        s.mode = 'judge'; s.mt = 0; bolt(b, mid - s.light * SCALE.off); zap(true);
        if (at(s.light)) { s.res = 'ok'; UI.bubble(p, '맞았어!', 1.1); energy(b, SCALE.reward); }
        else { s.res = 'no'; bolt(b, p.cx, p.feet); p.damage(at(-s.light) ? SCALE.wrong : SCALE.none, { cx: p.cx }); }
      } else return s.mt >= .6;
      return false;
    },
    draw(b, s, c, t) {
      const gy = b.gy, mid = (b.arena.x0 + b.arena.x1) / 2, sway = s.mode === 'sway';
      const tilt = sway ? Math.sin(s.mt * 9) * .2 : s.light * -.2;
      // 하늘의 저울 (화면 가운데에 고정: 어디서 봐도 읽을 수 있게). 올라간 쪽 = 깃털, 내려간 쪽 = 바위
      const hx = World.cam.x + W / 2, hy = World.cam.y + 178, L = 120;
      stroke(c, [[hx, hy - 24], [hx, hy + 54]], BRASS, 6);
      const ends = [-1, 1].map(side => [hx + side * L, hy + Math.sin(tilt * side) * L]);
      stroke(c, ends, GOLD, 7); disc(c, hx, hy, 9, GOLD);
      ends.forEach(([ex, ey], i) => {
        const side = i ? 1 : -1, light = !sway && side === s.light;
        stroke(c, [[ex - 24, ey + 36], [ex, ey], [ex + 24, ey + 36]], BRASS, 2);
        oval(c, ex, ey + 38, 30, 8, GOLD);
        if (!sway) { if (light) oval(c, ex, ey + 25, 5, 12, '#f8f4ea', .6); else poly(c, [[ex - 16, ey + 34], [ex - 10, ey + 12], [ex + 6, ey + 8], [ex + 17, ey + 34]], '#8a8f9c'); }
      });
      textOut(c, sway ? '운명의 저울…' : '가벼운(올라간) 쪽에 서라!', hx, hy - 38, blink(t, '#ffe08a', '#fff4c8', 6), 17);
      if (s.mode === 'think') arcMeter(c, hx, hy + 84, 15, 1 - s.mt / SCALE.think, '#ffe08a');
      for (const side of [-1, 1]) {
        const x = mid + side * SCALE.off, win = s.mode === 'judge' && side === s.light;
        zone(c, x - SCALE.hw, gy - 150, SCALE.hw * 2, 150, win ? '109,255,154' : '255,224,138', win ? .3 : .12);
        oval(c, x, gy - 3, SCALE.hw, 8, GOLD);
        textOut(c, side < 0 ? '◀ 왼쪽 접시' : '오른쪽 접시 ▶', x, gy - 162, '#fff4c8', 13);
      }
    },
  };
  // [ZG:scales] 끝

  // [ZG:mirage] 시작
  // 번개 분신: 세 분신 중 그림자와 푸른 불꽃이 있는 하나만 진짜. 진짜를 맞히면 2단계 기절 / 3단계 에너지 -2, 가짜를 때리면 방전 반격.
  const MIRAGE = { tele: 1, live: 6, off: 430, stun: 2.2, reward: 2, r: 130 };
  GIM.mirage = {
    name: '번개 분신', tip: '그림자와 푸른 불꽃이 있는 것이 진짜예요. 진짜를 때리면 큰 기회, 가짜를 때리면 방전해요', stages: [2, 3],
    start(b, s) {
      const mid = (b.arena.x0 + b.arena.x1) / 2, real = Math.floor(rand(0, 3));
      s.figs = [-1, 0, 1].map((k, i) => ({ x: mid + k * MIRAGE.off + rand(-40, 40), real: i === real }));
      s.mode = 'tele'; s.mt = 0; s.mines = []; b.zHide = true; b.hittable = false; sfx('blink'); puff(b.cx, b.cy, 24, BOLT, 320);
    },
    update(b, s, dt) {
      const a = b.arena, gy = b.gy, real = s.figs.find(f => f.real); s.mt += dt; b.invul = true;
      mineTick(s.mines, dt);
      const home = () => { if (b.phase3) { b.fx = real.x; b.fy = gy - 220; b.syncFly(); } else { b.x = clamp(real.x - b.w / 2, a.x0, a.x1 - b.w); b.y = gy - b.h; } };
      if (s.mode === 'tele') { if (s.mt >= MIRAGE.tele) { s.mode = 'live'; s.mt = 0; sfx('blink'); } return false; }
      if (s.mode === 'over') return s.mines.every(m => m.t >= m.tele + .25);
      for (const f of s.figs) {
        if (f.gone || !hits({ x: f.x - 22, y: gy - 92, w: 44, h: 92 }, f, 'mirage')) continue;
        if (f.real) {
          home(); b.zHide = false; b.hittable = true; sfx('confirm'); World.shake(7, .25); puff(real.x, gy - 50, 26, '#ffe08a', 360);
          if (b.phase3) energy(b, MIRAGE.reward); else { b.invul = false; stun(b, MIRAGE.stun, '진짜를 찾았다! 지금이야!'); }
          return true;
        }
        f.gone = true; s.mines.push(mine(f.x, gy - 46, MIRAGE.r)); sfx('warn'); UI.bubble(World.player, '가짜야! 물러서!', 1);
      }
      if (s.mt >= MIRAGE.live) { home(); s.mode = 'over'; puff(real.x, gy - 50, 16, BOLT, 260); b.zHide = false; b.hittable = true; }
      return false;
    },
    draw(b, s, c, t) {
      const gy = b.gy, k = s.mode === 'tele' ? s.mt / MIRAGE.tele : 1;
      mineDraw(c, s.mines, t);
      if (s.mode === 'over') return;
      for (const f of s.figs) {
        if (f.gone) continue;
        const face = World.player.cx > f.x ? 1 : -1;
        if (f.real) { c.save(); c.fillStyle = 'rgba(20,16,26,.75)'; ell(c, f.x, gy, 46, 10); c.fill(); c.strokeStyle = '#2f8cff'; c.lineWidth = 3; ell(c, f.x, gy, 52, 12); c.stroke(); c.restore(); }
        if (cup) boilT(t, 2100);
        drawArgean(c, f.x, gy, face, { t, cast: true, form: b.phase3 ? 1 : 0, wings: b.phase3 ? 1 : 0, alpha: .4 + .6 * k });
        for (let i = 0; i < 3; i++) {
          const an = t * 3 + i * 2.1, x = f.x + Math.cos(an) * 38, y = gy - 46 + Math.sin(an * 1.7) * 34, col = f.real ? '#2f8cff' : '#ff4fc3';
          if (cup) spark(c, x, y, 10, col, 4); else disc(c, x, y, 6, col);
        }
      }
      textOut(c, s.mode === 'tele' ? '분신!' : '진짜를 찾아라 (그림자 · 푸른 불꽃)', (b.arena.x0 + b.arena.x1) / 2, gy - 140, blink(t, '#ffe08a', '#fff4c8', 6), 15);
      if (s.mode === 'live') arcMeter(c, (b.arena.x0 + b.arena.x1) / 2, gy - 170, 12, 1 - s.mt / MIRAGE.live, '#ffe08a');
    },
  };
  // [ZG:mirage] 끝

  // [ZG:gale] 시작
  // 폭풍: 바람이 프로메를 먼 쪽 벽(감전)으로 민다. 거슬러 걷거나 황동 말뚝 · 피뢰탑 뒤(바람 아래쪽)에서 ↓ 로 웅크린다. 활공하면 두 배로 밀린다.
  // (뒤에 서 있기만 하면 안전하게 하면 밀려 가다 저절로 숨게 되어, 웅크리기를 조건으로 둔다)
  const GALE = { tele: 1.1, dur: 4.8, push: 230, glide: 420, wall: 140, lee: 90, posts: 340, dmg: 1 };
  GIM.gale = {
    name: '폭풍', tip: '바람 끝의 벽은 감전돼요. 거슬러 걷거나, 말뚝·탑 뒤에서 ↓ 로 웅크려 버티세요 (활공하면 더 밀려요)', stages: [1, 2],
    start(b, s) {
      // 바람 끝 벽: 가까운 쪽 (단, 300px 안이면 전조 동안 벗어나기 어려우니 반대쪽)
      const mid = (b.arena.x0 + b.arena.x1) / 2, dl = World.player.cx - b.arena.x0, dr = b.arena.x1 - World.player.cx; s.dir = dr < dl ? (dr > 300 ? 1 : -1) : (dl > 300 ? -1 : 1); s.posts = [mid - GALE.posts, mid + GALE.posts]; sfx('wind'); },
    lee(b, s, p) { return p.feet > b.gy - 110 && s.posts.concat(b.towers.map(t => t.x)).some(q => { const d = (p.cx - q) * s.dir; return d > 0 && d < GALE.lee; }); },
    update(b, s, dt) {
      const p = World.player, a = b.arena;
      if (s.t < GALE.tele) return false;
      if (!s.blow) { s.blow = true; sfx('wind'); World.shake(3, .3); }
      s.safe = p.crouch && this.lee(b, s, p);
      if (!s.safe && p.dashT <= 0 && !p.climb) p.x = clamp(p.x + s.dir * (p.glide ? GALE.glide : GALE.push) * dt, a.x0, a.x1 - p.w);
      const edge = s.dir > 0 ? a.x1 : a.x0;
      if (s.dir > 0 ? p.x + p.w > a.x1 - GALE.wall : p.x < a.x0 + GALE.wall) { if (p.damage(GALE.dmg, { cx: edge })) { zap(false); puff(p.cx, p.cy, 10, BOLT, 240); } }
      return s.t >= GALE.tele + GALE.dur;
    },
    draw(b, s, c, t) {
      const gy = b.gy, a = b.arena, tele = s.t < GALE.tele, d = s.dir;
      const wx = d > 0 ? a.x1 - GALE.wall : a.x0;
      zone(c, wx, gy - 260, GALE.wall, 260, '255,80,90', tele ? .15 + .2 * (Math.floor(t * 8) % 2) : .22);
      if (!tele) for (let i = 0; i < 3; i++) drawBolt(c, wx + GALE.wall * (i + .5) / 3, gy - 260, wx + GALE.wall * (i + .5) / 3, gy, 2.5, BOLT, 9, 12);
      for (const q of s.posts) {
        sprite(c, 'galepost', 40, 120, q, gy - 56, g => { poly(g, [[-9, 56], [-9, -40], [0, -54], [9, -40], [9, 56]], BRASS, 3); g.fillStyle = BRASS_D; for (const y of [-30, 0, 30]) g.fillRect(-9, y, 18, 6); });
        zone(c, d > 0 ? q : q - GALE.lee, gy - 100, GALE.lee, 100, '109,255,154', .14);
      }
      if (tele) for (const tw of b.towers) zone(c, d > 0 ? tw.x : tw.x - GALE.lee, gy - 100, GALE.lee, 100, '109,255,154', .14);
      const x0 = World.cam.x;
      for (let i = 0; i < (tele ? 8 : 22); i++) {
        const y = 60 + (i * 97) % (gy - 90), x = x0 + (((i * 173 + d * s.t * (tele ? 240 : 780)) % (W + 120)) + W + 120) % (W + 120) - 60;
        c.save(); c.globalAlpha = tele ? .5 : .7; stroke(c, [[x, y], [x + d * 22, y - 3], [x + d * 46, y]], '#eaf6ff', 1.6); c.restore();
      }
      textOut(c, tele ? (d > 0 ? '폭풍! ▶▶▶' : '◀◀◀ 폭풍!') : (s.safe ? '바람막이!' : this.lee(b, s, World.player) ? '↓ 웅크려!' : ''), World.player.cx, World.player.y - 24, s.safe ? '#d8ffe6' : '#ffffff', 15);
    },
  };
  // [ZG:gale] 끝

  // [ZG:seals] 시작
  // 네 원소 봉인: 석판 넷이 차례로 빛난 순서대로 친다. 성공하면 옥좌가 흔들려 바로 내려오고, 틀리면 그 석판이 방전한다.
  const SEALS = { xs: [340, 530, 1070, 1260], lead: .8, step: .6, limit: 8, r: 130, names: ['불', '물', '바람', '땅'], cols: ['#ff6a5a', '#4fb0ff', '#6dffb0', '#f5a300'] };
  GIM.seals = {
    name: '네 원소 봉인', tip: '석판이 빛난 순서를 기억해 차례로 치세요 (A · S). 성공하면 왕좌가 바로 내려와요', stages: [1],
    start(b, s) {
      s.order = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(rand(0, i + 1)); [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; }
      s.mode = 'show'; s.mt = 0; s.i = 0; s.mines = [];
    },
    update(b, s, dt) {
      const gy = b.gy; s.mt += dt; mineTick(s.mines, dt);
      if (s.mode === 'show') { if (s.mt >= SEALS.lead + SEALS.step * 4 + .3) { s.mode = 'input'; s.mt = 0; sfx('ready'); } }
      else if (s.mode === 'input') {
        for (let k = 0; k < 4 && s.mode === 'input'; k++) {
          const x = SEALS.xs[k], done = s.order.indexOf(k) < s.i;
          if (!hits({ x: x - 22, y: gy - 80, w: 44, h: 80 }, SEALS.names[k] + s.i, 'seal') || done) continue;
          if (k === s.order[s.i]) {
            s.i++; sfx('confirm'); puff(x, gy - 50, 14, SEALS.cols[k], 280);
            if (s.i >= 4) { s.mode = 'done'; s.mt = 0; b.towerWin = true; zap(true); sfx('boom'); World.shake(10, .5); UI.flash('#d8ecff', .3); UI.bubble(b, '…옥좌가?!', 1.4); }
          } else { s.mode = 'fail'; s.mt = 0; s.mines.push(mine(x, gy - 40, SEALS.r)); sfx('warn'); UI.bubble(World.player, '순서가 틀렸어!', 1.1); }
        }
        if (s.mode === 'input' && s.mt >= SEALS.limit) return true;
      } else return s.mt >= 1.2;
      return false;
    },
    draw(b, s, c, t) {
      const gy = b.gy, show = s.mode === 'show' ? Math.floor((s.mt - SEALS.lead) / SEALS.step) : -1;
      for (let k = 0; k < 4; k++) {
        const x = SEALS.xs[k], rank = s.order.indexOf(k), lit = (show === rank && (s.mt - SEALS.lead) % SEALS.step < SEALS.step * .8) || rank < s.i;
        sprite(c, 'sealstone', 60, 92, x, gy - 42, g => { poly(g, [[-22, 42], [-20, -28], [0, -42], [20, -28], [22, 42]], '#8d93a8', 3); poly(g, [[-26, 42], [26, 42], [26, 34], [-26, 34]], '#6b7086'); });
        disc(c, x, gy - 48, 13, lit ? SEALS.cols[k] : '#4a4f66');
        textOut(c, SEALS.names[k], x, gy - 14, lit ? SEALS.cols[k] : '#d9dce6', 15);
        if (lit) { c.save(); c.globalAlpha = .3; c.fillStyle = SEALS.cols[k]; ell(c, x, gy - 48, 30, 30); c.fill(); c.restore(); }
        if (lit && s.mode === 'show') textOut(c, String(rank + 1), x, gy - 98, '#ffffff', 22);
      }
      mineDraw(c, s.mines, t);
      const msg = s.mode === 'show' ? '순서를 기억해!' : s.mode === 'input' ? `순서대로 치기 ${s.i}/4` : s.mode === 'done' ? '봉인 해제!' : '봉인 실패';
      textOut(c, msg, World.cam.x + W / 2, gy - 190, blink(t, '#ffe08a', '#fff4c8', 6), 17);
      if (s.mode === 'input') arcMeter(c, World.cam.x + W / 2, gy - 220, 13, 1 - s.mt / SEALS.limit, '#ffe08a');
    },
  };
  // [ZG:seals] 끝

  // [ZG:livefloor] 시작
  // 통전 바닥: 바닥 여섯 구획이 번갈아 통전한다. 황동으로 깜빡이는 구획이 안전. 발판 위와 공중도 안전.
  const FLOOR = { n: 6, tele: 1, live: .8, rounds: 4, dmg: 1 };
  GIM.livefloor = {
    name: '통전 바닥', tip: '파랗게 차오르는 구획은 곧 감전! 황동으로 깜빡이는 구획(또는 발판)으로 옮기세요', stages: [2],
    start(b, s) { s.par = Math.floor((World.player.cx - b.arena.x0) / ((b.arena.x1 - b.arena.x0) / FLOOR.n)) % 2; s.r = 0; s.mt = 0; s.hit = false; },
    update(b, s, dt) {
      const p = World.player, a = b.arena, gy = b.gy, w = (a.x1 - a.x0) / FLOOR.n; s.mt += dt;
      if (s.mt >= FLOOR.tele) {
        if (!s.on) { s.on = true; zap(false); World.shake(3, .12); }
        const i = clamp(Math.floor((p.cx - a.x0) / w), 0, FLOOR.n - 1);
        if (!s.hit && p.feet >= gy - 6 && i % 2 === s.par && p.damage(FLOOR.dmg, { cx: a.x0 + (i + .5) * w })) s.hit = true;
        if (s.mt >= FLOOR.tele + FLOOR.live) { s.r++; s.mt = 0; s.on = false; s.hit = false; s.par = 1 - s.par; if (s.r >= FLOOR.rounds) return true; sfx('warn'); }
      }
      return false;
    },
    draw(b, s, c, t) {
      const a = b.arena, gy = b.gy, w = (a.x1 - a.x0) / FLOOR.n;
      for (let i = 0; i < FLOOR.n; i++) {
        const x = a.x0 + i * w;
        if (i % 2 !== s.par) { zone(c, x + 3, gy - 12, w - 6, 16, '217,150,30', .75 + .25 * (Math.floor(t * 8) % 2)); textOut(c, '안전', x + w / 2, gy - 22, '#ffe08a', 13); continue; }
        if (!s.on) {
          const k = clamp(s.mt / FLOOR.tele, 0, 1);
          zone(c, x + 3, gy - 12, w - 6, 16, '47,90,220', .5 + .4 * k);
          c.save(); c.fillStyle = `rgba(47,90,220,${.42 * k})`; c.fillRect(x + 3, gy - 12 - 48 * k, w - 6, 48 * k); c.restore();
          textOut(c, '▲ 위험', x + w / 2, gy - 66, '#ff9aa4', 15);
        } else {
          zone(c, x + 3, gy - 26, w - 6, 30, '47,90,220', .65);
          for (let j = 0; j < 4; j++) drawBolt(c, x + 6 + j * (w - 12) / 4, gy - 4, x + 6 + (j + 1) * (w - 12) / 4, gy - 4, 3, BOLT, 6, 14);
        }
      }
    },
  };
  // [ZG:livefloor] 끝

  // [ZG:eaglehunt] 시작
  // 독수리 격추 (상시 규칙): 번개 독수리를 맞혀 떨어뜨리면 에너지 -1. down 초 뒤 부활.
  const HUNT = { need: 2, down: 7 };
  GIM.eaglehunt = {
    name: '독수리 격추', tip: '번개 독수리를 S 한 발(또는 두 번 타격)로 떨어뜨리면 에너지 -1. 잠시 뒤 부활해요', stages: [3], passive: true,
    update(b, dt) {
      if (!b.eagles.length) return;
      if (b.state === 'fly') say(b, 'eaglehunt');
      for (const e of b.eagles) {
        if (e.state === 'zgdown') {
          e.zgT += dt; e.zgVy = Math.min(900, e.zgVy + 1600 * dt); e.y = Math.min(b.gy - 18, e.y + e.zgVy * dt);
          if (e.zgT >= HUNT.down) { e.state = 'enter'; e.t = 0; e.a = 0; e.y = -90; e.zT = EZAP.cd; e.zgPw = 0; }
          continue;
        }
        if (e.state === 'away' || e.state === 'enter') { e.zgPw = 0; continue; }
        const pw = hits({ x: e.x - 28, y: e.y - 18, w: 56, h: 36 }, e);
        if (!pw) continue;
        e.zgPw = (e.zgPw || 0) + pw; sfx('hit'); puff(e.x, e.y, 8, BOLT, 220);
        if (e.zgPw >= HUNT.need) { e.state = 'zgdown'; e.zgT = 0; e.zgVy = -180; e.charge = 0; e.burst = 0; e.hit = false; World.shake(4, .15); puff(e.x, e.y, 18, '#ffe08a', 320); energy(b, 1); }
      }
    },
    draw(b, s, c, t) {
      for (const e of b.eagles) {
        if (e.state !== 'zgdown') continue;
        for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1; if (cup) spark(c, e.x + Math.cos(an) * 20, e.y - 24 + Math.sin(an) * 6, 4.5, '#ffe08a', 4); else disc(c, e.x + Math.cos(an) * 20, e.y - 24 + Math.sin(an) * 6, 3, '#ffe08a'); }
        textOut(c, '격추!', e.x, e.y - 38, '#ffe08a', 13);
      }
    },
  };
  // [ZG:eaglehunt] 끝

  // [ZG:stakes] 시작
  // 전도 말뚝 (상시 규칙): 빗나간 번개창이 바닥에 life 초 남는다. 뒤에 서면 다음 창을 한 번 막아 준다.
  const STAKE = { life: 3, h: 100, max: 3 };
  GIM.stakes = {
    name: '전도 말뚝', tip: '바닥에 꽂힌 번개창 뒤에 서면 다음 창을 한 번 막아 줘요', stages: [3], passive: true,
    update(b, dt, s) {
      const gy = b.gy, list = s.p.stakes || (s.p.stakes = []);
      for (const k of list) k.t += dt;
      for (const z of b.zb) {
        if (z.state === 'burst' && !z.zgSeen) {
          z.zgSeen = true;
          if (z.hit || z.refl || z.zgBlocked || z.cy + Math.sin(z.ang) * z.len / 2 < gy - 4) continue;
          list.push({ x: clamp(z.cx + Math.cos(z.ang) * z.len / 2, b.arena.x0 + 20, b.arena.x1 - 20), t: 0, lean: clamp(-Math.cos(z.ang) * 24, -22, 22) });
          if (list.length > STAKE.max) list.shift();
          say(b, 'stakes');
        } else if (z.state === 'fly' && !z.refl) {
          const k = list.find(k => !k.used && k.t > .1 && zHit({ x: z.cx, y: z.cy, len: z.len, ang: z.ang }, { x: k.x - 10, y: gy - STAKE.h, w: 20, h: STAKE.h }));
          if (k) { k.used = true; z.zgBlocked = true; z.state = 'burst'; z.t = 0; zap(false); sfx('confirm'); puff(k.x, gy - 60, 16, '#ffe08a', 320); }
        }
      }
      s.p.stakes = list.filter(k => !k.used && k.t < STAKE.life);
    },
    draw(b, s, c, t) {
      for (const k of s.p.stakes || []) {
        const gy = b.gy, x = k.x, l = k.lean;
        c.save(); if (k.t > STAKE.life - .7) c.globalAlpha = Math.floor(t * 12) % 2 ? .35 : .9;
        poly(c, [[x - 3, gy], [x + l * .3 - 9, gy - 38], [x + l * .3 - 1, gy - 36], [x + l * .6 - 8, gy - 68], [x + l - 1, gy - STAKE.h], [x + l * .6 + 6, gy - 70], [x + l * .6 - 1, gy - 68], [x + l * .3 + 9, gy - 36], [x + l * .3 + 1, gy - 34], [x + 4, gy]], '#9fd0ff');
        oval(c, x, gy - 1, 14, 4, BRASS);
        c.restore();
      }
    },
  };
  // [ZG:stakes] 끝

  // ===== 연결: 스케줄러 + 보스 훅 =====
  // 새 공격을 시작할 수 있는 순간인가 (기존 위험 · 방패 · 딜 창 · 마지막 심판과 겹치지 않게)
  function ready(b) {
    const p = World.player, st = stageOf(b);
    if (!b.active || b.down || !p || p.downed || b.ringPending != null || b.ring2 || !b.hazardsIdle()) return false;
    if (st === 1) return b.state === 'p1wait' && !b.towerWin;
    if (st === 2) return b.state === 'gap' && !b.aegis.on && !b.thrust && b.hp > b.maxHp * .3;
    return b.state === 'fly' && !b.zb.length && b.eagles.every(e => ['orbit', 'enter', 'rise', 'zgdown'].includes(e.state) && e.charge <= 0 && e.burst <= 0);
  }
  function restore(b) {
    b.zHide = false; b.hittable = true; b.cast = false;
    if (b.phase2 && b.w !== 36) { const cx = b.cx; b.w = 36; b.h = 88; b.x = cx - 18; b.y = b.gy - 88; }
  }
  function begin(b, id) {
    const s = stateOf(b);
    s.cur = { id, t: 0 }; s.uses[id] = (s.uses[id] || 0) + 1;
    b.setState('zg'); b.cast = true; b.walk = false; b.spear = undefined; b.glow = false; b.thrust = null; b.facePlayer();
    say(b, id); sfx('warn'); hum();
    GIM[id].start(b, s.cur);
  }
  // 정상 종료: 원래 흐름으로 돌아간다. 1단계 기믹은 공격 1회로 세어 하강창이 밀리지 않게 한다
  function finish(b) {
    const s = stateOf(b); if (!s.cur) return;
    s.cur = null; s.cd = review ? SCHED.reviewCd : rand(SCHED.min, SCHED.max); restore(b);
    if (b.state !== 'zg') return;
    if (b.phase3) { b.wp = null; b.holdT = 0; b.fireT = 1; b.setState('fly'); }
    else if (b.phase2) b.toGap();
    else if (b.towerWin) { b.towerWin = false; b.atkCount = 0; b.setState('descend'); }
    else b.setState(++b.atkCount % 2 === 0 ? 'descend' : 'p1wait');
  }
  // 강제 종료 (페이즈 전환 · 각성 · 마지막 심판 · 격파 · 전투 중단)
  function abort(b) {
    const s = b.zgc; if (!s) return;
    if (s.cur) restore(b);
    s.cur = null; s.p = {}; s.fx = []; s.cd = review ? SCHED.reviewFirst : SCHED.first;
    for (const e of b.eagles) if (e.state === 'zgdown') { e.state = 'away'; e.t = 0; }
  }
  P.zgTry = function () {
    const s = stateOf(this);
    if (s.cur || s.cd > 0) return false;
    const st = stageOf(this), pool = Object.keys(GIM).filter(id => ZG[id] && !GIM[id].passive && GIM[id].stages.includes(st));
    if (!pool.length) return false;
    if (st === 3) {
      if ((!this.finaleDone && this.hp <= this.maxHp * .12) || this.dodged >= this.need || (this.flyT || 0) > 20) return false;
      // 날아가는 번개창이 있으면 새로 던지지 않고 잠깐 기다린다
      if (this.zb.length) { this.fireT = .1; return true; }
    }
    if (!ready(this)) return false;
    const min = Math.min(...pool.map(id => s.uses[id] || 0)), cand = pool.filter(id => (s.uses[id] || 0) === min);
    begin(this, cand[Math.floor(rand(0, cand.length))]);
    return true;
  };
  function tick(b, dt) {
    const s = stateOf(b);
    for (const f of s.fx) f.t += dt;
    if (s.fx.length) s.fx = s.fx.filter(f => f.t < .3);
    if (!b.active || b.down) { if (s.cur) abort(b); return; }
    if (b.state === 'transition' || b.state === 'awaken') return;
    const st = stageOf(b);
    if (st !== s.stage) { s.stage = st; s.cd = review ? SCHED.reviewFirst : SCHED.first; }
    for (const id in GIM) if (GIM[id].passive && ZG[id] && GIM[id].stages.includes(st)) GIM[id].update(b, dt, s);
    const cur = s.cur;
    if (!cur) { s.cd = Math.max(0, s.cd - dt); return; }
    if (b.state !== 'zg') { abort(b); return; }
    cur.t += dt;
    if (cur.t > .6) b.cast = false;
    // 3단계: 기믹 중에도 지침 시간은 흐른다 (고갈 딜 창이 밀리지 않게)
    if (b.phase3) { b.fy += Math.sin(b.t * 3) * 14 * dt; b.syncFly(); b.flyT = (b.flyT || 0) + dt; }
    if (!b.zHide) b.facePlayer();
    // 기믹 중에는 아이기스를 펴지 않는다
    if (b.phase2) b.aegis.cd = Math.max(b.aegis.cd, 1.5);
    if (GIM[cur.id].update(b, cur, dt) || cur.t > SCHED.maxDur) finish(b);
  }
  const _update = P.update, _draw = P.draw, _idle = P.hazardsIdle;
  P.update = function (dt) { _update.call(this, dt); tick(this, dt); };
  P.hazardsIdle = function () { return _idle.call(this) && !(this.zgc && this.zgc.cur); };
  for (const name of ['die', 'startTransition', 'startAwaken', 'startFinale']) { const f = P[name]; P[name] = function (...args) { abort(this); return f.apply(this, args); }; }
  P.draw = function (c) {
    const s = this.zgc;
    if (!s || this.down) return _draw.call(this, c);
    const t = this.t;
    const layer = key => {
      for (const id in GIM) if (GIM[id].passive && ZG[id] && GIM[id][key]) { if (cup) boilT(t, 3000); GIM[id][key](this, s, c, t); }
      if (s.cur && GIM[s.cur.id][key]) { if (cup) boilT(t, 2000); GIM[s.cur.id][key](this, s.cur, c, t); }
    };
    layer('back'); _draw.call(this, c); layer('draw');
    for (const f of s.fx) { c.save(); c.globalAlpha = 1 - f.t / .3; drawBolt(c, f.x + 30, World.cam.y - 10, f.x, f.y, 5, BOLT, 12, 18); c.restore(); }
  };
  // 검토 모드 안내
  if (review) {
    const names = () => Object.keys(GIM).filter(id => ZG[id]).map(id => `${GIM[id].name}(${GIM[id].stages.join('·')}단계)`).join(', ');
    const _st = P.setState;
    P.setState = function (v) { if (v === 'p1wait' && !this.zgIntro) { this.zgIntro = true; UI.toast('기믹 검토 모드: ' + names(), 'Shift + H 로 보스 체력 50%(2단계), 한 번 더 25%(3단계)'); } _st.call(this, v); };
  }
  return { ZG, GIM, SCHED, CHAIN, BULL, RAIN, SWAN, JAR, SCALE, MIRAGE, GALE, SEALS, FLOOR, HUNT, STAKE, begin, finish, abort, hits, stateOf, off() { for (const k in ZG) ZG[k] = false; } };
})();

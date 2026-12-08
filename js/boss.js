'use strict';
// ===== 보스: 데미우르고스 헬테 (이도류 + 블링크 + 고속 대시) =====
// 스토리 모드(World.mode === 'battle')의 헬테는 기존 그대로이고,
// 보스 도전(World.mode === 'bossrush')에서만 헤르메스 모티프의 추가 기믹이 켜진다:
//   윙슈즈 대시 연쇄 · 카두케우스(수면/둔화 파동) · 환영 분신(트릭스터) · 도둑질(대시 훔치기) · 두루마리 예고 · 20% 이하 격앙
//   전령의 경주(깃발 3곳) · 두 뱀의 교차(초록 = 점프 / 보라 = 엎드리기)

// ----- 헤르메스 모티프 그리기 헬퍼 (보스 도전 전용 오버레이) -----
function heFeather(c, x, y, t, sz = 1) {
  c.save(); c.translate(x, y + Math.sin(t * 6) * 3); c.rotate(-.5 + Math.sin(t * 4) * .2); c.scale(sz, sz);
  c.shadowColor = '#e6fff0'; c.shadowBlur = 12; c.fillStyle = '#f4fff8'; c.strokeStyle = '#7dffa8'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(7, -2, 0, 12); c.quadraticCurveTo(-7, -2, 0, -12); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 12); c.stroke();
  c.restore();
}
// 날개 달린 모자(페타소스) + 날개 달린 신발
function drawHermesGear(c, x, feet, face, t, run) {
  c.save(); c.translate(x, feet); c.scale(face, 1);
  const flap = Math.sin(t * (run ? 22 : 9)) * (run ? .5 : .28);
  // 신발 날개 (발목)
  for (const fx of [-4, 8]) {
    c.save(); c.translate(fx, -6); c.rotate(-.7 - flap);
    c.fillStyle = '#f4fff8'; c.strokeStyle = '#2b6a41'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-8, -10, -20, -12); c.quadraticCurveTo(-12, -4, -14, 2); c.quadraticCurveTo(-6, 0, 0, 0); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-3, -2); c.lineTo(-14, -9); c.stroke();
    c.restore();
  }
  // 페타소스 (챙 넓은 모자 + 양옆 작은 날개)
  const hy = -72;
  c.fillStyle = '#2f6b4a'; c.strokeStyle = '#1d4430'; c.lineWidth = 1.5;
  c.beginPath(); c.ellipse(0, hy + 2, 21, 5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-11, hy); c.quadraticCurveTo(-11, hy - 14, 0, hy - 15); c.quadraticCurveTo(11, hy - 14, 11, hy); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#e9c46a'; c.fillRect(-11, hy - 4, 22, 3);
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 11, hy - 6); c.rotate(s * (-.5 + flap * .6)); c.scale(s, 1);
    c.fillStyle = '#f4fff8'; c.strokeStyle = '#7dffa8'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -10, 20, -6); c.quadraticCurveTo(12, -2, 14, 3); c.quadraticCurveTo(6, 1, 0, 0); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  c.restore();
}
// 카두케우스: 날개 달린 지팡이 + 뱀 두 마리가 휘감은 모양 (x,y = 지팡이 아래 끝)
function drawCaduceus(c, x, y, len, t, glow = 0) {
  c.save(); c.translate(x, y);
  if (glow > 0) { c.shadowColor = '#7dffa8'; c.shadowBlur = 10 + 16 * glow; }
  c.strokeStyle = '#e9c46a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
  c.strokeStyle = '#1d4430'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
  for (const ph of [0, Math.PI]) { // 두 마리 뱀
    c.strokeStyle = ph ? '#7dffa8' : '#2f6b4a'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i <= 24; i++) { const k = i / 24, yy = -k * (len - 14), xx = Math.sin(k * 11 + ph + t * 3) * 7 * (1 - k * .25); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.fillStyle = '#e9c46a'; c.beginPath(); c.arc(0, -len - 3, 5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f4fff8'; c.strokeStyle = '#7dffa8'; c.lineWidth = 1;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3, -len); c.quadraticCurveTo(s * 15, -len - 14, s * 26, -len - 6); c.quadraticCurveTo(s * 16, -len - 2, s * 4, -len + 2); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
// 두루마리(메시지) 아이콘
function drawScroll(c, x, y, ang, t) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = '#f6eed2'; c.strokeStyle = '#6b4f2a'; c.lineWidth = 1.5;
  c.fillRect(-14, -8, 28, 16); c.strokeRect(-14, -8, 28, 16);
  c.fillStyle = '#e9c46a'; c.fillRect(-16, -10, 5, 20); c.fillRect(11, -10, 5, 20); c.strokeRect(-16, -10, 5, 20); c.strokeRect(11, -10, 5, 20);
  c.fillStyle = '#d23a3a'; c.font = '900 12px sans-serif'; c.textAlign = 'center'; c.fillText('!', 0, 5);
  c.shadowColor = '#7dffa8'; c.shadowBlur = 12; c.strokeStyle = 'rgba(125,255,168,.8)'; c.strokeRect(-14, -8, 28, 16);
  c.restore();
}

// 카두케우스 파동: 뱀이 휘감긴 둔화 파동 (피해 1 + 1초 둔화, 연속 둔화는 막는다)
class HeSleepWave extends Entity {
  constructor(boss, x, y, dir, sp) { super(x - 20, y - 16, 40, 32); this.boss = boss; this.dir = dir; this.vx = dir * sp; this.life = 3.2; this.z = 6; }
  update(dt) {
    super.update(dt); this.x += this.vx * dt; this.life -= dt;
    const p = World.player;
    if (p && !this.dead && overlap(this, p)) {
      if (p.damage(1, this)) {
        const b = this.boss;
        if (!(b.slowCD > 0)) { p.stickyT = Math.max(p.stickyT || 0, 1.0); b.slowCD = 3.5; UI.bubble(p, '몸이 무겁다!', 1.1); }
        this.dead = true; Particles.burst(this.cx, this.cy, 10, { color: '#7dffa8', glow: true, max: 220 });
      }
    }
    const a = this.boss.arena;
    if (this.life <= 0 || this.x < a.x0 - 80 || this.x > a.x1 + 80) this.dead = true;
  }
  draw(c) {
    const t = this.t, cx = this.cx, cy = this.cy;
    c.save(); c.translate(cx, cy); c.scale(this.dir, 1);
    c.shadowColor = '#7dffa8'; c.shadowBlur = 18;
    // 어두운 외곽 + 밝은 파동
    c.fillStyle = 'rgba(14,50,30,.85)'; c.beginPath(); c.arc(0, 0, 24, -Math.PI / 2, Math.PI / 2); c.arc(-10, 0, 20, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
    c.fillStyle = 'rgba(160,255,190,.95)'; c.beginPath(); c.arc(0, 0, 19, -Math.PI / 2, Math.PI / 2); c.arc(-8, 0, 15, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
    // 휘감긴 뱀 두 줄
    c.shadowBlur = 0; c.lineWidth = 2.4;
    for (const ph of [0, Math.PI]) { c.strokeStyle = ph ? '#fff7c2' : '#1d4430'; c.beginPath(); for (let i = 0; i <= 14; i++) { const k = i / 14, yy = (k - .5) * 40, xx = Math.sin(k * 7 + ph + t * 14) * 7; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
    c.restore();
  }
}

// 하늘 베기 (엎드려 피하기): 지면 위 SKY_GAP 보다 높은 곳 전부를 가로지르는 칼바람 벽. 바닥 쪽 SKY_GAP 높이만 틈이다.
// 판정 = 그려진 띠(박스) 그대로. 틈(38) 이 엎드린 키(CROUCH_H=34) 보다 4px 크다. 피해는 칼바람(검기)과 같은 1.
const HE_SKY = { gap: 38, tele: .9, speed: 520, w: 40, dmg: 1 };
class HeSkyWave extends Entity {
  constructor(boss, cx, dir, gy, o = {}) {
    const top = o.top ?? -240, w = o.w ?? HE_SKY.w; // 기본: 화면 위쪽 끝 너머까지
    super(cx - w / 2, top, w, gy - HE_SKY.gap - top);
    this.boss = boss; this.dir = dir; this.vx = dir * HE_SKY.speed; this.hit = false; this.z = 6;
  }
  update(dt) {
    super.update(dt); this.x += this.vx * dt;
    const p = World.player;
    if (p && !this.hit && overlap(this, p) && p.damage(HE_SKY.dmg, this)) {
      this.hit = true; Particles.burst(p.cx, p.cy, 10, { color: '#7dffa8', glow: true, max: 220 });
    }
    if (Math.random() < .5) Particles.add({ x: this.cx - this.dir * 6, y: rand(Math.max(0, this.y), this.feet), vx: -this.dir * rand(40, 140), vy: rand(-20, 20), life: .3, size: 3, color: 'rgba(160,255,190,.8)' });
    const a = this.boss.arena;
    if (this.dir > 0 ? this.cx > a.x1 + 60 : this.cx < a.x0 - 60) this.dead = true;
  }
  draw(c) {
    const x = this.x, y = this.y, w = this.w, h = this.h, d = this.dir, t = this.t, by = y + h;
    c.fillStyle = 'rgba(29,107,69,.4)'; c.fillRect(x, y, w, h);              // 바깥 띠 (판정 박스 전체)
    c.fillStyle = 'rgba(125,255,168,.55)'; c.fillRect(x + 8, y, w - 16, h);   // 안쪽 띠
    c.fillStyle = 'rgba(244,255,248,.95)'; c.fillRect(x + w / 2 - 3, y, 6, h); // 중심선
    c.fillStyle = 'rgba(244,255,248,.9)'; c.fillRect(d > 0 ? x + w - 4 : x, y, 4, h); // 진행 방향 날
    c.fillStyle = 'rgba(230,255,240,.6)';
    for (let i = 0; i < 16; i++) { const yy = by - 14 - ((i * 53 + t * 700) % 640); c.fillRect(x + 2 + (i * 7) % 14, yy, w - 4 - (i * 7) % 14, 2); } // 베는 줄
    c.fillStyle = '#f4fff8'; c.fillRect(x, by - 3, w, 3); // 틈 위쪽 가장자리 = 판정 아랫변
  }
}

// 쌍검 연격: 예고(wind) 뒤 돌진 베기 2번. lock = 베기 직전 방향이 고정되는 시간, mid = 2타 전 짧은 예고
const HE_SLASH = { near: 220, wind: .72, lock: .26, speed: 1150, dur: .16, mid: .26, dmg: 2 };
const HE_DASH = { speed: 1900, max: 2900 };           // 고속 대시 (연쇄 대시도 max 를 넘지 않는다)
const HE_RUSH = { first: 5, multi: 4 };               // 블링크 연속 횟수: 50% 전환 직후 · 2페이즈 평상시
// 대시 후 칼바람: 낮은 것(바닥)은 점프, 높은 것(바닥 38px 위로 긴 칼날)은 엎드리기. 둘 다 대시 무적으로도 통과
const HE_WAVE = { first: .55, step: .6, speed: 520, top: 420, w: 28 };
// 전령의 경주: set = 깃발 점등 예고, pace = 플레이어가 가야 할 거리를 이 속도로 걸었을 때 + slack 초 뒤에 헬테가 도착
const HE_RACE = { heats: 3, set: .7, pace: 300, slack: .3, minT: 1.35, maxT: 4.5, run: 650, stun: 2.0, lose: .6, haste: 12 };
// 두 뱀의 교차: cross 거리 안에서 높이가 뒤바뀐다. 판정 = 그려진 상자 그대로
const HE_TWIN = { tele: .9, fast: 430, gap: .75, cross: 300, w: 36, top: 420 };

// 대시 후의 높은 칼바람: 하늘 베기와 같은 틈(38px)을 가진 좁은 칼날 → 활공 · 점프로는 못 넘고 엎드리거나 대시
class HeHighWave extends HeSkyWave {
  constructor(boss, cx, dir, gy) { super(boss, cx, dir, gy, { top: gy - HE_WAVE.top, w: HE_WAVE.w }); }
  draw(c) { drawHeHighBlade(c, this.x, this.y, this.w, this.h, this.dir, this.t); }
}

// 두 뱀의 교차 파동: 초록은 위에서 바닥으로 내려오고(점프), 보라는 바닥에서 위로 솟는다(엎드리기)
function heTwinBox(green, u, gy) {
  const s = u * u * (3 - 2 * u);
  if (green) return { y: lerp(gy - 100, gy - 40, s), h: 40 };
  const top = lerp(gy - 40, gy - HE_TWIN.top, s);
  return { y: top, h: lerp(gy, gy - HE_SKY.gap, s) - top };
}
class HeTwinWave extends Entity {
  constructor(boss, cx, dir, gy, green, speed) {
    const b = heTwinBox(green, 0, gy);
    super(cx - HE_TWIN.w / 2, b.y, HE_TWIN.w, b.h);
    this.boss = boss; this.dir = dir; this.gy = gy; this.green = green; this.vx = dir * speed; this.x0 = this.x; this.hit = false; this.z = 6;
  }
  update(dt) {
    super.update(dt); this.x += this.vx * dt;
    const b = heTwinBox(this.green, clamp(Math.abs(this.x - this.x0) / HE_TWIN.cross, 0, 1), this.gy);
    this.y = b.y; this.h = b.h;
    const p = World.player;
    if (p && !this.hit && overlap(this, p) && p.damage(1, this)) { this.hit = true; Particles.burst(p.cx, p.cy, 10, { color: this.green ? '#7dffa8' : '#c79bff', glow: true, max: 220 }); }
    const a = this.boss.arena;
    if (this.dir > 0 ? this.cx > a.x1 + 60 : this.cx < a.x0 - 60) this.dead = true;
  }
  draw(c) {
    const u = clamp(Math.abs(this.x - this.x0) / HE_TWIN.cross, 0, 1), s = u * u * (3 - 2 * u), hi = HE_TWIN_Y.hi, lo = HE_TWIN_Y.lo;
    drawHeTwinWave(c, this.x, this.y, this.w, this.h, this.dir, this.t, this.green, this.gy - (this.green ? lerp(hi, lo, s) : lerp(lo, hi, s)));
  }
}

// 귀환 쌍날 (연타 회피 뒤의 반격): 바닥 위 낮은 줄로 날아갔다가 돌아서 되돌아온다 → 갈 때 한 번, 올 때 한 번 점프 (대시 무적으로도 통과).
// tele = 예고(앞부분은 겨누는 방향을 따라가다 lock 초 전에 굳는다) · over = 플레이어를 지나쳐 돌아서는 거리 · 판정 = 그려진 상자(바닥에서 12~38px)
const HE_RET = { tele: .85, lock: .32, speed: 520, over: 170, pause: .22, w: 34, h: 26, y: 38, dmg: 1, rec: .9 };
class HeReturnBlade extends Entity {
  constructor(boss, cx, dir, gy, turnX) {
    super(cx - HE_RET.w / 2, gy - HE_RET.y, HE_RET.w, HE_RET.h);
    this.boss = boss; this.dir = dir; this.turnX = turnX; this.phase = 'out'; this.pt = 0; this.hit = false; this.z = 6;
  }
  update(dt) {
    super.update(dt);
    if (this.phase === 'out') {
      this.x += this.dir * HE_RET.speed * dt;
      if (this.dir > 0 ? this.cx >= this.turnX : this.cx <= this.turnX) { this.x = this.turnX - this.w / 2; this.phase = 'hold'; this.pt = 0; sfx('beep'); }
    } else if (this.phase === 'hold') {
      this.pt += dt;
      if (this.pt >= HE_RET.pause) { this.phase = 'back'; this.hit = false; }
    } else {
      this.x -= this.dir * HE_RET.speed * dt;
      const bx = this.boss.cx;
      if (this.dir > 0 ? this.cx <= bx : this.cx >= bx) { this.dead = true; Particles.burst(bx, this.cy, 8, { color: '#7dffa8', glow: true, max: 200 }); sfx('beep'); }
    }
    const p = World.player;
    if (p && !this.hit && !this.dead && overlap(this, p) && p.damage(HE_RET.dmg, this)) { this.hit = true; Particles.burst(p.cx, p.cy, 10, { color: '#7dffa8', glow: true, max: 220 }); }
  }
  draw(c) { drawHeReturnBlade(c, this.cx, this.cy, this.dir, this.t, this.phase === 'back'); }
}

// 대시 잔상: 색조를 입힌 그림을 자세별로 한 번만 만들어 두고 붙여 쓴다 (매 프레임 필터를 걸면 대시 중 수백 ms)
const HE_GHOSTS = new Map();
function heGhost(dash, swing) {
  const sw = swing === undefined ? undefined : Math.round(swing * 8) / 8, key = `${dash}|${sw}|${G.scale}`;
  let s = HE_GHOSTS.get(key);
  if (!s) {
    if (HE_GHOSTS.size > 24) HE_GHOSTS.clear(); // 창 크기를 계속 바꿔도 쌓이지 않게
    s = document.createElement('canvas'); s.width = Math.ceil(200 * G.scale); s.height = Math.ceil(170 * G.scale);
    const g = s.getContext('2d'); g.scale(G.scale, G.scale); g.translate(100, 130);
    drawFiltered(g, 'sepia(1) hue-rotate(70deg) saturate(3)', -100, -130, 200, 170, k => drawHelte(k, 0, 0, 1, { t: 0, dash, swing: sw }));
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(60,190,110,.5)'; g.fillRect(-100, -130, 200, 170); // 겹쳐 칠하던 때의 초록 기운
    HE_GHOSTS.set(key, s);
  }
  return s;
}

class Helte extends Enemy {
  constructor(x, feetY) {
    super(x - 17, feetY - 76, 34, 76, 100);
    this.title = '데미우르고스 헬테';
    this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
    this.z = 1; this.heavy = true;
    this.groundY = feetY;
    this.state = 'idle'; this.st = 0;
    this.history = []; this.after = []; this.afterT = 0;
    this.alpha = 1; this.swing = undefined; this.glow = false; this.dashing = false; this.running = false;
    this.hitDone = false; this.hitsOutside = 0; this.lowHpSaid = false;
    this.tele = null; // {type:'line'|'mark', ...}
    this.gapDur = .8;
    // 보스 도전 전용 기믹 (스토리 모드의 헬테는 그대로)
    this.hard = World.mode === 'bossrush';
    this.enrage = false; this.slowCD = 0; this.stealCD = 6; this.stealT = 0; this.stole = false;
    this.figs = []; this.scrollFrom = null; this.legs = 3; this.legN = 0; this.side = 1;
    this.skyCD = 12; this.skySaid = false; this.sky = null; this.skyDir = 1; // 하늘 베기: 쿨다운은 update(dt) 의 dt 로만 줄어든다
    this.rush = false; this.waves = []; this.ready = false;
    this.race = null; this.raceCD = 10; this.hasteN = 0; this.hasteT = 0; this.raceSaid = false; this.twinSaid = false; this.twinGreen = true;
    this.twinPath = null; // 두 뱀의 교차: 파동이 날아가는 동안 보이는 안내 점선
    // 연타 회피 게이지(보이기용): gv = 칸 채움 · gp = 막 찬 칸의 튀는 시간 · gGhost = 사라진 자리에 남는 가득 찬 게이지. 발동 조건은 hitsOutside 그대로
    this.gv = [0, 0, 0, 0, 0, 0]; this.gp = [0, 0, 0, 0, 0, 0]; this.gGhost = null; this.evAnchor = null;
    this.turnX = 0; this.blades = []; // 반격: 귀환 쌍날
  }
  gaugeY() { return this.y - 26 - (this.hasteN && !this.down ? 16 : 0); }
  bubblePos() { return { x: this.cx, y: this.gv.some(v => v > 0) ? this.gaugeY() - 22 : this.y - 30 }; }
  get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
  get sp() { return (this.phase2 ? 1.2 : 1) * (this.enrage ? 1.35 : 1) * (1 + .1 * this.hasteN); }
  // 예고 시간: 빨라질수록 짧아지되 floor 아래로는 안 내려간다 (격앙은 더 낮은 floor)
  wait(base, floor, rageFloor) { return Math.max(this.enrage ? rageFloor : floor, base / this.sp); }

  setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
  facePlayer() { const p = World.aim(); if (p) this.face = p.cx > this.cx ? 1 : -1; }

  // --- 다음 공격 고르기 (가중치 랜덤, 같은 공격 3연속 금지) ---
  pickAttack() {
    if (this.rush) { this.rush = false; this.history.push('blinkRush'); if (this.history.length > 4) this.history.shift(); return 'blinkRush'; }
    const opts = [['slash', 4], ['dash', 3], ['blink', 3]];
    if (this.phase2) opts.push(['blink3', 2.5], ['dashWave', 2.5]);
    if (this.hard) {
      const p = World.player;
      opts.push(['chain', this.phase2 ? 3 : 2.2], ['caduceus', 2.2], ['mirage', this.phase2 ? 2.6 : 2], ['twin', this.phase2 ? 2.4 : 1.8]);
      if (this.stealCD <= 0 && this.stealT <= 0 && p && !(p.dashCD > 0)) opts.push(['steal', 2.5]);
    }
    const h = this.history;
    if (this.skyCD <= 0 && (this.phase2 || this.hp <= this.maxHp * .8)) { // 하늘 베기: 1페이즈 중반(80%)부터 약 25~30초에 한 번, 2페이즈는 약 17~22초
      this.skyCD = this.phase2 ? rand(15, 19) : rand(22, 27);
      h.push('skySlash'); if (h.length > 4) h.shift();
      return 'skySlash';
    }
    if (this.hard && this.raceCD <= 0 && this.stealT <= 0 && this.hp <= this.maxHp * .9) { // 전령의 경주: 약 30초에 한 번
      this.raceCD = rand(28, 36);
      h.push('race'); if (h.length > 4) h.shift();
      return 'race';
    }
    const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
    const pool = opts.filter(o => o[0] !== banned);
    let r = rand(0, pool.reduce((s, o) => s + o[1], 0));
    let pick = pool[0][0];
    for (const [n, w] of pool) { if ((r -= w) <= 0) { pick = n; break; } }
    h.push(pick); if (h.length > 4) h.shift();
    return pick;
  }
  startAttack(name) {
    this.cur = name;
    if (name === 'slash') this.setState('approach');
    else if (name === 'dash' || name === 'dashWave') this.setState('dashOut');
    else if (name === 'blink') { this.blinkLeft = 1; this.setState('blinkOut'); this.scrollFrom = { x: this.cx, y: this.cy }; }
    else if (name === 'blink3' || name === 'blinkRush') { this.cur = 'blink3'; this.blinkLeft = name === 'blinkRush' ? HE_RUSH.first : HE_RUSH.multi; this.setState('blinkOut'); this.scrollFrom = { x: this.cx, y: this.cy }; }
    else if (name === 'twin') this.setState('twinOut');
    else if (name === 'race') { this.race = { heat: 0, target: -1, flags: this.raceFlags(), res: [null, null, null], t: 0, from: 0, T: 1, rise: 0 }; this.setState('raceOut'); }
    else if (name === 'chain') { this.legN = 0; this.legs = this.enrage ? 4 : 3; this.side = Math.random() < .5 ? -1 : 1; this.setState('chainOut'); }
    else if (name === 'caduceus') { this.waveLow = Math.random() < .5; this.setState('cadTele'); }
    else if (name === 'mirage') this.setState('mirageOut');
    else if (name === 'steal') { this.stole = false; this.setState('stealOut'); }
    else if (name === 'skySlash') this.setState('skyOut');
  }
  toGap() {
    this.setState('gap');
    this.gapDur = (this.phase2 ? rand(.35, .6) : rand(.5, .9)) * (this.enrage ? .55 : 1) * (this.hasteN ? .75 : 1);
    this.strafe = Math.random() < .5 ? -1 : 1;
  }
  recover(d) { this.setState('recover'); this.recDur = d * (this.enrage ? .7 : 1); this.glow = false; this.swing = undefined; this.dashing = false; this.running = false; this.ready = false; this.tele = null; this.alpha = 1; this.twinPath = null; }

  // 앞쪽 공격 판정
  frontBox(w = 90, h = 60) { return { x: this.face > 0 ? this.cx : this.cx - w, y: this.feet - 70, w, h }; }
  tryHit(box, dmg) {
    const p = World.player;
    if (!this.hitDone && p && overlap(box, p)) { if (p.damage(dmg, this)) { this.hitDone = true; return true; } }
    return false;
  }
  // 빠르게 움직인 구간 전체를 판정 (프레임 사이로 빠져나가지 않게)
  sweep(dx) { return { x: Math.min(this.x, this.x + dx), y: this.y, w: this.w + Math.abs(dx), h: this.h }; }
  // 순간이동
  teleport(cx, feetY) {
    const a = this.arena;
    this.x = clamp(cx, a.x0 + this.w / 2, a.x1 - this.w / 2) - this.w / 2;
    this.y = feetY - this.h;
    Particles.burst(this.cx, this.cy, 14, { color: '#7dffa8', glow: true, max: 220 });
    sfx('blink');
  }
  pushAfter() { this.after.push({ x: this.cx, feet: this.feet, face: this.face, a: .5, dash: this.dashing, swing: this.swing }); if (this.after.length > 14) this.after.shift(); }

  onHurt(dmg) {
    if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0) {
      this.phase2 = true;
      UI.flash('#9dffb8', .35); sfx('blink'); World.shake(6, .3);
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, life: .6, size: 5, color: '#7dffa8', glow: true }); }
      UI.bubble(this, '…제법이구나, 프로메.', 2.5);
      this.skyCD = Math.min(this.skyCD, rand(5, 9));
      // 전환 직후 블링크 연속 습격: 비어 있는 상태면 바로, 공격 중이면 그 공격이 끝난 뒤
      this.rush = true;
      if (this.active && ['gap', 'approach', 'recover'].includes(this.state)) {
        this.running = false; this.glow = false; this.swing = undefined; this.vx = 0; this.alpha = 1;
        this.startAttack(this.pickAttack());
      }
    }
    if (!this.lowHpSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowHpSaid = true; UI.bubble(this, '(숨을 몰아쉬며) ...정말 안 봐줄 생각이구나.', 3); }
    if (this.hard) {
      // 20% 이하: 격앙 (속도 ↑, 연쇄 대시 +1, 공백 ↓)
      if (!this.enrage && this.hp <= this.maxHp * .2 && this.hp > 0) {
        this.enrage = true; UI.flash('#9dffb8', .3); sfx('alarm'); World.shake(5, .25);
        UI.bubble(this, '바람보다 빠르게 — 따라와 봐!', 2.6);
      }
      // 훔친 대시는 헬테를 때리면 되찾는다
      if (this.stealT > 0 && dmg > 0) this.returnDash();
    }
    if (this.state !== 'recover') {
      this.hitsOutside++;
      if (this.hitsOutside >= 6 && (this.state === 'gap' || this.state === 'approach')) this.startEvade();
    } else this.hitsOutside = 0;
  }
  // 연타 회피: 경직 밖에서 6번 맞으면 (게이지 6칸) 말풍선과 함께 사라져 맵 반대편으로 이동하고 곧바로 반격한다
  startEvade() {
    this.hitsOutside = 0; this.running = false; this.setState('evade');
    this.evAnchor = { x: this.cx, y: this.gaugeY() - 22, bubblePos() { return { x: this.x, y: this.y }; } }; // 사라진 자리에 말풍선이 남는다
    UI.bubble(this.evAnchor, '거리를 벌려야겠군!', 1.6);
  }
  returnDash() {
    const p = World.player; this.stealT = 0; if (p) p.dashCD = 0;
    sfx('pickup'); if (p) UI.bubble(p, '대시를 되찾았다!', 1.2);
    Particles.burst(this.cx, this.cy - 20, 12, { color: '#e9c46a', glow: true, max: 260 });
  }
  die() {
    this.hp = 0; this.down = true; this.active = false;
    this.recover(0); this.state = 'down';
    // 보스 도전 기믹 정리 (분신 · 파동 · 훔친 대시)
    this.figs = []; this.tele = null; this.sky = null; this.waves = []; this.race = null; this.hasteN = 0; this.hasteT = 0; this.rush = false;
    if (this.stealT > 0) { const p = World.player; if (p) p.dashCD = 0; this.stealT = 0; }
    this.twinPath = null; this.blades = []; this.gv.fill(0); this.gp.fill(0); this.gGhost = null;
    for (const e of World.ents) if (e instanceof HeSleepWave || e instanceof HeSkyWave || e instanceof HeTwinWave || e instanceof HeReturnBlade) e.dead = true;
    this.flashT = .4; UI.flash('#ffffff', .6);
    World.shake(10, .4); World.hitstop = .3; sfx('boom');
    Particles.burst(this.cx, this.cy, 30, { color: '#7dffa8', glow: true, max: 360 });
  }

  // ----- 환영 분신(미라지): 분신도 본체도 같은 동작 (달려서 베기) -----
  figStep(f, dt) {
    const p = World.player, a = this.arena, q = World.aim(), fast = this.enrage ? 1.35 : 1;
    f.t += dt;
    if (f.state === 'wait') {
      if (this.st >= f.at) { f.state = 'run'; f.t = 0; f.face = q && q.cx > f.x ? 1 : -1; sfx('dash'); }
    } else if (f.state === 'run') {
      f.x = clamp(f.x + f.face * 1000 * fast * dt, a.x0 + 20, a.x1 - 20);
      if (f.t >= .24 / fast) { f.state = 'slash'; f.t = 0; f.hit = false; sfx('slash'); }
    } else if (f.state === 'slash') {
      const box = { x: f.face > 0 ? f.x : f.x - 100, y: this.feet - 70, w: 100, h: 60 };
      if (!f.hit && f.t > .04 && f.t < .16 && p && overlap(box, p)) { if (p.damage(2, { cx: f.x })) f.hit = true; }
      if (f.t >= .2) {
        f.state = f.real ? 'done' : 'gone';
        if (!f.real) { Particles.burst(f.x, this.feet - 40, 12, { color: '#f4fff8', glow: true, max: 200 }); sfx('blink'); }
      }
    }
  }

  update(dt) {
    Entity.prototype.update.call(this, dt);
    const p = World.player, a = this.arena, sp = this.sp;
    this.invul = !this.active || this.down || this.alpha < .3;
    this.st += dt;
    if (this.active && !this.down) { this.skyCD = Math.max(0, this.skyCD - dt); this.raceCD = Math.max(0, this.raceCD - dt); }
    if (this.hasteT > 0 && !this.race) { this.hasteT -= dt; if (this.hasteT <= 0) { this.hasteT = 0; this.hasteN = 0; } }
    if (this.hard) {
      this.slowCD = Math.max(0, this.slowCD - dt); this.stealCD = Math.max(0, this.stealCD - dt);
      if (this.stealT > 0 && p) { this.stealT -= dt; p.dashCD = Math.max(p.dashCD, this.stealT); if (this.stealT <= 0) { this.stealT = 0; p.dashCD = 0; } }
    }
    // 연타 회피 게이지: 맞을 때마다 한 칸 차오르고, 경직(recover)에 들어가면 뒤에서부터 비워진다
    const want = this.down || !this.active ? 0 : this.state === 'evade' ? 6 : this.state === 'recover' ? 0 : Math.min(6, this.hitsOutside);
    for (let i = 0; i < 6; i++) {
      const was = this.gv[i];
      if (i < want) this.gv[i] = Math.min(1, was + dt * (this.state === 'evade' ? 40 : 14));
      else if (this.gv.slice(i + 1).every(v => v <= 0)) this.gv[i] = Math.max(0, was - dt * 12);
      if (was < 1 && this.gv[i] >= 1) this.gp[i] = .2;
      this.gp[i] = Math.max(0, this.gp[i] - dt);
    }
    if (this.gGhost) { this.gGhost.t -= dt; if (this.gGhost.t <= 0) this.gGhost = null; }
    // 잔상 갱신
    for (const f of this.after) f.a -= dt * 1.6;
    this.after = this.after.filter(f => f.a > 0);
    if (this.dashing || this.state === 'blinkDrop') { this.afterT -= dt; if (this.afterT <= 0) { this.afterT = .03; this.pushAfter(); } }

    let grav = true;
    switch (this.state) {
      case 'idle': case 'down':
        this.vx = 0; if (this.state === 'idle') this.facePlayer();
        if (this.active && this.state === 'idle') this.toGap();
        break;
      case 'gap': {
        this.facePlayer();
        const d = p ? Math.abs(p.cx - this.cx) : 300;
        let dir = this.strafe;
        if (d < 120) dir = -this.face; else if (d > 420) dir = this.face;
        this.vx = dir * 120 * sp; this.running = true;
        if (this.x < a.x0 + 20 || this.x + this.w > a.x1 - 20) this.strafe *= -1;
        if (this.st >= this.gapDur) { this.running = false; this.startAttack(this.pickAttack()); }
        break;
      }
      case 'evade': // 연타당하면 사라져서 블링크로 거리를 벌리고, 곧바로 귀환 쌍날로 반격한다
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          const side = p && p.cx < (a.x0 + a.x1) / 2 ? 1 : -1;
          this.gGhost = { x: this.cx, y: this.gaugeY(), t: .8 };
          this.teleport(side > 0 ? a.x1 - 120 : a.x0 + 120, this.groundY); this.alpha = 1;
          this.gv.fill(0); this.gp.fill(0); this.facePlayer(); this.setState('retTele'); sfx('warn');
        }
        break;
      // --- 반격) 귀환 쌍날: 칼을 뒤로 빼 바닥에 길이 뜨면(예고) 낮게 던진다. 갈 때 · 돌아올 때 점프 (대시로도 통과) ---
      case 'retTele': {
        const q = World.aim(), dur = this.wait(HE_RET.tele, .6, .5), locked = this.st >= dur - HE_RET.lock;
        this.vx = 0; this.glow = true; this.ready = true; this.swing = undefined;
        if (!locked) { this.facePlayer(); this.turnX = (q ? q.cx : this.cx + this.face * 400) + this.face * HE_RET.over; }
        else if (!this.hitDone) { this.hitDone = true; sfx('beep'); }
        this.tele = { type: 'ret', k: clamp(this.st / dur, 0, 1), locked, x0: this.cx + this.face * 34, turn: this.turnX, px: q ? q.cx : null };
        if (this.st >= dur) {
          this.tele = null; this.ready = false; this.glow = false;
          this.blades = [World.add(new HeReturnBlade(this, this.cx + this.face * 34, this.face, this.groundY, this.turnX))];
          this.setState('retThrow'); sfx('slash3');
        }
        break;
      }
      case 'retThrow':
        this.vx = 0; this.swing = this.st < .4 ? clamp(this.st / .12, 0, 1) : undefined;
        if (this.blades.every(b => b.dead) || this.st > 9) { for (const b of this.blades) b.dead = true; this.blades = []; this.swing = undefined; this.recover(HE_RET.rec); }
        break;
      // --- a) 쌍검 연격: 거리를 두고 칼을 뒤로 빼는 예고 → 바닥 예고선 방향 고정 → 돌진 베기 2번 ---
      case 'approach': {
        this.facePlayer(); this.running = true;
        const q = World.aim(), d = q ? Math.abs(q.cx - this.cx) : 0;
        this.vx = this.face * 300 * sp;
        if (d < HE_SLASH.near || this.st > 1.5) { this.running = false; this.vx = 0; this.setState('slashWind'); this.slashN = 0; sfx('warn'); }
        break;
      }
      case 'slashWind': {
        const dur = this.wait(HE_SLASH.wind, .6, .48), locked = this.st >= dur - HE_SLASH.lock;
        this.vx = 0; this.glow = true; this.ready = true; this.swing = undefined;
        if (!locked) this.facePlayer();
        else if (!this.hitDone) { this.hitDone = true; sfx('beep'); }
        this.tele = { type: 'slash', k: clamp(this.st / dur, 0, 1), locked, n: 0 };
        if (this.st >= dur) this.lunge();
        break;
      }
      case 'slash': {
        const dur = HE_SLASH.dur;
        this.swing = clamp(this.st / (dur * .7), 0, 1);
        this.vx = this.face * HE_SLASH.speed;
        if (this.st < dur) {
          const dx = this.vx * dt, x = this.face > 0 ? this.cx - 20 : this.cx - 90 + dx;
          this.tryHit({ x, y: this.feet - 70, w: 110 + Math.abs(dx), h: 60 }, HE_SLASH.dmg);
        } else {
          this.vx = 0; this.dashing = false; this.slashN++;
          if (this.slashN < 2) { this.setState('slashMid'); this.facePlayer(); sfx('warn'); }
          else this.recover(.9);
        }
        break;
      }
      case 'slashMid': { // 2타 예고: 다시 겨눈 방향이 바로 고정된다
        const dur = this.wait(HE_SLASH.mid, .24, .2);
        this.vx = 0; this.glow = true; this.ready = true; this.swing = undefined;
        this.tele = { type: 'slash', k: clamp(this.st / dur, 0, 1), locked: true, n: 1 };
        if (this.st >= dur) this.lunge();
        break;
      }
      // --- b) 고속 대시 ---
      case 'dashOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          // 플레이어를 사이에 두도록 먼 쪽 끝으로 이동
          const q = World.aim(), toRight = q ? q.cx < (a.x0 + a.x1) / 2 : true;
          this.teleport(toRight ? a.x1 - 30 : a.x0 + 30, this.groundY);
          this.dashDir = toRight ? -1 : 1; this.face = this.dashDir; this.alpha = 1;
          this.setState('dashTele'); sfx('warn');
          this.tele = { type: 'line', y: this.groundY - 30, x0: a.x0, x1: a.x1 };
        }
        break;
      case 'dashTele':
        this.vx = 0; this.glow = true; this.face = this.dashDir;
        if (this.st >= this.wait(.6, .45, .36)) { this.tele = null; this.setState('dash'); this.dashing = true; sfx('dash'); }
        break;
      case 'dash':
        grav = false; this.vy = 0; this.y = this.groundY - this.h;
        this.vx = this.dashDir * Math.min(HE_DASH.max, HE_DASH.speed * sp);
        this.tryHit(this.sweep(this.vx * dt), 2);
        if (Math.random() < .9) Particles.add({ x: this.cx - this.dashDir * 20, y: this.feet - rand(10, 60), vx: -this.dashDir * 80, life: .3, size: 4, color: 'rgba(125,255,168,.8)' });
        if ((this.dashDir > 0 && this.x + this.w >= a.x1 - 10) || (this.dashDir < 0 && this.x <= a.x0 + 10)) {
          this.x = this.dashDir > 0 ? a.x1 - 10 - this.w : a.x0 + 10;
          this.vx = 0; this.dashing = false; this.glow = false;
          if (this.cur === 'dashWave') { this.setState('wave'); this.waveN = 0; this.waves = []; this.facePlayer(); sfx('warn'); }
          else this.recover(1.1);
        }
        break;
      // --- d) 칼바람 (대시 후 검기 2발): 낮은 것 = 점프, 높은 것 = 엎드리기. 활공만으로는 높은 칼날에 걸린다 ---
      case 'wave': {
        this.vx = 0; this.glow = true;
        if (this.waveN === 0) this.facePlayer();
        this.swing = this.st < HE_WAVE.first ? 0 : clamp(((this.st - HE_WAVE.first) % HE_WAVE.step) / .2, 0, 1);
        const lows = [!this.waveHigh, !!this.waveHigh]; // 순서: true = 낮은 칼바람
        this.tele = this.waveN < 2 ? { type: 'waves', lows, n: this.waveN } : null;
        if (this.waveN < 2 && this.st >= HE_WAVE.first + this.waveN * HE_WAVE.step) {
          const x = this.cx + this.face * 30;
          this.waves.push(World.add(lows[this.waveN]
            ? new Bullet(x, this.groundY - 24, this.face * HE_WAVE.speed, 0, { color: '#7dffa8', r: 12, dmg: 1, life: 3.2, draw: drawWave })
            : new HeHighWave(this, x, this.face, this.groundY)));
          sfx('slash3'); this.waveN++;
        }
        if (this.waveN >= 2 && this.passed(this.waves, this.face)) { this.waveHigh = !this.waveHigh; this.waves = []; this.recover(.9); }
        break;
      }
      // --- c) 블링크 습격 / 3연속 ---
      case 'blinkOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) { this.setState('blinkMark'); const q = World.aim(); this.markX = q ? q.cx : this.cx; sfx('warn'); }
        break;
      case 'blinkMark': {
        this.alpha = 0; this.vx = 0;
        const tel = (this.blinkLeft > 1 || this.cur === 'blink3') ? .45 : .55, q = World.aim(), dur = this.wait(tel, .4, .32);
        if (q && this.st < tel * .4) this.markX = lerp(this.markX, q.cx, .2); // 앞부분만 추적, 이후 고정
        this.markX = clamp(this.markX, a.x0 + 20, a.x1 - 20);
        this.tele = { type: 'mark', x: this.markX, y: this.groundY, scroll: this.hard ? { from: this.scrollFrom || { x: this.markX, y: this.groundY - 200 }, k: clamp(this.st / dur, 0, 1) } : null, left: this.cur === 'blink3' ? this.blinkLeft : 0 };
        if (this.st >= dur) {
          this.tele = null;
          this.teleport(this.markX, this.groundY - 260); this.alpha = 1;
          this.setState('blinkDrop'); this.vy = 0;
        }
        break;
      }
      case 'blinkDrop':
        grav = false; this.vx = 0; this.vy = 1500 * sp; this.swing = 1;
        this.tryHit(this, 2);
        moveBody(this, dt);
        if (this.onGround || this.feet >= this.groundY) {
          this.y = this.groundY - this.h; this.vy = 0;
          World.shake(7, .2); sfx('boom');
          for (let i = 0; i < 16; i++) { const s = i < 8 ? -1 : 1; Particles.add({ x: this.cx, y: this.feet - 4, vx: s * rand(150, 380), vy: rand(-80, -10), g: 400, life: .45, size: 5, color: '#7dffa8', glow: true }); }
          this.setState('slam');
        }
        break;
      case 'slam':
        this.vx = 0;
        if (this.st < .12) this.tryHit({ x: this.cx - 75, y: this.feet - 40, w: 150, h: 40 }, 2);
        if (this.st >= .15) {
          this.blinkLeft--;
          if (this.blinkLeft > 0) { this.swing = undefined; this.setState('blinkGap'); }
          else this.recover(this.cur === 'blink3' ? 1.2 : 1.0);
        }
        break;
      case 'blinkGap':
        this.vx = 0; if (this.st >= (this.enrage ? .12 : .25)) this.setState('blinkOut');
        break;
      // --- e) [보스 도전] 윙슈즈 대시 연쇄: 플레이어 양옆을 오가며 3~4번 가로지른다 ---
      case 'chainOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= (this.enrage ? .14 : .18)) this.chainSetup();
        break;
      case 'chainTele':
        this.vx = 0; this.glow = true; this.face = this.dashDir;
        if (this.st >= this.wait(this.legN === 0 ? .6 : .5, .45, .33)) { this.tele = null; this.setState('chainDash'); this.dashing = true; sfx('dash'); }
        break;
      case 'chainDash': {
        grav = false; this.vy = 0; this.y = this.groundY - this.h;
        this.vx = this.dashDir * Math.min(HE_DASH.max, 1500 * sp);
        this.tryHit(this.sweep(this.vx * dt), 2); this.x += this.vx * dt;
        if (Math.random() < .9) Particles.add({ x: this.cx - this.dashDir * 20, y: this.feet - rand(10, 60), vx: -this.dashDir * 80, life: .3, size: 4, color: 'rgba(125,255,168,.8)' });
        const done = this.dashDir > 0 ? this.cx >= this.endX : this.cx <= this.endX;
        if (done) {
          this.vx = 0; this.dashing = false; this.legN++;
          if (this.legN < this.legs) { this.side = -this.side; this.alpha = 0; this.setState('chainOut'); this.st = .1; }
          else { this.glow = false; this.recover(1.0); }
        }
        break;
      }
      // --- f) [보스 도전] 카두케우스: 뱀이 휘감긴 지팡이의 둔화 파동 2발 (낮게 → 높게) ---
      case 'cadTele':
        this.vx = 0; this.facePlayer(); this.glow = true; this.swing = undefined;
        this.tele = { type: 'cad', y: this.groundY - 24 };
        if (this.st >= this.wait(.65, .5, .42)) { this.tele = null; this.setState('cadFire'); this.waveN = 0; sfx('quake'); }
        break;
      case 'cadFire':
        this.vx = 0; this.facePlayer(); this.glow = true;
        if (this.st >= .1 + this.waveN * (this.enrage ? .48 : .6) && this.waveN < 2) {
          const low = (this.waveN % 2 === 0) === this.waveLow, y = low ? this.groundY - 22 : this.groundY - 84;
          World.add(new HeSleepWave(this, this.cx + this.face * 34, y, this.face, 400 * sp));
          sfx('beep'); this.waveN++;
        }
        if (this.waveN >= 2 && this.st >= (this.enrage ? 1.0 : 1.35)) this.recover(.85);
        break;
      // --- g) [보스 도전] 환영 분신: 3명이 시차를 두고 달려와 벤다 (깃털이 달린 쪽이 본체) ---
      case 'mirageOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) this.mirageSetup();
        break;
      case 'mirageTele':
        this.vx = 0; this.facePlayer();
        for (const f of this.figs) if (!f.real) { const q = World.aim(); f.face = q && q.cx > f.x ? 1 : -1; }
        if (this.st >= (this.enrage ? .55 : .75)) { this.setState('mirageStrike'); sfx('warn'); }
        break;
      case 'mirageStrike': {
        grav = false; this.vy = 0; this.y = this.groundY - this.h; this.vx = 0;
        for (const f of this.figs) {
          this.figStep(f, dt);
          if (f.real) {
            this.x = f.x - this.w / 2; this.face = f.face; this.running = f.state === 'run';
            this.swing = f.state === 'slash' ? clamp(f.t / .14, 0, 1) : undefined; this.glow = f.state === 'slash';
          }
        }
        if (this.figs.every(f => f.state === 'done' || f.state === 'gone')) { this.figs = []; this.running = false; this.recover(.95); }
        break;
      }
      // --- h) [보스 도전] 도둑질: 뒤로 돌아가 낚아채 대시를 훔친다 ---
      case 'stealOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) { this.setState('stealMark'); const q = World.aim(); this.markX = clamp(q ? q.cx - (q.face || 1) * 150 : this.cx, a.x0 + 30, a.x1 - 30); sfx('warn'); this.scrollFrom = { x: this.cx, y: this.cy }; }
        break;
      case 'stealMark': {
        this.alpha = 0; this.vx = 0;
        const tel = this.wait(.6, .5, .4);
        this.tele = { type: 'mark', steal: true, x: this.markX, y: this.groundY, scroll: { from: this.scrollFrom || { x: this.markX, y: this.groundY - 200 }, k: clamp(this.st / tel, 0, 1) } };
        if (this.st >= tel) {
          this.tele = null; this.teleport(this.markX, this.groundY); this.alpha = 1;
          this.facePlayer();
          this.setState('stealSwipe'); this.swing = 0; this.stole = false;
        }
        break;
      }
      case 'stealSwipe':
        this.vx = 0; this.swing = clamp(this.st / .12, 0, 1);
        if (this.st > .05 && this.st < .2 && this.tryHit(this.frontBox(100, 60), 1) && !this.stole) {
          this.stole = true; this.stealT = 2.4; this.stealCD = 9;
          sfx('hurt'); if (p) UI.bubble(p, '대시를 빼앗겼다!', 1.6); UI.bubble(this, '이건 내가 맡아 두지!', 1.8);
        }
        if (this.st >= .3) { this.swing = undefined; if (this.stole) { this.setState('stealFlee'); } else this.recover(1.0); }
        break;
      case 'stealFlee':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          const far = p && p.cx < (a.x0 + a.x1) / 2 ? a.x1 - 140 : a.x0 + 140;
          this.teleport(far, this.groundY); this.alpha = 1; this.toGap();
        }
        break;
      // --- i) 하늘 베기: 두 칼로 높게 크게 베면 지면 위 38px 보다 높은 곳이 전부 칼바람 벽 → 엎드리거나 대시. 벽이 지나가는 동안 헬테는 무방비 ---
      case 'skyOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          const right = this.cx > (a.x0 + a.x1) / 2; // 서 있던 쪽 끝에서 반대편 끝까지
          this.teleport(right ? a.x1 - 70 : a.x0 + 70, this.groundY); this.alpha = 1;
          this.skyDir = right ? -1 : 1; this.face = this.skyDir;
          this.tele = { type: 'sky', dir: this.skyDir }; this.setState('skyTele'); sfx('warn');
          if (!this.skySaid && p) { this.skySaid = true; UI.bubble(p, '위가 전부 막혔어! 아래 틈으로 — ↓ 로 엎드려!', 2.4); }
        }
        break;
      case 'skyTele':
        this.vx = 0; this.glow = true; this.swing = 0; this.face = this.skyDir;
        if (this.st >= HE_SKY.tele) {
          this.tele = null; this.setState('skyWave'); sfx('slash3'); World.shake(4, .2);
          this.sky = World.add(new HeSkyWave(this, this.cx + this.skyDir * 30, this.skyDir, this.groundY));
        }
        break;
      case 'skyWave':
        this.vx = 0; this.face = this.skyDir;
        if (this.st < .4) this.swing = clamp(this.st / .12, 0, 1); else { this.swing = undefined; this.glow = false; }
        if (this.sky && this.sky.dead || this.st > 5) { this.sky = null; this.recover(.7); }
        break;
      // --- j) [보스 도전] 두 뱀의 교차: 먼 쪽 끝에서 두 갈래를 쏜다. 높이는 도중에 뒤바뀌고 색이 대처를 알려 준다 (초록 점프 · 보라 엎드리기) ---
      case 'twinOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          const q = World.aim(), right = q ? q.cx < (a.x0 + a.x1) / 2 : true;
          this.teleport(right ? a.x1 - 90 : a.x0 + 90, this.groundY); this.alpha = 1; this.face = right ? -1 : 1;
          this.twinGreen = Math.random() < .5; this.tele = { type: 'twin', dir: this.face }; this.setState('twinTele'); sfx('warn');
          if (!this.twinSaid && p) { this.twinSaid = true; UI.bubble(p, '높이에 속지 마! 초록은 점프, 보라는 엎드려!', 2.4); }
        }
        break;
      case 'twinTele':
        this.vx = 0; this.glow = true; this.swing = undefined;
        if (this.st >= this.wait(HE_TWIN.tele, .8, .65)) { // 첫 파동은 빠르게, 둘째는 약 0.75초 뒤에 닿게
          const q = World.aim(), x = this.cx + this.face * 34, d = Math.max(250, Math.abs((q ? q.cx : x) - x));
          const slow = clamp(d / (d / HE_TWIN.fast + HE_TWIN.gap), 180, 330);
          this.tele = null; this.twinPath = { x0: x, dir: this.face, greenFirst: this.twinGreen }; this.setState('twinFire'); sfx('quake');
          this.waves = [this.twinGreen, !this.twinGreen].map((green, i) => World.add(new HeTwinWave(this, x, this.face, this.groundY, green, i ? slow : HE_TWIN.fast)));
        }
        break;
      case 'twinFire':
        this.vx = 0; this.glow = this.st < .4;
        if (this.passed(this.waves, this.face) || this.st > 7) { this.waves = []; this.recover(.8); }
        break;
      // --- k) [보스 도전] 전령의 경주: 깃발 3곳. 불 켜진 깃발에 헬테보다 먼저 닿으면 딜 창, 늦으면 헬테가 빨라진다 ---
      case 'raceOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st * 6);
        if (this.st >= .18) {
          this.alpha = 1; this.raceHeat();
          if (!this.raceSaid) { this.raceSaid = true; UI.bubble(this, '전령의 경주다! 깃발에 먼저 닿아 봐!', 2.4); }
        }
        break;
      case 'raceSet': case 'raceRun': {
        const rc = this.race, fx = rc.flags[rc.target], dir = fx > rc.from ? 1 : -1;
        rc.t += dt; rc.rise += dt; this.vx = 0; this.face = dir;
        if (p && overlap({ x: fx - 26, y: this.groundY - 120, w: 52, h: 120 }, p)) { this.raceWon(); break; }
        if (this.state === 'raceSet') { if (this.st >= HE_RACE.set) { this.setState('raceRun'); this.running = true; this.dashing = true; sfx('dash'); } break; }
        const k = clamp((rc.t - HE_RACE.set) / (rc.T - HE_RACE.set), 0, 1);
        this.x = lerp(rc.from, fx - dir * 20, k) - this.w / 2;
        if (k >= 1) this.raceLost();
        break;
      }
      case 'raceWin': case 'raceLose':
        this.vx = 0; this.race.rise += dt;
        if (this.st >= (this.state === 'raceWin' ? HE_RACE.stun : HE_RACE.lose)) this.raceNext();
        break;
      case 'recover':
        this.vx *= .85; this.glow = false; this.swing = undefined; this.alpha = 1;
        if (this.st >= this.recDur) { this.hitsOutside = 0; this.toGap(); }
        break;
    }
    if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }
    else if (this.state === 'dash') { this.x += this.vx * dt; }
    const free = ['dash', 'blinkDrop', 'blinkMark', 'blinkOut', 'dashOut', 'evade', 'chainOut', 'chainDash', 'chainTele', 'mirageOut', 'mirageStrike', 'stealOut', 'stealMark', 'stealFlee'];
    if (!free.includes(this.state)) {
      if (this.x < a.x0) this.x = a.x0; if (this.x + this.w > a.x1) this.x = a.x1 - this.w;
    }
  }

  // 돌진 베기 한 번 시작
  lunge() { this.tele = null; this.ready = false; this.setState('slash'); this.dashing = true; this.swing = 0; this.vx = this.face * HE_SLASH.speed; sfx(this.slashN ? 'slash3' : 'slash'); sfx('dash'); }
  // 쏜 파동이 모두 사라졌거나 플레이어를 지나쳤는가
  passed(list, dir) { const p = World.player; return list.every(w => w.dead || (p && (w.cx - p.cx) * dir > 70)); }

  // ----- 전령의 경주 -----
  raceFlags() { const a = this.arena; return [a.x0 + 130, (a.x0 + a.x1) / 2, a.x1 - 130]; }
  raceHeat() {
    const rc = this.race, a = this.arena, q = World.aim(), px = q ? q.cx : this.cx;
    const far = [0, 1, 2].filter(i => i !== rc.target && Math.abs(rc.flags[i] - px) >= 350);
    rc.target = far.length ? far[Math.floor(rand(0, far.length))] : [0, 1, 2].reduce((m, i) => Math.abs(rc.flags[i] - px) > Math.abs(rc.flags[m] - px) ? i : m, 0);
    const fx = rc.flags[rc.target], side = a.x1 - fx > fx - a.x0 ? 1 : -1;
    rc.from = clamp(fx + side * HE_RACE.run, a.x0 + 30, a.x1 - 30);
    rc.t = 0; rc.T = clamp(Math.abs(fx - px) / HE_RACE.pace + HE_RACE.slack, HE_RACE.minT, HE_RACE.maxT) * (this.enrage ? .92 : 1);
    this.teleport(rc.from, this.groundY); this.face = fx > rc.from ? 1 : -1; this.running = false; this.dashing = false; this.glow = true; this.swing = undefined;
    this.setState('raceSet'); sfx('warn');
  }
  raceWon() {
    const rc = this.race, fx = rc.flags[rc.target], side = rc.from > fx ? 1 : -1;
    rc.res[rc.target] = 'p'; this.running = false; this.dashing = false; this.glow = false;
    this.teleport(fx + side * 80, this.groundY); this.face = -side; this.setState('raceWin');
    sfx('pickup'); World.shake(4, .2); UI.bubble(this, '앗, 졌다…!', 1.4);
    Particles.burst(fx, this.groundY - 90, 20, { color: '#ff7aa8', glow: true, max: 280 });
  }
  raceLost() {
    const rc = this.race, fx = rc.flags[rc.target];
    rc.res[rc.target] = 'b'; this.running = false; this.dashing = false; this.setState('raceLose');
    this.hasteN = Math.min(3, this.hasteN + 1); this.hasteT = HE_RACE.haste;
    sfx('alarm'); UI.flash('#9dffb8', .25); UI.bubble(this, '늦었어! 바람은 내 편이야!', 1.4);
    Particles.burst(fx, this.groundY - 90, 20, { color: '#7dffa8', glow: true, max: 280 });
  }
  raceNext() {
    if (++this.race.heat < HE_RACE.heats) { this.raceHeat(); return; }
    this.race = null; this.recover(.4);
  }

  // 대시 연쇄 한 번의 출발/도착 위치 (플레이어 양옆 300px, 도착은 반대편 300px)
  chainSetup() {
    const p = World.aim(), a = this.arena, px = p ? p.cx : this.cx;
    let sx = clamp(px + this.side * 300, a.x0 + 40, a.x1 - 40), ex = clamp(px - this.side * 300, a.x0 + 40, a.x1 - 40);
    if (Math.abs(ex - sx) < 260) { sx = clamp(px + this.side * 300, a.x0 + 40, a.x1 - 40); ex = sx - this.side * 560; ex = clamp(ex, a.x0 + 40, a.x1 - 40); if (Math.abs(ex - sx) < 260) { this.side = -this.side; sx = clamp(px + this.side * 300, a.x0 + 40, a.x1 - 40); ex = clamp(px - this.side * 300, a.x0 + 40, a.x1 - 40); } }
    this.teleport(sx, this.groundY); this.alpha = 1;
    this.dashDir = ex > sx ? 1 : -1; this.face = this.dashDir; this.endX = ex;
    this.tele = { type: 'line', y: this.groundY - 30, x0: sx, x1: ex, arrows: true };
    this.setState('chainTele'); sfx('warn');
  }
  // 환영 분신 배치: 본체 1 + 분신 2, 각자 다른 시차로 달려든다
  mirageSetup() {
    const p = World.aim(), a = this.arena, px = p ? p.cx : this.cx;
    const xs = [px - 260, px + 260, px + (Math.random() < .5 ? -1 : 1) * 520].map(x => clamp(x, a.x0 + 40, a.x1 - 40));
    // 겹치는 위치는 밀어낸다
    for (let i = 1; i < 3; i++) for (let j = 0; j < i; j++) if (Math.abs(xs[i] - xs[j]) < 110) xs[i] = clamp(xs[j] + (xs[j] < (a.x0 + a.x1) / 2 ? 140 : -140), a.x0 + 40, a.x1 - 40);
    const order = [0, 1, 2].sort(() => Math.random() - .5), realIdx = Math.floor(rand(0, 3));
    this.figs = xs.map((x, i) => ({ x, face: x < px ? 1 : -1, at: order[i] * (this.enrage ? .22 : .3), state: 'wait', t: 0, real: i === realIdx, hit: false }));
    const rf = this.figs[realIdx];
    this.teleport(rf.x, this.groundY); this.alpha = 1; this.face = rf.face;
    for (const f of this.figs) if (!f.real) Particles.burst(f.x, this.feet - 40, 10, { color: '#f4fff8', glow: true, max: 180 });
    this.setState('mirageTele'); sfx('warn');
  }

  draw(c) {
    const hard = this.hard, t = this.t, gy = this.groundY;
    // 텔레그래프
    const tl = this.tele;
    if (this.race) drawHeRace(c, this);
    if (tl && tl.type === 'slash') drawHeSlashTele(c, this.cx, gy, this.face, tl, t, this.arena);
    if (tl && tl.type === 'waves') drawHeWaveTele(c, this.cx + this.face * 40, this.face > 0 ? this.arena.x1 : this.arena.x0, gy, this.face, tl, t);
    if (tl && tl.type === 'twin') drawHeTwinTele(c, this.cx + this.face * 34, gy, this.face, this.twinGreen, clamp(this.st / HE_TWIN.tele, 0, 1), t, this.arena);
    if (this.twinPath && this.state === 'twinFire') drawHeTwinTele(c, this.twinPath.x0, gy, this.twinPath.dir, this.twinPath.greenFirst, 1, t, this.arena);
    if (tl && tl.type === 'ret') drawHeReturnTele(c, tl.x0, tl.turn, gy, this.face, tl, t);
    if (tl && tl.type === 'line') {
      const k = .5 + Math.sin(this.t * 30) * .3;
      c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 4; c.shadowColor = '#7dffa8'; c.shadowBlur = 14;
      c.setLineDash([24, 12]); c.beginPath(); c.moveTo(tl.x0, tl.y); c.lineTo(tl.x1, tl.y); c.stroke(); c.restore();
      c.fillStyle = `rgba(125,255,168,${k * .15})`; c.fillRect(tl.x0, tl.y - 40, tl.x1 - tl.x0, 70);
      if (tl.arrows) { // 진행 방향 화살표
        const d = sign(tl.x1 - tl.x0); c.save(); c.fillStyle = `rgba(230,255,240,${.5 + k * .4})`;
        for (let i = 1; i <= 4; i++) { const ax = lerp(tl.x0, tl.x1, i / 5); c.beginPath(); c.moveTo(ax + d * 14, tl.y); c.lineTo(ax - d * 6, tl.y - 12); c.lineTo(ax - d * 6, tl.y + 12); c.closePath(); c.fill(); }
        c.restore();
      }
    }
    if (tl && tl.type === 'mark') {
      const k = .5 + Math.sin(this.t * 25) * .4;
      c.save(); c.globalAlpha = .35 + k * .3;
      if (tl.steal) drawHelte(c, tl.x, tl.y, this.face, { t: this.t, swing: .5, glow: true });
      else drawHelte(c, tl.x, tl.y - 230, this.face, { t: this.t, swing: 1, glow: true });
      c.restore();
      c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 3; c.shadowColor = '#7dffa8'; c.shadowBlur = 12;
      ell(c, tl.x, tl.y - 2, 60, 10); c.stroke();
      if (!tl.steal) { c.beginPath(); c.moveTo(tl.x, tl.y - 210); c.lineTo(tl.x, tl.y - 20); c.setLineDash([8, 8]); c.stroke(); }
      c.restore();
      if (tl.left) heLabel(c, '남은 습격 ' + tl.left, tl.x, tl.y - 100, '#c8ffd9', 15);
      if (tl.scroll) { // 두루마리가 먼저 날아가 습격 지점을 알린다
        const s = tl.scroll, kk = easeOut(s.k), tx = tl.x, ty = tl.steal ? tl.y - 70 : tl.y - 210;
        const sx = lerp(s.from.x, tx, kk), sy = lerp(s.from.y, ty, kk) - Math.sin(kk * Math.PI) * 60;
        drawScroll(c, sx, sy, kk * 6.28 * (kk < 1 ? 1 : 0), this.t);
      }
    }
    if (tl && tl.type === 'sky') { // 하늘 베기 예고: 바닥 틈은 초록(안전), 위쪽은 붉은 줄무늬가 차오른다 (그림자·블러 없이 면과 선으로만)
      const ar = this.arena, k = clamp(this.st / HE_SKY.tele, 0, 1), gapY = gy - HE_SKY.gap, rise = 640 * easeOut(k), W2 = ar.x1 - ar.x0;
      c.save();
      c.fillStyle = `rgba(255,60,70,${.08 + .12 * k})`; c.fillRect(ar.x0, gapY - rise, W2, rise);
      c.beginPath(); c.rect(ar.x0, gapY - rise, W2, rise); c.clip(); // 붉은 줄무늬 (사선)
      c.strokeStyle = `rgba(255,90,100,${.2 + .35 * k})`; c.lineWidth = 7; c.beginPath();
      for (let x = ar.x0 - 640; x < ar.x1; x += 30) { c.moveTo(x, gapY); c.lineTo(x + 640, gapY - 640); }
      c.stroke(); c.restore();
      const pulse = .5 + Math.sin(this.t * 14) * .5;
      c.fillStyle = `rgba(90,235,140,${.26 + .12 * pulse})`; c.fillRect(ar.x0, gapY, W2, HE_SKY.gap); // 안전한 틈
      c.fillStyle = 'rgba(190,255,210,.95)'; c.fillRect(ar.x0, gapY - 1.5, W2, 3);
      c.fillStyle = `rgba(230,255,240,${.45 + .4 * k})`; // 진행 방향 화살표
      for (let i = 1; i <= 5; i++) { const ax = lerp(ar.x0, ar.x1, tl.dir > 0 ? i / 6 : 1 - i / 6), ay = gapY - 70; c.beginPath(); c.moveTo(ax + tl.dir * 16, ay); c.lineTo(ax - tl.dir * 8, ay - 13); c.lineTo(ax - tl.dir * 8, ay + 13); c.closePath(); c.fill(); }
      const pl = World.player;
      if (pl) { // "엎드려!(↓)"
        c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,25,20,.85)';
        const tx = clamp(pl.cx, ar.x0 + 60, ar.x1 - 60), ty = gy - 104 - (Math.sin(this.t * 10) > 0 ? 2 : 0);
        c.strokeText('엎드려!(↓)', tx, ty); c.fillStyle = '#c8ffd9'; c.fillText('엎드려!(↓)', tx, ty);
      }
    }
    if (tl && tl.type === 'cad') { // 카두케우스 파동 예고: 낮은 선 + 높은 선
      const k = clamp(this.st / .6, 0, 1), d = this.face, x0 = this.cx + d * 40, x1 = d > 0 ? this.arena.x1 : this.arena.x0;
      c.save(); c.shadowColor = '#7dffa8'; c.shadowBlur = 10; c.lineWidth = 3; c.setLineDash([14, 10]);
      for (const [yy, lab] of [[gy - 22, this.waveLow ? '① 점프' : '② 점프'], [gy - 84, this.waveLow ? '② 낮게' : '① 낮게']]) {
        c.strokeStyle = `rgba(125,255,168,${.25 + .6 * k})`; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
        c.setLineDash([]); c.fillStyle = `rgba(230,255,240,${.5 + .4 * Math.sin(this.t * 18)})`; c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillText(lab, x0 + d * 90, yy - 8); c.setLineDash([14, 10]);
      }
      c.restore();
    }
    // 분신 (환영): 본체와 똑같이 그린다. 본체에만 깃털이 달린다.
    if (hard && this.figs.length) {
      const hint = this.state === 'mirageTele';
      for (const f of this.figs) {
        if (f.state === 'gone') continue;
        if (f.state === 'wait' || hint) { // 달려들 방향 예고선
          const d = f.face, k = .4 + Math.sin(t * 24) * .25; c.save(); c.strokeStyle = `rgba(125,255,168,${k})`; c.lineWidth = 3; c.setLineDash([12, 10]); c.shadowColor = '#7dffa8'; c.shadowBlur = 8;
          c.beginPath(); c.moveTo(f.x, gy - 30); c.lineTo(f.x + d * 340, gy - 30); c.stroke(); c.restore();
        }
        if (!f.real) {
          drawShadow(c, f.x, gy, 20);
          const st = { t, run: f.state === 'run', swing: f.state === 'slash' ? clamp(f.t / .14, 0, 1) : undefined, glow: f.state === 'slash', dash: false, alpha: 1 };
          drawHelte(c, f.x, this.feet, f.face, st); drawHermesGear(c, f.x, this.feet, f.face, t, f.state === 'run');
        }
      }
    }
    // 잔상
    for (const f of this.after) {
      c.save(); c.globalAlpha = f.a * .95; c.translate(f.x, f.feet); c.scale(f.face, 1);
      c.drawImage(heGhost(f.dash, f.swing), -100, -130, 200, 170);
      c.restore();
    }
    if (this.alpha > .05) drawShadow(c, this.cx, this.groundY, 20);
    const st = { t: this.t, run: this.running, dash: this.dashing, glow: this.glow, swing: this.swing, ready: this.ready, alpha: this.alpha, flash: this.flashT > 0, down: this.down };
    if (this.down) {
      c.save(); c.translate(this.cx, this.feet); c.rotate(-.22 * this.face);
      drawHelte(c, 0, 10, this.face, st); c.restore();
    } else drawHelte(c, this.cx, this.feet, this.face, st);
    if (this.state === 'slash') drawHeSlashArc(c, this.cx, this.feet, this.face, clamp(this.st / HE_SLASH.dur, 0, 1), this.slashN);
    if (this.state === 'raceWin') drawHeDaze(c, this.cx, this.y - 14, t, 1 - this.st / HE_RACE.stun);
    if (this.hasteN && !this.down && this.alpha > .5) drawHeHaste(c, this.cx, this.feet, this.face, t, this.hasteN);
    // 보스 도전: 헤르메스 장비 (날개 모자 · 날개 신발 · 카두케우스) + 상태 표시
    if (hard && !this.down && this.alpha > .05) {
      c.save(); c.globalAlpha = this.alpha;
      drawHermesGear(c, this.cx, this.feet, this.face, t, this.running || this.dashing);
      const casting = this.state === 'cadTele' || this.state === 'cadFire' || this.state === 'twinTele' || this.state === 'twinFire';
      if (casting) drawCaduceus(c, this.cx + this.face * 30, this.feet - 4, 84, t, this.state === 'cadFire' || this.state === 'twinFire' ? .5 : Math.min(1, this.st / .6));
      else { c.save(); c.translate(this.cx, this.feet - 30); c.rotate(this.face * -.9); drawCaduceus(c, -this.face * 10, 0, 56, t, 0); c.restore(); } // 등에 멘 지팡이
      if (this.state === 'mirageTele' || this.state === 'mirageStrike') { const rf = this.figs.find(f => f.real); if (rf && rf.state !== 'done') heFeather(c, this.cx, this.feet - 112, t); }
      c.restore();
      if (this.stealT > 0) { // 훔친 날개 신발이 헬테 옆에 떠 있다
        const bx = this.cx + Math.cos(t * 4) * 34, by = this.feet - 96 + Math.sin(t * 4) * 8;
        c.save(); c.translate(bx, by); c.shadowColor = '#e9c46a'; c.shadowBlur = 14; c.fillStyle = '#e9c46a'; c.fillRect(-9, -3, 18, 8); c.fillStyle = '#f4fff8'; c.beginPath(); c.moveTo(-6, -3); c.quadraticCurveTo(-16, -14, -22, -10); c.quadraticCurveTo(-14, -6, -9, 0); c.closePath(); c.fill(); c.restore();
        const p = World.player;
        if (p) { // 플레이어 머리 위: 대시 봉인 표시
          c.save(); c.translate(p.cx, p.y - 46); c.fillStyle = 'rgba(20,10,10,.8)'; c.beginPath(); c.arc(0, 0, 13, 0, 6.3); c.fill(); c.strokeStyle = '#ff6a6a'; c.lineWidth = 2.5; c.stroke();
          c.fillStyle = '#ffd1d1'; c.font = '900 12px sans-serif'; c.textAlign = 'center'; c.fillText('Shift', 0, 4); c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 9); c.stroke();
          c.fillStyle = '#ffe08a'; c.font = '700 11px sans-serif'; c.fillText('헬테를 때려 되찾기 ' + this.stealT.toFixed(1) + 's', 0, -20); c.restore();
        }
      }
    }
    // 연타 회피 게이지 (머리 위 6칸) + 사라진 자리에 남는 가득 찬 게이지
    if (!this.down && (this.alpha > .3 || this.state === 'evade') && this.gv.some(v => v > 0)) drawHeEvadeGauge(c, this.cx, this.gaugeY(), this.gv, this.gp, this.gv.filter(v => v >= 1).length, this.state === 'evade', t);
    if (this.gGhost) { c.save(); c.globalAlpha = clamp(this.gGhost.t / .5, 0, 1); drawHeEvadeGauge(c, this.gGhost.x, this.gGhost.y, [1, 1, 1, 1, 1, 1], [0, 0, 0, 0, 0, 0], 6, true, t); c.restore(); }
  }
}

// 칼바람 검기 (초승달 모양)
function drawWave(c, b) {
  const d = sign(b.vx);
  c.save(); c.translate(b.cx, b.cy); c.scale(d, 1);
  c.shadowColor = '#7dffa8'; c.shadowBlur = 16;
  c.fillStyle = 'rgba(125,255,168,.9)';
  c.beginPath(); c.arc(0, 0, 22, -Math.PI / 2, Math.PI / 2); c.arc(-8, 0, 18, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
  c.fillStyle = 'rgba(230,255,240,.9)';
  c.beginPath(); c.arc(2, 0, 16, -Math.PI / 2.4, Math.PI / 2.4); c.arc(-4, 0, 14, Math.PI / 2.4, -Math.PI / 2.4, true); c.closePath(); c.fill();
  c.restore();
}

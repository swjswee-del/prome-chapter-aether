'use strict';
// ===== 물리 · 엔티티 =====
const GRAV = 2200;

// 몸체 이동 + 충돌 (e: {x,y,w,h,vx,vy}) — x,y는 히트박스 좌상단
function moveBody(e, dt, opt = {}) {
  // 블링크 대시(2600px/s) · 낮은 프레임레이트에서도 얇은 벽을 뚫지 않도록 이동량이 크면 나눠서 처리
  const d = Math.max(Math.abs(e.vx), Math.abs(e.vy)) * dt;
  const n = d > 24 ? Math.min(10, Math.ceil(d / 24)) : 1;
  if (n === 1) return moveBody1(e, dt, opt);
  let grounded = false, wall = false;
  for (let i = 0; i < n; i++) { moveBody1(e, dt / n, opt); grounded = grounded || e.onGround; wall = wall || !!e.hitWall; }
  e.onGround = grounded; if (wall) e.hitWall = true;
}
function moveBody1(e, dt, opt = {}) {
  const L = World;
  e.onGround = false;
  // X
  e.x += e.vx * dt;
  for (const s of L.solids) {
    if (overlap(e, s)) {
      if (e.vx > 0) e.x = s.x - e.w; else if (e.vx < 0) e.x = s.x + s.w;
      e.hitWall = true; e.vx = 0;
    }
  }
  // Y
  const prevBottom = e.y + e.h;
  e.y += e.vy * dt;
  for (const s of L.solids) {
    if (overlap(e, s)) {
      if (e.vy > 0) { e.y = s.y - e.h; e.onGround = true; }
      else if (e.vy < 0) e.y = s.y + s.h;
      e.vy = 0;
    }
  }
  if (e.vy >= 0 && !opt.dropThrough) {
    for (const s of L.oneway) {
      if (e.x + e.w > s.x && e.x < s.x + s.w && prevBottom <= s.y + 1 && e.y + e.h >= s.y) {
        e.y = s.y - e.h; e.vy = 0; e.onGround = true;
      }
    }
  }
  if (L.lv.walls !== false) {
    if (e.x < (L.minX ?? 0)) { e.x = L.minX ?? 0; e.vx = 0; }
    if (e.x + e.w > (L.maxX ?? L.lv.w)) { e.x = (L.maxX ?? L.lv.w) - e.w; e.vx = 0; }
  }
}

class Entity {
  constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; this.vx = 0; this.vy = 0; this.t = 0; this.dead = false; this.face = 1; this.flashT = 0; }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get feet() { return this.y + this.h; }
  bubblePos() { return { x: this.cx, y: this.y - 34 }; }
  update(dt) { this.t += dt; this.flashT = Math.max(0, this.flashT - dt); }
  draw(c) { }
}

// ----- 플레이어 (프로메) -----
// 엎드리기: 지상에서 ↓ 를 누르고 있으면 몸이 낮아진다 (낮은 높이의 틈을 지나는 공격을 피한다)
const PLAYER_H = 62, CROUCH_H = 34;
const PLAYER_MAX_HP = 15;   // 프로메 최대 체력 (기존 10 → 15, QA 결과 반영)

// ===== 공격(red) 모듈 확장 상수 — 각 블록은 `[MOD:id] 시작 ~ 끝` 주석으로 코드와 짝을 이룬다 =====
// [MOD:brand] 시작
const BRAND_SEC = 6, BRAND_DMG = 3;                      // 낙인 지속(초) · 폭발 피해(dmgMult 적용 전)
// [MOD:brand] 끝
// [MOD:overload] 시작
const OVL_STAGE_SEC = .5, OVL_OVERHEAT_SEC = .6, OVL_DMG = [1, 3, 5], OVL_MOVE = .5;   // 단계당 충전 · 3단계 후 과열 · 단계별 피해 · 충전 중 이동 배율
const OVL_MAX = OVL_STAGE_SEC * 2 + OVL_OVERHEAT_SEC;    // 충전 시작 후 이 시간이 되면 자동 발사 (1.6초)
const OVL_COL = ['#5ff3ff', '#ffd23c', '#ff4d6d'];       // 1 · 2 · 3단계 색 (링 · 입자 · 탄)
const OVL_STUN = 1.5, OVL_LASER_N = 2, OVL_LASER_DMG = 2; // 3단계: 본탄에 맞으면 기절(초) · 따로 나가는 유도 광선 수와 발당 피해
// 기절 표시: 머리 위를 도는 별
function drawStun(c, e, t) {
  const x = e.cx, y = e.y - 16;
  c.save(); c.fillStyle = '#ffe14d'; c.strokeStyle = '#1b1b3a'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + i * Math.PI * 2 / 3, sx = x + Math.cos(a) * 22, sy = y + Math.sin(a) * 7;
    c.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, q = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r); }
    c.closePath(); c.stroke(); c.fill();
  }
  c.font = font(15, true); c.textAlign = 'center'; c.lineWidth = 4; c.strokeText('기절!', x, y - 14); c.fillText('기절!', x, y - 14);
  c.restore();
}
// [MOD:overload] 끝
// [MOD:skydive] 시작
const SKY_CD = 1.2, SKY_STUN = .35, SKY_R = 110;         // 재사용 · 착지 경직 · 충격파 반경
const SKY_DMG_MIN = 1.5, SKY_DMG_MAX = 4.5, SKY_DMG_PER_PX = .018;   // 낙하 거리(px) x 계수 → 피해, [최소, 최대]
const SKY_V0 = 900, SKY_VMAX = 1700, SKY_ACCEL = 7000;   // 급강하 초기 · 최대 속도 · 가속
// [MOD:skydive] 끝
// [MOD:satellite] 시작
const SAT_MAX = 3, SAT_R = 50, SAT_SPIN = 3.4, SAT_DMG = 1.5, SAT_TICK = .5, SAT_SHOT_DMG = 1.5;   // 최대 수 · 공전 반경 · 각속도(rad/s, 시계방향) · 접촉 피해 · 같은 적 간격 · 소형 탄 피해
// [MOD:satellite] 끝
// [MOD:anvil] 시작
const ANVIL_LIFE = 6, ANVIL_CD = 3, ANVIL_R = 130, ANVIL_DMG = 3, ANVIL_HEAT_MUL = 2;   // 수명 · 재설치 · 파편 반경 · 피해 · 달굼 시 범위 배율
// [MOD:anvil] 끝
// [MOD:caduceus] 시작
const CAD_WIN = .15, CAD_CD = .6, CAD_DMG = 2;           // 반사 입력 창(초) · 성공 후 재사용 · 반사탄 피해
// Bullet 이 아닌 단일 몸체 보스 투사체 (클래스 이름으로 판별 · 반사 순간 같은 그림의 Bullet 으로 바꾼다)
const CAD_CONVERT = ['IfesReflectBolt', 'CheeseBlob', 'HoneyJar', 'LBoomerang', 'PythonArrow', 'LyreNote'];
// [MOD:caduceus] 끝
// [MOD:spread] 시작
const SPREAD_NEAR = 120, SPREAD_FAR = 250, SPREAD_NEAR_MUL = 2, SPREAD_FAR_MUL = .6;   // 근거리/원거리 기준(px) · 피해 배율
// [MOD:spread] 끝
// [MOD:surge] 시작
const SURGE_KING_AT = 5, SURGE_KING_HITS = 3, SURGE_KING_MUL = 2, SURGE_KING_SEC = 8;  // 일격 발동 중첩 · 일격 적중 수 · 배율 · 미사용 시 유지 시간
// [MOD:surge] 끝
// [MOD:clockmag] 시작
const CLK = { n: 6, gap: .12, dmg: .7, hotDmg: 1.4, reload: 1.2, from: .55, to: .72, grace: .12, speed: 1400, life: .6 };   // 탄 수 · 연사 간격 · 발당 피해(보통/강화) · 재장전 초 · 정확 구간(진행도) · 직후 입력 무시(초) · 탄속 · 수명
// [MOD:clockmag] 끝
// [MOD:parasol] 시작
const PARA = { max: 4, front: 44, h: 72, steep: 2 };   // 최대 저장 수 · 우산 앞 끝(몸 중심에서) · 높이 · 내리꽂는 각 한계(|vy| <= |vx| * steep)
// Bullet 이 아니지만 날아와 부딪히는 보스 투사체 (클래스 이름). 새 투사체는 e.blockable = true 로도 표시할 수 있다
const PARA_NAMES = ['HeSleepWave', 'IfesReflectBolt', 'LyreNote', 'PythonArrow', 'LBoomerang', 'HoneyJar', 'CheeseBlob'];
// [MOD:parasol] 끝
// [MOD:rewind] 시작
const REWIND = { back: 3, cd: 30, tap: .3, inv: .4 };   // 되돌아가는 시간 · 재사용 · ↓ 두 번 인정 간격 · 직후 무적
// [MOD:rewind] 끝
// [MOD:coin] 시작
const COIN = { every: 20, dur: 5, toss: .8 };   // 던지는 간격 · 효과 시간 · 도는 연출(초)
// [MOD:coin] 끝
// [MOD:decoy] 시작
const DECOY = { life: 6, cd: 12 };   // 미끼 유지 · 사라진 뒤 재사용
// 조준형 공격이 노리는 가짜 몸 (World.decoy). 피해 판정은 없다
class TeusDecoy {
  constructor(p) { this.w = p.w; this.h = PLAYER_H; this.x = p.x; this.y = p.feet - PLAYER_H; this.face = p.face; this.vx = 0; this.vy = 0; this.dead = false; this.onGround = true; this.crouch = false; this.dashT = 0; }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get feet() { return this.y + this.h; }
}
// [MOD:decoy] 끝
// [MOD:echo] 시작
const ECHO = { life: 3, arm: .15, inv: .25 };   // 잔상 유지 · 대시 직후 귀환 불가 시간 · 귀환 무적
// [MOD:echo] 끝
// [MOD:hook] 시작
const HOOK = { up: 330, side: 260, speed: 1100 };   // 걸 수 있는 높이 · 가로 거리 · 끌려가는 속도
// [MOD:hook] 끝
// [MOD:steam] 시작
const STEAM = { charge: .6, keep: .3, vy: -1080, sticky: -800, inv: .35 };   // 압력 충전 · ↓ 를 뗀 뒤 유지 · 도약 속도(보통/꿀) · 무적
// [MOD:steam] 끝
// 벽 박차기 (모듈이 아닌 기본 이동): 공중에서 벽 쪽 방향키를 누르면 미끄러지고, 점프하면 반대로 차고 나간다. 착지 전까지 같은 방향 벽은 한 번만
const WALL = { slide: 140, vx: 380, vy: -720, lock: .18, grace: .12 };   // 미끄러지는 최대 속도 · 박차는 속도 · 방향키 무시 시간 · 벽에서 떨어진 뒤 인정 시간
// [MOD:redbolt] 시작
// 게임 마스터 숨김 모듈 (G.gmCombo, Shift+M 토글): A = 5연격(부채꼴 + 낙뢰, 5타 대지 가르기), S = 추적 광선. 재사용 대기 없음. MODULES 에는 없다.
const REDBOLT = {
  hits: 5, dmg: 1, reach: 1.5, fanHalf: .5, fanTilt: .2,                       // 연타: 타수 · 베기 피해 · 사거리 배율 · 부채꼴 반각 · 타마다 번갈아 기우는 각
  strikeDmg: 1, strikeDelay: .1,                                                // 하늘 낙뢰: 피해 · 예고 시간
  waveDmg: 6, waveSpeed: 1100, waveH0: 90, waveH1: 220, waveGrow: 700, waveBlades: 4, waveGap: 40, waveScar: .6,   // 대지 가르기: 적 하나당 총 피해 · 속도 · 높이(시작 → 최대) · 최대 높이까지 거리 · 갈래 수 · 갈래 간격 · 균열이 남는 시간
  laserN: 8, laserDmg: 1, laserLife: 2, laserCD: .35, laserFan: 2.4, laserSpeed: 620, laserMax: 32,   // 추적 광선: 발수 · 피해 · 수명 · 재발사 간격 · 퍼지는 각 · 초속 · 동시 존재 상한
  sparkCap: 220,                                                                // 파티클이 이보다 많으면 불꽃을 더 만들지 않는다
};
// [MOD:redbolt] 끝
class Player extends Entity {
  constructor(x, y) {
    super(x, y, 24, PLAYER_H);
    this.crouch = false; this.crK = 0;
    this.ctrl = true; this.hp = PLAYER_MAX_HP; this.maxHp = PLAYER_MAX_HP;
    this.jumpsUsed = 0; this.glide = false; this.glideArmed = false;
    this.dashT = 0; this.dashCD = 0; this.airDash = 1;
    this.atk = null; this.comboWin = 0; this.comboStep = 0;
    this.shootT = 0; this.skillCD = 0; this.skillMax = 1; this.readyT = 0;
    this.invT = 0; this.hurtT = 0; this.climb = null;
    this.blinkT = 3; this.stat = { combo3: 0, dash: 0, djump: 0, glideT: 0, pierce: 0, jumpOver: 0 };
    this.coyote = 0; this.jumpBuf = 0; this.stepT = 0; this.knock = 0;
    // 모듈 효과 상태 (장면 이동 · 재도전 시 항상 깨끗하게 시작)
    this.boostT = 0; this.surge = 0; this.surgeT = 0; this.dodgeWin = 0; this.stickyT = 0; this.honeyT = 0;
    this.barrier = false; this.barrierT = undefined; this.repairT = 8; this.drainN = 0; this.windLift = false; this.downed = false; this.dashSpd = 920;
    // 공격 모듈 확장 상태 (위성 수 · 일격 대기 · 급강하 · 모루/반사 재사용)
    this.sats = 0; this.satA = 0; this.satCd = new Map(); this.kingN = 0; this.kingT = 0;
    this.koT = 0; this.dive = null; this.diveStun = 0; this.skyCD = 0; this.anvilCD = 0; this.cadCD = 0;
    // 아이디어 모듈 상태
    this.clip = CLK.n; this.clipHot = false; this.reload = null; this.fireCD = 0;
    this.guard = 0; this.guardFx = 0;
    this.hist = []; this.rewCD = 0; this.downTap = 0;
    this.coinT = COIN.every; this.coinToss = 0; this.coinHeads = false; this.coinGood = 0; this.coinBad = 0;
    this.decoyT = 0; this.decoyCD = 0; this.echo = null; this.hook = null; this.hookUsed = false; this.steamP = 0; this.steamKeep = 0;
    this.wallDir = 0; this.wallT = 0; this.wallLock = 0; this.kicked = 0; this.sliding = false; this.riseT = 0;
  }
  // 엎드리기/일어서기. 일어설 자리가 막혀 있으면(낮은 천장) 계속 엎드려 있는다. 발 위치는 그대로.
  setCrouch(on) {
    if (on === this.crouch) return;
    if (on) { this.y += PLAYER_H - CROUCH_H; this.h = CROUCH_H; this.crouch = true; return; }
    const r = { x: this.x, y: this.y - (PLAYER_H - CROUCH_H), w: this.w, h: PLAYER_H };
    if (World.solids.some(s => overlap(r, s))) return;
    this.y = r.y; this.h = PLAYER_H; this.crouch = false;
  }
  get canDouble() { return !!(G.flags && G.flags.boots) || World.mode === 'bossrush'; } // 부츠 업그레이드(훈련장) 이후 상시
  dmgMult() { return (this.boostT > 0 ? 2 : 1) * this.coinMul() * (1 + .12 * (this.surge || 0)) * (Mods.has('moonwake') && this.hp <= this.maxHp / 2 && World.mode !== 'tutorial' ? 1.2 : 1); }
  cdMult() { return Mods.has('gaze') ? .6 : 1; }
  heal(n, col = '#6dff9a') { if (this.hp >= this.maxHp) return; this.hp = Math.min(this.maxHp, this.hp + n); sfx('pickup'); for (let i = 0; i < 10; i++) Particles.add({ x: this.cx + rand(-14, 14), y: this.cy + rand(-20, 20), vy: -rand(40, 100), life: .7, size: 4, color: col, glow: true }); }
  // 공격 적중 시 모듈 효과
  onHit(e, kind) {
    // [MOD:surge] 시작
    if (Mods.has('surge')) {
      if (kind === 'melee' && this.kingN > 0) this.kingN--; // 왕의 일격 대기 중이면 근접 적중 1회 소모
      this.surge = Math.min(SURGE_KING_AT, (this.surge || 0) + 1); this.surgeT = 2.5;
      if (this.surge >= SURGE_KING_AT) { this.surge = 0; this.kingN = SURGE_KING_HITS; this.kingT = SURGE_KING_SEC; sfx('taunt'); UI.bubble(this, '왕의 일격!', 1); World.add(new ModRing(this.cx, this.cy, 70, '#ffd36a', .4)); }
    }
    // [MOD:surge] 끝
    if (Mods.has('solar') && !e.dead) { e.burnT = 2; e.burnAcc = e.burnAcc || 0; }
    if (Mods.has('drain') && kind === 'melee') {
      this.drainN = (this.drainN || 0) + 1;
      if (this.drainN >= 5) {
        this.drainN = 0;
        if (World.mode !== 'tutorial' && this.hp < this.maxHp && !this.downed) { this.hp++; sfx('pickup'); for (let i = 0; i < 12; i++) Particles.add({ x: e.cx + rand(-10, 10), y: e.cy + rand(-20, 20), vx: (this.cx - e.cx) * 2.5, vy: (this.cy - e.cy) * 2.5, life: .45, size: 4, color: '#a78bff', glow: true }); }
      }
    }
    if (Mods.has('blast') && kind === 'shot') World.add(new Blast(e.cx, e.cy, e));
    // [MOD:brand] 시작
    if (Mods.has('brand') && !e.dead) { if (kind === 'shot') this.brandMark(e); else if (kind === 'melee') this.brandBurst(e); }
    // [MOD:brand] 끝
    // [MOD:satellite] 시작
    if (Mods.has('satellite') && kind === 'melee' && this.atk && this.atk.fin && !this.atk.satGiven) {
      this.atk.satGiven = true;
      if (this.sats < SAT_MAX) { this.sats++; sfx('ready'); World.add(new ModRing(this.cx, this.cy, 56, '#cfe2ff', .3)); }
    }
    // [MOD:satellite] 끝
  }
  // 근접 공격 피해 배율: 군주의 위광 「왕의 일격」 대기 중이면 x2
  kingMul() { return Mods.has('surge') && this.kingN > 0 ? SURGE_KING_MUL : 1; }
  // 근접 공격 시작. gm = 게임 마스터 5연격([MOD:redbolt]). 마지막 타(fin)는 기존 3타처럼 길고 강하다
  startAtk(step, gm) {
    const spd = Mods.has('twin') ? .67 : 1, fin = gm ? step === REDBOLT.hits : step === 3;
    this.atk = { step, gm, fin, t: 0, dur: (fin ? .34 : .24) * spd, hit: new Set(), landed: false };
    this.comboStep = step; this.comboWin = .55; this.glide = false;
    if (this.onGround) this.vx = this.face * (fin ? 260 : 120);
    sfx(fin ? 'slash3' : 'slash');
  }
  // [MOD:redbolt] 시작
  // 노릴 수 있는 적 (가까운 순). 안 보이는 대상(unseen) · 피해가 안 들어가는 대상은 제외해 위치가 드러나거나 허비되지 않게 한다
  redTargets(x = this.cx, y = this.cy) {
    return World.ents.filter(e => e.hittable && !e.dead && !e.unseen && !e.invul && !e.down && e.state !== 'downed' && e.state !== 'repair' && !(e.active === false && e.showBar !== undefined))
      .sort((a, b) => Math.hypot(a.cx - x, a.cy - y) - Math.hypot(b.cx - x, b.cy - y));
  }
  redStrike() { const t = this.redTargets()[0]; if (t) World.add(new RedStrike(t)); }
  redSwing(a, reach) {
    World.add(new RedFan(this.cx + this.face * 10, this.y + 28, this.face, reach, a.fin ? 0 : (a.step % 2 ? -1 : 1) * REDBOLT.fanTilt));
    this.redStrike();
    if (a.fin) { World.add(new RedQuake(this.cx + this.face * 20, this.feet, this.face)); sfx('cannon'); sfx('quake'); World.shake(9, .35); World.hitstop = Math.max(World.hitstop, .06); }
  }
  fireRed() {
    const n = REDBOLT.laserN, mx = this.cx + this.face * 26, my = this.y + 20, tg = this.redTargets(), fwd = this.face > 0 ? 0 : Math.PI;
    for (let i = 0; i < n; i++) World.add(new RedLaser(mx, my, fwd, fwd + (i / (n - 1) - .5) * REDBOLT.laserFan, tg.length ? tg[i % tg.length] : null));
    const all = World.ents.filter(e => e instanceof RedLaser && !e.dead);
    for (let i = 0; i < all.length - REDBOLT.laserMax; i++) all[i].dead = true;
    this.redStrike();
    this.skillCD = this.skillMax = REDBOLT.laserCD; this.shootT = .22; sfx('shot');
  }
  // [MOD:redbolt] 끝
  // [MOD:brand] 시작
  brandMark(e) {
    if (e.brand && !e.brand.dead) { e.brand.life = BRAND_SEC; return; } // 중복 부여 금지: 시간만 갱신
    e.brand = World.add(new BrandMark(e));
  }
  brandBurst(e) {
    const m = e.brand; if (!m || m.dead) return;
    const h0 = e.hp; e.hurt(BRAND_DMG * this.dmgMult(), this, {});
    if (e.hp === h0 && !e.dead) return; // 무적 등으로 피해가 들어가지 않았으면 낙인을 아낀다
    m.dead = true; e.brand = null; sfx('boom'); World.add(new ModRing(e.cx, e.cy, 60, '#b48cff', .35));
    Particles.burst(e.cx, e.cy, 12, { color: '#b48cff', glow: true, max: 280 });
  }
  // [MOD:brand] 끝
  // [MOD:overload] 시작
  // 발사 판정: 집중 시간이 찰 때까지 S 를 누르고 있으면 충전으로 넘어간다 (도중에 떼면 기존 저격)
  overloadStep(a, ctl, dt) {
    if (!a.charging && !Input.held('skill')) a.up = true;
    if (!a.charging && !a.up && a.t >= a.dur && ctl) { a.charging = true; a.charge = 0; a.stage = 1; sfx('ready'); }
    if (!a.charging) return a.t >= a.dur;
    a.charge += dt;
    const st = Math.min(3, 1 + Math.floor(a.charge / OVL_STAGE_SEC));
    if (st > a.stage) { a.stage = st; sfx(st === 3 ? 'warn' : 'ready'); World.add(new ModRing(this.cx + this.face * 62, this.y + 17, 40 + st * 8, OVL_COL[st - 1], .3)); }
    return !Input.held('skill') || a.charge >= OVL_MAX;
  }
  // 3단계 발사: 본탄과 따로 게임 마스터 광선처럼 휘어 따라가는 광선 2발
  fireOverloadLasers(x, y) {
    const tg = this.redTargets(), fwd = this.face > 0 ? 0 : Math.PI;
    for (let i = 0; i < OVL_LASER_N; i++) World.add(new RedLaser(x, y, fwd, fwd + (i / (OVL_LASER_N - 1) - .5) * REDBOLT.laserFan, tg.length ? tg[i % tg.length] : null, OVL_LASER_DMG));
  }
  // 총구 쪽 코어 충전 링 (단계별 색 · 3단계는 과열 경고로 깜박임)
  drawCharge(c) {
    const a = this.aim, x = this.cx + this.face * 62, y = this.y + 17, st = a.stage, hot = st === 3 && a.charge > OVL_STAGE_SEC * 2;
    const col = hot && Math.floor(this.t * 14) % 2 ? '#ffffff' : OVL_COL[st - 1];
    const into = st === 3 ? clamp((a.charge - OVL_STAGE_SEC * 2) / OVL_OVERHEAT_SEC, 0, 1) : (a.charge % OVL_STAGE_SEC) / OVL_STAGE_SEC;
    c.save(); c.lineCap = 'round';
    c.globalAlpha = .9; c.fillStyle = col; c.beginPath(); c.arc(x, y, 3 + st * 2.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#0b2f36'; c.lineWidth = 5; c.globalAlpha = .5; c.beginPath(); c.arc(x, y, 12 + st * 5, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3; c.globalAlpha = 1; c.beginPath(); c.arc(x, y, 12 + st * 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * into); c.stroke();
    c.font = font(11, true); c.textAlign = 'center'; c.fillStyle = col; c.fillText(hot ? '과열!' : '코어 ' + st + '단', x, y - 24 - st * 5);
    c.restore();
  }
  // [MOD:overload] 끝
  // [MOD:skydive] 시작
  nearLadder() { return World.ladders.some(lad => this.cx > lad.x - 6 && this.cx < lad.x + lad.w + 6 && this.y + this.h > lad.y - 2 && this.y < lad.y + lad.h); }
  diveLand() {
    const d = this.dive, dist = Math.max(0, this.feet - d.feet0), dmg = clamp(dist * SKY_DMG_PER_PX, SKY_DMG_MIN, SKY_DMG_MAX) * this.dmgMult();
    this.dive = null; this.diveStun = SKY_STUN; this.skyCD = SKY_CD; this.vx = 0; this.lastDive = { dist, dmg };
    sfx('boom'); World.shake(8, .22); World.hitstop = Math.max(World.hitstop, .04);
    World.add(new ModRing(this.cx, this.feet - 4, SKY_R, '#7ffcff', .35, .3));
    Particles.burst(this.cx, this.feet - 4, 16, { color: '#cbb', max: 320, g: 500 });
    for (const e of World.ents) if (e.hittable && !e.dead && Math.hypot(e.cx - this.cx, e.cy - this.feet) < SKY_R + e.w / 2) { e.hurt(dmg, { cx: this.cx }, { kb: 300 }); this.onHit(e, 'sky'); }
  }
  // [MOD:skydive] 끝
  // [MOD:satellite] 시작
  updateSats(dt) {
    if (!Mods.has('satellite')) { this.sats = 0; return; }
    this.satA += SAT_SPIN * dt; // 캔버스 좌표에서 각도가 늘어나는 쪽 = 시계방향
    for (const [e, t] of this.satCd) { if (t - dt <= 0 || e.dead) this.satCd.delete(e); else this.satCd.set(e, t - dt); }
    if (this.downed || !this.sats) return;
    for (let i = 0; i < this.sats; i++) {
      const an = this.satA + i * Math.PI * 2 / this.sats, sx = this.cx + Math.cos(an) * SAT_R, sy = this.cy + Math.sin(an) * SAT_R, box = { x: sx - 12, y: sy - 12, w: 24, h: 24 };
      for (const e of World.ents) {
        if (!e.hittable || e.dead || this.satCd.has(e) || !overlap(box, e)) continue;
        this.satCd.set(e, SAT_TICK); e.hurt(SAT_DMG * this.dmgMult(), this, {}); this.onHit(e, 'sat');
        Particles.burst(sx, sy, 4, { color: '#cfe2ff', glow: true, max: 160 });
      }
    }
  }
  fireSats() {
    const n = this.sats, mx = this.cx + this.face * 40, my = this.y + 29;
    this.sats = 0; this.skillCD = this.skillMax = .9 * this.cdMult(); this.shootT = .25; sfx('shot');
    const bonus = this.takeGuard();
    for (let i = 0; i < n; i++) World.add(new PlayerPellet(mx, my, this.face, n === 1 ? 0 : (i / (n - 1) - .5) * .4, { dmg: SAT_SHOT_DMG, color: '#cfe2ff', life: .5, bonus }));
  }
  drawSats(c) {
    for (let i = 0; i < this.sats; i++) {
      const an = this.satA + i * Math.PI * 2 / this.sats, sx = this.cx + Math.cos(an) * SAT_R, sy = this.cy + Math.sin(an) * SAT_R, r = 11;
      c.save(); c.translate(sx, sy); c.rotate(an);
      c.fillStyle = 'rgba(207,226,255,.25)'; c.beginPath(); c.arc(0, 0, r + 5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(-r * 1.5, -r * .6, -r * 1.5, r * .6, 0, r); c.bezierCurveTo(-r * .5, r * .5, -r * .5, -r * .5, 0, -r); c.closePath();
      c.fillStyle = '#eef4ff'; c.strokeStyle = '#1b2a55'; c.lineWidth = 2; c.stroke(); c.fill();
      c.restore();
    }
  }
  // [MOD:satellite] 끝
  // [MOD:caduceus] 시작
  // 반사 가능한 적 투사체: Bullet(드론 · 오큘러스 · 로나스 화살 · 헬테 파동탄) · CAD_CONVERT 목록 · reflectable 표시가 있는 것
  isReflectable(e) { return !e.dead && !e.reflected && (e.constructor === Bullet || e.reflectable === true || CAD_CONVERT.includes(e.constructor.name)); }
  asReflectBullet(e) {
    if (!CAD_CONVERT.includes(e.constructor.name)) return e;
    const r = Math.max(6, Math.min(e.w, e.h) / 2 - 2), y = Math.min(e.cy, (World.lv.ground ?? 1e9) - r - 2);
    const draw = (c, b) => { e.x = b.cx - e.w / 2; e.y = b.cy - e.h / 2; e.vx = b.vx; e.vy = b.vy; e.t = b.t; if (e.dir !== undefined) e.dir = sign(b.vx); if (e.trail) e.trail.length = 0; e.draw(c); };
    e.dead = true;
    return World.add(new Bullet(e.cx, y, 0, 0, { r, draw }));
  }
  tryReflect() {
    if (!Mods.has('caduceus') || this.cadCD > 0 || this.downed || this.climb) return;
    const sc = World.slowT > 0 ? SHADOW_SLOW_RATE : 1, pb = { x: this.x - 8, y: this.y - 8, w: this.w + 16, h: this.h + 16 };
    let n = 0;
    for (const e of [...World.ents]) {
      if (!this.isReflectable(e)) continue;
      const vx = e.vx || (e.dir || 0) * 340, vy = e.vy || 0; // 리라 음표는 vx 없이 dir 로 움직인다
      let hit = false;
      for (let k = 0; k <= 3 && !hit; k++) { const t = CAD_WIN * k / 3 * sc; hit = overlap({ x: e.x + vx * t, y: e.y + vy * t, w: e.w, h: e.h }, pb); }
      if (!hit) continue;
      let tgt = null, bd = 1e9; // 가장 가까운 적을 향해, 없으면 온 길로 되돌려 보낸다
      for (const t of World.ents) if (t.hittable && !t.dead && !t.invul) { const d = Math.hypot(t.cx - e.cx, t.cy - e.cy); if (d < bd) { bd = d; tgt = t; } }
      const sp = Math.hypot(vx, vy) || 300, m = this.asReflectBullet(e), an = tgt ? Math.atan2(tgt.cy - m.cy, tgt.cx - m.cx) : Math.atan2(-vy, -vx);
      m.vx = Math.cos(an) * sp; m.vy = Math.sin(an) * sp; m.g = 0; m.reflected = true; m.ally = true; m.life = Math.max(m.life || 0, 1.5); n++;
    }
    if (!n) return;
    this.cadCD = CAD_CD; World.hitstop = Math.max(World.hitstop, .05); sfx('blink'); UI.bubble(this, '반사!', .8);
    World.add(new ModRing(this.cx, this.cy, 64, '#ffd65a', .35)); Particles.burst(this.cx, this.cy, 12, { color: '#ffd65a', glow: true, max: 300 });
  }
  // [MOD:caduceus] 끝
  // 아이디어 모듈의 시간 흐름 (대시 · 사다리 · 급강하 중에도 흐른다)
  modTick(dt) {
    const fighting = (World.mode === 'battle' || World.mode === 'bossrush') && !this.downed;
    this.wallLock = Math.max(0, this.wallLock - dt); this.riseT = Math.max(0, this.riseT - dt);
    // [MOD:clockmag] 시작
    this.fireCD = Math.max(0, this.fireCD - dt);
    if (this.reload) { this.reload.t += dt; if (this.reload.t >= this.reload.dur) this.loadClip(false); }
    // [MOD:clockmag] 끝
    // [MOD:parasol] 시작
    this.guardFx = Math.max(0, this.guardFx - dt); if (!Mods.has('parasol')) this.guard = 0;
    // [MOD:parasol] 끝
    // [MOD:rewind] 시작
    this.rewCD = Math.max(0, this.rewCD - dt); this.downTap = Math.max(0, this.downTap - dt);
    if (Mods.has('rewind') && !this.downed) {
      this.hist.push({ t: this.t, x: this.x, feet: this.feet, hp: this.hp });
      while (this.hist.length > 1 && this.t - this.hist[0].t > REWIND.back) this.hist.shift();
    } else this.hist.length = 0;
    // [MOD:rewind] 끝
    // [MOD:coin] 시작
    if (Mods.has('coin') && fighting) {
      this.coinGood = Math.max(0, this.coinGood - dt); this.coinBad = Math.max(0, this.coinBad - dt);
      if (this.coinToss > 0) {
        this.coinToss -= dt;
        if (this.coinToss <= 0) {
          this.coinToss = 0;
          if (this.coinHeads) { this.coinGood = COIN.dur; sfx('pickup'); UI.bubble(this, '앞면! 피해 2배', 1.2); }
          else { this.coinBad = COIN.dur; sfx('warn'); UI.bubble(this, '뒷면… 받는 피해 +1', 1.2); }
        }
      } else { this.coinT -= dt; if (this.coinT <= 0) { this.coinT = COIN.every; this.coinToss = COIN.toss; this.coinHeads = Math.random() < .5; sfx('beep'); } }
    } else { this.coinT = COIN.every; this.coinToss = 0; this.coinGood = 0; this.coinBad = 0; }
    // [MOD:coin] 끝
    // [MOD:decoy] 시작
    this.decoyCD = Math.max(0, this.decoyCD - dt);
    if (this.decoyT > 0) {
      this.decoyT -= dt;
      if (this.decoyT <= 0 || !Mods.has('decoy') || !fighting || (World.boss && World.boss.down)) this.recallDecoy();
    }
    // [MOD:decoy] 끝
    // [MOD:echo] 시작
    if (this.echo) { this.echo.t -= dt; if (this.echo.t <= 0 || !Mods.has('echo')) this.echo = null; }
    // [MOD:echo] 끝
  }
  // [MOD:clockmag] 시작
  loadClip(hot) { this.clip = CLK.n; this.clipHot = hot; this.reload = null; sfx('ready'); }
  clockSkill() {
    const r = this.reload;
    if (r) {
      if (r.t < CLK.grace || r.tried) return; // 마지막 발을 누르던 연타는 봐 준다
      const k = r.t / r.dur;
      if (k >= CLK.from && k <= CLK.to) { this.loadClip(true); UI.bubble(this, '정확해! 강화 탄창', 1.1); World.add(new ModRing(this.cx, this.cy, 70, '#ffd36a', .45)); }
      else { r.tried = true; sfx('close'); }
      return;
    }
    if (this.fireCD > 0 || this.clip <= 0) return;
    const hot = this.clipHot, bonus = this.takeGuard();
    this.clip--; this.fireCD = CLK.gap; this.shootT = .16; sfx('shot');
    World.add(new PlayerPellet(this.cx + this.face * 40, this.y + (this.crouch ? 16 : 29), this.face, 0, { dmg: hot ? CLK.hotDmg : CLK.dmg, color: hot ? '#ffd27a' : '#cfefff', life: CLK.life, speed: CLK.speed, pierce: hot, bonus }));
    if (this.clip === 0) { const dur = CLK.reload * this.cdMult(); this.reload = { t: 0, dur, tried: false }; this.clipHot = false; }
  }
  drawClip(c) {
    const x = this.cx, y = this.y - 14, r = this.reload;
    c.save();
    if (r) {
      const w = 56, k = clamp(r.t / r.dur, 0, 1);
      c.fillStyle = '#1b1b3a'; c.fillRect(x - w / 2 - 2, y - 2, w + 4, 11);
      c.fillStyle = '#3a4566'; c.fillRect(x - w / 2, y, w, 7);
      c.fillStyle = r.tried ? '#6b6f86' : '#ffd36a'; c.fillRect(x - w / 2 + w * CLK.from, y, w * (CLK.to - CLK.from), 7);
      c.fillStyle = '#ffffff'; c.fillRect(x - w / 2 + w * k - 1.5, y - 3, 3, 13);
    } else {
      for (let i = 0; i < CLK.n; i++) {
        c.fillStyle = '#1b1b3a'; c.fillRect(x - 26 + i * 9, y, 8, 9);
        c.fillStyle = i < this.clip ? (this.clipHot ? '#ffd36a' : '#bfefff') : '#4a5272'; c.fillRect(x - 24.5 + i * 9, y + 1.5, 5, 6);
      }
    }
    c.restore();
  }
  // [MOD:clockmag] 끝
  // [MOD:parasol] 시작
  parasolUp() { return Mods.has('parasol') && this.crouch && !this.downed && !this.hidden; }
  parasolBox() { return { x: this.face > 0 ? this.cx - 2 : this.cx - PARA.front, y: this.feet - PARA.h, w: PARA.front + 2, h: PARA.h }; }
  isProjectile(e) { return !e.dead && !e.reflected && !e.ally && (e instanceof Bullet || e.blockable === true || PARA_NAMES.includes(e.constructor.name)); }
  // 정면: 몸 앞쪽에서, 프로메 쪽으로, 너무 가파르지 않게 날아오는 것
  fromFront(x, vx, vy) { return vx * this.face < 0 && Math.abs(vy) <= Math.abs(vx) * PARA.steep && (x - this.cx) * this.face > -6; }
  blockFx(x, y) {
    this.guard = Math.min(PARA.max, this.guard + 1); this.guardFx = .18; sfx('close');
    Particles.burst(x, y, 10, { color: '#9fe8ff', glow: true, max: 240 });
  }
  tryBlock(e) {
    if (!this.parasolUp() || !e || typeof e.update !== 'function' || !this.isProjectile(e)) return false;
    if (!this.fromFront(e.cx, e.vx || (e.dir || 0) * 340, e.vy || 0)) return false;
    e.dead = true; this.blockFx(e.cx, e.cy); return true;
  }
  // 우산에 닿은(이번 프레임에 닿을) 투사체를 지운다. 보스가 배열로 들고 있는 것(아르제안의 번개창 · 항아리 정령)도 같은 규칙
  guardStep(dt) {
    if (!this.parasolUp()) return;
    const box = this.parasolBox();
    for (const e of World.ents) {
      if (!this.isProjectile(e)) continue;
      const vx = e.vx || (e.dir || 0) * 340, vy = e.vy || 0;
      if (overlap(e, box) || overlap({ x: e.x + vx * dt, y: e.y + vy * dt, w: e.w, h: e.h }, box)) this.tryBlock(e);
    }
    const b = World.boss; if (!b) return;
    const inBox = (x, y) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
    for (const z of b.zb || []) {
      if (z.state !== 'fly' || z.refl || z.hit || !this.fromFront(z.cx, z.vx, z.vy)) continue;
      const ux = Math.cos(z.ang) * z.len / 2, uy = Math.sin(z.ang) * z.len / 2;
      if (![-1, -.5, 0, .5, 1].some(k => inBox(z.cx + ux * k, z.cy + uy * k) || inBox(z.cx + ux * k + z.vx * dt, z.cy + uy * k + z.vy * dt))) continue;
      z.state = 'burst'; z.t = 0; this.blockFx(this.cx + this.face * PARA.front, clamp(z.cy + uy, box.y, box.y + box.h));
    }
    const g = b.zgc && b.zgc.cur;
    for (const w of (g && g.ws) || []) if (!w.gone && w.t >= .9 && inBox(w.x, w.y) && (w.x - this.cx) * this.face > -6) { w.gone = true; this.blockFx(w.x, w.y); }
  }
  // 막아서 모은 힘: 다음 원거리 공격에 더한다. { v } 를 여러 탄이 함께 들면 먼저 맞은 탄이 쓴다
  takeGuard() { const v = this.guard; this.guard = 0; return v ? { v } : null; }
  drawParasol(c) {
    if (this.parasolUp()) {
      c.save(); c.translate(this.cx + this.face * (this.guardFx > 0 ? 11 : 14), this.feet - 36); c.rotate(this.face * Math.PI / 2);
      drawOpenCanopy(c, { t: this.t }); c.restore();
    }
    if (this.guard > 0) {
      c.save(); const x = this.cx - (this.guard - 1) * 6, y = this.feet + 9;
      for (let i = 0; i < this.guard; i++) { c.fillStyle = '#9fe8ff'; c.strokeStyle = '#1b1b3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + i * 12, y - 6); c.lineTo(x + i * 12 + 5, y); c.lineTo(x + i * 12, y + 6); c.lineTo(x + i * 12 - 5, y); c.closePath(); c.stroke(); c.fill(); }
      c.restore();
    }
  }
  // [MOD:parasol] 끝
  // [MOD:rewind] 시작
  // 돌아갈 곳: 3초 안의 가장 오래된 기록 중 지금 지형에 끼지 않는 것
  rewindSpot() { return this.hist.find(h => !World.solids.some(s => overlap({ x: h.x, y: h.feet - PLAYER_H, w: this.w, h: PLAYER_H }, s))); }
  rewind() {
    const h = this.rewindSpot(); if (!h) return false;
    const from = { x: this.cx, y: this.cy };
    this.crouch = false; this.h = PLAYER_H; this.x = h.x; this.y = h.feet - PLAYER_H; this.hp = h.hp;
    this.vx = 0; this.vy = 0; this.dashT = 0; this.atk = null; this.cancelAim(); this.dive = null; this.hook = null; this.glide = false; this.knock = 0; this.stickyT = 0;
    this.invT = Math.max(this.invT, REWIND.inv); this.rewCD = REWIND.cd; this.hist.length = 0;
    sfx('blink'); UI.flash('#9fd0ff', .18); UI.bubble(this, '되감기!', .9);
    World.add(new ModRing(from.x, from.y, 56, '#9fd0ff', .35)); World.add(new ModRing(this.cx, this.cy, 70, '#ffd36a', .45));
    return true;
  }
  drawRewindMark(c) {
    if (!Mods.has('rewind') || this.rewCD > 0 || !(World.mode === 'battle' || World.mode === 'bossrush')) return;
    const h = this.hist[0]; if (!h || Math.hypot(h.x - this.x, h.feet - this.feet) < 30) return;
    const x = h.x + this.w / 2, y = h.feet - 30, a = this.t * 3;
    c.save(); c.globalAlpha = .5; c.strokeStyle = '#ffd36a'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.moveTo(x, y); c.lineTo(x + Math.sin(-a) * 8, y - Math.cos(-a) * 8); c.moveTo(x, y); c.lineTo(x + 5, y); c.stroke();
    c.restore();
  }
  // [MOD:rewind] 끝
  // [MOD:decoy] 시작
  placeDecoy() {
    const d = new TeusDecoy(this), t = World.teus;
    World.decoy = d; this.decoyT = DECOY.life;
    t.mode = 'goto'; t.target = this.decoySpot = { x: d.cx, y: d.cy - 6 };
    sfx('beep'); UI.bubble(t, '여기는 내가 맡을게!', 1.2);
  }
  recallDecoy() {
    if (World.teus && World.teus.target === this.decoySpot) World.teus.follow();
    if (World.decoy) World.decoy = null;
    this.decoyT = 0; this.decoyCD = DECOY.cd; sfx('close');
  }
  drawDecoy(c) {
    const d = World.decoy; if (!d || !(this.decoyT > 0)) return;
    const r = 30 + Math.sin(this.t * 7) * 3;
    c.save(); c.strokeStyle = '#ff7a86'; c.lineWidth = 2.5; c.globalAlpha = .85;
    c.beginPath(); c.arc(d.cx, d.cy - 6, r, 0, Math.PI * 2);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(d.cx + Math.cos(a) * (r - 6), d.cy - 6 + Math.sin(a) * (r - 6)); c.lineTo(d.cx + Math.cos(a) * (r + 8), d.cy - 6 + Math.sin(a) * (r + 8)); }
    c.stroke(); c.globalAlpha = 1; c.fillStyle = '#ffd6da'; c.font = font(12, true); c.textAlign = 'center'; c.fillText('미끼 ' + Math.ceil(this.decoyT), d.cx, d.cy - 48);
    c.restore();
  }
  // [MOD:decoy] 끝
  // [MOD:echo] 시작
  // 잔상으로 귀환 (성공하면 true). 대시가 봉인되어 대시 재사용이 평소보다 길면 돌아갈 수 없다
  echoBack() {
    const e = this.echo;
    if (!e || !Mods.has('echo') || e.t > ECHO.life - ECHO.arm || this.dashCD > .46) return false;
    if (World.solids.some(s => overlap({ x: e.x, y: e.feet - this.h, w: this.w, h: this.h }, s))) return false;
    Particles.burst(this.cx, this.cy, 14, { color: '#9fd0ff', glow: true, max: 300 });
    this.x = e.x; this.y = e.feet - this.h; this.vx = 0; this.vy = 0; this.dashT = 0; this.dashCD = .45; this.invT = Math.max(this.invT, ECHO.inv);
    this.atk = null; this.cancelAim(); this.glide = false; this.hook = null; this.echo = null;
    sfx('blink'); World.add(new ModRing(this.cx, this.cy, 70, '#9fd0ff', .4));
    return true;
  }
  drawEcho(c) {
    const e = this.echo; if (!e) return;
    const x = e.x + this.w / 2;
    c.save(); c.globalAlpha = .22 + .16 * (e.t / ECHO.life) + (e.t < .7 && Math.floor(this.t * 12) % 2 ? .15 : 0);
    drawProme(c, x, e.feet, e.face, { t: 0, boots: this.canDouble });
    c.globalAlpha = .8; c.strokeStyle = '#9fd0ff'; c.lineWidth = 3; c.beginPath(); c.arc(x, e.feet - 78, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (e.t / ECHO.life)); c.stroke();
    c.restore();
  }
  // [MOD:echo] 끝
  // [MOD:hook] 시작
  findHook() {
    let best = null, bd = 1e9;
    for (const s of World.oneway) {
      const rise = this.feet - s.y; if (rise < 30 || rise > HOOK.up) continue;
      const hx = clamp(this.cx + this.face * 40, s.x + 14, s.x + s.w - 14), dx = hx - this.cx;
      if (Math.abs(dx) > HOOK.side) continue;
      const d = Math.hypot(dx, rise) + (dx * this.face < -40 ? 200 : 0);
      if (d < bd) { bd = d; best = { s, off: hx - s.x, t: 0 }; }
    }
    return best;
  }
  hookStep(dt) {
    const k = this.hook; k.t += dt;
    const tx = k.s.x + k.off, ty = k.s.y, dx = tx - this.cx, dy = ty - this.feet, d = Math.hypot(dx, dy), step = HOOK.speed * dt * clamp(k.t / .08, .3, 1);
    this.vx = 0; this.vy = 0;
    if (!World.oneway.includes(k.s) || k.t > 1) { this.hook = null; return; }
    const ox = this.x, oy = this.y;
    if (d <= step) { this.x = tx - this.w / 2; this.y = ty - this.h; this.hook = null; this.onGround = true; sfx('land'); Particles.burst(this.cx, this.feet, 8, { color: '#cbb', max: 140, g: 300 }); }
    else { this.x += dx / d * step; this.y += dy / d * step; }
    if (World.solids.some(s => overlap(this, s))) { this.x = ox; this.y = oy; this.hook = null; }
  }
  drawHook(c) {
    const k = this.hook; if (!k) return;
    const x = k.s.x + k.off, y = k.s.y + 4;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#1b1b3a'; c.lineWidth = 5; c.beginPath(); c.moveTo(this.cx, this.y + 22); c.lineTo(x, y); c.stroke();
    c.strokeStyle = '#cfd8ee'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#1b1b3a'; c.lineWidth = 6; c.beginPath(); c.arc(x, y + 2, 7, 0, Math.PI); c.stroke(); c.strokeStyle = '#f4cf55'; c.lineWidth = 3; c.stroke();
    c.restore();
  }
  // [MOD:hook] 끝
  // [MOD:steam] 시작
  steamReady() { return Mods.has('steam') && this.steamKeep > 0; }
  steamStep(dt) {
    if (!Mods.has('steam')) { this.steamP = 0; this.steamKeep = 0; return; }
    if (this.crouch) {
      const was = this.steamP;
      this.steamP = Math.min(1, this.steamP + dt / STEAM.charge);
      if (this.steamP >= 1) { this.steamKeep = STEAM.keep; if (was < 1) sfx('ready'); }
      if (Math.random() < dt * 20 * (.4 + this.steamP)) Particles.add({ x: this.cx + rand(-18, 18), y: this.feet - 4, vx: rand(-90, 90), vy: -rand(10, 60), life: .45, size: rand(3, 4 + 4 * this.steamP), color: 'rgba(230,240,255,.6)' });
    } else { this.steamKeep = Math.max(0, this.steamKeep - dt); if (this.steamKeep <= 0) this.steamP = 0; }
  }
  steamJump() {
    this.setCrouch(false);
    this.vy = this.stickyT > 0 ? STEAM.sticky : STEAM.vy; this.invT = Math.max(this.invT, STEAM.inv); this.riseT = .4; this.steamP = 0; this.steamKeep = 0;
    sfx('boom'); World.shake(5, .15); Particles.burst(this.cx, this.feet, 24, { color: 'rgba(240,248,255,.85)', max: 340, g: 200, size: 8 });
  }
  drawSteam(c) {
    if (!(this.steamP > 0)) return;
    const w = 40, x = this.cx - w / 2, y = this.feet + 5;
    c.save(); c.fillStyle = '#1b1b3a'; c.fillRect(x - 2, y - 2, w + 4, 9);
    c.fillStyle = this.steamP >= 1 ? (Math.floor(this.t * 12) % 2 ? '#ffffff' : '#ffd36a') : '#bfe8ff'; c.fillRect(x, y, w * this.steamP, 5);
    c.restore();
  }
  // [MOD:steam] 끝
  // 붙어 있는 벽의 방향 (-1 왼쪽 · 1 오른쪽 · 0 없음): 아레나 · 맵 경계와 단단한 벽
  wallSide() {
    const L = World;
    for (const d of [-1, 1]) {
      if (L.lv.walls !== false && (d < 0 ? this.x <= (L.minX ?? 0) + 1 : this.x + this.w >= (L.maxX ?? L.lv.w) - 1)) return d;
      const probe = { x: d < 0 ? this.x - 2 : this.x + this.w, y: this.y + 8, w: 2, h: this.h - 24 };
      if (L.solids.some(s => overlap(probe, s))) return d;
    }
    return 0;
  }
  coinMul() { return this.coinGood > 0 ? 2 : 1; }
  // HUD 의 모듈 상태 한 줄 (없으면 빈 글자)
  modStatus() {
    const out = [];
    if (Mods.has('rewind')) out.push(this.rewCD > 0 ? `되감기 ${Math.ceil(this.rewCD)}초` : '↓↓ 되감기');
    if (Mods.has('decoy')) out.push(this.decoyT > 0 ? `미끼 ${Math.ceil(this.decoyT)}초 (C 회수)` : this.decoyCD > 0 ? `미끼 ${Math.ceil(this.decoyCD)}초` : 'C 테우스 미끼');
    if (Mods.has('coin') && (World.mode === 'battle' || World.mode === 'bossrush')) out.push(this.coinGood > 0 ? `앞면 ${Math.ceil(this.coinGood)}초` : this.coinBad > 0 ? `뒷면 ${Math.ceil(this.coinBad)}초` : `동전 ${Math.max(0, Math.ceil(this.coinT))}초`);
    if (Mods.has('parasol') && this.guard > 0) out.push(`우산 +${this.guard}`);
    return out.join(' · ');
  }
  // [MOD:coin] 시작
  drawCoin(c) {
    if (!(this.coinToss > 0 || this.coinGood > 0 || this.coinBad > 0)) return;
    const tossing = this.coinToss > 0, k = tossing ? 1 - this.coinToss / COIN.toss : 1;
    const x = this.cx, y = this.y - (tossing ? 28 + Math.sin(k * Math.PI) * 54 : 34), head = tossing ? Math.cos(k * 30) > 0 : this.coinGood > 0;
    c.save(); c.translate(x, y); c.scale(tossing ? Math.max(.15, Math.abs(Math.cos(k * 30))) : 1, 1);
    c.fillStyle = head ? '#ffd36a' : '#9aa0b8'; c.strokeStyle = '#1b1b3a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#1b1b3a'; c.font = font(12, true); c.textAlign = 'center'; c.fillText(head ? '앞' : '뒤', 0, 4.5);
    c.restore();
  }
  // [MOD:coin] 끝
  bubblePos() { return { x: this.cx, y: this.y - 26 }; }
  // 기절: sec 초 동안 조작 불가 (중력·피격은 그대로). 보스 기믹에서 호출한다
  stun(sec) { if (this.downed) return; this.koT = Math.max(this.koT, sec); this.dashT = 0; this.vx = 0; this.atk = null; this.cancelAim(); this.hook = null; this.steamP = 0; this.steamKeep = 0; sfx('warn'); }
  update(dt) {
    super.update(dt);
    this.surgeT = Math.max(0, (this.surgeT || 0) - dt); if (this.surgeT <= 0) this.surge = 0;
    this.boostT = Math.max(0, (this.boostT || 0) - dt); this.dodgeWin = Math.max(0, (this.dodgeWin || 0) - dt); this.dropT = Math.max(0, (this.dropT || 0) - dt);
    // [MOD:timers] 시작 (공격 모듈 확장 재사용 대기 · 일격 유지 시간)
    this.skyCD = Math.max(0, this.skyCD - dt); this.anvilCD = Math.max(0, this.anvilCD - dt); this.cadCD = Math.max(0, this.cadCD - dt);
    if (this.kingN > 0) { this.kingT -= dt; if (this.kingT <= 0) this.kingN = 0; }
    // [MOD:timers] 끝
    this.modTick(dt);
    // 보조 모듈: 방벽 · 수리 · 크림치즈허니
    const fighting = (World.mode === 'battle' || World.mode === 'bossrush') && !this.downed;
    if (Mods.has('barrier') && fighting) { if (!this.barrier) { this.barrierT = (this.barrierT ?? 15) - dt; if (this.barrierT <= 0) { this.barrier = true; this.barrierT = 15; sfx('open'); } } } else this.barrier = false;
    if (Mods.has('repair') && fighting && this.hp < this.maxHp) { this.repairT = (this.repairT ?? 8) - dt; if (this.repairT <= 0) { this.repairT = 8; this.heal(1); } } else this.repairT = 8;
    if (this.honeyT > 0) { this.honeyT -= dt; if (this.honeyT <= 0 && Mods.has('honeyheal') && fighting) this.heal(1, '#ffb43d'); }
    for (const e of World.ents) {
      if (!(e.burnT > 0) || e.dead) continue;
      e.burnT -= dt; e.burnAcc += dt;
      if (Math.random() < dt * 24) Particles.add({ x: e.cx + rand(-e.w / 3, e.w / 3), y: e.y + rand(0, e.h * .6), vx: rand(-15, 15), vy: -rand(50, 110), life: .45, size: rand(3, 5), color: Math.random() < .5 ? '#ff9a3c' : '#ffd05a', glow: true });
      if (e.burnAcc >= 1) { e.burnAcc -= 1; if (e.hittable && !(e.active === false && e.showBar !== undefined)) e.hurt(1, { cx: e.cx }, {}); }
    }
    if (this.koT > 0) { this.koT -= dt; this.atk = null; this.cancelAim(); this.hook = null; this.glide = false; this.glideArmed = false; this.jumpBuf = 0; }
    const I = Input, ctl = this.ctrl && !UI.busy() && !this.downed && !(this.koT > 0);
    this.invT = Math.max(0, this.invT - dt); this.hurtT = Math.max(0, this.hurtT - dt);
    this.dashCD = Math.max(0, this.dashCD - dt);
    if (this.skillCD > 0 && !this.aim) { this.skillCD = Math.max(0, this.skillCD - dt); if (this.skillCD === 0) { this.readyT = .35; sfx('ready'); } }
    this.readyT = Math.max(0, this.readyT - dt);
    this.shootT = Math.max(0, this.shootT - dt); this.comboWin = Math.max(0, this.comboWin - dt);
    this.blinkT -= dt; if (this.blinkT < -0.12) this.blinkT = rand(2, 4);
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.aim && !ctl) this.cancelAim(); // 대화 · 모듈 창 · 컷신으로 조작이 막히면 조준도 취소 (자동 발사 방지)
    // [MOD:satellite] 시작
    this.updateSats(dt);
    // [MOD:satellite] 끝
    const L = ctl && I.held('left'), R = ctl && I.held('right');
    if (ctl && I.hit('jump')) this.jumpBuf = .12;
    // [MOD:rewind] 시작
    if (Mods.has('rewind') && ctl && I.hit('down') && !this.climb && !this.nearLadder()) {
      if (this.downTap > 0 && this.rewCD <= 0 && this.rewind()) { this.downTap = 0; return; }
      this.downTap = REWIND.tap;
    }
    // [MOD:rewind] 끝
    // [MOD:decoy] 시작
    if (Mods.has('decoy') && ctl && I.hit('decoy') && (World.mode === 'battle' || World.mode === 'bossrush')) {
      if (this.decoyT > 0) this.recallDecoy(); else if (this.decoyCD <= 0) this.placeDecoy(); else sfx('close');
    }
    // [MOD:decoy] 끝

    // 사다리
    if (this.climb) {
      this.setCrouch(false); this.hook = null; this.steamP = 0; this.steamKeep = 0;
      const lad = this.climb;
      this.vx = 0; this.vy = 0;
      if (ctl && I.held('up')) this.vy = -230;
      if (ctl && I.held('down')) this.vy = 230;
      this.x = lad.x + lad.w / 2 - this.w / 2;
      this.y += this.vy * dt;
      this.climbMoving = this.vy !== 0;
      if (this.y + this.h < lad.y + 4 && this.vy < 0) { this.y = lad.y - this.h; this.climb = null; }
      else if (this.y + this.h > lad.y + lad.h && this.vy > 0 && !lad.open) { this.climb = null; }
      if (ctl && this.jumpBuf > 0) { this.climb = null; this.vy = -520; this.jumpBuf = 0; this.vx = (R - L) * 260; }
      if (this.climb) return;
    }
    // [MOD:skydive] 시작
    // 착지 경직: 이동 · 공격 불가 (피해는 받는다). 사다리 검사보다 앞에 두어 경직 중 사다리로 빠져나가지 못한다
    if (this.diveStun > 0) {
      this.diveStun -= dt; this.atk = null; this.cancelAim(); this.vx *= Math.pow(.0005, dt); this.vy += GRAV * dt;
      moveBody(this, dt); return;
    }
    // 발동: 공중 + ↓ + A. 사다리 근처(사다리를 잡는 범위)에서는 ↓ 가 사다리 잡기이므로 발동하지 않는다
    if (Mods.has('skydive') && ctl && !this.dive && !this.onGround && this.skyCD <= 0 && I.held('down') && I.hit('attack') && !this.nearLadder()) {
      this.dive = { t: 0, feet0: this.feet }; this.vx = 0; this.vy = Math.max(this.vy, SKY_V0); this.dashT = 0; this.glide = false; this.glideArmed = false;
      this.atk = null; this.cancelAim(); this.jumpBuf = 0; sfx('dash');
    }
    if (this.dive) {
      const d = this.dive; d.t += dt;
      this.vx = 0; this.vy = Math.min(SKY_VMAX, Math.max(this.vy, SKY_V0) + SKY_ACCEL * dt); this.dashT = 0; this.glide = false; this.atk = null;
      moveBody(this, dt, { dropThrough: this.dropT > 0 });
      if (this.onGround) this.diveLand();
      else if (d.t > 3 || this.y > World.lv.h + 200) { this.dive = null; this.skyCD = SKY_CD; }
      return;
    }
    // [MOD:skydive] 끝
    for (const lad of World.ladders) {
      const near = this.cx > lad.x - 6 && this.cx < lad.x + lad.w + 6 && this.y + this.h > lad.y - 2 && this.y < lad.y + lad.h;
      if (near && ctl && ((I.held('up') && this.y + this.h > lad.y + 6) || (I.held('down') && this.y + this.h < lad.y + lad.h - 6))) { this.climb = lad; this.atk = null; this.cancelAim(); this.glide = false; return; }
    }

    // [MOD:hook] 시작
    if (this.hook) { this.hookStep(dt); return; }
    // [MOD:hook] 끝

    // 엎드리기 (지상에서 ↓, 공격 · 조준 · 대시 중에는 풀림)
    this.setCrouch(ctl && I.held('down') && this.onGround && !this.atk && !this.aim && this.dashT <= 0);
    this.crK += ((this.crouch ? 1 : 0) - this.crK) * Math.min(1, dt * 18);
    // [MOD:parasol] 시작
    if (this.parasolUp()) { if (L && !R) this.face = -1; if (R && !L) this.face = 1; this.guardStep(dt); }
    // [MOD:parasol] 끝
    // [MOD:steam] 시작
    this.steamStep(dt);
    // [MOD:steam] 끝
    // [MOD:echo] 시작
    if (ctl && I.hit('dash') && this.echoBack()) { World.onPlayerDash && World.onPlayerDash(); return; }
    // [MOD:echo] 끝
    // [MOD:hook] 시작
    if (Mods.has('hook') && ctl && I.hit('dash') && I.held('up') && !this.onGround && !this.hookUsed && this.dashCD <= 0) {
      const k = this.findHook();
      if (k) { this.hook = k; this.hookUsed = true; this.dashCD = .45; this.dashT = 0; this.atk = null; this.cancelAim(); this.glide = false; this.glideArmed = false; this.stat.dash++; sfx('aim'); sfx('dash'); World.onPlayerDash && World.onPlayerDash(); return; }
    }
    // [MOD:hook] 끝

    // 대시
    if (ctl && I.hit('dash') && this.dashCD <= 0 && (this.onGround || this.airDash > 0)) {
      const blink = Mods.has('blink');
      // [MOD:echo] 시작
      if (Mods.has('echo')) this.echo = { x: this.x, feet: this.feet, face: this.face, t: ECHO.life };
      // [MOD:echo] 끝
      this.dashT = blink ? .09 : .18; this.dashCD = blink ? .35 : .45; this.invT = Math.max(this.invT, blink ? .3 : .22); this.dashSpd = blink ? 2600 : 920; this.dodgeWin = .3;
      if (!this.onGround) this.airDash--;
      if (blink) { sfx('blink'); for (let i = 0; i < 12; i++) Particles.add({ x: this.cx + rand(-10, 10), y: this.y + rand(0, 60), vx: rand(-40, 40), vy: rand(-40, 40), life: .35, size: 4, color: '#9dffb8', glow: true }); }
      if (L) this.face = -1; if (R) this.face = 1;
      this.atk = null; this.cancelAim(); this.glide = false; this.stat.dash++; sfx('dash');
      World.onPlayerDash && World.onPlayerDash();
    }
    if (this.dashT > 0) {
      this.dashT -= dt; this.vx = this.face * (this.dashSpd || 920); this.vy = 0;
      if (this.dashT <= 0) this.vx = this.face * 300; // 대시가 끝나면 미끄러지지 않게
      if (Math.random() < .8) Particles.add({ x: this.cx - this.face * 10, y: this.y + rand(10, 55), vx: -this.face * 60, life: .25, size: 4, color: 'rgba(95,243,255,.8)' });
      moveBody(this, dt);
      return;
    }

    // 좌우 이동
    this.stickyT = Math.max(0, (this.stickyT || 0) - dt);
    const speed = (this.stickyT > 0 ? 150 : 300) * (Mods.has('swift') ? 1.35 : 1) * (this.glide && Mods.has('gale') ? 1.7 : 1) * (this.aim && this.aim.charging ? OVL_MOVE : 1), accel = this.onGround ? 3200 : 2000;
    let want = (R ? 1 : 0) - (L ? 1 : 0);
    if ((this.atk && this.onGround) || (this.aim && !this.aim.charging) || this.crouch) want = 0;
    if (this.knock > 0) { this.knock -= dt; }
    else if (!(this.wallLock > 0)) {
      const target = want * speed;
      if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt);
      else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);
    }
    if (want && !this.atk && !this.aim && !(this.wallLock > 0)) this.face = want;

    // 하향 점프: 공중에 뜬 발판 위에서 ↓ + 점프
    if (ctl && this.jumpBuf > 0 && I.held('down') && this.onGround && this.onOneway() && !this.steamReady()) {
      this.dropT = .22; this.y += 3; this.vy = 160; this.onGround = false; this.coyote = 0; this.jumpBuf = 0; sfx('step');
      Particles.burst(this.cx, this.feet, 5, { color: '#cbb', max: 70, g: 300 });
    }
    // 점프 · 더블점프 · 활공
    if (this.onGround) { this.coyote = .1; this.jumpsUsed = 0; this.airDash = Mods.has('blink') ? 2 : 1; this.glideArmed = false; this.hookUsed = false; this.kicked = 0; }
    else this.coyote -= dt;
    // 벽 박차기: 공중에서 벽 쪽으로 밀며 떨어지는 동안 미끄러진다
    const wd = this.onGround || !ctl ? 0 : this.wallSide();
    this.sliding = !!wd && (wd < 0 ? L && !R : R && !L) && this.vy > 0 && wd !== this.kicked;
    if (this.sliding) { this.wallDir = wd; this.wallT = WALL.grace; } else this.wallT = this.onGround ? 0 : Math.max(0, this.wallT - dt);
    if (this.jumpBuf > 0) {
      // [MOD:steam] 시작
      if (this.coyote > 0 && this.steamReady()) { this.coyote = 0; this.jumpsUsed = 1; this.jumpBuf = 0; this.steamJump(); }
      else
      // [MOD:steam] 끝
      if (this.coyote <= 0 && this.wallT > 0) {
        const d = this.wallDir;
        this.vy = this.stickyT > 0 ? WALL.vy * .75 : WALL.vy; this.vx = -d * WALL.vx; this.face = -d; this.wallLock = WALL.lock; this.knock = 0;
        this.kicked = d; this.wallT = 0; this.sliding = false; this.jumpsUsed = 1; this.jumpBuf = 0; this.glide = false; this.glideArmed = false; sfx('djump');
        Particles.burst(d < 0 ? this.x : this.x + this.w, this.cy + 10, 10, { color: '#cbb', max: 200, g: 300 });
      }
      else if (this.coyote > 0) { this.vy = this.stickyT > 0 ? -560 : -760; this.coyote = 0; this.jumpsUsed = 1; this.jumpBuf = 0; sfx('jump'); Particles.burst(this.cx, this.feet, 6, { color: '#cbb', max: 90, g: 300 }); }
      else {
        this.glideArmed = true; // 공중에서 누르면 활공 준비. 더블 점프를 쓰지 않았다면 입력을 남겨 두어, 착지 직전에 누른 점프가 착지 즉시 이어지게 한다(점프 버퍼)
        if (this.canDouble && this.jumpsUsed < 2) {
          this.jumpBuf = 0; this.vy = -680; this.jumpsUsed = 2; this.stat.djump++; sfx('djump');
          for (let i = 0; i < 10; i++) Particles.add({ x: this.cx + rand(-10, 10), y: this.feet, vx: rand(-80, 80), vy: rand(60, 160), life: .35, size: 4, color: '#5ff3ff', glow: true });
        }
      }
    }
    if (!I.held('jump') || !ctl) this.glideArmed = false;
    if (ctl && I.held('jump') && this.vy < 0 && !this.onGround) this.vy += 0; // 가변 점프는 아래에서
    if (!I.held('jump') && this.vy < -300 && !this.onGround && !this.windLift && !(this.riseT > 0)) this.vy += 2600 * dt; // 짧게 누르면 낮게
    this.glide = !this.onGround && this.glideArmed && (this.vy > -60 || this.windLift) && !this.atk && !this.aim;

    // 바람(상승 기류)
    this.windLift = false;
    for (const wz of World.winds) {
      if (overlap(this, wz)) {
        if (this.glide) { this.vy -= wz.power * dt; this.vy = Math.max(this.vy, -(wz.max || 380)); this.windLift = true; }
        else if (wz.always) { this.vy -= wz.always * dt; this.vy = Math.max(this.vy, -160); this.windLift = true; }
      }
    }
    // 중력
    const grav = this.glide ? 560 : GRAV;
    this.vy += grav * dt;
    const maxFall = this.glide ? (Mods.has('gale') ? 56 : 96) : 950;
    if (this.vy > maxFall) this.vy = this.glide ? lerp(this.vy, maxFall, .25) : maxFall;
    if (this.sliding && this.vy > WALL.slide) {
      this.vy = WALL.slide;
      if (Math.random() < dt * 30) Particles.add({ x: this.wallDir < 0 ? this.x : this.x + this.w, y: this.feet - rand(0, 30), vx: -this.wallDir * rand(20, 80), vy: -rand(10, 60), g: 300, life: .35, size: 4, color: '#cbb' });
    }
    if (this.glide) this.stat.glideT += dt;
    if (this.aim && !this.aim.charging && this.vy > 60) this.vy = 60; // 공중 조준 중에는 천천히 떨어짐 (과부하 충전 중에는 제외: 오래 떠 있지 못하게)

    // [MOD:caduceus] 시작
    if (ctl && I.hit('attack') && !this.aim) this.tryReflect();
    // [MOD:caduceus] 끝
    // 공격 (3콤보)
    if (ctl && I.hit('attack') && !this.aim && (!this.atk || (this.atk.t > .16 && !this.atk.gm))) {
      let step = this.comboWin > 0 ? (this.comboStep % 3) + 1 : 1, gm = false;
      // [MOD:redbolt] 시작
      if (G.gmCombo) { step = 1; gm = true; } // A 한 번에 5연격이 자동으로 이어진다
      // [MOD:redbolt] 끝
      this.startAtk(step, gm);
    }
    if (this.atk) {
      const a = this.atk; a.t += dt; a.p = a.t / a.dur;
      if (a.t > a.dur * .2 && a.t < a.dur * .7) {
        const reach = ((a.fin ? 104 : 80) + (Mods.has('twin') ? 22 : 0)) * (a.gm ? REDBOLT.reach : 1);
        const box = { x: this.face > 0 ? this.cx : this.cx - reach, y: this.y - 6, w: reach, h: this.h + 6 };
        // [MOD:redbolt] 시작
        if (a.gm && !a.slashed) { a.slashed = true; this.redSwing(a, reach); }
        // [MOD:redbolt] 끝
        if (a.fin && !a.blast && Mods.has('lboom')) { World.add(new PlayerBoomerang(this.cx + this.face * 30, this.y + 26, this.face)); sfx('slash'); }
        if (a.fin && !a.blast && Mods.has('cannon')) { World.add(new FanBlast(this.cx + this.face * 56, this.y + 30, this.face)); sfx('cannon'); World.shake(7, .18); }
        if (a.fin && !a.blast) { a.blast = true; sfx('shot'); for (let i = 0; i < 8; i++) Particles.add({ x: this.cx + this.face * 70, y: this.y + 30 + rand(-6, 6), vx: this.face * rand(200, 420), vy: rand(-60, 60), life: .25, size: 4, color: '#9ff', glow: true }); }
        for (const e of World.ents) {
          if (e.hittable && !e.dead && !a.hit.has(e) && overlap(box, e)) {
            a.hit.add(e); a.landed = true;
            e.hurt((a.gm ? REDBOLT.dmg : a.fin ? 2 : 1) * this.dmgMult() * this.kingMul(), this, { kb: a.fin ? 380 : 140, combo: a.step });
            this.onHit(e, 'melee');
            World.hitstop = a.fin ? (a.gm ? .06 : .08) : .04;
            if (a.fin) { this.stat.combo3++; World.shake(6, .15); }
          }
        }
        // [MOD:anvil] 시작
        if (a.fin && Mods.has('anvil')) for (const e of World.ents) if (e instanceof ModAnvil && !e.dead && !a.hit.has(e) && overlap(box, e)) { a.hit.add(e); e.detonate(); }
        // [MOD:anvil] 끝
      }
      if (a.t >= a.dur) {
        this.atk = null; this.comboWin = .4;
        // [MOD:redbolt] 시작
        if (a.gm) { if (a.step < REDBOLT.hits) this.startAtk(a.step + 1, true); else this.comboStep = 0; }
        // [MOD:redbolt] 끝
      }
    }
    // [MOD:redbolt] 시작
    // 숨김 모듈이 켜져 있으면 S 는 항상 추적 광선 (모루 · 위성 · 확산탄 · 저격 충전보다 우선, 집중 시간 없음)
    if (G.gmCombo && ctl && I.hit('skill')) { for (const k of KEYMAP.skill) I.pressed[k] = false; if (this.skillCD <= 0 && !this.aim) this.fireRed(); }
    // [MOD:redbolt] 끝
    // [MOD:anvil] 시작
    // 엎드린 채 S: 모루 설치 (최대 1개 · 이미 있으면 교체). 설치하면 S 입력은 소비되어 저격은 나가지 않는다
    if (Mods.has('anvil') && ctl && I.hit('skill') && this.crouch && this.onGround && !this.aim && this.anvilCD <= 0) {
      for (const k of KEYMAP.skill) I.pressed[k] = false;
      for (const e of World.ents) if (e instanceof ModAnvil) e.dead = true;
      World.add(new ModAnvil(clamp(this.cx + this.face * 44, 24, World.lv.w - 24), this.feet)); this.anvilCD = ANVIL_CD;
    }
    // [MOD:anvil] 끝
    // [MOD:clockmag] 시작
    if (Mods.has('clockmag')) { if (ctl && I.hit('skill') && !G.gmCombo) this.clockSkill(); }
    else { this.clip = CLK.n; this.clipHot = false; this.reload = null; }
    // [MOD:clockmag] 끝
    // 원거리 스킬 (관통탄)
    if (ctl && I.hit('skill') && this.skillCD <= 0 && !this.aim && !Mods.has('clockmag')) {
      if (Mods.has('satellite') && this.sats > 0) this.fireSats();
      else if (Mods.has('spread')) {
        this.skillCD = this.skillMax = .9 * this.cdMult(); this.shootT = .25; sfx('shot');
        const bonus = this.takeGuard();
        for (const a of [-.16, -.05, .05, .16]) World.add(new PlayerPellet(this.cx + this.face * 40, this.y + 29, this.face, a, { range: true, bonus }));
      } else {
        this.aim = { t: 0, dur: Mods.has('eclipse') ? .28 : .55 }; this.atk = null; this.skillCD = 1; sfx('aim');
      }
    }
    if (this.aim) {
      const a = this.aim; a.t += dt;
      const mx = this.cx + this.face * 62, my = this.y + 17;
      if (Math.random() < .9) { const ang = rand(0, Math.PI * 2), r = rand(18, 34); Particles.add({ x: mx + Math.cos(ang) * r, y: my + Math.sin(ang) * r, vx: -Math.cos(ang) * r * 4, vy: -Math.sin(ang) * r * 4, life: .22, size: 3, color: a.stage ? OVL_COL[a.stage - 1] : '#9ff', glow: true }); }
      let fire = a.t >= a.dur;
      // [MOD:overload] 시작
      if (Mods.has('overload')) fire = this.overloadStep(a, ctl, dt);
      // [MOD:overload] 끝
      if (fire) {
        this.aim = null; this.skillCD = this.skillMax = .9 * this.cdMult(); this.shootT = .3; UI.flash('#dffcff', .12); this.knock = .12;
        this.vx = -this.face * 230; sfx('snipe'); World.shake(5, .12);
        const shot = World.add(new PlayerShot(mx, my, this.face, a.stage));
        // [MOD:parasol] 시작
        shot.bonus = this.guard; this.guard = 0;
        // [MOD:parasol] 끝
        // [MOD:overload] 시작
        if (a.stage === 3) this.fireOverloadLasers(mx, my);
        // [MOD:overload] 끝
        for (let i = 0; i < 10; i++) Particles.add({ x: mx, y: my, vx: this.face * rand(80, 300), vy: rand(-80, 80), life: .25, size: 3, color: a.stage ? OVL_COL[a.stage - 1] : '#dff', glow: true });
      }
    }

    moveBody(this, dt, { dropThrough: this.dropT > 0 });
    if (this.onGround && Math.abs(this.vx) > 50) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = .26; sfx('step'); } }
    if (this.onGround && !this.wasGround && this.lastVy > 400) { sfx('land'); Particles.burst(this.cx, this.feet, 5, { color: '#bba', max: 80 }); }
    this.wasGround = this.onGround; this.lastVy = this.vy;
    // 화면 밖으로 떨어짐 방지
    if (this.y > World.lv.h + 200) { this.x = World.lastSafe.x; this.y = World.lastSafe.y - 80; this.vy = 0; }
    if (this.onGround) World.lastSafe = { x: this.x, y: this.y };
  }
  // 얇은 발판(one-way) 위에만 서 있는지 (단단한 바닥 위가 아니어야 한다)
  onOneway() {
    const f = this.y + this.h;
    for (const s of World.solids) if (this.x + this.w > s.x && this.x < s.x + s.w && Math.abs(f - s.y) < 3) return false;
    for (const s of World.oneway) if (this.x + this.w > s.x && this.x < s.x + s.w && Math.abs(f - s.y) < 3) return true;
    return false;
  }
  // 조준 취소 (대시 · 피격) → 짧은 쿨다운만 남김
  cancelAim() { if (this.aim) { this.aim = null; this.skillCD = this.skillMax = .25; } }
  // 원거리 공격 링: 집중 게이지(가득 차면 자동 발사) / 쿨타임 / 준비 완료
  drawSkillRing(c) {
    const x = this.cx, y = this.y + 30, r = 44, top = -Math.PI / 2;
    c.save(); c.lineCap = 'round';
    if (this.aim) {
      const k = clamp(this.aim.t / this.aim.dur, 0, 1);
      const rr = r + (1 - k) * 14;
      c.globalAlpha = .35; c.strokeStyle = '#0b2f36'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = .9; c.strokeStyle = k > .92 ? '#ffffff' : '#7ffcff'; c.shadowColor = '#5ff3ff'; c.shadowBlur = 12; c.lineWidth = 3.5;
      c.beginPath(); c.arc(x, y, rr, top, top + Math.PI * 2 * k); c.stroke();
      for (let i = 0; i < 4; i++) { const a = top + i * Math.PI / 2; c.beginPath(); c.moveTo(x + Math.cos(a) * (rr + 4), y + Math.sin(a) * (rr + 4)); c.lineTo(x + Math.cos(a) * (rr + 10), y + Math.sin(a) * (rr + 10)); c.stroke(); }
      c.shadowBlur = 0; c.font = font(11, true); c.textAlign = 'center'; c.fillStyle = '#dffcff';
      c.fillText(this.aim.charging ? '충전' : k > .92 ? 'MAX' : '집중', x, y - rr - 12);
    } else if (this.skillCD > 0) {
      const k = 1 - this.skillCD / this.skillMax;
      c.globalAlpha = .3; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = .75; c.strokeStyle = '#5ff3ff'; c.beginPath(); c.arc(x, y, r, top, top + Math.PI * 2 * k); c.stroke();
    } else if (this.readyT > 0) {
      const k = 1 - this.readyT / .35;
      c.globalAlpha = 1 - k; c.strokeStyle = '#bffcff'; c.lineWidth = 3; c.shadowColor = '#5ff3ff'; c.shadowBlur = 10;
      c.beginPath(); c.arc(x, y, r + k * 14, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }
  // 조준 레이저 사이트 + 조준선 위 적 표시
  drawSight(c, k) {
    const f = this.face, x0 = this.cx + f * 62, y0 = this.y + 17;
    let len = 900;
    for (const s of World.solids) if (y0 > s.y && y0 < s.y + s.h) { const d = f > 0 ? s.x - x0 : x0 - (s.x + s.w); if (d >= 0 && d < len) len = d; }
    const x1 = x0 + f * len;
    c.save();
    c.globalAlpha = .25 + .6 * k; c.strokeStyle = k > .8 ? '#ffffff' : '#7ffcff'; c.lineWidth = 1 + k;
    c.shadowColor = '#5ff3ff'; c.shadowBlur = 8; c.setLineDash([14, 6]); c.lineDashOffset = -G.t * 60;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.stroke(); c.setLineDash([]);
    for (const e of World.ents) {
      if (!e.hittable || e.dead || y0 < e.y || y0 > e.y + e.h) continue;
      const d = (e.cx - x0) * f; if (d < 0 || d > len) continue;
      const r = 22 - 8 * k;
      c.strokeStyle = '#ff5d6c'; c.shadowColor = '#ff5d6c'; c.lineWidth = 2; c.globalAlpha = .5 + .5 * k;
      c.beginPath(); c.arc(e.cx, y0, r, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(e.cx - r - 6, y0); c.lineTo(e.cx - r + 4, y0); c.moveTo(e.cx + r - 4, y0); c.lineTo(e.cx + r + 6, y0); c.moveTo(e.cx, y0 - r - 6); c.lineTo(e.cx, y0 - r + 4); c.stroke();
    }
    c.restore();
  }
  damage(dmg, from) {
    // [MOD:parasol] 시작
    if (this.tryBlock(from)) return false; // 우산에 정면으로 부딪힌 투사체
    // [MOD:parasol] 끝
    // 그림자 회피 모듈: 대시로 아슬아슬하게 피하면 적의 시간만 느려진다. 그동안 프로메는 제 속도 · 무적 · 피해 2배
    if (this.invT > 0 && this.dodgeWin > 0 && !this.dead && World.mode !== 'peace' && !(World.slowT > 0) && Mods.has('shadow')) {
      this.dodgeWin = 0; World.slowT = SHADOW_SLOW_SEC;
      this.invT = Math.max(this.invT, SHADOW_SLOW_SEC); this.boostT = Math.max(this.boostT, SHADOW_SLOW_SEC);
      sfx('blink'); UI.flash('#6a4dff', .25); UI.bubble(this, '그림자 회피!', 1);
    }
    if (this.invT > 0 || this.dead || this.hidden || World.mode === 'peace') return false;
    if (this.barrier) { // 부유석 방벽이 피해를 막음
      this.barrier = false; this.barrierT = 15; this.invT = .6; sfx('close'); World.shake(3, .1);
      for (let i = 0; i < 16; i++) { const a = rand(0, 6.28); Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, life: .4, size: 4, color: '#7fb8ff', glow: true }); }
      UI.bubble(this, '방벽!', .9); return false;
    }
    // [MOD:coin] 시작
    if (this.coinBad > 0 && dmg > 0) dmg += 1;
    // [MOD:coin] 끝
    this.hook = null; this.steamP = 0; this.steamKeep = 0;
    const grace = Mods.has('grace') ? 1.8 : .9;
    this.invT = grace; this.hurtT = Math.min(grace, 1.2); this.knock = .18;
    this.vx = (this.cx < (from?.cx ?? from?.x ?? this.cx) ? -1 : 1) * 320; this.vy = -360;
    this.atk = null; this.cancelAim(); this.glide = false; this.dashT = 0;
    // [MOD:skydive] 시작
    if (this.dive) { this.dive = null; this.skyCD = SKY_CD; }
    // [MOD:skydive] 끝
    // [MOD:satellite] 시작
    if (this.sats > 0 && Mods.has('satellite')) this.sats--;
    // [MOD:satellite] 끝
    // [MOD:surge] 시작
    if (Mods.has('surge')) { this.surge = 0; this.surgeT = 0; }
    // [MOD:surge] 끝
    sfx('hurt'); World.shake(5, .2); UI.flash('#ff3040', .25);
    if (Mods.has('honeyheal')) this.honeyT = 3;
    if (Mods.has('ltaunt') && World.mode !== 'tutorial') { this.boostT = 2.5; sfx('taunt'); UI.bubble(this, 'L을 돌려주마!', 1.4); }
    if (World.mode === 'battle') this.hp = Math.max(1, this.hp - dmg); // 사망 방지: 체력 1 아래로 내려가지 않음
    else if (World.mode === 'bossrush') { // 보스 도전에서는 쓰러질 수 있음
      this.hp = Math.max(G.hpFloor ? this.maxHp * .1 : 0, this.hp - dmg); // Shift+P 로 켠 경우에만 체력이 10% 밑으로 내려가지 않음
      if (this.hp <= 0 && !this.downed) { this.downed = true; this.ctrl = false; this.vx = 0; World.onPlayerDown && World.onPlayerDown(); }
    }
    if (World.boss && World.boss.onPlayerHurt) World.boss.onPlayerHurt(dmg, from); // 보스 피격 카운터 훅 (로나스 분노 게이지 등)
    return true;
  }
  draw(c) {
    if (this.hidden) return;
    if (this.downed) { drawProme(c, this.cx, this.feet, this.face, { t: this.t, downed: true }); return; }
    const st = { t: this.t, run: this.onGround ? clamp(Math.abs(this.vx) / 300, 0, 1) : 0, air: !this.onGround && !this.climb, vx: this.vx, vy: this.vy,
      glide: this.glide, atk: this.atk, shoot: this.shootT > 0, shootK: this.shootT / .3, aim: this.aim ? clamp(this.aim.t / this.aim.dur, 0, 1) : null, hurt: this.hurtT > 0, climb: !!this.climb, blink: this.blinkT < 0, boots: this.canDouble };
    if (this.atk && this.atk.gm) st.atk = { ...this.atk, step: [1, 2, 1, 2, 3][this.atk.step - 1] }; // 5연격은 기존 1·2·3타 자세를 번갈아 쓴다
    // 그래픽 전용 상태 (art/prome.js): 대시 기울기 · 피격 경련 · 착지 스쿼시 · 저격 사격 여부
    st.dash = this.dashT > 0 ? clamp(this.dashT / .09, 0, 1) : 0;
    st.flinch = this.hurtT > 0 ? clamp((this.hurtT - (this.invT > 1.2 ? .9 : .6)) / .3, 0, 1) : 0;
    if (this.onGround && !this._wasG && (this._lastVy || 0) > 420) this._landT = .16;
    this._landT = Math.max(0, (this._landT || 0) - Math.max(0, this.t - (this._drawT ?? this.t))); this._drawT = this.t; this._wasG = this.onGround; this._lastVy = this.vy;
    st.land = this._landT / .16;
    st.sniper = this.shootT > 0 && !Mods.has('spread') && !Mods.has('clockmag');
    st.crouch = this.crK;
    if (this.climb && !this.climbMoving) st.t = 0;
    // [MOD:echo] 시작
    this.drawEcho(c);
    // [MOD:echo] 끝
    // [MOD:rewind] 시작
    this.drawRewindMark(c);
    // [MOD:rewind] 끝
    // [MOD:decoy] 시작
    this.drawDecoy(c);
    // [MOD:decoy] 끝
    if (this.onGround) drawShadow(c, this.cx, this.feet);
    if (this.aim) this.drawSight(c, st.aim);
    this.drawSkillRing(c);
    if (this.boostT > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 + Math.sin(this.t * 18) * .15;
      const g = c.createRadialGradient(this.cx, this.cy, 4, this.cx, this.cy, 56); g.addColorStop(0, 'rgba(255,217,61,.7)'); g.addColorStop(1, 'rgba(255,79,139,0)');
      c.fillStyle = g; c.beginPath(); c.arc(this.cx, this.cy, 56, 0, Math.PI * 2); c.fill(); c.restore();
      if (Mods.has('ltaunt')) { c.save(); c.fillStyle = '#ffd93d'; c.shadowColor = '#ffd93d'; c.shadowBlur = 12; const hx = this.cx + this.face * 4, hy = this.y + 2; c.fillRect(hx - 4, hy - 8, 3, 10); c.fillRect(hx - 4, hy, 8, 3); c.restore(); }
      c.save(); c.fillStyle = '#ffe08a'; c.font = font(12, true); c.textAlign = 'center'; c.fillText('피해 ×2', this.cx, this.y - 16); c.restore();
    }
    // [MOD:hook] 시작
    this.drawHook(c);
    // [MOD:hook] 끝
    if (this.barrier) { c.save(); c.globalAlpha = .55 + Math.sin(this.t * 6) * .15; c.strokeStyle = '#7fb8ff'; c.fillStyle = 'rgba(127,184,255,.12)'; c.shadowColor = '#7fb8ff'; c.shadowBlur = 14; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + this.t; const px = this.cx + Math.cos(a) * 46, py = this.cy + Math.sin(a) * 46; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (this.surge > 0) { c.save(); c.fillStyle = '#ffd36a'; c.shadowColor = '#ffb43d'; c.shadowBlur = 8; c.font = font(12, true); c.textAlign = 'center'; c.fillText('위광 ' + '◆'.repeat(this.surge), this.cx, this.y - (this.boostT > 0 ? 30 : 16)); c.restore(); }
    if (this.dashT > 0) { c.globalAlpha = .35; drawProme(c, this.cx - this.face * 24, this.feet, this.face, st); c.globalAlpha = 1; }
    // [MOD:skydive] 시작
    if (this.dive) { // 낙하 잔상 줄무늬
      c.save(); c.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { const len = 70 + (i & 1 ? 30 : 0) + (2 - Math.abs(i)) * 14; c.globalAlpha = .55 - Math.abs(i) * .1; c.strokeStyle = '#bffcff'; c.lineWidth = 3 - Math.abs(i) * .5; c.beginPath(); c.moveTo(this.cx + i * 9, this.y - 10 - len); c.lineTo(this.cx + i * 9, this.y + 14); c.stroke(); }
      c.restore();
    }
    // [MOD:skydive] 끝
    // [MOD:surge] 시작
    if (this.kingN > 0 && Mods.has('surge')) { // 왕의 일격 대기: 금빛 링 + 남은 타수
      c.save(); c.strokeStyle = '#ffd36a'; c.fillStyle = '#ffd36a'; c.lineWidth = 3; c.globalAlpha = .6 + Math.sin(this.t * 10) * .25;
      c.beginPath(); c.arc(this.cx, this.cy, 48 + Math.sin(this.t * 8) * 2, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1; for (let i = 0; i < this.kingN; i++) { const an = this.t * 2 + i * Math.PI * 2 / 3; c.beginPath(); c.arc(this.cx + Math.cos(an) * 48, this.cy + Math.sin(an) * 48, 4, 0, Math.PI * 2); c.fill(); }
      c.font = font(12, true); c.textAlign = 'center'; c.fillText('왕의 일격', this.cx, this.y - (this.boostT > 0 ? 44 : 30)); c.restore();
    }
    // [MOD:surge] 끝
    drawProme(c, this.cx, this.feet, this.face, st);
    // [MOD:overload] 시작
    if (this.aim && this.aim.charging) this.drawCharge(c);
    // [MOD:overload] 끝
    // [MOD:satellite] 시작
    if (this.sats > 0 && Mods.has('satellite')) this.drawSats(c);
    // [MOD:satellite] 끝
    // [MOD:parasol] 시작
    this.drawParasol(c);
    // [MOD:parasol] 끝
    // [MOD:clockmag] 시작
    if (Mods.has('clockmag') && (this.reload || this.clip < CLK.n || this.clipHot || World.mode === 'bossrush' || World.mode === 'battle')) this.drawClip(c);
    // [MOD:clockmag] 끝
    // [MOD:steam] 시작
    this.drawSteam(c);
    // [MOD:steam] 끝
    // [MOD:coin] 시작
    this.drawCoin(c);
    // [MOD:coin] 끝
  }
}

class PlayerShot extends Entity {
  constructor(x, y, dir, stage = 0) { super(x - 14, y - 7, 28, 14); this.vx = dir * 1600; this.dir = dir; this.life = .6; this.hits = new Set(); this.x0 = x; this.stage = stage || 0; if (this.stage === 3) { this.h = 22; this.y = y - 11; } } // stage: 과부하 코어 충전 단계 (0 = 일반)
  update(dt) {
    super.update(dt);
    this.x += this.vx * dt; this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const s of World.solids) if (overlap(this, s)) { this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#5ff3ff', glow: true }); }
    for (const e of World.ents) {
      if (e.hittable && !e.dead && !this.hits.has(e) && overlap(this, e)) {
        const h0 = e.hp;
        this.hits.add(e); e.hurt((Math.max(Mods.has('eclipse') ? 2 : 1, this.stage ? OVL_DMG[this.stage - 1] : 0) + (this.bonus || 0)) * World.player.dmgMult(), this, { kb: 120, shot: true });
        // [MOD:overload] 3단계가 실제로 피해를 줬고 살아 있으면 기절
        if (this.stage === 3 && e.hp < h0 && e.hp > 0 && !e.down && !e.dead) { e.koT = OVL_STUN; sfx('warn'); }
        World.player.onHit(e, 'shot');
        if (Mods.has('thunder')) World.add(new ThunderStrike(e));
        World.player.stat.pierce = Math.max(World.player.stat.pierce, this.hits.size);
        Particles.burst(e.cx, e.cy, this.stage === 3 ? 16 : 6, { color: this.stage ? OVL_COL[this.stage - 1] : '#9ff', glow: true });
      }
    }
    Particles.add({ x: this.cx - this.dir * 10, y: this.cy + rand(-3, 3), vx: -this.dir * 40, life: .2, size: 5, color: this.stage ? OVL_COL[this.stage - 1] : 'rgba(95,243,255,.7)' });
  }
  draw(c) {
    const tail = Math.min(160, Math.abs(this.cx - this.x0));
    const col = this.stage ? OVL_COL[this.stage - 1] : '#5ff3ff';
    c.save(); c.shadowColor = col; c.shadowBlur = 16;
    const g = c.createLinearGradient(this.cx - this.dir * tail, 0, this.cx, 0);
    g.addColorStop(0, col + '00'); g.addColorStop(1, col);
    c.strokeStyle = g; c.lineWidth = 4 + (this.stage || 0) * 2; c.beginPath(); c.moveTo(this.cx - this.dir * tail, this.cy); c.lineTo(this.cx, this.cy); c.stroke();
    c.fillStyle = col; ell(c, this.cx, this.cy, 11 + (this.stage || 0) * 4, 3.5 + (this.stage || 0) * 2); c.fill();
    c.fillStyle = '#ffffff'; ell(c, this.cx, this.cy, 7 + (this.stage || 0) * 2, 2 + (this.stage || 0)); c.fill();
    c.restore();
  }
}

// 확산탄 (관통하지 않는 탄알)
class PlayerPellet extends Entity {
  // o: { range: 확산탄 거리 비례 피해, dmg: 기본 피해, color, life } — 위성 소형 탄도 이 클래스를 쓴다 (아르제안 탑이 PlayerPellet 으로 알아본다)
  constructor(x, y, dir, ang, o = {}) { super(x - 5, y - 5, 10, 10); const sp = o.speed || 900; this.vx = Math.cos(ang) * sp * dir; this.vy = Math.sin(ang) * sp; this.life = o.life || .42; this.hits = o.pierce ? new Set() : null; this.bonus = o.bonus || null; this.sx = x; this.sy = y; this.range = !!o.range; this.base = o.dmg || 1; this.color = o.color || '#ffd27a'; }
  update(dt) {
    super.update(dt); this.x += this.vx * dt; this.y += this.vy * dt; this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const s of World.solids) if (overlap(this, s)) this.dead = true;
    let mul = 1;
    // [MOD:spread] 시작
    if (this.range && Mods.has('spread')) { const d = Math.hypot(this.cx - this.sx, this.cy - this.sy); mul = d <= SPREAD_NEAR ? SPREAD_NEAR_MUL : d > SPREAD_FAR ? SPREAD_FAR_MUL : 1; }
    // [MOD:spread] 끝
    for (const e of World.ents) if (!this.dead && e.hittable && !e.dead && !(this.hits && this.hits.has(e)) && overlap(this, e)) {
      const extra = this.bonus ? this.bonus.v : 0; if (extra) this.bonus.v = 0;
      e.hurt((this.base * mul + extra) * World.player.dmgMult(), this, { kb: 90, shot: true }); World.player.onHit(e, 'pellet'); Particles.burst(this.cx, this.cy, 5, { color: this.color, glow: true });
      if (this.hits) this.hits.add(e); else this.dead = true;
    }
  }
  draw(c) { c.save(); c.shadowColor = this.color; c.shadowBlur = 10; c.fillStyle = this.color === '#ffd27a' ? '#fff3c4' : '#ffffff'; ell(c, this.cx, this.cy, 6, 3, Math.atan2(this.vy, this.vx)); c.fill(); c.restore(); }
}

const GY_DEFAULT = () => (World.lv && World.lv.ground) || 600;

// 판도라 캐논: 부채꼴 에너지 포 (드론 레이저와 같은 붉은 계열)
class FanBlast extends Entity {
  constructor(x, y, dir) { super(x, y, 1, 1); this.ox = x; this.oy = y; this.dir = dir; this.life = .3; this.R = 70; this.half = .5; this.hits = new Set(); this.z = 6; }
  update(dt) {
    super.update(dt);
    const k = easeOut(clamp(this.t / .2, 0, 1)), r = this.R * k;
    for (const e of World.ents) {
      if (!e.hittable || e.dead || this.hits.has(e)) continue;
      const dx = e.cx - this.ox, dy = e.cy - this.oy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx * this.dir);
      if (d < r + e.w / 2 && (Math.abs(a) < this.half + .25 || d < 40) && dx * this.dir > -20) { this.hits.add(e); e.hurt(2 * World.player.dmgMult(), { cx: this.ox }, { kb: 260 }); }
    }
    if (this.t < .15) for (let i = 0; i < 2; i++) { const a = rand(-this.half, this.half), sp = rand(160, 320); Particles.add({ x: this.ox, y: this.oy, vx: Math.cos(a) * sp * this.dir, vy: Math.sin(a) * sp, life: .22, size: 3, color: '#ff7a86', glow: true, drag: 4 }); }
    if (this.t >= this.life) this.dead = true;
  }
  draw(c) {
    const k = easeOut(clamp(this.t / .2, 0, 1)), fade = 1 - clamp((this.t - .14) / (this.life - .14), 0, 1), r = this.R * k;
    if (r < 2) return;
    c.save(); c.translate(this.ox, this.oy); c.scale(this.dir, 1); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(255,240,240,${.9 * fade})`); g.addColorStop(.35, `rgba(255,61,79,${.7 * fade})`); g.addColorStop(1, 'rgba(255,61,79,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -this.half, this.half); c.closePath(); c.fill();
    c.strokeStyle = `rgba(255,140,150,${fade})`; c.lineWidth = 2.5; c.shadowColor = '#ff3d4f'; c.shadowBlur = 14;
    c.beginPath(); c.arc(0, 0, r, -this.half, this.half); c.stroke();
    c.lineWidth = 1.5; c.globalAlpha = fade * .8;
    for (const a of [-.3, -.1, .1, .3]) { c.beginPath(); c.moveTo(Math.cos(a) * r * .3, Math.sin(a) * r * .3); c.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); c.stroke(); }
    c.restore();
  }
}

// 폭렬 탄두: 저격탄 적중 지점의 폭발 (주변 적 피해)
class Blast extends Entity {
  constructor(x, y, primary) { super(x, y, 1, 1); this.px = x; this.py = y; this.primary = primary; this.R = 110; this.done = false; this.z = 7; sfx('boom'); World.shake(5, .12); }
  update(dt) {
    super.update(dt);
    if (!this.done) {
      this.done = true;
      for (const e of World.ents) {
        if (e === this.primary || !e.hittable || e.dead) continue;
        if (Math.hypot(e.cx - this.px, e.cy - this.py) < this.R + e.w / 2) e.hurt(2 * World.player.dmgMult(), { cx: this.px }, { kb: 200 });
      }
      Particles.burst(this.px, this.py, 22, { color: '#ffb43d', glow: true, max: 380 });
    }
    if (this.t > .3) this.dead = true;
  }
  draw(c) {
    const k = easeOut(clamp(this.t / .22, 0, 1)), a = 1 - this.t / .3;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(this.px, this.py, 0, this.px, this.py, this.R * k);
    g.addColorStop(0, `rgba(255,240,200,${.9 * a})`); g.addColorStop(.5, `rgba(255,140,50,${.6 * a})`); g.addColorStop(1, 'rgba(255,80,30,0)');
    c.fillStyle = g; c.beginPath(); c.arc(this.px, this.py, this.R * k, 0, Math.PI * 2); c.fill();
    c.strokeStyle = `rgba(255,200,120,${a})`; c.lineWidth = 3; c.beginPath(); c.arc(this.px, this.py, this.R * k, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// L 부메랑: 앞으로 날아갔다가 돌아오며 지나는 적을 때림
class PlayerBoomerang extends Entity {
  constructor(x, y, dir) { super(x - 18, y - 18, 36, 36); this.dir = dir; this.vx = dir * 820; this.ret = false; this.hits = new Set(); this.z = 6; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    if (!this.ret) { this.vx -= this.dir * 1500 * dt; if (Math.sign(this.vx) !== this.dir) { this.ret = true; this.hits = new Set(); } }
    else { const dx = p.cx - this.cx, dy = p.cy - this.cy, d = Math.hypot(dx, dy) || 1; this.vx = dx / d * 900; this.vy = dy / d * 900; if (d < 34) this.dead = true; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.t > 3) this.dead = true;
    for (const e of World.ents) if (e.hittable && !e.dead && !this.hits.has(e) && overlap(this, e)) { this.hits.add(e); e.hurt(1 * p.dmgMult(), this, { kb: 120 }); p.onHit(e, 'boom'); }
  }
  draw(c) {
    c.save(); c.translate(this.cx, this.cy); c.rotate(this.t * 18); c.fillStyle = '#ffd93d'; c.shadowColor = '#ffd93d'; c.shadowBlur = 14;
    c.fillRect(-12, -18, 9, 36); c.fillRect(-12, 10, 26, 8); c.restore();
  }
}

// 심판의 번개: 저격탄이 맞힌 적 위로 낙뢰
class ThunderStrike extends Entity {
  constructor(e) { super(e.cx, e.y, 1, 1); this.e = e; this.done = false; this.z = 7; }
  update(dt) {
    super.update(dt);
    if (!this.done && this.t > .12) { this.done = true; sfx('snipe'); World.shake(4, .1); if (!this.e.dead && this.e.hittable) this.e.hurt(2 * World.player.dmgMult(), { cx: this.e.cx }, {}); Particles.burst(this.e.cx, this.e.feet - 4, 14, { color: '#9fd4ff', glow: true, max: 260 }); }
    if (this.t > .35) this.dead = true;
  }
  draw(c) {
    const x = this.e.cx, y1 = this.e.feet, a = this.t < .12 ? .4 : 1 - (this.t - .12) / .23;
    c.save(); c.globalAlpha = clamp(a, 0, 1); c.strokeStyle = '#dff1ff'; c.shadowColor = '#7fb8ff'; c.shadowBlur = 18; c.lineWidth = this.t < .12 ? 1 : 4;
    c.beginPath(); let px = x, py = y1 - 520; c.moveTo(px, py);
    for (let i = 1; i <= 8; i++) { px = x + (i < 8 ? Math.sin(i * 7.3 + this.e.t) * 18 : 0); py = y1 - 520 + i * 65; c.lineTo(px, py); }
    c.stroke(); c.restore();
  }
}

// ----- 공격 모듈 확장용 엔티티 (모두 프로메 쪽이라 ally) -----
// 확장 링 (급강하 착지 · 반사 · 위성 · 낙인 폭발 · 충전 단계 공용). flat < 1 이면 납작한 지면 충격파
class ModRing extends Entity {
  constructor(x, y, R, color, dur = .35, flat = 1) { super(x, y, 1, 1); this.R = R; this.color = color; this.dur = dur; this.flat = flat; this.z = 7; }
  update(dt) { super.update(dt); if (this.t >= this.dur) this.dead = true; }
  draw(c) {
    const k = easeOut(clamp(this.t / this.dur, 0, 1)), a = 1 - this.t / this.dur;
    c.save(); c.globalAlpha = clamp(a, 0, 1); c.strokeStyle = this.color; c.lineWidth = 2 + 5 * a;
    c.beginPath(); c.ellipse(this.x, this.y, Math.max(1, this.R * k), Math.max(1, this.R * k * this.flat), 0, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = clamp(a, 0, 1) * .5; c.lineWidth = 2; c.beginPath(); c.ellipse(this.x, this.y, Math.max(1, this.R * k * .6), Math.max(1, this.R * k * .6 * this.flat), 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// [MOD:brand] 시작
// 그림자 낙인: 적 머리 위의 보라색 표식 + 남은 시간 링
class BrandMark extends Entity {
  constructor(e) { super(e.cx, e.y, 1, 1); this.e = e; this.life = BRAND_SEC; this.z = 8; }
  update(dt) {
    super.update(dt); this.life -= dt;
    if (this.e.dead || this.life <= 0) { this.dead = true; if (this.e.brand === this) this.e.brand = null; }
  }
  draw(c) {
    const e = this.e;
    if (this.dead || e.unseen || e.hidden || (e.alpha !== undefined && e.alpha < .3)) return; // 숨은 적의 위치를 드러내지 않는다
    const x = e.cx, y = e.y - 20 + Math.sin(this.t * 4) * 2, k = clamp(this.life / BRAND_SEC, 0, 1);
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(30,14,60,.7)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = this.life < 1.5 && Math.floor(this.t * 10) % 2 ? '#fff' : '#b48cff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
    c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 7, y); c.lineTo(x, y + 9); c.lineTo(x - 7, y); c.closePath();
    c.fillStyle = '#7a4dff'; c.strokeStyle = '#1b0f3a'; c.lineWidth = 2; c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}
BrandMark.prototype.ally = true;
// [MOD:brand] 끝

// [MOD:anvil] 시작
// 단조 모루: 충돌 없는 장식 오브젝트. 근접 3타로 치면 파편 폭발, 저격탄이 통과하면 달궈져 범위 2배
class ModAnvil extends Entity {
  constructor(cx, feet) { super(cx - 22, feet - 34, 44, 34); this.life = ANVIL_LIFE; this.heat = false; this.done = false; this.seen = new Map(); this.z = 3; sfx('land'); Particles.burst(cx, feet - 4, 8, { color: '#d9a441', glow: true, max: 200 }); }
  update(dt) {
    super.update(dt); this.life -= dt;
    if (this.life <= 0) { this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#8a6a2a', max: 160 }); return; }
    const hb = { x: this.x - 4, y: this.y - 20, w: this.w + 8, h: this.h + 20 }; // 저격 높이(서서 쏘는 높이)까지 여유를 둔 달굼 판정
    for (const e of World.ents) {
      if (!(e instanceof PlayerShot)) continue;
      const prev = this.seen.get(e) ?? e.x0 - e.dir * 62; this.seen.set(e, e.cx); // 처음에는 프로메 몸에서 총구까지의 구간도 지나간 것으로 본다 (모루 바로 위에서 쏴도 달궈진다)
      const lo = Math.min(prev, e.cx), hi = Math.max(prev, e.cx);
      if (!this.heat && hi >= hb.x && lo <= hb.x + hb.w && e.cy > hb.y && e.cy < hb.y + hb.h) { this.heat = true; sfx('ready'); Particles.burst(this.cx, this.cy, 10, { color: '#ff9a3c', glow: true, max: 240 }); }
    }
    for (const k of this.seen.keys()) if (k.dead) this.seen.delete(k);
  }
  detonate() {
    if (this.done) return; this.done = true; this.dead = true;
    const p = World.player, R = ANVIL_R * (this.heat ? ANVIL_HEAT_MUL : 1);
    sfx('boom'); World.shake(7, .2);
    World.add(new ModRing(this.cx, this.cy, R, this.heat ? '#ff9a3c' : '#e6c46a', .35));
    Particles.burst(this.cx, this.cy, 26, { color: '#ffb43d', glow: true, max: 460 }); Particles.burst(this.cx, this.cy, 10, { color: '#8a6a2a', max: 360, g: 600, size: 5 });
    for (const e of World.ents) if (e.hittable && !e.dead && Math.hypot(e.cx - this.cx, e.cy - this.cy) < R + e.w / 2) { e.hurt(ANVIL_DMG * p.dmgMult(), { cx: this.cx }, { kb: 240 }); p.onHit(e, 'anvil'); }
  }
  draw(c) {
    if (this.life < 1 && Math.floor(this.t * 12) % 2) return; // 사라지기 직전 깜박임
    const x = this.cx, y = this.y + this.h;
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-34, -22); c.lineTo(-18, -26); c.lineTo(22, -26); c.lineTo(22, -18); c.lineTo(12, -16); c.lineTo(10, -8); c.lineTo(16, 0); c.lineTo(-16, 0); c.lineTo(-10, -8); c.lineTo(-12, -16); c.lineTo(-18, -17); c.closePath();
    c.fillStyle = '#a77d34'; c.strokeStyle = '#2a1d0a'; c.lineWidth = 2.5; c.fill(); c.stroke();
    c.fillStyle = '#d9b560'; c.fillRect(-16, -26, 36, 4);
    c.fillStyle = '#7a5a1e'; c.fillRect(-9, -10, 16, 8);
    if (this.heat) { c.globalAlpha = .4 + .3 * Math.sin(this.t * 14); c.fillStyle = '#ff7a2a'; c.fill(); c.fillRect(-16, -27, 36, 5); }
    c.restore();
  }
}
ModAnvil.prototype.ally = true;
// [MOD:anvil] 끝

// [MOD:redbolt] 시작
// 숨김 모듈의 시각 · 판정 (어두운 외곽선 + 붉은 몸 + 밝은 코어의 단순 폴리라인/폴리곤)
function redLine(c, pts, w, a) {
  for (const [col, lw] of [['#2a0610', w + 4], ['#e8283c', w], ['#ffe2dc', Math.max(1, w * .35)]]) {
    c.strokeStyle = col; c.lineWidth = lw; c.globalAlpha = a; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke();
  }
}
function redSpark(x, y, n, max = 240) { if (Particles.list.length < REDBOLT.sparkCap) Particles.burst(x, y, n, { color: '#ff5d6c', glow: true, max }); }
// 연타마다 앞으로 뿜는 붉은 부채꼴 (판정은 근접 상자가 하고 이것은 그림만)
class RedFan extends Entity {
  constructor(x, y, dir, R, tilt) { super(x, y, 1, 1); this.dir = dir; this.R = R; this.tilt = tilt; this.life = .24; this.z = 6; }
  update(dt) { super.update(dt); if (this.t >= this.life) this.dead = true; }
  draw(c) {
    const k = easeOut(clamp(this.t / .08, 0, 1)), a = 1 - clamp((this.t - .15) / (this.life - .15), 0, 1), r = this.R * k, h = REDBOLT.fanHalf;
    if (r < 2) return;
    c.save(); c.translate(this.x, this.y); c.scale(this.dir, 1); c.rotate(this.tilt);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(255,232,228,${a})`); g.addColorStop(.35, `rgba(240,52,70,${.95 * a})`); g.addColorStop(1, `rgba(170,10,34,${.7 * a})`);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -h, h); c.closePath(); c.fill();
    c.globalAlpha = a; c.strokeStyle = '#2a0610'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, -h, h); c.stroke();
    c.strokeStyle = '#ff6a76'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#ffe2dc'; c.lineWidth = 1.5;
    for (const q of [-.7, -.23, .23, .7]) { c.beginPath(); c.moveTo(Math.cos(q * h) * r * .3, Math.sin(q * h) * r * .3); c.lineTo(Math.cos(q * h) * r * .94, Math.sin(q * h) * r * .94); c.stroke(); }
    c.restore();
  }
}
// 하늘(화면 위)에서 가장 가까운 적에게 내리치는 붉은 번개
class RedStrike extends Entity {
  constructor(e) { super(e.cx, e.y, 1, 1); this.e = e; this.done = false; this.z = 7; }
  update(dt) {
    super.update(dt);
    const e = this.e;
    if (!this.done && this.t > REDBOLT.strikeDelay) {
      this.done = true;
      if (!e.dead && e.hittable && !e.unseen) { sfx('snipe'); World.shake(3, .08); e.hurt(REDBOLT.strikeDmg * World.player.dmgMult(), { cx: e.cx }, {}); redSpark(e.cx, e.feet - 6, 6); }
    }
    if (this.t > .3) this.dead = true;
  }
  draw(c) {
    const e = this.e; if (e.unseen) return;
    const x = e.cx, y1 = e.feet, y0 = Math.min(World.cam.y - 30, y1 - 360), a = this.t < REDBOLT.strikeDelay ? .45 : 1 - (this.t - REDBOLT.strikeDelay) / .2, pts = [[x, y0]];
    for (let i = 1; i <= 9; i++) pts.push([x + (i < 9 ? (i % 2 ? 16 : -13) : 0), y0 + (y1 - y0) * i / 9]);
    c.save(); c.lineJoin = 'miter'; redLine(c, pts, this.t < REDBOLT.strikeDelay ? 1.5 : 5, clamp(a, 0, 1)); c.restore();
  }
}
// 대지 가르기: 지면을 따라 화면 끝까지 달려가는 여러 갈래의 칼날 기운. 관통하며 적 하나당 한 번만 맞는다
class RedQuake extends Entity {
  constructor(x, feet, dir) {
    super(x, feet, 1, 1); this.dir = dir; this.x0 = x; this.front = x; this.hits = new Set(); this.cracks = []; this.lastCrack = x; this.run = true; this.z = 7;
    this.gy = this.groundAt(x, feet - 4) ?? feet;
  }
  groundAt(x, from) { let best = null; for (const list of [World.solids, World.oneway]) for (const s of list) if (x >= s.x && x <= s.x + s.w && s.y >= from && (best === null || s.y < best)) best = s.y; return best; }
  get height() { return lerp(REDBOLT.waveH0, REDBOLT.waveH1, clamp(Math.abs(this.front - this.x0) / REDBOLT.waveGrow, 0, 1)); }
  update(dt) {
    super.update(dt);
    if (this.run) {
      const prev = this.front, d = this.dir;
      this.front += d * REDBOLT.waveSpeed * dt; this.gy = this.groundAt(this.front, this.gy - 40) ?? this.gy;
      const h = this.height, box = { x: Math.min(prev, this.front) - 40, y: this.gy - h, w: Math.abs(this.front - prev) + 60, h: h + 4 };
      for (const e of World.ents) {
        if (!e.hittable || e.dead || this.hits.has(e) || !overlap(box, e)) continue;
        this.hits.add(e); e.hurt(REDBOLT.waveDmg * World.player.dmgMult(), { cx: e.cx - d * 20 }, { kb: 260 }); World.player.onHit(e, 'wave');
        World.hitstop = Math.max(World.hitstop, .04); World.shake(7, .15); if (!e.unseen) redSpark(e.cx, e.cy, 8, 320);
      }
      while ((this.front - this.lastCrack) * d >= 36) { this.lastCrack += d * 36; this.cracks.push({ x: this.lastCrack, y: this.gy, at: this.t, k: this.cracks.length }); redSpark(this.lastCrack, this.gy - 4, 2, 200); }
      if (d > 0 ? this.front > Math.min(World.cam.x + W + 60, World.lv.w + 40) : this.front < Math.max(World.cam.x - 60, -40)) { this.run = false; this.endAt = this.t; }
      if (this.t > 2.5) { this.run = false; this.endAt = this.t; }
    }
    while (this.cracks.length && this.t - this.cracks[0].at > REDBOLT.waveScar) this.cracks.shift();
    if (!this.run && !this.cracks.length) this.dead = true;
  }
  draw(c) {
    const d = this.dir;
    c.save(); c.lineJoin = 'miter';
    for (const q of this.cracks) { // 갈라진 바닥 + 튀어 오른 파편
      const a = clamp(1 - (this.t - q.at) / REDBOLT.waveScar, 0, 1), j = q.k % 2 ? 5 : -2;
      redLine(c, [[q.x - d * 36, q.y + 2], [q.x - d * 24, q.y + 7 + j * .4], [q.x - d * 12, q.y + 2 - j * .3], [q.x, q.y + 3]], 3, a);
      c.fillStyle = '#2a0610'; c.globalAlpha = a;
      const up = (this.t - q.at) * 60; c.beginPath(); c.moveTo(q.x - 6, q.y - up); c.lineTo(q.x + 2, q.y - 9 - up - Math.abs(j)); c.lineTo(q.x + 7, q.y - 1 - up); c.closePath(); c.fill();
    }
    const fade = this.run ? 1 : clamp(1 - (this.t - this.endAt) / .18, 0, 1), h = this.height;
    for (let i = REDBOLT.waveBlades - 1; fade > 0 && i >= 0; i--) { // 뒤 갈래부터 그린다
      const bx = this.front - d * i * REDBOLT.waveGap;
      if ((bx - this.x0) * d < -10) continue;
      const hh = h * (1 - i * .17) * (1 + Math.sin(this.t * 38 + i * 2.1) * .07);
      c.save(); c.translate(bx, this.gy); c.scale(d, 1); c.globalAlpha = fade * (1 - i * .12);
      const blade = (k) => { c.beginPath(); c.moveTo(-46 * k, 2); c.quadraticCurveTo(-6 * k, -hh * .35 * k, 18 * k, -hh * k); c.lineTo(10 * k, -hh * .62 * k); c.lineTo(28 * k, -hh * .66 * k); c.quadraticCurveTo(30 * k, -hh * .24 * k, 14 * k, 2); c.closePath(); };
      blade(1); c.fillStyle = '#e8283c'; c.fill(); c.strokeStyle = '#2a0610'; c.lineWidth = 3.5; c.stroke();
      blade(.62); c.fillStyle = '#ff7a82'; c.fill();
      blade(.32); c.fillStyle = '#ffe2dc'; c.fill();
      c.restore();
    }
    c.restore();
  }
}
// 추적 광선: 부채꼴로 퍼진 뒤 곡선을 그리며 적을 따라간다. 지형은 통과. 노리던 적이 사라지면 가장 가까운 적으로 바꾸고, 없으면 앞으로 직진
class RedLaser extends Entity {
  constructor(x, y, fwd, ang, target, dmg = REDBOLT.laserDmg) { super(x - 6, y - 6, 12, 12); this.dmg = dmg; this.fwd = fwd; this.ang = ang; this.target = target; this.trail = [[x, y]]; this.z = 7; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    let t = this.target;
    if (t && (t.dead || !t.hittable || t.unseen || t.invul || t.state === 'downed' || t.state === 'repair')) t = this.target = null;
    if (!t) t = this.target = p.redTargets(this.cx, this.cy)[0] || null;
    const speed = Math.min(1500, REDBOLT.laserSpeed + this.t * 2200);
    if (this.t > .07) { // 처음에는 퍼지고, 갈수록 빠르게 꺾는다
      const want = t ? Math.atan2(t.cy - this.cy, t.cx - this.cx) : this.fwd;
      let diff = want - this.ang; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const max = (4 + this.t * 30) * dt; this.ang += clamp(diff, -max, max);
    }
    const n = Math.max(1, Math.ceil(speed * dt / 12));
    for (let i = 0; i < n && !this.dead; i++) {
      this.x += Math.cos(this.ang) * speed * dt / n; this.y += Math.sin(this.ang) * speed * dt / n;
      for (const e of t ? [t] : World.ents) {
        if (!e.hittable || e.dead || e.unseen || !overlap(this, e)) continue;
        e.hurt(this.dmg * p.dmgMult(), this, { kb: 60, shot: true }); p.onHit(e, 'laser'); this.dead = true; redSpark(this.cx, this.cy, 3, 160); break;
      }
    }
    this.trail.push([this.cx, this.cy]); if (this.trail.length > 9) this.trail.shift();
    if (this.t >= REDBOLT.laserLife) this.dead = true;
  }
  draw(c) { c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; redLine(c, this.trail, 4, 1); c.restore(); }
}
for (const C of [RedFan, RedStrike, RedQuake, RedLaser]) C.prototype.ally = true;
// [MOD:redbolt] 끝

// 프로메의 공격은 그림자 회피 슬로 중에도 느려지지 않는다
for (const C of [PlayerShot, PlayerPellet, FanBlast, Blast, PlayerBoomerang, ThunderStrike, ModRing]) C.prototype.ally = true;

// ----- 테우스 -----
class Teus extends Entity {
  constructor(x, y) { super(x, y, 20, 20); this.mode = 'follow'; this.target = null; this.red = false; this.light = 0; this.dizzy = false; this.hidden = false; }
  bubblePos() { return { x: this.x, y: this.y - 30 }; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    let tx, ty;
    if (this.mode === 'follow' && p) { tx = p.cx - p.face * 46; ty = p.y - 22; }
    else if (this.target) { tx = this.target.x; ty = this.target.y; }
    else { tx = this.x; ty = this.y; }
    ty += Math.sin(this.t * 2.4) * 6;
    const k = 1 - Math.pow(this.mode === 'follow' ? .02 : .05, dt);
    this.x = lerp(this.x, tx, k); this.y = lerp(this.y, ty, k);
    if (p && this.mode === 'follow') this.face = p.cx > this.x ? 1 : -1;
    else if (this.target && Math.abs(tx - this.x) > 4) this.face = tx > this.x ? 1 : -1;
    // 테우스 포탑 모듈
    this.beamT = Math.max(0, (this.beamT || 0) - dt);
    if (Mods.has('turret') && (World.mode === 'battle' || World.mode === 'bossrush') && !UI.busy() && p && !p.downed) {
      this.turretT = (this.turretT ?? 1.8) - dt;
      if (this.turretT <= 0) {
        let best = null, bd = 520;
        for (const e of World.ents) { if (!e.hittable || e.dead || e.hp <= 0 || (e.active === false && e.showBar !== undefined)) continue; const d = Math.hypot(e.cx - this.x, e.cy - this.y); if (d < bd) { bd = d; best = e; } }
        if (best) { this.turretT = 1.8; this.beam = { x: best.cx, y: best.cy }; this.beamT = .15; this.face = best.cx > this.x ? 1 : -1; best.hurt(1, this, {}); sfx('beep'); }
        else this.turretT = .3;
      }
    }
  }
  goTo(x, y) { this.mode = 'goto'; this.target = { x, y }; return until(() => Math.hypot(this.x - x, this.y - y) < 12); }
  follow() { this.mode = 'follow'; this.target = null; }
  draw(c) {
    if (this.hidden) return;
    if (this.light > 0) {
      // 손전등 (자동차 전조등처럼)
      c.save(); c.globalCompositeOperation = 'lighter';
      const len = 420 * this.light, f = this.face;
      const g = c.createRadialGradient(this.x, this.y, 0, this.x, this.y, len);
      g.addColorStop(0, 'rgba(255,245,200,.35)'); g.addColorStop(1, 'rgba(255,245,200,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(this.x + f * 8, this.y);
      c.lineTo(this.x + f * len, this.y - 130 * this.light); c.lineTo(this.x + f * len, this.y + 170 * this.light); c.closePath(); c.fill();
      c.restore();
    }
    drawTeus(c, this.x, this.y, this.t, { face: this.face, red: this.red || UI.teusRed, dizzy: this.dizzy });
    if (this.beamT > 0 && this.beam) {
      c.save(); c.globalAlpha = this.beamT / .15; c.strokeStyle = '#5ff3ff'; c.shadowColor = '#5ff3ff'; c.shadowBlur = 14; c.lineWidth = 3;
      c.beginPath(); c.moveTo(this.x + this.face * 8, this.y); c.lineTo(this.beam.x, this.beam.y); c.stroke(); c.restore();
    }
  }
}

// ----- NPC -----
class NPC extends Entity {
  constructor(who, x, feetY, face = 1, extra = {}) { super(x - 12, feetY - 60, 24, 60); this.who = who; this.face = face; this.extra = extra; this.look = { ...NPC_LOOK[who], ...extra }; }
  bubblePos() { return { x: this.cx, y: this.y - (this.look.sit ? 10 : 20) }; }
  // 대화: npc.talk = [[[화자, 대사], ...], ...] (여러 번 말을 걸면 다음 대화가 나오고, 끝까지 가면 처음부터 반복)
  update(dt) {
    super.update(dt);
    const p = World.player;
    this.near = !!(this.talk && !this.hidden && !this.talking && p && p.ctrl && !UI.busy() && Math.abs(p.cx - this.cx) < 90 && Math.abs(p.feet - this.feet) < 80);
    if (this.near && Input.hit('interact')) { for (const k of KEYMAP.interact) Input.pressed[k] = false; this.startTalk(); }
  }
  startTalk() {
    const p = World.player, key = 'talk_' + this.who;
    const n = G.flags[key] = (G.flags[key] || 0) + 1;
    const round = this.talk[(n - 1) % this.talk.length], baseFace = this.face;
    this.talking = true; p.ctrl = false; p.vx = 0; p.atk = null; p.face = this.cx > p.cx ? 1 : -1; this.face = -p.face; sfx('confirm');
    Script.run(async () => {
      for (const [who, text] of round) await UI.say(who, text);
      p.ctrl = true; this.talking = false; this.face = baseFace;
    });
  }
  draw(c) {
    if (this.hidden) return;
    drawShadow(c, this.cx, this.feet);
    drawChibi(c, this.cx, this.feet, this.face, this.look, this.t + this.x);
    if (this.near) {
      const y = this.feet - 104 + Math.sin(this.t * 5) * 2;
      drawKey(c, this.cx - 28, y, 'F', 30);
      c.fillStyle = '#e8fdff'; c.font = font(13, true); c.fillText('대화', this.cx + 8, y + 19);
    }
  }
}

// ----- 적 공통 -----
class Enemy extends Entity {
  constructor(x, y, w, h, hp) { super(x, y, w, h); this.hp = hp; this.maxHp = hp; this.hittable = true; this.team = 'enemy'; }
  hurt(dmg, src, o = {}) {
    if (this.dead || this.invul) return;
    this.hp -= dmg; this.flashT = .12;
    sfx('hit'); Particles.burst(this.cx, this.cy, 8, { color: '#fff', max: 220 });
    if (o.kb && !this.heavy) { this.vx = (src.cx < this.cx ? 1 : -1) * o.kb; this.vy = -140; this.stun = .25; }
    this.onHurt && this.onHurt(dmg, src, o);
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; sfx('boom'); World.shake(5, .2);
    Particles.burst(this.cx, this.cy, 24, { color: '#ffd27a', max: 340, glow: true });
    Particles.burst(this.cx, this.cy, 12, { color: '#8a93a3', max: 200, g: 600, size: 6 });
    this.onDie && this.onDie();
    const p = World.player;
    if (Mods.has('regen') && (World.mode === 'battle' || World.mode === 'bossrush') && p && p.hp < p.maxHp && !p.downed) {
      p.hp++; for (let i = 0; i < 10; i++) Particles.add({ x: p.cx + rand(-14, 14), y: p.cy + rand(-20, 20), vy: -rand(40, 100), life: .7, size: 4, color: '#6dff9a', glow: true });
    }
  }
  touchPlayer(dmg = 1) {
    const p = World.player;
    if (p && overlap(this, p)) p.damage(dmg, this);
  }
}

// 훈련용 에너미 (홀로그램)
class Dummy extends Enemy {
  constructor(x, feetY, hp = 999) { super(x - 20, feetY - 66, 40, 66, hp); this.heavy = hp > 100; this.spawnT = 0; }
  update(dt) {
    super.update(dt); this.spawnT = Math.min(1, this.spawnT + dt * 2);
    if (!this.heavy) { this.vy += GRAV * dt; this.vx *= .9; moveBody(this, dt); }
    if (this.heavy && this.hp < 900) this.hp = 999;
  }
  draw(c) {
    c.save();
    c.beginPath(); c.rect(this.x - 40, this.feet - 90 * this.spawnT, this.w + 80, 100); c.clip();
    drawPandora(c, this.cx, this.feet, -1, { t: this.t, holo: true, flash: this.flashT > 0 });
    c.restore();
    if (this.spawnT < 1) { c.fillStyle = 'rgba(95,243,255,.6)'; c.fillRect(this.x - 10, this.feet - 90 * this.spawnT, this.w + 20, 2); }
  }
}

// 판도라 순찰형
class Patrol extends Enemy {
  constructor(x, feetY, o = {}) { super(x - 20, feetY - 66, 40, 66, o.hp || (o.elite ? 12 : 5)); this.elite = !!o.elite; this.dir = -1; this.state = 'walk'; this.st = 0; this.speed = o.speed || (this.elite ? 95 : 80); this.atkT = 0; this.stun = 0; this.range = o.range || 220; this.home = x; this.aggro = o.aggro || 420; }
  update(dt) {
    super.update(dt);
    const p = World.player, tg = World.aim();
    this.stun = Math.max(0, this.stun - dt);
    this.st += dt;
    if (this.stun > 0) { this.vx *= .9; }
    else if (this.state === 'walk') {
      const d = tg ? tg.cx - this.cx : 0;
      if (tg && Math.abs(d) < this.aggro && Math.abs(tg.cy - this.cy) < 140 && World.mode !== 'peace') {
        this.dir = sign(d); this.vx = this.dir * this.speed * 1.4;
        if (Math.abs(d) < 70) { this.state = 'wind'; this.st = 0; this.vx = 0; sfx('warn'); }
      } else {
        this.vx = this.dir * this.speed;
        if (this.cx > this.home + this.range) this.dir = -1;
        if (this.cx < this.home - this.range) this.dir = 1;
        if (this.hitWall) this.dir *= -1;
      }
      this.face = this.dir;
    } else if (this.state === 'wind') {
      this.vx = 0; if (this.st > .5) { this.state = 'slash'; this.st = 0; this.vx = this.face * 260; }
    } else if (this.state === 'slash') {
      this.vx *= .9;
      const box = { x: this.face > 0 ? this.cx : this.cx - 70, y: this.y + 10, w: 70, h: 40 };
      if (this.st > .05 && this.st < .2 && p && overlap(box, p)) p.damage(1, this);
      if (this.st > .55) { this.state = 'walk'; this.st = 0; }
    }
    this.hitWall = false;
    this.vy += GRAV * dt; moveBody(this, dt);
    if (this.state !== 'slash') this.touchPlayer(1);
  }
  draw(c) {
    drawShadow(c, this.cx, this.feet, 22);
    if (this.elite) { c.save(); c.translate(this.cx, this.feet); c.scale(1.25, 1.25); c.translate(-this.cx, -this.feet); }
    const body = c => drawPandora(c, this.cx, this.feet, this.face, { t: this.t, walk: Math.abs(this.vx) > 10, charge: this.state === 'wind', atk: this.state === 'slash' ? clamp(this.st * 5, 0, 1) : 0, flash: this.flashT > 0, barrier: true });
    if (this.elite) { drawFiltered(c, 'hue-rotate(160deg) saturate(1.6)', this.cx - 110, this.feet - 150, 220, 180, body); c.restore(); } else body(c);
    if (this.state === 'wind') { c.fillStyle = '#ff3d4f'; c.font = font(22, true); c.fillText('!', this.cx - 4, this.y - 14); }
  }
}

// 판도라 정찰 드론
class Drone extends Enemy {
  constructor(x, y, o = {}) { super(x - 18, y - 12, 36, 24, o.hp || 3); this.baseY = y; this.home = x; this.fireT = rand(1.2, 2.2); this.heavy = true; this.range = o.range || 160; }
  update(dt) {
    super.update(dt);
    const p = World.aim(); // 드론은 조준만 한다 (미끼가 있으면 미끼를 겨눈다)
    this.x = this.home - this.w / 2 + Math.sin(this.t * .8) * this.range;
    this.y = this.baseY - this.h / 2 + Math.sin(this.t * 2.2) * 14;
    if (p) this.face = p.cx > this.cx ? 1 : -1;
    if (World.mode === 'peace') return;
    this.fireT -= dt;
    if (this.fireT < .5) this.charge = true;
    if (this.fireT <= 0 && p && Math.abs(p.cx - this.cx) < 700) {
      this.fireT = rand(2.2, 3); this.charge = false;
      const a = Math.atan2(p.cy - this.cy, p.cx - this.cx);
      World.add(new Bullet(this.cx, this.cy, Math.cos(a) * 260, Math.sin(a) * 260));
      sfx('beep');
    }
  }
  draw(c) { drawDrone(c, this.cx, this.cy, this.face, { t: this.t, charge: this.charge, flash: this.flashT > 0 }); }
}

// 적 투사체
class Bullet extends Entity {
  constructor(x, y, vx, vy, o = {}) { super(x - (o.r || 8), y - (o.r || 8), (o.r || 8) * 2, (o.r || 8) * 2); this.vx = vx; this.vy = vy; this.life = o.life || 4; this.color = o.color || '#ff3d4f'; this.dmg = o.dmg || 1; this.g = o.g || 0; this.draw2 = o.draw; }
  update(dt) {
    super.update(dt); this.vy += this.g * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const s of World.solids) if (overlap(this, s)) { this.dead = true; Particles.burst(this.cx, this.cy, 6, { color: this.color }); }
    // [MOD:caduceus] 시작
    if (this.reflected) { // 반사된 투사체: 프로메가 아니라 적에게만 피해
      if (!this.dead) for (const e of World.ents) if (e.hittable && !e.dead && overlap(this, e)) { e.hurt(CAD_DMG * World.player.dmgMult(), this, { kb: 100, shot: true }); World.player.onHit(e, 'reflect'); this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#ffd65a', glow: true }); break; }
      return;
    }
    // [MOD:caduceus] 끝
    const p = World.player;
    if (p && !this.dead && overlap(this, p)) { if (p.damage(this.dmg, this)) this.dead = true; }
  }
  draw(c) {
    // [MOD:caduceus] 시작
    if (this.reflected) { c.save(); c.strokeStyle = '#ffd65a'; c.lineWidth = 3; c.globalAlpha = .85; c.beginPath(); c.arc(this.cx, this.cy, this.w / 2 + 6, 0, Math.PI * 2); c.stroke(); c.restore(); }
    // [MOD:caduceus] 끝
    if (this.draw2) return this.draw2(c, this);
    c.save(); c.shadowColor = this.color; c.shadowBlur = 14; c.fillStyle = this.color;
    ell(c, this.cx, this.cy, this.w / 2, this.h / 2); c.fill();
    c.fillStyle = '#fff'; ell(c, this.cx, this.cy, this.w / 5, this.h / 5); c.fill(); c.restore();
  }
}

// 상호작용 가능한 오브젝트 (상자 · 패스키 등)
class Pickup extends Entity {
  constructor(x, y, kind, o = {}) { super(x - 20, y - 20, 40, 40); this.kind = kind; this.o = o; this.taken = false; }
  update(dt) {
    super.update(dt);
    const p = World.player;
    if (this.kind === 'module' && !this.taken) {
      if (this.t < .6) { this.vy += 900 * dt; this.y += this.vy * dt; if (this.y + this.h > GY_DEFAULT()) { this.y = GY_DEFAULT() - this.h; this.vy = 0; } }
      else { this.x = lerp(this.x, p.cx - this.w / 2, 1 - Math.pow(.002, dt)); this.y = lerp(this.y, p.cy - this.h / 2, 1 - Math.pow(.002, dt)); }
    }
    if (!this.taken && p && overlap(this, p) && (this.o.auto || Input.hit('interact'))) { this.taken = true; for (const k of KEYMAP.interact) Input.pressed[k] = false; this.o.onTake && this.o.onTake(this); }
  }
  draw(c) {
    if (this.kind === 'passkey' && !this.taken) drawPasskey(c, this.cx, this.cy, this.t);
    if (this.kind === 'module' && !this.taken) { const g = c.createRadialGradient(this.cx, this.cy, 0, this.cx, this.cy, 34); const mc = { red: '255,93,108', green: '109,255,154', blue: '90,168,255' }[MODULES[this.o.id].slot]; g.addColorStop(0, `rgba(${mc},.5)`); g.addColorStop(1, `rgba(${mc},0)`); c.fillStyle = g; c.fillRect(this.cx - 34, this.cy - 34, 68, 68); drawModIcon(c, this.cx, this.cy, this.o.id, 14); }
    if (this.kind === 'box') {
      drawModuleBox(c, this.cx, this.feet + 20, this.t, this.taken);
      const p = World.player;
      if (!this.taken && p && Math.abs(p.cx - this.cx) < 90) drawKey(c, this.cx - 15, this.y - 70, 'F', 30, false);
    }
  }
}

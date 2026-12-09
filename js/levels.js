'use strict';
// ===== 맵 정의 + 챕터0 시나리오 스크립트 =====
// 장소 코드: A=회의장, B=숨겨진 방, C=복도, D=훈련장, E=외부, F=전투1, G=전투2, H=선착장(헬테)
const GY = 600; // 기본 바닥 높이

// ----- 회의장 (A) -----
function drawMeetingProps(c, t, w, packing) {
  // 아르온이 앉는 나무 상자 (d)
  drawCrate(c, 270, GY - 44, 60, 44);
  drawCrate(c, 1500, GY - 40, 52, 40); drawCrate(c, 1530, GY - 74, 40, 34);
  // 테이블 (c)
  c.fillStyle = '#3b2a20'; c.fillRect(740, GY - 56, 330, 12);
  c.fillStyle = '#2a1d16'; c.fillRect(760, GY - 44, 12, 44); c.fillRect(1038, GY - 44, 12, 44);
  // 테이블 위 지도 · 소품
  c.fillStyle = '#d9c7a0'; c.fillRect(820, GY - 60, 90, 5);
  c.fillStyle = '#c8b38a'; c.fillRect(930, GY - 62, 40, 7);
  if (!packing) { drawCrystal(c, 1000, GY - 70, 8, '#5aa8ff', t); }
  else { drawCrate(c, 980, GY - 92, 40, 36); }
}
LEVELS.A1 = { name: '아다마스 본부 회의장', w: 1700, h: 720, ground: GY, theme: 'hq', music: 'base', spawn: { x: 1330, face: -1 }, drawProps: (c, t) => drawMeetingProps(c, t) };
LEVELS.A2 = { ...LEVELS.A1, spawn: { x: 90, face: 1 } };
LEVELS.A3 = { ...LEVELS.A1, spawn: { x: 1600, face: -1 }, drawProps: (c, t) => drawMeetingProps(c, t, true) };

// ----- 숨겨진 방 (B) -----
LEVELS.B1 = {
  name: '회의장 안쪽 숨겨진 방', w: 1800, h: 720, ground: GY, groundSegs: [[0, 480], [1120, 1800]], theme: 'hidden', music: 'base', dark: 1,
  spawn: { x: 1700, face: -1 }, solids: [[0, -100, 1800, 130], [756, 340, 88, 40]], // 패스키 받침 블록
  winds: [{ x: 480, y: 40, w: 640, h: 720, power: 2400, max: 300 }, { x: 480, y: 520, w: 640, h: 600, power: 2600, max: 320, always: 4500 }],
  lights: [{ x: 800, y: 300, r: 110, a: .7 }],
  drawProps: (c, t) => {
    // 패스키 받침 블록 (바위 단상 + 금색 테두리 · 위쪽에 희미한 빛)
    c.fillStyle = '#4a4458'; c.fillRect(756, 340, 88, 40); c.fillStyle = '#5d566f'; c.fillRect(756, 340, 88, 8); c.fillStyle = '#e9c46a'; c.fillRect(756, 340, 88, 3);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(756, 372, 88, 8);
    drawCrate(c, 120, GY - 48, 56, 48); drawCrate(c, 180, GY - 36, 40, 36); drawCrate(c, 1500, GY - 44, 52, 44); },
};

// ----- 복도 (C) -----
function corridor(v) {
  const lv = { name: '아다마스 본부 복도', w: 2400, h: 720, ground: GY, theme: 'corridor', music: v === 1 ? 'base' : 'alert' };
  lv.ladders = [[2318, 200, 44, 400]];
  if (v === 1) { lv.groundSegs = [[0, 2160], [2260, 2400]]; lv.ladders.push([2188, GY - 40, 44, 240, true]); lv.spawn = { x: 90, face: 1 }; }
  if (v === 2) { lv.spawn = { x: 2150, face: -1 }; }
  if (v === 3) { lv.spawn = { x: 90, face: 1 }; lv.solids = [[760, GY - 46, 70, 46], [1380, GY - 60, 90, 60], [1820, GY - 40, 60, 40]]; }
  lv.solids = (lv.solids || []).concat([[0, -100, 2318, 300], [2362, -100, 100, 300]]);
  lv.drawProps = (c, t, wd) => {
    if (v === 3) { for (const s of [[760, GY - 46, 70, 46], [1380, GY - 60, 90, 60], [1820, GY - 40, 60, 40]]) { c.fillStyle = '#4a3f38'; c.beginPath(); c.moveTo(s[0], s[1] + s[3]); c.lineTo(s[0] + 8, s[1] + 4); c.lineTo(s[0] + s[2] * .6, s[1]); c.lineTo(s[0] + s[2], s[1] + 10); c.lineTo(s[0] + s[2], s[1] + s[3]); c.fill(); c.fillStyle = '#5d5048'; c.fillRect(s[0] + 10, s[1] + 12, s[2] * .4, 6); } }
    if (v === 1) { c.fillStyle = 'rgba(95,243,255,.15)'; c.fillRect(2160, GY, 100, 120); }
  };
  return lv;
}
LEVELS.C1 = corridor(1); LEVELS.C2 = corridor(2); LEVELS.C3 = corridor(3);

// ----- 훈련장 (D) -----
LEVELS.D1 = { name: '훈련장', w: 1600, h: 720, ground: GY, theme: 'training', music: 'train', spawn: { x: 200, face: 1 }, solids: [[0, -100, 1600, 130]] };

// ----- 외부 · 전투 · 선착장 -----
LEVELS.E1 = { name: '본부 외곽', w: 2200, h: 720, ground: GY, theme: 'outside', music: 'alert', marchers: true, spawn: { x: 90, face: 1 }, oneway: [[700, 480, 160], [1300, 460, 180]] };
LEVELS.EX = { ...LEVELS.E1, spawn: { x: 1000, face: 1 } }; // 습격 컷신용
LEVELS.F1 = { name: '본부 외곽 통로', w: 2600, h: 720, ground: GY, theme: 'outside', music: 'battle', mode: 'battle', spawn: { x: 90, face: 1 }, oneway: [[620, 480, 180], [1500, 450, 200], [1760, 330, 160]], solids: [[1100, GY - 50, 120, 50]] };
LEVELS.G1 = { name: '나디르 선착장 진입로', w: 2800, h: 720, ground: GY, theme: 'outside', music: 'battle', mode: 'battle', spawn: { x: 90, face: 1 }, oneway: [[560, 460, 200], [1240, 420, 220], [1900, 480, 200]], lights2: true };
LEVELS.H1 = { name: '나디르 선착장', w: 1600, h: 720, ground: GY, theme: 'dock', music: 'boss', mode: 'battle', spawn: { x: 300, face: 1 }, arena: { x0: 60, x1: 1540 }, lights2: true };

// ===== 공용 연출 헬퍼 =====
const P = () => World.player, T = () => World.teus;
const say = (who, text, opt) => UI.say(who, text, opt);
function lock(on = true) { const p = P(); p.ctrl = !on; if (on) { p.vx = 0; p.atk = null; } }
function arrow(dir) { UI.arrow = dir ? { dir, target: World.teus } : null; }
async function goEdge(dir, next, nextOpt) {
  arrow(dir); lock(false);
  await until(() => World.atEdge(dir));
  arrow(null);
  return Game.goto(next, nextOpt);
}
// 잘못된 방향으로 가려고 할 때 테우스의 반응 (회의장 A1 전용 4단계)
function wrongWayWatcher(limitX) {
  World.maxX = limitX;
  let n = 0, cool = 0;
  Script.run(async () => {
    while (true) {
      await Script.wait(dt => { cool -= dt; return P().x + P().w >= limitX - 2 && Input.held('right') && cool <= 0 && !UI.busy(); });
      cool = 2.2;
      if (n === 0) UI.bubble(T(), '이쪽이 아니야!', 2);
      else if (n === 1) UI.bubble(T(), '이쪽이 아니라고!', 2);
      else if (n === 2) { UI.bubble(T(), '이쪽이 아니라니까! (x_x)', 2); T().dizzy = true; await wait(1.2); T().dizzy = false; }
      else if (n === 3) {
        lock(true); T().red = true; sfx('alarm');
        UI.bubble(T(), '이ㅉ.. 자폭 시퀀스 발동 3..2….', 2.4); await wait(2.4);
        UI.flash('#fff', 1); sfx('boom'); World.shake(10, .4); Particles.burst(T().x, T().y, 30, { color: '#ffb070', max: 300, glow: true });
        UI.bubble(T(), '뻥!', 1.2); T().red = false; T().dizzy = true; await wait(1.2); T().dizzy = false;
        await say('teus', '이야. 이제 그만 저쪽으로 가자. 프로메! 나의 대사 알고리즘은 여기까지라고!');
        lock(false);
      } else UI.bubble(T(), '...저쪽이라니까.', 1.6);
      n++;
    }
  });
}
function teusIcon(c, x, y) { c.save(); c.translate(x, y); c.scale(2.2, 2.2); drawTeus(c, 0, 0, G.t); c.restore(); }
function keyIcon(keys) { return (c, x, y) => { let tw = keys.reduce((s, k) => s + (k.w || 64) + 14, -14), cx = x - tw / 2; for (const k of keys) { if (k.arrow) { c.fillStyle = '#5ff3ff'; c.font = font(22, true); c.fillText('→', cx, y + 8); cx += 34; continue; } drawKey(c, cx, y - 14, k.l, k.w || 64, k.on && Math.sin(G.t * 6) > 0); cx += (k.w || 64) + 14; } }; }

// ===== 시나리오 =====
const SCRIPTS = {};

// --- 1씬: 회의장 (TUTO_A_01) ---
// 회의장 NPC: 가까이 가서 E를 누르면 대화 (말을 걸 때마다 다른 대화가 3회 이상 이어진다)
const MEETING_TALK = {
  eon: [
    [['eon', '프로메, 출발하기 전에 마지막으로 짐은 점검했니?'], ['prome', '응. 나르텍스도, 부츠도 다 챙겼어.'], ['eon', '그래. 네 나르텍스는 엘륨이 밤새 손봐 준 거란다. 고맙다고 한마디 해 주렴.']],
    [['eon', '제니스는 처음 가 보는 곳이지? 나디르와는 전혀 다른 세계일 거야.'], ['prome', '하늘 위에 떠 있는 섬이라니... 아직도 잘 상상이 안 돼.'], ['eon', '밝고 평화로워 보여도 방심하지 마. 그 아래에서 우리가 어떻게 살아왔는지, 잊지 말고.']],
    [['eon', '무슨 일이 생기면 무전을 켜 두렴. 내가 항상 듣고 있을게.'], ['prome', '응. 걱정 마, 에온.'], ['eon', '잘 다녀오렴, 프로메. ...꼭 돌아와야 한다.']],
  ],
  arron: [
    [['arron', '...또 왔어? 아직 안 갔네.'], ['prome', '마지막으로 인사하려고. 아르온은 뭐 하고 있었어?'], ['arron', '제니스 감시 기록 정리. 판도라 공장 신호가 일주일째 이상해.']],
    [['arron', '헬테라는 이름 알지? 데미우르고스 중에서 유일하게 나디르에 자주 내려오는 사람.'], ['prome', '아이들한테 옛날이야기 해 주는 아저씨?'], ['arron', '그 사람도 결국 제니스 쪽이야. 너무 믿지는 마. ...그렇다고 너무 의심하지도 말고.']],
    [['arron', '저격총은 건드리지 마. 장전돼 있어.'], ['prome', '안 만져! 그냥 멋있어서 본 거야.'], ['arron', '...몸조심해. 팀원 하나하나 다 보고 있으니까, 안 돌아오면 가만 안 둬.']],
  ],
  elyum: [
    [['elyum', '어, 그러니까 이거는... 프로메! 나르텍스 상태는 괜찮아?'], ['prome', '응, 아주 좋아. 우산 펼 때 소리도 조용해졌어.'], ['elyum', '다, 다행이다. 밤새 펄스스톤 출력을 세 번이나 다시 맞췄거든.']],
    [['elyum', '펄스스톤은 나디르 지하에서만 자라는 살아 있는 광물이야. 안에 에너지를 품고 있지.'], ['prome', '그래서 제니스가 나디르 위에 떠 있는 거구나.'], ['elyum', '아, 아마도... 그래서 우리 장비에도 쓰는 거고. 그 힘이 우리 편이 될 수도 있어.']],
    [['elyum', '테우스가 말썽 피우면 머리를 톡 쳐 줘. 가끔 대사 알고리즘이 꼬이거든.'], ['prome', '푸훗, 기억해 둘게.'], ['elyum', '그, 그리고 크리온이 많이 기다릴 거야. 같이 놀아 주겠다고 약속했잖아.']],
  ],
};
function addMeetingNPCs() {
  const list = [new NPC('arron', 300, GY - 40, 1, { sit: true }), new NPC('eon', 560, GY, 1), new NPC('elyum', 905, GY - 6, 1)];
  for (const n of list) { n.talk = MEETING_TALK[n.who]; World.add(n); }
  return list;
}
// 인물 소개 창 (처음 만날 때)
const PROFILES = {
  eon: { title: '에온', en: '티탄 크로노스의 계보 · 아다마스의 리더', body: '크로노스는 올림포스 이전 시대를 다스린 티탄의 왕.\n낫과 시간이 상징이다.\n\n그 계보를 이은 에온은 황동 톱니 후광과 회중시계,\n시간의 낫 지팡이로 레지스탕스를 이끈다.' },
  arron: { title: '아르온', en: '티탄 코이오스의 계보 · 아다마스의 정보통', body: '코이오스는 지성과 탐구의 티탄.\n하늘의 축인 북극성을 상징한다.\n\n황동 렌즈와 아스트롤라베로 제니스의 신호를\n읽어 내는 아다마스의 눈. 저격총을 다룬다.' },
  elyum: { title: '엘륨', en: '티탄 아틀라스의 계보 · 아다마스의 개발자', body: '아틀라스는 두 어깨로 하늘을 떠받치는 티탄.\n\n증기 천구 장치를 짊어진 엘륨은\n아다마스의 장비를 떠받친다.\n소심하지만 솜씨는 최고다.' },
};
const introduce = who => UI.infoBox({ who, wait: .8, ...PROFILES[who] });
SCRIPTS.A1 = async () => {
  addMeetingNPCs();
  lock(true); UI.cinemaTarget = 1;
  await wait(.6);
  await say('sys', '제니스의 판도라 공장이 평소와 다른 낌새를 보인 지 일주일째가 지났다.');
  await introduce('eon');
  await say('eon', '아르온의 정보대로 제니스에서 분주한 모습을 보이기 시작했어. 프로메, 작전을 실행할 때가 됐어.');
  await say('eon', '프로메... 너에게 큰 부담을 준 것 같아 미안하구나.');
  await say('prome', '나도 오랫동안 준비해 온 일이야. 미안한 마음 갖지 마.');
  await introduce('arron');
  await say('arron', '프로메, 나가기 전에 훈련장에서 마지막 훈련을 해 보는 건 어때?');
  await say('arron', '길은 테우스가 알려줄 거야. ...맞다, \'제니스행 비행선 패스키\' 챙기는 것도 잊지 말고.');
  await say('teus', '안녕 프로메!');
  await say('teus', '일단 \'비행선 패스키\'부터 챙기러 가 보자!');
  UI.cinemaTarget = 0;
  await introduce('elyum');
  await UI.infoBox({ title: '테우스', en: 'Teus', icon: teusIcon, body: '아다마스의 엘륨이 만든 AI 로봇 길잡이.\n프로메의 곁을 떠다니며 길을 안내하고, 중요한 물건을 스캔해 알려준다.' });
  await say('teus', '일단 회의장 안쪽으로 가 보자.');
  UI.hint = [['← →', '이동'], ['F', '가까이에서 대화'], ['Esc', '일시정지']];
  Script.run(async () => { await wait(1.2); UI.bubble(T(), '가기 전에 친구들한테 말을 걸어 봐도 좋아! 가까이 가서 E!', 4.5); });
  wrongWayWatcher(1500);
  await goEdge('left', 'B1');
};

// --- 2씬: 숨겨진 방 (TUTO_B_01) ---
SCRIPTS.B1 = async () => {
  const key = World.add(new Pickup(800, 312, 'passkey', { auto: true, onTake: () => { G.flags.passkey = true; sfx('pickup'); UI.toast('비행선 패스키 획득', '제니스행 비행선에 탑승할 수 있는 열쇠'); World.lights = []; } }));
  lock(true);
  await wait(.4);
  await say('teus', '윽, 껌껌해.');
  T().mode = 'goto'; T().target = { x: P().cx - 50, y: P().y - 30 }; T().face = -1;
  for (let i = 0; i <= 20; i++) { T().light = i / 20 * (i % 6 === 3 ? .3 : 1); await wait(.03); }
  T().light = 1; sfx('beep'); T().follow();
  await say('prome', '일단 더 들어가 볼까?');
  lock(false); arrow('left'); UI.hint = [['← →', '이동'], ['D', '점프']];
  // 발판 끝 근처 도달 → 그 자리 정지
  await until(() => P().x < 1170);
  arrow(null); lock(true);
  await until(() => P().onGround);
  await say('teus', '앞에 더 이상 갈 곳이 없는 것 같은데?');
  sfx('wind');
  await say('prome', '아래에서 강한 바람이 불어오는 것 같아.');
  await say('teus', '나 이해했어! 프로메! 나르텍스를 사용해!');
  await say('prome', '무기..?');
  await UI.infoBox({ title: '활공', en: 'Glide · Nartex', extraH: 20, icon: keyIcon([{ l: 'D', w: 54 }, { arrow: true }, { l: 'D 꾹', w: 76, on: true }]),
    body: '점프한 뒤 공중에서 점프키(D 또는 Space)를 한 번 더 눌러 꾹 누르고 있으면 나르텍스를 펼쳐 천천히 활공합니다.\n상승 기류 위에서 활공하면 위로 떠오릅니다.' });
  await say('teus', '러셀! 점프!');
  lock(false); UI.hint = [['D', '점프'], ['D 꾹', '활공']];
  UI.quest = { text: '활공으로 비행선 패스키 얻기' };
  await until(() => G.flags.passkey);
  // 패스키를 잡는 순간 받침 블록 위에 멈춰 선다 (활공 중에 얻어도 지나치거나 구덩이로 떨어지지 않게)
  UI.quest = null; lock(true);
  { const p = P(); p.x = 800 - p.w / 2; p.y = 340 - p.h; p.vx = p.vy = 0; p.dashT = 0; p.knock = 0; p.glide = false; p.glideArmed = false; }
  await wait(.6);
  await say('prome', '이제 돌아가자.');
  await say('teus', '돌아갈 때도 우산을 펼쳐서 지나가 봐!');
  UI.quest = { text: '회의장으로 돌아가기' };
  await goEdge('right', 'A2');
};

// --- 3씬: 회의장 (TUTO_A_02, 이동 스테이지) ---
SCRIPTS.A2 = async () => {
  addMeetingNPCs();
  UI.quest = { text: '훈련장으로 이동' }; UI.hint = null;
  Script.run(async () => { await until(() => P().x > 480); UI.bubble(World.ents[1], '조심히 다녀오렴.', 2.5); await until(() => P().x > 860); UI.bubble(World.ents[2], '어, 그러니까 이거는... 아, 아니야! 다녀와!', 2.6); });
  await goEdge('right', 'C1');
};

// --- 4씬: 복도 (TUTO_C_01) ---
SCRIPTS.C1 = async () => {
  UI.quest = { text: '훈련장으로 이동' };
  UI.bubble(T(), '훈련장은 이쪽이야. 오랜만에 몸 좀 풀어 보자!', 3);
  arrow('right');
  const lines = [
    [600, '여기 복도, 예전엔 원래 창고였대. 지금은 우리 훈련장 겸 대피로로 쓰고 있어.'],
    [1100, '데미우르고스는 제니스에 사는 다섯 지배자야. 판도라 시스템으로 나디르를 통제하고 있지.'],
    [1650, '그들이 쓰는 \'도면\'만 손에 넣으면, 나도 새로운 모듈을 만들 수 있을 텐데!'],
  ];
  Script.run(async () => { for (const [x, l] of lines) { await until(() => P().x > x); UI.bubble(T(), l, 4.2); } });
  await until(() => P().x > 2080);
  arrow('down'); UI.hint = [['↓', '사다리 내려가기']];
  await until(() => P().y > 690);
  arrow(null);
  return Game.goto('D1');
};

// --- 훈련장 낙하물 (대시 튜토리얼) ---
class FallingPart extends Entity {
  constructor(x) { super(x - 32, -80, 64, 44); this.vy = 640; this.dashed = false; this.dodged = false; this.hitP = false; this.landed = false; this.locked = false; this.rot = rand(0, 6); }
  update(dt) {
    super.update(dt); if (this.landed) { this.lt += dt; if (this.lt > .5) this.dead = true; return; }
    const p = P();
    // 플레이어를 따라 내려오다가, 충돌 0.5초 전에 위치를 고정한다 (이때부터 대시로 피해야 한다)
    if (!this.locked) {
      this.x = lerp(this.x, p.cx - this.w / 2, 1 - Math.pow(.0001, dt));
      if (this.y + this.h >= GY - this.vy * .5) { this.locked = true; sfx('warn'); }
    }
    this.y += this.vy * dt; this.rot += dt * 2.5;
    if (!this.hitP && overlap(this, p)) { if (p.damage(0, this)) this.hitP = true; else if (p.dodgeWin > 0 || p.dashT > 0) this.dodged = true; }
    if (this.y + this.h >= GY) { this.y = GY - this.h; this.landed = true; this.lt = 0; sfx('land'); World.shake(3, .1); Particles.burst(this.cx, GY, 12, { color: '#8a93a3', g: 500, max: 200 }); this.onLand && this.onLand(this); }
  }
  draw(c) {
    if (!this.landed) { const k = clamp((this.y + 80) / (GY + 40), 0, 1), lk = this.locked ? 1 : 0; c.fillStyle = `rgba(255,${lk ? 40 : 90},${lk ? 60 : 110},${.2 + k * .4 + lk * .25})`; ell(c, this.cx, GY, 20 + 30 * k + lk * 8, 6 + lk * 2); c.fill(); }
    c.save(); c.globalAlpha = this.landed ? 1 - this.lt * 2 : 1; c.translate(this.cx, this.cy); c.rotate(Math.sin(this.rot) * .3);
    c.fillStyle = '#7a8291'; rrect(c, -26, -14, 40, 26, 4); c.fill();
    c.fillStyle = '#a7afbd'; c.beginPath(); c.arc(14, -4, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5b6270'; c.beginPath(); c.arc(14, -4, 5, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + this.rot; c.fillRect(14 + Math.cos(a) * 15 - 3, -4 + Math.sin(a) * 15 - 3, 6, 6); }
    c.strokeStyle = '#3b3f48'; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, 10); c.quadraticCurveTo(-30, 20, -14, 22); c.stroke();
    c.restore();
  }
}
// 전방 투사체 (점프 튜토리얼)
class GroundShot extends Bullet {
  constructor(x) { super(x, GY - 22, -330, 0, { r: 14, color: '#ffb84d', life: 6 }); this.passed = false; }
  update(dt) {
    const wasDead = this.dead; super.update(dt);
    const p = P();
    if (!this.passed && this.x + this.w < p.x) { this.passed = true; if (!this.hitP) this.onPass && this.onPass(); }
    if (this.dead && !wasDead && overlap(this, p)) this.hitP = true;
  }
}

// --- 5씬: 훈련장 (TUTO_D_01 ~ D_07) ---
SCRIPTS.D1 = async () => {
  lock(true);
  await say('teus', '훈련장 오랜만에 오는 것 같네!');
  await say('teus', '훈련장 시스템, 가동할게~');
  sfx('confirm'); UI.flash('#5ff3ff', .5); World.trainOn = 1;
  await wait(.5);

  // D_02 대시
  await say('teus', '위에서 떨어지는 거, 대시로 피해 봐!');
  lock(false); UI.hint = [['← →', '이동'], ['Shift', '대시']];
  let n = 0; UI.quest = { text: '대시로 낙하물 피하기', n, max: 3 };
  World.onPlayerDash = () => { for (const e of World.ents) if (e instanceof FallingPart && !e.landed && e.locked) e.dashed = true; }; // 위치가 고정된 뒤에 대시해야 인정
  while (n < 3) {
    const part = World.add(new FallingPart(clamp(P().cx + rand(-20, 20), 120, 1480)));
    part.onLand = f => { if ((f.dashed || f.dodged) && !f.hitP) { n++; UI.quest.n = n; sfx('confirm'); } else if (!f.hitP) UI.bubble(T(), '빨간 표시가 짙어지면 Shift로 대시해서 피해 봐!', 2.2); };
    await until(() => part.dead);
    await wait(.25);
  }
  World.onPlayerDash = null; UI.quest = null; sfx('clear');

  // D_03 점프
  lock(true); await wait(.4);
  await say('teus', '이번엔 점프! 타이밍만 맞추면 돼.');
  lock(false); UI.hint = [['D', '점프']];
  n = 0; UI.quest = { text: '점프로 투사체 피하기', n, max: 3 };
  while (n < 3) {
    sfx('warn');
    const s = World.add(new GroundShot(Math.min(World.cam.x + W + 40, 1640)));
    s.onPass = () => { n++; UI.quest.n = n; sfx('confirm'); };
    await until(() => s.dead || s.passed);
    await wait(1.0);
  }
  UI.quest = null; sfx('clear');

  // D_04 부츠 업그레이드(더블 점프) + 모듈
  lock(true); await wait(.4);
  await say('teus', '저기 박스를 열어보면 크리온이 준비한 선물이 있다고 하던데, 열어볼래?');
  const box = World.add(new Pickup(300, GY - 20, 'box', { onTake: () => { G.flags.boots = true; Mods.give('swift'); UI.toast('부츠 업그레이드', '이제 언제든 공중에서 한 번 더 점프할 수 있다'); } }));
  lock(false); arrow('left'); UI.hint = [['F', '상호작용']];
  await until(() => box.taken);
  arrow(null); lock(true); await wait(.8);
  await say('teus', '크리온이 네 부츠를 업그레이드해 줬어! 펄스 엔진을 부츠에 아예 심어 놔서, 이제부터는 언제든 공중에서 한 번 더 밟을 수 있어.');
  await say('teus', '그리고 이건 \'모듈\'이네! (E)를 눌러서 모듈 창을 연 다음에 장착해 봐!');
  lock(false); UI.hint = [['E', '모듈 창']];
  UI.quest = { text: '모듈 창(E)에서 질주 부츠 모듈 장착' };
  while (!Mods.has('swift')) {
    await until(() => UI.modules);
    UI.hint = [['← →', '계열'], ['↑↓', '선택'], ['F', '장착'], ['E', '닫기']];
    await until(() => !UI.modules);
    if (!Mods.has('swift')) { UI.bubble(T(), '모듈 창에서 F를 눌러 장착해야 해!', 2.4); UI.hint = [['E', '모듈 창']]; }
  }
  UI.quest = null; UI.hint = null; lock(true);
  await UI.infoBox({ title: '모듈 (1/3)', en: 'Module', body: '모듈은 프로메의 장비에 끼워 새로운 능력을 얻는 장치입니다.\n모듈 창(E)에서 ← →로 계열(공격·보조·이동)을 바꾸고, ↑ ↓로 고른 뒤 F로 장착합니다.\n모듈 창은 언제든지 E로 열 수 있습니다.' });
  await UI.infoBox({ title: '모듈 (2/3)', en: 'Module Type', wait: .8, body: '빨간색은 [공격], 초록색은 [보조], 파란색은 [이동] 계열입니다.\n같은 계열은 하나씩만 장착할 수 있고, 장착을 바꾼 모듈은 스테이지를 하나 클리어한 뒤에 다시 바꿀 수 있습니다.' });
  await UI.infoBox({ title: '모듈 (3/3)', en: 'How to get', wait: .8, body: '모듈은 게임을 진행하며 얻을 수 있습니다.\n중간 보스를 쓰러뜨리거나, 데미우르고스의 도면을 손에 넣으면 테우스가 새로운 모듈을 만들어 줍니다.' });
  await say('teus', '이번엔 업그레이드한 부츠를 시험해 보자. 내가 발판을 만들어 줄 테니까 두 번 점프해서 저기에 올라가 봐!');
  sfx('open');
  World.oneway.push({ x: 640, y: 480, w: 150, h: 14 }, { x: 880, y: 300, w: 180, h: 14, goal: true });
  UI.flash('#5ff3ff', .3);
  lock(false); arrow('right'); UI.hint = [['D', '점프'], ['D ×2', '더블 점프'], ['↓ + D', '발판 아래로']];
  UI.quest = { text: '더블 점프로 빛나는 발판에 오르기' };
  await until(() => P().onGround && Math.abs(P().feet - 300) < 3 && P().cx > 880);
  arrow(null); UI.quest = null; sfx('clear');
  await say('teus', '좋아! 그렇게 높은 곳에서는 활공을 해서 천천히 내려와 봐!');
  UI.hint = [['D 꾹', '활공']];
  await until(() => P().onGround && P().feet >= GY - 2);
  World.oneway = World.oneway.filter(o => !o.goal && o.x !== 640);

  // D_05 기본 공격 3콤보
  lock(true);
  await say('teus', '자, 이번엔 전투야! 복제한 판도라 데이터로 훈련용 에너미를 소환해 줄게. 붙어 보자!');
  const dm = World.add(new Dummy(1150, GY));
  P().stat.combo3 = 0;
  lock(false); UI.hint = [['A', '공격 (연타 3콤보)']];
  UI.quest = { text: '훈련용 에너미에게 기본 공격 3콤보', n: 0, max: 1 };
  await until(() => P().stat.combo3 >= 1);
  UI.quest.n = 1; sfx('clear'); dm.dead = true; Particles.burst(dm.cx, dm.cy, 30, { color: '#5ff3ff', glow: true });
  await wait(.6);

  // D_06 원거리 스킬 (관통)
  lock(true);
  await say('teus', '마지막! 원거리 공격으로 한 번에 여러 마리 정리하는 법이야.');
  const spawn3 = () => [1000, 1090, 1180].map(x => World.add(new Dummy(x, GY, 1)));
  let ds = spawn3();
  P().stat.pierce = 0;
  lock(false); UI.hint = [['S', '저격 (집중 후 자동 발사)']];
  UI.quest = { text: '관통탄으로 훈련용 에너미 3기 동시 타격' };
  while (P().stat.pierce < 3) {
    await until(() => P().stat.pierce >= 3 || ds.every(d => d.dead));
    if (P().stat.pierce < 3) { await wait(.6); UI.bubble(T(), '일렬로 서 있을 때 한 번에 꿰뚫어 봐!', 2.2); ds.forEach(d => d.dead = true); ds = spawn3(); P().stat.pierce = 0; }
  }
  UI.quest = null; sfx('clear'); UI.hint = null;
  await wait(.8);

  // D_07 습격
  lock(true);
  await say('teus', '좋아, 이 정도면 충분…', { auto: .5 });
  sfx('quake'); World.shake(14, 2.2); World.alarm = .5; World.dust = 1; World.trainOn = 0; UI.flash('#000', .6);
  for (const e of World.ents) if (e instanceof Dummy) e.dead = true;
  await wait(1.4);
  await say('teus', '...어? 프로메! 공격이 너무 셌던 거 아니야!?');
  await say('prome', '…어?');
  T().red = true; sfx('alarm');
  await say('teus', '어, 이 신호는!?!?');
  T().red = false;
  return Game.goto('EX', { cut: 'raid' });
};

// --- 습격 컷신: 외부(E)로 카메라 전환 + 판도라 진군 ---
SCRIPTS.EX = async () => {
  P().hidden = true; T().hidden = true; lock(true); UI.cinemaTarget = 1; World.mode = 'peace';
  World.camLock = { x: 200 };
  const army = [];
  for (let i = 0; i < 7; i++) army.push(World.add(new Patrol(1500 + i * 90, GY, { speed: 60 })));
  army.forEach(a => { a.dir = -1; a.range = 9999; a.hittable = false; });
  Script.run(async () => { for (let i = 0; i < 90; i++) { if (!World.camLock || World.id !== 'EX') break; World.camLock.x = 200 + i * 6; await wait(1 / 30); } });
  sfx('alarm'); World.shake(4, 1);
  await wait(1.2);
  sfx('radio'); await say('eon', '프로메! 들리니? 판도라가 — 몰려오고 있어 — 놈들이 패스키가 없어진 걸 눈치챈 것 같아!', { radio: true });
  sfx('radio'); await say('arron', '예상 — 보다 빨라. 지금 당장 계획을 실행해야겠어!', { radio: true });
  await say('prome', '...!');
  await say('teus', '가자 프로메! 여기 있으면 안 돼!');
  UI.cinemaTarget = 0;
  return Game.goto('C2', { alarm: 1, dust: .8 });
};

// --- 6씬: 복도 (TUTO_C_02) ---
SCRIPTS.C2 = async () => {
  lock(true); await wait(.3);
  await say('prome', '일단 애들한테 가 봐야겠어.');
  await say('teus', '아직 회의장에 있을 거야 — 먼저 거기부터 들르자!');
  UI.quest = { text: '회의장으로 돌아가기' };
  await goEdge('left', 'A3', { alarm: .7, dust: .5 });
};

// --- 7씬: 회의장 (TUTO_A_03) ---
SCRIPTS.A3 = async () => {
  const eon = World.add(new NPC('eon', 1080, GY, 1)), arr = World.add(new NPC('arron', 900, GY, 1));
  lock(true); UI.quest = null;
  await wait(.3);
  await say('eon', '프로메! 무사했구나.');
  await say('prome', '에온, 아르온... 이게 다 뭐야.');
  await say('arron', '판도라 본대가 이쪽으로 오고 있어. 패스키 도난을 눈치챈 게 확실해.');
  await say('eon', '너흰 지금 바로 선착장으로 가. 비행선 패스키, 챙겼지?');
  await say('prome', '...응.');
  await say('eon', '(프로메의 어깨를 잡으며) 우리는 여기서 최대한 버틸게. 넌 무사히 나가는 것만 생각해.');
  await say('prome', '같이 가면 안 돼?');
  await say('arron', '누군가는 뒤를 맡아야지. 그리고 이건 원래부터 네 몫이었어.');
  await say('prome', '...알았어. 조심해.');
  await say('teus', '걱정 마세요, 제가 프로메 잘 챙길게요!');
  await say('eon', '(희미하게 웃으며) 그래, 믿을게.');
  UI.quest = { text: '본부 밖으로 탈출' };
  await goEdge('right', 'C3', { alarm: 1, dust: 1.4 });
};

// --- 8씬: 복도 (TUTO_C_03) ---
SCRIPTS.C3 = async () => {
  UI.bubble(T(), '이번엔 진짜 빠져나가야 해!', 2.5);
  UI.quest = { text: '본부 밖으로 탈출' }; UI.hint = [['← →', '이동'], ['D', '잔해 넘기']];
  Script.run(async () => { while (true) { await wait(rand(1.5, 3)); sfx('quake'); World.shake(6, .6); } });
  arrow('right');
  await until(() => P().x > 2200);
  arrow('up'); UI.hint = [['↑', '사다리 오르기']];
  await until(() => P().y < 240);
  arrow(null); UI.hint = null;
  return Game.goto('E1');
};

// --- 9씬: 외부 (TUTO_E_01) ---
SCRIPTS.E1 = async () => {
  lock(true); UI.quest = null;
  sfx('alarm'); await wait(.6);
  await say('teus', '저기 봐 — 벌써 저만큼이나...');
  await say('prome', '(숨을 고르며) 이 정도로 빨리 움직일 줄은 몰랐는데.');
  await say('teus', '에온 말대로 선착장까지 서둘러 가자.');
  UI.quest = { text: '나디르 선착장으로' };
  Script.run(async () => { await until(() => P().x > 900); UI.bubble(T(), '저 하늘 위 섬이 제니스야. 다섯 개의 부유석과 송신탑의 힘으로 떠 있대.', 4.5); await until(() => P().x > 1600); UI.bubble(T(), '저 송신탑이 판도라 로봇들한테 명령이랑 베리어 에너지를 보내고 있어.', 4.2); });
  await goEdge('right', 'F1');
};

// 적이 쓰러지면 모듈 아이템 드롭 (한 번만)
function dropModuleOnDie(e, id) {
  const prev = e.onDie;
  e.onDie = () => {
    prev && prev();
    if (Mods.owned.includes(id) || World.ents.some(o => o.kind === 'module' && o.o.id === id)) return;
    const d = World.add(new Pickup(e.cx, e.cy - 20, 'module', { auto: true, id, onTake: () => Mods.give(id) })); d.vy = -380;
  };
  return e;
}

// --- 전투 공통 ---
async function battle(waves, introLine) {
  const p = P();
  if (introLine) UI.bubble(T(), introLine, 2.8);
  World.maxX = World.lv.w - 160;
  for (const wave of waves) {
    const list = wave.map(f => World.add(f()));
    UI.quest = { text: '판도라 개체 처치', n: 0, max: list.length };
    await until(() => { if (UI.quest) UI.quest.n = list.filter(e => e.dead).length; return list.every(e => e.dead); });
    await wait(.5);
  }
  UI.quest = null; sfx('clear'); UI.toast('구역 확보!');
  World.maxX = null;
}

// --- 10씬: 전투 스테이지 1 (TUTO_F_01) ---
SCRIPTS.F1 = async () => {
  UI.hint = [['A', '공격'], ['S', '저격'], ['Shift', '대시'], ['E', '모듈 창']];
  Script.run(async () => { await wait(5); UI.hint = null; });
  await battle([
    [() => new Patrol(900, GY), () => new Patrol(1450, GY)],
    [() => new Patrol(1900, GY), () => { const e = new Patrol(2200, GY, { elite: true }); e.onDie = () => { const d = World.add(new Pickup(e.cx, e.cy - 20, 'module', { auto: true, id: 'regen', onTake: () => Mods.give('regen') })); d.vy = -380; }; return e; }],
  ], '판도라야! 조심해, 프로메!');
  await until(() => !World.ents.some(e => e.kind === 'module' && !e.taken));
  if (Mods.owned.includes('regen')) {
    await wait(.8); lock(true);
    await say('teus', '방금 그 강화 판도라의 코어, 내가 개조해서 \'재생 코어 모듈\'로 만들었어!');
    await say('teus', 'E로 모듈 창을 열어서 초록색 [보조] 슬롯에 장착해 봐. 적을 쓰러뜨릴 때마다 체력이 조금씩 회복될 거야.');
    lock(false);
  }
  await wait(.6);
  UI.quest = { text: '나디르 선착장으로' };
  await goEdge('right', 'G1');
};

// --- 11씬: 전투 스테이지 2 (TUTO_G_01) ---
SCRIPTS.G1 = async () => {
  lock(true); await wait(.3);
  await say('pandora', '전 구역 경계 태세. 대상을 포착했다.');
  lock(false);
  await battle([
    [() => new Patrol(800, GY), () => dropModuleOnDie(new Drone(1150, 440, { range: 120 }), 'cannon'), () => new Patrol(1400, GY, { hp: 6 })],
    [() => dropModuleOnDie(new Drone(1900, 430, { range: 180 }), 'cannon'), () => new Patrol(2100, GY, { speed: 100 }), () => new Patrol(2400, GY, { hp: 7 })],
  ]);
  await until(() => !World.ents.some(e => e.kind === 'module' && !e.taken));
  lock(true); await wait(.4);
  if (Mods.owned.includes('cannon') && !G.flags.cannonTalk) {
    G.flags.cannonTalk = true;
    await say('teus', '드론의 레이저 코어를 개조해서 \'판도라 캐논 모듈\'을 만들었어!');
    await say('teus', '빨간색 [공격] 슬롯에 장착하면, 근접 공격 3타 마지막에 붉은 에너지 포가 부채꼴로 터져 나갈 거야.');
  }
  await say('teus', '저 앞이 선착장이야! 조금만 더 가면──');
  // 선착장 방향에서 낯익은 실루엣
  const sil = World.add(new NPC('eon', World.lv.w - 40, GY, -1)); sil.draw = function (c) { c.globalAlpha = .9; drawHelte(c, this.cx, this.feet, -1, { t: this.t, run: true, alpha: .9 }); c.globalAlpha = 1; };
  World.camLock = { x: World.lv.w - W };
  for (let i = 0; i < 60; i++) { sil.x -= 2.5; await wait(1 / 60); }
  await wait(.4);
  await say('prome', '...헬테?');
  World.camLock = null;
  return Game.goto('H1');
};

// --- 12씬: 선착장 · 헬테 전투 · 엔딩 (TUTO_H_01) ---
SCRIPTS.H1 = async () => {
  const p = P();
  if (p.hp < p.maxHp / 2) p.hp = Math.ceil(p.maxHp / 2); // 보스전 시작 시 체력 50% 보장
  const h = World.add(new Helte(1150, GY)); h.face = -1;
  World.boss = h;
  World.camLock = { x: 160 };
  lock(true); UI.cinemaTarget = 1;
  await wait(.5);
  await say('helte', '...결국 여기까지 왔구나.');
  await say('prome', '헬테 씨.');
  await say('helte', '패스키, 너희가 가져간 거 맞지? 순순히 돌려주면 이대로 덮어줄 수도 있어.');
  await say('prome', '...그럴 수 없어.');
  await say('helte', '(한숨) 그럴 줄 알았어. 미안하지만, 나도 이번엔 물러설 수 없는 자리라서.');
  UI.cinemaTarget = 0; World.camLock = null;
  World.minX = 60; World.maxX = 1540;
  h.showBar = true; h.active = true; lock(false);
  UI.hint = [['Shift', '대시로 회피'], ['D ×2', '더블 점프']];
  Script.run(async () => { await wait(5); UI.hint = null; });
  await until(() => h.down);
  // 전투 종료
  lock(true); UI.hint = null; h.showBar = false; Music.play('none');
  for (const e of World.ents) if (e instanceof Bullet) e.dead = true;
  World.camLock = { x: clamp(h.cx - W / 2, 0, World.lv.w - W) };
  await wait(1.2);
  await say('prome', '후..');
  await say('helte', '프로메, 결국에 하는구나...');
  await say('helte', '마지막으로 기회를 주마. 지금이라도 돌아가지 않을래?');
  await say('prome', '헬테 씨, 당신은 우리의 마음을 알지 못 해.');
  await say('helte', '(희미하게 웃으며) ...그래, 알지. 그러니까 더는 안 막을게.');
  Music.play('ending');
  await say('helte', '자, 여기 비행선 패스키다.');
  await say('helte', '그리고 이 도면도 받아. 너 위에서 자는 척하는 로봇이 잘 활용할 수 있을 것 같군.');
  await say('prome', '???');
  T().red = true; await say('teus', '!!! ...윽. 시스템 재시동!'); T().red = false;
  await say('teus', '앗, 데미우르고스의 도면이잖아! 나한테 줘!');
  sfx('pickup');
  await UI.infoBox({ title: '도면', en: 'Blueprint', icon: (c, x, y) => { c.save(); c.translate(x, y); c.fillStyle = '#cfe8ff'; rrect(c, -34, -24, 68, 48, 4); c.fill(); c.strokeStyle = '#2f6fb0'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-26, -14 + i * 10); c.lineTo(26, -14 + i * 10); c.stroke(); } c.beginPath(); c.arc(10, 0, 12, 0, Math.PI * 2); c.stroke(); c.restore(); },
    body: '데미우르고스의 기술이 담긴 도면. 테우스가 분석하면 새로운 모듈을 만들 수 있다.\n\n[공격 모듈] 관통하지 않는 탄알 4발을 발사한다.' });
  Mods.give('spread');
  await say('teus', '이 도면이면 탄알을 네 갈래로 퍼뜨리는 \'확산탄 모듈\'을 만들 수 있겠어!');
  try { localStorage.setItem('prome_cleared', '1'); } catch (e) { }
  await say('helte', '나는 조금 쉬어야겠어.');
  await say('prome', '...고마웠어, 아저씨.');
  sfx('alarm');
  await say('teus', '아직 안심하긴 일러 — 하지만 오늘은 여기까지.');
  UI.cinemaTarget = 1;
  World.camLock = { x: World.cam.x, y: 0 };
  await say('prome', '(하늘 위, 제니스 쪽을 올려다보며) ...다음은 저기구나.');
  await UI.fadeTo(1, 1.6);
  UI.reset();
  EndingScene.start();
  return new Promise(() => { });
};


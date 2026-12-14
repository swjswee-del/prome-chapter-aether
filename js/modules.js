'use strict';
// ===== 모듈 시스템 =====
// 빨강 = 공격, 초록 = 보조, 파랑 = 이동. 같은 계열은 1개만 장착.
// 장착을 바꾼 슬롯은 스테이지(맵) 하나를 클리어한 뒤에 다시 바꿀 수 있다.
const SLOTS = [
  { key: 'red', name: '공격', color: '#ff5d6c' },
  { key: 'green', name: '보조', color: '#6dff9a' },
  { key: 'blue', name: '이동', color: '#5aa8ff' },
];
const MODULES = {
  swift: { name: '질주 부츠 모듈', slot: 'blue', desc: '이동 속도가 1.35배 빨라진다.', from: '크리온이 손봐 준 부츠용 모듈' },
  gale: { name: '돌풍 날개 모듈', slot: 'blue', desc: '활공 중 좌우 속도가 1.7배, 더 천천히 내려온다.', from: '아르제안의 도면 · 하늘을 다스리는 바람' },
  regen: { name: '재생 코어 모듈', slot: 'green', desc: '적을 처치할 때마다 HP를 1 회복한다.', from: '강화 판도라의 코어를 테우스가 개조' },
  cannon: { name: '판도라 캐논 모듈', slot: 'red', desc: '근접 3타 마지막에 붉은 에너지 포가 부채꼴로 터져 나간다.', from: '정찰 드론의 레이저 코어를 테우스가 개조' },
  thunder: { name: '심판의 번개 모듈', slot: 'red', desc: '저격 관통탄에 맞은 적마다 낙뢰가 떨어져 추가 피해 2.', from: '아르제안의 도면 · 푸른 부유석의 힘' },
  eclipse: { name: '태양궁 조준 모듈', slot: 'green', desc: '저격 집중 시간이 절반으로 줄고, 저격 관통탄 피해가 2가 된다.', from: '로나스의 도면 · 태양과 달의 활' },
  turret: { name: '테우스 포탑 모듈', slot: 'green', desc: '테우스가 1.8초마다 가까운 적에게 레이저를 쏜다. (피해 1)', from: '이페스의 도면 · 판도라 조종 회로' },
  ltaunt: { name: '역관광 모듈', slot: 'green', desc: '피격되면 2.5초 동안 주는 피해가 2배. 이마에 L이 빛난다.', from: '엘봇의 밈 데이터 · 「L을 가져가」' },
  blink: { name: '헤르메스 블링크 모듈', slot: 'blue', desc: '대시가 순간이동으로 바뀌어 더 멀리 가고, 공중 대시를 2번 쓸 수 있다.', from: '헬테의 도면 · 이도류의 보법' },
  shadow: { name: '그림자 회피 모듈', slot: 'blue', desc: '대시로 아슬아슬하게 피하면 2초간 적만 느려진다. 그동안 무적에 피해 2배.', from: '오큘러스의 도면 · 감시를 피하는 그림자' },
  barrier: { name: '부유석 방벽 모듈', slot: 'green', desc: '피해를 1회 막아 주는 푸른 방벽이 15초마다 생긴다.', from: '아르제안의 도면 · 푸른 부유석의 가호' },
  repair: { name: '수리 드론 모듈', slot: 'green', desc: '체력이 닳아 있으면 8초마다 HP 1을 회복한다.', from: '이페스의 도면 · 판도라 수리 공정' },
  grace: { name: '헤르메스의 가호 모듈', slot: 'green', desc: '피격 후 무적 시간이 0.9초에서 1.8초로 늘어난다.', from: '헬테의 도면 · 날개 달린 신발' },
  moonwake: { name: '달빛 각성 모듈', slot: 'green', desc: '체력이 절반 이하일 때 주는 피해가 20% 늘어난다.', from: '로나스의 도면 · 달빛의 각성' },
  gaze: { name: '감시자의 응시 모듈', slot: 'green', desc: '원거리 공격의 재사용 시간이 40% 줄어든다.', from: '오큘러스의 도면 · 놓치지 않는 시선' },
  honeyheal: { name: '크림치즈허니 모듈', slot: 'green', desc: '피격 3초 뒤 HP 1을 회복한다. 달콤하다.', from: '엘봇의 밈 데이터 · 크림치즈허니' },
  twin: { name: '쌍검 연격 모듈', slot: 'red', desc: '근접 공격 속도가 1.5배 빨라지고 사거리가 늘어난다.', from: '헬테의 도면 · 이도류의 연격' },
  solar: { name: '태양 화염 모듈', slot: 'red', desc: '공격에 맞은 적이 2초간 불타 초당 1 피해를 입는다.', from: '로나스의 도면 · 태양의 화살' },
  blast: { name: '폭렬 탄두 모듈', slot: 'red', desc: '저격 관통탄이 적중한 자리에서 폭발해 주변 적에게 피해 2.', from: '이페스의 도면 · 판도라 폭약 공정' },
  drain: { name: '그림자 흡수 모듈', slot: 'red', desc: '근접 공격을 5번 적중시킬 때마다 HP 1을 회복한다.', from: '오큘러스의 도면 · 감시자의 시선' },
  surge: { name: '군주의 위광 모듈', slot: 'red', desc: '연속 적중 시 위력 상승. 5중첩에 왕의 일격!', how: '연속 적중 시 중첩마다 피해 +12% (4중첩까지, 최대 +48%). 5번째 적중에서 「왕의 일격」이 터진다: 중첩이 사라지고 다음 근접 3번이 2배 피해. 피격하면 중첩이 사라진다.', from: '아르제안의 도면 · 다섯 왕좌의 권위' },
  lboom: { name: 'L 부메랑 모듈', slot: 'red', desc: '근접 3타 마지막에 L자 부메랑이 날아갔다 돌아오며 두 번 때린다.', from: '엘봇의 밈 데이터 · L을 가져가' },
  spread: { name: '확산탄 모듈', slot: 'red', desc: '원거리가 탄알 4발로. 가까울수록 아프다.', how: '원거리 공격이 관통하지 않는 탄알 4발로 바뀐다. 발사 지점에서 120px 안에서 맞으면 피해 2배, 250px 넘게 날아가서 맞으면 0.6배.', from: '헬테에게 받은 데미우르고스의 도면' },
  // ----- 공격 모듈 확장 6종: 각 모듈은 entities.js 의 `// [MOD:id] 시작 ~ 끝` 블록과 짝이다 (MODULES 에서 지우면 죽은 코드가 된다) -----
  brand: { name: '그림자 낙인 모듈', slot: 'red', desc: '저격에 맞은 적에 낙인. 근접 적중 시 폭발.', how: '저격 관통탄에 맞은 적에게 6초간 보라색 낙인이 찍힌다. 낙인이 찍힌 적에게 근접 공격이 적중하면 낙인이 터져 추가 피해 3. 이미 찍힌 적은 시간만 갱신된다.', from: '오큘러스의 도면 · 감시자의 표식' },
  overload: { name: '과부하 코어 모듈', slot: 'red', desc: 'S 를 길게 눌러 충전. 3단계는 기절 + 유도 광선.', how: 'S 를 짧게 누르면 기존 저격, 길게 누르면 코어가 충전된다 (0.5초마다 1→2→3단계, 피해 1 / 3 / 5). 충전 중에는 이동 속도가 절반이고 피격하면 취소된다. 3단계 탄에 맞은 적은 1.5초 기절하고, 유도 광선 2발(발당 2)이 따로 나간다. 단계마다 색이 하늘·노랑·빨강으로 바뀐다.', from: '판도라 코어를 테우스가 개조' },
  skydive: { name: '천공 강하 모듈', slot: 'red', desc: '공중에서 ↓ + A 로 급강하. 높을수록 아프다.', how: '공중에서 ↓ + A: 아래로 급강하해 착지 충격파(반경 110)가 적에게 피해 1.5~4.5 (낙하 거리 비례). 착지 후 0.35초 경직, 재사용 1.2초. 사다리 위에서는 쓸 수 없다.', from: '아르제안의 도면 · 하늘을 가르는 번개' },
  satellite: { name: '달빛 위성 모듈', slot: 'red', desc: '3타 적중마다 위성 +1. S 로 한꺼번에 발사.', how: '근접 3타째가 적중할 때마다 달빛 위성이 1개 늘어 프로메 주위를 돈다 (최대 3). 위성은 닿은 적에게 피해 1.5. S 를 쏘면 위성 수만큼 소형 탄이 부채꼴로 나가고 위성이 모두 사라진다. 피격하면 위성 1개 소실.', from: '로나스의 도면 · 달빛의 호위' },
  anvil: { name: '단조 모루 모듈', slot: 'red', desc: '엎드려 S 로 모루 설치. 3타로 쳐서 폭발.', how: '엎드린 채(↓) S: 그 자리에 모루를 설치 (6초, 1개, 재사용 3초). 모루를 근접 3타로 치면 파편이 터져 주변 적에게 피해 3. 저격탄이 모루를 지나가면 달궈져 범위가 2배.', from: '이페스의 도면 · 판도라 단조 공정' },
  caduceus: { name: '카두케우스 반격 모듈', slot: 'red', desc: '투사체가 닿기 직전 A 로 반사. 피해 2.', how: '적 투사체가 닿기 직전(0.15초 이내)에 A 를 누르면 반사되어 적에게 피해 2. 빗나가면 그대로 맞는다. 빔 · 낙뢰 · 장판 같은 즉발 · 범위 공격은 반사할 수 없다. 성공 후 0.6초 재사용.', from: '헬테의 도면 · 날개 달린 지팡이' },
  // ----- 아이디어 노트 채택분 (2026-12): entities.js 의 `// [MOD:id] 시작 ~ 끝` 블록과 짝 -----
  clockmag: { name: '태엽 탄창 모듈', slot: 'red', desc: '원거리가 즉발 6발. 재장전 타이밍을 맞추면 강화 탄창.', how: 'S 를 누를 때마다 바로 1발 (6발 · 발당 0.7). 다 쓰면 1.2초 재장전: 바의 금색 칸에서 S 를 누르면 즉시 장전 + 강화 탄창 (발당 1.4 · 관통). 칸 밖에서 누르면 그 장전의 기회는 끝.', from: '크리온의 태엽 장치를 테우스가 개조' },
  parasol: { name: '우산 방패 모듈', slot: 'green', desc: '엎드리면 우산을 펴 정면 투사체를 막는다.', how: '지상에서 ↓ 를 누르고 있으면 나르텍스를 편다 (← → 로 방향 전환). 정면 투사체를 막고, 1개당 다음 원거리 공격 피해 +1 (최대 +4). 빔 · 파동 · 낙하물 · 돌진 · 근접은 못 막는다.', from: '프로메의 나르텍스를 테우스가 개조' },
  rewind: { name: '태엽 되감기 모듈', slot: 'green', desc: '↓ 두 번으로 3초 전 위치 · 체력으로. 30초에 1회.', how: '↓ 를 빠르게 두 번 누르면 3초 전의 위치와 체력으로 돌아가고 0.4초 무적. 30초에 1회. 바닥의 희미한 시계 표시가 돌아갈 자리다. 사다리에서는 쓸 수 없다.', from: '크리온의 낡은 태엽 시계' },
  coin: { name: '도박사의 동전 모듈', slot: 'green', desc: '20초마다 동전. 앞면 피해 2배, 뒷면 받는 피해 +1.', how: '전투 중 20초마다 동전이 튄다 (반반). 앞면: 5초 동안 주는 피해 2배. 뒷면: 5초 동안 받는 피해 +1.', from: '헬테의 도면 · 도박꾼의 행운' },
  decoy: { name: '테우스 미끼 모듈', slot: 'green', desc: 'C 로 테우스를 세워 조준형 공격을 끌어간다.', how: '전투 중 C: 지금 선 자리에 테우스가 미끼로 남아 6초 동안 조준형 공격이 그쪽을 노린다. C 를 다시 누르면 회수. 회수 뒤 12초 재사용. 장판 · 파동 · 몸통 판정에는 그대로 맞는다.', from: '오큘러스의 도면 · 시선 끌기' },
  echo: { name: '귀환 잔상 모듈', slot: 'blue', desc: '대시 출발점에 잔상. 다시 대시하면 귀환.', how: '대시하면 출발한 자리에 잔상이 3초 남는다. 그동안 Shift 를 다시 누르면 잔상 자리로 순간 귀환 (짧은 무적). 귀환할 때는 새 잔상이 남지 않는다.', from: '헬테의 도면 · 잔상의 보법' },
  hook: { name: '닻줄 갈고리 모듈', slot: 'blue', desc: '공중에서 ↑ + 대시로 발판에 갈고리를 건다.', how: '공중에서 ↑ + Shift: 위쪽 (높이 330 · 가로 260 안) 발판에 갈고리를 걸어 끌려 올라간다. 착지 전까지 1번. 걸 발판이 없으면 보통 대시.', from: '이페스의 도면 · 판도라 견인줄' },
  steam: { name: '증기 도약 부츠 모듈', slot: 'blue', desc: '↓ 로 압력을 모아 점프하면 높이 솟는다.', how: '지상에서 ↓ 를 0.6초 눌러 압력을 채운 뒤 점프 (↓ 를 뗀 직후 0.3초도 가능): 두 배 높이로 솟고 0.35초 무적. 덜 찬 ↓ + 점프는 그대로 발판 내려가기.', from: '이페스의 도면 · 판도라 증기관' },
};
// [MOD:decoy] 시작
KEYMAP.decoy = ['KeyC'];
// [MOD:decoy] 끝
const Mods = {
  // known: 보스 도전에서 모듈 창에 보여 줄 전체 목록 (얻지 못한 것은 ??? 로 표시). 스토리에서는 null = 보유한 것만
  owned: [], eq: { red: null, green: null, blue: null }, locked: {}, known: null,
  reset() { this.owned = []; this.eq = { red: null, green: null, blue: null }; this.locked = {}; this.known = null; },
  has(id) { return Object.values(this.eq).includes(id); },
  give(id, quiet) {
    if (this.owned.includes(id)) return;
    this.owned.push(id);
    if (!quiet) { sfx('pickup'); UI.toast(MODULES[id].name + ' 획득', `[${SLOTS.find(s => s.key === MODULES[id].slot).name}] 계열 모듈 · E 키로 모듈 창`); }
  },
  // 스테이지 클리어(맵 이동) 시 잠금 해제
  stageClear() { this.locked = {}; },
  toggle(id) {
    const m = MODULES[id], slot = m.slot;
    if (this.locked[slot]) return 'locked';
    this.eq[slot] = this.eq[slot] === id ? null : id;
    this.locked[slot] = true;
    return this.eq[slot] === id ? 'on' : 'off';
  },
};

function drawModIcon(c, x, y, id, s = 14) {
  const col = SLOTS.find(k => k.key === MODULES[id].slot).color;
  drawCrystal(c, x, y, s, col, G.t);
}

// ===== 모듈 창 (E): 공격 · 보조 · 이동 탭 =====
const MOD_GEO = (() => { const w = 800, h = 520, x = W / 2 - w / 2, y = H / 2 - h / 2; return { w, h, x, y, ix: x + 350, tabY: y + 62, listY: y + 112, rowH: 64, rowS: 70, vis: 4 }; })();
// 글자가 칸을 넘치면 글자 크기를 줄이고, 그래도 넘치면 … 로 줄인다
function fitText(c, text, x, y, maxW, px, bold) {
  let s = px; c.font = font(s, bold);
  while (s > 9.5 && c.measureText(text).width > maxW) { s -= .5; c.font = font(s, bold); }
  if (c.measureText(text).width > maxW) { let t = text; while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1); text = t + '…'; }
  c.fillText(text, x, y);
}
const modList = m => (Mods.known || Mods.owned).filter(id => MODULES[id].slot === SLOTS[m.tab].key);
const modGot = id => Mods.owned.includes(id);
const modFirstTab = () => { const i = SLOTS.findIndex(s => Mods.owned.some(id => MODULES[id].slot === s.key)); return i < 0 ? 0 : i; };
const modTabRect = i => ({ x: MOD_GEO.ix + i * 140, y: MOD_GEO.tabY, w: 132, h: 34 });
const modRowRect = (m, i) => ({ x: MOD_GEO.ix, y: MOD_GEO.listY + (i - m.scroll) * MOD_GEO.rowS, w: 412, h: MOD_GEO.rowH });
const modBarRect = () => ({ x: MOD_GEO.ix + 418, y: MOD_GEO.listY, w: 16, h: MOD_GEO.vis * MOD_GEO.rowS - 6 });
const inRect = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;

UI.openModules = function () {
  this.modules = { t: 0, sel: 0, tab: modFirstTab(), scroll: 0, k: 0, closing: false, msg: '', msgT: 0 };
  sfx('open');
  const done = until(() => this.modules === null);
  done.catch(() => { }); // 창이 열린 채 장면이 바뀌어 스크립트가 취소돼도 'Uncaught (in promise)' 가 뜨지 않게
  return done;
};
// 입력 처리 공통: ← → / 1 2 3 = 탭, ↑ ↓ = 선택, equip = 장착 키, 마우스(탭 · 슬롯 · 목록)
UI.modInput = function (m, equip, free) {
  const setTab = t => { if (t !== m.tab) { m.tab = t; m.sel = 0; m.scroll = 0; sfx('hover'); } };
  if (Input.hit('left')) setTab((m.tab + 2) % 3);
  if (Input.hit('right')) setTab((m.tab + 1) % 3);
  ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => { if (Input.pressed[k]) setTab(i); });
  let list = modList(m), n = list.length;
  if (n) {
    if (Input.hit('up')) { m.sel = (m.sel + n - 1) % n; sfx('hover'); }
    if (Input.hit('down')) { m.sel = (m.sel + 1) % n; sfx('hover'); }
  }
  let doEquip = equip;
  if (m.k >= 1) {
    const mp = Input.mouse;
    for (let i = 0; i < 3; i++) {
      if (inRect(mp, modTabRect(i)) && mp.click) setTab(i);
      const slotR = { x: MOD_GEO.x + 28, y: MOD_GEO.y + 72 + i * 96, w: 300, h: 80 };
      if (inRect(mp, slotR) && mp.click) setTab(i);
    }
    list = modList(m); n = list.length;
    m.scroll = clamp(m.scroll || 0, Math.max(0, m.sel - MOD_GEO.vis + 1), Math.min(m.sel, Math.max(0, n - MOD_GEO.vis)));
    for (let i = m.scroll; i < Math.min(n, m.scroll + MOD_GEO.vis); i++) {
      const r = modRowRect(m, i);
      if (inRect(mp, r)) { if (mp.moved && m.sel !== i) { m.sel = i; sfx('hover'); } if (mp.click) { m.sel = i; doEquip = true; } }
    }
    // 휠 · 스크롤바: 목록 자체를 스크롤한다 (트랙패드의 잘게 쪼개진 입력은 모아서 한 칸)
    const maxS = Math.max(0, n - MOD_GEO.vis);
    const scrollTo = s => { s = clamp(s, 0, maxS); if (s === m.scroll) return; m.scroll = s; m.sel = clamp(m.sel, s, s + MOD_GEO.vis - 1); sfx('hover'); };
    if (mp.wheel && n) {
      m.wheelAcc = (m.wheelAcc || 0) + mp.wheel;
      if (Math.abs(m.wheelAcc) >= 40) {
        const d = Math.sign(m.wheelAcc); m.wheelAcc = 0;
        if (maxS) scrollTo(m.scroll + d); else m.sel = clamp(m.sel + d, 0, n - 1);
      }
    }
    const bar = modBarRect();
    if (maxS && mp.click && inRect(mp, bar)) m.drag = true;
    if (!mp.held && !mp.click) m.drag = false;
    if (maxS && m.drag) { const th = bar.h * MOD_GEO.vis / n; scrollTo(Math.round((mp.y - bar.y - th / 2) / (bar.h - th) * maxS)); }
  }
  list = modList(m);
  if (doEquip && list.length && !modGot(list[m.sel])) { m.msg = '아직 얻지 못한 모듈이에요 · 보스를 쓰러뜨려 모아 보세요'; m.msgT = 2; sfx('warn'); doEquip = false; }
  if (doEquip && list.length) {
    if (free) Mods.locked = {};
    const r = Mods.toggle(list[m.sel]);
    if (free) Mods.locked = {};
    if (r === 'locked') { m.msg = '이 슬롯은 스테이지를 하나 클리어한 뒤에 바꿀 수 있어요'; m.msgT = 2; sfx('warn'); }
    else { sfx(r === 'on' ? 'pickup' : 'close'); m.msg = r === 'on' ? '장착 완료!' : '장착 해제'; m.msgT = 1.5; }
  }
};
UI.updateModules = function (dt) {
  const m = this.modules;
  m.t += dt; m.msgT -= dt;
  m.k = m.closing ? m.k - dt * 5 : Math.min(1, m.k + dt * 5);
  if (m.closing) { if (m.k <= 0) this.modules = null; return; }
  if (m.t < .15) return;
  if (Mods.owned.length) this.modInput(m, Input.hit('interact') || Input.pressed['Enter'], false);
  if (Input.hit('back') || Input.hit('modules') || Input.pressed['KeyQ'] || Input.pressed['Tab']) { m.closing = true; sfx('close'); }
};
UI.drawModules = function (c, m) {
  const G2 = MOD_GEO, k = easeOut(clamp(m.k, 0, 1)), { w, h, x, y, ix } = G2;
  const list = modList(m), n = list.length, slot = SLOTS[m.tab];
  m.scroll = clamp(m.scroll || 0, Math.max(0, m.sel - G2.vis + 1), Math.min(m.sel, Math.max(0, n - G2.vis)));
  c.save(); c.globalAlpha = k;
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, W, H);
  c.translate(W / 2, H / 2); c.scale(.92 + .08 * k, .92 + .08 * k); c.translate(-W / 2, -H / 2);
  c.fillStyle = 'rgba(8,20,28,.97)'; rrect(c, x, y, w, h, 14); c.fill();
  c.strokeStyle = '#5ff3ff'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#fff'; c.font = font(24, true); c.fillText('모듈', x + 28, y + 44);
  c.fillStyle = '#8feaf2'; c.font = font(14); c.fillText('MODULE · 같은 계열은 1개만 장착 · 바꾼 슬롯은 스테이지 클리어 후 다시 변경', x + 96, y + 43);
  // 장착 슬롯 (왼쪽)
  SLOTS.forEach((s, i) => {
    const sx = x + 28, sy = y + 72 + i * 96, id = Mods.eq[s.key], on = i === m.tab;
    c.fillStyle = on ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.05)'; rrect(c, sx, sy, 300, 80, 10); c.fill();
    c.strokeStyle = s.color; c.lineWidth = on ? 3 : 1.5; c.globalAlpha = k * (on ? 1 : .6); c.stroke(); c.globalAlpha = k;
    c.fillStyle = s.color; c.font = font(15, true); c.fillText(s.name + ' 슬롯', sx + 14, sy + 24);
    if (Mods.locked[s.key]) { c.fillStyle = 'rgba(255,255,255,.5)'; c.font = font(12); c.textAlign = 'right'; c.fillText('잠김', sx + 288, sy + 24); c.textAlign = 'left'; }
    if (id) { drawModIcon(c, sx + 34, sy + 56, id, 13); c.fillStyle = '#fff'; fitText(c, MODULES[id].name, sx + 62, sy + 61, 228, 17, true); }
    else { c.fillStyle = 'rgba(255,255,255,.3)'; c.font = font(15); c.fillText('비어 있음', sx + 14, sy + 58); }
  });
  // 탭 (오른쪽 위)
  SLOTS.forEach((s, i) => {
    const r = modTabRect(i), on = i === m.tab, cnt = Mods.owned.filter(id => MODULES[id].slot === s.key).length;
    const all = Mods.known ? Mods.known.filter(id => MODULES[id].slot === s.key).length : 0;
    c.fillStyle = on ? s.color + '33' : 'rgba(255,255,255,.05)'; rrect(c, r.x, r.y, r.w, r.h, 8); c.fill();
    c.strokeStyle = on ? s.color : 'rgba(255,255,255,.18)'; c.lineWidth = on ? 2.5 : 1; c.stroke();
    c.textAlign = 'center'; c.fillStyle = on ? '#fff' : cnt ? '#bcd' : 'rgba(255,255,255,.35)'; c.font = font(15, on);
    c.fillText(all ? `${s.name} ${cnt}/${all}` : `${s.name} ${cnt}`, r.x + r.w / 2, r.y + 23); c.textAlign = 'left';
  });
  // 목록 (선택한 계열만)
  const iy = G2.listY;
  if (!n) { c.fillStyle = 'rgba(255,255,255,.4)'; c.font = font(15); c.fillText(Mods.owned.length ? `${slot.name} 계열 모듈이 아직 없어요` : '아직 모듈이 없어요', ix + 6, iy + 36); }
  if (n > G2.vis) { // 스크롤바 (휠 · 드래그)
    const bar = modBarRect(), th = bar.h * G2.vis / n, ty = bar.y + (bar.h - th) * m.scroll / (n - G2.vis);
    c.fillStyle = 'rgba(255,255,255,.1)'; rrect(c, bar.x + 4, bar.y, 8, bar.h, 4); c.fill();
    c.fillStyle = m.drag ? '#c8fbff' : '#5ff3ff'; rrect(c, bar.x + 4, ty, 8, th, 4); c.fill();
  }
  list.forEach((id, i) => {
    if (i < m.scroll || i >= m.scroll + G2.vis) return;
    const md = MODULES[id], sel = i === m.sel, r = modRowRect(m, i), on = Mods.has(id), by = r.y;
    c.fillStyle = sel ? 'rgba(95,243,255,.16)' : 'rgba(255,255,255,.04)'; rrect(c, r.x, by, r.w, r.h, 10); c.fill();
    c.strokeStyle = sel ? '#5ff3ff' : 'rgba(255,255,255,.15)'; c.lineWidth = sel ? 2.5 : 1; c.stroke();
    if (!modGot(id)) { // 얻지 못한 모듈: 이름 · 설명을 가리고 얻는 곳만 알려 준다
      c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(ix + 32, by + r.h / 2, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.font = font(17, true); c.textAlign = 'center'; c.fillText('?', ix + 32, by + r.h / 2 + 6); c.textAlign = 'left';
      c.fillStyle = 'rgba(255,255,255,.55)'; c.font = font(17, true); c.fillText('???', ix + 62, by + 22);
      c.fillStyle = 'rgba(191,227,255,.45)'; c.font = font(12); c.fillText('아직 얻지 못한 모듈', ix + 62, by + 40);
      const src = typeof modSource === 'function' && modSource(id);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.font = font(12); c.fillText(src ? `보스 도전 · ${src} 격파 보상` : '', ix + 62, by + 57);
      return;
    }
    drawModIcon(c, ix + 32, by + r.h / 2, id, 16);
    c.fillStyle = '#fff'; fitText(c, md.name, ix + 62, by + 22, on ? 250 : 336, 17, true);
    if (on) { c.fillStyle = slot.color; c.font = font(12, true); c.textAlign = 'right'; c.fillText('장착 중', ix + r.w - 14, by + 22); c.textAlign = 'left'; }
    c.fillStyle = '#bfe3ff'; fitText(c, md.desc, ix + 62, by + 40, 336, 12, false);
    c.fillStyle = 'rgba(255,255,255,.45)'; fitText(c, md.from, ix + 62, by + 57, 336, 12, false);
  });
  // 선택한 모듈의 상세 설명 (목록 줄에는 한 줄 요약만 보이므로 조작법 · 수치를 여기에 보여 준다)
  if (n) {
    const sid = list[clamp(m.sel, 0, n - 1)], md = MODULES[sid], dy = y + h - 120;
    c.fillStyle = 'rgba(255,255,255,.05)'; rrect(c, x + 28, dy, w - 56, 62, 8); c.fill();
    c.fillStyle = '#d6efff'; c.font = font(13); wrapText(c, modGot(sid) ? md.how || md.desc : '??? · 아직 얻지 못한 모듈입니다. 보스 도전에서 보스를 쓰러뜨리면 일정 확률로 얻습니다.', w - 84).slice(0, 3).forEach((ln, i) => c.fillText(ln, x + 42, dy + 20 + i * 17));
  }
  // 안내
  c.textAlign = 'center';
  if (m.msgT > 0) { c.fillStyle = m.msg.includes('스테이지') ? '#ffb070' : '#ffe08a'; c.font = font(16, true); c.fillText(m.msg, W / 2, y + h - 46); }
  c.fillStyle = 'rgba(207,239,255,.75)'; c.font = font(14);
  c.fillText('← → 계열 변경    ↑ ↓ · 휠 선택    [F] 장착 / 해제    [E · Esc] 닫기', W / 2, y + h - 18);
  c.textAlign = 'left';
  c.restore();
};

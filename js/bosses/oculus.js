'use strict';
// ===== 보스 도전: 데미우르고스 오큘러스 (하데스) — 감시와 그림자 =====
// 나디르 지하. 숨겨진 감시 카메라(카메라 눈)로 모든 것을 지켜보고 조작한다.
// 감시망: 천장에 매달린 카메라가 플레이어를 비추면 '관측도'가 오른다.
//  · 어둠의 투구: 카메라 불빛 밖의 오큘러스(와 분신)는 완전히 보이지 않는다 (판정은 그대로. 등장 · 2페이즈 전환 · 노출 · 격파 때는 보인다)
//  · 관측도 ≥ 25%일 때만 보스가 프로메의 위치를 정확히 안다 (사각지대에 숨으면 마지막 관측 위치(?)를 공격한다)
//  · 관측도 100% = 관측 완료 → 현재 위치에 그림자 창(점점 늘어남)
//  · 카메라가 살아 있는 동안 오큘러스는 감시 방벽으로 피해를 크게 덜 받고, 카메라를 모두 부수면 노출(피해 증가)
//  · 카메라를 전부 부수는 순간 오큘러스가 '빈사'(1페이즈 4초 · 2페이즈 3초): 공격을 멈추고 받는 피해 ×1.6. 첫 카메라가 복구되면 즉시 끝, 재발동은 10초 뒤부터
//  · 카메라는 프로메의 최근 3초 동선을 녹화해 '재방송' 유령으로 되돌려 보낸다 (가만히 서 있으면 그 자리에 유령)
//  · 카메라 해킹: 부서진 카메라 아래에서 F → 아군 카메라(한 번에 1대, 9초). 그 자리에서 수직 아래로 고정된 빛 안의 오큘러스는 계속 보인다. 시간이 다 되거나 다른 카메라를 해킹하면 다시 부서진 카메라로 돌아가 보스가 복구한다
//  · 카론의 동전: 무작위로 흩어진 동전 3개를 모으면 12초간 스틱스 감속이 사라지고 빨라진다
// 하데스 모티프: 케르베로스(머리 셋 그림자 사냥개 — 달려오다 프로메 앞에서 도약해 덮친다), 스틱스 강(발이 느려지는 검은 물), 비덴트(두 갈래 창), 어둠의 투구
// 1페이즈: 카메라 3대 + 그림자 이동/구체/분신/재방송/사냥개/스틱스 · 2페이즈(HP 50%): 조명 소등 + 카메라 불빛만, 카메라 4대, 암전 연속 창
(() => {

const hr = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const VIO = '#8f7dff', NAVY = '#1c1f4a', NAVY_D = '#11132e';
// 카메라 복구 시간(초) · 빈사 상태: 지속(1p/2p) · 재발동 대기 · 받는 피해 배율(전멸 노출 ×1.3 을 대체) · 2페이즈 암전 목표
// (11/10 → 6/7: 절반 가까이 줄이되, 카메라를 전부 부숴야 하는 빈사 규칙이 성립하도록 3대(1p)·4대(2p)를 돌아다니며 부술 최소 시간을 남긴다)
const EYE_REPAIR_P1 = 6, EYE_REPAIR_P2 = 7, DAZE_DUR_P1 = 4, DAZE_DUR_P2 = 3, DAZE_CD = 10, DAZE_MUL = 1.6, DAZE_DARK = .55;
// 카메라 해킹: 아군 빛 기둥의 반폭 · F 를 누를 수 있는 좌우 거리 · 아군으로 남는 시간(초) · 풀린 직후 같은 카메라를 다시 해킹할 수 없는 시간
const ALLY_HALF = 75, HACK_REACH = 60, ALLY = '#5ff3ff', HACK_SEC = 9, HACK_LOCK = 1.2;
// 케르베로스 도약: 프로메 앞 이 거리에서 웅크리고(착지점 고정) 뛴다 · 웅크림 · 체공 · 정점 높이 · 착지 충격 반폭 · 충격 높이 · 충격 판정 지속 · 착지 뒤 빈틈(1p/2p)
const HOUND_RANGE = 340, HOUND_CROUCH = [.42, .32], HOUND_FLY = [.66, .56], HOUND_APEX = [170, 190], HOUND_HALF = 105, HOUND_HIGH = 58, HOUND_ACTIVE = .14, HOUND_STUN = [1.3, 1.0], HOUND_RUN = [800, 920];
// 스틱스: 감속(stickyT, 속도 1/2)에 더해 이동 거리를 이 배율로 줄인다 (합쳐 30%) · 카론의 동전: 필요 수 · 효과 시간 · 가속 배율 · 첫 등장 · 효과 뒤 재등장
const STYX_MUL = .6, COIN_NEED = 3, FERRY_SEC = 12, FERRY_MUL = 1.25, COIN_FIRST = 3, COIN_RESPAWN = 8;

// ----- 공용 그리기 도구 -----
const OUT = 'rgba(7,8,26,.92)';
// 경로를 채우고 윤곽선을 그린다 (rimCol 이 있으면 바깥쪽에 얇은 보랏빛 림 라이트)
function inked(c, fill, rimCol, lw = 1.3) {
  if (rimCol) { c.save(); c.strokeStyle = rimCol; c.lineWidth = lw + 2.2; c.lineJoin = 'round'; c.stroke(); c.restore(); }
  c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke();
}
// 3톤 셀 셰이딩: 오른쪽 아래 그림자 띠 + 바탕색 + 왼쪽 위 밝은 띠. f 는 좌우 반전 값(광원을 화면 좌상단에 고정)
const ROBE = ['#3d4188', '#2a2d66', '#1a1c46'], DEEP = ['#2a2d62', '#1b1d48', '#121332'], PALE = ['#f6f4fd', '#dcd9ea', '#a9a5c8'];
function cel(c, path, [lit, base, shade], f = 1, rim = null, lw = 1.3) {
  if (rim) { path(); c.strokeStyle = rim; c.lineWidth = lw + 1.8; c.lineJoin = 'round'; c.stroke(); }
  path(); c.fillStyle = shade; c.fill();
  c.save(); path(); c.clip(); c.translate(-2.4 * f, -3); path(); c.clip(); c.fillStyle = lit; c.fill();
  c.translate(3.8 * f, 4.8); path(); c.fillStyle = base; c.fill(); c.restore();
  path(); c.strokeStyle = OUT; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke();
}
// 카메라 렌즈: 금속 링 · 눈금 · 심연 유리 · 조리개 날 6장 · 빛나는 홍채 · 반사광
function lens(c, x, y, r, o = {}) {
  const col = o.hot ? '#ff4d6a' : (o.col || VIO), lx = o.lx || 0, ly = o.ly || 0, gl = o.glow ?? 1, t = o.t || 0;
  cel(c, () => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); }, ['#7b7ea0', '#44476a', '#23243e'], o.f || 1, null, 1.2);
  c.strokeStyle = 'rgba(200,196,240,.45)'; c.lineWidth = .9;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + t * .15; c.beginPath(); c.moveTo(x + Math.cos(a) * (r - .8), y + Math.sin(a) * (r - .8)); c.lineTo(x + Math.cos(a) * (r - 2.4), y + Math.sin(a) * (r - 2.4)); c.stroke(); }
  c.fillStyle = '#05061a'; c.beginPath(); c.arc(x, y, r * .72, 0, 6.2832); c.fill();
  const ap = r * (o.open ?? .4);
  c.save(); c.translate(x + lx * .5, y + ly * .5); c.rotate(t * .3);
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3); c.fillStyle = i % 2 ? '#262846' : '#3b3e66';
    c.beginPath(); c.moveTo(ap * .9, -ap * .15); c.lineTo(r * .68, -r * .24); c.lineTo(r * .68, r * .16); c.lineTo(ap * .9, ap * .3); c.closePath(); c.fill();
  }
  c.restore();
  c.save(); c.shadowColor = col; c.shadowBlur = 8 * gl; c.fillStyle = col; c.beginPath(); c.arc(x + lx, y + ly, ap * .95, 0, 6.2832); c.fill(); c.restore();
  c.fillStyle = '#05060f'; c.beginPath(); c.ellipse(x + lx, y + ly, ap * .28, ap * .62, 0, 0, 6.2832); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.1; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r * .6, 3.6, 4.5); c.stroke(); c.beginPath(); c.arc(x, y, r * .6, 5.2, 5.6); c.stroke(); c.lineCap = 'butt';
}
// 혼령 등불 (벨트에 매달린 보랏빛 불꽃)
function lantern(c, x, y, t, ph, col) {
  c.strokeStyle = 'rgba(200,196,240,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x, y); c.stroke();
  c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.lineTo(x + 5, y + 8); c.lineTo(x - 5, y + 8); c.closePath(); inked(c, '#242647', 'rgba(150,130,255,.5)', 1);
  const f = 1 + Math.sin(t * 9 + ph) * .18;
  c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y + 4, 0, x, y + 4, 12 * f); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00');
  c.fillStyle = g; c.fillRect(x - 13, y - 9, 26, 26); c.restore();
  c.fillStyle = '#f4f0ff'; c.beginPath(); c.moveTo(x, y + 1.5); c.quadraticCurveTo(x + 3, y + 5, x, y + 7.5); c.quadraticCurveTo(x - 3, y + 5, x, y + 1.5); c.fill();
}

// ----- 오큘러스 그리기 (발밑 기준) -----
function drawOculus(c, x, y, face, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2.2)', x - 130, y - 190, 260, 230, g => drawOculus(g, x, y, face, { ...st, flash: false }));
  const t = st.t || 0, fake = !!st.fake, down = !!st.down;
  const RIM = st.dim ? (fake ? 'rgba(170,230,255,.95)' : 'rgba(200,188,255,.95)') : fake ? 'rgba(127,216,255,.65)' : 'rgba(150,130,255,.38)', // dim: 암전 속 윤곽 보강
     SIG = fake ? '#7fd8ff' : VIO, SIG_L = fake ? '#d5f4ff' : '#cfc6ff';
  c.save(); c.translate(x, y);
  if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
  c.scale(face, 1);
  // 후광 (보스 선택 · 대화 초상용): 거대한 눈 문양의 빛무리
  if (st.portrait) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const hg = c.createRadialGradient(0, -78, 4, 0, -78, 72); hg.addColorStop(0, 'rgba(150,130,255,.3)'); hg.addColorStop(1, 'rgba(70,50,200,0)');
    c.fillStyle = hg; c.fillRect(-80, -150, 160, 160);
    c.strokeStyle = 'rgba(190,175,255,.28)'; c.lineWidth = 1; for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(0, -78, 32 + i * 16, 0, 6.2832); c.stroke(); }
    c.restore();
  }
  const faint = !!st.faint; // 빈사: 앞으로 기울어 떨리는 자세
  const hov = down || faint ? 0 : Math.sin(t * 2) * 3, br = down ? 0 : Math.sin(t * 1.6) * .012;
  c.translate(0, -hov); c.rotate(down ? .35 : faint ? .2 + Math.sin(t * 16) * .018 : 0);
  const sway = Math.sin(t * 2.4) * 3, sway2 = Math.sin(t * 2.4 - .9) * 4;
  // 그림자 연기 (다리 대신)
  for (let i = 0; i < 5; i++) {
    const k = (t * .8 + i / 5) % 1;
    c.fillStyle = `rgba(36,24,84,${.4 * (1 - k)})`; ell(c, Math.sin(i * 2.1 + t) * 12, -3 + k * 7, 17 + k * 15, 5 + k * 3); c.fill();
  }
  // 등 뒤로 펄럭이는 망토
  cel(c, () => { c.beginPath(); c.moveTo(-9, -78); c.quadraticCurveTo(-30 + sway2 * .6, -62, -36 + sway2 * 1.6, -26); c.lineTo(-30 + sway2, -10 + Math.sin(t * 3) * 2); c.lineTo(-22, -22); c.quadraticCurveTo(-16, -50, -4, -70); c.closePath(); }, DEEP, face, RIM);
  // 로브 (끝이 찢긴 밑단)
  c.save(); c.scale(1, 1 + br);
  cel(c, () => {
    c.beginPath(); c.moveTo(-13, -80); c.quadraticCurveTo(-22, -42, -25 + sway * .5, -6);
    for (let i = 0; i <= 6; i++) c.lineTo(-25 + sway * .5 + i * (50 + sway * .5) / 6, -2 - (i % 2 ? 7 : 0) + Math.sin(t * 2.6 + i * 1.3) * 1.6);
    c.quadraticCurveTo(22, -42, 13, -80); c.closePath();
  }, ROBE, face, RIM);
  // 주름
  c.lineCap = 'round'; c.strokeStyle = DEEP[1]; c.lineWidth = 1.6;
  for (const fx of [-8, 7]) { c.beginPath(); c.moveTo(fx * .7, -34); c.quadraticCurveTo(fx + sway * .2, -28, fx * 1.25 + sway * .5, -20); c.stroke(); }
  c.lineCap = 'butt';
  // 밑단의 작은 눈 문양 띠
  c.strokeStyle = 'rgba(150,130,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-22 + sway * .5, -18); c.lineTo(22 + sway * .5, -18); c.stroke();
  for (let i = 0; i < 3; i++) { const ex = -12 + i * 12 + sway * .55, ey = -12; c.fillStyle = PALE[1]; ell(c, ex, ey, 3.3, 1.9); c.fill(); c.fillStyle = SIG; ell(c, ex + Math.sin(t * 1.5 + i) * .8, ey, 1.1, 1.1); c.fill(); }
  // 허리 띠 + 중앙 문양
  c.beginPath(); c.moveTo(-14, -42); c.lineTo(14, -42); c.lineTo(15, -36); c.lineTo(-15, -36); c.closePath(); inked(c, DEEP[1], null, 1);
  c.fillStyle = SIG; c.shadowColor = SIG; c.shadowBlur = 4; c.beginPath(); c.moveTo(0, -43); c.lineTo(4, -39); c.lineTo(0, -35); c.lineTo(-4, -39); c.closePath(); c.fill(); c.shadowBlur = 0;
  c.restore();
  // 혼령 등불 (허리에 매달림, 흔들림)
  if (!down) { lantern(c, -15 + sway * .3, -36, t, 0, fake ? '#7fd8ff' : '#a78bff'); lantern(c, 17 + sway * .3, -35, t, 2, fake ? '#7fd8ff' : '#a78bff'); }
  // 뒤쪽 팔 (소매 + 창백한 손)
  const armUp = st.charge ? 1 : 0;
  cel(c, () => { c.beginPath(); c.moveTo(-8, -74); c.quadraticCurveTo(-22 - armUp * 4, -62 - armUp * 10, -20 - armUp * 6, -50 - armUp * 22 + sway * .3); c.lineTo(-12 - armUp * 6, -46 - armUp * 22); c.quadraticCurveTo(-8, -58, -2, -68); c.closePath(); }, ROBE, face);
  c.fillStyle = '#e3e0f2'; ell(c, -17 - armUp * 6, -48 - armUp * 22 + sway * .2, 3.2, 4); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  if (armUp) { c.save(); c.globalCompositeOperation = 'lighter'; const og = c.createRadialGradient(-23, -72, 0, -23, -72, 16); og.addColorStop(0, SIG_L); og.addColorStop(1, 'rgba(120,100,255,0)'); c.fillStyle = og; c.fillRect(-40, -90, 34, 34); c.restore(); }
  // 어깨 망토 (가시 달린 견갑)
  cel(c, () => { c.beginPath(); c.moveTo(-18, -74); c.lineTo(-22, -84); c.lineTo(-13, -79); c.lineTo(-8, -88); c.lineTo(0, -78); c.lineTo(8, -88); c.lineTo(13, -79); c.lineTo(22, -84); c.lineTo(18, -74); c.quadraticCurveTo(0, -68, -18, -74); c.closePath(); }, DEEP, face, RIM);
  c.strokeStyle = 'rgba(227,224,242,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-15, -75); c.quadraticCurveTo(0, -70, 15, -75); c.stroke();
  // 후드 (뒤로 늘어진 뾰족한 끝)
  const tip = Math.sin(t * 2.2) * 3;
  cel(c, () => { c.beginPath(); c.moveTo(-16, -76); c.quadraticCurveTo(-18, -100, -2, -112); c.quadraticCurveTo(-14 + tip * .4, -112, -27 + tip, -104 + tip * .5); c.quadraticCurveTo(-8, -98, 5, -112); c.quadraticCurveTo(17, -104, 16, -78); c.closePath(); }, ROBE, face, RIM);
  // 후드 안쪽 어둠
  c.beginPath(); c.ellipse(5, -88, 9.5, 13.5, 0, 0, 6.2832); c.fillStyle = '#04050f'; c.fill(); c.strokeStyle = 'rgba(150,130,255,.5)'; c.lineWidth = 1; c.stroke();
  // 창백한 가면 (아랫부분만 드러남)
  cel(c, () => { c.beginPath(); c.moveTo(0, -82); c.quadraticCurveTo(6, -78, 12, -82); c.lineTo(10, -74); c.quadraticCurveTo(5.5, -69, 1, -74); c.closePath(); }, PALE, face, null, 1);
  c.strokeStyle = 'rgba(40,36,90,.7)'; c.lineWidth = .9; c.beginPath(); c.moveTo(3, -75.5); c.quadraticCurveTo(5.8, -74.2, 8.6, -75.6); c.stroke();
  // 어둠 속의 가는 눈빛
  if (!down) { c.fillStyle = SIG_L; c.shadowColor = SIG; c.shadowBlur = 6; c.fillRect(2, -86.5, 3.4, 1.3); c.fillRect(7.6, -86.5, 3.4, 1.3); c.shadowBlur = 0; }
  // 후드 가장자리의 작은 눈 4개
  for (let i = 0; i < 4; i++) { const a = -2.7 + i * .6, ex = 5 + Math.cos(a) * 13.5, ey = -88 + Math.sin(a) * 17.5; c.fillStyle = '#e3e0f2'; ell(c, ex, ey, 1.8, 1.1); c.fill(); c.fillStyle = SIG; ell(c, ex + Math.sin(t * 1.4 + i) * .5, ey, .7, .7); c.fill(); }
  // 이마의 거대한 눈 문양 (빛줄기 + 눈동자)
  const look = down ? 0 : Math.sin(t * .9) * 1.6;
  c.save(); c.translate(3, -101);
  c.strokeStyle = SIG; c.lineWidth = 1; c.shadowColor = SIG; c.shadowBlur = fake ? 4 : 6;
  for (let i = 0; i < 7; i++) { const a = -Math.PI + i * (Math.PI / 6); c.beginPath(); c.moveTo(Math.cos(a) * 10, Math.sin(a) * 6); c.lineTo(Math.cos(a) * 14, Math.sin(a) * 9); c.stroke(); }
  c.beginPath(); c.moveTo(-9.5, 0); c.quadraticCurveTo(0, -7.5, 9.5, 0); c.quadraticCurveTo(0, 7.5, -9.5, 0); c.closePath(); c.fillStyle = '#efecff'; c.fill(); c.shadowBlur = 0; c.strokeStyle = SIG; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = SIG; c.shadowColor = SIG; c.shadowBlur = fake ? 5 : 8; c.beginPath(); c.arc(look, 0, 3.6, 0, 6.2832); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#05060f'; c.beginPath(); c.ellipse(look, 0, 1.2, 3, 0, 0, 6.2832); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, look - 1.3, -1.4, .9, .9); c.fill();
  if (down) { c.fillStyle = '#05060f'; c.fillRect(-11, -1.6, 22, 3.2); }
  c.restore();
  // 어둠의 투구: 후드 위의 뾰족한 관 + 떠 있는 보석
  cel(c, () => { c.beginPath(); c.moveTo(-9, -108); c.lineTo(-12, -121); c.lineTo(-5, -113); c.lineTo(-1, -127); c.lineTo(4, -114); c.lineTo(9, -125); c.lineTo(11, -112); c.lineTo(15, -120); c.lineTo(13, -106); c.closePath(); }, ['#3a3578', '#201c4c', '#120f30'], face, RIM, 1.2);
  const gy = -134 + Math.sin(t * 2.6) * 1.6; c.fillStyle = SIG_L; c.shadowColor = SIG; c.shadowBlur = 9; c.beginPath(); c.moveTo(-1, gy - 5); c.lineTo(2.5, gy); c.lineTo(-1, gy + 5); c.lineTo(-4.5, gy); c.closePath(); c.fill(); c.shadowBlur = 0;
  // 지팡이: 카메라 렌즈 오브 (휘두를 때는 하데스의 비덴트 — 두 갈래 창)
  const sa = st.staff ?? 0;
  c.save(); c.translate(29, -50); c.rotate(-0.1 + sa * 1.9);
  c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 42); c.lineTo(0, -32); c.stroke();
  c.strokeStyle = '#4a4e74'; c.lineWidth = 3.2; c.stroke();
  c.strokeStyle = '#7b7ea0'; c.lineWidth = 1; c.beginPath(); c.moveTo(-.8 * face, 41); c.lineTo(-.8 * face, -31); c.stroke();
  c.strokeStyle = 'rgba(190,185,235,.6)'; c.lineWidth = 1; for (const ry of [-18, 0, 20]) { c.beginPath(); c.moveTo(-2.6, ry); c.lineTo(2.6, ry); c.stroke(); }
  if (sa > .05 || st.charge) {
    c.save(); c.shadowColor = SIG; c.shadowBlur = 10; c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = 5.6; c.beginPath(); c.moveTo(-9, -38); c.quadraticCurveTo(-10, -52, -6, -64); c.moveTo(9, -38); c.quadraticCurveTo(10, -52, 6, -64); c.moveTo(-9, -38); c.lineTo(9, -38); c.stroke();
    c.strokeStyle = SIG_L; c.lineWidth = 3; c.beginPath(); c.moveTo(-9, -38); c.quadraticCurveTo(-10, -52, -6, -64); c.moveTo(9, -38); c.quadraticCurveTo(10, -52, 6, -64); c.moveTo(-9, -38); c.lineTo(9, -38); c.stroke(); c.restore();
  }
  lens(c, 0, -40, 9.5, { t, f: face, col: SIG, glow: st.charge ? 1.4 : .6 + Math.sin(t * 4) * .3, open: st.charge ? .55 : .42 });
  c.restore();
  // 앞쪽 팔 (지팡이를 쥔 소매 + 손)
  cel(c, () => { c.beginPath(); c.moveTo(4, -74); c.quadraticCurveTo(28, -73, 36 + sway * .2, -50); c.lineTo(22, -46); c.quadraticCurveTo(16, -62, 2, -68); c.closePath(); }, ROBE, face, RIM);
  c.fillStyle = '#e3e0f2'; ell(c, 29, -50, 4.2, 3.6); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  // 분신: 지직거리는 신호 노이즈
  if (fake) { c.save(); c.globalAlpha *= .5; c.fillStyle = 'rgba(127,216,255,.55)'; for (let i = 0; i < 4; i++) { const gy2 = -((t * 60 + i * 31) % 120); c.fillRect(-26, gy2, 52, 1.4); } c.restore(); }
  c.restore(); c.filter = 'none';
}

// ----- 그림자 창 (표식 위치 바닥에서 솟구침) -----
class ShadowLance extends Entity {
  constructor(x, groundY, warn = .6) { super(x - 28, groundY - 150, 56, 150); this.gx = x; this.gy = groundY; this.warn = warn; this.hit = false; this.z = 6; this.played = false; }
  update(dt) {
    super.update(dt);
    const t = this.t - this.warn;
    if (t > 0 && !this.played) { this.played = true; sfx('boom'); World.shake(4, .12); Particles.burst(this.gx, this.gy, 12, { color: VIO, glow: true, max: 220, g: 300 }); }
    if (t > 0 && t < .25 && !this.hit) {
      const p = World.player, h = 150 * clamp(t / .08, 0, 1);
      if (p && overlap({ x: this.gx - 24, y: this.gy - h, w: 48, h }, p)) { if (p.damage(2, this)) this.hit = true; }
    }
    if (t > .6) this.dead = true;
  }
  draw(c) {
    const t = this.t - this.warn, x = this.gx, y = this.gy;
    if (t < 0) {
      const k = clamp(this.t / this.warn, 0, 1);
      c.save();
      c.fillStyle = `rgba(20,10,50,${.3 + .5 * k})`; ell(c, x, y, 34 + 10 * k, 7); c.fill();
      c.strokeStyle = `rgba(143,125,255,${.4 + .5 * k})`; c.lineWidth = 2;
      for (let i = 0; i < 2; i++) { const r = ((this.t * 1.8 + i * .5) % 1) * 46; c.globalAlpha = 1 - r / 46; ell(c, x, y, r, r * .2); c.stroke(); }
      c.globalAlpha = .12 + .2 * k; c.fillStyle = '#ff4d6a'; c.fillRect(x - 20, y - 150, 40, 150);
      c.globalAlpha = .7; c.strokeStyle = '#ff4d6a'; c.lineWidth = 2; const r = 24 - 10 * k;
      c.beginPath(); c.arc(x, y - 40, r, 0, Math.PI * 2); c.moveTo(x - r - 6, y - 40); c.lineTo(x + r + 6, y - 40); c.moveTo(x, y - 40 - r - 6); c.lineTo(x, y - 40 + r + 6); c.stroke();
      c.restore();
      return;
    }
    const up = clamp(t / .08, 0, 1) * (1 - clamp((t - .35) / .25, 0, 1)), fade = 1 - clamp((t - .3) / .3, 0, 1);
    c.save();
    // 바닥 균열 + 어둠의 안개
    c.fillStyle = `rgba(14,8,40,${.55 * fade})`; ell(c, x, y, 40, 7); c.fill();
    c.strokeStyle = `rgba(170,150,255,${.8 * fade})`; c.lineWidth = 1.6; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const sx = (i - 3) * 13, ex = sx * 1.6, ey = (i % 2 ? 3 : 1.5); c.beginPath(); c.moveTo(x + sx * .3, y); c.lineTo(x + sx, y + 1 + ey * .4); c.lineTo(x + ex, y + ey); c.stroke(); }
    c.lineCap = 'butt';
    // 흑요석 파편 (두 면으로 나뉜 가시)
    c.shadowColor = VIO; c.shadowBlur = 18 * fade;
    const spikes = [[0, 150, 14], [-14, 100, 9], [14, 112, 10], [-24, 60, 7], [24, 70, 7]];
    for (const [ox, h, w] of spikes) {
      const tx = x + ox + Math.sin(t * 30 + ox) * 1.2, ty = y - h * up;
      c.beginPath(); c.moveTo(x + ox - w, y); c.lineTo(tx, ty); c.lineTo(x + ox, y); c.closePath(); c.fillStyle = '#0a0820'; c.fill();
      c.beginPath(); c.moveTo(x + ox, y); c.lineTo(tx, ty); c.lineTo(x + ox + w, y); c.closePath(); c.fillStyle = '#231f5c'; c.fill();
      c.strokeStyle = 'rgba(200,185,255,.9)'; c.lineWidth = 1.4; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(x + ox - w, y); c.lineTo(tx, ty); c.lineTo(x + ox + w, y); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x + ox + w * .15, y - h * up * .55); c.stroke();
    }
    c.restore();
  }
}

// ----- 카메라 눈 (천장에 매달려 프로메를 비춘다) -----
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
class OculusEye extends Enemy {
  constructor(boss, slotX, baseY, range, ph) {
    super(slotX - 15, baseY - 15, 30, 30, 3);
    this.boss = boss; this.slotX = slotX; this.baseX = slotX; this.baseY = baseY; this.range = range; this.ph = ph;
    this.heavy = true; this.broken = false; this.respawnT = 0; this.ang = Math.PI / 2; this.sweep = Math.PI / 2; this.z = 2; this.spawnK = 0; this.sees = false; this.lockT = 0;
    this.ally = false; this.allyK = 0; this.allyT = 0; this.hackLockT = 0; // 해킹한 아군 카메라 · 빛이 켜지는 정도 · 아군으로 남은 시간 · 풀린 직후 재해킹 금지 시간
  }
  get repairSec() { return this.boss.phase2 ? EYE_REPAIR_P2 : EYE_REPAIR_P1; }
  get half() { return this.boss.phase2 ? .3 : .27; }
  update(dt) {
    super.update(dt);
    this.spawnK = Math.min(1, this.spawnK + dt * 2);
    this.lockT = Math.max(0, this.lockT - dt);
    this.hackLockT = Math.max(0, this.hackLockT - dt);
    if (this.broken) {
      this.sees = false;
      // 아군 카메라: 그 자리에서 비추다가 시간이 다 되면 해킹이 풀려 다시 부서진 카메라(보스가 복구)로 돌아간다
      if (this.ally) {
        this.allyT -= dt;
        if (this.allyT <= 0) { this.release(true); return; }
        this.allyK = Math.min(1, this.allyK + dt * 2.5, this.allyT / .6);
        return;
      }
      if (this.canHack() && Input.hit('interact')) { for (const k of KEYMAP.interact) Input.pressed[k] = false; this.boss.hack(this); return; }
      this.respawnT -= dt;
      if (Math.random() < .2) Particles.add({ x: this.cx + rand(-8, 8), y: this.cy, vx: rand(-40, 40), vy: rand(40, 120), g: 400, life: .4, size: 2, color: '#ffd27a' });
      if (this.respawnT <= 0) { this.broken = false; this.hittable = true; this.hp = this.maxHp; sfx('beep'); UI.flash('#2a1f6a', .12); }
      return;
    }
    const p = World.player, b = this.boss, sp = b.phase2 ? 1.35 : 1;
    // 천장 레일: 사각지대에 숨어도 카메라가 천천히 프로메 쪽으로 이동해 결국 다시 비춘다
    const want = p ? clamp(this.slotX + (p.cx - this.slotX) * .45, this.slotX - 170, this.slotX + 170) : this.slotX;
    this.baseX = lerp(this.baseX, want, 1 - Math.pow(.6, dt));
    this.x = this.baseX + Math.sin(this.t * .45 * sp + this.ph) * this.range - this.w / 2;
    this.y = this.baseY + Math.sin(this.t * 1.7 + this.ph) * 8 - this.h / 2;
    this.sweep = Math.PI / 2 + Math.sin(this.t * .85 * sp + this.ph * 1.7) * .55;
    // 관측도가 오르면 원뿔이 프로메를 향해 모여든다 (추적)
    this.ang = this.sweep;
    if (p && b.active && !b.down) {
      const aToP = Math.atan2(p.cy - this.cy, p.cx - this.cx), k = clamp((b.watch - .3) / .5, 0, 1) * .55;
      this.ang = this.sweep + clamp(angDiff(aToP, this.sweep), -.75, .75) * k;
    }
    this.sees = false;
    if (p && b.active && !b.down) this.sees = this.covers(p.cx, p.cy);
  }
  // 해킹 해제: 시간 만료 · 다른 카메라 해킹 · 정리. 부서진 일반 카메라로 돌아가 복구 타이머가 새로 시작된다
  release(timeout) {
    if (!this.ally) return;
    this.ally = false; this.allyK = 0; this.allyT = 0; this.respawnT = this.repairSec; this.hackLockT = HACK_LOCK;
    if (timeout) { sfx('warn'); Particles.burst(this.cx, this.cy, 14, { color: ALLY, glow: true, max: 220 }); this.boss.alerts.push({ x: this.cx, y: this.cy - 26, t: 0, text: '해킹 종료', col: '#c9c3ff' }); }
  }
  canHack() { const p = World.player, b = this.boss; return this.broken && !this.ally && this.hackLockT <= 0 && b.active && !b.down && !!p && p.ctrl && !p.downed && !UI.busy() && Math.abs(p.cx - this.cx) < HACK_REACH; }
  // 아군 빛 기둥(수직 아래 고정)이 몸에 걸치는가
  allyLights(o) { return this.ally && !this.dead && this.allyK > .4 && o.x < this.cx + ALLY_HALF && o.x + o.w > this.cx - ALLY_HALF && o.y + o.h > this.cy; }
  covers(x, y) { const dx = x - this.cx, dy = y - this.cy; return Math.abs(angDiff(Math.atan2(dy, dx), this.ang)) < this.half && Math.hypot(dx, dy) < this.coneLen() + 40; }
  coneLen() { const gy = this.boss.groundY; return Math.min(700, (gy - this.cy) / Math.max(.3, Math.sin(this.ang))); }
  floorSpot() { const L = this.coneLen(); return { x: this.cx + Math.cos(this.ang) * L, y: this.cy + Math.sin(this.ang) * L }; }
  die() {
    this.broken = true; this.hittable = false; this.respawnT = this.repairSec; this.sees = false;
    sfx('boom'); World.shake(3, .12);
    Particles.burst(this.cx, this.cy, 16, { color: '#c9c3ff', glow: true, max: 260 });
    this.boss.onEyeBroken(this);
  }
  draw(c) {
    const a = this.spawnK, b = this.boss, w = b.watch || 0;
    // 천장 케이블
    c.save(); c.strokeStyle = '#2b2d3c'; c.lineWidth = 3; c.globalAlpha = a; c.beginPath(); c.moveTo(this.cx, -20); c.lineTo(this.cx, this.cy - 12); c.stroke(); c.restore();
    if (!this.broken) {
      // 서치라이트 원뿔 (관측도에 따라 보라 → 호박색 → 붉은색)
      const L = this.coneLen(), hot = this.lockT > 0 ? 1 : clamp((w - .25) / .6, 0, 1);
      const col = hot > 0 ? `255,${Math.round(190 - 130 * hot)},${Math.round(120 - 50 * hot)}` : '170,160,255';
      const al = (.3 + .25 * hot) * (this.sees ? 1.25 : 1);
      c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(this.cx, this.cy, this.cx + Math.cos(this.ang) * L, this.cy + Math.sin(this.ang) * L);
      g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},.06)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(this.cx, this.cy);
      c.lineTo(this.cx + Math.cos(this.ang - this.half) * L, this.cy + Math.sin(this.ang - this.half) * L);
      c.lineTo(this.cx + Math.cos(this.ang + this.half) * L, this.cy + Math.sin(this.ang + this.half) * L);
      c.closePath(); c.fill();
      const f = this.floorSpot(); c.fillStyle = `rgba(${col},.3)`; ell(c, f.x, f.y, 56, 9); c.fill();
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = `rgba(${col},${.35 + .4 * hot})`; c.lineWidth = 1.5; c.setLineDash([8, 8]);
      c.beginPath(); c.moveTo(this.cx, this.cy); c.lineTo(this.cx + Math.cos(this.ang - this.half) * L, this.cy + Math.sin(this.ang - this.half) * L);
      c.moveTo(this.cx, this.cy); c.lineTo(this.cx + Math.cos(this.ang + this.half) * L, this.cy + Math.sin(this.ang + this.half) * L); c.stroke(); c.setLineDash([]);
      c.restore();
    }
    if (this.ally) this.drawAllyBeam(c);
    else if (this.canHack()) this.drawHackHint(c);
    // 눈 본체: 케이블 브래킷 · 회전 서보 링 · 금속 하우징 · 렌즈 · REC 표시등
    c.save(); c.globalAlpha = a; c.translate(this.cx, this.cy);
    const body = c => {
    const hotNow = !this.broken && (this.sees || this.lockT > 0);
    c.beginPath(); c.moveTo(-5, -11); c.lineTo(5, -11); c.lineTo(3.5, -19); c.lineTo(-3.5, -19); c.closePath(); inked(c, '#3a3c55', null, 1);
    c.fillStyle = '#9a9dc0'; c.fillRect(-1.2, -20, 2.4, 3);
    if (!this.broken || this.ally) { // 서보 링 (천천히 도는 점선)
      c.save(); c.strokeStyle = this.ally ? ALLY : hotNow ? 'rgba(255,120,140,.65)' : 'rgba(170,165,230,.5)'; c.lineWidth = 1.6; c.setLineDash([5, 4]); c.lineDashOffset = -G.t * 9;
      c.beginPath(); c.ellipse(0, 0, 21, 17.5, 0, 0, 6.2832); c.stroke(); c.restore();
    }
    // 옆 날개(핀)와 안테나
    c.strokeStyle = OUT; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-14, -2); c.lineTo(-24, -9); c.moveTo(14, -2); c.lineTo(24, -9); c.stroke();
    c.strokeStyle = '#5a5d80'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = hotNow ? '#ff4d6a' : '#6d70a0'; ell(c, -24, -9.5, 1.6, 1.6); c.fill(); ell(c, 24, -9.5, 1.6, 1.6); c.fill();
    // 하우징 (둥근 캡슐)
    cel(c, () => { c.beginPath(); c.ellipse(0, 0, 15.5, 13, 0, 0, 6.2832); }, this.broken && !this.ally ? ['#5a5c7e', '#3a3c5a', '#23243c'] : ['#6c7098', '#44476c', '#272942'], 1, hotNow ? 'rgba(255,100,120,.55)' : 'rgba(150,130,255,.35)', 1.4);
    if (this.ally) { // 해킹됨: 청록 렌즈가 아래를 본다
      lens(c, 0, 1.5, 9.6, { t: G.t, ly: 3, col: ALLY, glow: 0 });
      c.strokeStyle = ALLY; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 1.5, 12.6, 0, 6.2832); c.stroke();
    } else if (this.broken) {
      // 깨진 렌즈 · 균열 · 늘어진 전선 · 스파크
      lens(c, 0, 0, 9, { t: 0, col: '#4a4a66', glow: 0, open: .3 });
      c.strokeStyle = '#ffd27a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-9, -6); c.lineTo(-1, -1); c.lineTo(-5, 4); c.lineTo(5, 7); c.moveTo(-1, -1); c.lineTo(7, -5); c.stroke();
      c.strokeStyle = '#2a2b3e'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(8, 10); c.quadraticCurveTo(14, 18, 9 + Math.sin(G.t * 5) * 3, 26); c.stroke();
      if (Math.sin(G.t * 17) > .55) { c.strokeStyle = '#fff4c8'; c.lineWidth = 1; c.beginPath(); c.moveTo(9, 26); c.lineTo(13, 22); c.moveTo(9, 26); c.lineTo(5, 23); c.stroke(); }
      c.fillStyle = 'rgba(70,70,90,.35)'; for (let i = 0; i < 3; i++) { const k = (G.t * .7 + i / 3) % 1; ell(c, -4 + i * 4 + Math.sin(G.t * 2 + i) * 3, -14 - k * 18, 3 + k * 5, 3 + k * 4); c.fill(); }
    } else {
      const lx = Math.cos(this.ang) * 3, ly = Math.sin(this.ang) * 3;
      lens(c, lx * .5, ly * .5, 9.6, { t: G.t, lx, ly, hot: hotNow, glow: hotNow ? 1.5 : .8 + Math.sin(G.t * 3 + this.ph) * .2 });
      if (hotNow) { c.save(); c.strokeStyle = `rgba(255,77,106,${.5 + .3 * Math.sin(G.t * 14)})`; c.lineWidth = 1.5; c.shadowColor = '#ff4d6a'; c.shadowBlur = 8; c.beginPath(); c.arc(lx * .5, ly * .5, 12.6 + Math.sin(G.t * 14) * .8, 0, 6.2832); c.stroke(); c.restore(); }
      // REC 표시등 + 글자
      if (Math.sin(G.t * 6 + this.ph) > -.2) { c.fillStyle = '#ff2d4d'; c.shadowColor = '#ff2d4d'; c.shadowBlur = 9; ell(c, -12, -13, 2.7, 2.7); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, -12.8, -13.8, .8, .8); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.78)'; c.font = '700 7.5px sans-serif'; c.fillText('REC', -8.5, -10.4);
    }
    };
    if (this.flashT > 0) drawFiltered(c, 'brightness(2.2)', -50, -50, 100, 100, body); else body(c);
    c.restore();
  }
  drawAllyBeam(c) {
    const x = this.cx, y = this.cy, gy = this.boss.groundY, k = this.allyK, h = ALLY_HALF * k;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(0, y, 0, gy); g.addColorStop(0, 'rgba(95,243,255,.34)'); g.addColorStop(1, 'rgba(95,243,255,.12)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + 10, y); c.lineTo(x + h, y + 46); c.lineTo(x + h, gy); c.lineTo(x - h, gy); c.lineTo(x - h, y + 46); c.closePath(); c.fill();
    c.fillStyle = 'rgba(95,243,255,.3)'; ell(c, x, gy, h, 9); c.fill();
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(160,250,255,.75)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(x - h, y + 46); c.lineTo(x - h, gy); c.moveTo(x + h, y + 46); c.lineTo(x + h, gy); c.stroke();
    c.restore();
  }
  // 해킹할 수 있을 때: 켜질 범위(수직 아래)를 점선으로 미리 보여 준다
  drawHackHint(c) {
    const x = this.cx, y = this.cy, gy = this.boss.groundY;
    c.save(); c.strokeStyle = 'rgba(95,243,255,.6)'; c.lineWidth = 1.5; c.setLineDash([6, 8]);
    c.beginPath(); c.moveTo(x - ALLY_HALF, y + 46); c.lineTo(x - ALLY_HALF, gy); c.moveTo(x + ALLY_HALF, y + 46); c.lineTo(x + ALLY_HALF, gy); c.stroke(); c.setLineDash([]);
    c.restore();
  }
  // 글자는 맨 위(HUD 단계, 월드 좌표)에서 그린다: 어둠 · 앞 지지대 · 케이블에 가려지지 않게
  drawTop(c) {
    const x = this.cx, y = this.cy, a = this.spawnK;
    c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.strokeStyle = NAVY_D; c.fillStyle = '#d5fbff';
    if (this.ally) {
      const k = clamp(this.allyT / HACK_SEC, 0, 1), warn = this.allyT < 2.5 && Math.sin(G.t * 16) > 0;
      // 남은 시간: 카메라 위의 작은 막대 + 초
      c.fillStyle = 'rgba(8,10,30,.85)'; rrect(c, x - 28, y - 38, 56, 9, 4); c.fill();
      c.fillStyle = warn ? '#ff8a93' : ALLY; rrect(c, x - 27, y - 37, Math.max(3, 54 * k), 7, 3); c.fill();
      c.strokeStyle = NAVY_D; c.lineWidth = 1.2; rrect(c, x - 28, y - 38, 56, 9, 4); c.stroke();
      const txt = `아군 ${Math.max(0, this.allyT).toFixed(1)}초`; c.fillStyle = warn ? '#ffd0d4' : '#d5fbff'; c.lineWidth = 4; c.font = font(12, true); c.strokeText(txt, x, y - 44); c.fillText(txt, x, y - 44);
    } else if (this.canHack()) {
      c.lineWidth = 5; c.font = font(15, true); c.strokeText('F 해킹', x, y + 50); c.fillText('F 해킹', x, y + 50);
    }
    c.restore();
  }
}

// ----- 분신 (가짜는 바닥 그림자가 없고 눈 문양이 푸른빛) -----
class OculusDecoy extends Enemy {
  constructor(boss, x, feetY) { super(x - 18, feetY - 96, 36, 96, 1); this.boss = boss; this.heavy = true; this.alpha = 0; this.fading = false; this.z = 1; this.face = -1; this.veil = 0; }
  update(dt) {
    super.update(dt);
    const p = World.player; if (p) this.face = p.cx > this.cx ? 1 : -1;
    this.alpha = this.fading ? Math.max(0, this.alpha - dt * 3) : Math.min(1, this.alpha + dt * 4);
    this.invul = this.alpha < .5;
    if (this.fading && this.alpha <= 0) this.dead = true;
    this.boss.updateVeil(this, dt);
  }
  get unseen() { return this.veil <= 0; }
  hurt(dmg, src, o) { if (this.unseen && src === World.teus) src.beamT = 0; super.hurt(dmg, src, o); }
  fire() {
    const k = this.boss.known; if (!k || this.fading) return;
    const ox = this.cx + this.face * 14, oy = this.feet - 92, a = Math.atan2(k.y - oy, k.x - ox);
    World.add(new Bullet(ox, oy, Math.cos(a) * 220, Math.sin(a) * 220, { r: 9, color: '#7fd8ff', life: 3.5 }));
  }
  die() {
    this.dead = true; sfx('blink');
    Particles.burst(this.cx, this.cy, 18, { color: '#7fd8ff', glow: true, max: 240 });
  }
  draw(c) { if (!this.unseen) drawOculus(c, this.cx, this.feet, this.face, { t: this.t + 1.3, alpha: this.alpha * this.veil * .92, fake: true, charge: this.boss.state === 'decoyHold', flash: this.flashT > 0, dim: this.boss.dimRim }); }
}

// ----- 재방송 유령: 카메라가 녹화한 프로메의 최근 동선을 그대로 되짚는다 -----
class GhostStrike extends Entity {
  constructor(boss, path, delay = 0) {
    super(path[0].x - 12, path[0].f - 60, 24, 60);
    this.boss = boss; this.path = path.length > 1 ? path : [path[0], { ...path[0] }]; this.wait = .95 + delay; this.idx = 0; this.hit = false; this.fade = 0; this.z = 6; this.tele = .95 + delay;
  }
  pos() { const i = Math.min(this.path.length - 1, Math.floor(this.idx)), n = Math.min(this.path.length - 1, i + 1), f = this.idx - i; const A = this.path[i], B = this.path[n]; return { x: lerp(A.x, B.x, f), f: lerp(A.f, B.f, f), face: A.face, air: A.air }; }
  update(dt) {
    super.update(dt);
    if (this.boss.down) { this.dead = true; return; }
    if (this.wait > 0) { this.wait -= dt; return; }
    if (this.idx < this.path.length - 1) this.idx = Math.min(this.path.length - 1, this.idx + dt * 20); // 1.6배속 재생
    else { this.fade += dt; if (this.fade > .45) this.dead = true; }
    const q = this.pos(); this.x = q.x - 12; this.y = q.f - 60;
    const p = World.player;
    if (!this.hit && this.fade < .15 && p && overlap(this, p)) { if (p.damage(2, this)) this.hit = true; }
  }
  // 글자는 맨 위(HUD 단계, 월드 좌표)에서 그린다
  drawTop(c) {
    if (this.wait > 0) { const s0 = this.path[0]; c.save(); c.fillStyle = `rgba(255,214,224,${.6 + .4 * Math.sin(G.t * 12)})`; c.strokeStyle = NAVY_D; c.lineWidth = 4; c.font = font(14, true); c.textAlign = 'center'; c.strokeText('▶ 재방송', s0.x, s0.f - 80); c.fillText('▶ 재방송', s0.x, s0.f - 80); c.restore(); }
  }
  draw(c) {
    const q = this.pos();
    if (this.wait > 0) {
      const k = clamp(1 - this.wait / this.tele, 0, 1);
      c.save(); c.strokeStyle = `rgba(143,125,255,${.35 + .45 * k})`; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath();
      this.path.forEach((pt, i) => { i ? c.lineTo(pt.x, pt.f - 4) : c.moveTo(pt.x, pt.f - 4); }); c.stroke(); c.setLineDash([]);
      const s0 = this.path[0]; c.strokeStyle = `rgba(255,77,106,${.4 + .5 * k})`; ell(c, s0.x, s0.f - 4, 22 - 8 * k, 6); c.stroke();
      c.globalAlpha = .25 + .25 * k; drawProme(c, s0.x, s0.f, s0.face, { t: G.t, air: false }); c.restore();
      return;
    }
    c.save(); c.globalAlpha = (1 - clamp(this.fade / .45, 0, 1)) * .7;
    const g = c.createRadialGradient(q.x, q.f - 30, 2, q.x, q.f - 30, 52); g.addColorStop(0, 'rgba(160,140,255,.5)'); g.addColorStop(1, 'rgba(60,40,160,0)');
    c.fillStyle = g; c.fillRect(q.x - 52, q.f - 84, 104, 108);
    drawProme(c, q.x, q.f, q.face, { t: G.t, air: !!q.air, run: 1, vx: 100 * q.face });
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(143,125,255,.35)'; rrect(c, q.x - 12, q.f - 64, 24, 64, 8); c.fill();
    c.restore();
  }
}

// ----- 케르베로스: 머리 셋 달린 그림자 사냥개. 달려오다가 프로메 앞에서 웅크리고, 뛰어올라 덮친다 -----
// 사냥개 몸 그리기 (발밑 기준). o: ph 다리 위상 · rot 기울기 · sq 웅크림(0~1) · jaw 턱 벌림 · lift 공중 높이
function drawHound(c, x, gy, d, t, o = {}) {
  const ph = o.ph ?? t * 22, run = Math.sin(ph), jawB = o.jaw || 0;
  c.save(); c.translate(x, gy - (o.lift || 0)); c.scale(d, 1);
  if (o.rot) { c.translate(0, -30); c.rotate(o.rot); c.translate(0, 30); }
  if (o.sq) c.scale(1, 1 - o.sq * .24);
    const FUR = '#211d52', FUR_L = '#2f2a6a', HIDE = ['#443d8c', '#2a2562', '#171440'];
    // 꼬리 불꽃 연기 (뒤로 흩날림)
    for (let i = 0; i < 5; i++) { const k = (t * 3 + i / 5) % 1; c.fillStyle = `rgba(120,90,255,${.35 * (1 - k)})`; ell(c, -58 - k * 40, -34 - k * 14 + Math.sin(ph + i) * 3, 9 * (1 - k) + 2, 5 * (1 - k) + 1.5); c.fill(); }
    // 다리 (먼 쪽은 어둡게) — 무릎이 접히는 질주
    const leg = (lx, p, far) => {
      const sw = Math.sin(ph + p), lift = Math.max(0, Math.cos(ph + p)) * 7, hx = lx, hy = -22, kx = lx + sw * 9 + 2, ky = -11 - lift * .4, px = lx + sw * 17, py = -lift;
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = OUT; c.lineWidth = 11; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(px, py); c.stroke();
      c.strokeStyle = far ? '#1a1744' : FUR_L; c.lineWidth = 8; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(px, py); c.stroke();
      c.fillStyle = far ? '#8d89b4' : '#e3e0f2'; c.beginPath(); c.moveTo(px + 4, py); c.lineTo(px + 6, py - 3); c.lineTo(px + 8, py); c.closePath(); c.fill(); // 발톱
      c.lineCap = 'butt';
    };
    leg(-34, 0, true); leg(18, Math.PI, true); leg(-14, Math.PI, false); leg(34, 0, false);
    // 몸통 + 등의 가시
    cel(c, () => { c.beginPath(); c.moveTo(-52, -30); c.quadraticCurveTo(-48, -44, -20, -46); c.quadraticCurveTo(8, -50, 26, -44); c.quadraticCurveTo(46, -36, 44, -24); c.quadraticCurveTo(20, -10, -20, -12); c.quadraticCurveTo(-46, -14, -52, -30); c.closePath(); }, HIDE, d, 'rgba(150,130,255,.5)', 1.4);
    c.fillStyle = FUR; c.strokeStyle = 'rgba(190,175,255,.6)'; c.lineWidth = 1;
    for (let i = 0; i < 8; i++) { const sx = -44 + i * 11, sy = -44 - Math.sin(i * .7) * 3, hh = 9 + (i % 3) * 3 + run * 1.5; c.beginPath(); c.moveTo(sx - 4, sy + 2); c.lineTo(sx + 1 - run, sy - hh); c.lineTo(sx + 5, sy + 2); c.closePath(); c.fill(); c.stroke(); }
    // 용암 같은 균열 (불씨빛 룬)
    c.strokeStyle = '#c4506e'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-28, -32); c.lineTo(-20, -26); c.lineTo(-12, -33); c.moveTo(2, -35); c.lineTo(10, -29); c.stroke();
    // 목줄 (가시 목걸이)
    c.fillStyle = '#c9c4e8'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(24 + i * 3.8, -41 + i * 3.2); c.lineTo(27 + i * 3.8, -46 + i * 3.2); c.lineTo(29 + i * 3.8, -40 + i * 3.2); c.closePath(); c.fill(); }
    // 머리 셋 (목 + 두개골 + 벌린 턱)
    const head = (bx, by, hx, hy, i) => {
      const jaw = .22 + (Math.sin(ph * .5 + i * 2) * .5 + .5) * .22 + jawB;
      c.strokeStyle = OUT; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + hx) / 2, (by + hy) / 2 - 6, hx, hy); c.stroke();
      c.strokeStyle = FUR; c.lineWidth = 9; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + hx) / 2, (by + hy) / 2 - 6, hx, hy); c.stroke(); c.lineCap = 'butt';
      c.save(); c.translate(hx, hy); c.rotate(-.1 + i * .06 + run * .03);
      // 아래턱
      c.save(); c.rotate(jaw); c.beginPath(); c.moveTo(-2, 2); c.lineTo(16, 3); c.lineTo(15, 7); c.lineTo(-3, 8); c.closePath(); inked(c, '#1a1744', 'rgba(150,130,255,.4)', 1); c.restore();
      c.fillStyle = '#f1eff9'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(5 + k * 4, 4 + jaw * 8); c.lineTo(6.5 + k * 4, 8 + jaw * 8); c.lineTo(8 + k * 4, 4 + jaw * 8); c.closePath(); c.fill(); }
      // 두개골 + 주둥이
      cel(c, () => { c.beginPath(); c.moveTo(-9, -1); c.quadraticCurveTo(-8, -11, 3, -10); c.lineTo(18, -3); c.quadraticCurveTo(19, 1, 15, 3); c.lineTo(-3, 3); c.quadraticCurveTo(-10, 4, -9, -1); c.closePath(); }, HIDE, d, 'rgba(150,130,255,.45)', 1.2);
      c.fillStyle = '#f1eff9'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(7 + k * 3.6, 2.5); c.lineTo(8.6 + k * 3.6, 6); c.lineTo(10 + k * 3.6, 2.5); c.closePath(); c.fill(); }
      // 귀 · 불씨 눈 · 콧김
      c.beginPath(); c.moveTo(-6, -8); c.lineTo(-9, -17); c.lineTo(-1, -10); c.closePath(); inked(c, FUR, null, 1);
      c.fillStyle = '#ff4d6a'; c.shadowColor = '#ff4d6a'; c.shadowBlur = 6; c.beginPath(); c.ellipse(4, -4.5, 2.8, 1.8, -.3, 0, 6.2832); c.fill(); c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,200,150,.9)'; ell(c, 4.4, -4.8, .8, .8); c.fill();
      c.fillStyle = `rgba(255,120,90,${.5 + .3 * Math.sin(ph + i)})`; ell(c, 19 + Math.sin(ph * .7 + i) * 2, -1, 2.4, 1.6); c.fill();
      c.restore();
    };
    head(30, -40, 36, -58, 0); head(34, -34, 52, -40, 1); head(30, -28, 41, -22, 2);
  c.restore();
}

// 흐름: tele(달려올 길 예고) → run(달리기, 점프 지점이 프로메 앞 HOUND_RANGE 에 따라붙음) → crouch(웅크림, 착지점 고정) → fly(체공) → land(착지 충격) → stun(빈틈) → leave
// 몸은 충격 순간(land)에만 아프다. 달리거나 날아가는 동안의 몸에는 피해가 없다 (피하는 법: 착지 범위 밖으로 · 대시 무적 · 충격 높이 위로 점프)
class CerberusLeap extends Entity {
  constructor(boss, side) {
    const a = boss.arena; super(0, 0, 120, 52);
    this.boss = boss; this.side = side; this.dir = -side; this.gy = boss.groundY; this.cx0 = side < 0 ? a.x0 - 90 : a.x1 + 90; this.spawnX = this.cx0;
    this.i = boss.phase2 ? 1 : 0; this.tele = .75; this.sp = HOUND_RUN[this.i]; this.mode = 'tele'; this.mt = 0; this.hit = false; this.z = 6;
    this.takeX = this.cx0; this.fromX = this.cx0; this.landX = this.cx0; this.air = 0; this.fade = 1;
    this.x = this.cx0 - 60; this.y = this.gy - 52;
  }
  go(m) { this.mode = m; this.mt = 0; }
  // 점프 지점: 프로메(미끼가 있으면 미끼) 앞 HOUND_RANGE. 도약을 시작하기 전까지는 프로메를 따라 움직인다
  predict() { const a = this.boss.arena, q = World.aim(); if (q) this.takeX = clamp(q.cx - this.dir * HOUND_RANGE, a.x0, a.x1); }
  crouch() {
    const a = this.boss.arena, q = World.aim(); this.fromX = this.cx0;
    this.landX = clamp(q ? q.cx : this.cx0 + this.dir * HOUND_RANGE, a.x0 + 30, a.x1 - 30);
    this.dir = sign(this.landX - this.cx0) || this.dir; this.go('crouch'); sfx('warn');
  }
  land() {
    this.air = 0; this.cx0 = this.landX; this.go('land'); sfx('boom'); World.shake(8, .25);
    Particles.burst(this.landX, this.gy, 22, { color: VIO, glow: true, max: 300, g: 300 });
    Particles.burst(this.landX, this.gy - 4, 10, { color: '#d9d6e8', max: 200, g: 200 });
  }
  update(dt) {
    super.update(dt);
    const b = this.boss, a = b.arena, i = this.i; this.mt += dt;
    if (b.down || this.t > 14) { this.dead = true; return; }
    const p = World.player;
    switch (this.mode) {
      case 'tele':
        this.predict();
        if (this.mt >= this.tele) { this.go('run'); sfx('boom'); World.shake(3, .12); }
        break;
      case 'run':
        this.predict(); this.cx0 += this.dir * this.sp * dt;
        if (Math.random() < .7) Particles.add({ x: this.cx0 - this.dir * 50, y: this.gy - rand(6, 50), vx: -this.dir * 60, vy: -rand(10, 50), life: .35, size: 3, color: VIO, glow: true });
        if ((this.takeX - this.cx0) * this.dir <= 0) this.crouch();
        else if ((this.dir > 0 && this.cx0 > a.x1 + 140) || (this.dir < 0 && this.cx0 < a.x0 - 140)) this.dead = true;
        break;
      case 'crouch':
        if (this.mt >= HOUND_CROUCH[i]) { this.go('fly'); sfx('wind'); }
        break;
      case 'fly': {
        const k = clamp(this.mt / HOUND_FLY[i], 0, 1);
        this.cx0 = lerp(this.fromX, this.landX, k); this.air = HOUND_APEX[i] * 4 * k * (1 - k);
        if (k >= 1) this.land();
        break;
      }
      case 'land':
        if (!this.hit && p && overlap({ x: this.landX - HOUND_HALF, y: this.gy - HOUND_HIGH, w: HOUND_HALF * 2, h: HOUND_HIGH }, p)) { if (p.damage(2, this)) this.hit = true; }
        if (this.mt >= HOUND_ACTIVE) this.go('stun');
        break;
      case 'stun':
        if (Math.random() < dt * 14) Particles.add({ x: this.cx0 + rand(-40, 40), y: this.gy - rand(10, 40), vx: rand(-20, 20), vy: -rand(20, 60), life: .5, size: 3, color: '#d9d6e8' });
        if (this.mt >= HOUND_STUN[i]) this.go('leave');
        break;
      case 'leave':
        this.fade = clamp(1 - this.mt / .35, 0, 1);
        if (this.mt >= .35) { this.dead = true; Particles.burst(this.cx0, this.gy - 30, 14, { color: VIO, glow: true, max: 220 }); }
        break;
    }
    this.x = this.cx0 - 60; this.y = this.gy - 52 - this.air;
  }
  // 착지 직전까지의 진행도 (웅크림 시작 0 → 착지 1)
  get pr() { const i = this.i, tot = HOUND_CROUCH[i] + HOUND_FLY[i]; return clamp((this.mode === 'crouch' ? this.mt : this.mode === 'fly' ? HOUND_CROUCH[i] + this.mt : tot) / tot, 0, 1); }
  get md() { return this.mode === 'tele' && this.t >= this.tele ? 'run' : this.mode; }
  draw(c) {
    const gy = this.gy, a = this.boss.arena, md = this.md, i = this.i;
    if (md === 'tele' || md === 'run') {
      const k = md === 'tele' ? clamp(this.mt / this.tele, 0, 1) : 1, ex = this.side < 0 ? a.x0 + 50 : a.x1 - 50, x0 = md === 'tele' ? ex : this.cx0, x1 = this.takeX, lo = Math.min(x0, x1), hi = Math.max(x0, x1);
      c.save(); c.fillStyle = `rgba(143,125,255,${.05 + .12 * k})`; c.fillRect(lo, gy - 40, hi - lo, 40);
      c.strokeStyle = `rgba(255,77,106,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(x0, gy - 6); c.lineTo(x1, gy - 6); c.stroke(); c.setLineDash([]);
      if (md === 'tele') {
        c.fillStyle = `rgba(255,214,224,${.6 + .4 * Math.sin(G.t * 16)})`; const d = this.dir;
        c.beginPath(); c.moveTo(ex + d * 30, gy - 72); c.lineTo(ex - d * 8, gy - 88); c.lineTo(ex - d * 8, gy - 56); c.closePath(); c.fill();
      }
      // 점프 지점: 바닥 고리 + 위로 솟는 화살
      const t = 1 + .08 * Math.sin(G.t * 10);
      c.strokeStyle = `rgba(255,214,120,${.5 + .4 * k})`; c.lineWidth = 2.2; ell(c, x1, gy - 3, 30 * t, 7); c.stroke();
      c.fillStyle = `rgba(255,214,120,${.35 + .4 * k})`; c.beginPath(); c.moveTo(x1, gy - 62); c.lineTo(x1 + 12, gy - 40); c.lineTo(x1 + 5, gy - 40); c.lineTo(x1 + 5, gy - 20); c.lineTo(x1 - 5, gy - 20); c.lineTo(x1 - 5, gy - 40); c.lineTo(x1 - 12, gy - 40); c.closePath(); c.fill();
      c.restore();
    }
    if (md === 'crouch' || md === 'fly' || md === 'land' || md === 'stun') this.drawZone(c, md);
    const O = md === 'crouch' ? { ph: 1.3, sq: clamp(this.mt / .2, 0, 1), jaw: .15 }
      : md === 'fly' ? { ph: 1.9, rot: lerp(-.5, .6, clamp(this.mt / HOUND_FLY[i], 0, 1)), lift: this.air, jaw: .25 }
      : md === 'land' ? { ph: 2.4, sq: 1, jaw: .3 }
      : md === 'stun' ? { ph: 2.4, sq: .9 + .1 * Math.sin(this.t * 9), jaw: .3 + .08 * Math.sin(this.t * 7) }
      : {};
    if (md === 'tele') return;
    c.save(); c.globalAlpha = this.fade;
    if (md === 'fly') { c.fillStyle = 'rgba(20,10,50,.5)'; ell(c, this.cx0, gy - 2, 54 - this.air * .12, 8); c.fill(); }
    drawHound(c, this.cx0, gy, this.dir, this.t, O);
    c.restore();
  }
  // 착지 범위 · 도약 궤적 · 정점 · 충격 높이
  drawZone(c, md) {
    const gy = this.gy, x = this.landX, H = HOUND_HALF, pr = this.pr, i = this.i, ap = HOUND_APEX[i];
    c.save();
    if (md === 'crouch' || md === 'fly') {
      // 궤적 (점선) + 정점 표시
      c.strokeStyle = 'rgba(190,175,255,.65)'; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath();
      for (let n = 0; n <= 16; n++) { const k = n / 16, px = lerp(this.fromX, x, k), py = gy - 30 - ap * 4 * k * (1 - k); n ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke(); c.setLineDash([]);
      const mx = (this.fromX + x) / 2, my = gy - 30 - ap;
      c.fillStyle = '#d9d6e8'; c.strokeStyle = NAVY_D; c.lineWidth = 1.5; c.beginPath(); c.arc(mx, my, 5, 0, 6.2832); c.fill(); c.stroke();
      // 착지 범위: 바닥 타원 + 차오르는 안쪽 + 충격이 닿는 높이(점선)
      c.fillStyle = `rgba(255,77,106,${.1 + .12 * pr})`; ell(c, x, gy - 3, H, 13); c.fill();
      c.fillStyle = `rgba(255,77,106,${.25 + .3 * pr})`; ell(c, x, gy - 3, H * pr, 13 * pr); c.fill();
      c.strokeStyle = `rgba(255,120,140,${.6 + .35 * pr})`; c.lineWidth = 2.2; ell(c, x, gy - 3, H, 13); c.stroke();
      c.strokeStyle = 'rgba(255,120,140,.5)'; c.lineWidth = 1.4; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(x - H, gy - HOUND_HIGH); c.lineTo(x + H, gy - HOUND_HIGH); c.moveTo(x - H, gy); c.lineTo(x - H, gy - HOUND_HIGH); c.moveTo(x + H, gy); c.lineTo(x + H, gy - HOUND_HIGH); c.stroke(); c.setLineDash([]);
    } else if (md === 'land') {
      const k = clamp(this.mt / HOUND_ACTIVE, 0, 1);
      c.fillStyle = `rgba(255,150,170,${.55 * (1 - k * .5)})`; ell(c, x, gy - 3, H * (.6 + .4 * k), 14); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.5; ell(c, x, gy - 3, H * (.7 + .3 * k), 15); c.stroke();
    } else {
      const k = clamp(this.mt / HOUND_STUN[i], 0, 1);
      c.strokeStyle = `rgba(255,214,120,${.7 * (1 - k)})`; c.lineWidth = 2; ell(c, x, gy - 3, 60 + 20 * Math.sin(this.t * 6), 10); c.stroke();
    }
    c.restore();
  }
  // 글자는 맨 위(HUD 단계, 월드 좌표)에서 그린다
  drawTop(c) {
    const md = this.md, gy = this.gy, txt = (s, x, y, fill, size = 15) => { c.lineWidth = 5; c.font = font(size, true); c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y); };
    c.save(); c.textAlign = 'center'; c.strokeStyle = NAVY_D;
    if (md === 'tele') txt('케르베로스 — 달려온다!', clamp(this.takeX, 200, 1400), gy - 100, '#ffd6e0');
    if (md === 'tele' || md === 'run') txt('점프 지점 — 여기서 덮친다', this.takeX, gy - 74, '#ffe9a8', 13);
    if (md === 'crouch' || md === 'fly') {
      txt('착지 충격!', this.landX, gy - 92, '#ffb0bc', 17);
      txt('범위 밖으로 · 착지 직전 대시 · 착지 순간 점프', this.landX, gy - 72, '#ffe9a8', 12);
      txt('정점', (this.fromX + this.landX) / 2, gy - 30 - HOUND_APEX[this.i] - 14, '#e8e4ff', 11);
    }
    if (md === 'stun') txt('빈틈! 지금 공격', this.cx0, gy - 78, '#9dffb8', 16);
    c.restore();
  }
}

// ----- 스틱스 강: 카메라 불빛이 닿는 바닥에 솟는 검은 물 (밟으면 느려진다) -----
class StyxZone extends Entity {
  constructor(boss, x) { super(x - 130, boss.groundY - 16, 260, 16); this.boss = boss; this.gx = x; this.gy = boss.groundY; this.tele = .85; this.life = 6.5; this.z = 0; }
  update(dt) {
    super.update(dt);
    if (this.boss.down || this.t > this.tele + this.life) { this.dead = true; return; }
    if (this.t < this.tele) return;
    const p = World.player;
    if (p && !(p.ferryT > 0) && p.onGround && Math.abs(p.feet - this.gy) < 6 && p.cx > this.gx - 130 && p.cx < this.gx + 130) { p.stickyT = Math.max(p.stickyT || 0, .12); p.styxT = .12; if (Math.random() < .2) Particles.add({ x: p.cx + rand(-10, 10), y: this.gy - 4, vy: -rand(20, 60), life: .5, size: 3, color: '#a99bff', glow: true }); }
    if (Math.random() < .25) Particles.add({ x: this.gx + rand(-120, 120), y: this.gy - 6, vx: rand(-10, 10), vy: -rand(20, 50), life: .8, size: 2.5, color: '#d9d6e8', glow: true });
  }
  draw(c) {
    const x0 = this.gx - 130, gy = this.gy;
    if (this.t < this.tele) {
      const k = this.t / this.tele;
      c.save(); c.strokeStyle = `rgba(143,125,255,${.4 + .5 * k})`; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(x0, gy - 16, 260, 16); c.setLineDash([]);
      c.fillStyle = `rgba(20,14,50,${.2 + .4 * k})`; ell(c, this.gx, gy - 4, 130 * k, 8); c.fill();
      for (let i = 0; i < 2; i++) { const r = ((this.t * 1.6 + i * .5) % 1) * 130; c.globalAlpha = 1 - r / 130; ell(c, this.gx, gy - 4, r, r * .08); c.stroke(); }
      c.restore(); return;
    }
    const fade = clamp((this.tele + this.life - this.t) / .6, 0, 1);
    c.save(); c.globalAlpha = fade;
    const g = c.createLinearGradient(0, gy - 16, 0, gy); g.addColorStop(0, '#2b2166'); g.addColorStop(1, '#0b0820');
    c.fillStyle = g; c.fillRect(x0, gy - 16, 260, 16);
    c.strokeStyle = 'rgba(190,175,255,.7)'; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i <= 26; i++) { const xx = x0 + i * 10, yy = gy - 16 + Math.sin(this.t * 3 + i * .9) * 2; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
    c.fillStyle = 'rgba(217,214,232,.6)'; for (let i = 0; i < 5; i++) { const sx = x0 + 30 + i * 50 + Math.sin(this.t + i) * 6, sy = gy - 22 - ((this.t * 14 + i * 9) % 26); ell(c, sx, sy, 2, 3); c.fill(); }
    c.restore();
  }
}

// ----- 카론의 동전: 3개를 모으면 뱃삯을 치러 강물이 붙잡지 못한다 -----
class CharonCoin extends Entity {
  constructor(boss, x, y) { super(x - 13, y - 13, 26, 26); this.boss = boss; this.z = 5; this.ph = rand(0, 6.28); }
  update(dt) {
    super.update(dt);
    const p = World.player;
    if (p && !p.downed && overlap(this, p)) { this.dead = true; this.boss.takeCoin(this); }
  }
  draw(c) {
    const x = this.cx, y = this.cy + Math.sin(this.t * 4 + this.ph) * 3, w = 3.5 + Math.abs(Math.cos(this.t * 2.6 + this.ph)) * 8;
    c.save();
    c.fillStyle = `rgba(255,214,90,${.14 + .08 * Math.sin(this.t * 5)})`; ell(c, x, y, 19, 19); c.fill();
    cel(c, () => { c.beginPath(); c.ellipse(x, y, w, 12, 0, 0, 6.2832); }, ['#ffeaa0', '#ffd65a', '#c9962c'], 1, null, 1.8);
    c.strokeStyle = '#9a6f1c'; c.lineWidth = 1.4; ell(c, x, y, w * .55, 7); c.stroke();
    c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x, y + 4); c.stroke();
    c.restore();
  }
}

// 스틱스 감속 강화 · 카론의 뱃삯 가속: 프로메가 걸어간 거리를 배율만큼 줄이거나 늘린다 (대시 · 넉백은 그대로)
const playerUpdate0 = Player.prototype.update;
Player.prototype.update = function (dt) {
  const k = this.ferryT > 0 ? FERRY_MUL : this.styxT > 0 ? STYX_MUL : 1, x0 = this.x;
  playerUpdate0.call(this, dt);
  if (this.styxT > 0) this.styxT -= dt;
  if (this.ferryT > 0) { this.ferryT -= dt; if (Math.abs(this.vx) > 80 && Math.random() < dt * 30) Particles.add({ x: this.cx - this.face * 12, y: this.cy + rand(-16, 22), vx: -this.face * 90, life: .35, size: 3, color: '#ffd65a', glow: true }); }
  if (k !== 1 && !(this.dashT > 0) && !(this.knock > 0)) { const a = World.lv && World.lv.arena, x = x0 + (this.x - x0) * k; this.x = a && k > 1 && this.x !== x0 ? clamp(x, a.x0, a.x1 - this.w) : x; }
};

// ----- 보스 본체 -----
class Oculus extends Enemy {
  constructor(x, feetY) {
    super(x - 18, feetY - 96, 36, 96, 150);
    this.title = '데미우르고스 오큘러스';
    this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
    this.z = 1; this.heavy = true; this.groundY = feetY;
    this.state = 'idle'; this.st = 0; this.alpha = 1; this.staff = 0; this.charge = false;
    this.history = []; this.eyes = []; this.decoys = []; this.dest = null;
    this.lowSaid = false; this.decoyTold = false; this.spawned = false; this.face = -1;
    // 감시망: 관측도(0~1) · 마지막으로 관측한 위치 · 녹화
    this.watch = 0; this.known = { x: x - 220, y: feetY - 40, t: 0 }; this.locks = 0; this.lockCD = 0; this.aliveN = 0; this.rec = []; this.recT = 0;
    this.lanceQ = []; this.wait = null; this.sightT = 0; this.exposedSaid = false; this.shieldTold = false; this.alerts = []; this.rerunPath = null; this.lastShown = 0;
    this.veil = 1; this.revealT = 0; // 어둠의 투구: 0 = 완전히 안 보임
    this.dazeCD = 0; this.dazeSaid = false; this.nullT = 0; // 빈사 재발동 대기 · 안내 대사 (새 보스 인스턴스마다 초기화)
    this.hackTold = false; this.hackTimeTold = false; this.coins = []; this.coinN = 0; this.coinT = COIN_FIRST; this.coinTold = false;
  }
  // 안 보일 때의 말풍선은 위치를 드러내지 않게 화면 위쪽 고정
  bubblePos() { return this.unseen ? { x: World.cam.x + W / 2, y: World.cam.y + 220 } : { x: this.cx, y: this.y - 34 }; }
  get unseen() { return this.veil <= 0; }
  // 등장 · 전환 · 격파 · 노출(카메라 전멸) 중에는 항상 보이고, 그 외에는 카메라 원뿔에 몸이 걸쳐야 보인다
  get revealed() { return !this.active || this.down || this.revealT > 0 || this.state === 'faint' || !this.eyes.some(e => !e.broken && !e.dead); }
  inView(b) {
    const pts = [[b.cx, b.y + 10], [b.cx, b.cy], [b.cx, b.feet - 8], [b.x, b.cy], [b.x + b.w, b.cy]];
    return this.eyes.some(e => e.allyLights(b) || (!e.broken && !e.dead && pts.some(([x, y]) => e.covers(x, y))));
  }
  updateVeil(b, dt) { b.veil = this.revealed || this.inView(b) ? Math.min(1, b.veil + dt / .2) : 0; } // 사라질 땐 즉시, 나타날 땐 0.2초
  get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
  get sp() { return this.phase2 ? 1.2 : 1; }
  setState(s) { this.state = s; this.st = 0; this.hitDone = false; }
  facePlayer() { const p = World.aim(); if (p) this.face = p.cx > this.cx ? 1 : -1; }

  spawnEyes(n) {
    const a = this.arena, span = a.x1 - a.x0, total = this.eyes.length + n;
    for (let k = 0; k < n; k++) {
      const i = this.eyes.length, slot = this.phase2 && n === 1 ? (a.x0 + a.x1) / 2 + 40 : a.x0 + span * (i + .5) / total;
      const by = [325, 365, 340, 372][i % 4];
      this.eyes.push(World.add(new OculusEye(this, slot, by, Math.min(200, span / total / 2.2), i * 1.9 + this.eyes.length)));
    }
  }
  // 감시 방벽: 카메라가 살아 있을수록 오큘러스가 받는 피해가 줄고, 모두 부수면 노출되어 더 아프다
  get gate() { if (this.state === 'faint') return DAZE_MUL; const n = this.aliveN; return n >= 4 ? .38 : n === 3 ? .42 : n === 2 ? .62 : n === 1 ? .82 : 1.3; }
  hurt(dmg, src, o) {
    if (this.unseen && src === World.teus) src.beamT = 0; // 포탑 광선이 위치를 알려 주지 않게
    if (this.invul) return;
    // 카메라 불빛 밖(관측되지 않음)이면 맞혀도 체력이 닳지 않는다. 노출(카메라 전멸)·빈사·등장·전환·격파 중에는 revealed 라서 해당 없음
    if (this.active && !this.down && !this.revealed && !this.inView(this)) {
      if (this.nullT <= 0) { this.nullT = 1.2; this.alerts.push({ x: World.cam.x + W / 2, y: World.cam.y + 250, t: 0, text: '관측되지 않음 — 피해 무효', col: '#c9c3ff' }); } // 위치를 드러내지 않게 화면 위쪽 고정
      return;
    }
    const m = this.gate, mark = Particles.list.length;
    if (this.active && m < 1 && !this.down) { Particles.burst(this.cx, this.cy - 10, 4, { color: VIO, glow: true, max: 200 }); }
    if (this.active && m > 1 && !this.down) Particles.burst(this.cx, this.cy - 10, 5, { color: '#ffd27a', glow: true, max: 220 });
    super.hurt(dmg * m, src, o);
    if (this.unseen) Particles.list.splice(mark); // 본체에서 튀는 피격 불꽃 제거 (전환 · 격파는 이미 드러난 뒤)
  }
  onEyeBroken(e) {
    const left = this.eyes.filter(x => !x.broken && !x.dead).length;
    this.aliveN = left;
    const daze = !left && this.canDaze(); // 전멸 엣지 + 쿨다운 지남
    this.alerts.push(daze ? { x: this.cx, y: this.y - 10, t: 0, text: '빈사!', col: '#ffd27a' } : { x: e.cx, y: e.cy - 20, t: 0, text: left ? `방벽 약화 (카메라 ${left}대)` : '노출!', col: left ? '#c9c3ff' : '#ffd27a' });
    if (!left && !this.exposedSaid) { this.exposedSaid = true; UI.bubble(this, '…내 눈을, 감히.', 2.2); }
    if (!left) { UI.flash('#ffd27a', .2); sfx('clear'); if (daze) this.startDaze(); }
    else if (!this.hackTold && this.active) { this.hackTold = true; UI.bubble(World.teus, '부서진 카메라 밑에서 F! 우리 편으로 만들자!', 3); }
  }
  // 해킹: 아군 카메라는 한 번에 1대, HACK_SEC 초 동안만. 이전 것은 부서진 상태로 돌아가 보스가 다시 복구한다
  hack(e) {
    for (const o of this.eyes) o.release(false);
    e.ally = true; e.allyK = 0; e.allyT = HACK_SEC;
    sfx('beep'); Particles.burst(e.cx, e.cy, 22, { color: ALLY, glow: true, max: 280 });
    this.alerts.push({ x: e.cx, y: e.cy - 26, t: 0, text: '해킹 성공!', col: ALLY });
    if (!this.hackTimeTold) { this.hackTimeTold = true; UI.bubble(World.teus, `해킹은 ${HACK_SEC}초만 가! 끝나면 카메라가 다시 부서진 채로 돌아가.`, 3); }
  }
  // 동전 3개를 무작위 자리(바닥 · 점프 높이 · 비계 위)에 흩뿌린다. 서로, 그리고 프로메와 떨어뜨린다
  spawnCoins() {
    const a = this.arena, p = World.player, gy = this.groundY, picks = [];
    for (let i = 0; picks.length < COIN_NEED && i < 300; i++) {
      let x = rand(a.x0 + 50, a.x1 - 50), y = gy - (Math.random() < .5 ? 28 : rand(90, 140));
      const o = World.oneway.length && Math.random() < .3 ? World.oneway[Math.floor(Math.random() * World.oneway.length)] : null;
      if (o) { x = rand(o.x + 20, o.x + o.w - 20); y = o.y - 28; }
      const gap = i < 200 ? 200 : 60;
      if (picks.some(q => Math.abs(q.x - x) < gap) || (p && Math.abs(p.cx - x) < gap * .8)) continue;
      picks.push({ x, y });
    }
    this.coinN = 0; this.coins = picks.map(q => World.add(new CharonCoin(this, q.x, q.y)));
    for (const q of picks) Particles.burst(q.x, q.y, 10, { color: '#ffd65a', glow: true, max: 160 });
  }
  takeCoin(k) {
    const p = World.player; this.coinN++;
    sfx('beep'); Particles.burst(k.cx, k.cy, 16, { color: '#ffd65a', glow: true, max: 260 });
    if (this.coinN >= COIN_NEED) {
      p.ferryT = FERRY_SEC; p.stickyT = 0; p.styxT = 0; this.coins = []; this.coinN = 0; this.coinT = COIN_RESPAWN;
      UI.flash('#ffd65a', .18); sfx('clear'); this.alerts.push({ x: p.cx, y: p.y - 12, t: 0, text: '뱃삯 지불! 가속', col: '#ffd65a' });
    } else if (!this.coinTold) { this.coinTold = true; UI.bubble(World.teus, '동전 3개면 강물이 못 붙잡아!', 2.6); }
  }
  updateCoins(dt) {
    const p = World.player;
    if (!this.active || this.down || !p || p.ferryT > 0 || this.coins.some(k => !k.dead)) return;
    if ((this.coinT -= dt) <= 0) this.spawnCoins();
  }
  canDaze() { return this.active && !this.down && this.dazeCD <= 0 && this.state !== 'faint'; }
  // 빈사: 진행 중이던 패턴을 안전하게 끊고 쓰러져 떤다 (이미 소환된 창 · 케르베로스 · 유령 · 스틱스는 그대로 남는다)
  startDaze() {
    this.dazeCD = DAZE_CD;
    if (this.state === 'sinkDown' || this.state === 'sinkMove') this.place(this.dest ?? this.cx); // 그림자 이동 중이면 먼저 착지
    this.dest = null; this.spawnedG = false; this.fired = false; this.wait = null; this.rerunPath = null; this.lanceQ = [];
    this.charge = false; this.staff = 0; this.alpha = 1; this.vx = 0; this.revealT = 0; this.veil = 1;
    for (const d of this.decoys) d.fading = true; // 분신은 사라진다
    this.setState('faint'); this.facePlayer();
    World.shake(3, .15);
    Particles.burst(this.cx, this.cy - 10, 14, { color: '#ffd27a', glow: true, max: 260 });
    if (!this.dazeSaid) { this.dazeSaid = true; UI.bubble(World.teus, '카메라가 전부 꺼져서 쓰러졌어! 카메라가 돌아오기 전에 몰아쳐!', 3.4); }
  }
  // 빈사 종료: quiet = 카메라 복구 비프음이 이미 났거나 페이즈 전환 연출이 있을 때
  endDaze(quiet) { if (this.state !== 'faint') return; if (!quiet) sfx('beep'); this.recover(.8); }
  // 관측 완료: 프로메의 현재 위치에 그림자 창 (반복할수록 늘어난다)
  triggerLock() {
    this.locks++; this.lockCD = this.phase2 ? 4 : 4.8; this.watch = .4;
    const n = Math.min(3, 1 + Math.floor((this.locks - 1) / 2)), offs = n === 1 ? [0] : n === 2 ? [-120, 120] : [0, -150, 150];
    offs.forEach((o, i) => this.lanceQ.push({ at: i * .18, x: this.known.x + o, warn: this.phase2 ? .55 : .65, t: 0 }));
    for (const e of this.eyes) e.lockT = .8;
    this.alerts.push({ x: this.known.x, y: this.known.y - 60, t: 0, text: '관측 완료!', col: '#ff4d6a' }); sfx('warn'); UI.flash('#ff4d6a', .1);
    if (this.locks === 1) UI.bubble(World.teus, '카메라에 오래 비치면 그림자 창이 와! 카메라 불빛 밖으로 숨어 봐!', 3.2);
  }
  spawnLance(x, warn) { const a = this.arena; World.add(new ShadowLance(clamp(x, a.x0 + 20, a.x1 - 20), this.groundY, warn)); }
  pickAttack() {
    const opts = [['orbs', 3], ['sink', 3], ['decoy', 2], ['hound', 2.5], ['styx', 2]];
    if (this.aliveN > 0 && this.rec.length >= 14) opts.push(['rerun', 2.8]);
    if (this.phase2) opts.push(['blackout', 2.5]);
    const h = this.history;
    const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
    const pool = opts.filter(o => o[0] !== banned);
    let r = rand(0, pool.reduce((s, o) => s + o[1], 0)), pick = pool[0][0];
    for (const [n, w] of pool) { if ((r -= w) <= 0) { pick = n; break; } }
    h.push(pick); if (h.length > 4) h.shift();
    return pick;
  }
  startAttack(n) {
    if (n === 'orbs') this.setState('orbsCharge');
    else if (n === 'sink') this.setState('sinkDown');
    else if (n === 'decoy') this.setState('decoyOut');
    else if (n === 'rerun') { this.rerunPath = this.rec.slice(-34).map(r => ({ ...r })); this.setState('rerunCharge'); sfx('warn'); }
    else if (n === 'hound') { this.setState('houndCall'); sfx('warn'); }
    else if (n === 'styx') { this.setState('styxCall'); sfx('warn'); }
    else this.setState('blackout');
  }
  toGap() { this.setState('gap'); this.gapDur = this.phase2 ? rand(.45, .75) : rand(.6, 1.0); this.charge = false; this.staff = 0; this.alpha = 1; }
  recover(d) { this.setState('recover'); this.recDur = d; this.charge = false; this.staff = 0; this.alpha = 1; this.dest = null; }
  place(cx) { const a = this.arena; this.x = clamp(cx, a.x0 + 30, a.x1 - 30) - this.w / 2; this.y = this.groundY - this.h; this.vy = 0; }

  onHurt() {
    if (!this.phase2 && this.hp <= this.maxHp / 2 && this.hp > 0) {
      this.phase2 = true; this.revealT = 2.5; this.veil = 1; this.endDaze(true); // 전환이 빈사보다 우선
      UI.flash('#2a1f6a', .5); sfx('blink'); World.shake(6, .3);
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; Particles.add({ x: this.cx, y: this.cy, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, life: .6, size: 5, color: VIO, glow: true }); }
      UI.bubble(this, '…나는 처음부터 다 보고 있었다.', 2.5);
      this.spawnEyes(1);
    }
    if (!this.lowSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowSaid = true; UI.bubble(this, '…이 장면은, 내 각본에 없었다.', 3); }
  }
  clearMinions() {
    for (const e of this.eyes) { e.release(false); e.dead = true; }
    for (const d of this.decoys) d.dead = true;
    this.eyes = []; this.decoys = []; this.lanceQ = []; this.rec = []; this.alerts = [];
    for (const e of World.ents) if (e instanceof ShadowLance || e instanceof GhostStrike || e instanceof CerberusLeap || e instanceof StyxZone || e instanceof CharonCoin) e.dead = true;
    this.coins = []; if (World.player) { World.player.ferryT = 0; World.player.styxT = 0; }
  }
  die() {
    this.hp = 0; this.down = true; this.active = false; this.veil = 1;
    this.recover(0); this.state = 'down';
    this.clearMinions();
    World.dark = 0; World.lights = [];
    this.flashT = .4; UI.flash('#ffffff', .6);
    World.shake(10, .4); World.hitstop = .3; sfx('boom');
    Particles.burst(this.cx, this.cy, 30, { color: VIO, glow: true, max: 360 });
  }

  // 마지막 관측 위치 (사각지대에 숨으면 오큘러스는 여기를 공격한다)
  updateSight(dt) {
    const p = World.player, q = World.aim(); // q: 겨눌 대상(미끼가 있으면 미끼)
    this.alerts = this.alerts.filter(a => (a.t += dt) < 1.4);
    if (!this.active || this.down || !p) return;
    const alive = this.eyes.filter(e => !e.broken && !e.dead);
    this.aliveN = alive.length;
    const see = alive.filter(e => e.sees).length;
    const rate = see ? (.5 + .22 * (see - 1)) * (this.phase2 ? 1.3 : 1) : -.6;
    this.watch = clamp(this.watch + rate * dt, 0, 1);
    if (this.aliveN > 0) {
      if (this.watch >= .25) { this.known = { x: q.cx, y: q.cy, t: 0 }; this.lastShown = 0; }
      else this.known.t += dt;
    } else { // 카메라가 모두 꺼지면 육안으로만 (1.4초에 한 번, 오차 포함)
      this.sightT -= dt; this.known.t += dt;
      if (this.sightT <= 0) { this.sightT = 1.4; this.known = { x: q.cx + rand(-70, 70), y: q.cy, t: 0 }; }
    }
    this.lockCD = Math.max(0, this.lockCD - dt);
    if (this.watch >= 1 && this.lockCD <= 0 && this.aliveN > 0) this.triggerLock();
    // 관측 완료 예약 창
    for (const q of this.lanceQ) { q.t += dt; if (!q.done && q.t >= q.at) { q.done = true; this.spawnLance(q.x, q.warn); } }
    this.lanceQ = this.lanceQ.filter(q => !q.done);
    // 녹화 (최근 약 3초)
    this.recT -= dt;
    if (this.recT <= 0 && this.aliveN > 0) { this.recT = .08; this.rec.push({ x: p.cx, f: p.feet, face: p.face, air: !p.onGround }); if (this.rec.length > 40) this.rec.shift(); }
    // 첫 안내
    if (!this.shieldTold && this.st > 2 && this.aliveN >= 2) { this.shieldTold = true; UI.bubble(World.teus, '카메라가 살아 있는 동안은 방벽 때문에 피해가 잘 안 들어가! 천장의 카메라부터 부숴!', 3.6); }
  }

  update(dt) {
    Entity.prototype.update.call(this, dt);
    const p = World.player, a = this.arena, sp = this.sp;
    this.invul = !this.active || this.down || this.alpha < .4;
    this.st += dt; this.dazeCD = Math.max(0, this.dazeCD - dt); this.nullT = Math.max(0, this.nullT - dt);
    if (this.active && !this.spawned) { this.spawned = true; this.spawnEyes(3); if (p) this.known = { x: p.cx, y: p.cy, t: 0 }; this.st = 0; this.revealT = .8; }
    this.updateSight(dt);
    this.updateCoins(dt);
    this.decoys = this.decoys.filter(d => !d.dead);
    let grav = true;
    const K = this.known;

    switch (this.state) {
      case 'idle': case 'down':
        this.vx = 0; if (this.state === 'idle') this.facePlayer();
        if (this.state === 'idle' && this.active) this.toGap();
        break;
      case 'gap': {
        this.facePlayer();
        const d = p.cx - this.cx, want = Math.abs(d) < 260 ? -sign(d) : Math.abs(d) > 420 ? sign(d) : 0;
        this.vx = lerp(this.vx, want * 120 * sp, .1);
        if (this.st > this.gapDur) { this.vx = 0; this.startAttack(this.pickAttack()); }
        break;
      }
      case 'orbsCharge':
        this.vx = 0; this.facePlayer(); this.charge = true;
        if (this.st > .55 / sp) {
          const ox = this.cx + this.face * 12, oy = this.feet - 92;
          const base = Math.atan2(K.y - oy, K.x - ox), n = this.phase2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const ang = base + (i - (n - 1) / 2) * .2;
            World.add(new Bullet(ox, oy, Math.cos(ang) * 240 * sp, Math.sin(ang) * 240 * sp, { r: 10, color: VIO, life: 4 }));
          }
          sfx('shot'); this.recover(.8);
        }
        break;
      case 'sinkDown':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st / .45);
        if (!this.unseen && Math.random() < .5) Particles.add({ x: this.cx + rand(-16, 16), y: this.feet, vy: -rand(20, 80), life: .5, size: 4, color: '#2a1f6a' });
        if (this.st > .45) {
          const side = K.x < (a.x0 + a.x1) / 2 ? 1 : -1;
          this.dest = clamp(K.x + side * 80, a.x0 + 40, a.x1 - 40);
          this.setState('sinkMove');
        }
        break;
      case 'sinkMove':
        this.alpha = 0; this.vx = 0;
        if (this.st > .62 / sp) {
          this.place(this.dest); this.facePlayer(); sfx('blink');
          Particles.burst(this.cx, this.feet, 18, { color: VIO, glow: true, max: 240, g: 200 });
          this.setState('emerge');
        }
        break;
      case 'emerge':
        this.alpha = Math.min(1, this.st / .15); this.staff = clamp((this.st - .1) / .2, 0, 1); this.dest = null;
        if (this.st > .12 && this.st < .32) this.tryHit({ x: this.cx - 85, y: this.feet - 72, w: 170, h: 72 }, 2);
        if (this.st > .5) this.recover(1.0);
        break;
      case 'decoyOut':
        this.vx = 0; this.alpha = Math.max(0, 1 - this.st / .3);
        if (this.st > .3) {
          const xs = [a.x0 + 220, (a.x0 + a.x1) / 2, a.x1 - 220].sort(() => Math.random() - .5);
          const realX = xs.pop();
          this.place(realX); this.facePlayer();
          for (const x of xs) this.decoys.push(World.add(new OculusDecoy(this, x, this.groundY)));
          if (!this.decoyTold) { this.decoyTold = true; UI.bubble(World.teus, '진짜는 그림자가 있어! 눈 문양 색도 달라!', 3); }
          sfx('blink'); this.setState('decoyHold');
        }
        break;
      case 'decoyHold':
        this.vx = 0; this.facePlayer(); this.alpha = Math.min(1, this.alpha + dt * 4); this.charge = true;
        if (this.st > .9 / sp && !this.fired) {
          this.fired = true; sfx('shot');
          const ox = this.cx + this.face * 12, oy = this.feet - 92, ang = Math.atan2(K.y - oy, K.x - ox);
          World.add(new Bullet(ox, oy, Math.cos(ang) * 220, Math.sin(ang) * 220, { r: 9, color: VIO, life: 3.5 }));
          for (const d of this.decoys) d.fire();
        }
        if (this.st > 3.2 || (this.fired && this.decoys.length === 0 && this.st > 1.4)) {
          this.fired = false;
          for (const d of this.decoys) d.fading = true;
          this.recover(1.0);
        }
        break;
      case 'blackout':
        this.vx = 0; this.charge = true; this.facePlayer();
        for (const tt of [.4, .95, 1.5, 2.05]) {
          if (this.st >= tt && this.st - dt < tt) this.spawnLance(K.x, .5);
        }
        if (this.st > 2.7) this.recover(.9);
        break;
      // --- 재방송: 카메라가 녹화한 프로메의 최근 동선 ---
      case 'rerunCharge':
        this.vx = 0; this.charge = true; this.facePlayer();
        if (this.st > .45 / sp && !this.spawnedG) {
          this.spawnedG = true; const path = this.rerunPath || this.rec.slice(-30);
          const g1 = World.add(new GhostStrike(this, path, 0)); this.wait = g1;
          if (this.phase2) this.wait = World.add(new GhostStrike(this, path, .5));
          sfx('blink');
        }
        if (this.spawnedG && (!this.wait || this.wait.dead || this.st > 6)) { this.spawnedG = false; this.rerunPath = null; this.recover(.8); }
        break;
      // --- 케르베로스 ---
      case 'houndCall':
        this.vx = 0; this.charge = true; this.facePlayer();
        if (this.st > .4 && !this.spawnedG) { this.spawnedG = true; const side = World.aim().cx < (a.x0 + a.x1) / 2 ? 1 : -1; this.wait = World.add(new CerberusLeap(this, side)); UI.bubble(this, '케르베로스.', 1.2); }
        // 사냥개가 착지 뒤 쓰러져 있는 동안(빈틈)에도 새 공격은 없다. 사냥개가 사라지면 곧바로 recover
        if (this.spawnedG && (!this.wait || this.wait.dead || this.st > 10)) { this.spawnedG = false; this.recover(.7); }
        break;
      // --- 스틱스 강: 카메라 불빛이 닿는 바닥 ---
      case 'styxCall':
        this.vx = 0; this.charge = true; this.facePlayer(); this.staff = clamp(this.st / .4, 0, 1) * .5;
        if (this.st > .45 && !this.spawnedG) {
          this.spawnedG = true;
          const al = this.eyes.filter(e => !e.broken && !e.dead), xs = al.length ? al.sort((x, y) => (y.sees ? 1 : 0) - (x.sees ? 1 : 0)).slice(0, this.phase2 ? 2 : 1).map(e => e.floorSpot().x) : [K.x];
          for (const x of xs) World.add(new StyxZone(this, clamp(x, a.x0 + 130, a.x1 - 130)));
          sfx('wind');
        }
        if (this.st > 1.1) { this.spawnedG = false; this.recover(.9); }
        break;
      case 'faint': { // 빈사: 공격 없이 쓰러져 있다. 카메라가 하나라도 복구되면 즉시, 아니면 시간이 다 되면 종료
        this.vx = lerp(this.vx, 0, .2); this.facePlayer(); this.charge = false; this.staff = 0; this.alpha = 1;
        if (Math.random() < dt * 18) Particles.add({ x: this.cx + rand(-14, 14), y: this.cy + rand(-40, 8), vx: rand(-60, 60), vy: -rand(20, 110), g: 400, life: .4, size: 2, color: '#ffd27a' });
        if (this.eyes.some(e => !e.broken && !e.dead)) this.endDaze(true);
        else if (this.st > (this.phase2 ? DAZE_DUR_P2 : DAZE_DUR_P1)) this.endDaze(false);
        break;
      }
      case 'recover':
        this.vx = lerp(this.vx, 0, .2); this.facePlayer(); this.charge = false;
        if (this.st > this.recDur) this.toGap();
        break;
    }
    if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }
    this.revealT = Math.max(0, this.revealT - dt);
    this.updateVeil(this, dt);

    // 2페이즈: 조명이 꺼지고 카메라 불빛만 남는다
    if (this.phase2 && !this.down) {
      const target = this.state === 'blackout' ? .97 : this.state === 'faint' ? DAZE_DARK : .85;
      World.dark = lerp(World.dark || 0, target, 1 - Math.pow(.05, dt));
      const L = [];
      for (const e of this.eyes) {
        if (e.ally && !e.dead) L.push({ x: e.cx, y: e.cy, r: 50, a: .9 }, { x: e.cx, y: (e.cy + this.groundY) / 2, r: 110, a: .75 * e.allyK }, { x: e.cx, y: this.groundY - 40, r: 120, a: .85 * e.allyK });
        if (e.broken || e.dead) continue;
        L.push({ x: e.cx, y: e.cy, r: 50, a: .9 });
        const f = e.floorSpot(), m = { x: (e.cx + f.x) / 2, y: (e.cy + f.y) / 2 };
        L.push({ x: m.x, y: m.y, r: 70, a: .55 }, { x: f.x, y: f.y, r: 95, a: .75 });
      }
      L.push({ x: this.cx, y: this.feet - 92, r: 60, a: .6 * this.alpha * this.veil });
      for (const e of World.ents) {
        if (e instanceof ShadowLance) L.push({ x: e.gx, y: e.gy - 40, r: 90, a: .7 });
        else if (e instanceof GhostStrike && e.wait <= 0) L.push({ x: e.x + 12, y: e.y + 30, r: 80, a: .75 });
        else if (e instanceof CerberusLeap) {
          const md = e.md;
          if (md === 'tele' || md === 'run') { L.push({ x: e.takeX, y: e.gy - 20, r: 90, a: .7 }); const fx = md === 'tele' ? (e.side < 0 ? a.x0 + 50 : a.x1 - 50) : e.cx0; for (let n = 0; n < 3; n++) L.push({ x: lerp(fx, e.takeX, n / 3), y: e.gy - 16, r: 80, a: .45 }); }
          if (md === 'crouch' || md === 'fly') L.push({ x: e.landX, y: e.gy - 20, r: 130, a: .8 });
          if (md !== 'tele') L.push({ x: e.cx0, y: e.gy - 30 - e.air, r: 100, a: .8 });
        }
        else if (e instanceof StyxZone) L.push({ x: e.gx, y: e.gy - 10, r: 110, a: .55 });
        else if (e instanceof CharonCoin) L.push({ x: e.cx, y: e.cy, r: 48, a: .8 });
      }
      World.lights = L;
    }
  }
  get dimRim() { return World.dark > .5 && this.state !== 'blackout'; } // blackout 은 숨는 패턴이라 보강하지 않는다
  tryHit(box, dmg) { const p = World.player; if (!this.hitDone && p && overlap(box, p)) { if (p.damage(dmg, this)) this.hitDone = true; } }

  // ----- 맨 위 단계: World.drawHUD 직후에 그린다 (배경 · 어둠 · 앞 지지대 · 케이블 · 엔티티보다 항상 위) -----
  // 관측도 바 · 카론의 동전 · 해킹 남은 시간은 화면 좌표, 알림 · 라벨 · '마지막 관측' 표시는 월드 좌표
  drawTop(c) {
    const cam = World.cam, p = World.player, w = this.watch, K = this.known;
    if (!cam) return;
    if (this.active && !this.down) {
      const bw = 300, bx = W / 2 - bw / 2, by = 74;
      c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; rrect(c, bx - 8, by - 16, bw + 16, 34, 8); c.fill();
      c.font = font(12, true); c.textAlign = 'left'; c.fillStyle = '#d9d6e8';
      c.fillText(this.aliveN > 0 ? `감시 방벽 · 카메라 ${this.aliveN}대 (받는 피해 ×${this.gate.toFixed(2)})` : this.state === 'faint' ? `빈사! (받는 피해 ×${DAZE_MUL})` : '노출! (받는 피해 ×1.3)', bx, by - 3);
      c.fillStyle = 'rgba(40,30,90,.8)'; rrect(c, bx, by + 3, bw, 8, 4); c.fill();
      c.fillStyle = w > .7 ? '#ff4d6a' : w > .3 ? '#ffb347' : '#a99bff'; rrect(c, bx, by + 3, Math.max(8, bw * w), 8, 4); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx + bw * .25, by + 1); c.lineTo(bx + bw * .25, by + 13); c.stroke();
      c.fillStyle = '#d9d6e8'; c.font = font(10); c.textAlign = 'right'; c.fillText('관측도', bx + bw, by - 3); c.restore();
      // 보조 줄: 카론의 동전(모은 수 / 효과 남은 시간) · 해킹 남은 시간. 있는 것만 위에서부터 쌓는다
      let cy = by + 34;
      const ferry = p ? p.ferryT || 0 : 0;
      if (ferry > 0 || this.coins.some(k => !k.dead)) {
        c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; rrect(c, bx + 66, cy - 12, 168, 24, 8); c.fill(); c.font = font(12, true); c.textAlign = 'left'; c.fillStyle = '#ffe9a8';
        if (ferry > 0) { c.textAlign = 'center'; c.fillText(`뱃삯 — 가속 ${Math.ceil(ferry)}초`, bx + bw / 2, cy + 4); }
        else {
          c.fillText('카론의 동전', bx + 76, cy + 4);
          for (let i = 0; i < COIN_NEED; i++) { ell(c, bx + 172 + i * 20, cy, 7, 7); c.fillStyle = i < this.coinN ? '#ffd65a' : '#3a3350'; c.fill(); c.strokeStyle = '#c9962c'; c.lineWidth = 1.5; c.stroke(); }
        }
        c.restore(); cy += 28;
      }
      const ally = this.eyes.find(e => e.ally && !e.dead);
      if (ally) {
        const k = clamp(ally.allyT / HACK_SEC, 0, 1), warn = ally.allyT < 2.5 && Math.sin(G.t * 16) > 0;
        c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; rrect(c, bx + 40, cy - 12, 220, 24, 8); c.fill();
        c.fillStyle = 'rgba(20,50,60,.9)'; rrect(c, bx + 48, cy + 2, 204, 6, 3); c.fill();
        c.fillStyle = warn ? '#ff8a93' : ALLY; rrect(c, bx + 48, cy + 2, Math.max(4, 204 * k), 6, 3); c.fill();
        c.font = font(12, true); c.textAlign = 'center'; c.fillStyle = warn ? '#ffd0d4' : '#d5fbff'; c.fillText(`해킹 유지 ${Math.max(0, ally.allyT).toFixed(1)}초`, bx + bw / 2, cy - 1);
        c.restore();
      }
    }
    c.save(); c.translate(-cam.x, -cam.y);
    // 마지막 관측 위치(?)
    if (p && this.active && !this.down && this.aliveN > 0 && w < .25 && Math.hypot(K.x - p.cx, K.y - p.cy) > 40) {
      c.save(); c.globalAlpha = .55 + .25 * Math.sin(G.t * 6); c.strokeStyle = '#c9c3ff'; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.arc(K.x, K.y, 20, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#e8e4ff'; c.font = font(18, true); c.textAlign = 'center'; c.fillText('?', K.x, K.y + 6);
      c.font = font(11, true); c.fillText('마지막 관측', clamp(K.x, cam.x + 40, cam.x + W - 40), K.y - 26); c.restore(); // 글자만 화면 안으로
    }
    // 개별 엔티티 라벨 (해킹 · 케르베로스 · 재방송)
    for (const e of World.ents) if (e !== this && e.drawTop && !e.dead) e.drawTop(c);
    // 알림 글자
    for (const al of this.alerts) { const k = al.t / 1.4; c.save(); c.globalAlpha = 1 - k; c.fillStyle = al.col; c.strokeStyle = '#05060f'; c.lineWidth = 4; c.font = font(18, true); c.textAlign = 'center'; c.strokeText(al.text, al.x, al.y - 40 * k); c.fillText(al.text, al.x, al.y - 40 * k); c.restore(); }
    c.restore();
  }

  draw(c) {
    const p = World.player, w = this.watch;
    // 관측도 링 (프로메 위) + 마지막 관측 위치(?)
    if (p && this.active && !this.down) {
      const r = 32 - 6 * w, hot = w > .7;
      c.save(); c.globalAlpha = w > .02 ? .35 + .6 * w : 0; c.strokeStyle = hot ? '#ff4d6a' : w > .3 ? '#ffb347' : '#a99bff'; c.lineWidth = 2.5; c.shadowColor = c.strokeStyle; c.shadowBlur = 8;
      c.beginPath(); c.arc(p.cx, p.cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w); c.stroke(); c.restore();
      // 재방송 예고선 (보스가 충전 중)
      if (this.state === 'rerunCharge' && this.rerunPath && !this.spawnedG) {
        c.save(); c.strokeStyle = 'rgba(143,125,255,.5)'; c.lineWidth = 2; c.setLineDash([4, 8]); c.beginPath();
        this.rerunPath.forEach((pt, i) => { i ? c.lineTo(pt.x, pt.f - 4) : c.moveTo(pt.x, pt.f - 4); }); c.stroke(); c.restore();
      }
    }
    // 관측도 바 · 동전 · 알림 글자 · 해킹 시간은 drawTop (HUD 단계, 맨 위)에서 그린다
    // 감시 방벽 (카메라가 살아 있는 동안)
    const shown = this.alpha * this.veil;
    if (this.active && !this.down && this.aliveN > 0 && shown > .01 && this.alpha > .3) {
      c.save(); c.globalAlpha = (.18 + .1 * Math.sin(G.t * 3)) * shown * Math.min(1, this.aliveN / 2);
      c.strokeStyle = '#a99bff'; c.fillStyle = 'rgba(120,100,255,.25)'; c.lineWidth = 2; c.shadowColor = VIO; c.shadowBlur = 12; c.beginPath();
      for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + G.t * .4, px = this.cx + Math.cos(an) * 46, py = this.cy + Math.sin(an) * 62; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    // 그림자 이동 도착 예고
    if (this.state === 'sinkMove' && this.dest !== null) {
      const k = clamp(this.st / (.62 / this.sp), 0, 1);
      c.save(); c.fillStyle = `rgba(20,10,50,${.4 + .4 * k})`; ell(c, this.dest, this.groundY, 30 + 40 * k, 8); c.fill();
      c.strokeStyle = 'rgba(143,125,255,.8)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const r = ((this.st * 2 + i / 3) % 1) * 90; c.globalAlpha = 1 - r / 90; ell(c, this.dest, this.groundY, r, r * .18); c.stroke(); }
      c.restore();
    }
    if (this.unseen) {
      // 안 보이는 채 솟구쳐 베는 순간: 몸 대신 공격 범위(±85)를 바닥에 표시
      if (this.state === 'emerge' && this.st < .32) {
        c.save(); c.fillStyle = 'rgba(20,10,50,.8)'; ell(c, this.cx, this.groundY, 85, 8); c.fill(); c.strokeStyle = 'rgba(143,125,255,.9)'; c.lineWidth = 2; c.stroke(); c.restore();
      }
      if (this.burnT > 0) Particles.list = Particles.list.filter(q => q.color !== '#ff9a3c' && q.color !== '#ffd05a'); // 화상 불씨
      return;
    }
    if (shown > .3) drawShadow(c, this.cx, this.feet, 24);
    const st = { t: this.t, alpha: shown, staff: this.staff, charge: this.charge, flash: this.flashT > 0, down: this.down, faint: this.state === 'faint', dim: this.dimRim };
    if (this.down) { c.save(); c.translate(0, 10); drawOculus(c, this.cx, this.feet, this.face, st); c.restore(); }
    else drawOculus(c, this.cx, this.feet, this.face, st);
  }
}

// ----- UI 맨 위 그리기: World.draw 는 배경 → 엔티티 → 앞 지지대 → 비네트 → 어둠 → HUD 순이라, 보스 draw 안에서 그린 글자는 어둠·지지대·케이블에 가려진다 -----
const drawHUD0 = World.drawHUD;
World.drawHUD = function (c) { drawHUD0.call(this, c); if (this.boss instanceof Oculus) this.boss.drawTop(c); };

// ----- 안 보이는 대상은 플레이어 쪽 표시(저격 조준 원 · 낙뢰)도 숨긴다. 그리는 동안만 적용, 판정에는 영향 없음 -----
const drawSight0 = Player.prototype.drawSight;
Player.prototype.drawSight = function (c, k) {
  const hid = World.ents.filter(e => e.unseen && e.hittable);
  for (const e of hid) e.hittable = false;
  drawSight0.call(this, c, k);
  for (const e of hid) e.hittable = true;
};
const drawThunder0 = ThunderStrike.prototype.draw;
ThunderStrike.prototype.draw = function (c) { if (!this.e.unseen) drawThunder0.call(this, c); };

// ----- 테마: 나디르 지하 -----
const _pat = {};
function pat(key, w, h, fn) {
  if (_pat[key]) return _pat[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h);
  return (_pat[key] = ctx.createPattern(cv, 'repeat'));
}
function rockPat(key, base, hi) {
  return pat(key, 160, 160, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = hr(i) * w, y = hr(i + 50) * h, r = 6 + hr(i + 99) * 18;
      g.fillStyle = hr(i + 7) > .5 ? hi : 'rgba(0,0,0,.25)';
      g.beginPath(); g.ellipse(x, y, r, r * .6, hr(i + 3) * 3, 0, Math.PI * 2); g.fill();
    }
  });
}
function fillPar(c, p, ox, oy, x, y, w, h) { c.save(); c.translate(-ox, -oy); c.fillStyle = p; c.fillRect(x + ox, y + oy, w, h); c.restore(); }

THEMES.underground = {
  bg(c, cam, t, lv, world) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07071a'); g.addColorStop(.55, '#141433'); g.addColorStop(1, '#0a0a1c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 먼 바위벽
    fillPar(c, rockPat('ug_far', '#121230', 'rgba(70,60,130,.18)'), cam.x * .3, 0, 0, 0, W, H);
    // 먼 터널 아치
    const ox = cam.x * .45;
    for (let i = -1; i < 6; i++) {
      const bx = i * 320 - (ox % 320) + 60;
      c.fillStyle = '#050512'; c.beginPath(); c.moveTo(bx, 560); c.lineTo(bx, 360); c.quadraticCurveTo(bx + 90, 260, bx + 180, 360); c.lineTo(bx + 180, 560); c.fill();
      c.strokeStyle = '#3b2a20'; c.lineWidth = 8; c.beginPath(); c.moveTo(bx - 4, 560); c.lineTo(bx - 4, 352); c.moveTo(bx + 184, 560); c.lineTo(bx + 184, 352); c.moveTo(bx - 12, 352); c.lineTo(bx + 192, 352); c.stroke();
      // 터널 안 등불
      const k = .5 + Math.sin(t * 2 + i) * .15;
      const lg = c.createRadialGradient(bx + 90, 420, 0, bx + 90, 420, 120);
      lg.addColorStop(0, `rgba(255,170,90,${.25 * k})`); lg.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = lg; c.fillRect(bx - 30, 300, 240, 260);
    }
    // 암시장 노점 실루엣
    const ox2 = cam.x * .6;
    for (let i = -1; i < 5; i++) {
      const sx = i * 420 - (ox2 % 420) + 200, id = Math.floor((cam.x * .6 + sx) / 420);
      c.fillStyle = '#0c0b1e';
      c.fillRect(sx, 470, 150, 90);
      c.beginPath(); c.moveTo(sx - 14, 474); c.lineTo(sx + 75, 438); c.lineTo(sx + 164, 474); c.fill();
      c.fillStyle = hr(id) > .5 ? 'rgba(255,150,90,.6)' : 'rgba(140,120,255,.55)';
      ell(c, sx + 30, 486, 5, 7); c.fill(); ell(c, sx + 120, 486, 5, 7); c.fill();
      c.fillStyle = 'rgba(90,80,150,.25)'; c.fillRect(sx + 10, 500, 130, 6);
    }
    // 벽 속에 숨은 카메라 렌즈 (깜빡임)
    for (let i = 0; i < 26; i++) {
      const wx = hr(i + 300) * 2400, px = wx - cam.x * .55, x = ((px % 1600) + 1600) % 1600 - 160, y = 60 + hr(i + 400) * 360;
      if (x < -20 || x > W + 20) continue;
      const on = Math.sin(t * (1 + hr(i) * 2) + i * 3) > .6;
      c.fillStyle = '#1a1a2e'; ell(c, x, y, 4, 4); c.fill();
      c.fillStyle = on ? (hr(i + 9) > .5 ? '#ff3d4f' : '#6f73ff') : 'rgba(90,90,140,.5)';
      if (on) { c.shadowColor = c.fillStyle; c.shadowBlur = 8; }
      ell(c, x, y, 1.6, 1.6); c.fill(); c.shadowBlur = 0;
    }
  },
  world(c, cam, t, lv, world) {
    // 펄스스톤 광맥 (바위 위)
    for (let i = 0; i < 14; i++) {
      const x = 80 + hr(i + 700) * (lv.w - 160), y = 200 + hr(i + 800) * 260;
      if (x < cam.x - 60 || x > cam.x + W + 60) continue;
      c.strokeStyle = 'rgba(90,168,255,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 30, y + 10); c.lineTo(x - 8, y + 2); c.lineTo(x + 26, y + 14); c.stroke();
      drawCrystal(c, x, y, 7 + hr(i) * 6, hr(i + 1) > .5 ? '#5aa8ff' : '#8f7dff', t + i);
    }
    // 바닥 (바위 + 레일)
    for (const s of world.solids) {
      if (s.x + s.w < cam.x - 40 || s.x > cam.x + W + 40) continue;
      const isGround = s.y === lv.ground && s.h > 200;
      fillPar(c, rockPat('ug_floor', '#1b1a33', 'rgba(110,100,170,.16)'), 0, 0, s.x, s.y, s.w, Math.min(s.h, 220));
      c.fillStyle = 'rgba(160,150,230,.25)'; c.fillRect(s.x, s.y, s.w, 3);
      if (isGround) {
        const x0 = Math.max(s.x, cam.x - 40), x1 = Math.min(s.x + s.w, cam.x + W + 40);
        for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) { c.fillStyle = '#3b2a20'; c.fillRect(x, s.y + 16, 26, 6); }
        c.fillStyle = '#6d6f86'; c.fillRect(x0, s.y + 13, x1 - x0, 3); c.fillRect(x0, s.y + 23, x1 - x0, 3);
      }
    }
    // 광차
    for (const mx of [200, 1320]) {
      if (mx < cam.x - 120 || mx > cam.x + W + 40) continue;
      const y = lv.ground;
      c.fillStyle = '#2f2b3e'; c.beginPath(); c.moveTo(mx, y - 46); c.lineTo(mx + 96, y - 46); c.lineTo(mx + 86, y - 12); c.lineTo(mx + 10, y - 12); c.fill();
      c.fillStyle = '#4a4560'; c.fillRect(mx - 2, y - 50, 100, 6);
      c.fillStyle = '#0e0d18'; ell(c, mx + 24, y - 8, 9, 9); c.fill(); ell(c, mx + 72, y - 8, 9, 9); c.fill();
      drawCrystal(c, mx + 34, y - 54, 8, '#5aa8ff', t); drawCrystal(c, mx + 58, y - 52, 6, '#8f7dff', t + 1);
    }
    // 나무 비계 (일방향 발판)
    for (const o of world.oneway) {
      if (o.x + o.w < cam.x - 40 || o.x > cam.x + W + 40) continue;
      c.fillStyle = '#4a3324'; c.fillRect(o.x, o.y, o.w, 10);
      c.fillStyle = '#5d412d'; for (let x = o.x; x < o.x + o.w; x += 22) c.fillRect(x + 1, o.y + 1, 19, 4);
      c.strokeStyle = '#2e2018'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(o.x + 12, o.y + 10); c.lineTo(o.x + 12, lv.ground); c.moveTo(o.x + o.w - 12, o.y + 10); c.lineTo(o.x + o.w - 12, lv.ground); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.moveTo(o.x + 12, o.y + 20); c.lineTo(o.x + o.w - 12, lv.ground - 10); c.stroke();
    }
    for (const l of world.ladders) { c.fillStyle = '#4a3324'; c.fillRect(l.x, l.y, 5, l.h); c.fillRect(l.x + l.w - 5, l.y, 5, l.h); for (let y = l.y + 10; y < l.y + l.h; y += 22) c.fillRect(l.x, y, l.w, 4); }
  },
  front(c, cam, t, lv) {
    // 앞쪽 나무 지지대
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 300;
      if (x < cam.x - 60 || x > cam.x + W + 60) continue;
      c.fillStyle = 'rgba(30,20,14,.9)'; c.fillRect(x, 0, 18, 110); c.fillRect(x - 30, 100, 78, 14);
    }
  },
  fg(c) {
    const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95);
    g.addColorStop(0, 'rgba(10,8,30,0)'); g.addColorStop(1, 'rgba(10,8,30,.55)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  },
};

// ----- 등록 -----
BOSSES.oculus = {
  id: 'oculus', order: 4, name: '오큘러스', title: '데미우르고스 오큘러스', ref: '하데스', place: '나디르 지하',
  desc: '감시 카메라의 주인. 불빛 밖에선 모습이 사라지고, 오래 비치면 그림자 창이 솟는다. 카메라를 부숴 방벽을 걷어라. 카메라를 전부 부수면 빈사 상태가 되어 잠시 공격을 멈추고 피해를 ×1.6으로 받는다. 부서진 카메라 아래에서 F로 해킹할 수 있다. 케르베로스를 부린다.',
  stars: 4, theme: 'underground', music: 'boss', spawnX: 1150, color: '#7a7dff',
  cls: () => Oculus,
  portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s * .8, s * .8); drawOculus(c, 0, 0, -1, { t: G.t, portrait: true }); c.restore(); }, // 카드 높이에 맞춰 약간 줄여 그린다
  intro: [['oculus', '어서 오렴, 프로메. 네가 태어난 날부터 지금까지… 전부 보고 있었단다.'], ['oculus', '이 무대에서 벗어날 수 있다고 생각했니?']],
  outro: [['oculus', '…카메라 너머의 너는, 이렇게 빛나지 않았는데.']],
  level: { oneway: [[380, 440, 180], [1040, 440, 180]] },
};
SPK.oculus = { name: '오큘러스', color: '#9ea2ff', head: (c) => { c.save(); c.translate(0, 84.6); c.scale(.85, .85); drawOculus(c, 0, 0, 1, { t: G.t }); c.restore(); } };

// QA 전용: 렌더링 검증용 노출 (게임에서는 정의되지 않는다)
if (typeof __GFX !== 'undefined') globalThis.__oculusGfx = { drawOculus, lens, ShadowLance, OculusEye, OculusDecoy, CerberusLeap, CerberusWave: CerberusLeap, drawHound, StyxZone, GhostStrike, CharonCoin };

})();

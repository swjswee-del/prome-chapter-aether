'use strict';
// ===== 보스: 데미우르고스 로나스 (레퍼런스: 아폴로 / 아르테미스) =====
// 페이즈 1 (태양): 태양 마차를 타고 하늘에서 활 공격 — 기본 화살 / 빛의 화살 / 태양 장판 / 급강하
// 페이즈 2 (달빛): 마차에서 내려 지상전 — 달빛 화살(원뿔 5발) / 백스텝 / 달빛 사슴 돌진 / 달 사냥꾼의 표적
// 큰 기믹: 1페이즈 태양 섬광(세로 안전 기둥) · 리라 화음 되받기(리라 두 번에 한 번)
// 2페이즈 난이도: 연계 공격(패턴 사이 공백 없이 이어 붙임, 예고 ≥0.5초) · 초승달 수 = 화살 줄 수 · 교차 사격(아르테미스 정면 + 초승달 위에서) · 월식 장판(어두운 구간: 느림 · 낮은 점프 · 활공 불가) · 체력 25% 이하 격앙(속도 1.3배 · 공백 절반)
// 분노 게이지: 피격마다 1칸(1페이즈 5칸 → 마차 3연속 돌진(대각선 급강하 2 + 가로 1) / 2페이즈 3칸 → 초승달 1개, 3개가 모여 원을 이룬 뒤 태양이 되어 1페이즈 75%로 회귀)
(function () {
  // ---------- 색 유틸 ----------
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  const hr = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- 분노 게이지 · 분노 돌진 · 초승달 상수 ----------
  // 분노 돌진 판정 상자 = 마차 몸체 + 백조(앞쪽). 낮음: 바닥에 붙어 달림(점프 · 대시로 피함) / 높음: 바닥에서 gap 만큼 위(엎드리기 · 대시로 피함, 서 있으면 맞음)
  const RG = { cells1: 5, cells2: 3, decay: 15, n: 3, tele: .6, lock: .38, back: 90, speed: 980, gap: .45, stun: 2.4, dmg: 2,
    boxX0: -44, boxW: 156, boxTop: -30, boxH: 64, lowFy: -34, highGap: 38,   // lowFy: 낮음 돌진 fy = 지면 + lowFy (바퀴가 땅에 닿음) / 높음: 상자 아랫변이 지면 - highGap(엎드린 키 34 보다 4px 높음)
    // 대각선 급강하: 3번 중 diveN 번(나머지는 가로 낮음/높음). 예고 diveTele 초(마지막 diveLock 초는 착탄점 고정) → diveSpeed px/s 로 직선 낙하 → diveLand 초 박힘 + 충격파
    diveN: 2, diveTele: .6, diveLock: .22, diveSpeed: 1450, diveLand: .32, diveTop: 95, diveAng0: 35 * Math.PI / 180, diveAng1: 55 * Math.PI / 180, diveRoom: 130, diveMargin: 150, sinkLand: 50, sinkStun: 34,
    shockR: 90, shockT: .3, shockH: 36, shockDmg: 1 };
  // 초승달: 2페이즈 게이지가 3/3 이 될 때마다 1개. lap 초마다 한 바퀴 돌고, 돌 때마다 프로메를 향해 화살 1발(발사 tele 초 전부터 빛 전조)
  // lap: 초승달이 시계방향으로 한 바퀴 도는 시간(일정한 각속도, lapStep 은 뒤 초승달의 속도 차 비율 · 0 = 모두 같음) / spacing: 화살 사이 최소 간격(두 초승달이 같은 순간 쏘면 뒤쪽이 이만큼 기다린다) / gather: 3개가 상단 중앙으로 모이는 시간 / ring: 120° 간격 원(반지름 ringR)을 이뤄 시계방향으로 spin 라디안 돌며 빛이 모이는 시간
  const MN = { max: 3, lap: 15, lapStep: 0, spacing: 1.2, tele: .55, arrow: 520, rise: 2.8, gather: 1.2, ring: .9, ringR: 45, spin: 1.3, sun: 1.4, remount: 1.2 }; MN.merge = MN.gather + MN.ring;
  // ---------- 2페이즈 난이도 상수 ----------
  // CH 연계: 패턴이 끝나면 p 확률로 공백(p2rec · gap2) 없이 gap 초만에 다음 패턴으로(최대 2개까지, 숨 돌릴 틈은 그 다음) · wait = 내 위험이 사라지길 기다리는 한계 · passed = 사슴이 프로메를 이만큼 지나치면 해소 · ec = 월식 시전 동작 길이(이후 예고가 남은 채 다음 패턴 준비) · next = 이어 붙을 수 있는 다음 패턴
  const CH = { p: .85, gap: .15, wait: 4, passed: 90, ec: .6, next: { cone: ['deer', 'cross'], deer: ['cone', 'cross'], mark: ['deer', 'cone'], cross: ['deer', 'cone'] } };
  // CN 원뿔 화살: tele = 활을 당기며 부채꼴 예고가 뜨는 시간 / speed · life = 탄속 · 수명(사거리 = speed * life) / spread = 5발 각도 / half = 예고 부채꼴 반각
  const CN = { tele: .55, speed: 620, life: .5, spread: [-.36, -.18, 0, .18, .36], half: .42, hit: 354 };
  // ML 초승달 화살 줄: 달 개수만큼 줄(부채꼴) · 줄 사이 최소 간격(프로메 위치에서 px) · 너무 가까운 달은 이 거리로 간주해 각도를 계산
  const ML = { spacing: 92, minDist: 280 };
  // XF 교차 사격: 아르테미스는 정면 원뿔, 초승달(아르테미스 머리 위 mH)은 원뿔을 피해 도망칠 자리(eFar/eBack)를 위에서 쏜다. 안전지대(pFar/pBack) = 원뿔 · 줄 모두 밖
  // eFar/eBack/pFar/pBack = 아르테미스 x 에서 프로메 쪽(f)으로의 거리 / laneHw = 줄이 맞히는 폭의 절반 / react = 예고를 읽는 시간 / walk = 안전지대로 걸어가는 속도
  const XF = { tele: 1.4, floor: 1.2, eFar: 380, eBack: -6, pFar: 452, pBack: -100, laneHw: 44, mH: 430, speed: 760, life: 1.5, react: .4, walk: 300 };
  // EC 월식 장판: 예고 tele(≥1초) 뒤 on 초 동안 어두운 구간에서 느려지고(stickyT) 점프는 vyCap 으로 낮아지고 활공이 막힌다. 피해 없음. 밝은 구간(안전)은 항상 minLit 이상
  const EC = { tele: 1.4, teleMin: 1.0, on: 4.5, fade: .4, w1: 200, w2: 300, minLit: 280, vyCap: 300, sticky: .1, cd0: [7, 11], cd: [20, 27], nearMark: 3 };
  // EN 격앙: 2페이즈에서 체력이 hp 비율 이하가 되면 속도 k 배 · 패턴 사이 공백 gap 배 · 예고는 floor 초 아래로 줄이지 않는다
  const EN = { hp: .25, k: 1.3, gap: .5, floor: .45 };
  // ---------- 급강하 기하: 마차 원점 O 가 (sx,sy) → 착탄 원점으로 직선 이동. 판정 상자(마차 몸체+백조)의 앞-아래 모서리(tip)가 지면 base 에 닿는 순간이 착탄, tip 이 tx 에 떨어진다 ----------
  const dvOff = (a, d) => { const fx = RG.boxX0 + RG.boxW, fy = RG.boxTop + RG.boxH; return { x: d * (fx * Math.cos(a) - fy * Math.sin(a)), y: fx * Math.sin(a) + fy * Math.cos(a) }; };
  const dvLoc = (o, a, d, lx, ly) => ({ x: o.x + d * (lx * Math.cos(a) - ly * Math.sin(a)), y: o.y + lx * Math.sin(a) + ly * Math.cos(a) }); // 마차 로컬 좌표 → 월드 (진행 방향 d, 기울기 a)
  function diveGeo(v) { // v = { d, sx, sy, tx, base }
    let a = Math.atan2(v.base - v.sy, Math.max(1, Math.abs(v.tx - v.sx))), o = dvOff(a, v.d);
    for (let i = 0; i < 4; i++) { a = Math.atan2(v.base - o.y - v.sy, Math.max(1, Math.abs(v.tx - o.x - v.sx))); o = dvOff(a, v.d); }
    const ex = v.tx - o.x, ey = v.base - o.y, len = Math.hypot(ex - v.sx, ey - v.sy) || 1;
    return { a, ex, ey, len, ux: (ex - v.sx) / len, uy: (ey - v.sy) / len, off: o };
  }
  const diveH = (a, base, sy) => (base - sy - (RG.boxX0 + RG.boxW) * Math.sin(a) - (RG.boxTop + RG.boxH) * Math.cos(a)) / Math.tan(a) + (RG.boxX0 + RG.boxW) * Math.cos(a) - (RG.boxTop + RG.boxH) * Math.sin(a); // 착탄 tip 과 출발 원점의 수평 거리(각도 a 일 때)
  function obbHitRect(cx, cy, ux, uy, hw, hh, r) { // 중심(cx,cy) · 진행축 u · 반폭 hw · 반높이 hh 인 회전 상자 vs 축정렬 상자 r (SAT)
    const vx = -uy, vy = ux, hx = r.w / 2, hy = r.h / 2, dx = r.x + hx - cx, dy = r.y + hy - cy;
    return !(Math.abs(dx) > hx + Math.abs(ux) * hw + Math.abs(vx) * hh || Math.abs(dy) > hy + Math.abs(uy) * hw + Math.abs(vy) * hh ||
      Math.abs(dx * ux + dy * uy) > hw + hx * Math.abs(ux) + hy * Math.abs(uy) || Math.abs(dx * vx + dy * vy) > hh + hx * Math.abs(vx) + hy * Math.abs(vy));
  }

  // ---------- 로나스 그리기 (발밑 기준) ----------
  function drawLonas(c, x, y, face, st = {}) {
    if (st.flash) return drawFiltered(c, 'brightness(2)', x - 130, y - 170, 260, 210, g => drawLonas(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, n = st.night || 0;
    const hair = mix('#f6d77a', '#cfdcf2', n), hairD = mix('#d9b354', '#9fb2d6', n);
    const robe = mix('#fbf7ec', '#e2e9f6', n), trim = mix('#e2b84a', '#a9c2ec', n), trimD = mix('#b8892c', '#7f98c4', n);
    c.save(); c.translate(x, y);
    if (st.alpha !== undefined) c.globalAlpha *= st.alpha;
    c.scale(face, 1);
    if (st.down) { c.translate(0, 10); c.rotate(-.12); }
    const sway = Math.sin(t * 2.4) * 3 + (st.run ? -4 : 0);
    const hy = st.down ? -52 : -60;
    // 뒷머리 (길게 흘러내림)
    c.fillStyle = hairD;
    c.beginPath(); c.moveTo(-12, hy - 6);
    c.quadraticCurveTo(-26 - sway, hy + 26, -20 - sway * 1.5, hy + 56);
    c.quadraticCurveTo(-8 - sway, hy + 48, 2, hy + 14); c.closePath(); c.fill();
    // 다리 (로브 아래 살짝)
    c.strokeStyle = '#4a3a2c'; c.lineWidth = 4; c.lineCap = 'round';
    const k = st.run ? Math.sin(t * 16) * 5 : 0;
    if (!st.down) { c.beginPath(); c.moveTo(-3, -10); c.lineTo(-3 + k, -1); c.moveTo(4, -10); c.lineTo(4 - k, -1); c.stroke(); }
    // 로브 (긴 드레스)
    const g = c.createLinearGradient(0, -48, 0, -6); g.addColorStop(0, robe); g.addColorStop(1, mix('#efe4c8', '#c3d0ea', n));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-9, -48); c.lineTo(9, -48); c.lineTo(15 + (st.run ? 2 : 0), -6); c.quadraticCurveTo(0, -2, -15, -6); c.closePath(); c.fill();
    c.fillStyle = trim; c.fillRect(-13, -11, 26, 3); c.fillRect(-9, -32, 18, 3);
    c.fillStyle = trimD; c.beginPath(); c.moveTo(-2, -48); c.lineTo(2, -48); c.lineTo(3, -32); c.lineTo(-3, -32); c.fill();
    // 어깨 망토 자락
    c.fillStyle = trim; c.beginPath(); c.moveTo(-10, -48); c.lineTo(-18 + sway * .5, -26); c.lineTo(-8, -30); c.fill();
    // 아폴론의 황금 리라 (등 뒤에 떠 있음)
    if (n < .5 && !st.down) {
      c.save(); c.translate(-22, -34 + Math.sin(t * 2) * 2); c.rotate(-.25); c.strokeStyle = '#7a4a10'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-7, -11); c.quadraticCurveTo(-13, 3, -4, 12); c.moveTo(7, -11); c.quadraticCurveTo(13, 3, 4, 12); c.moveTo(-7, -11); c.lineTo(7, -11); c.stroke();
      c.strokeStyle = '#ffd65a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .9;
      for (const sx of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(sx, -11); c.lineTo(sx * .6, 11); c.stroke(); }
      c.restore();
    }
    // 팔 + 장궁
    const dk = st.draw || 0, sh = { x: 2, y: -42 };
    c.strokeStyle = '#ffe4d4'; c.lineWidth = 3.5;
    if (st.down) {
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(10, -20); c.stroke();
      c.strokeStyle = trimD; c.lineWidth = 2.5; c.beginPath(); c.arc(22, -6, 24, Math.PI * .9, Math.PI * 1.6); c.stroke();
    } else if (st.cast) {
      const ck = st.cast;
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(8, -42 - 22 * ck); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter';
      const col = n > .5 ? '190,215,255' : '255,214,90';
      const rg = c.createRadialGradient(9, -66 - 22 * ck, 0, 9, -66 - 22 * ck, 26 * ck + 4);
      rg.addColorStop(0, `rgba(${col},.9)`); rg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = rg; c.fillRect(-30, -120, 80, 90); c.restore();
      // 활은 몸 옆에
      c.strokeStyle = trimD; c.lineWidth = 2.5; c.beginPath(); c.arc(-14, -30, 24, -Math.PI * .45, Math.PI * .45); c.stroke();
    } else {
      // 앞손: 활을 앞으로 / 뒷손: 시위를 당김
      const bx = 18, top = -64, bot = -12, mid = (top + bot) / 2;
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(bx - 2, mid + 4); c.stroke();
      // 활대
      c.strokeStyle = trimD; c.lineWidth = 3;
      c.beginPath(); c.moveTo(bx - 2, top); c.quadraticCurveTo(bx + 14, mid, bx - 2, bot); c.stroke();
      c.strokeStyle = trim; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(bx - 2, top); c.quadraticCurveTo(bx + 13, mid, bx - 2, bot); c.stroke();
      c.fillStyle = trim; ell(c, bx + 5, mid, 3, 4); c.fill();
      // 시위
      const px = bx - 2 - 16 * dk;
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(bx - 2, top); c.lineTo(px, mid); c.lineTo(bx - 2, bot); c.stroke();
      c.strokeStyle = '#ffe4d4'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(-1, -40); c.lineTo(px, mid); c.stroke();
      if (dk > .05) {
        const col = n > .5 ? '#d8e8ff' : '#ffe58a';
        c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 8 * dk;
        c.beginPath(); c.moveTo(px, mid); c.lineTo(bx + 22, mid); c.stroke();
        c.fillStyle = col; c.beginPath(); c.moveTo(bx + 22, mid - 3); c.lineTo(bx + 28, mid); c.lineTo(bx + 22, mid + 3); c.fill();
        c.shadowBlur = 0;
      }
    }
    // 머리
    c.fillStyle = '#ffe4d4'; ell(c, 0, hy, 13, 13); c.fill();
    c.fillStyle = hair;
    c.beginPath(); c.arc(0, hy - 2, 15, Math.PI * .95, Math.PI * 2.05); c.lineTo(14, hy + 6); c.lineTo(9, hy - 3); c.lineTo(-9, hy - 4); c.lineTo(-13, hy + 14); c.lineTo(-16, hy + 6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(4, hy - 12); c.quadraticCurveTo(15, hy - 4, 12, hy + 8); c.lineTo(8, hy - 2); c.fill();
    // 태양 서클릿
    const sc = n > .5 ? mix('#ffd65a', '#dfe9ff', n) : '#ffd65a';
    c.strokeStyle = sc; c.lineWidth = 2; c.beginPath(); c.arc(0, hy - 1, 14.5, Math.PI * 1.1, Math.PI * 1.95); c.stroke();
    c.save(); c.translate(9, hy - 11);
    c.fillStyle = sc; c.shadowColor = sc; c.shadowBlur = 10;
    ell(c, 0, 0, 3.4, 3.4); c.fill();
    c.strokeStyle = sc; c.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * .8; c.beginPath(); c.moveTo(Math.cos(a) * 4.5, Math.sin(a) * 4.5); c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); c.stroke(); }
    c.restore();
    // 월계관(아폴로) / 초승달 머리장식(아르테미스)
    if (n < .5) {
      c.strokeStyle = '#2b6b34'; c.lineWidth = 1; c.fillStyle = '#6fc46a';
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * .105); c.save(); c.translate(Math.cos(a) * 14.5, hy - 1 + Math.sin(a) * 14.5); c.rotate(a + Math.PI / 2 + (i % 2 ? .5 : -.5)); ell(c, 0, 0, 1.8, 4.2); c.fill(); c.stroke(); c.restore(); }
    } else {
      c.save(); c.translate(-9, hy - 12); c.fillStyle = '#eaf2ff'; c.shadowColor = '#9fc3ff'; c.shadowBlur = 8; ell(c, 0, 0, 5, 5); c.fill(); c.shadowBlur = 0; c.fillStyle = mix('#cfdcf2', '#9fb2d6', n); ell(c, 1.8, -.6, 4.4, 4.4); c.fill(); c.restore();
    }
    // 눈 (차분하게 반쯤 감김)
    c.fillStyle = PAL.eye;
    if (st.down) c.fillRect(3, hy + 2, 6, 1.5);
    else { ell(c, 6, hy + 2.5, 2, 2.2); c.fill(); c.fillStyle = hairD; c.fillRect(3.5, hy - .5, 5.5, 1.4); }
    c.restore(); c.filter = 'none';
  }

  // ---------- 불꽃 (백조 갈기 · 꼬리 · 발): 짙은 붉은 가장자리 + 주황 + 노랑 심 3톤 단순 도형, 블러 없음 ----------
  function flame(c, x, y, ang, len, wid, t, seed) {
    c.save(); c.translate(x, y); c.rotate(ang + Math.sin(t * 9 + seed * 2.3) * .17);
    const L = len * (.84 + .16 * Math.sin(t * 12 + seed * 1.7)), tip = Math.sin(t * 14 + seed) * .5;
    for (const [col, ls, ws] of [['#c4260f', 1, 1], ['#ff8a1f', .75, .76], ['#ffd24a', .46, .5]]) {
      const l = L * ls, w = wid * ws;
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -w);
      const cu = Math.sin(t * 6 + seed * 1.9 + ls * 2) * w * .8;   // 끝이 살랑이며 휘는 정도
      c.quadraticCurveTo(l * .55, -w * 1.05 + cu, l, tip * w + cu * .7);
      c.quadraticCurveTo(l * .5, w * 1.1 + cu * .5, 0, w); c.closePath(); c.fill();
    }
    c.restore();
  }
  // fl: 0 = 은은한 작은 불꽃 · 1 = 분노 돌진 중 크고 강한 불꽃 (뒤로 휘날림)
  function swanFlames(c, sx, sy, t, fl) {
    const s = .55 + 1.05 * fl, sw = fl * .35;
    flame(c, sx + 12, sy - 6, -2.5 - sw * .5, 24 * s, 5 * s, t, 1); flame(c, sx + 16, sy - 14, -2.6 - sw * .5, 26 * s, 5.5 * s, t, 2); flame(c, sx + 18, sy - 22, -2.7 - sw * .4, 22 * s, 5 * s, t, 3); // 목덜미 갈기
    flame(c, sx - 13, sy, Math.PI - .2 - sw * .3, 32 * s, 6.5 * s, t, 4); flame(c, sx - 13, sy + 1, Math.PI + .28 + sw * .3, 28 * s, 6 * s, t, 5);                                                       // 꼬리
    flame(c, sx - 4, sy + 9, 2.35 - sw, 14 * s, 3.8 * s, t, 6); flame(c, sx + 8, sy + 9, 2.05 - sw, 13 * s, 3.6 * s, t, 7);                                                                                  // 발
  }

  // ---------- 태양 마차 + 빛의 백조 ----------
  function drawChariot(c, x, y, face, t, a = 1, glow = 0, fl = 0) {
    if (a <= 0) return;
    c.save(); c.translate(x, y); c.scale(face, 1); c.globalAlpha *= a;
    // 아래 빛 꼬리
    c.save(); c.globalCompositeOperation = 'lighter';
    const tg = c.createRadialGradient(-6, 24, 0, -6, 24, 70);
    tg.addColorStop(0, `rgba(255,214,90,${.45 + glow * .4})`); tg.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = tg; ell(c, -20, 26, 70, 22); c.fill();
    // 고삐 (빛)
    const sx = 92, sy = -16 + Math.sin(t * 5) * 4;
    c.strokeStyle = `rgba(255,236,170,${.7})`; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(38, -18); c.quadraticCurveTo(64, -4, sx - 12, sy + 2); c.stroke();
    // 빛의 백조
    const wf = Math.sin(t * 9);
    const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 40);
    sg.addColorStop(0, 'rgba(255,250,225,.95)'); sg.addColorStop(.5, 'rgba(255,220,120,.55)'); sg.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = sg; ell(c, sx, sy, 40, 26); c.fill();
    c.fillStyle = 'rgba(255,252,238,.95)';
    ell(c, sx, sy, 16, 9); c.fill();
    c.strokeStyle = 'rgba(255,252,238,.95)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx + 10, sy - 2); c.quadraticCurveTo(sx + 22, sy - 6, sx + 18, sy - 18); c.quadraticCurveTo(sx + 16, sy - 26, sx + 24, sy - 26); c.stroke();
    c.fillStyle = '#ffd65a'; c.beginPath(); c.moveTo(sx + 24, sy - 28); c.lineTo(sx + 31, sy - 25); c.lineTo(sx + 24, sy - 23); c.fill();
    // 날개 (퍼덕임)
    c.fillStyle = 'rgba(255,240,190,.8)';
    c.beginPath(); c.moveTo(sx - 4, sy - 4); c.quadraticCurveTo(sx - 18, sy - 30 - wf * 14, sx - 34, sy - 18 - wf * 18); c.quadraticCurveTo(sx - 18, sy - 12, sx + 4, sy - 2); c.fill();
    c.globalAlpha *= .6;
    c.beginPath(); c.moveTo(sx - 2, sy - 2); c.quadraticCurveTo(sx - 10, sy - 24 + wf * 10, sx - 26, sy - 12 + wf * 12); c.quadraticCurveTo(sx - 12, sy - 8, sx + 4, sy); c.fill();
    c.restore();
    swanFlames(c, sx, sy, t, fl);   // 백조 불꽃 (lighter 합성 밖: 밝은 하늘에서도 붉은 외곽이 보임)
    // 마차 몸체
    const g = c.createLinearGradient(0, -30, 0, 20); g.addColorStop(0, '#fff0b8'); g.addColorStop(.5, '#ffd65a'); g.addColorStop(1, '#c48d2a');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-38, -20); c.lineTo(-38, 8); c.quadraticCurveTo(-20, 22, 20, 16); c.quadraticCurveTo(46, 8, 42, -28);
    c.lineTo(32, -26); c.quadraticCurveTo(30, -2, 10, 0); c.lineTo(-28, 0); c.lineTo(-30, -20); c.closePath(); c.fill();
    c.strokeStyle = '#5b3a0c'; c.lineWidth = 3.4; c.stroke();   // 어두운 윤곽 (밝은 하늘에서도 보이게)
    c.strokeStyle = '#fff6d6'; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = 'rgba(160,110,30,.8)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-34, 6); c.quadraticCurveTo(0, 16, 36, 4); c.stroke();
    for (let i = 0; i < 4; i++) { ell(c, -24 + i * 15, 8, 2.2, 2.2); c.stroke(); }
    // 태양 바퀴
    c.save(); c.translate(-12, 16);
    c.strokeStyle = `rgba(255,214,90,${.26 + glow * .2})`; c.lineWidth = 7 + glow * 5; c.beginPath(); c.arc(0, 0, 14, 0, Math.PI * 2); c.stroke(); // 은은한 후광 (shadowBlur 대신 굵은 반투명 선)
    c.strokeStyle = '#ffe58a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 14, 0, Math.PI * 2); c.stroke();
    c.rotate(t * 4);
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(4, 0); c.lineTo(19, 0); c.stroke(); }
    c.fillStyle = '#fff6d6'; ell(c, 0, 0, 4, 4); c.fill();
    c.restore();
    if (glow > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= glow;
      const hull = () => { c.beginPath(); c.moveTo(-38, -20); c.lineTo(-38, 8); c.quadraticCurveTo(-20, 22, 20, 16); c.quadraticCurveTo(46, 8, 42, -28); c.stroke(); };
      c.strokeStyle = 'rgba(255,214,90,.35)'; c.lineWidth = 9; hull();   // 후광 (shadowBlur 대신 굵은 반투명 선)
      c.strokeStyle = '#fff2b0'; c.lineWidth = 3; hull();
      c.restore();
    }
    c.restore();
  }

  // ---------- 화살 그리기 ----------
  // 밝은 낮 하늘 · 어두운 밤하늘 어디서나 보이도록: 어두운 윤곽 + 밝은 코어 + 색 글로우 + 꼬리 궤적
  function drawArrow(c, b, o) {
    const a = Math.atan2(b.vy, b.vx), len = o.len || 20;
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round';
    // 꼬리 궤적
    const tg = c.createLinearGradient(-len - 56, 0, -len, 0); tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, o.trail);
    c.strokeStyle = tg; c.lineWidth = 8; c.beginPath(); c.moveTo(-len - 56, 0); c.lineTo(-len, 0); c.stroke();
    // 윤곽 → 코어
    c.strokeStyle = o.rim; c.lineWidth = 8; c.beginPath(); c.moveTo(-len, 0); c.lineTo(len * .6, 0); c.stroke();
    c.shadowColor = o.glow; c.shadowBlur = 14; c.strokeStyle = o.core; c.lineWidth = 3.8;
    c.beginPath(); c.moveTo(-len, 0); c.lineTo(len * .6, 0); c.stroke(); c.shadowBlur = 0;
    // 깃
    c.strokeStyle = o.rim; c.lineWidth = 5; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-len - 7, -6); c.moveTo(-len, 0); c.lineTo(-len - 7, 6); c.stroke();
    c.strokeStyle = o.core; c.lineWidth = 2; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-len - 7, -6); c.moveTo(-len, 0); c.lineTo(-len - 7, 6); c.stroke();
    // 촉 (큰 윤곽 + 흰 코어)
    c.fillStyle = o.rim; c.beginPath(); c.moveTo(len * .5, -8.5); c.lineTo(len + 9, 0); c.lineTo(len * .5, 8.5); c.closePath(); c.fill();
    c.fillStyle = o.head; c.beginPath(); c.moveTo(len * .55, -5); c.lineTo(len + 3, 0); c.lineTo(len * .55, 5); c.closePath(); c.fill();
    c.restore();
  }
  const SUN_ARROW = { len: 20, rim: '#5b1a05', core: '#ffe27a', glow: '#ff8a1f', trail: 'rgba(255,110,20,.6)', head: '#fff7d0' };
  const MOON_ARROW = { len: 15, rim: '#0a1448', core: '#f4f9ff', glow: '#6ea8ff', trail: 'rgba(110,170,255,.55)', head: '#ffffff' };
  const POISON_ARROW = { len: 21, rim: '#2a0a3a', core: '#c8ff5a', glow: '#7dff3a', trail: 'rgba(120,255,60,.5)', head: '#f2ffc8' };
  const drawSunArrow = (c, b) => drawArrow(c, b, SUN_ARROW);
  const drawMoonArrow = (c, b) => drawArrow(c, b, MOON_ARROW);
  const drawPoisonArrow = (c, b) => {
    // 피톤의 독: 뱀처럼 굽이치는 꼬리
    const a = Math.atan2(b.vy, b.vx);
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.lineCap = 'round';
    for (const [w, col] of [[7, '#2a0a3a'], [3.2, '#a6f23a']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let i = 0; i <= 14; i++) { const x = -26 - i * 5, y = Math.sin(i * .9 - b.t * 22) * (2 + i * .5); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
    c.restore();
    drawArrow(c, b, POISON_ARROW);
  };
  const drawLightArrow = (c, b) => {
    const a = Math.atan2(b.vy, b.vx);
    c.save(); c.translate(b.cx, b.cy); c.rotate(a); c.lineCap = 'round';
    const g0 = c.createLinearGradient(-150, 0, 24, 0); g0.addColorStop(0, 'rgba(91,26,5,0)'); g0.addColorStop(1, 'rgba(91,26,5,.9)');
    c.strokeStyle = g0; c.lineWidth = 19; c.beginPath(); c.moveTo(-150, 0); c.lineTo(18, 0); c.stroke();
    const g1 = c.createLinearGradient(-130, 0, 20, 0); g1.addColorStop(0, 'rgba(255,150,20,0)'); g1.addColorStop(1, 'rgba(255,176,40,1)');
    c.strokeStyle = g1; c.lineWidth = 12; c.beginPath(); c.moveTo(-130, 0); c.lineTo(18, 0); c.stroke();
    c.shadowColor = '#ff7a10'; c.shadowBlur = 22; c.strokeStyle = '#fffbe8'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-110, 0); c.lineTo(18, 0); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#5b1a05'; c.beginPath(); c.moveTo(8, -14); c.lineTo(42, 0); c.lineTo(8, 14); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(12, -8); c.lineTo(32, 0); c.lineTo(12, 8); c.closePath(); c.fill();
    c.restore();
  };

  // ---------- 태양 장판 ----------
  class SunZone extends Entity {
    constructor(x, groundY) { super(x - 90, groundY - 260, 180, 260); this.gx = x; this.gy = groundY; this.phase = 'tele'; this.tick = 0; this.z = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player;
      if (this.phase === 'tele' && this.t >= .85) { this.phase = 'on'; Audio2.tone(520, .5, 'triangle', .08, 1200); World.shake(3, .15); Particles.burst(this.gx, this.gy, 18, { color: '#ffe58a', glow: true, max: 260 }); }
      if (this.phase === 'on') {
        this.tick -= dt;
        if (p && overlap(this, p) && this.tick <= 0) { if (p.damage(1, { cx: this.gx, x: this.gx })) this.tick = .8; }
        if (Math.random() < .5) Particles.add({ x: this.gx + rand(-80, 80), y: this.gy - rand(0, 20), vy: -rand(80, 200), life: .7, size: 3, color: '#fff2b0', glow: true });
        if (this.t >= .85 + 3) this.phase = 'off';
      }
      if (this.phase === 'off' && this.t >= .85 + 3.35) this.dead = true;
    }
    draw(c) {
      const x = this.gx, y = this.gy;
      c.save();
      if (this.phase === 'tele') {
        const k = this.t / .85, pulse = .5 + .5 * Math.abs(Math.sin(this.t * 14));
        // 낙하 구역(180 폭) 예고: 어두운 + 밝은 이중 점선
        c.setLineDash([12, 9]);
        for (const [w, col] of [[5, 'rgba(91,26,5,.85)'], [2.2, `rgba(255,${190 + 40 * pulse},70,1)`]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath();
          c.moveTo(x - 90, y); c.lineTo(x - 90, y - 260); c.moveTo(x + 90, y); c.lineTo(x + 90, y - 260); c.stroke();
        }
        c.setLineDash([]);
        c.fillStyle = `rgba(255,120,20,${.12 + .16 * k})`; c.fillRect(x - 90, y - 260, 180, 260);
        c.fillStyle = `rgba(255,90,10,${.2 + .3 * k})`; ell(c, x, y, 90, 14); c.fill();
        c.strokeStyle = 'rgba(91,26,5,.95)'; c.lineWidth = 6; ell(c, x, y, 90 * Math.max(.15, k), 14 * Math.max(.15, k)); c.stroke();
        c.strokeStyle = `rgba(255,${210 + 40 * pulse},90,1)`; c.lineWidth = 2.6; ell(c, x, y, 90 * Math.max(.15, k), 14 * Math.max(.15, k)); c.stroke();
        c.strokeStyle = 'rgba(91,26,5,.7)'; c.lineWidth = 4; ell(c, x, y, 90, 14); c.stroke();
      } else {
        const fade = this.phase === 'off' ? clamp(1 - (this.t - 3.85) / .35, 0, 1) : Math.min(1, (this.t - .85) * 6);
        const g = c.createLinearGradient(0, y - 260, 0, y);
        g.addColorStop(0, 'rgba(255,170,40,0)'); g.addColorStop(.55, `rgba(255,140,20,${.3 * fade})`); g.addColorStop(1, `rgba(255,90,10,${.6 * fade})`);
        c.fillStyle = g; c.fillRect(x - 90, y - 260, 180, 260);
        // 기둥 테두리: 어두운 진홍 + 밝은 안쪽선
        for (const [w, col] of [[5, `rgba(91,26,5,${.9 * fade})`], [2, `rgba(255,236,150,${fade})`]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - 90, y - 260); c.lineTo(x - 90, y); c.moveTo(x + 90, y - 260); c.lineTo(x + 90, y); c.stroke();
        }
        c.strokeStyle = `rgba(255,246,200,${.7 * fade})`; c.lineWidth = 2.5;
        for (let i = 0; i < 5; i++) { const xx = x - 70 + i * 35 + Math.sin(this.t * 3 + i) * 6; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx + 8, y - 240); c.stroke(); }
        c.fillStyle = `rgba(255,80,10,${.55 * fade})`; ell(c, x, y, 100, 18); c.fill();
        c.strokeStyle = `rgba(91,26,5,${.95 * fade})`; c.lineWidth = 5; ell(c, x, y, 100, 18); c.stroke();
        c.fillStyle = `rgba(255,250,215,${.85 * fade})`; ell(c, x, y, 58, 9); c.fill();
      }
      c.restore();
    }
  }

  // ---------- 달빛 사슴 (페이즈 2 소환) ----------
  const DEER_SPEED = 1200;
  class MoonDeer extends Entity {
    constructor(dir, groundY, a, k = 1) {
      const sx = dir > 0 ? a.x0 - 20 : a.x1 - 76;
      super(sx, groundY - 74, 96, 74);
      this.dir = dir; this.gy = groundY; this.ar = a; this.phase = 'tele'; this.hitDone = false; this.z = 2; this.k = k; this.tele = Math.max(EN.floor, .85 / k);
      Audio2.tone(700, .8, 'sine', .06, 1400);
    }
    update(dt) {
      super.update(dt);
      if (this.phase === 'tele' && this.t >= this.tele) { this.phase = 'run'; Audio2.noise(.5, .2, 900, 'bandpass'); World.shake(3, .2); }
      if (this.phase === 'run') {
        this.x += this.dir * DEER_SPEED * this.k * dt;
        const p = World.player;
        if (!this.hitDone && p && overlap({ x: this.x + 8, y: this.y + 10, w: this.w - 16, h: this.h - 10 }, p)) { if (p.damage(2, this)) this.hitDone = true; }
        if (Math.random() < .8) Particles.add({ x: this.cx - this.dir * 40, y: this.y + rand(10, 70), vx: -this.dir * 60, life: .4, size: 3, color: '#cfe2ff', glow: true });
        if ((this.dir > 0 && this.x > this.ar.x1 + 60) || (this.dir < 0 && this.x + this.w < this.ar.x0 - 60)) this.dead = true;
      }
    }
    draw(c) {
      const run = this.phase === 'run';
      const a = run ? .9 : Math.min(.75, this.t / this.tele * .75);
      if (!run) {
        c.save(); c.setLineDash([12, 8]);
        for (const [w, col] of [[5, 'rgba(8,16,70,.7)'], [2.2, `rgba(225,238,255,${.55 + .4 * Math.abs(Math.sin(this.t * 12))})`]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(this.ar.x0, this.gy - 36); c.lineTo(this.ar.x1, this.gy - 36); c.stroke();
        }
        c.setLineDash([]); c.restore();
      }
      const leg = run ? Math.sin(this.t * 26) * 10 : 0;
      const shape = (fillA, lineW, col) => {
        c.fillStyle = fillA; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
        ell(c, -4, -44, 30, 14); c.fill();                  // 몸
        c.beginPath(); c.moveTo(18, -50); c.lineTo(30, -70); c.lineTo(38, -68); c.lineTo(30, -46); c.fill(); // 목
        ell(c, 38, -72, 9, 6); c.fill();                    // 머리
        c.lineWidth = lineW; c.beginPath();                 // 다리
        c.moveTo(-24, -36); c.lineTo(-28 + leg, -2); c.moveTo(-14, -36); c.lineTo(-10 - leg, -2);
        c.moveTo(10, -36); c.lineTo(14 + leg, -2); c.moveTo(18, -38); c.lineTo(22 - leg, -2); c.stroke();
        c.lineWidth = lineW * .8;                           // 뿔
        c.beginPath(); c.moveTo(36, -78); c.lineTo(30, -96); c.lineTo(22, -104); c.moveTo(31, -92); c.lineTo(40, -102);
        c.moveTo(40, -78); c.lineTo(46, -94); c.lineTo(54, -100); c.moveTo(45, -90); c.lineTo(38, -100); c.stroke();
      };
      c.save(); c.translate(this.cx, this.gy); c.scale(this.dir, 1); c.globalAlpha = a;
      shape('rgba(8,18,80,.85)', 7, 'rgba(8,18,80,.9)');      // 어두운 윤곽 (낮 하늘에서도 보이게)
      c.globalCompositeOperation = 'lighter'; c.shadowColor = '#9fc3ff'; c.shadowBlur = 18;
      shape('rgba(190,215,255,.7)', 3, '#e8f1ff');
      c.restore();
    }
  }

  const gy0 = () => (World.lv && World.lv.ground) || 600;

  // ---------- 피톤의 독화살: 땅에 꽂히면 독기 장판을 남긴다 ----------
  class PythonArrow extends Entity {
    constructor(x, y, vx, vy) { super(x - 8, y - 8, 16, 16); this.vx = vx; this.vy = vy; this.z = 3; }
    update(dt) {
      super.update(dt); this.x += this.vx * dt; this.y += this.vy * dt;
      const p = World.player, a = World.lv.arena || { x0: 60, x1: World.lv.w - 60 };
      if (p && overlap(this, p)) { if (p.damage(1, this)) { this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#a6f23a', glow: true, max: 220 }); return; } }
      if (this.y + this.h >= gy0() - 4) { this.dead = true; World.add(new PoisonPatch(clamp(this.cx, a.x0 + 50, a.x1 - 50))); Audio2.noise(.25, .18, 700, 'lowpass'); return; }
      if (this.x < a.x0 - 120 || this.x > a.x1 + 120 || this.y < -200 || this.t > 4) this.dead = true;
    }
    draw(c) { drawPoisonArrow(c, this); }
  }
  class PoisonPatch extends Entity {
    constructor(x) { const g = gy0(); super(x - 75, g - 50, 150, 50); this.gx = x; this.gyy = g; this.tick = 0; this.z = 0; }
    update(dt) {
      super.update(dt);
      const p = World.player, on = this.t >= .5 && this.t < 4.5;
      if (on) {
        this.tick -= dt;
        if (p && overlap(this, p) && this.tick <= 0) { if (p.damage(1, { cx: this.gx, x: this.gx })) this.tick = .8; }
        if (Math.random() < .35) Particles.add({ x: this.gx + rand(-60, 60), y: this.gyy - rand(0, 14), vy: -rand(30, 90), life: .7, size: 3, color: Math.random() < .5 ? '#a6f23a' : '#3fd66a', glow: true });
      }
      if (this.t > 4.9) this.dead = true;
    }
    draw(c) {
      const x = this.gx, y = this.gyy, t = this.t;
      const a = t < .5 ? t / .5 * .55 : t > 4.5 ? Math.max(0, 1 - (t - 4.5) / .4) : 1, on = t >= .5;
      if (a <= 0) return;
      c.save(); c.globalAlpha = a; c.lineJoin = 'round'; c.lineCap = 'round';
      const g = c.createLinearGradient(0, y - 50, 0, y); g.addColorStop(0, 'rgba(90,220,60,0)'); g.addColorStop(1, on ? 'rgba(60,190,40,.55)' : 'rgba(60,190,40,.25)');
      c.fillStyle = g; c.fillRect(x - 75, y - 50, 150, 50);
      // 가장자리가 출렁이는 웅덩이: 짙은 초록 외곽 → 초록 → 연두 3톤
      const blob = (rx, ry, dy, ph) => { c.beginPath(); for (let i = 0; i <= 28; i++) { const an = i / 28 * Math.PI * 2, k = 1 + .07 * Math.sin(an * 5 + t * 3 + ph) + .05 * Math.sin(an * 3 - t * 2), px = x + Math.cos(an) * rx * k, py = y + dy + Math.sin(an) * ry * k; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); };
      blob(79, 12, 0, 0); c.fillStyle = '#1f8a2c'; c.fill(); c.strokeStyle = '#0b3317'; c.lineWidth = 4; c.stroke();
      blob(64, 8, -1.5, 2); c.fillStyle = '#46c22f'; c.fill();
      blob(36, 4.5, -3, 4); c.fillStyle = '#a6f23a'; c.fill();
      // 부글거리는 거품: 부풀었다가 터진다
      for (let i = 0; i < 7; i++) {
        const k = (t * (.9 + hr(i + 2) * .6) + hr(i + 8)) % 1, bx = x - 60 + hr(i + 4) * 120, r = 2.5 + 5.5 * hr(i + 12) * Math.min(1, k / .8), by = y - 3 - r * .6 - k * 5;
        if (k < .8) { c.fillStyle = '#7ee63a'; ell(c, bx, by, r, r); c.fill(); c.strokeStyle = '#0b3317'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#eaffc2'; ell(c, bx - r * .3, by - r * .35, r * .28, r * .28); c.fill(); }
        else { c.strokeStyle = '#d7ff8a'; c.lineWidth = 1.6; const q = (k - .8) / .2; for (let j = 0; j < 5; j++) { const an = -Math.PI * (j + .5) / 5; c.beginPath(); c.moveTo(bx + Math.cos(an) * (r + q * 3), by + Math.sin(an) * (r + q * 3)); c.lineTo(bx + Math.cos(an) * (r + 3 + q * 6), by + Math.sin(an) * (r + 3 + q * 6)); c.stroke(); } }
      }
      // 피어오르는 독기
      if (on) for (let i = 0; i < 4; i++) { const k = (t * .55 + i * .27) % 1, vx = x - 48 + i * 32; c.strokeStyle = `rgba(110,230,70,${.65 * (1 - k)})`; c.lineWidth = 4; c.beginPath(); for (let j = 0; j <= 6; j++) { const px = vx + Math.sin(j * 1.3 + t * 3 + i) * 4, py = y - 12 - k * 24 - j * 3.5; j ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
      c.restore();
    }
  }

  // ---------- 아폴론의 리라: 음표 파동 ----------
  // 낮은 줄(바닥 - low)은 위로만 출렁여 엎드린 프로메(키 34) 위를 지나간다
  // 화음(두 번에 한 번): 같은 높이로 곧게 오는 음표 3개. 앞에서 [22, win] px 안에 왔을 때 A → 되받음 / [win, early] 에서 누르면 박자를 놓친다. 3번 모두 성공하면 음파가 되돌아가 dmg 피해 + stun 초 휘청
  const LY = { speed: 340, low: 48, beat: [.6, .9, 1.2], chordBeat: [.6, 1.05, 1.5], win: 110, early: 220, dmg: 6, stun: 2.6, room: 380, wave: 1100 };
  class LyreNote extends Entity {
    constructor(x, y0, lane, dir, chord) { super(x - 12, y0 - 12, 24, 24); this.x0 = x; this.y0 = y0; this.lane = lane; this.dir = dir; this.chord = !!chord; this.low = lane >= gy0() - LY.low - 1; this.z = 3; this.cx0 = x; }
    update(dt) {
      super.update(dt);
      this.cx0 += this.dir * LY.speed * dt;
      const k = clamp(this.t / .5, 0, 1), sw = this.chord ? 0 : Math.sin(this.t * 8), ey = lerp(this.y0, this.lane, easeOut(k)) + (this.low ? -Math.abs(sw) : sw) * 30 * k;
      this.x = this.cx0 - 12; this.y = ey - 12;
      const p = World.player, a = World.lv.arena || { x0: 60, x1: World.lv.w - 60 };
      if (p && !this.hitDone && overlap({ x: this.cx - 10, y: this.cy - 10, w: 20, h: 20 }, p)) { if (p.damage(1, this)) { this.hitDone = true; this.dead = true; Particles.burst(this.cx, this.cy, 8, { color: '#ffd65a', glow: true, max: 240 }); } }
      if (this.cx < a.x0 - 60 || this.cx > a.x1 + 60 || this.t > 6) { this.dead = true; this.gone = true; }
    }
    draw(c) {
      const x = this.cx, y = this.cy;
      c.save(); c.translate(x, y); c.scale(this.dir, 1);
      // 음파 (어두운 + 밝은 호)
      for (let i = 0; i < 3; i++) for (const [w, col] of [[4.5, 'rgba(91,26,5,.8)'], [1.8, `rgba(255,230,130,${.9 - i * .25})`]]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(-4, 0, 16 + i * 8, -.7, .7); c.stroke();
      }
      // ♪ : 머리 + 줄기 + 꼬리 (윤곽 → 금색)
      for (const [grow, fillc] of [[2.5, '#5b1a05'], [0, '#ffd65a']]) {
        c.fillStyle = fillc; c.strokeStyle = fillc;
        ell(c, -5, 7, 7 + grow, 5 + grow); c.fill();
        c.lineWidth = 3 + grow * 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(1, 6); c.lineTo(1, -14); c.quadraticCurveTo(10, -12, 10, -4); c.stroke();
      }
      c.restore();
      if (this.chord) { c.strokeStyle = '#7ff6ff'; c.lineWidth = 2.5; ell(c, x, y, 17, 17); c.stroke(); }
    }
  }
  // 되돌아가는 화음 음파: 로나스를 따라가 맞는다
  class ChordWave extends Entity {
    constructor(boss, x, y) { super(x - 24, y - 24, 48, 48); this.boss = boss; this.ally = true; this.z = 4; this.an = 0; }
    update(dt) {
      super.update(dt);
      const b = this.boss, tx = b.px, ty = b.fy - 30, dx = tx - this.cx, dy = ty - this.cy, d = Math.hypot(dx, dy), v = LY.wave * dt;
      this.an = Math.atan2(dy, dx);
      if (d <= v + 10 || this.t > 2) { this.dead = true; b.chordHit(this); return; }
      this.x += dx / d * v; this.y += dy / d * v;
      Particles.add({ x: this.cx, y: this.cy + rand(-12, 12), life: .3, size: 4, color: '#7ff6ff', glow: true });
    }
    draw(c) {
      c.save(); c.translate(this.cx, this.cy); c.rotate(this.an); c.lineCap = 'round';
      for (let i = 0; i < 3; i++) for (const [w, col] of [[8, '#0d2a4a'], [3.5, '#bdfcff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(-i * 16, 0, 28 - i * 4, -.9, .9); c.stroke(); }
      c.restore();
    }
  }

  // ---------- 태양 섬광: 세로 안전 기둥(폭 HZ.w) 하나만 남기고 화면 전체가 번쩍인다 ----------
  // 예고 HZ.tele 초 → 섬광 HZ.on 초. 프로메의 중심이 기둥 안이면 안전. 기둥은 프로메에게서 near~far px 떨어진 곳에 생긴다(걷기 300px/s 로 도달 가능)
  const HZ = { w: 40, tele: 1.4, on: .45, dmg: 1, near: 130, far: 300 };
  class SunFlash extends Entity {
    constructor(sx, gy) { super(sx - HZ.w / 2, -240, HZ.w, gy + 240); this.sx = sx; this.gy = gy; this.hit = false; this.z = 6; }
    update(dt) {
      super.update(dt);
      const p = World.player;
      if (p && !this.hit && Math.abs(p.cx - this.sx) > HZ.w / 2 && p.damage(HZ.dmg, { cx: p.cx, x: p.cx })) { this.hit = true; Particles.burst(p.cx, p.cy, 10, { color: '#ffd65a', glow: true, max: 220 }); }
      if (this.t >= HZ.on) this.dead = true;
    }
    draw(c) {
      const x0 = (World.cam ? World.cam.x : 0) - 30, x1 = x0 + W + 60, l = this.sx - HZ.w / 2, r = this.sx + HZ.w / 2, fade = 1 - clamp((this.t - HZ.on * .6) / (HZ.on * .4), 0, 1), y = -240, h = this.gy + 240;
      c.save(); c.globalAlpha = fade;
      c.fillStyle = 'rgba(255,170,40,.68)'; c.fillRect(x0, y, l - x0, h); c.fillRect(r, y, x1 - r, h);
      c.fillStyle = 'rgba(255,250,215,.75)';
      for (let x = Math.floor(x0 / 64) * 64; x < x1; x += 64) { const w = 14 + 10 * Math.abs(Math.sin(x * .13 + this.t * 24)); if (x + w < l || x > r) c.fillRect(x, y, w, h); }
      c.fillStyle = '#fffbe8'; c.fillRect(l - 6, y, 6, h); c.fillRect(r, y, 6, h);
      c.fillStyle = '#5b1a05'; c.fillRect(l - 9, y, 3, h); c.fillRect(r + 6, y, 3, h);
      c.restore();
    }
  }
  // 예고: 기둥 밖은 붉은 줄무늬, 기둥은 초록. 양옆에서 흰 선이 좁혀 와 기둥에 닿는 순간 번쩍인다. 면과 선만
  function drawFlashTele(c, gy, k, sx, t, pl) {
    const x0 = (World.cam ? World.cam.x : 0) - 30, x1 = x0 + W + 60, l = sx - HZ.w / 2, r = sx + HZ.w / 2, y = -240, h = gy + 240, pulse = .5 + .5 * Math.sin(t * 14);
    c.save();
    c.fillStyle = `rgba(255,60,50,${.08 + .16 * k})`; c.fillRect(x0, y, l - x0, h); c.fillRect(r, y, x1 - r, h);
    c.save(); c.beginPath(); c.rect(x0, y, l - x0, h); c.rect(r, y, x1 - r, h); c.clip();
    c.strokeStyle = `rgba(255,110,60,${.18 + .3 * k})`; c.lineWidth = 7; c.beginPath();
    for (let x = x0 - h; x < x1; x += 34) { c.moveTo(x, gy); c.lineTo(x + h, y); }
    c.stroke(); c.restore();
    c.fillStyle = `rgba(90,235,140,${.34 + .16 * pulse})`; c.fillRect(l, y, HZ.w, h);
    c.fillStyle = '#d7ffe4'; c.fillRect(l - 2, y, 3, h); c.fillRect(r - 1, y, 3, h);
    const gap = (1 - k) * 520;
    c.fillStyle = `rgba(255,246,208,${.4 + .55 * k})`; c.fillRect(l - gap - 4, y, 4, h); c.fillRect(r + gap, y, 4, h);
    c.fillStyle = '#c8ffd9'; c.strokeStyle = 'rgba(10,25,20,.9)'; c.lineWidth = 3; c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const ay = gy - 150 + i * 26 + (t * 40) % 26; c.beginPath(); c.moveTo(sx - 13, ay); c.lineTo(sx + 13, ay); c.lineTo(sx, ay + 15); c.closePath(); c.stroke(); c.fill(); }
    if (pl) {
      const d = sx - pl.cx, msg = Math.abs(d) <= HZ.w / 2 ? '여기서 대기!' : d > 0 ? '초록 기둥으로 ▶' : '◀ 초록 기둥으로';
      c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeText(msg, pl.cx, pl.y - 18); c.fillText(msg, pl.cx, pl.y - 18);
    }
    c.restore();
  }

  // ---------- 달 사냥꾼의 표적 (2페이즈): 달빛 표적이 따라오다 멈추면 그 자리에 은빛 거대 화살이 꽂힌다. n 발 연속 ----------
  // 아르테미스는 시전 내내 제자리. 표적이 멈출 때 아르테미스를 범위에 넣고 빠져나오면 자기 화살에 맞는다(self 피해 + stun 초 주저앉음)
  const MK = { n: 3, cast: .7, follow: [1.2, .8, .8], lock: .55, on: .25, r: 70, dmg: 1, chase: 640, self: 6, stun: 2.6 };
  class MoonMark extends Entity {
    constructor(boss, x, gy) { super(x - MK.r, -240, MK.r * 2, gy + 240); this.boss = boss; this.gx = x; this.gy = gy; this.i = 0; this.phase = 'follow'; this.pt = 0; this.z = 6; this.hit = false; this.selfHit = false; }
    update(dt) {
      super.update(dt);
      const p = World.player, a = this.boss.arena, k = this.boss.enrK ? this.boss.enrK() : 1;
      this.pt += dt * (this.phase === 'lock' ? Math.min(k, MK.lock / EN.floor) : k);
      if (this.phase === 'follow') {
        const q = World.aim();
        if (q) this.gx = clamp(this.gx + clamp(q.cx - this.gx, -MK.chase * k * dt, MK.chase * k * dt), a.x0 + 20, a.x1 - 20);
        this.x = this.gx - MK.r;
        if (this.pt >= MK.follow[this.i]) { this.phase = 'lock'; this.pt = 0; Audio2.tone(1200, .25, 'square', .05, 0); }
      } else if (this.phase === 'lock') {
        if (this.pt >= MK.lock) {
          this.phase = 'strike'; this.pt = 0; this.hit = false; sfx('boom'); World.shake(6, .2); Audio2.tone(1700, .3, 'triangle', .08, 300);
          Particles.burst(this.gx, this.gy - 6, 18, { color: '#cfe2ff', glow: true, max: 320 });
          if (!this.boss.down && overlap(this, this.boss)) { this.selfHit = true; this.boss.moonSelfHit(this); }
        }
      } else {
        if (!this.selfHit && p && !this.hit && overlap(this, p) && p.damage(MK.dmg, { cx: this.gx, x: this.gx })) this.hit = true;
        if (this.pt >= MK.on) { this.i++; this.pt = 0; if (this.i >= MK.n || this.selfHit) this.dead = true; else this.phase = 'follow'; }
      }
    }
    draw(c) {
      const x = this.gx, y = this.gy, R = MK.r, t = this.t;
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      if (this.phase === 'strike') {
        const k = clamp(this.pt / MK.on, 0, 1); c.globalAlpha = 1 - .6 * k;
        c.fillStyle = 'rgba(110,168,255,.55)'; c.fillRect(x - R, -240, R * 2, y + 240);
        c.fillStyle = 'rgba(244,249,255,.8)'; c.fillRect(x - R * .4, -240, R * .8, y + 240);
        c.strokeStyle = '#0d1a4a'; c.lineWidth = 13; c.beginPath(); c.moveTo(x, y - 190); c.lineTo(x, y - 24); c.stroke();
        c.strokeStyle = '#eaf2ff'; c.lineWidth = 6; c.stroke();
        c.fillStyle = '#eaf2ff'; c.strokeStyle = '#0d1a4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 19, y - 34); c.lineTo(x, y); c.lineTo(x + 19, y - 34); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = '#eaf2ff'; c.lineWidth = 4; ell(c, x, y - 3, R * (.6 + .6 * k), 12); c.stroke();
      } else {
        const lock = this.phase === 'lock', k = lock ? clamp(this.pt / MK.lock, 0, 1) : 0, col = lock ? '#ff8a9a' : '#dfe9ff';
        c.fillStyle = lock ? `rgba(255,70,100,${.14 + .18 * k})` : 'rgba(150,185,255,.14)'; c.fillRect(x - R, -240, R * 2, y + 240);
        c.setLineDash(lock ? [] : [12, 9]);
        for (const [w, cl] of [[5, 'rgba(8,16,70,.85)'], [2.2, col]]) { c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(x - R, -240); c.lineTo(x - R, y); c.moveTo(x + R, -240); c.lineTo(x + R, y); c.stroke(); ell(c, x, y - 3, R, 13); c.stroke(); }
        c.setLineDash([]);
        const my = y - 190; c.save(); c.translate(x, my); c.rotate(t * (lock ? 6 : 1.5));
        for (const [w, cl] of [[6, '#0d1a4a'], [2.4, col]]) { c.strokeStyle = cl; c.lineWidth = w; const rr = lock ? 24 - 8 * k : 24; ell(c, 0, 0, rr, rr); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; c.moveTo(Math.cos(an) * (rr - 8), Math.sin(an) * (rr - 8)); c.lineTo(Math.cos(an) * (rr + 8), Math.sin(an) * (rr + 8)); } c.stroke(); }
        c.restore();
        c.save(); c.translate(x, my); crescentPath(c, 9); c.fillStyle = '#eaf2ff'; c.fill(); c.restore();
        const b = this.boss, trap = !b.down && overlap(this, b);
        c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,16,50,.9)';
        if (lock) { c.strokeText('벗어나!', x, my - 36); c.fillStyle = '#ffd0d8'; c.fillText('벗어나!', x, my - 36); }
        if (trap) {
          c.strokeStyle = '#ffe27a'; c.lineWidth = 3; ell(c, b.cx, b.cy, 34 + 3 * Math.sin(t * 12), 50); c.stroke();
          c.lineWidth = 4; c.strokeStyle = 'rgba(8,16,50,.9)'; c.strokeText('자기 화살에!', b.cx, b.y - 34); c.fillStyle = '#ffe27a'; c.fillText('자기 화살에!', b.cx, b.y - 34);
        }
      }
      c.restore();
    }
  }

  // ---------- 월식 장판 (2페이즈): 바닥 일부 구간이 어두워진다. 피해는 없고, 그 안에서는 느려지고 · 점프가 낮아지고 · 활공이 막힌다 ----------
  // 예고(tele): 어두워질 구간을 점선으로 표시 + 밝은 구간(안전)을 초록 선으로 표시. 켜지면(on) 구간 안 프로메에게만 효과(Player.update 래퍼). 로나스 · 초승달 공격은 그대로 이어진다.
  class EclipseVeil extends Entity {
    constructor(bands, gy, arena, tele) {
      super(arena.x0, gy - 340, arena.x1 - arena.x0, 340);
      this.bands = bands; this.gy = gy; this.ar = arena; this.tele = tele; this.phase = 'tele'; this.z = 0; this.said = false;
      this.lits = []; let x = arena.x0;
      for (const b of bands.slice().sort((u, v) => u.x0 - v.x0)) { if (b.x0 - x > 1) this.lits.push({ x0: x, x1: b.x0 }); x = Math.max(x, b.x1); }
      if (arena.x1 - x > 1) this.lits.push({ x0: x, x1: arena.x1 });
    }
    holds(x) { return this.phase === 'on' && this.bands.some(b => x > b.x0 && x < b.x1); }
    update(dt) {
      super.update(dt); const t = this.t, T = this.tele;
      if (this.phase === 'tele' && t >= T) { this.phase = 'on'; Audio2.tone(150, 1, 'sine', .08, 70); World.shake(2, .2); }
      else if (this.phase === 'on' && t >= T + EC.on) this.phase = 'fade';
      else if (this.phase === 'fade' && t >= T + EC.on + EC.fade) this.dead = true;
      if (this.phase === 'on' && Math.random() < dt * 14) { const b = this.bands[Math.floor(Math.random() * this.bands.length)]; Particles.add({ x: rand(b.x0, b.x1), y: this.gy - rand(0, 200), vy: rand(10, 40), life: 1, size: 3, color: '#a9c2ec', glow: true }); }
    }
    draw(c) {
      const gy = this.gy, t = this.t, T = this.tele, tele = this.phase === 'tele', k = tele ? clamp(t / T, 0, 1) : 1, fade = this.phase === 'fade' ? 1 - clamp((t - T - EC.on) / EC.fade, 0, 1) : 1, pulse = .5 + .5 * Math.abs(Math.sin(t * 8));
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      for (const b of this.bands) {
        const w = b.x1 - b.x0, a = tele ? .08 + .14 * k : .8 * fade;
        const g = c.createLinearGradient(0, gy - 320, 0, gy); g.addColorStop(0, 'rgba(2,3,16,0)'); g.addColorStop(.35, `rgba(2,3,16,${a * .85})`); g.addColorStop(1, `rgba(2,3,16,${a})`);
        c.fillStyle = g; c.fillRect(b.x0, gy - 320, w, 320);
        c.fillStyle = `rgba(2,3,16,${tele ? .15 + .3 * k : .8 * fade})`; c.fillRect(b.x0, gy - 4, w, 150);
        if (!tele) { c.fillStyle = `rgba(169,194,236,${.5 * fade})`; for (let x = b.x0 + 40; x < b.x1 - 20; x += 90) { c.save(); c.translate(x, gy + 22); c.scale(.45, .45); crescentPath(c, 12); c.fill(); c.restore(); } }
        c.setLineDash(tele ? [14, 10] : []);
        for (const [lw, col] of [[tele ? 5 : 6, 'rgba(8,12,50,.9)'], [tele ? 2.2 : 2.6, tele ? `rgba(190,210,255,${.6 + .35 * pulse})` : `rgba(169,194,236,${fade})`]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(b.x0, gy - 320); c.lineTo(b.x0, gy + 4); c.moveTo(b.x1, gy - 320); c.lineTo(b.x1, gy + 4); c.moveTo(b.x0, gy + 2); c.lineTo(b.x1, gy + 2); c.stroke(); }
        c.setLineDash([]);
        c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,50,.9)'; c.fillStyle = tele ? '#dfe9ff' : `rgba(223,233,255,${fade})`;
        const lab = tele ? '월식 (곧 어두워짐)' : '월식: 느림 · 낮은 점프 · 활공 불가', ly = gy - 214 - (Math.sin(t * 6) > 0 && tele ? 2 : 0);
        c.strokeText(lab, (b.x0 + b.x1) / 2, ly); c.fillText(lab, (b.x0 + b.x1) / 2, ly);
      }
      if (tele) {
        const best = this.lits.reduce((u, v) => (!u || v.x1 - v.x0 > u.x1 - u.x0 ? v : u), null);
        for (const l of this.lits) {
          c.fillStyle = `rgba(90,235,140,${.2 + .12 * pulse})`; c.fillRect(l.x0, gy - 34, l.x1 - l.x0, 34);
          c.fillStyle = 'rgba(190,255,210,.95)'; c.fillRect(l.x0, gy - 2, l.x1 - l.x0, 3);
        }
        if (best) { const lx = (best.x0 + best.x1) / 2; c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,25,20,.85)'; c.strokeText('밝은 곳으로!', lx, gy - 46); c.fillStyle = '#c8ffd9'; c.fillText('밝은 곳으로!', lx, gy - 46); }
      }
      c.restore();
    }
  }

  // ---------- 원뿔 화살 예고: 활에서 부채꼴(사거리 = 탄속 * 수명). k = 진행(0~1) ----------
  function drawConeTele(c, b, ang, k, t, col, label) {
    const R = CN.speed * CN.life + 6, pulse = .5 + .5 * Math.sin(t * 14);
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(b.x, b.y); c.arc(b.x, b.y, R, ang - CN.half, ang + CN.half); c.closePath();
    c.fillStyle = `rgba(${col},${.08 + .16 * k})`; c.fill();
    c.setLineDash([12, 9]);
    for (const [w, cl] of [[5, 'rgba(60,20,10,.8)'], [2.2, `rgba(${col},${.7 + .3 * pulse})`]]) { c.strokeStyle = cl; c.lineWidth = w; c.stroke(); }
    c.setLineDash([]);
    if (label) {
      const lx = b.x + Math.cos(ang) * R * .62, ly = b.y + Math.sin(ang) * R * .62 - 64;
      c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(40,12,6,.9)'; c.strokeText(label, lx, ly); c.fillStyle = '#ffd6c8'; c.fillText(label, lx, ly);
    }
    c.restore();
  }
  // 교차 사격 예고: 달 + 달빛 줄(달에서 바닥까지 점선 + 맞히는 폭 띠). 고정되면(마지막 lock 초) 실선
  function drawXfLanes(c, xf, k, locked, t) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    const ma = clamp(k * 3, 0, 1), pulse = .5 + .5 * Math.sin(t * 14);
    c.globalAlpha = ma; drawMoon(c, xf.mx, xf.my, 24, -.5 + t * .6, clamp((k - .6) / .4, 0, 1), t); c.globalAlpha = 1;
    for (const L of xf.lanes) {
      const dx = L.x - xf.mx, dy = xf.gy - 31 - xf.my, gx = L.x + dx / dy * 31;
      c.beginPath(); c.moveTo(xf.mx, xf.my); c.lineTo(gx, xf.gy);
      c.setLineDash(locked ? [] : [10, 8]);
      for (const [w, cl] of [[locked ? 7 : 5, 'rgba(8,16,70,.85)'], [locked ? 3.2 : 2.2, `rgba(127,208,255,${locked ? 1 : .6 + .3 * pulse})`]]) { c.strokeStyle = cl; c.lineWidth = w; c.stroke(); }
      c.setLineDash([]);
      c.fillStyle = `rgba(110,190,255,${.16 + .16 * k})`; c.fillRect(L.x - XF.laneHw, xf.gy - 14, XF.laneHw * 2, 14);
      for (const [w, cl] of [[5, 'rgba(8,16,70,.85)'], [2, '#7fd0ff']]) { c.strokeStyle = cl; c.lineWidth = w; c.strokeRect(L.x - XF.laneHw, xf.gy - 14, XF.laneHw * 2, 14); }
      c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,16,70,.9)'; c.strokeText('위에서 달빛', L.x, xf.gy - 26); c.fillStyle = '#cfeaff'; c.fillText('위에서 달빛', L.x, xf.gy - 26);
    }
    c.restore();
  }

  // ---------- 신탁(Delphi) 문양: 다음 공격을 알려준다 ----------
  function drawOracle(c, x, y, kind, k, t) {
    const r = 24 * (.7 + .3 * easeOut(clamp(k * 2, 0, 1)));
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(40,14,4,.78)'; ell(c, 0, 0, r + 3, r + 3); c.fill();
    c.strokeStyle = '#5b1a05'; c.lineWidth = 5; ell(c, 0, 0, r, r); c.stroke();
    c.strokeStyle = `rgba(255,${210 + 30 * Math.sin(t * 20)},90,1)`; c.lineWidth = 2.4; ell(c, 0, 0, r, r); c.stroke();
    c.setLineDash([3, 5]); c.lineDashOffset = -t * 30; c.lineWidth = 1.4; ell(c, 0, 0, r - 5, r - 5); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#ffe27a'; c.fillStyle = '#ffe27a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
    if (kind === 'arrow') { c.beginPath(); c.moveTo(-12, 8); c.lineTo(12, -8); c.stroke(); c.beginPath(); c.moveTo(12, -8); c.lineTo(5, -8); c.moveTo(12, -8); c.lineTo(12, -1); c.stroke(); c.beginPath(); c.arc(-3, 3, 12, -2.3, -.2); c.stroke(); }
    else if (kind === 'light') { c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke(); c.beginPath(); c.moveTo(8, -6); c.lineTo(15, 0); c.lineTo(8, 6); c.stroke(); ell(c, -8, 0, 4, 4); c.fill(); }
    else if (kind === 'sun') { ell(c, 0, 0, 5, 5); c.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke(); } }
    else if (kind === 'swoop') { ell(c, 0, 0, 9, 9); c.stroke(); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + t * 3; c.beginPath(); c.moveTo(Math.cos(a) * 2, Math.sin(a) * 2); c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); c.stroke(); } c.beginPath(); c.moveTo(-15, 11); c.lineTo(15, 11); c.stroke(); }
    else if (kind === 'python') { c.strokeStyle = '#b8f24a'; c.beginPath(); for (let i = 0; i <= 12; i++) { const px = -12 + i * 2, py = Math.sin(i * .9) * 7; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); ell(c, 12, Math.sin(12 * .9) * 7, 2.6, 2.6); c.fill(); }
    else if (kind === 'lyre') { c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(-14, 4, -4, 12); c.moveTo(8, -10); c.quadraticCurveTo(14, 4, 4, 12); c.moveTo(-8, -10); c.lineTo(8, -10); c.stroke(); c.lineWidth = 1.2; for (const sx of [-4, 0, 4]) { c.beginPath(); c.moveTo(sx, -10); c.lineTo(sx * .6, 11); c.stroke(); } }
    c.restore();
  }

  // ---------- 분노 돌진 예고: 돌진 높이 띠 (프로메 발밑 기준). 낮음 = 점프 · 높음 = 엎드리기, 둘 다 대시(무적)로 통과 ----------
  // 면과 선으로만 그린다 (그림자 · 블러 없음). 판정 상자 = 이 띠 그대로.
  function drawRageTele(c, ar, lane, k, locked, dir, t, pl) {
    const { top, bot, base, type } = lane, W2 = ar.x1 - ar.x0, pulse = .5 + .5 * Math.sin(t * 14);
    c.save();
    c.fillStyle = `rgba(255,60,40,${.1 + .14 * k})`; c.fillRect(ar.x0, top, W2, bot - top);
    c.save(); c.beginPath(); c.rect(ar.x0, top, W2, bot - top); c.clip();
    c.strokeStyle = `rgba(255,120,60,${.25 + .35 * k})`; c.lineWidth = 6; c.beginPath();
    for (let x = ar.x0 - 80; x < ar.x1; x += 26) { c.moveTo(x, bot); c.lineTo(x + (bot - top), top); }
    c.stroke(); c.restore();
    // 안전한 곳: 높음 → 띠 아래 틈(초록) / 낮음 → 띠 위(초록 선)
    c.fillStyle = `rgba(90,235,140,${.24 + .12 * pulse})`;
    if (type === 'high') c.fillRect(ar.x0, bot, W2, base - bot); else c.fillRect(ar.x0, top - 34, W2, 34);
    c.fillStyle = 'rgba(190,255,210,.95)'; c.fillRect(ar.x0, type === 'high' ? bot : top - 1.5, W2, 3);
    // 띠 테두리: 어두운 + 밝은 이중선 (고정되면 실선)
    c.setLineDash(locked ? [] : [14, 10]);
    for (const [w, col] of [[locked ? 7 : 5, 'rgba(91,26,5,.9)'], [locked ? 3 : 2, locked ? '#fff2c0' : `rgba(255,${190 + 40 * pulse},70,1)`]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(ar.x0, top); c.lineTo(ar.x1, top); c.moveTo(ar.x0, bot); c.lineTo(ar.x1, bot); c.stroke();
    }
    c.setLineDash([]);
    c.fillStyle = `rgba(255,240,170,${.45 + .4 * k})`; // 진행 방향 화살표
    const my = (top + bot) / 2;
    for (let i = 1; i <= 5; i++) { const ax = lerp(ar.x0, ar.x1, dir > 0 ? i / 6 : 1 - i / 6); c.beginPath(); c.moveTo(ax + dir * 16, my); c.lineTo(ax - dir * 8, my - 13); c.lineTo(ax - dir * 8, my + 13); c.closePath(); c.fill(); }
    if (pl) {
      const msg = type === 'high' ? '엎드려!(↓)' : '점프!', tx = clamp(pl.cx, ar.x0 + 60, ar.x1 - 60), ty = (type === 'high' ? top : top - 40) - 10 - (Math.sin(t * 10) > 0 ? 2 : 0);
      c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,25,20,.85)';
      c.strokeText(msg, tx, ty); c.fillStyle = '#c8ffd9'; c.fillText(msg, tx, ty);
    }
    c.restore();
  }

  // ---------- 급강하 예고: 판정 영역(출발·착탄 상자의 볼록 껍질) + 마차 앞-아래 모서리가 지나는 굵은 대각선 + 지면 착탄 표식. 면과 선만 ----------
  function hull8(pts) { // 단조 체인 볼록 껍질
    const P = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y), cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], up = [];
    for (const q of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function drawDiveTele(c, v, g, k, locked, t, pl) {
    const O0 = { x: v.sx, y: v.sy }, O1 = { x: g.ex, y: g.ey }, pulse = .5 + .5 * Math.sin(t * 14), pts = [];
    for (const O of [O0, O1]) for (const lx of [RG.boxX0, RG.boxX0 + RG.boxW]) for (const ly of [RG.boxTop, RG.boxTop + RG.boxH]) pts.push(dvLoc(O, g.a, v.d, lx, ly));
    const hl = hull8(pts), tipS = { x: v.sx + g.off.x, y: v.sy + g.off.y }, T = { x: v.tx, y: v.base };
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); hl.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.closePath();
    c.fillStyle = `rgba(255,60,40,${.08 + .12 * k})`; c.fill();
    c.setLineDash(locked ? [] : [14, 10]); c.strokeStyle = 'rgba(91,26,5,.8)'; c.lineWidth = locked ? 5 : 4; c.stroke();
    c.strokeStyle = locked ? 'rgba(255,230,160,.9)' : `rgba(255,${180 + 50 * pulse},70,.9)`; c.lineWidth = locked ? 2 : 1.5; c.stroke();
    // 굵은 예고선: 마차 앞-아래 모서리가 지나가는 길
    c.beginPath(); c.moveTo(tipS.x, tipS.y); c.lineTo(T.x, T.y);
    c.strokeStyle = 'rgba(91,26,5,.95)'; c.lineWidth = locked ? 11 : 9; c.stroke();
    c.strokeStyle = locked ? '#fff2c0' : `rgba(255,${200 + 40 * pulse},70,1)`; c.lineWidth = locked ? 5 : 3.5; c.stroke();
    c.setLineDash([]);
    // 지면 착탄 표식: 충격파 반경 타원 + X (고정되면 실선·밝게)
    const R = RG.shockR, rr = locked ? 1 : .85 + .1 * pulse;
    c.fillStyle = `rgba(255,70,40,${locked ? .28 : .16})`; ell(c, T.x, T.y, R * rr, R * .16 * rr); c.fill();
    for (const [w, col] of [[locked ? 6 : 4.5, 'rgba(91,26,5,.9)'], [locked ? 2.6 : 1.8, locked ? '#fff2c0' : '#ffb347']]) {
      c.strokeStyle = col; c.lineWidth = w; ell(c, T.x, T.y, R * rr, R * .16 * rr); c.stroke();
      c.beginPath(); c.moveTo(T.x - 16, T.y - 8); c.lineTo(T.x + 16, T.y + 8); c.moveTo(T.x + 16, T.y - 8); c.lineTo(T.x - 16, T.y + 8); c.stroke();
    }
    if (pl && k < 1) {
      const ty = T.y - 108 - (Math.sin(t * 10) > 0 ? 2 : 0);
      c.font = '900 17px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,25,20,.85)';
      c.strokeText('옆으로 피해!', T.x, ty); c.fillStyle = '#c8ffd9'; c.fillText('옆으로 피해!', T.x, ty);
    }
    c.restore();
  }
  // 급강하 불꽃 꼬리: 진행 반대 방향으로 길게 끌리는 폴리라인 (블러 없음). (x,y) = 마차 뒤쪽 중심, u = 진행 방향
  function drawDiveTail(c, x, y, ux, uy, t, k) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 6; i++) {
      const off = (i - 2.5) * 10, len = (150 + hr(i + 3) * 150) * k, px = -uy, py = ux, w = Math.sin(t * 22 + i * 1.7) * 5, sx = x + px * off, sy = y + py * off;
      const q = [[0, 0], [.35, w], [.7, -w * .8], [1, 0]].map(([f, o]) => [sx - ux * len * f + px * o, sy - uy * len * f + py * o]);
      for (const [lw, col] of [[8, 'rgba(91,26,5,.7)'], [5, '#ff8a1f'], [2, '#ffe08a']]) {
        c.strokeStyle = col; c.lineWidth = lw * (1 - i * .04); c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let j = 1; j < 4; j++) c.lineTo(q[j][0], q[j][1]); c.stroke();
      }
    }
    c.restore();
  }
  // 착탄 충격파: 지면을 따라 퍼지는 납작한 고리
  function drawDiveShock(c, s) {
    const k = clamp(s.t / RG.shockT, 0, 1), R = RG.shockR * easeOut(k);
    c.save(); c.globalAlpha *= 1 - k * .7;
    for (const [w, col] of [[8, 'rgba(91,26,5,.9)'], [3.5, '#ffe9b0']]) { c.strokeStyle = col; c.lineWidth = w; ell(c, s.x, s.y - 4, R, R * .2); c.stroke(); }
    c.restore();
  }

  // ---------- 초승달 (2페이즈): 짙은 남색 외곽선 + 은백색 + 안쪽 밝은 호. 단순 도형 ----------
  function crescentPath(c, R) {
    const r = R * .86, d = R * .45, x = (d * d + R * R - r * r) / (2 * d), h = Math.sqrt(R * R - x * x);
    c.beginPath(); c.arc(0, 0, R, Math.atan2(-h, x), Math.atan2(h, x), true); c.arc(d, 0, r, Math.atan2(h, x - d), Math.atan2(-h, x - d), false); c.closePath();
  }
  function drawMoon(c, x, y, R, rot, glow, t) {
    c.save(); c.translate(x, y);
    const hg = c.createRadialGradient(0, 0, 0, 0, 0, R * (2.4 + glow * 1.6));
    hg.addColorStop(0, `rgba(190,215,255,${.38 + .4 * glow})`); hg.addColorStop(1, 'rgba(190,215,255,0)');
    c.fillStyle = hg; c.fillRect(-R * 4, -R * 4, R * 8, R * 8);
    c.rotate(rot);
    crescentPath(c, R); c.fillStyle = '#e8f0ff'; c.fill();
    c.lineJoin = 'round'; c.strokeStyle = '#0d1a4a'; c.lineWidth = 3.4; c.stroke();
    c.save(); crescentPath(c, R); c.clip(); c.fillStyle = '#9fb4e0'; ell(c, R * .25, R * .35, R * 1.1, R * .7); c.fill(); c.restore();   // 아래쪽 그늘(3톤)
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R * .8, Math.PI * .75, Math.PI * 1.15); c.stroke();
    if (glow > 0) { // 화살 발사 전조: 모이는 빛 고리
      c.rotate(-rot); const rr = R * (3.2 - 2 * glow);
      c.strokeStyle = `rgba(255,255,255,${.4 + .5 * glow})`; c.lineWidth = 2; ell(c, 0, 0, rr, rr); c.stroke();
      c.strokeStyle = `rgba(110,168,255,${.5 * glow})`; c.lineWidth = 5; ell(c, 0, 0, rr + 3, rr + 3); c.stroke();
    }
    c.restore();
  }
  // 합체 2단계: 초승달 하나 = 원(중심 x,y)의 120° 호. 바깥 테두리는 셋이 이어져 하나의 원이 되고, 안쪽만 가운데가 두꺼운 초승달 꼴 (이음매에 짧은 선)
  function drawMoonArc(c, x, y, R, th, span, wMax, glow) {
    const N = 16, a0 = th - span / 2, Ro = R + 8, at = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r], rin = s => Ro - (6 + (wMax - 6) * Math.sin(Math.PI * s));
    const inner = i => at(a0 + i / N * span, rin(i / N));
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, Ro, a0, a0 + span); for (let i = N; i >= 0; i--) c.lineTo(...inner(i)); c.closePath();
    c.fillStyle = mix('#e8f0ff', '#fff6d6', glow); c.fill();
    c.strokeStyle = '#0d1a4a'; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, Ro, a0, a0 + span); c.stroke();
    c.beginPath(); c.moveTo(...inner(0)); for (let i = 1; i <= N; i++) c.lineTo(...inner(i)); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(...at(a0, Ro)); c.lineTo(...inner(0)); c.stroke();
    c.restore();
  }
  // 태양: 초승달 셋이 모여 만든다 (r = 반지름, k = 불투명도)
  function drawSunFx(c, x, y, r, k, t) {
    c.save(); c.globalAlpha *= k;
    const g = c.createRadialGradient(x, y, 0, x, y, r * 3.2); g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(.3, 'rgba(255,214,100,.5)'); g.addColorStop(1, 'rgba(255,170,40,0)');
    c.fillStyle = g; c.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    c.strokeStyle = 'rgba(255,236,170,.75)'; c.lineWidth = 6; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * .5; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2); c.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); c.stroke(); }
    c.fillStyle = '#7a3a08'; ell(c, x, y, r + 4, r + 4); c.fill(); c.fillStyle = '#fffbe8'; ell(c, x, y, r, r); c.fill(); c.fillStyle = '#ffe27a'; ell(c, x + r * .15, y + r * .2, r * .72, r * .72); c.fill();
    c.restore();
  }

  // ---------- 분노 게이지 HUD (화면 오른쪽 가장자리 · 보스 체력바 아래): 구리빛 금속 세로 관 + 하단 주황 빛 구슬 (분노 돌진 중에는 더 뜨거운 노랑~붉은 주황) ----------
  // 칸 수 = 1페이즈 5 / 2페이즈 3. 분노 돌진 중에는 가득 찬 채 주황으로 깜빡인다.
  function drawRageGauge(c, b) {
    const n = b.rageMax(), v = b.rageOn ? n : b.rage, tw = 26, th = 150, x = W - 72, y = 96, cx = x + tw / 2, t = G.t;
    const full = v >= n, pulse = .5 + .5 * Math.sin(t * 10), warm = b.rageOn ? .5 + .5 * pulse : 0;
    c.save(); c.lineJoin = 'round';
    c.fillStyle = '#1a0a04'; rrect(c, x - 6, y - 6, tw + 12, th + 12, 9); c.fill();              // 외곽선
    const mg = c.createLinearGradient(x - 4, 0, x + tw + 4, 0); mg.addColorStop(0, '#5a2c12'); mg.addColorStop(.3, '#b3631f'); mg.addColorStop(.65, '#4a2410'); mg.addColorStop(1, '#2a1408');
    c.fillStyle = mg; rrect(c, x - 4, y - 4, tw + 8, th + 8, 7); c.fill();                          // 금속 관
    c.fillStyle = '#1e0e06'; rrect(c, x + 2, y, tw - 4, th, 4); c.fill();                           // 안쪽 홈
    const ch = th / n;
    for (let i = 0; i < n; i++) {
      const cy = y + th - (i + 1) * ch + 2, h = ch - 4, lit = i < v;
      c.fillStyle = '#2c140a'; rrect(c, x + 4, cy, tw - 8, h, 3); c.fill();
      if (!lit) continue;
      const dying = !b.rageOn && !b.phase2 && i === v - 1 && b.rageT > RG.decay - 3 && Math.sin(t * 16) > 0;  // 1페이즈: 곧 줄어들 칸은 깜빡임
      if (dying) continue;
      const g = c.createLinearGradient(0, cy, 0, cy + h); g.addColorStop(0, mix('#ffc36b', '#fff2a8', warm)); g.addColorStop(1, mix('#ec7a1f', '#ff4f12', warm));
      c.fillStyle = g; rrect(c, x + 4, cy, tw - 8, h, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + 6, cy + 2, 3, h - 4);
      if (b.rageFlash > 0 && i === v - 1) { c.fillStyle = `rgba(255,255,255,${b.rageFlash / .5 * .8})`; rrect(c, x + 4, cy, tw - 8, h, 3); c.fill(); }
    }
    // 하단 주황 빛 구슬 (구리 고리)
    const oy = y + th + 24, glow = n ? v / n : 0, rr = 17;
    c.fillStyle = '#1a0a04'; ell(c, cx, oy, rr + 4, rr + 4); c.fill();
    c.fillStyle = '#9a5220'; ell(c, cx, oy, rr + 1, rr + 1); c.fill();
    c.fillStyle = '#1e0e06'; ell(c, cx, oy, rr - 4, rr - 4); c.fill();
    const og = c.createRadialGradient(cx, oy, 0, cx, oy, rr - 3);
    og.addColorStop(0, mix('#fff0cc', '#fffbe0', warm)); og.addColorStop(.5, mix('#ff9a30', '#ffd23a', warm)); og.addColorStop(1, mix('#8a3512', '#c0320c', warm));
    c.globalAlpha = .45 + .55 * Math.max(glow, warm); c.fillStyle = og; ell(c, cx, oy, rr - 3 + (full ? 1.5 * pulse : 0), rr - 3 + (full ? 1.5 * pulse : 0)); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#e8944a'; c.lineWidth = 2; c.beginPath(); c.arc(cx, oy, rr + 1, Math.PI * .1, Math.PI * .9); c.stroke();
    // 글자
    c.textAlign = 'center'; c.font = font(12, true); c.lineWidth = 3; c.strokeStyle = 'rgba(26,10,4,.9)';
    const lab = b.rageOn ? '분노!' : '분노', ly = y - 12;
    c.strokeText(lab, cx, ly); c.fillStyle = b.rageOn ? '#ffe066' : '#ffd9a0'; c.fillText(lab, cx, ly);
    c.font = font(11, true); c.strokeText(`${v}/${n}`, cx, oy + rr + 16); c.fillStyle = '#fff'; c.fillText(`${v}/${n}`, cx, oy + rr + 16);
    if (b.phase2) { // 초승달 개수 표시 (3개가 되면 태양)
      for (let i = 0; i < MN.max; i++) { c.save(); c.globalAlpha = i < b.moons.length ? 1 : .28; c.translate(x - 20, y + 10 + i * 24); c.scale(.55, .55); drawMoonIcon(c); c.restore(); }
    }
    c.restore();
  }
  function drawMoonIcon(c) { crescentPath(c, 10); c.fillStyle = '#e8f0ff'; c.fill(); c.strokeStyle = '#0d1a4a'; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); }

  // 초승달 궤도: 화면(카메라) 기준 타원. u 1 = 한 바퀴(시간 균등). 달마다 크기 · 높이가 다르고 방향은 모두 시계방향(화면 y 가 아래로 늘어나므로 ph 가 늘어나는 쪽).
  // 납작한 타원은 각도를 균일하게 돌리면 양 끝에서 느리고 위아래에서 빨라 보이므로(최대/평균 1.5배↑), 호길이 표(MOON_ARC)로 ph 를 보정해 눈에 보이는 속도를 거의 일정하게 한다.
  // 세 달이 같은 표를 쓰므로 위상 간격(i*2.1)이 영원히 유지된다.
  const MOON_R = .115, MOON_N = 256, MOON_ARC = (() => { const S = [0]; for (let j = 1; j <= MOON_N; j++) { const q = (j - .5) / MOON_N * Math.PI * 2; S.push(S[j - 1] + Math.hypot(Math.sin(q), MOON_R * Math.cos(q))); } return S; })();
  const moonLen = ph => { const T = Math.PI * 2, n = Math.floor(ph / T), x = (ph - n * T) / T * MOON_N, j = Math.min(MOON_N - 1, Math.floor(x)); return n * MOON_ARC[MOON_N] + MOON_ARC[j] + (MOON_ARC[j + 1] - MOON_ARC[j]) * (x - j); }; // ph → 호길이
  function moonPh(len) { // 호길이 → ph
    const P = MOON_ARC[MOON_N], n = Math.floor(len / P), r = len - n * P; let lo = 0, hi = MOON_N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (MOON_ARC[m] <= r) lo = m; else hi = m; }
    return (n * MOON_N + lo + (r - MOON_ARC[lo]) / (MOON_ARC[lo + 1] - MOON_ARC[lo])) / MOON_N * Math.PI * 2;
  }
  function moonOrbit(i, u, cam) {
    const k = i % 3, ph = moonPh(moonLen(i * 2.1) + u * MOON_ARC[MOON_N]);
    return { ph, x: cam.x + W / 2 + [470, 340, 540][k] * Math.cos(ph), y: [170, 150, 215][k] + [55, 40, 45][k] * Math.sin(ph) + Math.sin(ph * 2.3 + i) * 4 };
  }

  class Lonas extends Enemy {
    constructor(x, feetY) {
      super(x - 48, feetY - 330, 96, 112, 70);
      this.title = '데미우르고스 로나스';
      this.showBar = false; this.active = false; this.down = false; this.phase2 = false;
      this.z = 1; this.heavy = true;
      this.groundY = feetY; this.hoverY = feetY - 240; this.lowY = feetY - 145;
      this.px = x; this.fy = this.hoverY; this.face = -1;
      this.grounded = false; this.state = 'idle'; this.st = 0;
      this.history = []; this.atkCount = 0; this.fireLeft = 0;
      this.drawK = 0; this.cast = 0; this.chAlpha = 1; this.chGlow = 0; this.tele = null;
      this.glideTarget = x; this.gapDur = .9; this.lowHpSaid = false;
      this.nightTarget = 0; this.backCD = 0; this.deerCD = 0; this.recDur = .6;
      this.oracle = null; this.lyreN = 0; this.lyreDir = 1; this.lanes = [];
      this.blocks = []; this.pend = []; this.blockT = 1.5; this.blockWave = 0;
      this.lyreCount = 0; this.chord = null; this.mark = null; this.chordSaid = false; this.markSaid = false; this.safeX = x;
      this.horizonCD = 12; this.horizonSaid = false; this.horizon = null; this.hzTx = x; // 큰 기믹(1페이즈 태양 섬광 / 2페이즈 표적) 쿨다운: update(dt) 의 dt 로만 줄어든다
      this.tfN = 0; this.rage = 0; this.rageT = 0; this.rageOn = false; this.rageFlash = 0; this.rg = null; this.stunT = 0; // 분노 게이지(칸) · 마지막 피격 후 경과 · 돌진 기믹 중 · 방금 찬 칸 반짝임
      this.moons = []; this.sun = null; this.sunPos = { x: x, y: 110 }; this.flame = 0; this.tilt = 0; this.moonCD = 0; this.pFeet = feetY; // 2페이즈 초승달 · 합쳐진 태양 연출 · 백조 불꽃 세기 · 프로메가 마지막으로 서 있던 발밑 높이
      this.chainN = 0; this.nextNm = null; this.linkGap = 0; this.lastKind = ''; this.chained = false; this.p2log = []; this.xf = null; this.ecl = null; this.eclCD = rand(EC.cd0[0], EC.cd0[1]); this.enr = false; this.enrFx = 0; this.coneAng = 0; // 2페이즈: 연계(이어 붙인 수 · 다음 패턴 · 대기 시간) · 교차 사격 · 월식 · 격앙
      World.lonasNight = 0;
      this.syncBox();
    }
    bubblePos() { return { x: this.px, y: this.fy - 96 }; }
    get arena() { const a = World.lv.arena; return a ? a : { x0: 60, x1: World.lv.w - 60 }; }
    syncBox() { if (!this.grounded) { this.w = 96; this.h = 112; this.x = this.px - 48; this.y = this.fy - 82; } }
    setState(s) { this.state = s; this.st = 0; this.done = false; this.hitDone = false; }
    facePlayer() { const p = World.aim(); if (p) this.face = p.cx > this.px ? 1 : -1; }
    pick(opts) {
      const h = this.history;
      const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
      let pool = opts.filter(o => o[0] !== banned && o[1] > 0);
      if (!pool.length) pool = opts.filter(o => o[1] > 0);
      let r = rand(0, pool.reduce((s, o) => s + o[1], 0)), pk = pool[0][0];
      for (const [nm, w] of pool) { if ((r -= w) <= 0) { pk = nm; break; } }
      h.push(pk); if (h.length > 4) h.shift();
      return pk;
    }
    toGap() {
      if (this.grounded) { this.setState('gap2'); this.gapDur = rand(.5, .85) * (this.enr ? EN.gap : 1); return; }
      this.setState('gap'); this.gapDur = rand(.7, 1.1);
    }
    bowPos() { return { x: this.px + this.face * 26, y: this.fy - 38 }; }

    // ===== 태양 블록: 공중에 무작위로 생겼다가 태양 빛에 불타 사라지는 발판 (페이즈 2에서는 달석으로 굳어 영구 유지) =====
    // 지금 올라설 수 있는 면: 바닥 + 정적 발판 + 살아 있는 블록(남은 수명 포함)
    surfaces() {
      const a = this.arena, list = [{ x: a.x0, w: a.x1 - a.x0, y: this.groundY, rem: 1e9, ground: true }];
      for (const o of World.oneway) list.push({ x: o.x, w: o.w, y: o.y, rem: o.sunBlk && !o.perm ? o.rem : 1e9, o });
      return list;
    }
    // 더블 점프(상승 최대 약 219px, 보수적으로 175px) · 수평 이동(약 200px) 기준 도달 가능성. 반환: 가장 믿을 만한 지지면
    reachSupport(x, w, y, surfaces) {
      let best = null, bestBlk = null;
      for (const S of surfaces) {
        if (S.rem < 3) continue;
        const rise = S.y - y, gap = Math.max(0, Math.max(S.x - (x + w), x - (S.x + S.w)));
        if (rise < 30 || gap > 165 || rise > 175 - gap * .3) continue;
        if (!best || S.rem > best.rem) best = S;
        if (S.rem < 1e8 && S.rem >= 3.5 && (!bestBlk || S.rem > bestBlk.rem)) bestBlk = S;   // 다른 태양 블록 위에서 이어 뛰는 경로
      }
      return bestBlk && Math.random() < .55 ? bestBlk : best;   // 블록→블록 징검다리도 자주 나오게
    }
    findSpawn() {
      const a = this.arena, gy = this.groundY, surf = this.surfaces();
      for (let tries = 0; tries < 40; tries++) {
        const w = Math.round(rand(110, 150));
        let x = Math.round(rand(a.x0 + 30, a.x1 - 30 - w));
        // 절반은 단일 점프(약 115px 이하)로도 닿는 낮은 블록, 절반은 더블 점프가 필요한 높이
        const lowMode = Math.random() < .5;
        let y = Math.round(gy - (lowMode ? rand(100, 190) : rand(190, 300)));
        // 살아 있는 블록 근처에 이어 붙여 '블록 → 블록' 징검다리를 만든다
        const alive = this.blocks.filter(o => !o.perm && o.rem >= 3.5);
        if (alive.length && Math.random() < .5) {
          const B = alive[Math.floor(rand(0, alive.length))], side = Math.random() < .5 ? -1 : 1;
          x = Math.round(clamp(side > 0 ? B.x + B.w + rand(10, 110) : B.x - w - rand(10, 110), a.x0 + 30, a.x1 - 30 - w));
          y = Math.round(clamp(B.y - rand(45, 125), gy - 300, gy - 90));
        }
        let ok = true;
        for (const S of surf) { if (S.ground) continue; if (x < S.x + S.w + 30 && x + w > S.x - 30 && Math.abs(y - S.y) < 70) { ok = false; break; } }
        if (!ok) continue;
        for (const q of this.pend) if (x < q.x + q.w + 30 && x + w > q.x - 30 && Math.abs(y - q.y) < 70) { ok = false; break; }
        if (!ok) continue;
        if (!this.grounded && overlap({ x, y: y - 10, w, h: 34 }, { x: this.px - 70, y: this.fy - 100, w: 140, h: 150 })) continue;
        if (lowMode) { const S1 = surf.filter(S => S.rem >= 3 && S.y - y >= 30 && S.y - y <= 115 && Math.max(0, Math.max(S.x - (x + w), x - (S.x + S.w))) <= 160); if (!S1.length) continue; }
        const S = this.reachSupport(x, w, y, surf);
        if (!S) continue;
        const life = Math.min(rand(4.2, 5.4), S.rem - .4);
        if (life < 3) continue;
        return { x, y, w, life, sup: S, low: lowMode };
      }
      return null;
    }
    updateBlocks(dt) {
      // 페이즈 1: 대기열 → 햇빛 예고 → 생성 → 수명 → 불타 소멸
      if (this.active && !this.phase2 && !this.down && this.state !== 'transform') {
        this.blockT -= dt;
        if (this.blockT <= 0) {
          const n = 1 + Math.floor(rand(0, 3));
          for (let i = 0; i < n && this.blocks.length + this.pend.length < 4; i++) { const sp = this.findSpawn(); if (sp) this.pend.push({ x: sp.x, y: sp.y, w: sp.w, life: sp.life, t: 0 }); }
          this.blockT = rand(1.4, 2.2);
        }
      }
      for (const q of this.pend) {
        q.t += dt;
        if (q.t >= .65) {
          q.done = true;
          const o = { x: q.x, y: q.y, w: q.w, h: 14, sunBlk: true, perm: false, life: q.life, rem: q.life, burn: 0, spawnK: 0 };
          World.oneway.push(o); this.blocks.push(o);
          Particles.burst(q.x + q.w / 2, q.y, 14, { color: '#ffe27a', glow: true, max: 260 }); Audio2.tone(900, .25, 'triangle', .06, 1500);
        }
      }
      this.pend = this.pend.filter(q => !q.done);
      for (const o of this.blocks) {
        if (o.perm) continue;
        o.rem -= dt; o.spawnK = clamp((o.life - o.rem) / .35, 0, 1);
        o.burn = o.rem <= 1 ? clamp(1 - o.rem, 0, 1) : 0;
        if (o.burn > 0 && Math.random() < dt * 40 * o.burn) Particles.add({ x: o.x + rand(0, o.w), y: o.y + rand(-4, 12), vx: rand(-20, 20), vy: -rand(30, 120), life: .6, size: rand(2, 4), color: Math.random() < .5 ? '#ff7a1a' : '#ffd05a', glow: true });
        if (o.rem <= 0) {
          o.dead = true; this.blockT = Math.min(this.blockT, .3);
          Particles.burst(o.x + o.w / 2, o.y + 4, 22, { color: '#ff7a1a', glow: true, max: 300, g: 300 }); Particles.burst(o.x + o.w / 2, o.y + 4, 10, { color: '#6b5b52', max: 160, g: -80 });
          Audio2.noise(.35, .2, 1400, 'bandpass');
        }
      }
      for (const o of this.blocks) if (o.dead) { const i = World.oneway.indexOf(o); if (i >= 0) World.oneway.splice(i, 1); }
      this.blocks = this.blocks.filter(o => !o.dead);
    }
    // 페이즈 2 진입(또는 사망): 남은 블록은 달석으로 굳어 영구 유지
    freezeBlocks() {
      this.pend = [];
      for (const o of this.blocks) { if (!o.perm) { o.perm = true; o.moon = true; o.burn = 0; o.spawnK = 1; Particles.burst(o.x + o.w / 2, o.y, 12, { color: '#cfe2ff', glow: true, max: 240 }); } }
    }
    // ===== 분노 게이지: 프로메가 피격될 때마다 1칸. 1페이즈 5칸 → 마차 3연속 돌진 / 2페이즈 3칸 → 초승달 1개 =====
    rageMax() { return this.phase2 ? RG.cells2 : RG.cells1; }
    rageBusy() { return !this.active || this.down || this.rageOn || this.state === 'transform' || this.state === 'sunMerge' || this.state === 'remount'; } // 기믹 · 변신 · 태양 연출 중 피격은 세지 않는다
    onPlayerHurt(dmg, from) { // Player.damage() 가 피해를 실제로 입었을 때만 부른다
      if (this.rageBusy()) return;
      this.rage = Math.min(this.rageMax(), this.rage + 1); this.rageT = 0; this.rageFlash = .5;
      Audio2.tone(500 + this.rage * 160, .18, 'triangle', .05, 0);
      if (this.rage < this.rageMax()) return;
      if (this.phase2) { this.rage = 0; this.spawnMoon(); } else this.startRage();
    }
    rageReset() { this.rage = 0; this.rageT = 0; this.rageOn = false; this.rg = null; this.stunT = 0; }
    // ----- 분노 돌진 (1페이즈 5/5): 마차가 프로메 발밑 높이를 따라 3회 돌진. 낮음 · 높음을 섞는다 -----
    // 돌진 구성: n 번 중 diveN 번은 급강하(dive), 나머지는 가로(낮음/높음 무작위). 순서는 무작위, 가능하면 가로가 연달아 나오지 않게
    rgPlan() {
      const n = RG.n, dn = Math.min(RG.diveN, n), a = [];
      for (let i = 0; i < n - dn; i++) a.push(Math.random() < .5 ? 'low' : 'high');
      while (a.length < n) a.push('dive');
      for (let t = 0; t < 40; t++) {
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        if (!a.some((k, i) => i && k !== 'dive' && a[i - 1] !== 'dive')) break;
      }
      return a;
    }
    rgStartX(dir) { const a = this.arena, cx = World.cam ? World.cam.x : 0; return dir > 0 ? Math.max(a.x0 - 40, cx + 150) : Math.min(a.x1 + 40, cx + W - 150); } // 화면 안쪽 가장자리에서 출발 (후진해도 마차가 보이게)
    rgLane(type, base) { // 돌진 띠(판정 상자) 높이. 낮음: 아랫변 = 발밑 / 높음: 아랫변 = 발밑 - highGap
      const bot = type === 'low' ? base : base - RG.highGap, fy = bot - (RG.boxTop + RG.boxH);
      return { type, base, fy, top: fy + RG.boxTop, bot };
    }
    rgBox() { const r = this.rg; return { x: r.dir > 0 ? this.px + RG.boxX0 : this.px - RG.boxX0 - RG.boxW, y: this.fy + RG.boxTop, w: RG.boxW, h: RG.boxH }; }
    startRage() {
      const p = World.player, a = this.arena, dir = p && p.cx < (a.x0 + a.x1) / 2 ? -1 : 1; // 먼 쪽에서 출발해 프로메 쪽으로
      this.rageOn = true; this.rg = { i: 0, plan: this.rgPlan(), dir, dir0: dir, sx: this.rgStartX(dir), lane: null, base: this.pFeet };
      this.tele = null; this.oracle = null; this.drawK = 0; this.cast = 0; this.killHazards();
      if (this.rg.plan[0] === 'dive') this.rgDiveBegin(); else this.setState('rgOut');
      sfx('warn'); Audio2.tone(300, 1.2, 'sawtooth', .05, 900); UI.flash('#ff8a1f', .25);
      if (p) UI.bubble(p, '분노가 가득 찼다! 마차가 달려든다 — 예고선과 높이를 보고 피해!', 2.4);
    }
    rgNext() { // 한 번의 돌진이 끝남: 남았으면 반대편에서 다시, 3회가 끝나면 경직
      const r = this.rg; r.i++;
      r.stuck = r.plan[r.i - 1] === 'dive'; // 급강하로 끝나면 박힌 자리에서 비틀거린다
      if (r.i >= RG.n) { this.stunT = 0; this.setState('rgStun'); return; }
      r.dir = -r.dir; r.sx = this.rgStartX(r.dir); this.setState('rgGap');
    }
    // ----- 대각선 급강하: 하늘 출발점(프로메 반대편 위, 화면 안) → 프로메 x 에 예고선 → 직선 낙하 → 착탄 충격파 -----
    rgDivePlan(p) {
      const a = this.arena, cam = World.cam || { x: 0, y: 0 }, base = Math.min(this.groundY, this.pFeet), sy = cam.y + RG.diveTop, px = p ? p.cx : (a.x0 + a.x1) / 2;
      const hLo = diveH(RG.diveAng1, base, sy), hHi = diveH(RG.diveAng0, base, sy), pref = px < (a.x0 + a.x1) / 2 ? 1 : -1; // 출발 쪽: 프로메 반대편(+1 = 오른쪽 위)
      let best = null;
      for (const side of [pref, -pref]) {
        const hi = Math.min(hHi, side > 0 ? cam.x + W - RG.diveMargin - px : px - (cam.x + RG.diveMargin)), room = side > 0 ? px - a.x0 : a.x1 - px; // room = 반대쪽(도망칠) 공간
        if (hi < hLo) continue;
        if (!best || (best.room < RG.diveRoom && room > best.room)) best = { side, hi, room };
        if (room >= RG.diveRoom) { best = { side, hi, room }; break; }
      }
      const side = best ? best.side : pref, H = best ? rand(hLo, best.hi) : hLo;
      return { d: -side, sx: clamp(px + side * H, a.x0 - 200, a.x1 + 200), sy, tx: px, base, g: null };
    }
    rgDiveBegin() { this.rg.dv = this.rgDivePlan(World.aim()); this.setState('rgDiveOut'); }
    rgDiveAim(v, p) { // 착탄 x: 프로메를 따라가되 각도(35~55°)와 아레나 안으로 제한
      const a = this.arena, x = p ? p.cx : v.tx; v.base = Math.min(this.groundY, this.pFeet);
      const lo = diveH(RG.diveAng1, v.base, v.sy), hi = diveH(RG.diveAng0, v.base, v.sy);
      v.tx = clamp(clamp(x, v.d > 0 ? v.sx + lo : v.sx - hi, v.d > 0 ? v.sx + hi : v.sx - lo), a.x0 + 30, a.x1 - 30);
    }
    rgDiveBox() { const v = this.rg.dv, g = v.g, c = dvLoc({ x: this.px, y: this.fy }, g.a, v.d, RG.boxX0 + RG.boxW / 2, RG.boxTop + RG.boxH / 2); return { cx: c.x, cy: c.y, ux: v.d * Math.cos(g.a), uy: Math.sin(g.a), hw: RG.boxW / 2, hh: RG.boxH / 2 }; }
    rgDiveLand(v) {
      const g = v.g; this.px = g.ex; this.fy = g.ey; v.s = g.len; this.setState('rgDiveLand'); this.rg.shock = { x: v.tx, y: v.base, t: 0, hit: false };
      sfx('boom'); World.shake(9, .3); Audio2.noise(.5, .3, 600, 'lowpass');
      for (let i = 0; i < 18; i++) { const sg = i % 2 ? 1 : -1; Particles.add({ x: v.tx + rand(-20, 20), y: v.base - 4, vx: sg * rand(80, 300), vy: -rand(60, 240), life: .55, size: rand(3, 6), color: i % 3 ? '#ff8a1f' : '#d8c8a0', glow: i % 3 > 0 }); }
    }
    // ----- 2페이즈 3/3: 초승달 1개. 3개가 되면 화면 위 가운데로 모여 태양이 된다 -----
    spawnMoon() {
      const m = { i: this.moons.length, sx: this.px, sy: this.fy - 70, x: this.px, y: this.fy - 70, age: 0, u: 0, glow: 0, rot: 0, arc: 0 };
      this.moons.push(m); sfx('blink'); Audio2.tone(900, .6, 'sine', .07, 1800); Particles.burst(m.sx, m.sy, 14, { color: '#cfe2ff', glow: true, max: 260 });
      if (this.moons.length >= MN.max) this.startMerge();
    }
    canMoonFire() { return this.active && !this.down && this.grounded && !/^(hz|mk|xf|ec|transform|sunMerge|remount)/.test(this.state); }
    // 초승달 화살: 달 개수(n)만큼 줄이 부채꼴로 나간다. 줄 사이 간격은 프로메 거리에서 ML.spacing px 이상(화살 굵기 12 + 프로메 폭 24 보다 충분히 넓다). 2줄이면 한 줄은 프로메에게, 다른 한 줄은 옆으로 비껴간다
    moonLines(sx, sy, q, n = this.moons.length) {
      const tx = q.cx, ty = q.cy - 6, d = Math.hypot(tx - sx, ty - sy), base = Math.atan2(ty - sy, tx - sx), step = Math.atan2(ML.spacing, Math.max(d, ML.minDist)), side = Math.random() < .5 ? -1 : 1, out = [];
      for (let k = 0; k < n; k++) out.push(base + (k - Math.floor((n - 1) / 2)) * step * (n === 2 ? side : 1));
      return out;
    }
    moonVolley(sx, sy, q) {
      const E = this.enrK();
      for (const an of this.moonLines(sx, sy, q, Math.max(1, this.moons.length))) World.add(new Bullet(sx, sy, Math.cos(an) * MN.arrow * E, Math.sin(an) * MN.arrow * E, { r: 6, dmg: 1, life: 2.8, color: '#cfe2ff', draw: drawMoonArrow }));
    }
    enrK() { return this.enr ? EN.k : 1; }
    cT(base) { return this.enr ? Math.max(EN.floor, base / EN.k) : base; } // 예고 시간: 격앙이면 짧아지되 EN.floor 아래로는 안 내려간다
    updateMoons(dt) {
      if (!this.moons.length || !this.active || this.down) return;
      const cam = World.cam || { x: 0, y: 0 }, p = World.player; this.moonCD = Math.max(0, this.moonCD - dt);
      if (this.state === 'sunMerge') { // 1단계 모이기: 소용돌이치며 상단 중앙으로 → 2단계 고리: 120° 간격 원을 이뤄 시계방향으로 돌며 빛이 모인다
        const tx = cam.x + W / 2, ty = 110, kg = easeInOut(clamp(this.st / MN.gather, 0, 1)), kr = clamp((this.st - MN.gather) / MN.ring, 0, 1);
        const an = kg * 2.6, co = Math.cos(an), si = Math.sin(an), spin = easeInOut(kr) * MN.spin;
        this.sunPos = { x: tx, y: ty };
        for (const m of this.moons) {
          const th = -Math.PI / 2 + m.i * Math.PI * 2 / MN.max + spin, dx = m.mx - tx, dy = m.my - ty, tr = th + Math.PI, df = ((tr - m.rot0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); // 초승달 바깥 곡면이 고리 바깥을 향하게 시계방향으로 돌려 맞춘다
          m.x = tx + (dx * co - dy * si) * (1 - kg) + Math.cos(th) * MN.ringR * kg; m.y = ty + (dx * si + dy * co) * (1 - kg) + Math.sin(th) * MN.ringR * kg;
          m.rot = m.rot0 + df * kg; m.th = th; m.glow = .6 * kg + .4 * kr; m.arc = clamp(kr / .3, 0, 1);
        }
        return;
      }
      for (const m of this.moons) {
        m.age += dt;
        const E = this.enrK(), lap = MN.lap * (1 - MN.lapStep * m.i), o = moonOrbit(m.i, m.u += dt * E / lap, cam), teleU = Math.max(EN.floor, MN.tele / E) * E / lap; // 각속도 일정: 한 바퀴 = lap 초 (격앙 중에는 E 배 빠르게, 화살 예고는 EN.floor 초 이상)
        if (m.age < MN.rise) { const k = easeInOut(m.age / MN.rise); m.x = lerp(m.sx, o.x, k); m.y = lerp(m.sy, o.y, k); m.glow = 0; } // 땅에서 솟아오르며 이미 도는 궤도에 부드럽게 합류
        else { m.x = o.x; m.y = o.y; m.glow = clamp((m.u - (1 - teleU)) / teleU, 0, 1); }
        m.rot = m.i * 2.1 - .5 + m.u * Math.PI * 2; m.arc = 0; // 모양도 시계방향으로 일정하게 천천히 자전: 공전 한 바퀴에 한 바퀴
        if (m.age >= MN.rise && m.u >= 1 && this.moonCD <= 0 && p && this.canMoonFire()) { // 한 바퀴를 돌 때마다 프로메를 향해 화살 1발 (못 쏘는 동안에도 계속 돈다)
          this.moonVolley(m.x, m.y, World.aim());
          Audio2.tone(1500, .2, 'triangle', .07, 700); m.u -= 1; m.glow = 0; this.moonCD = MN.spacing;
        }
      }
    }
    startMerge() {
      this.tele = null; this.oracle = null; this.drawK = 0; this.horizon = null; this.rage = 0; this.rageT = 0; this.vx = 0; this.running = false;
      this.killHazards(); for (const e of World.ents) if (e instanceof MoonDeer || e instanceof Bullet) e.dead = true;
      for (const m of this.moons) { m.mx = m.x; m.my = m.y; m.rot0 = m.rot; m.arc = 0; }
      this.setState('sunMerge'); Audio2.tone(500, MN.merge, 'sine', .07, 1500);
    }
    finishMerge() { // 태양이 되는 순간: 1페이즈로 되돌아가 체력 75%. 마차에 다시 오른다
      this.moons = []; this.phase2 = false; this.enr = false; this.hp = this.maxHp * .75; this.rageReset(); this.nightTarget = 0;
      World.lonasNight = 0; // 태양 섬광이 가리는 사이 즉시 아폴로(낮) 모습으로: 마차에는 아폴로만 탄다
      this.sun ={ x: this.sunPos.x, y: this.sunPos.y, t: 0 };
      for (const o of this.blocks) if (o.perm) { o.perm = false; o.moon = false; o.rem = rand(3, 4.5); o.life = o.rem + 1; o.spawnK = 1; o.burn = 0; } // 달석 → 다시 불타는 태양 블록
      this.grounded = false; this.chAlpha = 0; this.fyStart = this.fy; this.vx = 0; this.vy = 0; this.atkCount = 0; this.history = [];
      UI.flash('#fff6d6', .5); sfx('blink'); World.shake(6, .3); Audio2.tone(700, 1.2, 'sine', .08, 200);
      Particles.burst(this.sun.x, this.sun.y, 30, { color: '#ffe58a', glow: true, max: 380 });
      UI.bubble(this, '…다시, 낮이야.', 2.2);
      this.setState('remount');
    }
    killHazards() { for (const e of World.ents) if (e instanceof SunZone || e instanceof PoisonPatch || e instanceof PythonArrow || e instanceof LyreNote || e instanceof ChordWave || e instanceof SunFlash || e instanceof MoonMark || e instanceof EclipseVeil) e.dead = true; this.horizon = null; this.chord = null; this.mark = null; this.xf = null; this.ecl = null; }

    beginAttack(nm, p) {
      if (nm === 'arrow') { this.fireLeft = 3; this.setState('arrow'); }
      else if (nm === 'light') { this.setState('lightAim'); this.tele = { type: 'line', t: 0, tx: p.cx, ty: p.cy, col: 'sun' }; Audio2.tone(400, .7, 'sine', .06, 1600); }
      else if (nm === 'sun') this.setState('sunCast');
      else if (nm === 'python') { this.setState('pyAim'); this.tele = { type: 'line', t: 0, tx: p.cx, ty: p.cy, col: 'poison' }; Audio2.tone(300, .8, 'sawtooth', .05, 700); }
      else if (nm === 'lyre') this.startLyre(this.lyreCount++ % 2 === 0);
      else { this.setState('swoopWind'); sfx('warn'); }
    }
    // ===== 리라: 세 줄(점프·서기·엎드리기로 흘림) / 화음(A 박자로 되받기)을 번갈아 =====
    startLyre(chord) {
      const a = this.arena, p = World.player;
      this.setState('lyreCast'); this.lyreN = 0; this.facePlayer(); this.lyreDir = this.face; this.chord = null; sfx('warn');
      if (!chord || !p) { this.lanes = [this.groundY - LY.low, this.groundY - 92, this.groundY - 150].sort(() => Math.random() - .5); return; }
      // 화음: 프로메와 LY.room 만큼 떨어진 자리에서 연주해 박자를 셀 거리를 만든다
      let side = this.px < p.cx ? -1 : 1;
      if ((side < 0 ? p.cx - a.x0 : a.x1 - p.cx) < LY.room - 60) side = -side;
      const lane = Math.min(this.groundY, this.pFeet) - LY.low;
      this.lyreDir = -side; this.face = -side; this.lanes = [lane, lane, lane];
      this.chord = { x: clamp(p.cx + side * LY.room, a.x0 + 60, a.x1 - 60), notes: [], hits: 0, broken: false, sent: false };
      if (!this.chordSaid) { this.chordSaid = true; UI.bubble(p, '리라 화음! 음표가 고리에 닿을 때 A — 세 번 맞히면 되돌아가!', 2.6); }
    }
    // 아직 판정하지 않은 가장 앞 음표
    chordNext() { return this.chord && !this.chord.broken ? this.chord.notes.find(n => !n.judged && !n.dead) : null; }
    updateChord() {
      const ch = this.chord, p = World.player;
      if (!ch || !p || ch.sent) return;
      for (const n of ch.notes) { // 음표가 스스로 사라진 경우: 맞았거나 지나침 = 실패 / 반사 모듈이 가져감 = 성공
        if (n.judged) continue;
        if (n.hitDone || n.gone) { n.judged = true; ch.broken = true; }
        else if (n.dead) this.chordParry(n);
        else if ((p.cx - n.cx) * n.dir < -20) { n.judged = true; ch.broken = true; }
      }
      const n = this.chordNext();
      if (n && Input.hit('attack') && p.ctrl && !UI.busy() && !p.downed && !(p.koT > 0) && !p.aim && p.face === -n.dir) {
        const d = (p.cx - n.cx) * n.dir, level = n.cy > p.y - 20 && n.cy < p.feet;
        if (level && d > 0 && d <= LY.win) this.chordParry(n);
        else if (d > LY.win && d <= LY.early) { n.judged = true; ch.broken = true; Audio2.tone(160, .25, 'sawtooth', .07, 90); }
      }
      if (ch.hits >= 3) { ch.sent = true; World.add(new ChordWave(this, p.cx + p.face * 40, p.cy)); Audio2.tone(660, .6, 'triangle', .1, 1320); World.shake(4, .2); }
    }
    chordParry(n) {
      n.judged = true; n.dead = true; this.chord.hits++;
      Particles.burst(n.cx, n.cy, 16, { color: '#7ff6ff', glow: true, max: 280 }); Audio2.tone(440 + this.chord.hits * 220, .3, 'triangle', .1, 0);
    }
    chordHit(w) { // 되돌아온 음파: 마차가 휘청이며 낮게 내려앉는다
      if (this.down || this.phase2) return;
      this.chord = null; this.tele = null; this.oracle = null; this.drawK = 0; this.cast = 0; this.setState('chordStun');
      World.shake(8, .3); sfx('boom'); Particles.burst(this.px, this.fy - 30, 28, { color: '#7ff6ff', glow: true, max: 340 });
      this.hurt(LY.dmg, w, {});
    }
    // ===== 큰 기믹 (1페이즈 태양 섬광 / 2페이즈 달 사냥꾼의 표적): 한 번에 하나만 — 다른 위험이 모두 사라진 뒤에만 시작 =====
    hzReady() { return this.active && !this.down && this.horizonCD <= 0 && (this.phase2 ? !this.ecBusy() : this.hp <= this.maxHp * .9); }
    hzClear() { for (const e of World.ents) if (!e.dead && (e instanceof SunZone || e instanceof PoisonPatch || e instanceof PythonArrow || e instanceof LyreNote || e instanceof ChordWave || e instanceof MoonDeer || e instanceof Bullet || e instanceof SunFlash || e instanceof MoonMark)) return false; return true; }
    hzStart(p) {
      const a = this.arena;
      this.horizonCD = this.phase2 ? rand(14, 19) : rand(20, 26); this.oracle = null; this.chainN = 0; if (this.phase2) this.eclCD = Math.max(this.eclCD, 6);
      if (this.grounded) {
        this.facePlayer(); this.setState('mkCast'); sfx('warn');
        if (!this.markSaid && p) { this.markSaid = true; UI.bubble(p, '표적이 멈추면 벗어나! …아르테미스를 같이 넣으면?', 2.8); }
        return;
      }
      this.hzTx = clamp((World.cam ? World.cam.x : 0) + W / 2, a.x0 + 150, a.x1 - 150); this.setState('hzOut');
    }
    hzTeleBegin(p) { // 안전 기둥 위치를 정한다: 프로메에게서 near~far, 아레나 안
      const a = this.arena, px = p ? p.cx : (a.x0 + a.x1) / 2, lo = a.x0 + 40, hi = a.x1 - 40;
      let side = Math.random() < .5 ? -1 : 1;
      if (px + side * HZ.near < lo || px + side * HZ.near > hi) side = -side;
      this.safeX = clamp(px + side * rand(HZ.near, HZ.far), lo, hi);
      this.tele = { type: 'flash', t: 0 }; sfx('warn');
      if (!this.horizonSaid && p) { this.horizonSaid = true; UI.bubble(p, '하늘 전체가 번쩍여! 초록 기둥 안으로!', 2.2); }
    }
    hzFire() {
      this.tele = null; this.cast = 0; this.chGlow = 1; sfx('slash3'); sfx('boom'); World.shake(6, .3); UI.flash('#fff6d6', .2);
      this.horizon = World.add(new SunFlash(this.safeX, this.groundY));
    }
    moonSelfHit(m) { // 자기 화살에 맞음
      if (this.down) return;
      this.setState('mkStun'); this.vx = 0; this.cast = 0; World.hitstop = .12; World.shake(8, .3);
      Particles.burst(this.cx, this.cy, 26, { color: '#ffe27a', glow: true, max: 340 }); UI.bubble(this, '…내 화살이…!', 1.6);
      this.hurt(MK.self, m, {});
    }
    shootPython(tx, ty) {
      const b = this.bowPos(), a = Math.atan2(ty - b.y, tx - b.x);
      World.add(new PythonArrow(b.x, b.y, Math.cos(a) * 860, Math.sin(a) * 860));
      Audio2.tone(500, .3, 'sawtooth', .07, 150); Audio2.noise(.25, .2, 1200, 'bandpass');
    }

    shootArrow(tx, ty, speed, kind) {
      const b = this.bowPos(), a = Math.atan2(ty - b.y, tx - b.x);
      if (kind === 'light') {
        World.add(new Bullet(b.x, b.y, Math.cos(a) * speed, Math.sin(a) * speed, { r: 10, dmg: 2, life: 1.6, color: '#ffd65a', draw: drawLightArrow }));
        Audio2.tone(1800, .35, 'sawtooth', .08, 300); Audio2.noise(.3, .25, 3000, 'bandpass'); World.shake(4, .12);
      } else {
        World.add(new Bullet(b.x, b.y, Math.cos(a) * speed, Math.sin(a) * speed, { r: 6, dmg: 1, life: 2.4, color: '#ffd65a', draw: drawSunArrow }));
        Audio2.tone(1100, .12, 'triangle', .06, 500);
      }
    }

    onHurt(dmg, src, o) {
      if (!this.phase2 && this.active && this.hp <= this.maxHp / 2 && this.hp > 0) this.startTransform();
      if (!this.lowHpSaid && this.hp <= this.maxHp * .15 && this.hp > 0) { this.lowHpSaid = true; UI.bubble(this, '...교정이, 되지 않아.', 2.6); }
    }
    startTransform() {
      this.phase2 = true; this.nightTarget = 1; this.tele = null; this.drawK = 0; this.cast = 0;
      this.rageReset(); this.moons = []; this.enr = false; this.chainN = 0; this.eclCD = rand(EC.cd0[0], EC.cd0[1]); // 2페이즈 게이지는 3칸으로 새로 시작
      this.fyStart = this.fy; this.setState('transform');
      UI.flash('#fff6d6', .4); Audio2.tone(900, 1.2, 'sine', .08, 220);
      for (const e of World.ents) if (e instanceof SunZone) e.phase = 'off', e.t = Math.max(e.t, 3.85);
      this.oracle = null; this.freezeBlocks(); this.killHazards();
      this.horizonCD = Math.min(this.horizonCD, rand(6, 10));
    }
    die() {
      this.hp = 0; this.down = true; this.active = false; this.enr = false; this.tele = null; this.drawK = 0; this.cast = 0; this.rageReset(); this.moons = []; this.sun = null;
      if (!this.grounded) { this.grounded = true; this.w = 34; this.h = 76; this.x = this.px - 17; this.y = this.groundY - 76; this.chAlpha = 0; }
      this.vx = 0; this.setState('down'); this.oracle = null; this.freezeBlocks(); this.killHazards();
      this.flashT = .4; UI.flash('#ffffff', .6);
      World.shake(10, .4); World.hitstop = .3; sfx('boom');
      Particles.burst(this.cx, this.cy, 30, { color: this.phase2 ? '#cfe2ff' : '#ffd65a', glow: true, max: 360 });
    }

    update(dt) {
      Entity.prototype.update.call(this, dt);
      const p = World.player, a = this.arena;
      this.st += dt;
      this.invul = !this.active || this.down || this.state === 'transform' || this.state === 'sunMerge' || this.state === 'remount';
      World.lonasNight = lerp(World.lonasNight || 0, this.nightTarget, 1 - Math.pow(.3, dt));
      this.backCD = Math.max(0, this.backCD - dt); this.deerCD = Math.max(0, this.deerCD - dt);
      if (this.active && !this.down) { this.horizonCD = Math.max(0, this.horizonCD - dt); if (this.phase2) this.eclCD = Math.max(0, this.eclCD - dt); }
      if (this.phase2 && this.active && !this.down && !this.enr && this.hp > 0 && this.hp <= this.maxHp * EN.hp && this.grounded && this.state !== 'transform' && this.state !== 'sunMerge') this.startEnrage();
      this.enrFx = Math.max(0, this.enrFx - dt);
      if (this.tele) this.tele.t += dt;
      this.rageFlash = Math.max(0, this.rageFlash - dt);
      if (!this.phase2 && !this.rageBusy() && this.rage > 0) { this.rageT += dt; if (this.rageT >= RG.decay) { this.rageT -= RG.decay; this.rage--; } } // 1페이즈만: 15초 무피격마다 1칸 감소 (2페이즈는 줄지 않음)
      if (p && p.onGround) this.pFeet = p.feet;
            if ((this.state === 'sunMerge' || this.state === 'remount') && p) p.invT = Math.max(p.invT, .15); // 태양 연출 중 프로메 보호
      if (this.sun) { this.sun.t += dt; if (this.sun.t >= MN.sun) this.sun = null; }
      const ft = this.rageOn ? ({ rgOut: .7, rgTele: .7 + .3 * clamp(this.st / RG.tele, 0, 1), rgDash: 1, rgGap: .65, rgStun: .15, rgDiveOut: .7, rgDiveTele: .7 + .3 * clamp(this.st / RG.diveTele, 0, 1), rgDive: 1, rgDiveLand: .65 })[this.state] ?? .5 : .18 * this.rage / this.rageMax();
      this.flame = lerp(this.flame, ft, 1 - Math.pow(.02, dt));
      if (!(this.rageOn && /^rgDive/.test(this.state)) && !(this.rageOn && this.state === 'rgStun' && this.rg && this.rg.stuck)) this.tilt = lerp(this.tilt, 0, 1 - Math.pow(1e-8, dt)); // 급강하 기울기는 그 밖에서는 빠르게 풀린다
      this.updateMoons(dt);
      this.updateBlocks(dt);
      this.updateChord();
      if (!this.grounded) this.updateAir(dt, p, a); else this.updateGround(dt, p, a);
    }

    // ----- 페이즈 1: 하늘 -----
    updateAir(dt, p, a) {
      const bob = Math.sin(this.t * 2.2) * 8;
      const ease = k => 1 - Math.pow(k, dt);
      const glideTo = (spd) => {
        const d = this.glideTarget - this.px;
        this.px += clamp(d, -spd * dt, spd * dt);
        if (Math.abs(d) < 8) {
          const left = this.px > (a.x0 + a.x1) / 2;
          this.glideTarget = clamp((left ? a.x0 + 300 : a.x1 - 300) + rand(-120, 120), a.x0 + 120, a.x1 - 120);
        }
      };
      this.chGlow = lerp(this.chGlow, 0, ease(.05));
      switch (this.state) {
        case 'idle':
          this.facePlayer(); this.fy = lerp(this.fy, this.hoverY + bob, ease(.05));
          if (this.active) this.toGap();
          break;
        case 'gap':
          this.facePlayer();
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          if (this.oracle) { // 신탁: 다음 공격을 0.55초 동안 문양으로 알려 준다
            this.oracle.t += dt;
            if (this.oracle.t >= .55) { const nm = this.oracle.nm; this.oracle = null; if (p) this.beginAttack(nm, p); }
            break;
          }
          glideTo(170);
          if (this.st > this.gapDur) {
            if (this.hzReady()) { if (p && this.hzClear()) this.hzStart(p); break; } // 지평 섬광 차례면 다른 위험이 모두 사라질 때까지 기다린다
            if (this.atkCount >= 3) { this.atkCount = 0; this.setState('dip'); break; }
            this.atkCount++;
            const nm = this.pick([['arrow', 3.6], ['light', 2.3], ['sun', 2.3], ['swoop', 1.8], ['python', 1.9], ['lyre', 2]]);
            this.oracle = { nm, t: 0 }; Audio2.tone(880, .3, 'sine', .05, 1320);
          }
          break;
        case 'arrow':
          glideTo(60); this.facePlayer();
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          this.drawK = clamp(this.st / .35, 0, 1);
          if (this.st >= .35 && p) {
            const q = World.aim(); this.shootArrow(q.cx, q.cy - 6, 540);
            this.drawK = 0; this.fireLeft--;
            if (this.fireLeft > 0) this.setState('arrow'); else this.toGap();
          }
          break;
        case 'lightAim': {
          this.fy = lerp(this.fy, this.hoverY + bob * .3, ease(.08));
          this.drawK = clamp(this.st / .6, 0, 1);
          if (this.st < .45 && p) { this.facePlayer(); const q = World.aim(); this.tele.tx = q.cx; this.tele.ty = q.cy; }
          if (this.st >= .75) {
            this.shootArrow(this.tele.tx, this.tele.ty, 1350, 'light');
            this.tele = null; this.drawK = 0; this.setState('lightRec');
          }
          break;
        }
        case 'lightRec':
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08));
          if (this.st > .45) this.toGap();
          break;
        case 'sunCast':
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08)); this.facePlayer();
          this.cast = clamp(this.st / .4, 0, 1);
          if (this.st >= .5 && !this.done && p) {
            this.done = true;
            const q = World.aim();
            World.add(new SunZone(clamp(q.cx, a.x0 + 90, a.x1 - 90), this.groundY));
            const other = q.cx < (a.x0 + a.x1) / 2 ? q.cx + rand(260, 420) : q.cx - rand(260, 420);
            if (Math.random() < .6) World.add(new SunZone(clamp(other, a.x0 + 90, a.x1 - 90), this.groundY));
          }
          if (this.st >= .95) { this.cast = 0; this.toGap(); }
          break;
        case 'pyAim': {
          this.fy = lerp(this.fy, this.hoverY + bob * .3, ease(.08));
          this.drawK = clamp(this.st / .6, 0, 1);
          if (this.st < .5 && p) { this.facePlayer(); const q = World.aim(); this.tele.tx = q.cx; this.tele.ty = q.cy; }
          if (this.st >= .8) { this.shootPython(this.tele.tx, this.tele.ty); this.tele = null; this.drawK = 0; this.setState('lightRec'); }
          break;
        }
        case 'lyreCast': {
          this.fy = lerp(this.fy, this.hoverY + bob * .4, ease(.08));
          this.cast = clamp(this.st / .45, 0, 1);
          const ch = this.chord, times = ch ? LY.chordBeat : LY.beat;
          if (ch) { this.face = this.lyreDir; this.px += clamp(ch.x - this.px, -1200 * dt, 1200 * dt); }
          while (this.lyreN < 3 && this.st >= times[this.lyreN]) {
            const n = World.add(new LyreNote(this.px + this.lyreDir * 44, this.fy - 36, this.lanes[this.lyreN], this.lyreDir, !!ch));
            if (ch) ch.notes.push(n);
            Audio2.tone(660 + this.lyreN * 220, .4, 'triangle', .08, 0); this.lyreN++;
          }
          if (this.st >= times[2] + .4) { if (ch) this.setState('lyreWait'); else { this.cast = 0; this.toGap(); } }
          break;
        }
        case 'lyreWait': // 화음: 음표가 모두 정리되고 되돌아간 음파가 닿을 때까지 다른 공격을 하지 않는다
          this.fy = lerp(this.fy, this.hoverY + bob * .4, ease(.08)); this.cast = Math.max(.4, this.cast - dt);
          if (!this.chord || (!this.chord.sent && this.chord.notes.every(n => n.dead || n.judged) && this.st > .2) || this.st > 5) { this.chord = null; this.cast = 0; this.toGap(); }
          break;
        case 'chordStun': // 화음에 휘청: 낮게 내려앉은 딜 창
          this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 9) * 5, ease(.01)); this.cast = 0; this.chGlow = 0;
          if (Math.random() < .35) Particles.add({ x: this.px + rand(-40, 60), y: this.fy + rand(-40, 20), vx: rand(-60, 60), vy: -rand(30, 90), life: .5, size: 3, color: '#7ff6ff', glow: true });
          if (this.st > LY.stun) this.setState('rise');
          break;
        case 'swoopWind':
          this.chGlow = clamp(this.st / .6, 0, 1);
          this.fy = lerp(this.fy, this.hoverY - 30, ease(.05));
          if (this.st > .6) { this.swoopDir = this.px < (a.x0 + a.x1) / 2 ? 1 : -1; this.face = this.swoopDir; this.setState('swoop'); Audio2.noise(.6, .2, 1200, 'bandpass'); }
          break;
        case 'swoop': {
          this.chGlow = 1;
          this.px += this.swoopDir * 600 * dt;
          this.fy = lerp(this.fy, this.lowY + 18, ease(.0005));
          const body = { x: this.px - 48, y: this.fy - 12, w: 96, h: 40 };
          if (!this.hitDone && p && overlap(body, p)) { if (p.damage(1, { cx: this.px, x: this.px })) this.hitDone = true; }
          if (Math.random() < .9) Particles.add({ x: this.px - this.swoopDir * 40, y: this.fy + rand(0, 24), vx: -this.swoopDir * 80, life: .45, size: 4, color: '#ffe58a', glow: true });
          if ((this.swoopDir > 0 && this.px > a.x1 - 140) || (this.swoopDir < 0 && this.px < a.x0 + 140)) this.setState('dip');
          break;
        }
        case 'dip': // 경직: 낮게 떠서 숨 고르기 (공격 기회)
          this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 3) * 4, ease(.02));
          this.facePlayer();
          if (Math.random() < .25) Particles.add({ x: this.px + rand(-30, 30), y: this.fy + rand(0, 20), vy: rand(-40, 40), vx: rand(-60, 60), life: .4, size: 3, color: '#fff2b0', glow: true });
          if (this.st > 1.9) this.setState('rise');
          break;
        case 'rise':
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.03));
          if (this.st > .7) { this.atkCount = 0; this.toGap(); }
          break;
        // --- 태양 섬광: 마차가 화면 가운데 하늘로 → 1.4초 예고(안전 기둥) → 0.45초 섬광 → 기둥 옆에 낮게 내려앉는다(보상 구간) ---
        case 'hzOut': {
          this.fy = lerp(this.fy, this.hoverY + bob, ease(.08)); this.chGlow = clamp(this.st / .3, 0, 1);
          const d = this.hzTx - this.px; this.px += clamp(d, -2400 * dt, 2400 * dt); if (Math.abs(d) > 6) this.face = sign(d);
          if (Math.random() < .9) Particles.add({ x: this.px - this.face * 40, y: this.fy + rand(0, 24), vx: -this.face * 80, life: .4, size: 4, color: '#ffe58a', glow: true });
          if (Math.abs(d) < 6 || this.st > 1.2) { this.px = this.hzTx; this.hzTeleBegin(p); this.setState('hzTele'); }
          break;
        }
        case 'hzTele':
          this.fy = lerp(this.fy, this.hoverY - 20 + bob * .3, ease(.08)); this.facePlayer();
          this.chGlow = clamp(this.st / HZ.tele, 0, 1); this.cast = clamp(this.st / .4, 0, 1);
          if (this.st >= HZ.tele) { this.hzFire(); this.setState('hzWave'); }
          break;
        case 'hzWave':
          this.chGlow = 1; this.cast = Math.max(0, this.cast - dt * 4);
          if (!this.horizon || this.horizon.dead || this.st > 3) { this.horizon = null; this.hzTx = clamp(this.safeX + (this.safeX < (a.x0 + a.x1) / 2 ? 120 : -120), a.x0 + 120, a.x1 - 120); this.setState('hzRec'); }
          break;
        case 'hzRec': // 섬광 뒤 안전 기둥 가까이에 낮게 머문다 (공격 기회)
          this.px += clamp(this.hzTx - this.px, -700 * dt, 700 * dt);
          this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 3) * 4, ease(.01)); this.facePlayer();
          if (this.st > 1.7) this.toGap();
          break;
        // --- 분노 돌진 (게이지 5/5): 먼 쪽 화면 가장자리로 → 0.7초 예고(후진 + 불꽃 + 높이 띠) → 660px/s 돌진 → 0.9초 → 반대편에서 … 3회 → 경직 2.4초 ---
        case 'rgOut': {
          const r = this.rg, d = r.sx - this.px; this.face = r.dir; this.chGlow = clamp(this.st / .3, 0, 1);
          this.px += clamp(d, -2400 * dt, 2400 * dt); this.fy = lerp(this.fy, this.hoverY + bob, ease(.05));
          if (Math.random() < .9) Particles.add({ x: this.px - r.dir * 40, y: this.fy + rand(0, 24), vx: -r.dir * 80, life: .4, size: 4, color: '#ff9a3c', glow: true });
          if (Math.abs(d) < 6 || this.st > 1.2) { this.px = r.sx; this.setState('rgTele'); sfx('warn'); }
          break;
        }
        case 'rgTele': {
          const r = this.rg, k = clamp(this.st / RG.tele, 0, 1);
          if (this.st < RG.lock) r.base = Math.min(this.groundY, this.pFeet); // 프로메 발밑 높이를 따라가다 고정
          r.lane = this.rgLane(r.plan[r.i], r.base); this.face = r.dir; this.hitDone = false;
          this.px = r.sx - r.dir * RG.back * easeOut(k); this.fy = lerp(this.fy, r.lane.fy, ease(.0005)); this.chGlow = k;
          if (Math.random() < .6) Particles.add({ x: this.px + r.dir * rand(60, 110), y: this.fy + rand(-30, 10), vx: -r.dir * rand(40, 120), vy: -rand(40, 120), life: .5, size: rand(3, 5), color: Math.random() < .5 ? '#ff8a1f' : '#ffd24a', glow: true });
          if (this.st >= RG.tele) { this.setState('rgDash'); sfx('slash3'); Audio2.noise(.6, .25, 1200, 'bandpass'); World.shake(3, .15); }
          break;
        }
        case 'rgDash': {
          const r = this.rg; this.chGlow = 1; this.face = r.dir; this.fy = r.lane.fy; this.px += r.dir * RG.speed * dt;
          if (!this.hitDone && p && overlap(this.rgBox(), p) && p.damage(RG.dmg, { cx: this.px, x: this.px })) this.hitDone = true;
          if (Math.random() < .9) Particles.add({ x: this.px - r.dir * rand(30, 60), y: this.fy + rand(-24, 30), vx: -r.dir * rand(80, 200), life: .4, size: rand(3, 5), color: Math.random() < .5 ? '#ff8a1f' : '#ffd24a', glow: true });
          if ((r.dir > 0 ? this.px > a.x1 + 130 : this.px < a.x0 - 130) || this.st > 6) this.rgNext();
          break;
        }
        case 'rgDiveOut': { // 하늘 출발점으로 날아오른다 (착탄점은 아직 정하지 않음)
          const r = this.rg, v = r.dv, d = v.sx - this.px; this.face = v.d; this.chGlow = clamp(this.st / .3, 0, 1);
          this.px += clamp(d, -2400 * dt, 2400 * dt); this.fy = lerp(this.fy, v.sy, ease(.0005)); this.rgDiveAim(v, World.aim()); v.g = diveGeo(v); this.tilt = lerp(this.tilt, v.d * v.g.a, ease(.002));
          if (Math.random() < .9) Particles.add({ x: this.px - v.d * 40, y: this.fy + rand(0, 24), vx: -v.d * 80, life: .4, size: 4, color: '#ff9a3c', glow: true });
          if ((Math.abs(d) < 6 && Math.abs(this.fy - v.sy) < 8) || this.st > 1.2) { this.px = v.sx; this.fy = v.sy; this.setState('rgDiveTele'); sfx('warn'); }
          break;
        }
        case 'rgDiveTele': { // 0.8초 예고: 하늘에서 불꽃을 키우며 대각선 예고선 → 마지막 0.25초는 착탄점 고정
          const r = this.rg, v = r.dv, k = clamp(this.st / RG.diveTele, 0, 1);
          if (this.st < RG.diveTele - RG.diveLock) this.rgDiveAim(v, World.aim());
          v.g = diveGeo(v); this.face = v.d; this.hitDone = false; this.px = v.sx; this.fy = v.sy + Math.sin(this.t * 14) * 2 * k; this.chGlow = k; this.tilt = lerp(this.tilt, v.d * v.g.a, ease(.002)); v.s = 0;
          if (Math.random() < .6) Particles.add({ x: this.px - v.d * rand(30, 90), y: this.fy + rand(-30, 10), vx: -v.d * rand(40, 120), vy: -rand(40, 120), life: .5, size: rand(3, 5), color: Math.random() < .5 ? '#ff8a1f' : '#ffd24a', glow: true });
          if (this.st >= RG.diveTele) { this.setState('rgDive'); sfx('slash3'); Audio2.noise(.7, .25, 1200, 'bandpass'); World.shake(3, .15); }
          break;
        }
        case 'rgDive': { // 예고선을 따라 820px/s 직선 낙하 (진행 방향으로 기울어 날아간다)
          const r = this.rg, v = r.dv, g = v.g; this.chGlow = 1; this.face = v.d; this.tilt = v.d * g.a;
          v.s = Math.min(g.len, v.s + RG.diveSpeed * dt); this.px = v.sx + g.ux * v.s; this.fy = v.sy + g.uy * v.s;
          const bx = this.rgDiveBox();
          if (!this.hitDone && p && obbHitRect(bx.cx, bx.cy, bx.ux, bx.uy, bx.hw, bx.hh, p) && p.damage(RG.dmg, { cx: bx.cx, x: bx.cx })) this.hitDone = true;
          if (Math.random() < .9) Particles.add({ x: this.px - g.ux * rand(30, 80), y: this.fy - g.uy * rand(30, 80) + rand(-14, 14), vx: -g.ux * rand(80, 200), vy: -g.uy * rand(80, 200), life: .4, size: rand(3, 5), color: Math.random() < .5 ? '#ff8a1f' : '#ffd24a', glow: true });
          if (v.s >= g.len || this.st > 3) this.rgDiveLand(v);
          break;
        }
        case 'rgDiveLand': { // 지면에 박혀 0.5초: 충격파(반경 90px · 0.3초 · 피해 1)가 지면을 따라 퍼진다
          const r = this.rg, v = r.dv, sh = r.shock; this.chGlow = 1; this.face = v.d; this.tilt = v.d * v.g.a * (1 - .1 * clamp(this.st / .2, 0, 1)); this.fy = lerp(v.g.ey, v.base - RG.sinkLand, easeOut(clamp(this.st / .1, 0, 1)));
          if (sh && sh.t < RG.shockT) {
            sh.t += dt; const R = RG.shockR * easeOut(clamp(sh.t / RG.shockT, 0, 1));
            if (!sh.hit && p && overlap({ x: sh.x - R, y: sh.y - RG.shockH, w: R * 2, h: RG.shockH }, p) && p.damage(RG.shockDmg, { cx: sh.x, x: sh.x })) sh.hit = true;
          }
          if (Math.random() < .5) Particles.add({ x: v.tx + rand(-30, 30), y: v.base - 4, vx: rand(-60, 60), vy: -rand(40, 130), life: .5, size: rand(3, 5), color: Math.random() < .5 ? '#ff8a1f' : '#fff2b0', glow: true });
          if (this.st >= RG.diveLand) this.rgNext();
          break;
        }
        case 'rgGap': { // 돌진 사이: 다음 출발 자리로 돌아가 숨을 고른다
          const r = this.rg, dv = r.plan[r.i] === 'dive', d = dv ? 0 : r.sx - this.px; if (!dv) this.face = r.dir;
          this.px += clamp(d, -2600 * dt, 2600 * dt); this.fy = lerp(this.fy, this.hoverY + bob, ease(.01));
          if (this.st >= RG.gap) { if (dv) { this.rgDiveBegin(); sfx('warn'); } else { this.px = r.sx; this.setState('rgTele'); sfx('warn'); } }
          break;
        }
        case 'rgStun': { // 3회가 끝나면 아레나 가운데로 돌아와 낮게 주저앉는다: 큰 딜 창 (도착한 뒤 2.4초)
          const r = this.rg, stuck = r && r.stuck && r.dv, sx = stuck ? this.px : clamp((World.cam ? World.cam.x : 0) + W / 2, a.x0 + 150, a.x1 - 150), d = sx - this.px;
          if (Math.abs(d) > 8) this.px += clamp(d, -1800 * dt, 1800 * dt); else this.stunT += dt;
          if (stuck) { this.fy = lerp(this.fy, r.dv.base - RG.sinkStun + Math.sin(this.t * 7) * 3, ease(.02)); this.face = r.dv.d; this.tilt = r.dv.d * r.dv.g.a * (.55 + .06 * Math.sin(this.t * 6)); } // 지면에 박힌 채 비틀거림
          else { this.fy = lerp(this.fy, this.lowY + Math.sin(this.t * 3) * 4, ease(.02)); this.facePlayer(); }
          if (Math.random() < .35) Particles.add({ x: this.px + rand(-40, 60), y: this.fy + rand(-10, 30), vx: rand(-50, 50), vy: -rand(30, 90), life: .5, size: 3, color: Math.random() < .5 ? '#ff8a1f' : '#fff2b0', glow: true });
          if (this.stunT >= RG.stun || this.st > RG.stun + 5) { this.rageReset(); this.setState('rise'); }
          break;
        }
        case 'remount': { // 태양이 된 뒤: 마차가 다시 나타나 하늘로 오른다 (무적)
          const k = clamp(this.st / MN.remount, 0, 1);
          this.chAlpha = k; this.drawK = 0; this.fy = lerp(this.fyStart, this.hoverY, easeInOut(k));
          if (Math.random() < .8) Particles.add({ x: this.px + rand(-50, 90), y: this.fy + rand(-10, 30), vy: -rand(40, 140), vx: rand(-40, 40), life: .8, size: 4, color: Math.random() < .5 ? '#ffe58a' : '#ff9a3c', glow: true });
          if (this.st >= MN.remount) { this.chAlpha = 1; this.toGap(); }
          break;
        }
        case 'transform': {
          const k = clamp(this.st / 1.4, 0, 1);
          this.chAlpha = 1 - k; this.drawK = 0;
          this.fy = lerp(this.fyStart, this.groundY, easeInOut(k));
          if (Math.random() < .9) Particles.add({ x: this.px + rand(-50, 90), y: this.fy + rand(-10, 30), vy: -rand(40, 140), vx: rand(-40, 40), life: .8, size: 4, color: Math.random() < .5 ? '#ffe58a' : '#cfe2ff', glow: true });
          if (this.st >= 1.4) {
            this.grounded = true; this.chAlpha = 0;
            this.w = 34; this.h = 76; this.x = this.px - 17; this.y = this.groundY - 76; this.vx = 0; this.vy = 0;
            UI.flash('#cfe0ff', .6); sfx('blink'); World.shake(6, .3);
            for (let i = 0; i < 28; i++) { const an = i / 28 * Math.PI * 2; Particles.add({ x: this.px, y: this.groundY - 30, vx: Math.cos(an) * 300, vy: Math.sin(an) * 300, life: .6, size: 5, color: '#cfe2ff', glow: true }); }
            UI.bubble(this, this.tfN++ ? '…결말은, 다시 쓰면 돼.' : '…이 결말도 이미 보았어.', 2.5);
            this.setState('p2rec'); this.recDur = .8;
          }
          break;
        }
        case 'down':
          break;
      }
      this.syncBox();
    }

    // ----- 페이즈 2: 지상 (달빛) -----
    updateGround(dt, p, a) {
      let grav = true;
      this.drawK = Math.max(0, this.drawK - (this.state === 'coneDraw' || this.state === 'xfCast' ? 0 : dt * 4));
      this.cast = this.state === 'deerCall' || this.state === 'mkHunt' || this.state === 'ecCast' ? this.cast : Math.max(0, this.cast - dt * 4);
      const E = this.enrK();
      switch (this.state) {
        case 'gap2': {
          this.facePlayer();
          const d = p ? p.cx - this.cx : 0, ad = Math.abs(d);
          let dir = 0;
          if (ad < 220) dir = -sign(d); else if (ad > 440) dir = sign(d);
          if ((dir < 0 && this.x < a.x0 + 30) || (dir > 0 && this.x + this.w > a.x1 - 30)) dir = 0;
          this.vx = dir * 170; this.running = dir !== 0;
          if (ad < 130 && this.backCD <= 0 && this.st > .2) { this.startBackstep(); break; }
          if (this.st > this.gapDur && this.ownClear()) { // 아직 달려오는 사슴 · 날아가는 내 화살이 있으면 그 위에 다음 패턴을 겹치지 않는다
            this.running = false;
            if (this.hzReady()) { if (p && this.hzClear()) this.hzStart(p); break; } // 표적 사냥 차례면 다른 위험이 모두 사라질 때까지 기다린다
            if (this.ecReady() && p) { this.ecStart(p); break; } // 월식 차례 (표적과는 겹치지 않는다)
            const nm = this.pick([['cone', 3], ['deer', this.deerCD <= 0 ? 3.4 : 0], ['cross', this.ecBusy() ? 0 : 2.2]]);
            this.p2Begin(nm, false);
          }
          break;
        }
        // 원뿔 화살: 부채꼴 예고(CN.tele 초, 격앙이면 EN.floor 이상)가 활을 따라 프로메 쪽으로 겨눈다. 연계로 이어져도 예고 시간은 그대로
        case 'coneDraw': {
          this.vx = 0; this.running = false;
          const T = this.cT(CN.tele);
          if (this.st < T - .25) this.facePlayer();
          this.drawK = clamp(this.st / T, 0, 1);
          if (World.aim()) this.coneAng = this.coneBase(World.aim());
          if (this.st >= T && p) { this.fireCone(this.coneAng); this.drawK = 0; this.p2End('cone', .55); }
          break;
        }
        // 교차 사격: 아르테미스는 처음 겨눈 쪽(f)을 끝까지 본다. 원뿔 예고는 따라가고, 달빛 줄은 처음부터 고정
        case 'xfCast': {
          const xf = this.xf; this.vx = 0; this.running = false;
          if (!xf) { this.setState('p2rec'); this.recDur = .5; break; }
          this.face = xf.f; this.drawK = clamp(this.st / xf.T, 0, 1);
          if (World.aim()) xf.ang = this.coneBase(World.aim());
          if (this.st >= xf.T) { this.xfFire(); this.xf = null; this.drawK = 0; this.p2End('cross', .6); }
          break;
        }
        // 월식 시전: 월식 장판이 예고(어두워질 구간 점선)를 띄우는 동안 활을 하늘로 든다. CH.ec 초 뒤 평소 대기로 돌아가 어둠이 깔릴 무렵 원뿔 · 사슴이 이어진다(표적 · 교차 사격은 월식이 끝날 때까지 없음)
        case 'ecCast':
          this.vx = 0; this.running = false; this.cast = clamp(this.st / .4, 0, 1);
          if (!this.ecl || this.ecl.dead || this.st >= CH.ec) { this.cast = 0; this.toGap(); }
          break;
        // 연계 대기: 내 위험(사슴 · 표적 · 화살)이 사라지면 CH.gap 초 뒤 곧바로 다음 패턴 (예고는 그 패턴 그대로)
        case 'p2link':
          this.vx = 0; this.running = false; this.facePlayer();
          if (this.ownClear()) {
            this.linkGap += dt;
            if (this.linkGap >= CH.gap) { const nm = p ? this.chainPick() : null; if (nm) this.p2Begin(nm, true); else this.toGap(); }
          }
          if (this.st > CH.wait) this.toGap();
          break;
        case 'backstep':
          if (!this.done) { this.done = true; this.vx = -this.face * 380; this.vy = -560; Audio2.tone(600, .15, 'sine', .05, 900); }
          if (this.st > .15 && this.onGround) {
            this.vx = 0;
            if (Math.random() < .6 && this.ownClear()) { this.p2Begin('cone', false); this.chainN = 1; } else this.toGap();
          }
          break;
        case 'deerCall':
          this.vx = 0; this.running = false;
          this.cast = clamp(this.st / (.5 / E), 0, 1);
          if (this.st >= .6 / E && !this.done && p) {
            this.done = true;
            const dir = World.aim().cx < this.cx ? -1 : 1;
            World.add(new MoonDeer(dir, this.groundY, a, E));
          }
          if (this.st >= 1.0 / E) { this.cast = 0; this.p2End('deer', 1.0); }
          break;
        // --- 달 사냥꾼의 표적: 0.7초 하늘로 활을 들어 → 표적 3발(추적 → 고정 → 낙하). 시전 내내 제자리 ---
        case 'mkCast':
          this.vx = 0; this.running = false; this.facePlayer(); this.cast = clamp(this.st / .4, 0, 1);
          if (this.st >= MK.cast / E) { this.mark = World.add(new MoonMark(this, this.cx, this.groundY)); this.setState('mkHunt'); }
          break;
        case 'mkHunt':
          this.vx = 0; this.running = false; this.facePlayer(); this.cast = 1;
          if (!this.mark || this.mark.dead) { this.mark = null; this.p2End('mark', 1.1); }
          break;
        case 'mkStun': // 자기 화살에 맞아 주저앉음 (큰 딜 창)
          this.vx = 0; this.running = false;
          if (Math.random() < .3) Particles.add({ x: this.cx + rand(-24, 24), y: this.y + rand(0, 30), vy: -rand(30, 80), life: .5, size: 3, color: '#ffe27a', glow: true });
          if (this.st > MK.stun) { this.mark = null; this.p2End('mkStun', .4); }
          break;
        case 'sunMerge': // 초승달 셋이 화면 위 가운데로 모여 태양이 된다 (무적 · 프로메 보호)
          this.vx = 0; this.running = false; this.cast = clamp(this.st / .5, 0, 1); grav = !this.onGround;
          if (this.st >= MN.merge) this.finishMerge();
          break;
        case 'p2rec':
          this.vx *= .8; this.running = false;
          if (this.st > this.recDur) this.toGap();
          break;
        case 'down':
          this.vx = 0; this.running = false;
          break;
      }
      if (grav) { this.vy += GRAV * dt; moveBody(this, dt); }
      this.px = this.cx; this.fy = this.feet;
    }
    // ===== 2페이즈 패턴 공통: 연계 · 교차 사격 · 월식 · 격앙 =====
    // 내가 만든 위험(사슴 · 표적 · 원뿔/교차 화살)이 해소됐는가: 연계는 이게 참일 때만 CH.gap 초 뒤 이어진다. 프로메를 지나쳐 멀어지는 사슴은 해소로 본다(피한 직후)
    ownClear() {
      const p = World.player;
      for (const e of World.ents) {
        if (e.dead) continue;
        if (e instanceof MoonDeer) { if (!(p && e.phase === 'run' && (e.cx - p.cx) * e.dir > CH.passed)) return false; }
        else if (e instanceof MoonMark || (e instanceof Bullet && e.lonasOwn)) return false;
      }
      return true;
    }
    ecBusy() { return !!this.ecl && !this.ecl.dead; }
    p2Note(k, chained, tele) { this.p2log.push({ k, chained, tele: +tele.toFixed(3), link: chained ? +this.linkGap.toFixed(3) : null, t: +this.t.toFixed(2), enr: this.enr, moons: this.moons.length }); if (this.p2log.length > 80) this.p2log.shift(); }
    // 패턴 시작. 교차 사격 계획이 안 서면(안전지대에 못 닿음 · 아레나 가장자리) 원뿔로 대신한다
    p2Begin(nm, chained) {
      this.chained = !!chained; if (!chained) this.chainN = 0;
      if (nm === 'deer') { this.setState('deerCall'); this.deerCD = 4; this.p2Note('deer', chained, this.cT(.6) + Math.max(EN.floor, .85 / this.enrK())); return; }
      if (nm === 'cross' && this.xfBegin()) { this.p2Note('cross', chained, this.xf.T); return; }
      this.setState('coneDraw'); this.p2Note('cone', chained, this.cT(CN.tele));
    }
    // 패턴이 끝났다: 연계가 되면 공백 없이 p2link, 아니면 숨 돌리는 p2rec (격앙이면 공백 절반)
    p2End(kind, rec) {
      this.lastKind = kind;
      if (this.chainN < 1 && kind !== 'mkStun' && this.phase2 && Math.random() < CH.p) { this.chainN++; this.linkGap = 0; this.setState('p2link'); return; }
      this.setState('p2rec'); this.recDur = rec * (this.enr ? EN.gap : 1);
    }
    chainPick() {
      const c = (CH.next[this.lastKind] || []).filter(k => k === 'deer' ? this.deerCD <= 0 : k === 'cross' ? !this.ecBusy() && !!World.player && !!this.xfPlan(World.player) : true);
      return c.length ? c[Math.floor(Math.random() * c.length)] : null;
    }
    coneBase(q) {
      const b = this.bowPos(), fwd = this.face > 0 ? 0 : Math.PI, base = Math.atan2(q.cy - b.y, q.cx - b.x), diff = Math.atan2(Math.sin(base - fwd), Math.cos(base - fwd));
      return fwd + clamp(diff, -.45, .45);
    }
    fireCone(ang) {
      const b = this.bowPos(), E = this.enrK();
      for (const o of CN.spread) { const an = ang + o, e = World.add(new Bullet(b.x, b.y, Math.cos(an) * CN.speed * E, Math.sin(an) * CN.speed * E, { r: 6, dmg: 1, life: CN.life / E, color: '#cfe2ff', draw: drawMoonArrow })); e.lonasOwn = true; }
      Audio2.tone(1500, .2, 'triangle', .07, 700); Audio2.noise(.15, .12, 4000, 'highpass');
    }
    // ----- 교차 사격: 아르테미스 정면 원뿔 + 초승달이 위에서 쏘는 달빛 줄. 줄은 '원뿔을 피해 도망칠 가장 가까운 자리'(원뿔 끝 바로 밖 · 아르테미스 바로 뒤)를 막는다.
    // 원뿔만 보고 가까운 바깥으로 피하면 그 줄에 맞고, 줄만 보고 서 있으면 원뿔에 맞는다. 두 예고를 모두 읽고 그 너머(안전지대)로 가야 한다. 줄 수 = 초승달 수(없으면 1줄, 최대 3줄).
    xfT() { return this.enr ? Math.max(XF.floor, XF.tele / EN.k) : XF.tele; }
    xfPlan(p) {
      const a = this.arena, q = World.aim(); if (!q || !p) return null;
      const A = this.cx, f = q.cx >= A ? 1 : -1, T = this.xfT(), gy = this.groundY;
      const cand = [{ e: A + f * XF.eFar, x: A + f * XF.pFar, esc: A + f * (CN.hit + 14) }, { e: A + f * XF.eBack, x: A + f * XF.pBack, esc: A - f * 6 }];
      const pk = cand.filter(o => o.x >= a.x0 + 40 && o.x <= a.x1 - 40).sort((u, v) => Math.abs(u.x - p.cx) - Math.abs(v.x - p.cx));
      const es = cand.filter(o => o.e >= a.x0 + 20 && o.e <= a.x1 - 20).sort((u, v) => Math.abs(u.esc - p.cx) - Math.abs(v.esc - p.cx));
      if (!pk.length || !es.length || Math.abs(pk[0].x - p.cx) > XF.walk * (T - XF.react)) return null;
      const n = Math.max(1, this.moons.length), lanes = [{ x: es[0].e }];
      if (n >= 2 && es[1]) lanes.push({ x: es[1].e });
      if (n >= 3 && Math.abs(p.cx - pk[0].x) > 90) lanes.push({ x: clamp(p.cx, a.x0 + 30, a.x1 - 30) });
      return { A, f, T, gy, mx: A, my: gy - XF.mH, lanes, pockets: pk.map(o => o.x), ang: 0 };
    }
    xfBegin() {
      const p = World.player, plan = this.xfPlan(p); if (!plan) return false;
      this.xf = plan; this.face = plan.f; this.setState('xfCast'); sfx('warn');
      if (!this.xfSaid && p) { this.xfSaid = true; UI.bubble(p, '정면 화살 + 위에서 달빛! 두 예고를 모두 피할 자리를 찾아!', 2.8); }
      return true;
    }
    xfFire() {
      const xf = this.xf, E = this.enrK();
      this.fireCone(xf.ang);
      for (const L of xf.lanes) {
        const an = Math.atan2(xf.gy - 31 - xf.my, L.x - xf.mx), e = World.add(new Bullet(xf.mx, xf.my, Math.cos(an) * XF.speed * E, Math.sin(an) * XF.speed * E, { r: 6, dmg: 1, life: XF.life / E, color: '#cfe2ff', draw: drawMoonArrow }));
        e.lonasOwn = true;
      }
      Audio2.tone(1900, .25, 'triangle', .08, 800); World.shake(3, .12);
    }
    // ----- 월식 장판 -----
    ecReady() { return this.phase2 && this.active && !this.down && this.grounded && this.eclCD <= 0 && this.horizonCD > EC.nearMark && !this.ecBusy() && !!World.player; }
    // 어두운 구간: 프로메가 서 있는 곳(좌우 w1) + 가능하면 다른 한 곳(w2). 밝은 구간은 프로메 바로 옆에 minLit 이상 항상 남는다
    ecPlan(px) {
      const a = this.arena, d1 = { x0: Math.max(a.x0, px - EC.w1), x1: Math.min(a.x1, px + EC.w1) }, bands = [d1];
      const L = d1.x0 - a.x0, R = a.x1 - d1.x1, side = R >= L ? 1 : -1, room = (side > 0 ? R : L) - EC.minLit - EC.w2;
      if (room > 20 && Math.random() < .8) {
        const off = rand(0, room);
        bands.push(side > 0 ? { x0: a.x1 - EC.w2 - off, x1: a.x1 - off } : { x0: a.x0 + off, x1: a.x0 + off + EC.w2 });
      }
      return bands;
    }
    ecStart(p) {
      this.eclCD = rand(EC.cd[0], EC.cd[1]); this.horizonCD = Math.max(this.horizonCD, 5); this.chainN = 0;
      this.ecl = World.add(new EclipseVeil(this.ecPlan(p.cx), this.groundY, this.arena, this.enr ? Math.max(EC.teleMin, EC.tele / EN.k) : EC.tele));
      this.facePlayer(); this.setState('ecCast'); sfx('warn'); Audio2.tone(300, 1.2, 'sine', .06, 120);
      if (!this.eclSaid) { this.eclSaid = true; UI.bubble(p, '월식! 어두워지는 구간은 느리고 점프도 못 해 — 밝은 곳으로 나가!', 2.8); }
    }
    startEnrage() {
      this.enr = true; this.enrFx = 1.1; sfx('warn'); sfx('boom'); World.shake(5, .3); UI.flash('#ff8aa0', .3); Audio2.tone(240, 1, 'sawtooth', .07, 700);
      Particles.burst(this.cx, this.cy, 24, { color: '#ff8aa0', glow: true, max: 340 }); UI.bubble(this, '…더는 기다려 주지 않아.', 2);
    }
    startBackstep() { this.backCD = 2.4; this.setState('backstep'); }

    // 화음 박자 표시: 타격 지점으로 좁혀 오는 고리(청록 → 흰색 + A) · 머리 위 성공 3칸
    drawChord(c, p) {
      const ch = this.chord, n = this.chordNext();
      c.save();
      if (n) {
        const d = (p.cx - n.cx) * n.dir, hx = p.cx - n.dir * 62, hy = this.lanes[0], on = d <= LY.win;
        if (d > 0 && d < 380) {
          for (const [w, col] of [[6, 'rgba(8,30,60,.85)'], [2.8, on ? '#ffffff' : '#7ff6ff']]) { c.strokeStyle = col; c.lineWidth = w; ell(c, hx, hy, 16, 16); c.stroke(); const rr = 16 + Math.max(0, d - LY.win) * .14; ell(c, hx, hy, rr, rr); c.stroke(); }
          if (on) { c.fillStyle = 'rgba(127,246,255,.55)'; ell(c, hx, hy, 15, 15); c.fill(); c.font = '900 20px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,30,60,.9)'; c.strokeText('A!', hx, hy - 26); c.fillStyle = '#ffffff'; c.fillText('A!', hx, hy - 26); }
        }
      }
      for (let i = 0; i < 3; i++) { c.fillStyle = i < ch.hits ? '#7ff6ff' : ch.broken ? '#6b7080' : 'rgba(20,30,70,.8)'; ell(c, p.cx - 24 + i * 24, p.y - 16, 8, 8); c.fill(); c.strokeStyle = '#0d1a4a'; c.lineWidth = 3; c.stroke(); }
      c.restore();
    }

    draw(c) {
      const night = World.lonasNight || 0;
      // 태양 블록 생성 예고: 하늘에서 내려오는 햇빛 기둥
      for (const q of this.pend) {
        const k = clamp(q.t / .65, 0, 1), cx = q.x + q.w / 2, top = World.cam.y - 20;
        c.save();
        c.fillStyle = `rgba(255,120,20,${.15 + .3 * k})`; c.fillRect(cx - 10 - 8 * k, top, 20 + 16 * k, q.y - top);
        c.strokeStyle = 'rgba(91,26,5,.9)'; c.lineWidth = 4; c.setLineDash([10, 8]); c.strokeRect(q.x, q.y - 4, q.w, 18); c.setLineDash([]);
        c.strokeStyle = `rgba(255,${220 + 30 * Math.sin(this.t * 30)},90,1)`; c.lineWidth = 2; c.strokeRect(q.x, q.y - 4, q.w, 18);
        c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,236,160,${.35 * k})`; c.fillRect(cx - 4, top, 8, q.y - top);
        c.restore();
      }
      // 태양 섬광 예고 (세로 안전 기둥)
      if (this.tele && this.tele.type === 'flash') drawFlashTele(c, this.groundY, clamp(this.st / HZ.tele, 0, 1), this.safeX, this.t, World.player);
      // 분노 돌진 예고: 프로메 발밑 높이에 낮음/높음 띠
      if (this.rageOn && this.state === 'rgTele' && this.rg && this.rg.lane) drawRageTele(c, this.arena, this.rg.lane, clamp(this.st / RG.tele, 0, 1), this.st >= RG.lock, this.rg.dir, this.t, World.player);
      // 급강하 예고선(예고 중) · 착탄 충격파
      const dvv = this.rageOn && this.rg && this.rg.dv;
      if (dvv && dvv.g && (this.state === 'rgDiveTele' || this.state === 'rgDive')) drawDiveTele(c, dvv, dvv.g, this.state === 'rgDive' ? 1 : clamp(this.st / RG.diveTele, 0, 1), this.state === 'rgDive' || this.st >= RG.diveTele - RG.diveLock, this.t, World.player);
      if (this.rageOn && this.rg && this.rg.shock && this.state === 'rgDiveLand') drawDiveShock(c, this.rg.shock);
      // 조준선 (빛의 화살 / 피톤의 독화살): 어두운 선 + 밝은 선 이중 선
      if (this.tele && this.tele.type === 'line') {
        const b = this.bowPos(), an = Math.atan2(this.tele.ty - b.y, this.tele.tx - b.x), poison = this.tele.col === 'poison';
        const lockT = poison ? .5 : .45, locked = this.st >= lockT, k = clamp(this.tele.t / .75, 0, 1);
        const rim = poison ? 'rgba(42,10,58,.85)' : 'rgba(91,26,5,.85)', hot = poison ? `rgba(190,255,80,${locked ? 1 : .6 + .3 * k})` : `rgba(255,${locked ? 250 : 200},${locked ? 200 : 60},${locked ? 1 : .6 + .3 * k})`;
        c.save(); c.setLineDash(locked ? [] : [12, 9]);
        for (const [w, col] of [[locked ? 7 : 5, rim], [locked ? 3.2 : 2, hot]]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(an) * 1800, b.y + Math.sin(an) * 1800); c.stroke();
        }
        c.setLineDash([]); c.restore();
      }
      // 리라 음표 경로 예고 (세 줄 / 화음은 청록 한 줄)
      if (this.state === 'lyreCast' && this.st < (this.chord ? LY.chordBeat : LY.beat)[2] + .05) {
        const x0 = this.px + this.lyreDir * 44, x1 = this.lyreDir > 0 ? this.arena.x1 : this.arena.x0;
        c.save(); c.setLineDash([6, 10]);
        for (let i = this.chord ? 2 : this.lyreN; i < 3; i++) for (const [w, col] of this.chord ? [[5, 'rgba(8,30,60,.7)'], [2.4, '#7ff6ff']] : [[4, 'rgba(91,26,5,.6)'], [1.8, 'rgba(255,226,120,.95)']]) {
          c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, this.lanes[i]); c.lineTo(x1, this.lanes[i]); c.stroke();
        }
        c.setLineDash([]); c.restore();
      }
      if (this.chord && !this.chord.sent && World.player) this.drawChord(c, World.player);
      // 2페이즈 예고: 원뿔 화살 부채꼴(주황빛) · 교차 사격(정면 원뿔 + 위에서 달빛 줄, 줄은 파랑)
      if (this.grounded && this.state === 'coneDraw') drawConeTele(c, this.bowPos(), this.coneAng, clamp(this.st / this.cT(CN.tele), 0, 1), this.t, '255,140,110', null);
      if (this.grounded && this.state === 'xfCast' && this.xf) {
        const xf = this.xf, k = clamp(this.st / xf.T, 0, 1);
        drawConeTele(c, this.bowPos(), xf.ang, k, this.t, '255,140,110', '정면 화살');
        drawXfLanes(c, xf, k, this.st >= xf.T - .3, this.t);
      }
      // 격앙: 붉은 기운 고리 (체력 25% 이하) + 전환 순간 퍼지는 고리
      if (this.enr && this.grounded && !this.down) {
        const pu = .5 + .5 * Math.sin(this.t * 9), ex = this.px, ey = this.fy - 44;
        c.save(); c.lineWidth = 4; c.strokeStyle = `rgba(255,90,120,${.35 + .3 * pu})`; ell(c, ex, ey, 40 + 4 * pu, 58 + 4 * pu); c.stroke();
        c.lineWidth = 2; c.strokeStyle = `rgba(255,200,210,${.5 + .3 * pu})`; ell(c, ex, ey, 34, 52); c.stroke();
        if (this.enrFx > 0) { const k = 1 - this.enrFx / 1.1; c.lineWidth = 7 * (1 - k); c.strokeStyle = `rgba(255,120,150,${1 - k})`; ell(c, ex, ey, 40 + 220 * k, 58 + 160 * k); c.stroke(); }
        c.restore();
      }
      // 신탁 문양 (다음 공격 예고)
      if (this.oracle) drawOracle(c, this.px, this.fy - 118, this.oracle.nm, this.oracle.t / .55, this.t);
      // 그림자
      const hgt = this.groundY - this.fy;
      c.fillStyle = `rgba(0,0,0,${clamp(.28 - hgt / 1200, .06, .28)})`;
      ell(c, this.px, this.groundY, clamp(40 - hgt / 12, 16, 40), 5); c.fill();
      const st = { t: this.t, draw: this.drawK, night, run: this.grounded && this.running && this.onGround, cast: this.cast, down: this.down || this.state === 'mkStun', flash: this.flashT > 0 };
      const tilted = !this.grounded && Math.abs(this.tilt) > .001, g0 = this.rg && this.rg.dv && this.rg.dv.g;
      if (this.rageOn && this.state === 'rgDive' && g0) { const o = dvLoc({ x: this.px, y: this.fy }, g0.a, this.rg.dv.d, -40, 2); drawDiveTail(c, o.x, o.y, g0.ux, g0.uy, this.t, 1); }
      if (tilted) { c.save(); c.translate(this.px, this.fy); c.rotate(this.tilt); }
      drawLonas(c, tilted ? 0 : this.px, tilted ? 0 : this.fy, this.face, st);
      if (tilted) c.restore();
      if (this.state === 'rgDash' && this.rg) { // 돌진 속도선 (뒤쪽으로 흐르는 빛 줄기)
        const d = this.rg.dir, bx = this.rgBox();
        for (let i = 0; i < 6; i++) {
          const yy = bx.y + 5 + i * 10.5, len = 160 + hr(i + 3) * 160, x0 = this.px - d * (RG.boxX0 * -1 + 4), x1 = x0 - d * len;
          const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(255,200,90,.7)'); g.addColorStop(1, 'rgba(255,120,30,0)');
          c.fillStyle = g; c.fillRect(Math.min(x0, x1), yy, len, 3);
        }
      }
      if (!this.grounded || this.state === 'transform') {
        if (tilted) { c.save(); c.translate(this.px, this.fy); c.rotate(this.tilt); }
        drawChariot(c, tilted ? 0 : this.px, tilted ? 0 : this.fy, this.face, this.t, this.chAlpha, this.chGlow, this.flame);
        if (tilted) c.restore();
      }
      // 2페이즈 초승달 · 모이는 빛 · 합쳐진 태양 (합체: 모이기 → 원 → 황금빛이 차오름)
      if (this.state === 'sunMerge') { const kg = clamp(this.st / MN.gather, 0, 1), kr = clamp((this.st - MN.gather) / MN.ring, 0, 1); drawSunFx(c, this.sunPos.x, this.sunPos.y, 6 + 6 * kg + 22 * easeInOut(kr), .15 * kg + .75 * kr, this.t); }
      for (const m of this.moons) {
        if (m.arc < 1) { c.save(); c.globalAlpha *= 1 - m.arc; drawMoon(c, m.x, m.y, 24, m.rot, this.state === 'sunMerge' ? 0 : m.glow, this.t); c.restore(); }
        if (m.arc > 0 && this.sunPos) { c.save(); c.globalAlpha *= m.arc; drawMoonArc(c, this.sunPos.x, this.sunPos.y, MN.ringR, m.th, Math.PI * 2 / MN.max, 20, m.glow); c.restore(); }
      }
      if (this.sun) { const k = this.sun.t / MN.sun; drawSunFx(c, this.sun.x, this.sun.y, 58 * (1 + .3 * easeOut(clamp(k * 3, 0, 1))), 1 - clamp((k - .25) / .75, 0, 1), this.t); }
    }
  }

  Lonas.RG = RG; Lonas.MN = MN; Lonas.CH = CH; Lonas.CN = CN; Lonas.ML = ML; Lonas.XF = XF; Lonas.EC = EC; Lonas.EN = EN; // QA 가 상수를 읽고 구성을 바꿔 볼 수 있게

  // 월식 장판: 어두운 구간 안의 프로메는 느려지고(stickyT: 이동 절반 · 점프 낮음), 점프 속도는 EC.vyCap 으로 눌리고, 활공이 막힌다. 대시 · 피해는 그대로.
  const playerUpdateLonas = Player.prototype.update;
  Player.prototype.update = function (dt) {
    const b = World.boss, v = b instanceof Lonas && b.active && !b.down && b.ecl, dark = !!v && !v.dead && v.holds(this.cx);
    if (dark) this.stickyT = Math.max(this.stickyT || 0, EC.sticky);
    playerUpdateLonas.call(this, dt);
    if (dark) {
      this.glide = false; this.glideArmed = false;
      if (this.vy < -EC.vyCap) this.vy = -EC.vyCap;
      if (Math.random() < dt * 8) Particles.add({ x: this.cx + rand(-10, 10), y: this.feet - rand(0, 20), vy: -rand(10, 30), life: .5, size: 3, color: '#7f98c4' });
    }
  };

  // ---------- 테마: 제니스 (밝은 지상 낙원 / 달빛 밤) ----------
  const STONES = [['#4be37f', .18, .2], ['#ffd65a', .34, .12], ['#ff5d6c', .66, .14], ['#2b3a8f', .82, .22], ['#5aa8ff', .5, .07]];
  let cloudSpr = null;
  function getClouds() {
    if (cloudSpr) return cloudSpr;
    cloudSpr = [];
    for (let i = 0; i < 3; i++) {
      const cv = document.createElement('canvas'); cv.width = 360; cv.height = 140;
      const x = cv.getContext('2d');
      for (let j = 0; j < 9; j++) {
        const cx = 60 + hr(i * 20 + j) * 240, cy = 70 + (hr(i * 20 + j + 5) - .5) * 40, r = 30 + hr(i * 20 + j + 9) * 34;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.7, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      }
      cloudSpr.push(cv);
    }
    return cloudSpr;
  }
  function tower(c, x, base, h, w, col, dome, n) {
    c.fillStyle = col; c.fillRect(x - w / 2, base - h, w, h);
    c.fillStyle = dome; c.beginPath(); c.arc(x, base - h, w / 2 + 2, Math.PI, 0); c.fill();
    c.fillRect(x - 1, base - h - w / 2 - 12, 2, 12);
    c.fillStyle = n > .5 ? `rgba(255,230,160,${.5 * n})` : 'rgba(120,150,190,.25)';
    for (let i = 0; i < 3; i++) c.fillRect(x - 2, base - h + 10 + i * 18, 4, 8);
  }

  // 태양 블록(페이즈 1): 짙은 윤곽 + 황금빛 돌 + 태양 문양. 불타기 직전에는 균열 · 아지랑이 · 깜빡임. 달석(페이즈 2 이후 영구): 은청색 석판 + 초승달.
  function drawSunBlock(c, o, t) {
    const x = o.x, y = o.y, w = o.w, cx = x + w / 2, k = o.spawnK === undefined ? 1 : o.spawnK;
    c.save();
    if (o.moon) {
      c.fillStyle = 'rgba(160,190,255,.25)'; ell(c, cx, y + 26, w * .5, 8); c.fill();
      const g = c.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#f1f6ff'); g.addColorStop(1, '#8aa0d8');
      c.fillStyle = g; rrect(c, x, y, w, 14, 5); c.fill();
      c.strokeStyle = '#0d1a4a'; c.lineWidth = 2.5; rrect(c, x, y, w, 14, 5); c.stroke();
      c.fillStyle = '#7f98d8'; c.beginPath(); c.moveTo(x + 10, y + 14); c.lineTo(x + w - 10, y + 14); c.lineTo(cx, y + 34); c.closePath(); c.fill();
      c.strokeStyle = '#0d1a4a'; c.lineWidth = 2; c.stroke();
      // 초승달 문양
      c.fillStyle = '#0d1a4a'; ell(c, cx, y + 7, 4.4, 4.4); c.fill(); c.fillStyle = '#e8f0ff'; ell(c, cx - .8, y + 7, 3.2, 3.2); c.fill(); c.fillStyle = '#8aa0d8'; ell(c, cx + 1.4, y + 6.4, 2.8, 2.8); c.fill();
      drawCrystal(c, cx, y + 30 + Math.sin(t * 2 + x) * 3, 6, '#9fc3ff', t);
      c.restore(); return;
    }
    const burn = o.burn || 0, flash = burn > 0 ? .5 + .5 * Math.sin(t * (14 + 14 * burn)) : 0;
    c.globalAlpha = .2 + .8 * k; c.translate(cx, y + 7); c.scale(.85 + .15 * k, .85 + .15 * k); c.translate(-cx, -(y + 7));
    // 햇빛 기둥 (불타는 중): 하늘에서 블록으로 모이는 빛
    if (burn > 0) {
      const top = (World.cam ? World.cam.y : 0) - 20;
      c.save(); c.fillStyle = `rgba(255,${150 - 60 * burn},20,${.12 + .28 * burn})`; c.fillRect(cx - 14, top, 28, y - top);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,236,170,${.3 * burn})`; c.fillRect(cx - 4, top, 8, y - top); c.restore();
    }
    c.fillStyle = 'rgba(255,120,20,.18)'; ell(c, cx, y + 26, w * .45, 7); c.fill();
    const hot = clamp(burn, 0, 1), g = c.createLinearGradient(0, y, 0, y + 14);
    g.addColorStop(0, mix('#fff0b8', '#ff9a50', hot)); g.addColorStop(1, mix('#e49a2a', '#d4301a', hot));
    c.fillStyle = g; rrect(c, x, y, w, 14, 5); c.fill();
    c.strokeStyle = '#5b1a05'; c.lineWidth = 3; rrect(c, x, y, w, 14, 5); c.stroke();
    c.fillStyle = mix('#c88a2a', '#8a2410', hot); c.beginPath(); c.moveTo(x + 10, y + 14); c.lineTo(x + w - 10, y + 14); c.lineTo(cx, y + 34); c.closePath(); c.fill();
    c.strokeStyle = '#5b1a05'; c.lineWidth = 2.4; c.stroke();
    // 태양 문양
    c.strokeStyle = '#7a3a08'; c.fillStyle = '#7a3a08'; c.lineWidth = 1.6; ell(c, cx, y + 7, 3, 3); c.fill();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t * .6; c.beginPath(); c.moveTo(cx + Math.cos(a) * 4.5, y + 7 + Math.sin(a) * 4.5); c.lineTo(cx + Math.cos(a) * 6.5, y + 7 + Math.sin(a) * 6.5); c.stroke(); }
    if (burn > 0) {
      // 균열 + 붉은 발광 + 깜빡임 + 아지랑이
      c.strokeStyle = `rgba(255,${200 - 120 * burn},40,${.5 + .5 * burn})`; c.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const bx = x + w * (.15 + .22 * i); c.beginPath(); c.moveTo(bx, y); c.lineTo(bx + 5, y + 5); c.lineTo(bx - 3, y + 9); c.lineTo(bx + 4, y + 14); c.stroke(); }
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,${120 + 80 * flash},30,${.25 * burn + .35 * burn * flash})`; rrect(c, x, y, w, 14, 5); c.fill(); c.restore();
      c.strokeStyle = `rgba(255,150,40,${.5 * burn})`; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { c.beginPath(); for (let j = 0; j <= 10; j++) { const px = x + 6 + j * (w - 12) / 10, py = y - 8 - i * 8 + Math.sin(t * 9 + j * .9 + i) * 3; j ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    } else drawCrystal(c, cx, y + 30 + Math.sin(t * 2 + x) * 3, 6, '#ff9a1a', t);
    c.restore();
  }

  THEMES.zenith = {
    bg(c, cam, t, lv, world) {
      const n = (world && world.lonasNight) || 0;
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, mix('#6db6ff', '#060b22', n)); g.addColorStop(.55, mix('#bfe6ff', '#18234d', n)); g.addColorStop(1, mix('#fff2d4', '#34406e', n));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 태양
      if (n < 1) {
        const sx = W * .8 - cam.x * .02, sy = 118;
        c.save(); c.globalAlpha = 1 - n; c.globalCompositeOperation = 'lighter';
        const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 220); sg.addColorStop(0, 'rgba(255,250,220,.9)'); sg.addColorStop(.25, 'rgba(255,230,150,.45)'); sg.addColorStop(1, 'rgba(255,230,150,0)');
        c.fillStyle = sg; c.fillRect(sx - 220, sy - 220, 440, 440);
        c.translate(sx, sy); c.rotate(t * .05); c.strokeStyle = 'rgba(255,240,190,.25)'; c.lineWidth = 10;
        for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(60, 0); c.lineTo(180, 0); c.stroke(); }
        c.restore();
        c.save(); c.globalAlpha = 1 - n; c.fillStyle = '#fffbe8'; ell(c, sx, sy, 44, 44); c.fill(); c.restore();
      }
      // 별 · 달
      if (n > 0) {
        c.save(); c.globalAlpha = n;
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 110; i++) { const x = hr(i) * W, y = hr(i + 300) * H * .62; c.globalAlpha = n * (.3 + .7 * Math.abs(Math.sin(t * (.5 + hr(i + 7)) + i))); c.fillRect(x, y, 1.6, 1.6); }
        c.globalAlpha = n;
        const mx = W * .24 - cam.x * .02, my = 132;
        const mg = c.createRadialGradient(mx, my, 0, mx, my, 200); mg.addColorStop(0, 'rgba(220,232,255,.55)'); mg.addColorStop(1, 'rgba(220,232,255,0)');
        c.fillStyle = mg; c.fillRect(mx - 200, my - 200, 400, 400);
        c.fillStyle = '#eef3ff'; ell(c, mx, my, 68, 68); c.fill();
        c.fillStyle = 'rgba(170,185,220,.35)'; ell(c, mx - 18, my - 10, 14, 12); c.fill(); ell(c, mx + 20, my + 16, 10, 9); c.fill(); ell(c, mx + 8, my - 26, 7, 6); c.fill();
        c.restore();
      }
      // 구름
      const cl = getClouds();
      for (let i = 0; i < 7; i++) {
        const spd = 6 + hr(i + 50) * 10, par = .05 + hr(i + 60) * .1;
        const x = ((hr(i + 40) * (W + 500) + t * spd - cam.x * par) % (W + 500) + W + 500) % (W + 500) - 380;
        const y = 60 + hr(i + 70) * 260;
        c.globalAlpha = (1 - n) * .85 + n * .25;
        c.drawImage(cl[i % 3], x, y, 360 * (.8 + hr(i) * .6), 140 * (.8 + hr(i) * .6));
      }
      c.globalAlpha = 1;
      // 부유석 다섯
      STONES.forEach(([col, fx, fy], i) => {
        const x = fx * W - cam.x * .06, y = fy * H + Math.sin(t * 1.2 + i) * 8;
        drawCrystal(c, x, y, i === 4 ? 20 : 13, col, t);
      });
      // 먼 공중 건축물 (패럴랙스)
      const far = mix('#f6f1e4', '#4f5c86', n), farD = mix('#e5c46a', '#8a9ccc', n);
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 420 + 160 - cam.x * .15) % 2520 + 2520) % 2520 - 260, by = 330 + hr(i + 90) * 50;
        c.fillStyle = mix('#dfe9f2', '#2a3560', n);
        c.beginPath(); c.moveTo(bx - 120, by); c.lineTo(bx + 120, by); c.lineTo(bx + 60, by + 46); c.lineTo(bx - 60, by + 46); c.closePath(); c.fill();
        tower(c, bx - 40, by, 70 + hr(i) * 40, 22, far, farD, n);
        tower(c, bx + 30, by, 110 + hr(i + 3) * 50, 28, far, farD, n);
        tower(c, bx + 80, by, 50, 18, far, farD, n);
      }
      // 중경: 정원 · 열주
      const base = (lv.ground || 600) - cam.y;
      const tree = mix('#7fd18b', '#28435a', n), trunk = mix('#b08a5a', '#3a3f55', n), col = mix('#ffffff', '#7e8bb4', n);
      for (let i = 0; i < 14; i++) {
        const x = ((i * 210 + 60 - cam.x * .45) % 2940 + 2940) % 2940 - 200;
        if (i % 3 === 0) {
          c.fillStyle = col; for (let k = 0; k < 4; k++) c.fillRect(x + k * 26, base - 150, 10, 150);
          c.fillRect(x - 6, base - 160, 100, 12);
          c.fillStyle = mix('#e8c770', '#8696c4', n); c.fillRect(x - 6, base - 150, 100, 3);
        } else {
          c.fillStyle = trunk; c.fillRect(x + 36, base - 70, 8, 70);
          c.fillStyle = tree; ell(c, x + 40, base - 90, 34 + hr(i) * 10, 30); c.fill(); ell(c, x + 22, base - 72, 22, 18); c.fill(); ell(c, x + 58, base - 74, 22, 18); c.fill();
          if (n < .5) { c.fillStyle = 'rgba(255,170,200,.8)'; for (let k = 0; k < 5; k++) { ell(c, x + 20 + hr(i * 9 + k) * 44, base - 110 + hr(i * 7 + k) * 40, 2.2, 2.2); c.fill(); } }
        }
      }
      // 낮은 정원 산울타리
      c.fillStyle = mix('#5fb873', '#1d3346', n);
      c.fillRect(0, base - 26, W, 26);
      for (let x = -((cam.x * .6) % 40); x < W; x += 40) { ell(c, x + 20, base - 26, 24, 12); c.fill(); }
    },
    world(c, cam, t, lv, world) {
      const n = (world && world.lonasNight) || 0;
      const x0 = cam.x - 40, x1 = cam.x + W + 40;
      for (const s of world.solids) {
        if (s.x + s.w < x0 || s.x > x1) continue;
        const ground = s.y === lv.ground && s.h > 200;
        const L = Math.max(s.x, x0), R = Math.min(s.x + s.w, x1), hh = ground ? Math.min(s.h, H) : s.h;
        const g = c.createLinearGradient(0, s.y, 0, s.y + hh);
        g.addColorStop(0, mix('#f3ecdc', '#5d6a94', n)); g.addColorStop(1, mix('#b7a989', '#252e4c', n));
        c.fillStyle = g; c.fillRect(L, s.y, R - L, hh);
        c.fillStyle = mix('#fffaf0', '#9fb0dc', n); c.fillRect(L, s.y, R - L, ground ? 10 : 6);
        c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.fillRect(L, s.y + (ground ? 10 : 6), R - L, 3);
        if (ground) {
          c.strokeStyle = mix('#cbbd9c', '#3a4570', n); c.lineWidth = 1;
          for (let x = Math.floor(L / 64) * 64; x < R; x += 64) {
            c.beginPath(); c.moveTo(x, s.y + 13); c.lineTo(x, s.y + 60); c.stroke();
            c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.beginPath(); c.moveTo(x + 32, s.y + 26); c.lineTo(x + 38, s.y + 32); c.lineTo(x + 32, s.y + 38); c.lineTo(x + 26, s.y + 32); c.fill();
          }
          // 꽃
          for (let x = Math.floor(L / 46) * 46; x < R; x += 46) {
            const i = Math.round(x / 46);
            if (hr(i) < .45) { c.fillStyle = ['#ff9ec4', '#fff2a8', '#b7e3ff'][i % 3]; ell(c, x + hr(i + 4) * 30, s.y - 3, 3, 3); c.fill(); c.fillStyle = '#6cc27e'; c.fillRect(x + hr(i + 4) * 30 - .5, s.y - 2, 1, 4); }
          }
        } else { c.strokeStyle = mix('#e2b84a', '#a9c2ec', n); c.lineWidth = 2; c.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2); }
      }
      for (const o of world.oneway) {
        if (o.x + o.w < x0 || o.x > x1) continue;
        if (o.sunBlk) { drawSunBlock(c, o, t); continue; }
        // 떠 있는 대리석 발판 + 노란 부유석
        c.fillStyle = 'rgba(0,0,0,.12)'; ell(c, o.x + o.w / 2, o.y + 30, o.w * .4, 5); c.fill();
        c.fillStyle = mix('#fbf6ea', '#8a99c6', n); rrect(c, o.x, o.y, o.w, 14, 5); c.fill();
        c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.fillRect(o.x + 4, o.y + 10, o.w - 8, 3);
        c.fillStyle = mix('#d9cdb0', '#4c5a86', n); c.beginPath(); c.moveTo(o.x + 10, o.y + 14); c.lineTo(o.x + o.w - 10, o.y + 14); c.lineTo(o.x + o.w / 2, o.y + 34); c.closePath(); c.fill();
        drawCrystal(c, o.x + o.w / 2, o.y + 30 + Math.sin(t * 2 + o.x) * 3, 6, '#ffd65a', t);
      }
      for (const l of world.ladders) { c.fillStyle = mix('#e2b84a', '#a9c2ec', n); c.fillRect(l.x + 4, l.y, 4, l.h); c.fillRect(l.x + l.w - 8, l.y, 4, l.h); for (let y = l.y + 10; y < l.y + l.h; y += 20) c.fillRect(l.x + 4, y, l.w - 8, 3); }
    },
    fg(c, cam, t, lv, world) {
      const n = (world && world.lonasNight) || 0;
      const lb = world && world.boss; if (lb instanceof Lonas && lb.showBar && lb.active && !lb.down) drawRageGauge(c, lb); // 분노 게이지 HUD (화면 좌표)
      if (n < 1) {
        c.save(); c.globalAlpha = (1 - n) * .5; c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(W, 0, W * .4, H * .7); g.addColorStop(0, 'rgba(255,240,190,.35)'); g.addColorStop(1, 'rgba(255,240,190,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
      }
      if (n > 0) {
        const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H);
        g.addColorStop(0, 'rgba(10,20,60,0)'); g.addColorStop(1, `rgba(10,20,60,${.45 * n})`);
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
    },
  };

  // ---------- 보스 선택용 초상화: 아폴로와 아르테미스가 등을 맞대고 서 있다 (폭 약 ±54 · 높이 약 90, 발밑 기준) ----------
  // 다른 보스와 같은 단순한 스타일(drawLonas)로 그린다. 아폴로(낮)는 왼쪽을, 아르테미스(밤)는 오른쪽을 보며 등이 맞닿아 있다.
  function drawTwinPortrait(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    // 은은한 해 · 달 문장 (왼쪽은 따뜻하게, 오른쪽은 차갑게)
    c.save(); c.beginPath(); c.arc(0, -46, 44, 0, Math.PI * 2); c.clip();
    const lg = c.createLinearGradient(-44, 0, 44, 0); lg.addColorStop(0, 'rgba(255,214,110,.26)'); lg.addColorStop(.5, 'rgba(255,255,255,.08)'); lg.addColorStop(1, 'rgba(150,185,255,.28)');
    c.fillStyle = lg; c.fillRect(-44, -90, 88, 88); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -46, 44, 0, Math.PI * 2); c.stroke();
    // 바닥 그림자
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 0, 1, 40, 4.5); c.fill();
    const k = 1.15, off = 17;
    c.save(); c.translate(-off, Math.sin(t * 2) * .8); c.scale(k, k); drawLonas(c, 0, 0, -1, { t, night: 0 }); c.restore();
    c.save(); c.translate(off, Math.sin(t * 2 + 1.6) * .8); c.scale(k, k); drawLonas(c, 0, 0, 1, { t: t + 1.3, night: 1 }); c.restore();
    // 황금 리라: 등 뒤 리라는 맞댄 자세에서 아르테미스에게 가려지므로, 초상에서는 아폴로 머리 왼쪽 위에 띄운다
    c.save(); c.translate(-42, -86 + Math.sin(t * 2) * 1.2); c.rotate(-.25); c.strokeStyle = '#7a4a10'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-7, -11); c.quadraticCurveTo(-13, 3, -4, 12); c.moveTo(7, -11); c.quadraticCurveTo(13, 3, 4, 12); c.moveTo(-7, -11); c.lineTo(7, -11); c.stroke();
    c.strokeStyle = '#ffd65a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .9;
    for (const sx of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(sx, -11); c.lineTo(sx * .6, 11); c.stroke(); }
    c.restore();
    c.restore();
  }

  // ---------- 대화 초상화 ----------
  SPK.lonas = { name: '로나스', color: '#ffd65a', head: (c) => drawLonas(c, 0, 66, 1, { t: G.t, night: World.lonasNight || 0 }) };

  // ---------- 등록 ----------
  BOSSES.lonas = {
    id: 'lonas', order: 2, name: '로나스', title: '데미우르고스 로나스', ref: '아폴로 / 아르테미스', place: '제니스 · 물류 선착장',
    desc: '쌍둥이 신 아폴로와 아르테미스. 태양 마차에서 화살·독화살·리라 음표를 쏘고(리라 화음은 박자에 맞춰 A 를 3번 치면 되돌아간다), 가끔 하늘 전체가 번쩍일 때는 세로 초록 기둥 안으로 들어가야 한다. 힘이 절반으로 꺾이면 달빛 아래 땅으로 내려온다. 하늘에 생기는 태양 블록은 곧 불타 사라진다. 피격할 때마다 분노 게이지가 차올라, 1페이즈에서 5칸이 차면 마차가 3번 돌진하고(하늘에서 대각선으로 내려박는 돌진 2번은 예고선 옆으로 벗어나거나 대시, 가로 돌진은 낮으면 점프·높으면 ↓ 엎드리기, 대시로도 통과) 끝나면 크게 비틀거린다. 2페이즈의 달 사냥꾼 표적은 멈추면 벗어나고, 아르테미스를 범위에 넣으면 자기 화살에 맞는다. 2페이즈는 3칸마다 초승달이 하나 생겨 천천히 시계방향으로 공전하며 한 바퀴 돌 때마다 화살을 쏘고, 셋이 모여 원을 이룬 뒤 태양이 되어 로나스가 체력 75%로 1페이즈에 돌아온다. 게이지는 15초 동안 맞지 않으면 줄어든다.',
    stars: 3, theme: 'zenith', music: 'boss', spawnX: 1150, color: '#ffd65a',
    cls: () => Lonas,
    portrait: (c, x, y, s = 1) => drawTwinPortrait(c, x, y, s, G.t),
    intro: [
      ['lonas', '...왔구나, 프로메. 네가 여기 서 있는 결말도, 나는 이미 보았어.'],
      ['lonas', '너는 적이 아니야. 교정이 필요한 오류일 뿐. 화살 몇 대면 충분하겠지.'],
    ],
    outro: [
      ['lonas', '...이상하네. 이 결말은, 본 적이 없는데.'],
      ['lonas', '프로메. 너는 정말로... 오류일까?'],
    ],
    level: { oneway: [[340, 440, 170], [1090, 440, 170], [700, 330, 200]] },
  };
})();

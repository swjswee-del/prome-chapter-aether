'use strict';
// ===== 적 캐릭터 그래픽: 판도라 로봇 · 정찰 드론 =====
// art.js 의 drawPandora / drawDrone 을 덮어쓴다 (나중에 로드되는 선언이 우선).
// 공통 스타일: 어두운 남색 외곽선(1.5px) + 3톤 셀 셰이딩(기본/그늘/하이라이트, 빛은 화면 좌상단) + 최소한의 패널 라인 · 리벳.
// 평상시 색은 차분하게, 원색(ALERT · 주황)은 공격 예고에만 쓴다.
// 좌표: 판도라는 발밑 중앙(0,0)이 기준, +x 가 바라보는 방향. 드론은 중심 기준.
const EnemyArt = (() => {
  const LINE = 'rgba(28,31,51,.88)';
  const ALERT = '#ff3d4f'; // 예고(충전·베기) 전용 선명한 적색
  const STEEL = { base: '#d0d5df', shade: '#a2aabc', deep: '#7f889c', hi: '#e6e9f0', joint: '#434a5a', jointD: '#2b303e', line: LINE, glow: '#d9515f', visor: '#141828', holo: false };
  const HOLO = { base: 'rgba(70,200,230,.42)', shade: 'rgba(40,160,205,.52)', deep: 'rgba(25,125,180,.62)', hi: 'rgba(200,244,248,.66)', joint: 'rgba(60,190,225,.66)', jointD: 'rgba(30,140,195,.76)', line: '#1d86ad', glow: '#64d6e6', visor: 'rgba(8,60,80,.82)', holo: true };
  let FACE = 1; // 화면 기준 빛 방향 유지용 (그늘은 화면 오른쪽 아래)

  const ease = k => 1 - Math.pow(1 - k, 3);

  // 둥근 사각 파트 + 셀 셰이딩 (그늘: 아래·화면 오른쪽, 하이라이트: 윗면). 클리핑 없이 안쪽 둥근 사각형으로 표현해 가볍다.
  function shaded(c, x, y, w, h, r, P, o = {}) {
    rrect(c, x, y, w, h, r); c.fillStyle = P.base; c.fill();
    const rr = Math.min(r, h * .45, w * .45), pad = 1;
    c.fillStyle = P.shade;                                  // 그늘: 아래 + 화면 오른쪽 가장자리
    rrect(c, x + pad, y + h * .58, w - pad * 2, h * .42 - pad, rr); c.fill();
    const sw = Math.max(2.2, w * .2);
    if (FACE > 0) rrect(c, x + w - sw, y + pad + h * .12, sw - pad, h * .76, rr); else rrect(c, x + pad, y + pad + h * .12, sw - pad, h * .76, rr);
    c.fill();
    c.fillStyle = P.hi;                                     // 하이라이트: 윗면
    rrect(c, x + pad + 1, y + pad, w - pad * 2 - 2, Math.max(1.4, h * .13), Math.min(rr, 1.5)); c.fill();
    if (o.deepBottom) { c.fillStyle = P.deep; c.fillRect(x + 2, y + h - 3, w - 4, 2); }
    rrect(c, x, y, w, h, r); c.strokeStyle = P.line; c.lineWidth = 1.5; c.stroke();
  }
  // 캡슐형 팔다리 (x1,y1 → x2,y2)
  function limb(c, x1, y1, x2, y2, w, P, joint) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, ang = Math.atan2(y2 - y1, x2 - x1);
    c.save(); c.translate(x1, y1); c.rotate(ang);
    rrect(c, -w * .5, -w / 2, len + w, w, w * .42); c.fillStyle = joint ? P.joint : P.shade; c.fill();
    c.fillStyle = joint ? P.jointD : P.base; c.fillRect(-w * .1, -w / 2 + 1, len + w * .2, w * .34);
    rrect(c, -w * .5, -w / 2, len + w, w, w * .42); c.strokeStyle = P.line; c.lineWidth = 1.4; c.stroke();
    c.restore();
  }
  function bolt(c, x, y, r, P) { // 리벳 · 관절 볼트
    c.fillStyle = P.jointD; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
    c.fillStyle = P.hi; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .38, 0, 6.3); c.fill();
  }

  // ----- 마그네틱 베리어: 육각 격자 물결 -----
  const HEX = []; (() => { const R = 8, dx = R * 1.73, dy = R * 1.5; for (let r = -6; r <= 6; r++) for (let q = -6; q <= 6; q++) { const x = q * dx + (r & 1 ? dx / 2 : 0), y = r * dy; if ((x / 30) ** 2 + (y / 38) ** 2 < .92) HEX.push([x, y]); } })();
  function barrier(c, t) {
    c.save(); c.translate(0, -30);
    const pulse = .5 + .5 * Math.sin(t * 2.4);
    c.fillStyle = `rgba(90,150,255,${.025 + .03 * pulse})`; ell(c, 0, 0, 31, 39); c.fill();
    c.strokeStyle = `rgba(150,200,255,${.28 + .18 * pulse})`; c.lineWidth = 1.6; ell(c, 0, 0, 31, 39); c.stroke();
    c.lineWidth = 1;
    const buckets = [[], [], []];
    for (const [x, y] of HEX) { const d = Math.hypot(x, y * .8), wv = .5 + .5 * Math.sin(d * .2 - t * 3.4); buckets[wv > .8 ? 2 : wv > .5 ? 1 : 0].push([x, y]); }
    const al = [.07, .13, .26];
    for (let b = 0; b < 3; b++) {
      c.strokeStyle = `rgba(170,215,255,${al[b]})`; c.beginPath();
      for (const [x, y] of buckets[b]) for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3, px = x + Math.cos(an) * 7, py = y + Math.sin(an) * 7; i ? c.lineTo(px, py) : c.moveTo(px, py); if (i === 5) c.lineTo(x + Math.cos(Math.PI / 6) * 7, y + Math.sin(Math.PI / 6) * 7); }
      c.stroke();
    }
    c.restore();
  }

  // ===================== 판도라 로봇 =====================
  function pandora(c, x, y, face, st) {
    if (st.flash) return drawFiltered(c, 'brightness(2.5)', x - 110, y - 150, 220, 180, g => pandora(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, holo = !!st.holo, P = holo ? HOLO : STEEL;
    const walk = !!st.walk, charge = !!st.charge, atk = st.atk || 0, elite = !!st.elite;
    FACE = face;
    c.save(); c.translate(x, y); c.scale(face, 1);
    if (holo) { c.globalAlpha = .92;if (Math.sin(t * 7.3) > .955 || Math.sin(t * 2.9) > .985) c.translate(Math.sin(t * 91) * 2, 0); } // 홀로그램 글리치
    const ph = t * 10, sw = Math.sin(ph);
    const bob = walk ? Math.abs(sw) * 1.6 : Math.sin(t * 2) * .5;
    const crouch = charge ? 2.2 : 0;
    const lean = (walk ? .04 : 0) + atk * .12 - (charge ? .05 : 0);
    const eyeFlare = charge ? 1 : .55 + Math.sin(t * 4.2) * .15;
    // 서보 떨림 (대기 중 가끔 머리가 움찔)
    const tw = Math.max(0, Math.sin(t * 1.3) * Math.sin(t * 3.1) - .72) * 5;

    // 홀로그램 투영 링
    if (holo) {
      c.strokeStyle = `rgba(95,243,255,${.5 + .3 * Math.sin(t * 6)})`; c.lineWidth = 1.5; ell(c, 0, 1, 24, 5); c.stroke();
      c.strokeStyle = 'rgba(95,243,255,.25)'; ell(c, 0, 1, 15 + Math.sin(t * 4) * 3, 3); c.stroke();
    }

    // ---- 다리 (뒤 다리가 더 어둡다) ----
    const legs = [[-8, ph + Math.PI, true], [8, ph, false]];
    for (const [hx, p, far] of legs) {
      const fx = walk ? Math.sin(p) * 9 : 0, lift = walk ? Math.max(0, Math.cos(p)) * 5 : 0;
      const idle = walk ? 0 : Math.sin(t * 1.7 + hx) * .4;
      const hipY = -18 - bob * .5 + crouch * .5, footX = hx + fx, footY = -lift;
      const kneeX = hx + fx * .45 + 6, kneeY = -9.5 - lift * .5 + crouch * .3;
      const LP = far ? { ...P, base: P.shade, shade: P.deep, hi: P.base } : P;
      limb(c, hx, hipY, kneeX, kneeY, 7, LP, true);               // 허벅지
      limb(c, kneeX, kneeY, footX, footY - 3 + idle, 6, LP, false); // 정강이
      bolt(c, kneeX, kneeY, 2.6, LP);
      shaded(c, footX - 6 + 1, footY - 3.5, 12, 4.5, 2, LP);        // 발판
    }

    // ---- 상체 (골반을 축으로 기울인다) ----
    c.save(); c.translate(0, -18 - bob + crouch); c.rotate(lean); c.translate(0, 18);

    // 뒤쪽 팔 (몸통 뒤)
    const bsw = walk ? -sw * .55 : Math.sin(t * 1.8) * .08;
    const bsx = -16, bsy = -33, bA = 1.45 + bsw, b1x = bsx + Math.cos(bA) * 9, b1y = bsy + Math.sin(bA) * 9;
    limb(c, bsx, bsy, b1x, b1y, 6, { ...P, base: P.shade, shade: P.deep, hi: P.base }, true);
    const b2A = bA + .35, b2x = b1x + Math.cos(b2A) * 8, b2y = b1y + Math.sin(b2A) * 8;
    limb(c, b1x, b1y, b2x, b2y, 5, { ...P, base: P.shade, shade: P.deep, hi: P.base }, false);
    c.fillStyle = P.jointD; c.beginPath(); c.arc(b2x, b2y + 1.5, 3, 0, 6.3); c.fill(); c.strokeStyle = P.line; c.lineWidth = 1.2; c.stroke();

    // 등짐 (통신 모듈 + 배기구)
    shaded(c, -21, -41, 8, 20, 3, { ...P, base: P.shade, shade: P.deep, hi: P.base });
    c.fillStyle = P.jointD; for (let i = 0; i < 3; i++) c.fillRect(-19.5, -38 + i * 5, 5, 1.6);
    if (charge && !holo) { c.fillStyle = 'rgba(255,150,70,.95)'; for (let i = 0; i < 3; i++) c.fillRect(-19.5, -38 + i * 5, 5, 1.6); }

    // 몸통
    shaded(c, -17, -42, 34, 25, 7, P);
    // 가슴 패널 · 제니스 문장(▲)
    c.strokeStyle = 'rgba(28,31,51,.35)'; c.lineWidth = 1;
    rrect(c, -12, -38, 24, 17, 4); c.stroke();
    c.fillStyle = holo ? P.line : (charge ? '#ff6a4d' : '#a8475a'); c.beginPath(); c.moveTo(4, -35); c.lineTo(9, -26); c.lineTo(-1, -26); c.closePath(); c.fill();
    c.strokeStyle = P.line; c.lineWidth = 1; c.stroke();
    // 환기구 (충전 중 주황빛)
    for (let i = 0; i < 3; i++) { c.fillStyle = charge && !holo ? `rgba(255,${130 + i * 30},70,.95)` : P.jointD; c.fillRect(-9 + i * 4.2, -24, 2.4, 5); }
    // 허리 벨트
    shaded(c, -17, -21, 34, 5, 2, { ...P, base: P.joint, shade: P.jointD, hi: P.shade });

    // 머리 돔
    const hxo = tw * .25; // 서보 움찔
    c.save(); c.translate(hxo, 0);
    shaded(c, -4 - 11, -58, 32, 19, 9, P, { deepBottom: false });
    // 귀 캡
    c.fillStyle = P.joint; c.beginPath(); c.arc(-12, -48, 4, 0, 6.3); c.fill(); c.strokeStyle = P.line; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = P.jointD; c.beginPath(); c.arc(-12, -48, 1.8, 0, 6.3); c.fill();
    // 바이저 창
    rrect(c, -3, -52, 21, 13, 5); c.fillStyle = P.visor; c.fill(); c.strokeStyle = P.line; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-1, -51, 15, 2);
    // 화난 눈썹
    c.strokeStyle = P.joint; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, -54); c.lineTo(17, -51.2); c.stroke(); c.lineCap = 'butt';
    // 붉은 눈 (스캔 핍이 좌우로 훑는다; 충전 시 백열 + 번짐)
    const ec = holo ? P.glow : (charge || atk > 0 ? ALERT : STEEL.glow);
    c.save(); c.globalAlpha *= (charge ? .3 : .18) * eyeFlare; c.fillStyle = ec; rrect(c, -3, -49, 22, 12, 6); c.fill(); c.restore();
    c.fillStyle = ec; rrect(c, 0, -46, 16, 6, 3); c.fill();
    if (!holo) {
      const sx = 2 + (.5 + .5 * Math.sin(t * 2.4)) * 10;
      c.fillStyle = charge ? '#fff6e8' : '#eeb0b6'; rrect(c, charge ? 1 : sx, -45, charge ? 14 : 4, 4, 2); c.fill();
    } else { c.fillStyle = 'rgba(220,255,255,.7)'; c.fillRect(2 + (.5 + .5 * Math.sin(t * 3)) * 10, -45, 3, 4); }
    c.restore();
    // 안테나 (스프링처럼 흔들림) + 신호등
    const asw = Math.sin(t * 3) * 1.1 + (walk ? Math.sin(ph + .7) * 2 : 0) + (charge ? Math.sin(t * 40) * .8 : 0);
    c.strokeStyle = holo ? P.line : '#4a5160'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-9 + hxo, -58); c.quadraticCurveTo(-11 + asw * .5, -63, -13 + asw, -68.5); c.stroke();
    const blink = .55 + .45 * Math.sin(t * (charge ? 18 : 5));
    c.fillStyle = holo ? P.glow : (charge ? ALERT : STEEL.glow); c.save(); c.globalAlpha *= (charge ? .3 : .18) * blink; c.beginPath(); c.arc(-13 + asw, -69.2, charge ? 5.2 : 4.4, 0, 6.3); c.fill(); c.restore();
    c.beginPath(); c.arc(-13 + asw, -69.2, 2.4, 0, 6.3); c.fill();
    // 엘리트: 뒤로 젖힌 머리 날과 어깨 가시
    if (elite) {
      c.fillStyle = holo ? P.hi : '#aab2c2'; c.strokeStyle = P.line; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-2, -58); c.lineTo(-18, -64); c.lineTo(-8, -56); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(4, -58); c.lineTo(-10, -70); c.lineTo(0, -56); c.closePath(); c.fill(); c.stroke();
    }
    // 목
    c.fillStyle = P.jointD; c.fillRect(-6, -40, 12, 3);

    // 앞쪽 어깨 장갑
    shaded(c, 8, -44, 13, 12, 4, P);
    c.fillStyle = P.jointD; c.fillRect(10, -39, 9, 1.4);
    if (elite) { c.fillStyle = holo ? P.hi : '#aab2c2'; c.strokeStyle = P.line; c.lineWidth = 1.2; c.beginPath(); c.moveTo(11, -44); c.lineTo(15, -51); c.lineTo(19, -44); c.closePath(); c.fill(); c.stroke(); }

    // ---- 칼날 팔 ----
    const rest = .55 + Math.sin(t * 1.9) * .04 + (walk ? sw * .08 : 0);
    let ang = rest;
    if (charge && !atk) ang = -1.12 + Math.sin(t * 38) * .035;              // 치켜올려 떤다 (예고)
    if (atk) ang = lerp(-1.12, 1.3, ease(clamp(atk, 0, 1)));                  // 내려베기
    const armAt = (a) => {
      c.save(); c.translate(14, -34); c.rotate(a);
      limb(c, 0, 0, 9, 0, 6, P, true);                                        // 위팔
      bolt(c, 9, 0, 2.4, P);
      shaded(c, 9, -4.2, 9, 8.4, 2.5, { ...P, base: P.joint, shade: P.jointD, hi: P.shade }); // 하우징
      const hot = charge || atk > 0;
      c.fillStyle = holo ? P.glow : (hot ? '#ff8a5a' : STEEL.glow); c.fillRect(12, -1.2, 4, 2.4);
      // 칼날 (끝으로 갈수록 뾰족)
      c.beginPath(); c.moveTo(18, -3.2); c.lineTo(32, -2.6); c.lineTo(40, 0); c.lineTo(32, 2.4); c.lineTo(18, 3.2); c.closePath();
      if (hot && !holo) { c.strokeStyle = 'rgba(255,90,60,.2)'; c.lineWidth = 4; c.stroke(); }
      c.fillStyle = holo ? 'rgba(200,255,255,.55)' : '#e2e6ee'; c.fill();
      c.fillStyle = holo ? P.shade : '#a9b2c3'; c.beginPath(); c.moveTo(18, 0); c.lineTo(32, 0); c.lineTo(40, 0); c.lineTo(32, 2.4); c.lineTo(18, 3.2); c.closePath(); c.fill();
      c.strokeStyle = P.line; c.lineWidth = 1.4; c.beginPath(); c.moveTo(18, -3.2); c.lineTo(32, -2.6); c.lineTo(40, 0); c.lineTo(32, 2.4); c.lineTo(18, 3.2); c.closePath(); c.stroke();
      c.strokeStyle = hot && !holo ? 'rgba(255,170,120,.9)' : 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(20, -2); c.lineTo(34, -1.4); c.stroke(); // 날 하이라이트
      c.restore();
    };
    if (atk > .04 && atk < .96) { // 칼날 자체의 잔상 (범위 표시가 아니라 모션 블러)
      const ga = c.globalAlpha;
      c.globalAlpha = ga * .2; armAt(lerp(-1.12, 1.3, ease(clamp(atk - .22, 0, 1)))); c.globalAlpha = ga * .12; armAt(lerp(-1.12, 1.3, ease(clamp(atk - .11, 0, 1)))); c.globalAlpha = ga;
    }
    armAt(ang);
    c.restore(); // 상체

    // 충전 증기 (등 환기구에서 피어오름)
    if (charge && !holo) for (let i = 0; i < 2; i++) {
      const k = ((t * 1.7 + i / 2) % 1);
      c.fillStyle = `rgba(255,205,170,${(1 - k) * .3})`; c.beginPath(); c.arc(-22 - i * 3, -38 - k * 18 + crouch, 1.8 * (1 - k * .5) + 1, 0, 6.3); c.fill();
    }
    // 홀로그램 스캔라인
    if (holo) {
      c.fillStyle = 'rgba(165,238,245,.09)'; const off = (t * 22) % 4; c.beginPath(); for (let yy = -72 + off; yy < 2; yy += 4) c.rect(-26, yy, 54, 1.2); c.fill();
      const sy = -72 + ((t * .8) % 1) * 74; c.fillStyle = 'rgba(210,248,250,.18)'; c.fillRect(-26, sy, 54, 2.5);
    }
    // 마그네틱 베리어
    if (!holo && st.barrier) barrier(c, t);
    c.restore(); c.filter = 'none';
  }

  // ===================== 정찰 드론 =====================
  function drone(c, x, y, face, st) {
    if (st.flash) return drawFiltered(c, 'brightness(2.5)', x - 80, y - 80, 160, 160, g => drone(g, x, y, face, { ...st, flash: false }));
    const t = st.t || 0, charge = !!st.charge, P = STEEL;
    FACE = face;
    c.save(); c.translate(x, y); c.scale(face, 1);
    // 부드러운 기체 흔들림 (충전 때는 앞으로 숙임)
    c.rotate(Math.sin(t * 3.1) * .05 + (charge ? .12 : 0));
    c.translate(0, Math.sin(t * 5.3) * 1.2);

    // 아래쪽 호버 바람
    c.fillStyle = 'rgba(190,215,255,.1)'; ell(c, 0, 14, 11 + Math.sin(t * 24) * 1.2, 2.2); c.fill();

    // 로터 지지대 + 회전 로터 (블러 디스크)
    for (const s of [-1, 1]) {
      const hx = s * 17, hy = -13;
      limb(c, s * 8, -6, hx, hy + 1, 3.6, P, true);
      c.fillStyle = P.joint; c.beginPath(); c.arc(hx, hy, 2.6, 0, 6.3); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.2; c.stroke();
      const bl = 14, a = t * 52 + (s > 0 ? 0 : 1.7);
      c.fillStyle = 'rgba(205,216,235,.17)'; ell(c, hx, hy - 1, bl, 2.8); c.fill();               // 블러 디스크
      c.strokeStyle = 'rgba(225,232,246,.5)'; c.lineWidth = 1.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(hx - Math.cos(a) * bl, hy - 1 - Math.sin(a) * 2.6); c.lineTo(hx + Math.cos(a) * bl, hy - 1 + Math.sin(a) * 2.6); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = P.jointD; ell(c, hx, hy - 2.4, 3.2, 1.6); c.fill();
    }

    // 하부 건 포트 (충전 시 주황 발광)
    shaded(c, 2, 8, 11, 5, 2.4, { ...P, base: P.joint, shade: P.jointD, hi: P.shade });
    if (charge) { c.fillStyle = 'rgba(255,122,60,.22)'; c.beginPath(); c.arc(13, 10.5, 5, 0, 6.3); c.fill(); }
    c.fillStyle = charge ? '#ffb070' : '#1a1d28'; rrect(c, 11, 8.7, 3, 3.6, 1.4); c.fill();

    // 선체 (타원 + 셀 셰이딩)
    c.save();
    ell(c, 0, 0, 18, 10.5); c.fillStyle = P.base; c.fill();
    c.clip(); ell(c, 0, 0, 18, 10.5);
    c.fillStyle = P.shade; c.fillRect(-20, 3.5, 40, 10);
    if (FACE > 0) c.fillRect(12, -12, 8, 24); else c.fillRect(-20, -12, 8, 24);
    c.fillStyle = P.hi; c.fillRect(-20, -11, 40, 3);
    c.fillStyle = P.deep; c.fillRect(-20, 8, 40, 3);                  // 하부 장갑띠
    c.restore();
    ell(c, 0, 0, 18, 10.5); c.strokeStyle = LINE; c.lineWidth = 1.6; c.stroke();
    // 흡기구
    c.fillStyle = P.jointD; for (let i = 0; i < 3; i++) c.fillRect(-13 + i * 3.6, -6, 2, 4);
    // 뒤쪽 안테나 + 신호등
    c.strokeStyle = '#4a5160'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-14, -6); c.lineTo(-18 + Math.sin(t * 4) * .8, -12); c.stroke();
    const bk = .5 + .5 * Math.sin(t * (charge ? 20 : 5)), bx = -18 + Math.sin(t * 4) * .8;
    c.fillStyle = 'rgba(255,61,79,' + ((charge ? .3 : .16) * bk) + ')'; c.beginPath(); c.arc(bx, -12.6, charge ? 4.4 : 3.8, 0, 6.3); c.fill();
    c.fillStyle = charge ? ALERT : STEEL.glow; c.beginPath(); c.arc(bx, -12.6, 1.8, 0, 6.3); c.fill();

    // 렌즈 (외곽 링 + 붉은 렌즈 + 스캔선; 충전 시 백열 · 맥동 링)
    const lx = 7, ly = 0.5;
    c.fillStyle = P.joint; c.beginPath(); c.arc(lx, ly, 6.6, 0, 6.3); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = P.jointD; c.beginPath(); c.arc(lx, ly, 5.4, 0, 6.3); c.fill();
    const glow = charge ? 1 : .55 + Math.sin(t * 4) * .15;
    c.fillStyle = 'rgba(255,61,79,' + ((charge ? .24 : .13) * glow) + ')'; c.beginPath(); c.arc(lx, ly, charge ? 11 : 8, 0, 6.3); c.fill();
    c.fillStyle = charge ? ALERT : STEEL.glow; c.beginPath(); c.arc(lx, ly, 4.3, 0, 6.3); c.fill();
    c.fillStyle = charge ? '#fff3e6' : '#e8979f'; c.beginPath(); c.arc(lx - .5, ly - .5, charge ? 2.6 : 1.6, 0, 6.3); c.fill();
    const scan = Math.sin(t * 3.2) * 3;
    c.strokeStyle = 'rgba(255,240,240,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(lx - 4, ly + scan * .5); c.lineTo(lx + 4, ly + scan * .5); c.stroke();
    if (charge) { const k = (t * 4) % 1; c.strokeStyle = `rgba(255,90,70,${(1 - k) * .5})`; c.lineWidth = 1.4; c.beginPath(); c.arc(lx, ly, 6 + k * 9, 0, 6.3); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(lx - 2, ly - 2.2, 1, 0, 6.3); c.fill(); // 유리 반사

    c.restore(); c.filter = 'none';
  }

  return { pandora, drone };
})();

function drawPandora(c, x, y, face, st) { EnemyArt.pandora(c, x, y, face, st || {}); }
function drawDrone(c, x, y, face, st) { EnemyArt.drone(c, x, y, face, st || {}); }

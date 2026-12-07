'use strict';
// ===== 기본 설정 =====
const W = 1280, H = 720;
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
const G = { scale: 1, t: 0, scene: null, flags: {}, debug: /debug/.test(location.search), hpFloor: false, gmCombo: false }; // gmCombo: 게임 마스터 전용 숨김 모듈 — Shift+M 으로 장착/해제, 켜면 A 공격이 5연격(붉은 번개) / hpFloor: 보스 도전에서 체력이 10% 밑으로 내려가지 않게 하는 보호 (Shift+P 로 켜고 끔, 기본 꺼짐)

function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cvs.style.width = (W * s) + 'px';
  cvs.style.height = (H * s) + 'px';
  cvs.width = Math.round(W * s * dpr);
  cvs.height = Math.round(H * s * dpr);
  G.scale = s * dpr;
  G.cssScale = s;
}
addEventListener('resize', resize);
resize();

// ===== 유틸 =====
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const sign = v => v < 0 ? -1 : 1;

// ===== 입력 =====
const KEYMAP = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  jump: ['Space', 'KeyD'], dash: ['ShiftLeft', 'ShiftRight'],
  attack: ['KeyA'], skill: ['KeyS'],
  interact: ['KeyF'], modules: ['KeyE'], confirm: ['Enter', 'Space', 'KeyF'], back: ['Escape'],
};
const Input = {
  down: {}, pressed: {}, anyPressed: false,
  mouse: { x: 0, y: 0, click: false, moved: false, wheel: 0, held: false },
  held(a) { return KEYMAP[a].some(k => this.down[k]); },
  hit(a) { return KEYMAP[a].some(k => this.pressed[k]); },
  endFrame() { this.pressed = {}; this.anyPressed = false; this.mouse.click = false; this.mouse.moved = false; this.mouse.wheel = 0; },
};
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (!Input.down[e.code]) { Input.pressed[e.code] = true; Input.anyPressed = true; }
  Input.down[e.code] = true;
  Audio2.unlock();
});
addEventListener('keyup', e => { Input.down[e.code] = false; if (e.code === 'MetaLeft' || e.code === 'MetaRight') Input.down = {}; }); // 맥: Cmd 를 누른 채 뗀 키는 keyup 이 오지 않아 끼임
addEventListener('blur', () => { Input.down = {}; });
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Input.down = {}; });
function mousePos(e) {
  const r = cvs.getBoundingClientRect();
  Input.mouse.x = (e.clientX - r.left) / r.width * W;
  Input.mouse.y = (e.clientY - r.top) / r.height * H;
}
cvs.addEventListener('wheel', e => { if (e.ctrlKey) return; Input.mouse.wheel += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY; e.preventDefault(); }, { passive: false }); // Ctrl+휠(브라우저 확대)은 막지 않음
cvs.addEventListener('mousemove', e => { mousePos(e); Input.mouse.moved = true; });
cvs.addEventListener('mousedown', e => { mousePos(e); Input.mouse.click = true; Input.mouse.held = true; Input.anyPressed = true; Audio2.unlock(); });
addEventListener('mouseup', () => { Input.mouse.held = false; });
addEventListener('blur', () => { Input.mouse.held = false; });

// ===== 스크립트(코루틴) =====
// 연출 스크립트를 async 함수로 작성하고, 매 프레임 조건을 검사해 진행한다.
const CANCEL = { cancelled: true };
const Script = {
  token: 0, waiters: [],
  wait(pred) {
    const t = this.token;
    return new Promise((res, rej) => this.waiters.push({ pred, res, rej, t }));
  },
  update(dt) {
    const list = this.waiters; this.waiters = [];
    for (const w of list) {
      if (w.t !== this.token) { w.rej(CANCEL); continue; }
      let done = false;
      try { done = w.pred(dt); } catch (e) { console.error(e); done = true; }
      if (done) w.res(); else this.waiters.push(w);
    }
  },
  cancel() { this.token++; },
  run(fn) {
    const t = this.token;
    Promise.resolve().then(fn).catch(e => { if (e !== CANCEL) console.error(e); });
    return t;
  },
};
const wait = sec => { let t = 0; return Script.wait(dt => (t += dt) >= sec); };
const until = fn => Script.wait(() => fn());

// ===== 사운드 (Web Audio 합성) =====
const Audio2 = {
  ac: null, master: null, sfxG: null, bgmG: null,
  vol: { bgm: 0.45, sfx: 0.7 },
  unlock() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    if (this.failed) return; // 오디오를 못 만드는 환경: 키를 누를 때마다 경고가 쌓이지 않게
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ac = new AC();
      this.master = this.ac.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ac.destination);
      this.sfxG = this.ac.createGain(); this.sfxG.gain.value = this.vol.sfx; this.sfxG.connect(this.master);
      this.bgmG = this.ac.createGain(); this.bgmG.gain.value = this.vol.bgm; this.bgmG.connect(this.master);
      const len = this.ac.sampleRate;
      this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      Music.start();
    } catch (e) { this.failed = true; this.ac = null; console.warn('audio off', e); }
  },
  setVol(kind, v) {
    this.vol[kind] = v;
    const g = kind === 'bgm' ? this.bgmG : this.sfxG;
    if (g) g.gain.value = v;
  },
  tone(freq, dur, type = 'square', vol = 0.2, slide = 0, when = 0, dest) {
    if (!this.ac) return;
    const t = this.ac.currentTime + when;
    const o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxG);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, freq = 1200, type = 'lowpass', when = 0, dest, q = 1) {
    if (!this.ac) return;
    const t = this.ac.currentTime + when;
    const s = this.ac.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfxG);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
};
function sfx(name) {
  const A = Audio2; if (!A.ac) return;
  switch (name) {
    case 'jump': A.tone(320, .12, 'square', .08, 640); break;
    case 'djump': A.tone(480, .14, 'square', .08, 980); A.noise(.15, .08, 3000, 'highpass'); break;
    case 'dash': A.noise(.22, .25, 1800, 'bandpass'); A.tone(200, .15, 'sawtooth', .05, 90); break;
    case 'slash': A.noise(.12, .22, 4200, 'bandpass', 0, null, 2); break;
    case 'slash3': A.noise(.2, .3, 2600, 'bandpass', 0, null, 1.5); A.tone(160, .18, 'sawtooth', .08, 60); break;
    case 'hit': A.tone(140, .1, 'square', .15, 60); A.noise(.08, .2, 900); break;
    case 'shot': A.tone(900, .25, 'sawtooth', .07, 300); A.tone(1800, .18, 'sine', .06, 600); break;
    case 'cannon': A.tone(220, .35, 'sawtooth', .12, 60); A.noise(.4, .35, 1400, 'bandpass', 0, null, 1); A.tone(880, .2, 'square', .05, 220); break;
    case 'taunt': A.tone(330, .1, 'square', .09, 660); A.tone(660, .1, 'square', .09, 330, .1); A.tone(440, .3, 'sawtooth', .07, 880, .2); A.tone(445, .3, 'sawtooth', .05, 890, .2); break;
    case 'ready': A.tone(1600, .08, 'sine', .05); A.tone(2400, .1, 'sine', .04, 0, .05); break;
    case 'aim': A.tone(300, .55, 'sine', .07, 1400); A.tone(600, .55, 'triangle', .03, 2400); break;
    case 'snipe': A.noise(.35, .5, 3000, 'bandpass', 0, null, .8); A.tone(1400, .3, 'sawtooth', .1, 120); A.tone(80, .3, 'sine', .3, 40); break;
    case 'hurt': A.tone(300, .2, 'square', .12, 90); break;
    case 'pickup': [0, .08, .16].forEach((w, i) => A.tone([660, 880, 1320][i], .25, 'triangle', .12, 0, w)); break;
    case 'blip': A.tone(1200 + Math.random() * 200, .03, 'square', .025); break;
    case 'teus': A.tone(1500 + Math.random() * 400, .04, 'sine', .04); break;
    case 'confirm': A.tone(740, .08, 'triangle', .1); A.tone(1110, .12, 'triangle', .1, 0, .06); break;
    case 'hover': A.tone(1400, .04, 'sine', .04); break;
    case 'open': A.tone(400, .2, 'sine', .08, 900); break;
    case 'close': A.tone(900, .15, 'sine', .07, 400); break;
    case 'alarm': for (let i = 0; i < 4; i++) { A.tone(880, .22, 'sawtooth', .08, 0, i * .5); A.tone(660, .22, 'sawtooth', .08, 0, i * .5 + .25); } break;
    case 'quake': A.noise(1.6, .5, 120); A.tone(50, 1.4, 'sine', .3, 30); break;
    case 'boom': A.noise(.6, .5, 400); A.tone(90, .5, 'sine', .3, 30); break;
    case 'beep': A.tone(980, .1, 'square', .08); break;
    case 'radio': A.noise(.25, .12, 2500, 'bandpass', 0, null, 4); break;
    case 'wind': A.noise(1.2, .08, 600, 'bandpass'); break;
    case 'land': A.noise(.06, .08, 500); break;
    case 'blink': A.tone(2000, .15, 'sine', .07, 400); A.noise(.1, .1, 5000, 'highpass'); break;
    case 'warn': A.tone(520, .12, 'square', .07); A.tone(520, .12, 'square', .07, 0, .16); break;
    case 'clear': [0, .1, .2, .3].forEach((w, i) => A.tone([523, 659, 784, 1047][i], .4, 'triangle', .1, 0, w)); break;
    case 'step': A.noise(.04, .03, 800); break;
  }
}

// ===== 배경음악 (간단한 스텝 시퀀서) =====
const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz
const TRACKS = {
  title: { bpm: 76, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64]], arp: [0, 1, 2, 3, 2, 1, 2, 3], pad: true, drums: false, arpType: 'triangle', arpOct: 12 },
  base: { bpm: 84, chords: [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 60], [45, 49, 52, 57]], arp: [0, 2, 1, 3, 0, 2, 1, 3], pad: true, drums: false, arpType: 'sine', arpOct: 12 },
  train: { bpm: 104, chords: [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 55]], arp: [0, 1, 2, 3, 1, 2, 3, 2], pad: false, drums: true, arpType: 'square', arpOct: 12 },
  alert: { bpm: 132, chords: [[45, 48, 52, 56], [45, 48, 52, 56], [44, 47, 50, 53], [46, 49, 53, 56]], arp: [0, 3, 1, 3, 0, 3, 2, 3], pad: false, drums: true, arpType: 'sawtooth', arpOct: 12 },
  battle: { bpm: 140, chords: [[45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55], [40, 44, 47, 52]], arp: [0, 2, 3, 2, 1, 2, 3, 2], pad: false, drums: true, arpType: 'square', arpOct: 12 },
  boss: { bpm: 150, chords: [[40, 43, 47, 52], [41, 44, 48, 53], [38, 42, 45, 50], [39, 43, 46, 51]], arp: [0, 3, 2, 3, 1, 3, 2, 3], pad: true, drums: true, arpType: 'sawtooth', arpOct: 24 },
  event: { bpm: 128, chords: [[48, 52, 55, 60], [53, 57, 60, 65], [55, 59, 62, 67], [48, 52, 55, 60]], arp: [0, 2, 3, 2, 1, 3, 2, 3], pad: false, drums: true, arpType: 'square', arpOct: 12 },
  ending: { bpm: 70, chords: [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 64], [57, 60, 64, 67]], arp: [0, 1, 2, 3, 2, 3, 1, 2], pad: true, drums: false, arpType: 'triangle', arpOct: 12 },
  none: null,
};
const Music = {
  cur: 'none', next: 0, step: 0, timer: null,
  play(name) {
    if (this.cur === name) return;
    this.cur = name; this.step = 0;
    if (Audio2.ac) this.next = Audio2.ac.currentTime + 0.1;
  },
  start() {
    if (this.timer) return;
    this.next = Audio2.ac.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 50);
  },
  tick() {
    const A = Audio2, tr = TRACKS[this.cur];
    if (!A.ac || !tr) return;
    const s16 = 60 / tr.bpm / 4;
    if (this.next < A.ac.currentTime - .1) this.next = A.ac.currentTime + .05; // 백그라운드에서 타이머가 늦어졌다면 따라잡지 말고 현재 시점에서 이어감
    while (this.next < A.ac.currentTime + 0.25) {
      const when = this.next - A.ac.currentTime;
      const st = this.step, bar = Math.floor(st / 16) % tr.chords.length, ch = tr.chords[bar];
      if (st % 2 === 0) {
        const n = ch[tr.arp[(st / 2) % 8]] + tr.arpOct;
        A.tone(N(n), s16 * 1.6, tr.arpType, 0.035, 0, when, A.bgmG);
      }
      if (st % 16 === 0) {
        A.tone(N(ch[0] - 12), s16 * 14, 'triangle', 0.09, 0, when, A.bgmG);
        if (tr.pad) ch.forEach(n => A.tone(N(n), s16 * 15, 'sine', 0.022, 0, when, A.bgmG));
      }
      if (tr.drums) {
        if (st % 8 === 0) A.tone(110, .14, 'sine', .22, 40, when, A.bgmG);
        if (st % 8 === 4) A.noise(.12, .1, 1800, 'bandpass', when, A.bgmG);
        if (st % 2 === 1) A.noise(.03, .035, 7000, 'highpass', when, A.bgmG);
      }
      this.step++; this.next += s16;
    }
  },
};

// ===== 이미지 로더 =====
const IMG = {};
function loadImages(map) {
  return Promise.all(Object.entries(map).map(([k, src]) => new Promise(res => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; res(); };
    im.onerror = () => { console.warn('img fail', src); res(); };
    im.src = src;
  })));
}

// ===== 그리기 성능 =====
// 경로(fill · stroke)의 shadowBlur 는 호출마다 블러 패스가 생겨 DPR 2 에서 느리다 → 옅은 선 세 겹의 후광으로 대신한다.
// (fillRect · fillText 의 그림자는 싸므로 그대로. 화면 캔버스와 drawFiltered 임시 캔버스에만 적용)
if (typeof CanvasRenderingContext2D === 'function') {
  const P = CanvasRenderingContext2D.prototype, nativeStroke = P.stroke;
  const HALO = [[2, .06], [1.2, .12], [.5, .2]]; // [폭(블러 배수), 불투명도]
  const alphaOf = s => typeof s === 'string' && s.startsWith('rgba') ? parseFloat(s.slice(s.lastIndexOf(',') + 1)) : 1;
  for (const op of ['fill', 'stroke']) {
    const native = P[op];
    P[op] = function (...args) {
      const blur = this.shadowBlur;
      if (!(blur > 0) || !(this.canvas === cvs || this.canvas.halo)) return native.apply(this, args);
      const m = this.getTransform(), k = Math.hypot(m.a, m.b) || 1, lw = op === 'stroke' ? this.lineWidth : 0;
      // 가는 선은 원래 그림자도 옅다
      const a0 = this.globalAlpha * alphaOf(op === 'stroke' ? this.strokeStyle : this.fillStyle) * (op === 'stroke' ? Math.min(1, lw * k / blur + .5) : 1);
      this.save();
      this.shadowBlur = 0; this.strokeStyle = this.shadowColor; this.lineJoin = this.lineCap = 'round';
      for (const [w, a] of HALO) { this.globalAlpha = a0 * a; this.lineWidth = lw + blur * w / k; nativeStroke.apply(this, typeof args[0] === 'object' ? [args[0]] : []); }
      this.restore();
      this.shadowBlur = 0; native.apply(this, args); this.shadowBlur = blur;
    };
  }
}
// ctx.filter 는 그리기 호출 하나하나에 따로 걸려 인물 하나에 수십 ms 가 든다 → 임시 캔버스에 그린 뒤 완성본에 한 번만 건다.
// (x, y, w, h): 그림이 들어가는 범위(현재 좌표계). draw(g) 는 g 에 같은 좌표로 그린다.
const fxPool = []; let fxDepth = 0;
function drawFiltered(c, filter, x, y, w, h, draw) {
  const m = c.getTransform && c.getTransform();
  if (!m) { draw(c); return; } // QA 의 가짜 캔버스
  const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
  const X = corners.map(([px, py]) => m.a * px + m.c * py + m.e), Y = corners.map(([px, py]) => m.b * px + m.d * py + m.f);
  const x0 = Math.floor(Math.min(...X)), y0 = Math.floor(Math.min(...Y)), dw = Math.ceil(Math.max(...X)) - x0, dh = Math.ceil(Math.max(...Y)) - y0;
  const o = fxPool[fxDepth] || (fxPool[fxDepth] = document.createElement('canvas'));
  o.halo = true;
  if (o.width < dw) o.width = dw;
  if (o.height < dh) o.height = dh;
  const g = o.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, o.width, o.height);
  g.save(); g.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
  fxDepth++;
  try { draw(g); } finally { fxDepth--; g.restore(); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = filter; c.drawImage(o, 0, 0, dw, dh, x0, y0, dw, dh); c.restore();
}

// ===== 파티클 =====
const Particles = {
  list: [],
  MAX: 1500,
  add(p) {
    if (this.list.length >= this.MAX) this.list.splice(0, 200); // 오래된 것부터 버림 (성능 보호)
    this.list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, t: 0, size: 3, color: '#fff', drag: 0, shape: 'sq', glow: false }, p));
  },
  burst(x, y, n, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(opt.min || 60, opt.max || 260);
      this.add(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(.3, .7), size: rand(2, 5) }, opt));
    }
  },
  update(dt) {
    for (const p of this.list) {
      p.t += dt; p.vy += p.g * dt;
      p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.list = this.list.filter(p => p.t < p.life);
  },
  draw(c) {
    const cheap = this.list.length > 400; // 파티클이 많으면 shadowBlur(비싼 효과) 생략
    for (const p of this.list) {
      const k = 1 - p.t / p.life;
      c.globalAlpha = Math.max(0, k);
      c.fillStyle = p.color;
      if (p.glow && !cheap) { c.shadowColor = p.color; c.shadowBlur = 10; }
      const s = p.size * (p.shrink === false ? 1 : (0.4 + 0.6 * k));
      if (p.shape === 'line') {
        c.strokeStyle = p.color; c.lineWidth = p.size; c.beginPath();
        c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); c.stroke();
      } else if (p.shape === 'circle') {
        c.beginPath(); c.arc(p.x, p.y, s, 0, Math.PI * 2); c.fill();
      } else c.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      c.shadowBlur = 0;
    }
    c.globalAlpha = 1;
  },
};

// 둥근 사각형
function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const FONT = '"Gowun Dodum", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const FONT_T = '"Gowun Batang", "Nanum Myeongjo", "AppleMyungjo", serif';
function font(px, bold, title) { return `${bold ? '700 ' : ''}${px}px ${title ? FONT_T : FONT}`; }
function wrapText(c, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const ch of para) {
      if (c.measureText(line + ch).width > maxW && line) { out.push(line); line = ch.trimStart(); }
      else line += ch;
    }
    out.push(line);
  }
  return out;
}

'use strict';
// ===== 메인 루프 =====
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 1 / 20) dt = 1 / 20;
  requestAnimationFrame(frame);
  step(dt);
}
function step(dt) {
  try {
    G.t += dt;
    if (!UI.pause) Script.update(dt);
    if (G.scene) G.scene.update(dt);
    ctx.setTransform(G.scale, 0, 0, G.scale, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (G.scene) G.scene.draw(ctx);
  } catch (e) {
    if (!G._errLogged) { console.error(e); G._errLogged = true; }
  }
  Input.endFrame();
}

loadImages({
  sky: 'assets/title/title_sky.jpg', full: 'assets/title/title_full.jpg',
  island: 'assets/title/title_island.png', teus: 'assets/title/title_teus.png',
}).then(() => {
  // ?scene=D1 처럼 바로 이동 (테스트용)
  const m = location.search.match(/scene=(\w+)/);
  if (m && LEVELS[m[1]]) {
    if (/module/.test(location.search)) { G.flags.boots = true; Mods.give('swift', true); Mods.eq.blue = 'swift'; }
    Game.goto(m[1], { fromBlack: true });
  } else TitleScene.start();
  requestAnimationFrame(t => { last = t; frame(t); });
});

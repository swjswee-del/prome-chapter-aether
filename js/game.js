'use strict';
// ===== 게임 흐름 =====
const GameScene = {
  update(dt) {
    // 일시정지 (Esc)
    if (UI.pause) { UI.updatePause(dt); return; }
    if (Input.hit('back') && !UI.modules && !UI.choice && !UI.info && World.player && !World.player.downed) { UI.openPause(); return; }
    // Shift + H: 보스 체력을 바로 50%로 (2페이즈 진입 확인용)
    if (Input.pressed['KeyH'] && (Input.down['ShiftLeft'] || Input.down['ShiftRight']) && !UI.busy()) {
      const b = World.boss;
      if (b && b.active && !b.down && b.hp > b.maxHp / 2) {
        b.hp = b.maxHp / 2; b.flashT = .15; sfx('hit'); UI.flash('#ffffff', .25); UI.toast('보스 체력 50%');
        if (b.afterDamage) b.afterDamage(); else if (b.onHurt) b.onHurt(0, World.player, {});
      } else if (b && b.active && !b.down && b.stage3Hp && !b.phase3 && b.hp > b.maxHp * .25) {
        // 3단계 보스(아르제안): 한 번 더 누르면 체력 25% — 푸른 초월 형태(30% 이하) 확인용
        b.hp = b.maxHp * .25; b.flashT = .15; sfx('hit'); UI.flash('#ffffff', .25); UI.toast('보스 체력 25% (최종 단계)');
        if (b.afterDamage) b.afterDamage(); else if (b.onHurt) b.onHurt(0, World.player, {});
      }
    }
    const wasBusy = UI.busy();
    UI.update(dt);
    if (wasBusy) Input.pressed = {}; // 대화를 넘긴 키가 공격·점프로 이어지지 않게
    World.update(dt); // 전투 중 모듈 창이 열려 있으면 World.update 안에서 멈춘다
    // E: 모듈 창 (보유 모듈이 있고, 조작 가능할 때 어디서나)
    if (Input.hit('interact') && !UI.busy() && World.player.ctrl && Mods.owned.length && !World.noModWindow) UI.openModules();
  },
  draw(c) { World.draw(c); UI.draw(c); if (UI.pause) UI.drawPause(c); },
};

const Game = {
  newGame() {
    G.flags = {}; World.player = null; Mods.reset(); G.bossRush = null; G.bossRushLoadout = false;
    LoadingScene.start(() => Game.goto('A1', { fromBlack: true }), 0);
  },
  // 보스 도전 (클리어 후 타이틀에서 해금): 모든 모듈 사용 가능
  bossRush() { BossRush.start(); },
  // 맵 이동: 페이드 아웃 → 로드 → 스크립트 실행 → 페이드 인 (규칙 2)
  async goto(id, opt = {}) {
    if (G.scene === GameScene && !opt.fromBlack) {
      if (World.player) World.player.ctrl = false;
      await UI.fadeTo(1, opt.cut ? .15 : .4);
    }
    Script.cancel();
    Mods.stageClear(); // 스테이지 클리어 → 모듈 변경 잠금 해제
    UI.reset(); UI.fade = 1;
    World.load(id, opt);
    G.scene = GameScene;
    Music.play(opt.music || World.lv.music || 'base');
    const sid = id;
    if (SCRIPTS[sid]) Script.run(SCRIPTS[sid]);
    Script.run(() => UI.fadeTo(0, .45));
    if (G.debug) console.log('[goto]', id);
    return new Promise(() => { }); // 이전 스크립트는 여기서 멈춤
  },
};

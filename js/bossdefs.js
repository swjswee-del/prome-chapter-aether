'use strict';
// ===== 보스 도전: 보스 레지스트리 =====
// 각 보스 파일(js/bosses/*.js)이 BOSSES[id] = { ... } 형태로 등록한다.
// 필드: id, name, title, ref, place, desc, stars(1~5), theme, music, cls(클래스), spawnX,
//       portrait(c, x, feetY, scale), intro:[[who,text],...], outro:[[who,text],...], level?:{oneway,solids,...}, order
const BOSSES = {};

BOSSES.helte = {
  id: 'helte', order: 1, name: '헬테', title: '데미우르고스 헬테', ref: '헤르메스', place: '나디르 선착장',
  desc: '이도류 · 블링크 · 고속 대시 · 하늘 베기(↓ 엎드려 피하기). 나디르를 진심으로 아끼는 장난기 많은 데미우르고스.',
  stars: 2, theme: 'dock', music: 'boss', spawnX: 1150, color: '#6dff9a',
  cls: () => Helte,
  portrait: (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); drawHelte(c, 0, 0, -1, { t: G.t }); c.restore(); },
  intro: [['helte', '또 왔구나, 프로메. 이번엔 봐주지 않을 거야.']],
  outro: [['helte', '(웃으며) ...강해졌구나, 프로메.']],
  level: { lights2: true },
};

// 주민 그림. 자세마다 그림 한 장이고, 보는 방향에 따라 앞/뒷모습을 고르고 좌우를 뒤집는다.
// 원점은 발 사이(서기), 엉덩이(앉기), 몸 가운데(눕기). 크기와 기준점은 sprites.js에 있다.
(function (root) {
  'use strict';
  const { CORAL, SUN, lite, dark, rr, oval, line } = root.Art.kit, S = root.SPRITES || {};
  const WHO = ['hero', 'a', 'b', 'c']; // residents.js의 PEOPLE과 같은 순서: 주인공, 단발, 은발, 땋은머리
  const ACT = { water: 'water', hammer: 'repair', guard: 'guard' };
  const has = (id, pose) => !!S[`${WHO[id]}-${pose}`];

  // dir: 0 왼쪽 앞, 1 왼쪽 뒤, 2 오른쪽 뒤, 3 오른쪽 앞
  function poseOf(id, dir, o) {
    const back = dir === 1 || dir === 2, pick = (...list) => list.find((p) => p && has(id, p));
    if (o.lie) return pick('sleep', 'sit');
    if (o.sit) return pick(o.act === 'eat' ? o.table && 'eat' : o.act, 'sit');
    if (o.walk) { const step = Math.floor(o.phase * 3.6) % 2; return back ? (step ? pick('back', 'backwalk') : 'backwalk') : step ? 'stand' : 'walk'; }
    return pick(!o.carry && ACT[o.act], back && 'back', back && 'backwalk', 'stand');
  }
  function drawPerson(c, id, dir, o) {
    const pose = poseOf(id, dir, o), name = `${WHO[id]}-${pose}`, m = S[name], [w, h] = m.size, T = o.phase, right = dir === 2 || dir === 3;
    const step = o.walk ? Math.abs(Math.sin(T * 3.6 * Math.PI)) * 2.6 : 0, hop = o.joy > 0 && !o.lie ? Math.max(0, Math.sin(o.joy * 10)) * 7 : 0, busy = !o.sit && !o.walk && o.act && o.act !== 'guard';
    const breath = 1 + Math.sin(T * (o.lie ? 1.3 : 2)) * (o.lie ? 0.012 : 0.006), tilt = busy ? Math.sin(T * 5) * 0.018 : o.walk ? Math.sin(T * 3.6 * Math.PI) * 0.014 : 0;
    const big = 1.1 * (o.scale || 1);
    c.save(); c.translate(0, -step - hop); c.scale(big, big);
    const bag = () => { c.save(); c.translate(right ? 8 : -8, -40); c.scale(1.05, 1.05); bundle(c, o.carry); c.restore(); };
    if (o.carry && (dir === 1 || dir === 2)) bag();
    c.save(); if (right === !!m.left) c.scale(-1, 1); c.rotate((m.left ? -1 : 1) * tilt + (o.lie ? 0.2 : 0)); c.scale(1, breath);
    root.Art.pic(c, name, -m.at[0] * w, -m.at[1] * h, w, h); c.restore();
    if (o.carry && (dir === 0 || dir === 3)) bag();
    c.restore();
  }
  // 바깥에서 들고 오는 짐
  function bundle(c, res) {
    if (res === 'food') { for (const [x, y, r, col] of [[-9, -18, 5, '#ee5a4f'], [9, -17, 5, '#f0883e'], [0, -19, 6, '#8fcf5f'], [-4, -16, 4.6, '#e6b980'], [5, -15, 4.6, '#ee5a4f']]) { oval(c, x, y, r + 0.8, r + 0.5, dark(col, 0.6)); oval(c, x, y, r, r - 0.3, col); oval(c, x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.22, '#fff8ea'); } rr(c, -15, -15, 30, 18, 2.5, '#d59f66', '#5e3340', 1.4); for (const y of [-9, -3]) line(c, [[-14, y], [14, y]], '#a56d48', 1.1); rr(c, -6, -12, 12, 9, 1.4, '#fff3dc'); oval(c, 0, -7.4, 2.8, 2.6, '#ee5a4f'); }
    else if (res === 'water') { rr(c, -13, -21, 26, 24, 5, '#5b9fd0', dark('#5b9fd0', 0.6), 1.5); rr(c, -10, -18, 5, 18, 2.5, lite('#5b9fd0', 0.45)); rr(c, -5, -26, 10, 6, 2, '#fff8ea', '#6b5a78', 1.1); for (const y of [-14, -5]) line(c, [[-3, y], [9, y]], '#3a79ad', 1.6); }
    else { line(c, [[-6, -13], [-10, -27]], '#3b4058', 5); line(c, [[-6, -13], [-10, -27]], '#cfd6e2', 3.2); oval(c, 6, -17, 7.4, 7.4, '#3b4058'); oval(c, 6, -17, 6.2, 6.2, '#98a2ba'); oval(c, 6, -17, 2.4, 2.4, '#3b4058'); rr(c, -15, -14, 30, 17, 3, CORAL, dark(CORAL, 0.6), 1.5); rr(c, -13, -12, 26, 3, 1.4, lite(CORAL, 0.4)); rr(c, -4, -9, 8, 5, 1, SUN, dark(SUN, 0.5), 0.9); }
  }

  Object.assign(root.Art, { drawPerson, hasPose: has });
})(globalThis);

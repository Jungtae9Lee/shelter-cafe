// 가구 정의. 새 가구는 add(...) 하나만 더하면 목록, 배치, 정렬, 주민 행동에 모두 쓰인다.
//   name, group(living|work|guard|hang), w×d(칸, 앞면은 +y), wall(벽 소품)
//   seats: [x, y, 높이, 'sit'|'lie'|'guard'], table(식탁), lines(주민 대사)
//   job: { name, act(손에 드는 소품), cost, gain, meal }, stores(자원 보관), level(자원량에 따라 그림이 바뀜)
//   flat(러그처럼 가구 아래 깔림), glow: { at: [x, y, z], r, color } 불빛
//   parts(): 로컬 칸 좌표의 도형 목록. box/cyl/art는 art.js의 kit 참고. 칸 밖으로 나가면 가림이 틀어진다.
(function (root) {
  'use strict';
  const add = root.Core.register;
  const { bottle, plush, flower, down, INK, WOOD, PALE, STEEL, CORAL, TEAL, SUN, env, lite, dark, rand, rr, oval, line, poly, box, cyl, art, legs, grain, patch, leaf, can, cup, panel, rifle, tomato, lettuce, carrotTop } = root.Art.kit;

  add('table', { name: '나눔 식탁', group: 'living', w: 2, table: true, lines: ['오늘 저녁은 뭘까', '빵은 똑같이 나누기', '식탁 닦아야지'],
    parts: () => {
      const plate = (food) => (c) => { oval(c, 0, 0, 12, 5.8, '#7c6a80'); oval(c, 0, -1, 11.2, 5.2, '#fffaf0'); oval(c, 0, -0.8, 7.6, 3.4, '#eadfd0'); food(c); };
      return [
        ...legs(2, 1, 0.6, '#a86d4a', 0.14, 0.12), box([0.12, 0.14, 0.48, 1.88, 0.86, 0.59], '#a86d4a'),
        box([0.05, 0.08, 0.6, 1.95, 0.92, 0.7], WOOD, { top: '#dfa96f', f: { top: (c, w, h) => {
          for (let i = 1; i < 4; i++) { c.fillStyle = 'rgba(90,40,45,.4)'; c.fillRect(0, (h * i) / 4, w, 1.4); }
          c.fillStyle = '#fff6e0'; c.fillRect(w * 0.3, 0, w * 0.4, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 9; y++) if ((x + y) % 2) { c.fillStyle = 'rgba(232,105,122,.55)'; c.fillRect(w * 0.3 + x * w * 0.05, y * h / 9, w * 0.05, h / 9); }
        }, front: (c, w, h) => { c.fillStyle = '#fff6e0'; c.fillRect(w * 0.3, 0, w * 0.4, h); for (let x = 0; x < 8; x += 2) { c.fillStyle = 'rgba(232,105,122,.6)'; c.fillRect(w * 0.3 + x * w * 0.05, 0, w * 0.05, h); } } } }),
        art(1, 0.42, 0.7, 0.2, 0.5, (c) => { // 수프 냄비
          const o = dark(CORAL, 0.65); rr(c, -23, -14, 8, 5, 2, '#565c7c', o, 1); rr(c, 15, -14, 8, 5, 2, '#565c7c', o, 1); rr(c, -17, -17, 34, 19, [3, 3, 10, 10], CORAL, o, 1.6); rr(c, -13, -12, 4, 10, 2, 'rgba(255,255,255,.45)'); oval(c, 0, -17, 17, 7, o); oval(c, 0, -17, 15.4, 5.8, '#ffc873'); oval(c, 2, -15.6, 11, 3.4, '#ffdc9a');
          for (const [x, y, k] of [[-7, -18, '#f0883e'], [5, -19, '#6fbf5f'], [1, -15, '#ee5a4f'], [9, -16, '#f0883e'], [-3, -20, '#fff6e2']]) oval(c, x, y, 2.4, 1.4, k); line(c, [[8, -18], [19, -31]], '#4a2f3c', 3.6); line(c, [[8, -18], [19, -31]], '#dba56c', 2);
        }),
        art(0.32, 0.36, 0.7, 0.15, 0.2, plate((c) => { oval(c, -2, -3.4, 5.4, 3.4, '#8a4f2c'); oval(c, -2, -4, 4.8, 2.9, '#e2a55c'); oval(c, 4, -2.4, 2.4, 1.8, '#ee5a4f'); leaf(c, 5, -1, 6, 1.1, '#6fbf5f'); })),
        art(0.36, 0.74, 0.7, 0.1, 0.2, cup('#fff8ea')), art(1.66, 0.32, 0.7, 0.1, 0.2, cup(SUN)),
        art(1.62, 0.7, 0.7, 0.15, 0.2, plate((c) => { for (const [x, y] of [[-5, -2.6], [3.4, -2.2], [-0.6, -5]]) { oval(c, x, y, 4.6, 3, '#8a4f2c'); oval(c, x, y - 0.4, 4, 2.5, '#d9954f'); line(c, [[x - 2, y - 1.2], [x + 1, y - 1.8]], '#f8dba4', 1); } })),
        art(1.34, 0.66, 0.7, 0.07, 0.4, (c) => { for (const [x, col, l] of [[-3, '#f2a0a8', 11], [3, '#fff3dc', 13], [0, CORAL, 16]]) flower(c, x, -9, col, l); rr(c, -5, -12, 10, 13, [2, 2, 4, 4], 'rgba(170,220,235,.9)', '#3f6f86', 1.1); rr(c, -3.4, -10, 1.8, 8, 0.8, '#fff'); }),
      ];
    } });

  add('toolwall', { name: '공구 벽', group: 'work', w: 2, job: { name: '공구 정리', act: 'hammer' }, lines: ['제자리에 걸어 두기', '망치가 또 없어', '반짝반짝 닦았어'],
    parts: () => [
      box([0.08, 0.1, 0, 0.18, 0.62, 0.09], '#76809a'), box([1.82, 0.1, 0, 1.92, 0.62, 0.09], '#76809a'),
      box([0.06, 0.26, 0.1, 1.94, 0.36, 1.95], '#e2b06c', { f: { front: (c, w, h) => {
        c.fillStyle = 'rgba(90,45,50,.3)'; for (let x = 12; x < w; x += 15) for (let y = 10; y < h; y += 15) c.fillRect(x, y, 3, 3);
        line(c, [[28, 25], [28, 78]], '#8a5a45', 7); rr(c, 12, 16, 33, 14, 4, '#cfd6e2', '#76809a', 2);
        line(c, [[70, 34], [70, 78]], '#d5dde4', 8); oval(c, 70, 26, 13, 13, '#d5dde4'); oval(c, 70, 20, 6.5, 6.5, '#e2b06c');
        poly(c, [[95, 24], [158, 38], [158, 48], [95, 60]], '#d5dde4'); rr(c, 150, 28, 26, 28, 5, CORAL); rr(c, 157, 35, 12, 14, 4, '#e2b06c');
        line(c, [[20, 105], [20, 128]], '#cfd6e2', 4); line(c, [[20, 130], [20, 155]], TEAL, 9); line(c, [[42, 105], [42, 128]], '#cfd6e2', 4); line(c, [[42, 130], [42, 155]], SUN, 9);
        c.beginPath(); c.arc(84, 128, 19, 0, 7); c.strokeStyle = '#5d7fb5'; c.lineWidth = 8; c.stroke(); rr(c, 118, 100, 58, 44, 4, '#dcefff'); line(c, [[126, 134], [140, 112], [152, 126], [168, 108]], '#5d7fb5', 3);
      }, back: grain } }),
      box([0.2, 0.38, 0.1, 0.8, 0.76, 0.34], CORAL, { f: { front: (c, w) => rr(c, w / 2 - 8, 5, 16, 7, 2, SUN) } }),
      cyl(1.35, 0.62, 0.19, 0, 0.36, '#76809a', { top: '#40435c' }),
      art(1.35, 0.62, 0.37, 0.12, 0.6, (c) => { line(c, [[-4, 2], [-10, -30]], '#c98a56', 4); line(c, [[3, 2], [8, -34]], '#cfd6e2', 3.5); line(c, [[0, 2], [0, -22]], SUN, 4); }),
    ] });

  add('stool', { name: '페인트통 걸상', group: 'work', seats: [[0.5, 0.5, 0.5]], lines: ['앉으면 덜컹해', '페인트 다 말랐지?'],
    parts: () => [
      cyl(0.5, 0.5, 0.25, 0, 0.4, '#d5dde4', { bands: [0.05, 0.34], deco: (c, rx, h) => { rr(c, -rx * 0.75, -h * 0.55 + 6, rx * 1.4, 10, 3, TEAL); poly(c, [[6, -h + 6], [12, -h + 7], [11, -h + 17], [8, -h + 18]], TEAL); } }),
      cyl(0.5, 0.5, 0.27, 0.41, 0.49, CORAL),
    ] });

  add('lookout', { name: '경비 망원경', group: 'guard', job: { name: '경비 서기', act: 'watch' }, lines: ['이상 없음!', '저기 불빛이 보여', '밤새 내가 지킬게'],
    parts: () => [
      box([0.14, 0.14, 0, 0.86, 0.86, 0.22], '#a86d4a', { f: { front: grain, back: grain, left: grain, right: grain } }),
      art(0.5, 0.5, 0.22, 0.34, 1.3, (c) => {
        line(c, [[0, -44], [-17, 3]], '#8a5a45', 4.5); line(c, [[0, -44], [17, 3]], '#8a5a45', 4.5); line(c, [[0, -44], [2, 9]], '#b97a50', 4.5); oval(c, 0, -45, 6, 6, '#40435c');
        c.save(); c.translate(0, -54); c.rotate(-0.38); rr(c, -24, -5, 26, 10, 3, SUN, dark(SUN, 0.5), 1.4); rr(c, 0, -7.5, 28, 15, 4, TEAL, dark(TEAL, 0.5), 1.4); rr(c, 25, -9, 6, 18, 2, SUN, dark(SUN, 0.5), 1.4); oval(c, 31, 0, 2.6, 7, '#dcefff'); c.restore();
      }),
      art(0.7, 0.76, 0.22, 0.06, 0.4, (c) => { rr(c, -6, -13, 12, 13, 3, '#40435c'); rr(c, -4, -11, 8, 8, 2, '#ffd98a'); line(c, [[-4, -13], [0, -18], [4, -13]], '#40435c', 2); }),
    ] });

  // ---- 방을 채우는 살림 ----
  add('lamp', { name: '스탠드 조명', group: 'living', job: { name: '불빛 쬐기', act: null }, glow: { at: [0.5, 0.5, 1.35], r: 120, color: '#ffc468' }, lines: ['아늑하다', '전구 아껴 쓰자', '그림자놀이 할래?'],
    parts: () => [cyl(0.5, 0.5, 0.2, 0, 0.07, '#6b3f47'), art(0.5, 0.5, 0.07, 0.26, 1.7, (c) => {
      line(c, [[0, 0], [0, -66]], '#4a2f3c', 5.4); line(c, [[0, 0], [0, -66]], '#d9a05c', 3); line(c, [[-0.8, -4], [-0.8, -62]], '#fbe3b8', 0.9); oval(c, 0, -30, 4, 3, '#4a2f3c'); oval(c, 0, -30, 2.8, 2, '#d9a05c');
      oval(c, 0, -62, 21, 7, '#ffe9a6'); poly(c, [[-12, -92], [12, -92], [23, -63], [-23, -63]], '#7a4a30'); const g = c.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, '#f2b765'); g.addColorStop(0.35, '#fff3c0'); g.addColorStop(1, '#e79a50'); poly(c, [[-11, -91], [11, -91], [21.4, -64], [-21.4, -64]], g);
      for (const k of [-0.6, -0.2, 0.2, 0.6]) line(c, [[k * 11, -90], [k * 21, -65]], 'rgba(170,90,50,.4)', 1); line(c, [[-22, -64], [22, -64]], '#d9637a', 2.6); for (let x = -20; x <= 20; x += 5) oval(c, x, -60.6, 1.5, 2, '#d9637a'); oval(c, 0, -92, 12, 3.4, '#7a4a30'); oval(c, 0, -92, 10.4, 2.4, '#fff6d0'); line(c, [[9, -62], [10, -48]], '#4a2f3c', 1); oval(c, 10, -46, 2, 2.4, SUN);
    })] });

  add('boxes', { name: '이삿짐 상자', group: 'living', job: { name: '짐 정리', act: 'list' }, lines: ['겨울옷은 이쪽', '이건 누구 거지?', '고양이가 숨을 만한데'],
    parts: () => { const B = '#d8a870', tape = (c, w, h) => { c.fillStyle = 'rgba(255,240,205,.75)'; c.fillRect(w / 2 - 5, 0, 10, h); }, mark = (k) => (c, w, h) => { tape(c, w, h * 0.42); if (k) { line(c, [[w * 0.2, h * 0.84], [w * 0.2, h * 0.6], [w * 0.12, h * 0.7]], '#7a4a38', 1.7); line(c, [[w * 0.2, h * 0.6], [w * 0.28, h * 0.7]], '#7a4a38', 1.7); } else { rr(c, w * 0.52, h * 0.52, w * 0.36, h * 0.3, 1, '#fffaf0', '#a5713f', 0.8); line(c, [[w * 0.57, h * 0.62], [w * 0.8, h * 0.62]], '#8d7db4', 1.2); line(c, [[w * 0.57, h * 0.72], [w * 0.72, h * 0.72]], '#8d7db4', 1.2); } };
      return [box([0.06, 0.08, 0, 0.94, 0.9, 0.56], B, { f: { front: mark(0), right: mark(1), top: (c, w, h) => { c.fillStyle = 'rgba(255,240,205,.75)'; c.fillRect(0, h / 2 - 5, w, 10); } } }), box([0.14, 0.14, 0.57, 0.7, 0.66, 1.0], '#c9935c', { f: { front: mark(1), right: mark(0), top: (c, w, h) => { c.fillStyle = 'rgba(255,240,205,.75)'; c.fillRect(0, h / 2 - 4, w, 8); } } }),
        art(0.42, 0.4, 1, 0.16, 0.4, (c) => plush(c, 0, 0, 1, '#a9c6df', 'long')), art(0.8, 0.76, 0.56, 0.09, 0.3, (c) => { oval(c, 0, -5, 7, 7, '#7a3348'); oval(c, 0, -5, 6, 6, CORAL); c.strokeStyle = lite(CORAL, 0.5); c.lineWidth = 0.9; for (const k of [2, 4]) { c.beginPath(); c.ellipse(0, -5, k, 5.6, 0.6, 0, 7); c.stroke(); } line(c, [[5, -2], [10, 3]], CORAL, 1.1); })]; } });

  add('toybox', { name: '장난감 상자', group: 'living', w: 2, job: { name: '놀기', act: null }, lines: ['기차 출발!', '이 곰은 대장이야', '다 놀면 제자리에'],
    parts: () => [
      box([0.08, 0.18, 0, 1.3, 0.84, 0.46], '#6aa8c9', { top: '#2f4a63', f: { front: (c, w, h) => { [[CORAL, 12], [SUN, 42], ['#8fcf5f', 72]].forEach(([col, x], i) => { rr(c, x, 10, 24, 24, 2, '#fffaf0', '#2f5a78', 1.2); if (i === 0) oval(c, x + 12, 22, 7, 7, col); else if (i === 1) poly(c, [[x + 12, 14], [x + 19, 29], [x + 5, 29]], col); else c.fillStyle = col, c.fillRect(x + 6, 16, 12, 12); }); line(c, [[2, h - 3], [w - 2, h - 3]], '#3f7596', 2); } } }),
      art(0.4, 0.5, 0.46, 0.2, 0.5, (c) => plush(c, 0, 4, 1.15, '#dba56c')), art(0.78, 0.44, 0.46, 0.2, 0.5, (c) => plush(c, 0, 4, 1.05, '#f3c9c0', 'long')), art(1.08, 0.56, 0.46, 0.14, 0.4, (c) => { oval(c, 0, -5, 10.6, 10.6, '#5e3340'); oval(c, 0, -5, 9.6, 9.6, '#fffaf0'); c.save(); c.beginPath(); c.arc(0, -5, 9.6, 0, 7); c.clip(); poly(c, [[0, -5], [-12, -16], [0, -18]], CORAL); poly(c, [[0, -5], [12, -14], [13, 0]], SUN); poly(c, [[0, -5], [-12, 2], [2, 8]], TEAL); c.restore(); oval(c, -3, -9, 2.6, 1.8, 'rgba(255,255,255,.7)'); }),
      art(1.6, 0.56, 0, 0.24, 0.5, (c) => { const col = '#e8697a', o = dark(col, 0.65); rr(c, -16, -17, 22, 12, 2, col, o, 1.3); rr(c, -16, -27, 11, 11, 2, TEAL, dark(TEAL, 0.6), 1.3); rr(c, -13.6, -24.6, 6, 5.4, 1, '#fff6d0'); rr(c, 0, -23, 4.4, 7, 1, '#3a3d56', '#22223a', 0.9); for (const x of [-11, 0]) { oval(c, x, -4, 5.4, 5.4, '#22223a'); oval(c, x, -4, 4.2, 4.2, SUN); oval(c, x, -4, 1.4, 1.4, '#22223a'); } oval(c, 6, -11, 1.6, 2, '#fff0a8'); }),
    ] });

  add('armory', { name: '무기 보관함', group: 'guard', job: { name: '장비 점검', act: 'list' }, lines: ['탄약 수 맞음', '열쇠는 잘 챙겨 뒀어', '쓸 일이 없으면 좋겠다'],
    parts: () => [
      box([0.12, 0.16, 0, 0.88, 0.84, 1.62], '#6b7a9c', { r: 2, f: { front: (c, w, h) => {
        rr(c, 6, 8, w / 2 - 8, h - 18, 3, '#8492b5', '#4d5470', 2); rr(c, w / 2 + 2, 8, w / 2 - 8, h - 18, 3, '#8492b5', '#4d5470', 2);
        for (const x of [14, w / 2 + 10]) for (const y of [18, 26, 34]) line(c, [[x, y], [x + 15, y]], '#4d5470', 2.4);
        rr(c, w / 2 - 9, h * 0.45, 18, 20, 4, SUN, dark(SUN, 0.5), 2); oval(c, w / 2, h * 0.45 + 9, 3, 3.6, INK); rr(c, 12, h * 0.68, 20, 20, 3, '#fff3dc'); leaf(c, 22, h * 0.68 + 17, 14, 0, '#4fae62');
      }, back: grain } }),
      box([0.2, 0.26, 1.63, 0.66, 0.72, 1.86], '#7a8a58', { f: { front: (c, w, h) => { rr(c, w / 2 - 7, 6, 14, h - 12, 1, SUN); } } }),
    ] });

  add('window', { name: '하늘 창문', group: 'hang', w: 2, wall: true,
    parts: () => [box([0.08, 0.98, 1.15, 1.92, 1.06, 2.95], '#fff3dc', { f: { front: (c, w, h) => {
      c.save(); c.beginPath(); c.roundRect(11, 11, w - 22, h - 22, 3); c.clip(); c.fillStyle = down(c, 0, h, '#2f3476', '#8a64a8', '#ee93a0', '#ffd09a'); c.fillRect(0, 0, w, h);
      const r = rand(3); for (let i = 0; i < 26; i++) { const k = 0.6 + r() * 0.9; oval(c, r() * w, r() * h * 0.5, k, k, '#fff6d8'); }
      const mx = w * 0.7; oval(c, mx, 46, 31, 31, 'rgba(255,240,200,.25)'); oval(c, mx, 46, 22, 22, '#fff2cd'); oval(c, mx - 7, 40, 5, 5, '#ecd2a4'); oval(c, mx + 7, 54, 6, 6, '#ecd2a4'); line(c, [[mx - 5, 25], [mx + 2, 38], [mx - 6, 50], [mx + 3, 66]], '#a77fb4', 2.2);
      line(c, [[24, 26], [58, 54]], 'rgba(255,244,200,.35)', 6); line(c, [[34, 34], [59, 55]], 'rgba(255,250,225,.9)', 2.4); oval(c, 60, 56, 3.6, 3.6, '#fff');
      for (const [x, y, k] of [[34, 84, 26], [118, 94, 32], [70, 74, 18]]) for (let q = 0; q < 3; q++) oval(c, x + (q - 1) * k * 0.6, y + (q % 2) * 3, k * 0.6, k * 0.16, 'rgba(255,215,200,.55)');
      for (const [col, list] of [['#a5729f', [[0, 60, 26], [34, 76, 22], [66, 52, 28], [104, 84, 20], [134, 62, 36]]], ['#5a4180', [[6, 38, 30], [46, 54, 20], [74, 30, 30], [110, 56, 22], [140, 36, 40]]]]) for (const [x, bh, bw] of list) { poly(c, [[x, h], [x, h - bh], [x + bw * 0.4, h - bh - 8], [x + bw * 0.55, h - bh + 2], [x + bw, h - bh], [x + bw, h]], col); if (col === '#5a4180') for (let y = h - bh + 8; y < h - 14; y += 8) for (let q = x + 4; q < x + bw - 5; q += 7) { c.fillStyle = (q * 3 + y) % 11 < 1 ? '#ffd98a' : '#432f66'; c.fillRect(q, y, 3.4, 4.4); } }
      c.fillStyle = 'rgba(255,255,255,.13)'; poly(c, [[20, h], [70, 0], [96, 0], [46, h]], 'rgba(255,255,255,.13)'); poly(c, [[108, h], [158, 0], [168, 0], [118, h]], 'rgba(255,255,255,.1)');
      c.restore(); rr(c, 11, 11, w - 22, h - 22, 3, null, '#8a5f50', 1.6);
      const bar = (x, y, bw, bh) => { c.fillStyle = '#8a5f50'; c.fillRect(x - 1, y - 1, bw + 2, bh + 2); c.fillStyle = '#fff6e2'; c.fillRect(x, y, bw, bh); c.fillStyle = 'rgba(180,130,110,.5)'; c.fillRect(bw > bh ? x : x + bw - 2, bw > bh ? y + bh - 2 : y, bw > bh ? bw : 2, bw > bh ? 2 : bh); };
      bar(w / 2 - 4, 11, 8, h - 22); bar(11, h * 0.5, w - 22, 7);
      for (const q of [[[w * 0.12, h * 0.62], [w * 0.36, h * 0.74]], [[w * 0.14, h * 0.75], [w * 0.35, h * 0.61]]]) { line(c, q, '#b99a68', 10); line(c, q, '#f0dfa8', 8); }
      // 커튼
      for (const m of [1, -1]) { c.save(); if (m < 0) { c.translate(w, 0); c.scale(-1, 1); } const p = new Path2D(`M4 4L46 4C42 40 30 66 14 ${h * 0.56}L15 ${h * 0.6}C20 ${h * 0.75} 21 ${h * 0.86} 20 ${h - 6}L4 ${h - 6}Z`); c.fillStyle = down(c, 0, h, '#f2a08c', '#dd6f73'); c.fill(p); c.strokeStyle = '#7a3348'; c.lineWidth = 1.4; c.stroke(p); for (const x of [12, 21, 31]) { c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x - 1, h * 0.35, 9, h * 0.55); c.strokeStyle = 'rgba(130,40,70,.45)'; c.lineWidth = 1.4; c.stroke(); } rr(c, 4, h * 0.555, 13, 5, 1.6, SUN, '#8a5a30', 0.9); c.restore(); }
      rr(c, -2, 1, w + 4, 5, 2.4, '#b9794c', '#5e3340', 1.1);
    } } }), box([0, 0.98, 1.05, 2, 1.2, 1.14], WOOD),
      art(0.34, 1.12, 1.14, 0.07, 0.3, (c) => { rr(c, -6, -8, 12, 9, [1, 1, 3, 3], '#d98260', '#6e3340', 1.1); for (const a of [-0.9, -0.3, 0.3, 0.9]) leaf(c, 0, -8, 12, a, '#5fb46a'); }), art(1.62, 1.12, 1.14, 0.06, 0.3, (c) => { bottle(c, -4, 0, '#69bcdc', 17); bottle(c, 5, 1, '#8fcf5f', 13); })],
  });

  add('shelf', { name: '벽 선반', group: 'hang', w: 2, wall: true,
    parts: () => [
      box([0.05, 1, 1.85, 1.95, 1.26, 1.93], WOOD), box([0.3, 1, 1.68, 0.36, 1.18, 1.84], dark(WOOD, 0.2)), box([1.64, 1, 1.68, 1.7, 1.18, 1.84], dark(WOOD, 0.2)),
      art(0.3, 1.14, 1.93, 0.1, 0.4, (c) => can(c, -10, -26, CORAL)), art(0.72, 1.14, 1.93, 0.1, 0.4, (c) => { rr(c, -8, -22, 16, 22, 4, '#ffe2a6', dark(SUN, 0.4), 1.2); rr(c, -7, -14, 14, 13, 3, '#e88a4a'); rr(c, -9, -26, 18, 6, 2, TEAL); }),
      art(1.16, 1.14, 1.93, 0.1, 0.4, (c) => { rr(c, -8, -9, 16, 9, 2, '#fff3dc', dark(PALE, 0.4), 1); for (const a of [-1.1, -0.4, 0.4, 1.1]) leaf(c, 0, -9, 17, a, '#5fb46a'); line(c, [[-6, -8], [-12, 4], [-9, 13]], '#5fb46a', 2); leaf(c, -9, 13, 8, 2.6, '#8fcf5f'); }),
      art(1.62, 1.14, 1.93, 0.1, 0.5, (c) => { // 헝겊 곰
        oval(c, 0, -7, 8, 8, '#c98a56'); oval(c, -6, -23, 3.6, 3.6, '#c98a56'); oval(c, 6, -23, 3.6, 3.6, '#c98a56'); oval(c, 0, -18, 8.5, 7.5, '#dba56c'); oval(c, -3, -19, 1.2, 1.5, INK); oval(c, 3, -19, 1.2, 1.5, INK); oval(c, 0, -16, 1.6, 1.1, INK); line(c, [[-6, -11], [6, -11]], CORAL, 3);
      }),
    ] });

  add('poster', { name: '포스터', group: 'hang', wall: true,
    parts: () => [panel([0.06, 1, 1.35, 0.94, 1.02, 2.8], (c, w, h) => {
      c.save(); c.translate(3, 4); rr(c, 4, 4, w - 8, h * 0.56, 1, 'rgba(60,30,70,.3)'); c.restore(); rr(c, 4, 4, w - 8, h * 0.56, 1, '#fff6e2', '#8a6a5a', 1.3); c.save(); c.beginPath(); c.rect(9, 9, w - 18, h * 0.56 - 22); c.clip(); c.fillStyle = down(c, 9, h * 0.5, '#7fd0ee', '#c9f0ee', '#ffe9b0'); c.fillRect(0, 0, w, h); oval(c, w * 0.68, 24, 9, 9, '#fff6c0'); c.fillStyle = '#4fa8c9'; c.fillRect(0, h * 0.32, w, 20); for (let x = 0; x < w; x += 14) line(c, [[x, h * 0.35], [x + 7, h * 0.35]], '#d8f6f8', 1.6); poly(c, [[20, h * 0.33], [46, h * 0.33], [41, h * 0.37], [25, h * 0.37]], CORAL); poly(c, [[33, h * 0.32], [33, h * 0.17], [47, h * 0.31]], '#fff'); c.restore(); line(c, [[18, h * 0.525], [w - 18, h * 0.525]], '#e8697a', 3); for (const [x, y] of [[4, 4], [w - 14, 3]]) { c.save(); c.translate(x, y); c.rotate(-0.4); c.fillStyle = 'rgba(246,197,86,.85)'; c.fillRect(-4, -2, 16, 7); c.restore(); }
      for (const [x, y, a, col, k] of [[8, h * 0.64, -0.08, '#a9c6df', 0], [46, h * 0.68, 0.1, '#f7b48c', 1]]) { c.save(); c.translate(x, y); c.rotate(a); rr(c, 2, 3, 32, 38, 1, 'rgba(60,30,70,.25)'); rr(c, 0, 0, 32, 38, 1, '#fffdf6', '#a08a80', 1); c.fillStyle = col; c.fillRect(3, 3, 26, 24); if (k) { oval(c, 16, 18, 7, 6, '#fff3dc'); oval(c, 10, 11, 2.4, 3.6, '#fff3dc'); oval(c, 22, 11, 2.4, 3.6, '#fff3dc'); oval(c, 13.6, 17, 1, 1.2, INK); oval(c, 18.4, 17, 1, 1.2, INK); } else { poly(c, [[3, 27], [12, 13], [19, 22], [24, 16], [29, 27]], '#5f9a72'); oval(c, 23, 9, 3, 3, '#fff6c0'); } oval(c, 16, 0, 2.2, 2.2, CORAL); c.restore(); }
    })] });

  add('flags', { name: '깃발 장식', group: 'hang', w: 2, wall: true,
    parts: () => [panel([0, 1, 2.2, 2, 1.02, 3], (c, w) => {
      const at = (k) => [w * k, 10 + Math.sin(k * Math.PI) * 20]; c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(w / 2, 50, w, 10); c.strokeStyle = '#4a2f3c'; c.lineWidth = 2; c.stroke();
      [CORAL, '#fff3dc', TEAL, SUN, '#7a86cc', '#f2a06e', '#8fcf5f'].forEach((col, i) => { const [x, y] = at(0.08 + i * 0.14), [x2, y2] = at(0.08 + i * 0.14 + 0.1); poly(c, [[x + 2, y + 4], [x2 + 2, y2 + 4], [(x + x2) / 2 + 2, Math.max(y, y2) + 34]], 'rgba(60,30,70,.22)'); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.lineTo((x + x2) / 2, Math.max(y, y2) + 29); c.closePath(); c.fillStyle = down(c, y, y + 30, lite(col, 0.2), col); c.fill(); c.strokeStyle = dark(col, 0.62); c.lineWidth = 1.4; c.lineJoin = 'round'; c.stroke(); const mx = (x + x2) / 2, my = (y + y2) / 2 + 9; if (i % 3 === 0) oval(c, mx, my, 3.4, 3.4, lite(col, 0.6)); else if (i % 3 === 1) line(c, [[x + 5, my], [x2 - 5, my]], dark(col, 0.25), 2); });
      for (const x of [2, w - 2]) { oval(c, x, 10, 3.4, 3.4, '#4a2f3c'); oval(c, x, 9.4, 2.2, 2.2, '#cfd6e2'); }
    })] });

  // ---- 그림 가구 ----
  // img: assets/web/<이름>.webp(원본 assets/<이름>.png), native: 그림이 바라보는 방향(3 = 오른쪽 앞, 0 = 왼쪽 앞). 반대 방향은 좌우로 뒤집는다.
  // k: 칸을 채우는 비율, dx/dy: 미세 조정, front: 앉은 주민 앞을 가리는 부분(시트 좌표), glow.px: 빛 위치(시트 좌표)
  // sit: [[시트의 엉덩이 자리], 깊이(칸 좌표 x+y), 자세, 바라보는 방향]
  const pic = (id, name, group, native, w, d, o) => {
    const { sit, ...rest } = o; add(id, { name, group, img: id, native, mirror: true, w, d, ...rest });
    if (sit) root.Core.CATALOG[id].seats = sit.map(([at, sum, pose = 'sit', dir = native]) => root.Art.seatAt(id, at, sum, pose, dir));
  };
  const job = (name, act, more) => ({ name, act, ...more });

  pic('bunk', '이층 침대', 'living', 3, 3, 2, { k: 0.8, sit: [[[745, 470], 2.6, 'lie']], glow: { px: [1000, 640], r: 60, color: '#ffc468' }, lines: ['위층은 내 자리', '이불 말려야지', '오늘도 무사히'],
    front: [[[305, 455], [340, 485], [575, 585], [605, 590], [605, 690], [705, 640], [705, 545], [1060, 385], [1060, 350], [1095, 350], [1120, 1000], [580, 1205], [305, 1080]]] });
  pic('cot', '간이 침대', 'living', 3, 2, 1, { sit: [[[712, 738], 1.7, 'lie']], lines: ['접으면 쏙 들어가', '잠깐만 누울까', '모포 개야지'] });
  pic('sofa', '낡은 소파', 'living', 3, 2, 1, { soft: true, sit: [[[196, 372], 1.9], [[248, 344], 1.3]], front: [[[50, 355], [105, 352], [143, 392], [147, 472], [55, 445]]], lines: ['기운 데가 또 터졌네', '여기가 제일 폭신해'] });
  pic('diner', '식탁 세트', 'living', 3, 2, 2, { k: 0.98, table: true, sit: [[[413, 303], 1.5], [[549, 299], 1.5, 'sit', 0]], lines: ['오늘 저녁은 뭘까', '똑같이 나누기', '식탁 닦아야지'],
    front: [[[361, 330], [489, 265], [574, 309], [574, 318], [568, 400], [450, 462], [440, 460], [368, 388]]] });
  pic('chair', '학교 의자', 'living', 3, 1, 1, { k: 0.6, sit: [[[186, 362], 1.15]], lines: ['교실에서 가져왔어', '삐걱거리네'] });
  pic('cushions', '좌식 쿠션', 'living', 3, 2, 2, { lines: ['뒹굴거리기 좋아', '차 한잔할까', '쿠션이 남네'] });
  pic('nightstand', '협탁', 'living', 3, 1, 1, { k: 0.72, job: job('서랍 정리', null), lines: ['성냥은 여기 있고', '서랍이 뻑뻑해'] });
  pic('kitchen', '조리대', 'living', 3, 2, 1, { job: job('요리', 'ladle', { cost: { food: 1, water: 1 }, meal: true }), glow: { px: [690, 340], r: 46, color: '#ff9a4a' }, lines: ['수프 냄새다!', '소금은 아껴 쓰자', '곧 밥이야!'] });
  pic('pantry', '통조림 선반', 'living', 0, 2, 1, { k: 0.86, stores: 'food', job: job('식량 확인', 'list'), lines: ['통조림 열두 개', '콩, 옥수수, 또 콩', '사흘은 끄떡없어'] });
  pic('fridge', '고물 냉장고', 'living', 0, 1, 1, { k: 0.92, stores: 'food', job: job('식량 확인', 'list'), lines: ['달걀이 세 개!', '누가 잼 먹었어?', '문 꼭 닫기'] });
  pic('crate', '식량 자루와 상자', 'living', 3, 1, 1, { stores: 'food', job: job('식량 확인', 'list'), lines: ['감자는 넉넉해', '밀가루 한 포대', '사흘은 끄떡없어'] });
  pic('bottles', '물통 더미', 'living', 3, 1, 1, { stores: 'water', job: job('물 나누기', 'cup'), lines: ['한 병씩이야', '뚜껑 꼭 닫기', '아껴 마시자'] });
  pic('shower', '샤워 부스', 'living', 0, 2, 2, { k: 0.7, job: job('샤워 준비', 'cup', { cost: { water: 1 } }), lines: ['딱 3분만!', '오늘은 따뜻한 물이야', '비누 어디 갔지'] });
  pic('bookshelf', '책장', 'living', 3, 2, 1, { k: 0.86, job: job('책 고르기', 'book'), lines: ['옛날 지도다', '바다는 이렇게 생겼대', '다음 권을 찾자'] });
  pic('stove', '드럼통 난로', 'living', 3, 1, 1, { k: 0.74, round: true, job: job('불 살피기', 'cup'), glow: { px: [955, 785], r: 95, color: '#ff8a3c' }, lines: ['따뜻하다…', '고구마 다 익었나', '장작 하나만 더'] });
  pic('monstera', '화분 모음', 'living', 3, 1, 1, { round: true, job: job('잎 닦기', 'water'), lines: ['잎이 또 났어', '안녕, 초록 친구', '숲이 있었대'] });
  pic('laundry', '빨래줄', 'living', 0, 2, 1, { job: job('빨래 널기', null), lines: ['햇볕 냄새 난다', '양말 한 짝이 없어', '다 말랐다!'] });
  pic('rug', '조각보 러그', 'living', 3, 3, 3, { k: 0.95, dy: 7, flat: true });

  pic('redsofa', '빨간 3인 소파', 'living', 3, 3, 1, { k: 0.98, soft: true, sit: [[[168, 792], 2.9], [[240, 762], 2.2], [[306, 734], 1.5]], front: [[[45, 765], [105, 752], [150, 795], [156, 870], [55, 850]]], lines: ['셋이 앉아도 넉넉해', '쿠션 내 거야', '여기서 잠들 것 같아'] });
  pic('armchair', '안락의자와 발받침', 'living', 3, 2, 2, { k: 0.82, soft: true, sit: [[[532, 768], 1.9]], front: [[[425, 735], [475, 728], [520, 765], [522, 850], [435, 815]]], lines: ['발 뻗고 쉬자', '오 분만 더'] });
  pic('beanbags', '빈백 두 개', 'living', 3, 2, 2, { k: 0.85, soft: true, sit: [[[806, 760], 1.6], [[922, 806], 2.6]], lines: ['푹 꺼진다', '일어나기 싫어'] });
  pic('hammock', '해먹', 'living', 3, 3, 2, { k: 0.88, sit: [[[1212, 742], 2.6, 'lie']], lines: ['흔들흔들', '바닷가 같아', '떨어지지 않게 조심'] });
  pic('locker', '사물함', 'living', 3, 2, 1, { k: 0.95, job: job('사물함 정리', 'list'), lines: ['내 칸은 두 번째', '체육복이 아직 있네', '비밀번호 까먹었다'] });
  pic('blackboard', '작전 칠판', 'living', 3, 2, 1, { job: job('작전 짜기', null), lines: ['이쪽 길은 막혔어', '내일은 북쪽이야', '분필 아껴 쓰기'] });
  pic('schooldesk', '교실 책상', 'living', 3, 2, 2, { k: 0.72, job: job('낙서 구경', null), lines: ['누가 이름 써 놨네', '여기 창가 자리였는데', '숙제는 없다!'] });
  pic('podium', '교탁', 'living', 3, 1, 1, { k: 0.86, job: job('일지 쓰기', 'list'), lines: ['출석 부릅니다', '오늘도 전원 무사', '일지 써야지'] });
  pic('bicycle', '세워 둔 자전거', 'living', 3, 3, 2, { k: 0.86, job: job('자전거 닦기', 'hammer'), lines: ['바람이 빠졌네', '언젠가 바다까지', '바구니에 꽃 넣을까'] });
  pic('bakery', '빵 진열장', 'living', 3, 3, 1, { k: 0.9, stores: 'food', job: job('빵 고르기', 'list'), lines: ['갓 구운 냄새!', '딸기빵은 하나씩만', '식빵 끝은 내 거'] });
  pic('plushpile', '인형과 쿠션 더미', 'living', 3, 3, 3, { k: 0.72, lines: ['곰돌이 대장님', '다 같이 앉아 있네', '포근해…'] });

  // ---- 전력 ---- make: 만드는 양(초당), store: 저장량, use: 쓰는 양. screen: 꺼지면 어두워지는 부분(시트 좌표)
  pic('bikegen', '자전거 발전기', 'work', 3, 2, 2, { k: 0.92, pedal: 4, sit: [[[238, 247], 2.4, 'pedal', 0]], lines: ['오늘은 내가 밟을게'] });
  pic('solar', '태양광 패널', 'work', 3, 3, 2, { k: 0.94, make: 1.2, job: job('패널 닦기', 'hammer'), lines: ['먼지만 닦아도 다르네', '해야, 고마워'] });
  pic('wind', '고철 풍력 발전기', 'work', 3, 2, 2, { k: 0.86, round: true, make: 0.7, gust: true, job: job('날개 점검', 'hammer'), lines: ['바람 좋다!', '드럼통이 이렇게 되다니', '덜컹덜컹 잘 돈다'] });
  pic('battery', '축전지 선반', 'work', 0, 2, 1, { k: 0.92, store: 60, job: job('축전지 점검', 'hammer'), lines: ['눈금이 올라간다', '전선 조심', '밤새 버티겠어'] });
  pic('desk', '컴퓨터 책상', 'work', 3, 2, 1, { use: 0.5, screen: [[[178, 672], [236, 648], [236, 706], [178, 734]], [[108, 672], [140, 668], [146, 692], [114, 700]]], glow: { px: [207, 692], r: 48, color: '#58d8a0' }, job: job('기록 남기기', 'list'), lines: ['오늘의 일기, 맑음', '아직 켜지네!', '사진을 정리해 뒀어'] });
  pic('laptop', '노트북 탁자', 'work', 3, 2, 1, { k: 0.95, use: 0.3, screen: [[[568, 654], [637, 685], [619, 740], [555, 706]]], glow: { px: [595, 696], r: 44, color: '#8fdcff' }, job: job('지도 살피기', 'list'), lines: ['지도 파일 찾았다', '배터리 몇 퍼센트야?', '커피 쏟지 말기'] });
  pic('tv', '텔레비전과 게임기', 'living', 3, 2, 2, { k: 0.86, use: 0.5, screen: [[[846, 712], [919, 674], [919, 746], [846, 784]]], glow: { px: [882, 728], r: 62, color: '#d8b0ff' }, job: job('게임', null), lines: ['한 판만 더!', '최고 기록이다', '이번엔 내 차례'] });
  pic('coffee', '커피 카운터', 'living', 3, 2, 1, { use: 0.4, screen: [[[1198, 622], [1266, 622], [1272, 722], [1198, 728]], [[1096, 696], [1152, 690], [1154, 770], [1098, 776]]], glow: { px: [1211, 706], r: 26, color: '#ff8a5a' }, job: job('커피 내리기', 'cup', { cost: { water: 1 } }), lines: ['향 좋다', '한 잔씩 돌리자', '마지막 원두야'] });
  pic('vending', '음료 자판기', 'living', 3, 2, 1, { k: 0.94, use: 0.5, screen: [[[230, 186], [328, 158], [328, 306], [230, 340]], [[336, 192], [358, 186], [358, 250], [336, 256]]], glow: { px: [280, 250], r: 78, color: '#bfe8ff' }, job: job('음료 뽑기', null), lines: ['딸깍, 나왔다!', '동전이 아직 되네', '포도 맛 남았어?'] });
  pic('cooler', '냉장 음료 진열장', 'living', 3, 1, 1, { use: 0.5, screen: [[[238, 662], [340, 618], [340, 872], [238, 908]]], glow: { px: [290, 765], r: 70, color: '#c8f0ff' }, job: job('음료 채우기', 'list'), lines: ['시원하다!', '뒷줄부터 채우기', '문 오래 열지 말기'] });
  pic('claw', '인형뽑기', 'living', 0, 2, 2, { k: 0.64, use: 0.5, screen: [[[1048, 172], [1165, 222], [1165, 362], [1048, 306]], [[1172, 222], [1262, 172], [1262, 326], [1172, 362]]], glow: { px: [1150, 270], r: 72, color: '#ffd0e0' }, job: job('인형 뽑기', null), lines: ['조금만 더 왼쪽!', '아깝다…', '곰돌이 구출 작전'] });

  pic('workbench', '작업대', 'work', 3, 2, 1, { job: job('수리', 'hammer', { cost: { parts: 1 } }), lines: ['라디오 고쳐 볼까', '나사 하나가 없네', '거의 다 됐어!'] });
  pic('partshelf', '부품 선반', 'work', 3, 2, 1, { k: 0.86, stores: 'parts', job: job('부품 정리', 'list'), lines: ['나사는 크기별로', '건전지 찾았다', '이 상자는 뭐지?'] });
  pic('scrap', '자재 더미', 'work', 3, 3, 2, { k: 0.95, stores: 'parts', job: job('자재 고르기', 'hammer'), lines: ['이건 아직 쓸 만해', '판자는 이쪽으로', '보물이다!'] });
  pic('generator', '덜덜 발전기', 'work', 3, 2, 1, { make: 2.2, job: job('발전기 점검', 'hammer'), lines: ['오늘도 잘 돈다', '덜덜덜덜', '불 안 꺼지게 부탁해'] });
  pic('planter', '텃밭 상자', 'work', 3, 2, 2, { k: 0.95, job: job('텃밭 가꾸기', 'water', { cost: { water: 1 }, gain: { food: 2 } }), lines: ['물 줄 시간이야', '싹이 났어!', '당근아 힘내'] });
  pic('tank', '물탱크', 'work', 3, 1, 1, { stores: 'water', job: job('빗물 받기', 'water', { gain: { water: 1 } }), lines: ['빗물이 모였네', '새는 데는 없네', '한 컵만 마실게'] });
  pic('radio', '무전 책상', 'work', 3, 2, 1, { k: 0.92, job: job('무전 듣기', 'list'), glow: { px: [425, 690], r: 34, color: '#ffd27a' }, lines: ['여기는 달그락, 응답해', '치직… 누구 있어요?', '북쪽은 비가 온대'] });
  pic('barrow', '손수레', 'work', 3, 2, 1, { stores: 'parts', job: job('짐 싣기', 'list'), lines: ['바퀴에 기름칠해야지', '한 번에 다 옮기자', '영차!'] });

  pic('barricade', '책걸상 바리케이드', 'guard', 3, 4, 2, { k: 0.98, job: job('바리케이드 보강', 'hammer', { cost: { parts: 1 } }), lines: ['3학년 책상까지 다 썼어', '흔들리면 끈으로 묶자', '이 정도면 못 넘어와'] });
  pic('fence', '판자 울타리', 'guard', 3, 2, 1, { job: job('울타리 보강', 'hammer', { cost: { parts: 1 } }), lines: ['못이 빠졌네', '틈으로 바람이 들어와', '한 장 더 덧대자'] });
  pic('sandbag', '모래주머니', 'guard', 3, 2, 1, { job: job('모래주머니 쌓기', 'list'), lines: ['하나만 더 쌓자', '허리가 삐끗했어', '낮잠 자기 딱 좋은데'] });
  pic('wire', '가시철조망', 'guard', 3, 2, 1, { job: job('철조망 점검', 'hammer'), lines: ['소매 조심!', '깡통 방울 이상 없음', '여기는 못 지나와'] });
  pic('gunrack', '총기 거치대', 'guard', 3, 2, 1, { k: 0.95, job: job('총기 손질', 'list'), lines: ['손질은 매일매일', '안전장치 확인!', '제자리에 걸어 둬'] });
  pic('supplies', '보급품 더미', 'guard', 3, 2, 2, { k: 0.8, job: job('보급품 확인', 'list'), lines: ['구급상자 이상 없음', '기름통은 두 개', '비상용은 건드리지 말기'] });
  pic('tower', '감시대', 'guard', 3, 2, 2, { k: 0.9, sit: [[[1170, 340], 2.2, 'guard']], lines: ['높은 데가 좋아'],
    front: [[[1186, 292], [1202, 300], [1202, 222], [1118, 205], [1118, 180], [1204, 143], [1298, 180], [1290, 212], [1220, 250], [1220, 290], [1290, 250], [1302, 322], [1212, 372], [1186, 350]]] });

  // ---- 테마 세트(2차 시트) ---- 좌표는 round2 시트의 긴 변 2000 기준. cover: 테마 목록의 대표 그림
  Object.assign(root.Core.SETS, { gym: { name: '체력 단련장', cover: 'punchbag' }, rain: { name: '빗물 놀이터', cover: 'bathtub' }, tea: { name: '차 모임', cover: 'teatable' }, workshop: { name: '공방', cover: 'pcdesk' }, rooftop: { name: '옥상 해변', cover: 'beachchair' }, recon: { name: '정찰 캠프', cover: 'tent' }, bath: { name: '드럼통 목욕탕', cover: 'drumbath' }, arcade: { name: '고물 오락실', cover: 'arcade' }, log: { name: '통나무 오두막', cover: 'logtable' }, festival: { name: '셸터 축제', cover: 'planktree' } });
  // surface: 윗면 가운데(시트 좌표). 그 위에 top 물건을 올릴 수 있다
  const themed = (set) => (id, name, native, w, d, { surface, ...o }) => { pic(id, name, 'theme', native, w, d, { set, ...o }); if (surface) root.Core.CATALOG[id].surface = root.Art.topAt(id, surface); };
  const near = (x, y, r, color) => ({ glow: { px: [x, y], r, color } });

  const gym = themed('gym');
  gym('tires', '타이어 더미', 3, 2, 2, { k: 0.66, round: true, job: job('타이어 끌기', null), lines: ['밧줄 단단히 묶고', '운동장 세 바퀴!', '의외로 푹신해'] });
  gym('pullup', '쇠파이프 철봉', 3, 2, 2, { k: 0.8, job: job('턱걸이', null), lines: ['하나… 두울…', '매달리기라도 해 보자', '손잡이 테이프 감아 뒀어'] });
  gym('punchbag', '샌드백 틀', 0, 2, 2, { k: 0.8, job: job('샌드백 치기', null), lines: ['원, 투!', '자세 낮추고', '옆구리가 또 터졌네'] });
  gym('gymmat', '접은 매트', 3, 2, 1, { k: 0.88, job: job('스트레칭', null), lines: ['허리부터 풀자', '펴면 낮잠 자리', '하나 둘, 하나 둘'] });
  gym('dumbbells', '덤벨과 케틀벨 상자', 3, 1, 1, { k: 0.94, job: job('덤벨 들기', null), lines: ['팔이 후들후들', '이건 언제 이렇게 무거워졌지', '열 번만 더'] });

  const rain = themed('rain');
  rain('rainbarrel', '빗물받이 통', 3, 2, 2, { k: 0.64, stores: 'water', job: job('빗물 받기', 'water', { gain: { water: 1 } }), lines: ['꽤 모였는데?', '수도꼭지 꼭 잠그기', '비야, 또 와라'] });
  rain('bathtub', '함석 목욕통', 0, 2, 2, { k: 0.96, round: true, job: job('물놀이 준비', 'cup'), lines: ['발만 담가 볼까', '물장구 금지!', '여름 같다'] });
  rain('tubes', '튜브 더미', 3, 2, 2, { k: 0.72, round: true, lines: ['바람 빠진 건 없네', '빨간 튜브 찜', '바다에 가고 싶다'] });
  rain('sunbed', '파라솔과 선베드', 3, 2, 3, { k: 0.72, soft: true, sit: [[[690, 1262], 2.6]], lines: ['그늘이 딱 좋아', '여기가 휴양지지', '오 분만 눈 감을게'] });
  rain('purifier', '정수 장치', 3, 2, 2, { k: 0.74, use: 0.3, stores: 'water', screen: [[[1480, 1300], [1528, 1283], [1546, 1330], [1500, 1372], [1474, 1352]], [[1206, 1000], [1228, 990], [1246, 1004], [1242, 1030], [1222, 1036], [1206, 1022]]], job: job('물 거르기', 'water', { gain: { water: 1 } }), lines: ['자갈, 숯, 모래 순서', '펌프 소리 좋다', '맑아졌다!'] });

  const tea = themed('tea');
  tea('teatable', '레이스 둥근 탁자', 3, 2, 2, { k: 0.7, round: true, table: true, surface: [398, 335], job: job('식탁보 펴기', null), lines: ['레이스가 아직 하얘', '오늘은 우아하게', '흘리지 않기'] });
  tea('teapot', '찻주전자 쟁반', 3, 1, 1, { k: 0.54, top: true, job: job('차 따르기', 'cup'), lines: ['이 빠진 잔이 내 거', '향이 좋다', '한 잔 더?'] });
  tea('cookies', '3단 쿠키 접시', 3, 1, 1, { k: 0.42, top: true, round: true, job: job('쿠키 고르기', null), lines: ['맨 위 칸은 아껴 둬', '하나만… 하나만 더', '딸기 타르트다!'] });
  tea('wicker', '등나무 의자', 3, 1, 1, { k: 0.82, sit: [[[775, 1075], 1.1]], front: [[[500, 960], [545, 995], [610, 1025], [668, 1062], [700, 1105], [714, 1180], [714, 1395], [500, 1395]]], lines: ['등이 편해', '삐걱 소리도 좋네'] });
  tea('wildflower', '들꽃 유리병', 3, 1, 1, { k: 0.38, top: true, round: true, job: job('물 갈아 주기', 'water'), lines: ['옥상 틈에서 꺾어 왔어', '아직 향이 나', '꽃 이름 아는 사람?'] });

  const shop = themed('workshop');
  shop('pcdesk', '두 화면 컴퓨터 책상', 3, 2, 1, { k: 0.98, use: 0.6, screen: [[[334, 338], [422, 308], [432, 402], [344, 428]], [[458, 274], [614, 252], [614, 360], [458, 388]], [[207, 388], [240, 366], [260, 372], [256, 392], [214, 407]]], ...near(470, 350, 62, '#6fd8d0'), job: job('신호 분석', 'list'), lines: ['화면이 둘이면 두 배로 빨라', '어… 다시 켜졌다', '글자가 비처럼 내려와'] });
  shop('solder', '납땜 작업대', 0, 2, 1, { job: job('납땜', 'hammer', { cost: { parts: 1 } }), lines: ['연기 조심', '이 선이 저 선인가?', '불 들어왔다!'] });
  shop('server', '서버 랙', 0, 1, 1, { k: 0.76, use: 0.5, screen: [[[1546, 250], [1698, 326], [1698, 828], [1546, 750]]], ...near(1650, 600, 46, '#8fe07a'), job: job('서버 점검', 'list'), lines: ['깜빡이면 살아 있는 거야', '선은 건드리지 마', '따뜻해서 좋다'] });
  shop('officechair', '낡은 사무용 의자', 3, 1, 1, { k: 0.72, sit: [[[748, 1120], 1.1]], front: [[[600, 1035], [645, 1035], [712, 1072], [706, 1100], [668, 1108], [660, 1185], [622, 1175], [628, 1092], [600, 1062]]], lines: ['빙글빙글', '바퀴 하나가 말을 안 들어'] });
  shop('energybox', '에너지 음료 상자', 3, 1, 1, { k: 0.72, job: job('한 캔 고르기', 'cup'), lines: ['밤샘용이야', '파란 맛은 무슨 맛?', '하루에 하나만'] });

  const roof = themed('rooftop');
  roof('beachchair', '줄무늬 비치체어', 3, 1, 2, { k: 0.72, soft: true, sit: [[[425, 505], 1.75]], lines: ['파도 소리가 들리는 것 같아', '선글라스 어디 있더라', '여름 방학이다'] });
  roof('sandbox', '모래 상자', 3, 2, 2, { k: 0.98, job: job('모래성 쌓기', null), lines: ['성벽부터 튼튼하게', '삽은 하나뿐이야', '해자도 파자'] });
  roof('palm', '통 야자 화분', 3, 2, 2, { k: 0.68, dy: -16, round: true, job: job('야자수 물 주기', 'water'), lines: ['코코넛은 아직이야', '키가 또 컸네', '섬에 온 기분'] });
  roof('surfboard', '서핑보드 거치대', 3, 2, 1, { k: 0.64, job: job('왁스칠', 'hammer'), lines: ['파도만 있으면 되는데', '긁힌 자국은 훈장이지', '균형 잡기 연습!'] });
  roof('grill', '바비큐 그릴', 3, 1, 1, { k: 0.74, round: true, ...near(1345, 1030, 62, '#ff8a3c'), job: job('굽기', 'ladle', { cost: { food: 1 }, meal: true }), lines: ['뒤집을 때가 됐어', '통조림도 구우면 달라', '냄새 좋다!'] });

  const recon = themed('recon');
  recon('tent', '위장 텐트', 3, 3, 3, { k: 0.9, job: job('텐트 정리', null), lines: ['안쪽이 아늑해', '말뚝이 헐거워졌네', '오늘은 여기서 잘까'] });
  recon('fieldradio', '야전 무전기', 3, 1, 1, { k: 0.8, use: 0.2, screen: [[[1038, 472], [1113, 452], [1113, 484], [1038, 504]], [[1126, 436], [1182, 420], [1182, 476], [1126, 492]]], ...near(1130, 462, 28, '#ffe08a'), job: job('무전 듣기', 'list'), lines: ['잡음 속에 노래가 섞였어', '여기는 달그락, 이상', '주파수 고정!'] });
  recon('maptable', '야전 지도 탁자', 0, 2, 1, { ...near(1720, 345, 48, '#ffd27a'), job: job('경로 짜기', 'list'), lines: ['강을 따라 돌아가자', '여기 표시한 거 누구야?', '해 지기 전엔 돌아오기'] });
  recon('ammobox', '탄약 상자 더미', 3, 2, 2, { k: 0.76, stores: 'parts', job: job('상자 정리', 'list'), lines: ['맨 위는 통조림이잖아', '걸쇠가 뻑뻑해', '나무 상자는 가벼워'] });
  recon('binocular', '쌍안경 삼각대', 3, 1, 1, { k: 0.8, round: true, job: job('망보기', 'guard'), lines: ['저 멀리 불빛이…', '새 떼였네', '북쪽 이상 없음'] });

  const bath = themed('bath');
  bath('drumbath', '드럼통 욕조', 3, 2, 2, { k: 0.72, round: true, job: job('목욕물 데우기', 'cup', { cost: { water: 1 } }), lines: ['김이 모락모락', '온도 딱 좋다', '순서대로 들어가기!'] });
  bath('washtub', '나무 대야와 의자', 3, 1, 2, { k: 0.86, job: job('물 끼얹기', 'cup'), lines: ['앗 차가워', '바가지 어디 갔나 했네', '등 밀어 줄까'] });
  bath('firewood', '장작 더미', 0, 2, 1, { k: 0.84, job: job('장작 고르기', 'hammer'), lines: ['잘 말랐다', '겨울까지 버티겠지', '벌레는 털고 가져가'] });
  bath('clothscreen', '천 가림막', 3, 2, 1, { k: 0.9, job: job('가림막 꿰매기', null), lines: ['노크는 필수!', '기운 자리가 더 튼튼해', '바람에 펄럭이네'] });
  bath('towelrack', '수건 걸이', 0, 2, 1, { k: 0.74, job: job('수건 개기', null), lines: ['뽀송뽀송해', '내 수건은 줄무늬', '두 번 접고 한 번 더'] });

  const fun = themed('arcade');
  fun('arcade', '수리 중 오락기', 3, 2, 2, { k: 0.6, use: 0.5, screen: [[[298, 285], [412, 246], [438, 352], [318, 404]], [[306, 212], [458, 150], [460, 196], [308, 252]]], ...near(368, 328, 58, '#8fe8ff'), job: job('오락기 수리', 'hammer'), lines: ['동전 먹었어!', '이 선만 이으면…', '최고 점수는 내 거야'] });
  fun('airhockey', '에어하키', 3, 3, 2, { k: 0.8, use: 0.4, screen: [[[866, 332], [956, 291], [964, 302], [876, 344]], [[1086, 442], [1178, 401], [1184, 412], [1094, 456]]], ...near(1022, 380, 60, '#c8a860'), job: job('에어하키', null), lines: ['받아라!', '구석이 약점이지', '7대 6, 역전!'] });
  fun('punch', '펀치 기계', 0, 1, 2, { k: 0.66, job: job('펀치 한 방', null), lines: ['얍!', '바늘이 꿈쩍도 안 해', '손목 조심'] });
  fun('changer', '동전 교환기', 3, 1, 1, { k: 0.84, job: job('동전 바꾸기', 'list'), lines: ['짤랑짤랑', '지폐는 이제 종이지', '동전은 게임할 때만 써'] });
  fun('neon', '네온 간판 틀', 3, 2, 1, { k: 0.74, use: 0.3, ...near(1310, 1010, 88, '#ff7ac0'), job: job('간판 닦기', 'hammer'), lines: ['지지직… 켜졌다!', '밤에 보면 예뻐', '무슨 가게였을까'],
    lit: [{ color: '#ff5fae', pts: [[1190, 1216], [1144, 935], [1262, 965], [1309, 853], [1357, 906], [1494, 850], [1461, 1005], [1445, 1003], [1469, 888], [1352, 928], [1318, 880]] }, { color: '#4fd8e8', pts: [[1190, 1216], [1432, 1110], [1436, 1132], [1486, 1056], [1436, 1037], [1424, 1072], [1224, 1160], [1192, 1012], [1120, 1044], [1146, 1072]] }] });

  const log = themed('log');
  log('logchair', '통나무 의자', 3, 1, 1, { k: 0.74, sit: [[[388, 455], 1.1]], lines: ['나무 냄새 난다', '직접 깎은 거래'] });
  log('logtable', '통나무 원형 탁자', 3, 2, 2, { k: 0.72, round: true, table: true, surface: [998, 325], job: job('나이테 세기', null), lines: ['백 살은 됐겠다', '껍질이 까끌까끌해', '여기 컵 자국 누구야'] });
  log('logcabinet', '통나무 수납장', 0, 2, 1, { k: 0.95, surface: [1637, 265], stores: 'food', job: job('수납장 정리', 'list'), lines: ['잼은 안쪽에', '경첩에 기름칠해야지', '비상 간식 발견!'] });
  log('ironstove', '무쇠 장작 난로', 3, 1, 1, { k: 0.8, ...near(778, 1175, 84, '#ff8a3c'), job: job('불 살피기', 'cup'), lines: ['주전자가 노래하네', '손 녹이고 가', '장작 하나 더'] });

  const party = themed('festival');
  party('bunting', '깃발 장식 줄', 3, 3, 1, { k: 0.92, job: job('깃발 달기', null), lines: ['오늘은 무슨 날?', '셔츠였던 천이야', '살짝 기울었나?'] });
  party('cancake', '통조림 케이크', 3, 1, 1, { k: 0.52, top: true, round: true, ...near(1000, 215, 42, '#ffd27a'), job: job('촛불 구경', null), lines: ['소원 빌었어?', '맨 아래는 콩 통조림', '후— 아직 끄지 마!'] });
  party('gifts', '선물 상자 더미', 3, 1, 1, { k: 0.96, job: job('선물 흔들어 보기', null), lines: ['달그락… 뭘까?', '이름표가 없어', '아직 열면 안 돼'] });
  party('planktree', '판자 트리', 3, 2, 2, { k: 0.62, dy: -10, round: true, ...near(670, 1080, 105, '#ffc860'), job: job('트리 꾸미기', null), lines: ['별은 내가 달래', '반짝반짝', '판자도 멋지잖아'] });
  party('photoline', '사진 빨랫줄', 3, 3, 1, { k: 0.92, job: job('사진 보기', null), lines: ['이때 다 같이 웃었지', '한 장 더 찍자', '집게가 모자라'] });

  // 벽걸이. 벽면에 그대로 붙인다. [x, 아래 높이, 너비, 높이]
  const hang = (id, name, img, w, [x, z, pw, ph], o = {}) => add(id, { name, group: 'hang', w, wall: true, pic: true, ...o, parts: () => [panel([x, 1, z, x + pw, 1.02, z + ph], (c, W, H) => { if (!o.bare) { c.fillStyle = 'rgba(50,28,30,.2)'; c.fillRect(5, 7, W, H); } root.Art.pic(c, img, 0, 0, W, H); })] });
  hang('boarded', '판자 막은 창문', 'boarded', 2, [0.12, 1.1, 1.76, 1.97]);
  hang('map', '작전 게시판', 'cork', 2, [0.06, 1.3, 1.88, 1.4]);
  hang('clock', '벽시계', 'clock', 1, [0.12, 2, 0.76, 0.76], { bare: true });
  hang('tapestry', '태피스트리', 'tapestry', 2, [0.4, 1.35, 1.2, 1.7], { bare: true, group: 'theme', set: 'log' });
  hang('bulbs', '전구 줄', 'bulbs', 3, [0, 2.1, 3, 1.62], { bare: true });
})(globalThis);

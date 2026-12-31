// 가구 정의. 새 가구는 add(...) 하나만 더하면 목록, 배치, 정렬, 주민 행동에 모두 쓰인다.
//   name, group(living|work|guard|hang), w×d(칸, 앞면은 +y), wall(벽 소품)
//   seats: [x, y, 높이, 'sit'|'lie'|'guard'], table(식탁), lines(주민 대사)
//   job: { name, act(손에 드는 소품), cost, gain, meal }, stores(자원 보관), level(자원량에 따라 그림이 바뀜)
//   parts(): 로컬 칸 좌표의 도형 목록. box/cyl/art는 art.js의 kit 참고. 칸 밖으로 나가면 가림이 틀어진다.
(function (root) {
  'use strict';
  const add = root.Core.register;
  const { INK, WOOD, PALE, STEEL, CORAL, TEAL, SUN, env, lite, dark, rand, rr, oval, line, poly, box, cyl, art, legs, grain, patch, leaf, can, cup, panel, rifle, tomato, lettuce, carrotTop } = root.Art.kit;

  add('bunk', { name: '이층 침대', group: 'living', w: 2, seats: [[0.98, 0.5, 1.62, 'lie']], lines: ['위층은 내 자리', '이불 말려야지', '오늘도 무사히'],
    parts: () => {
      const f = '#b9794c', q = '#f2856d', slat = (z) => box([0.04, 0.06, z, 1.96, 0.94, z + 0.14], f, { f: { front: grain } });
      return [
        ...[[0.02, 0.04], [1.88, 0.04], [0.02, 0.86], [1.88, 0.86]].flatMap(([x, y]) => [box([x, y, 0, x + 0.1, y + 0.1, 0.2], f), box([x, y, 0.36, x + 0.1, y + 0.1, 1.26], f), box([x, y, 1.42, x + 0.1, y + 0.1, 1.95], f)]),
        slat(0.21), slat(1.27),
        box([0.14, 0.12, 0.36, 1.86, 0.88, 0.48], '#fff3dc', { r: 2.5 }),
        box([0.2, 0.24, 0.5, 0.52, 0.76, 0.6], '#ffffff', { r: 3.5 }),
        box([0.7, 0.12, 0.5, 1.86, 0.9, 0.58], TEAL, { r: 3, f: { front: patch(SUN), top: (c, w, h) => { c.fillStyle = lite(TEAL, 0.5); for (let x = 20; x < w; x += 30) c.fillRect(x, 0, 6, h); } } }),
        box([0.14, 0.12, 1.42, 1.86, 0.88, 1.54], '#fff3dc', { r: 2.5 }),
        box([0.2, 0.24, 1.55, 0.52, 0.76, 1.64], '#ffffff', { r: 3.5 }),
        box([0.7, 0.12, 1.55, 1.86, 0.88, 1.64], q, { r: 3, tag: 'blanket', f: { top: (c, w, h) => { c.fillStyle = '#ffd7a8'; for (let x = 12; x < w; x += 34) for (let y = 10; y < h; y += 34) { c.beginPath(); c.arc(x + 6, y + 6, 6, 0, 7); c.fill(); } } } }),
        box([0.14, 0.88, 1.7, 1.3, 0.93, 1.78], lite(f, 0.2)),
        // 사다리
        box([1.4, 0.95, 0, 1.46, 0.99, 1.85], lite(f, 0.3), { r: 0.8 }), box([1.76, 0.95, 0, 1.82, 0.99, 1.85], lite(f, 0.3), { r: 0.8 }),
        ...[0.3, 0.65, 1, 1.35].map((z) => box([1.48, 0.95, z, 1.74, 0.98, z + 0.06], lite(f, 0.3), { r: 0.8 })),
      ];
    } });

  add('sofa', { name: '기운 소파', group: 'living', w: 2, seats: [[0.6, 0.6, 0.5], [1.4, 0.6, 0.5]], lines: ['기운 데가 또 터졌네', '여기가 제일 폭신해'],
    parts: () => {
      const c = '#7a86cc';
      return [
        box([0.1, 0.1, 0, 1.9, 0.92, 0.12], dark(WOOD, 0.3)),
        box([0.1, 0.1, 0.14, 1.9, 0.34, 1.02], c, { r: 5, f: { front: patch(CORAL), back: patch(SUN) } }),
        box([0.1, 0.38, 0.14, 0.27, 0.9, 0.68], c, { r: 5 }), box([1.73, 0.38, 0.14, 1.9, 0.9, 0.68], c, { r: 5 }),
        box([0.32, 0.4, 0.14, 0.98, 0.9, 0.48], lite(c, 0.22), { r: 4 }),
        box([1.03, 0.4, 0.14, 1.68, 0.9, 0.48], '#9aa5e0', { r: 4, f: { front: patch(TEAL) } }),
      ];
    } });

  add('table', { name: '나눔 식탁', group: 'living', w: 2, table: true, lines: ['오늘 저녁은 뭘까', '빵은 똑같이 나누기', '식탁 닦아야지'],
    parts: () => [
      ...legs(2, 1, 0.6, dark(WOOD, 0.15), 0.14, 0.12),
      box([0.05, 0.08, 0.6, 1.95, 0.92, 0.7], WOOD, { top: '#dba56c', f: { top: (c, w, h) => {
        for (let i = 1; i < 4; i++) { c.fillStyle = 'rgba(110,55,50,.22)'; c.fillRect(0, (h * i) / 4, w, 2); }
        c.fillStyle = '#fff3d6'; c.fillRect(w * 0.36, 0, w * 0.28, h); c.fillStyle = CORAL; c.fillRect(w * 0.38, 0, 4, h); c.fillRect(w * 0.61, 0, 4, h);
      } } }),
      art(1, 0.5, 0.7, 0.2, 0.5, (c) => { // 수프 냄비
        rr(c, -15, -15, 30, 16, [3, 3, 8, 8], CORAL, dark(CORAL, 0.5), 1.4); oval(c, 0, -15, 15, 6, dark(CORAL, 0.3)); oval(c, 0, -15, 12, 4.4, '#ffd48a'); oval(c, -4, -15, 2.5, 1.4, '#f0883e'); oval(c, 5, -14, 2.2, 1.3, '#6fbf5f');
      }),
      art(0.36, 0.5, 0.7, 0.15, 0.2, cup('#fff8ea')), art(1.64, 0.4, 0.7, 0.15, 0.2, cup(SUN)),
      art(1.62, 0.76, 0.7, 0.12, 0.2, (c) => { oval(c, 0, -1, 11, 5, '#fff8ea'); oval(c, 0, -5, 8, 5, '#d58f4c'); line(c, [[-3, -8], [-1, -4]], '#f3cf94', 1.5); line(c, [[2, -8], [4, -4]], '#f3cf94', 1.5); }),
    ] });

  add('chair', { name: '방석 의자', group: 'living', seats: [[0.5, 0.52, 0.5]], lines: ['방석은 내가 꿰맸어', '삐걱거리네'],
    parts: () => [
      ...legs(1, 1, 0.36, WOOD, 0.18),
      box([0.16, 0.16, 0.36, 0.84, 0.84, 0.43], PALE),
      box([0.22, 0.26, 0.45, 0.78, 0.8, 0.5], TEAL, { r: 3.4 }),
      box([0.16, 0.12, 0.45, 0.25, 0.2, 0.86], WOOD), box([0.75, 0.12, 0.45, 0.84, 0.2, 0.86], WOOD),
      box([0.16, 0.11, 0.87, 0.84, 0.21, 1.12], PALE, { r: 3, f: { back: patch(CORAL), front: patch(SUN) } }),
    ] });

  add('kitchen', { name: '조리대', group: 'living', w: 2, job: { name: '요리', act: 'ladle', cost: { food: 1, water: 1 }, meal: true }, lines: ['수프 냄새다!', '소금은 아껴 쓰자', '곧 밥이야!'],
    parts: () => [
      box([0.04, 0.08, 0, 1.96, 0.9, 0.72], '#6fb3a8', { f: {
        front: (c, w, h) => { [0.03, 0.36, 0.69].forEach((x, i) => { rr(c, w * x, 9, w * 0.29, h - 16, 5, i === 1 ? '#40435c' : '#86c7bb', dark(TEAL, 0.4), 2); }); rr(c, w * 0.4, 22, w * 0.21, 26, 4, '#ffb35a'); line(c, [[w * 0.4, 15], [w * 0.61, 15]], '#cfd6e2', 3); oval(c, w * 0.28, 24, 3.5, 3.5, SUN); oval(c, w * 0.73, 24, 3.5, 3.5, SUN); },
        back: grain } }),
      box([0, 0.04, 0.73, 2, 0.96, 0.8], '#f0dcc0', { f: { top: (c, w, h) => { rr(c, 128, 18, 54, 50, 9, '#a6b6c4', dark(STEEL, 0.3), 2); rr(c, 135, 25, 40, 36, 7, '#7e93a6'); oval(c, 90, 45, 23, 23, '#474a63'); } } }),
      box([1.5, 0.12, 0.8, 1.55, 0.17, 1.12], '#cfd6e2'), box([1.5, 0.18, 1.07, 1.55, 0.36, 1.12], '#cfd6e2'),
      art(0.9, 0.45, 0.8, 0.22, 0.5, (c) => {
        rr(c, -16, -21, 32, 22, [3, 3, 8, 8], '#5d7fb5', dark('#5d7fb5', 0.5), 1.5); oval(c, 0, -21, 16, 6.5, lite('#5d7fb5', 0.35)); oval(c, 0, -25, 3.5, 3, SUN); line(c, [[-16, -15], [-21, -15]], '#40435c', 3); line(c, [[16, -15], [21, -15]], '#40435c', 3);
      }),
      art(0.32, 0.5, 0.8, 0.22, 0.35, (c) => { poly(c, [[-18, -2], [0, -11], [18, -2], [0, 7]], '#c98a56'); oval(c, -3, -5, 7, 4.5, '#f0883e', 0.3); leaf(c, 4, -7, 11, 1, '#5fb46a'); oval(c, 7, 0, 4, 3.4, '#ee5a4f'); }),
    ] });

  add('fridge', { name: '고물 냉장고', group: 'living', stores: 'food', job: { name: '식량 확인', act: 'list' }, lines: ['달걀이 세 개!', '누가 잼 먹었어?', '문 꼭 닫기'],
    parts: () => [
      box([0.12, 0.14, 0, 0.88, 0.88, 0.06], '#40435c'),
      box([0.1, 0.12, 0.07, 0.9, 0.88, 1.55], '#8cc9bd', { r: 4, f: { front: (c, w, h) => {
        line(c, [[2, h * 0.34], [w - 2, h * 0.34]], dark(TEAL, 0.3), 3); line(c, [[14, h * 0.13], [14, h * 0.27]], '#fff8ea', 5); line(c, [[14, h * 0.42], [14, h * 0.62]], '#fff8ea', 5);
        rr(c, 32, h * 0.42, 28, 22, 2, '#fff8ea'); oval(c, 46, h * 0.42 + 12, 6, 6, SUN); rr(c, 44, h * 0.08, 18, 18, 2, '#ffd0d4'); oval(c, 38, h * 0.62, 3.5, 3.5, CORAL); oval(c, 53, h * 0.63, 3.5, 3.5, '#5d7fb5');
      } } }),
      art(0.5, 0.5, 1.55, 0.3, 0.4, (c) => { rr(c, -16, -14, 24, 15, 3, PALE, dark(PALE, 0.5), 1.3); can(c, 8, -23, SUN); }),
    ] });

  add('crate', { name: '식료품 상자', group: 'living', stores: 'food', level: 'food', job: { name: '식량 확인', act: 'list' }, lines: ['통조림 열두 개', '감자는 넉넉해', '사흘은 끄떡없어'],
    parts: () => [
      box([0.1, 0.1, 0, 0.9, 0.9, 0.5], PALE, { top: '#8a5a45', f: { front: (c, w, h) => { grain(c, w, h); rr(c, w * 0.27, 10, w * 0.46, h - 21, 4, '#fff3dc'); oval(c, w / 2, h * 0.5, 8, 8, '#ee5a4f'); leaf(c, w / 2, h * 0.4, 9, 0.7, '#3c9457'); }, back: grain, left: grain, right: grain } }),
      art(0.5, 0.5, 0.5, 0.34, 0.5, (c) => {
        const p = (x, y, rx, col) => { oval(c, x, y, rx + 0.9, rx * 0.85 + 0.9, dark(col, 0.45)); oval(c, x, y, rx, rx * 0.85, col); oval(c, x - rx * 0.3, y - rx * 0.35, rx * 0.28, rx * 0.2, lite(col, 0.6)); };
        if (!env.food) return;
        p(0, 2, 9, '#ee5a4f'); if (env.food < 2) return;
        leaf(c, -13, -8, 20, -0.5, '#5fb46a'); leaf(c, -11, -8, 22, 0, '#4fae62');
        p(-13, -6, 8, '#f0883e'); p(14, -6, 8, '#d9b074');
        if (env.food > 2) { c.save(); c.translate(1, -30); can(c, -10, 0, TEAL); c.restore(); }
        p(0, 2, 9, '#ee5a4f'); p(-9, 5, 6, '#8fcf5f'); p(11, 4, 7, '#d9b074');
      }),
    ] });

  add('shower', { name: '물통 샤워기', group: 'living', job: { name: '샤워 준비', act: 'cup', cost: { water: 1 } }, lines: ['딱 3분만!', '오늘은 따뜻한 물이야', '비누 어디 갔지'],
    parts: () => [
      box([0.08, 0.08, 0, 0.92, 0.92, 0.12], '#dfe8ee', { top: '#b9d8e4', f: { top: (c, w, h) => { oval(c, w / 2, h / 2, 7, 7, '#76809a'); } } }),
      box([0.1, 0.1, 0.13, 0.9, 0.15, 1.7], '#bfe0dc', { f: { front: (c, w, h) => { c.fillStyle = '#e9f7f3'; for (let x = 0; x < w; x += 20) for (let y = 0; y < h; y += 20) if ((x + y) % 40) c.fillRect(x, y, 20, 20); }, back: grain } }),
      box([0.1, 0.17, 0.13, 0.14, 0.88, 1.7], SUN, { f: { left: (c, w, h) => { for (let x = 8; x < w; x += 16) { c.fillStyle = 'rgba(180,100,40,.3)'; c.fillRect(x, 0, 4, h); } }, right: (c, w, h) => { for (let x = 8; x < w; x += 16) { c.fillStyle = 'rgba(180,100,40,.3)'; c.fillRect(x, 0, 4, h); } } } }),
      box([0.84, 0.84, 0.13, 0.9, 0.9, 1.7], '#cfd6e2'),
      box([0.08, 0.08, 1.71, 0.92, 0.92, 1.77], '#98a2ba'),
      cyl(0.5, 0.48, 0.28, 1.78, 2.15, '#5b9fd0', { bands: [0.1] }),
      art(0.55, 0.45, 1.3, 0.1, 0.4, (c) => { line(c, [[0, -22], [0, -8]], '#76809a', 3); poly(c, [[-9, 0], [9, 0], [4, -9], [-4, -9]], '#cfd6e2'); for (const x of [-6, 0, 6]) line(c, [[x, 5], [x, 13]], '#7fd0ee', 1.8); }),
      art(0.6, 0.6, 0.13, 0.12, 0.3, (c) => { oval(c, 0, -3, 9, 6, SUN); oval(c, -5, -10, 5, 5, SUN); poly(c, [[-9, -10], [-14, -8], [-9, -7]], '#f0883e'); oval(c, -6, -11, 1, 1, INK); }),
    ] });

  add('bookshelf', { name: '책장', group: 'living', w: 2, job: { name: '책 고르기', act: 'book' }, lines: ['옛날 지도다', '바다는 이렇게 생겼대', '다음 권을 찾자'],
    parts: () => {
      const cols = [CORAL, TEAL, SUN, '#5d7fb5', '#fff3dc', '#9c6bb0', '#8fcf5f'];
      return [box([0.04, 0.14, 0, 1.96, 0.72, 1.95], '#a86d4a', { f: {
        front: (c, w, h) => {
          const r = rand(11), H = (h - 20) / 3;
          for (let k = 0; k < 3; k++) {
            const y = 7 + k * (H + 3);
            c.fillStyle = '#5e3a40'; c.fillRect(8, y, w - 16, H - 3);
            let x = 12;
            while (x < w - 24) {
              if (r() < 0.1) { x += 10; continue; }
              if (k === 1 && x > 70 && x < 100) { rr(c, x, y + H - 35, 32, 32, 16, '#74c3df', '#fff3dc', 2); oval(c, x + 12, y + H - 22, 7, 6, '#7bc276'); x += 40; continue; }
              const bw = 9 + r() * 8, bh = H * (0.6 + r() * 0.28), col = cols[Math.floor(r() * cols.length)];
              rr(c, x, y + H - 3 - bh, bw, bh, 1.5, col); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 2, y + H - bh + 5, bw - 4, 3); x += bw + 1.5;
            }
          }
        }, back: grain, left: grain, right: grain } }),
        art(0.4, 0.43, 1.95, 0.2, 0.5, (c) => { rr(c, -9, -12, 18, 12, [2, 2, 5, 5], '#fff3dc', dark(PALE, 0.4), 1.2); for (const a of [-0.9, 0.9, -0.4, 0.4, 0]) leaf(c, 0, -12, 17, a, '#5fb46a'); }),
        box([1.2, 0.25, 1.95, 1.75, 0.62, 2.12], SUN, { f: { front: (c, w, h) => rr(c, w / 2 - 12, 4, 24, h - 8, 2, '#fff3dc') } }),
      ];
    } });

  add('tv', { name: '고친 게임기', group: 'living', job: { name: '게임', act: null }, lines: ['한 판만 더!', '최고 기록이다', '이번엔 내 차례'],
    parts: () => [
      box([0.1, 0.18, 0, 0.9, 0.86, 0.42], WOOD, { f: { front: (c, w, h) => { grain(c, w, h); rr(c, 12, 12, 34, 18, 3, '#40435c'); oval(c, 22, 21, 3.5, 3.5, CORAL); oval(c, 36, 21, 3.5, 3.5, '#7ee0c5'); }, back: grain, left: grain, right: grain } }),
      box([0.14, 0.24, 0.43, 0.86, 0.8, 1.02], '#f0937a', { r: 4, f: { front: (c, w, h) => {
        rr(c, 7, 7, w - 26, h - 14, 8, '#31406b'); c.fillStyle = '#7ee0c5'; for (const [x, y] of [[14, 38], [20, 38], [26, 32], [32, 32], [38, 38]]) c.fillRect(x, y, 6, 6); c.fillStyle = SUN; c.fillRect(30, 18, 6, 6); c.fillStyle = CORAL; c.fillRect(17, 24, 6, 6); oval(c, w - 10, 16, 4, 4, '#fff3dc'); oval(c, w - 10, 30, 4, 4, '#fff3dc');
      } } }),
      art(0.5, 0.5, 1.03, 0.1, 0.4, (c) => { line(c, [[0, 0], [-11, -22]], '#76809a', 2); line(c, [[0, 0], [11, -20]], '#76809a', 2); oval(c, -11, -22, 2.4, 2.4, SUN); oval(c, 11, -20, 2.4, 2.4, SUN); }),
    ] });

  add('workbench', { name: '작업대', group: 'work', w: 2, job: { name: '수리', act: 'hammer', cost: { parts: 1 } }, lines: ['라디오 고쳐 볼까', '나사 하나가 없네', '거의 다 됐어!'],
    parts: () => [
      ...legs(2, 1, 0.62, '#76809a', 0.1, 0.11), box([0.14, 0.18, 0.16, 1.86, 0.86, 0.22], '#98a2ba'),
      box([0.3, 0.3, 0.23, 0.86, 0.76, 0.46], CORAL, { f: { front: (c, w, h) => { rr(c, w / 2 - 9, 5, 18, 7, 2, SUN); } } }),
      box([0.03, 0.06, 0.62, 1.97, 0.94, 0.73], '#c98a56', { f: { front: (c, w) => { c.fillStyle = SUN; for (let x = 0; x < w; x += 24) poly(c, [[x, 0], [x + 12, 0], [x + 6, 11], [x - 6, 11]], SUN); } } }),
      box([0.1, 0.12, 0.74, 0.5, 0.3, 1.02], TEAL, { f: { front: (c, w, h) => { for (const x of [7, 22]) rr(c, x, 5, 11, h - 10, 2, '#fff3dc'); } } }),
      art(1.35, 0.55, 0.73, 0.26, 0.6, (c) => { // 수리 중인 라디오
        line(c, [[10, -24], [20, -42]], '#76809a', 1.8); oval(c, 20, -42, 2, 2, CORAL); rr(c, -20, -25, 40, 25, 5, '#f3dfb5', dark(WOOD, 0.5), 1.5); oval(c, -9, -12, 8, 8, '#8a5a45'); oval(c, -9, -12, 4.5, 4.5, '#c98a56'); rr(c, 3, -20, 13, 7, 2, '#7ee0c5'); oval(c, 6, -6, 2.4, 2.4, CORAL); oval(c, 13, -6, 2.4, 2.4, TEAL);
      }),
      art(0.55, 0.6, 0.73, 0.2, 0.3, (c) => { oval(c, -6, -3, 6, 4, '#76809a'); oval(c, -6, -4, 2.4, 1.6, '#40435c'); line(c, [[4, 2], [16, -4]], SUN, 4); line(c, [[16, -4], [22, -7]], '#cfd6e2', 2.4); }),
    ] });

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

  add('scrap', { name: '자재 더미', group: 'work', w: 2, stores: 'parts', job: { name: '자재 고르기', act: 'list' }, lines: ['이건 아직 쓸 만해', '판자는 이쪽으로', '보물이다!'],
    parts: () => [
      box([0.08, 0.14, 0, 1.3, 0.34, 0.14], '#c98a56', { f: { right: grain } }), box([0.08, 0.4, 0, 1.3, 0.62, 0.14], '#dba56c'), box([0.08, 0.68, 0, 1.3, 0.88, 0.14], '#b97a50', { f: { front: grain } }),
      box([0.16, 0.2, 0.15, 1.2, 0.44, 0.28], '#e6b980'), box([0.16, 0.5, 0.15, 1.2, 0.78, 0.28], '#c98a56', { f: { front: grain } }),
      box([0.3, 0.26, 0.29, 0.86, 0.72, 0.62], '#8fa3b5', { f: { front: (c, w, h) => { for (let x = 5; x < w; x += 9) { c.fillStyle = 'rgba(47,42,74,.3)'; c.fillRect(x, 4, 4, h - 8); } } } }),
      cyl(1.62, 0.36, 0.25, 0, 0.18, '#40435c', { top: '#5b5f7d' }), cyl(1.62, 0.36, 0.25, 0.19, 0.37, '#40435c', { top: '#5b5f7d', deco: () => {} }),
      art(1.62, 0.36, 0.38, 0.2, 0.3, (c) => { oval(c, 0, 0, 9, 4.5, '#2f2a4a'); }),
      art(1.6, 0.8, 0, 0.12, 0.3, (c) => { oval(c, -5, -6, 9, 9, '#76809a'); oval(c, -5, -6, 4, 4, '#d5dde4'); for (let i = 0; i < 8; i++) { const a = i * 0.785; oval(c, -5 + Math.cos(a) * 9, -6 + Math.sin(a) * 9, 2.3, 2.3, '#76809a'); } }),
      art(1.05, 0.5, 0.29, 0.13, 0.5, (c) => { line(c, [[-6, 0], [2, -28]], '#d98268', 5); line(c, [[4, 0], [9, -22]], '#cfd6e2', 4); }),
    ] });

  add('partshelf', { name: '부품 선반', group: 'work', w: 2, stores: 'parts', level: 'parts', job: { name: '부품 정리', act: 'list' }, lines: ['나사는 크기별로', '건전지 찾았다', '이름표 붙여야지'],
    parts: () => [
      box([0.05, 0.16, 0, 1.95, 0.76, 1.8], '#76809a', { f: { front: (c, w, h) => {
        const r = rand(19), H = (h - 12) / 4, cols = [CORAL, TEAL, SUN, '#5d7fb5', '#e6b980'];
        for (let k = 0; k < 4; k++) { const y = 5 + k * H; c.fillStyle = '#383a58'; c.fillRect(8, y, w - 16, H - 5);
          for (let i = 0; i < 5; i++) { if ((i * 7 + k * 5) % 10 > 2 + env.parts * 2) continue; const x = 12 + i * 33.5, col = cols[Math.floor(r() * 5)]; rr(c, x, y + 11, 30, H - 17, [2, 2, 5, 5], col); rr(c, x + 7, y + 18, 16, 8, 1, '#fff8ea'); for (let n = 0; n < 3; n++) oval(c, x + 7 + n * 8, y + 10, 4, 4, '#cfd6e2'); } }
      }, back: (c, w, h) => { line(c, [[8, 8], [w - 8, h - 8]], '#98a2ba', 5); line(c, [[w - 8, 8], [8, h - 8]], '#98a2ba', 5); } } }),
      box([0.2, 0.24, 1.81, 0.85, 0.68, 2.08], PALE, { f: { front: (c, w, h) => { c.fillStyle = 'rgba(200,63,88,.7)'; c.fillRect(w / 2 - 5, 0, 10, h); } } }),
      art(1.4, 0.46, 1.81, 0.2, 0.4, (c) => { rr(c, -17, -15, 34, 16, 4, '#5d7fb5', dark('#5d7fb5', 0.5), 1.3); oval(c, -8, -7, 5, 5, '#dcefff'); oval(c, 8, -7, 5, 5, '#dcefff'); }),
    ] });

  add('generator', { name: '덜덜 발전기', group: 'work', job: { name: '발전기 점검', act: 'hammer' }, lines: ['오늘도 잘 돈다', '덜덜덜덜', '불 안 꺼지게 부탁해'],
    parts: () => [
      box([0.1, 0.12, 0, 0.9, 0.2, 0.08], '#40435c'), box([0.1, 0.8, 0, 0.9, 0.88, 0.08], '#40435c'),
      box([0.14, 0.18, 0.09, 0.86, 0.84, 0.62], SUN, { r: 3, f: { front: (c, w, h) => { rr(c, 6, 9, 30, h - 18, 4, '#40435c'); for (let y = 15; y < h - 14; y += 7) line(c, [[11, y], [31, y]], '#8fa3b5', 2.4); oval(c, w - 17, 17, 9, 9, '#fff8ea'); line(c, [[w - 17, 17], [w - 12, 11]], CORAL, 2.6); oval(c, w - 24, h - 13, 4, 4, '#7ee0c5'); oval(c, w - 12, h - 13, 4, 4, CORAL); }, back: grain } }),
      box([0.24, 0.28, 0.63, 0.62, 0.72, 0.86], CORAL, { r: 3 }), cyl(0.42, 0.5, 0.07, 0.87, 0.93, '#40435c'),
      cyl(0.75, 0.36, 0.06, 0.63, 1.15, '#8fa3b5'),
      art(0.5, 0.78, 0.66, 0.05, 0.4, (c) => { poly(c, [[0, 4], [-6, 13], [-1, 13], [-4, 21], [6, 10], [1, 10], [4, 4]], '#40435c'); }),
    ] });

  add('planter', { name: '텃밭 화분', group: 'work', w: 2, job: { name: '텃밭 가꾸기', act: 'water', cost: { water: 1 }, gain: { food: 2 } }, lines: ['물 줄 시간이야', '싹이 났어!', '토마토야 힘내'],
    parts: () => [
      box([0.06, 0.16, 0, 1.94, 0.86, 0.42], '#b97a50', { top: '#6b4438', f: { front: (c, w, h) => { grain(c, w, h); rr(c, 16, 9, 42, 20, 3, '#fff3dc'); leaf(c, 37, 27, 16, 0.5, '#4fae62'); }, back: grain, left: grain, right: grain, top: (c, w, h) => { for (let x = 14; x < w; x += 22) oval(c, x, (x * 7) % h, 4, 3, '#83584a'); } } }),
      art(0.38, 0.5, 0.42, 0.24, 0.8, tomato), art(0.82, 0.62, 0.42, 0.16, 0.3, lettuce), art(1.2, 0.42, 0.42, 0.16, 0.3, carrotTop), art(1.62, 0.5, 0.42, 0.24, 0.8, tomato),
    ] });

  add('tank', { name: '물탱크', group: 'work', stores: 'water', level: 'water', job: { name: '빗물 받기', act: 'cup', gain: { water: 1 } }, lines: ['빗물이 모였네', '새는 데는 없네', '한 컵만 마실게'],
    parts: () => [
      box([0.16, 0.16, 0, 0.84, 0.84, 0.2], WOOD, { f: { front: grain, right: grain, left: grain, back: grain } }),
      cyl(0.5, 0.5, 0.36, 0.21, 1.4, '#5b9fd0', { bands: [0.16, 0.96], deco: (c, rx, h) => {
        rr(c, -9, -h * 0.72 + 8, 12, h * 0.5, 6, '#e8f6ff', dark('#5b9fd0', 0.45), 1.5); { const k = Math.max(4, (h * 0.5 - 4) * env.water / 4); rr(c, -7, -h * 0.22 + 6 - k, 8, k, 4, '#48c0e8'); } // 수위계
        line(c, [[14, 4], [22, 6], [22, 11]], '#cfd6e2', 4); oval(c, 15, 0, 4, 2, CORAL); oval(c, 22, 15, 1.7, 2.4, '#8ad8f5');
      } }),
      cyl(0.5, 0.5, 0.17, 1.41, 1.5, '#3f7fb0'),
    ] });

  add('stool', { name: '페인트통 걸상', group: 'work', seats: [[0.5, 0.5, 0.5]], lines: ['앉으면 덜컹해', '페인트 다 말랐지?'],
    parts: () => [
      cyl(0.5, 0.5, 0.25, 0, 0.4, '#d5dde4', { bands: [0.05, 0.34], deco: (c, rx, h) => { rr(c, -rx * 0.75, -h * 0.55 + 6, rx * 1.4, 10, 3, TEAL); poly(c, [[6, -h + 6], [12, -h + 7], [11, -h + 17], [8, -h + 18]], TEAL); } }),
      cyl(0.5, 0.5, 0.27, 0.41, 0.49, CORAL),
    ] });

  add('radio', { name: '무전기 탁자', group: 'work', job: { name: '무전 듣기', act: 'list' }, lines: ['여기는 달그락, 응답해', '치직… 누구 있어요?', '북쪽은 비가 온대'],
    parts: () => [
      ...legs(1, 1, 0.56, '#8a5a45', 0.14, 0.1), box([0.08, 0.1, 0.56, 0.92, 0.9, 0.65], WOOD),
      box([0.16, 0.2, 0.66, 0.84, 0.58, 1.08], '#6f8f6a', { r: 2, f: { front: (c, w, h) => { rr(c, 6, 6, 32, 15, 2, '#ffe2a6'); line(c, [[12, 19], [26, 9]], CORAL, 2.2); oval(c, w - 16, 14, 8, 8, '#40435c'); oval(c, w - 16, 14, 3, 3, SUN); for (const x of [10, 21, 32]) oval(c, x, h - 9, 3.6, 3.6, '#fff3dc'); }, back: grain } }),
      art(0.72, 0.36, 1.09, 0.08, 0.8, (c) => { line(c, [[0, 0], [5, -38]], '#cfd6e2', 2); oval(c, 5, -39, 3, 3, CORAL); }),
      art(0.42, 0.75, 0.65, 0.12, 0.2, (c) => { c.beginPath(); c.arc(0, -2, 8, Math.PI, 0); c.strokeStyle = '#40435c'; c.lineWidth = 3; c.stroke(); oval(c, -8, 0, 4, 5, CORAL); oval(c, 8, 0, 4, 5, CORAL); }),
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

  // ---- 앞쪽을 막는 방어 가구 ----
  add('barricade', { name: '책걸상 바리케이드', group: 'guard', w: 2, job: { name: '바리케이드 보강', act: 'hammer', cost: { parts: 1 } }, lines: ['3학년 책상까지 다 썼어', '흔들리면 끈으로 묶자', '이 정도면 못 넘어와'],
    parts: () => [
      ...[0.08, 1.06].flatMap((x) => [...[[0, 0.2], [0.76, 0.2], [0, 0.74], [0.76, 0.74]].map(([a, b]) => box([x + a, b, 0, x + a + 0.08, b + 0.08, 0.46], '#76809a', { r: 0.8 })), box([x - 0.02, 0.18, 0.47, x + 0.86, 0.84, 0.56], PALE, { f: { front: grain } })]),
      box([0.16, 0.3, 0.1, 0.82, 0.7, 0.4], '#a86d4a', { f: { front: grain, right: grain } }),
      box([0.3, 0.24, 0.57, 0.36, 0.8, 1.12], WOOD, { f: { right: grain, left: grain } }), // 옆으로 세운 책상 상판
      ...[[0.3], [0.7]].map(([y]) => box([0.37, y, 0.95, 0.86, y + 0.06, 1.01], '#76809a', { r: 0.8 })),
      box([1.0, 0.28, 0.57, 1.56, 0.78, 0.64], TEAL), // 뒤집힌 의자
      ...[[1.02, 0.3], [1.48, 0.3], [1.02, 0.7], [1.48, 0.7]].map(([x, y]) => box([x, y, 0.65, x + 0.06, y + 0.06, 1.1], '#cfd6e2', { r: 0.8 })),
      box([1.62, 0.3, 0.57, 1.86, 0.74, 0.86], CORAL, { f: { front: (c, w, h) => rr(c, 5, 6, w - 10, h - 14, 2, '#fff3dc') } }),
      panel([0.02, 0.86, 0, 1.98, 0.9, 1.1], (c, w, h) => { // 가로질러 박은 판자와 줄
        for (const [a, b, col] of [[h * 0.86, h * 0.3, WOOD], [h * 0.42, h * 0.74, PALE]]) { line(c, [[8, a], [w - 8, b]], dark(col, 0.5), 17); line(c, [[8, a], [w - 8, b]], col, 13.5); for (const x of [14, w - 14]) oval(c, x, x < 50 ? a : b, 2.6, 2.6, '#40435c'); }
        rr(c, w * 0.4, h * 0.38, 40, 28, 3, SUN, dark(SUN, 0.5), 2); poly(c, [[w * 0.4 + 20, h * 0.38 + 5], [w * 0.4 + 31, h * 0.38 + 23], [w * 0.4 + 9, h * 0.38 + 23]], INK); line(c, [[w * 0.4 + 20, h * 0.38 + 12], [w * 0.4 + 20, h * 0.38 + 16]], SUN, 2.5);
      }),
    ] });

  add('fence', { name: '판자 울타리', group: 'guard', w: 2, job: { name: '울타리 보강', act: 'hammer', cost: { parts: 1 } }, lines: ['못이 빠졌네', '틈으로 바람이 들어와', '한 장 더 덧대자'],
    parts: () => [
      box([0.1, 0.34, 0, 0.22, 0.46, 1.3], '#8a5a45'), box([1.78, 0.34, 0, 1.9, 0.46, 1.3], '#8a5a45'),
      ...[1.08, 1.32, 0.98, 1.24, 1.12, 1.36, 1.02].map((h, i) => box([0.06 + i * 0.27, 0.48, 0.04, 0.3 + i * 0.27, 0.56, h], ['#c98a56', '#b97a50', '#dba56c', '#a86d4a', '#c98a56', '#8fb0a8', '#dba56c'][i], { f: { front: (c, w, h2) => { oval(c, w / 2, 14, 2.2, 2.2, '#40435c'); oval(c, w / 2, h2 - 16, 2.2, 2.2, '#40435c'); line(c, [[w * 0.3, 30], [w * 0.36, h2 - 34]], 'rgba(90,40,50,.3)', 2); } } })),
      box([0.02, 0.57, 0.34, 1.98, 0.63, 0.5], PALE), box([0.3, 0.57, 0.78, 1.96, 0.63, 0.93], '#b97a50', { f: { front: grain } }),
      box([0.3, 0.68, 0, 0.38, 0.92, 0.1], '#8a5a45'), box([1.6, 0.68, 0, 1.68, 0.92, 0.1], '#8a5a45'),
    ] });

  add('sandbag', { name: '모래주머니', group: 'guard', w: 2, job: { name: '모래주머니 쌓기', act: 'list' }, lines: ['하나만 더 쌓자', '허리가 삐끗했어', '낮잠 자기 딱 좋은데'],
    parts: () => {
      const bag = (x, y, z, i) => box([x, y, z, x + 0.56, y + 0.34, z + 0.17], ['#d9c08a', '#cbb07c', '#e2cc9a'][i % 3], { r: 4.5, f: { front: (c, w, h) => line(c, [[w - 9, 2], [w - 9, h - 2]], '#a88a5a', 2.4) } });
      return [
        ...[0, 1, 2].flatMap((i) => [bag(0.08 + i * 0.63, 0.12, 0.03, i), bag(0.08 + i * 0.63, 0.54, 0.03, i + 1)]),
        ...[0, 1, 2].map((i) => bag(0.08 + i * 0.63, 0.32, 0.27, i + 2)),
        bag(0.36, 0.33, 0.51, 0), bag(1.02, 0.33, 0.51, 1),
      ];
    } });

  add('wire', { name: '가시철조망', group: 'guard', w: 2, job: { name: '철조망 점검', act: 'list' }, lines: ['소매 조심!', '깡통 방울 이상 없음', '여기는 못 지나와'],
    parts: () => [
      ...[0.1, 1.76].flatMap((x) => [box([x, 0.2, 0, x + 0.12, 0.3, 0.3], '#8a5a45'), box([x, 0.7, 0, x + 0.12, 0.8, 0.3], '#8a5a45'), box([x, 0.42, 0, x + 0.12, 0.56, 0.95], '#a86d4a')]),
      box([0.24, 0.45, 0.16, 1.74, 0.53, 0.26], WOOD),
      panel([0.04, 0.6, 0.02, 1.96, 0.64, 1.04], (c, w, h) => {
        c.lineCap = 'round';
        for (let x = 24; x < w - 14; x += 21) { c.beginPath(); c.ellipse(x, h * 0.5, 23, 36, 0.12, 0, 7); c.strokeStyle = '#4d5470'; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = '#d5dde4'; c.lineWidth = 2.1; c.stroke();
          for (let k = 0; k < 5; k++) { const a = k * 1.26 + x, px = x + Math.cos(a) * 23, py = h * 0.5 + Math.sin(a) * 36; line(c, [[px - 4, py - 4], [px + 4, py + 4]], '#eef2f8', 1.8); line(c, [[px + 4, py - 4], [px - 4, py + 4]], '#4d5470', 1.4); } }
        for (const [x, col] of [[58, CORAL], [128, SUN]]) { line(c, [[x, 14], [x, 32]], '#cfd6e2', 1.8); can(c, x - 10, 32, col); } // 깡통 경보
      }),
    ] });

  add('gunrack', { name: '총기 거치대', group: 'guard', w: 2, job: { name: '총기 손질', act: 'cloth' }, lines: ['손질은 매일매일', '안전장치 확인!', '제자리에 걸어 둬'],
    parts: () => [
      box([0.06, 0.2, 0, 1.94, 0.8, 0.2], '#8a5a45', { f: { front: (c, w) => { for (let i = 0; i < 4; i++) rr(c, 12 + i * 43, 5, 30, 10, 2, '#fff3dc'); } } }),
      box([0.06, 0.24, 0.21, 1.94, 0.34, 1.35], '#6f8f7e', { f: { front: (c, w) => { rr(c, 8, 8, w - 16, 16, 3, '#557363'); }, back: grain } }),
      panel([0.1, 0.5, 0.21, 1.9, 0.54, 1.4], (c, w, h) => { [CORAL, TEAL, SUN, '#5d7fb5'].forEach((col, i) => { c.save(); c.translate(27 + i * 42, h - 6); c.rotate(-Math.PI / 2); rifle(c, 1.55, col); c.restore(); }); }),
      box([0.06, 0.56, 0.78, 1.94, 0.62, 0.86], PALE),
    ] });

  add('armory', { name: '무기 보관함', group: 'guard', job: { name: '장비 점검', act: 'list' }, lines: ['탄약 수 맞음', '열쇠는 점장이 갖고 있어', '쓸 일이 없으면 좋겠다'],
    parts: () => [
      box([0.12, 0.16, 0, 0.88, 0.84, 1.62], '#6b7a9c', { r: 2, f: { front: (c, w, h) => {
        rr(c, 6, 8, w / 2 - 8, h - 18, 3, '#8492b5', '#4d5470', 2); rr(c, w / 2 + 2, 8, w / 2 - 8, h - 18, 3, '#8492b5', '#4d5470', 2);
        for (const x of [14, w / 2 + 10]) for (const y of [18, 26, 34]) line(c, [[x, y], [x + 15, y]], '#4d5470', 2.4);
        rr(c, w / 2 - 9, h * 0.45, 18, 20, 4, SUN, dark(SUN, 0.5), 2); oval(c, w / 2, h * 0.45 + 9, 3, 3.6, INK); rr(c, 12, h * 0.68, 20, 20, 3, '#fff3dc'); leaf(c, 22, h * 0.68 + 17, 14, 0, '#4fae62');
      }, back: grain } }),
      box([0.2, 0.26, 1.63, 0.66, 0.72, 1.86], '#7a8a58', { f: { front: (c, w, h) => { rr(c, w / 2 - 7, 6, 14, h - 12, 1, SUN); } } }),
    ] });

  add('tower', { name: '감시대', group: 'guard', seats: [[0.5, 0.42, 1.12, 'guard']], lines: ['높은 데가 좋아'],
    parts: () => [
      ...legs(1, 1, 1, '#a86d4a', 0.06, 0.11),
      box([0.18, 0.12, 0.46, 0.82, 0.18, 0.54], '#8a5a45'), box([0.18, 0.82, 0.4, 0.82, 0.88, 0.5], '#8a5a45'), box([0.82, 0.2, 0.4, 0.88, 0.8, 0.5], '#8a5a45'),
      box([0.02, 0.02, 1.01, 0.98, 0.98, 1.11], PALE, { f: { front: grain } }),
      box([0.06, 0.78, 1.12, 0.94, 0.94, 1.27], '#d9c08a', { r: 4 }), box([0.14, 0.78, 1.33, 0.86, 0.94, 1.45], '#cbb07c', { r: 4 }),
      box([0.03, 0.04, 1.12, 0.1, 0.12, 1.75], '#8a5a45'), box([0.9, 0.04, 1.12, 0.97, 0.12, 1.75], '#8a5a45'),
      box([0.12, 0.05, 1.5, 0.88, 0.1, 1.58], '#8a5a45'),
      art(0.94, 0.08, 1.76, 0.04, 0.5, (c) => { line(c, [[0, 0], [0, -30]], '#8a5a45', 2.6); poly(c, [[0, -30], [20, -24], [0, -15]], CORAL); }),
    ] });

  add('window', { name: '하늘 창문', group: 'hang', w: 2, wall: true,
    parts: () => [box([0.08, 0.98, 1.15, 1.92, 1.06, 2.95], '#fff3dc', { f: { front: (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4b4f94'); g.addColorStop(0.55, '#c77bb0'); g.addColorStop(1, '#ffc38a');
      rr(c, 12, 12, w - 24, h - 24, 4, g); c.save(); c.beginPath(); c.rect(12, 12, w - 24, h - 24); c.clip();
      oval(c, w * 0.7, 48, 23, 23, '#fff0c4'); line(c, [[w * 0.7 - 6, 26], [w * 0.7 + 1, 42], [w * 0.7 - 7, 54], [w * 0.7 + 3, 70]], '#b77bb0', 2.5); // 금 간 달
      line(c, [[30, 30], [62, 58]], 'rgba(255,244,200,.55)', 4); oval(c, 63, 59, 4, 4, '#fff8dc');
      c.fillStyle = '#75528d'; [[8, 44, 30], [40, 62, 24], [68, 34, 34], [104, 70, 22], [130, 42, 40]].forEach(([x, bh, bw]) => c.fillRect(x, h - 12 - bh, bw, bh)); poly(c, [[104, h - 80], [126, h - 66], [126, h - 90], [116, h - 78]], '#75528d'); c.restore();
      c.fillStyle = '#fff3dc'; c.fillRect(w / 2 - 4, 8, 8, h - 16); c.fillRect(8, h * 0.52, w - 16, 7);
      line(c, [[w * 0.12, h * 0.6], [w * 0.36, h * 0.72]], '#e8d9a8', 9); line(c, [[w * 0.14, h * 0.72], [w * 0.34, h * 0.6]], '#e8d9a8', 9); // 테이프 자국
    } } }), box([0, 0.98, 1.05, 2, 1.18, 1.14], WOOD)] });

  add('shelf', { name: '벽 선반', group: 'hang', w: 2, wall: true,
    parts: () => [
      box([0.05, 1, 1.85, 1.95, 1.26, 1.93], WOOD), box([0.3, 1, 1.68, 0.36, 1.18, 1.84], dark(WOOD, 0.2)), box([1.64, 1, 1.68, 1.7, 1.18, 1.84], dark(WOOD, 0.2)),
      art(0.3, 1.14, 1.93, 0.1, 0.4, (c) => can(c, -10, -26, CORAL)), art(0.72, 1.14, 1.93, 0.1, 0.4, (c) => { rr(c, -8, -22, 16, 22, 4, '#ffe2a6', dark(SUN, 0.4), 1.2); rr(c, -7, -14, 14, 13, 3, '#e88a4a'); rr(c, -9, -26, 18, 6, 2, TEAL); }),
      art(1.16, 1.14, 1.93, 0.1, 0.4, (c) => { rr(c, -8, -9, 16, 9, 2, '#fff3dc', dark(PALE, 0.4), 1); for (const a of [-1.1, -0.4, 0.4, 1.1]) leaf(c, 0, -9, 17, a, '#5fb46a'); line(c, [[-6, -8], [-12, 4], [-9, 13]], '#5fb46a', 2); leaf(c, -9, 13, 8, 2.6, '#8fcf5f'); }),
      art(1.62, 1.14, 1.93, 0.1, 0.5, (c) => { // 헝겊 곰
        oval(c, 0, -7, 8, 8, '#c98a56'); oval(c, -6, -23, 3.6, 3.6, '#c98a56'); oval(c, 6, -23, 3.6, 3.6, '#c98a56'); oval(c, 0, -18, 8.5, 7.5, '#dba56c'); oval(c, -3, -19, 1.2, 1.5, INK); oval(c, 3, -19, 1.2, 1.5, INK); oval(c, 0, -16, 1.6, 1.1, INK); line(c, [[-6, -11], [6, -11]], CORAL, 3);
      }),
    ] });

  add('clock', { name: '괘종시계', group: 'hang', wall: true,
    parts: () => [box([0.24, 1, 1.35, 0.76, 1.14, 2.75], '#a86d4a', { f: { front: (c, w, h) => {
      oval(c, w / 2, 30, 21, 21, SUN); oval(c, w / 2, 30, 17, 17, '#fff8ea'); line(c, [[w / 2, 30], [w / 2, 18]], INK, 3); line(c, [[w / 2, 30], [w / 2 - 8, 25]], INK, 3);
      rr(c, 10, 58, w - 20, h - 68, 5, '#5e3a40'); line(c, [[w / 2, 60], [w / 2 + 4, h - 32]], SUN, 3); oval(c, w / 2 + 4, h - 28, 9, 9, SUN);
    } } })] });
})(globalThis);

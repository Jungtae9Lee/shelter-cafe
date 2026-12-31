// 모든 그림을 캔버스 도형으로 직접 그린다. 외부 이미지는 쓰지 않는다.
(function (root) {
  'use strict';
  const C = root.Core, { HW, HH, ZP, N, WALL, project } = C;
  const INK = '#2f2a4a';

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixCache = new Map();
  function mix(a, b, t) {
    const k = a + b + t;
    if (!mixCache.has(k)) {
      const p = rgb(a), q = rgb(b);
      mixCache.set(k, '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''));
    }
    return mixCache.get(k);
  }
  const lite = (c, t = 0.2) => mix(c, '#fff8ea', t), dark = (c, t = 0.2) => mix(c, '#3a2350', t);
  function rand(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

  function rr(c, x, y, w, h, r, fill, stroke, lw = 2) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); }
  function line(c, pts, color, w) {
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke();
  }
  function poly(c, pts, fill) {
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = fill; c.fill();
  }

  // ---- 입체 도형 ----
  // 면 그림은 100단위 = 1칸 좌표계에서 그린다.
  function onFace(c, b, face, fn) {
    const [x0, y0, z0, x1, y1, z1] = b;
    c.save();
    if (face === 'L') { const p = project(x0, y1, z1); c.transform(HW / 100, HH / 100, 0, ZP / 100, p[0], p[1]); fn(c, (x1 - x0) * 100, (z1 - z0) * 100); }
    else if (face === 'R') { const p = project(x1, y1, z1); c.transform(HW / 100, -HH / 100, 0, ZP / 100, p[0], p[1]); fn(c, (y1 - y0) * 100, (z1 - z0) * 100); }
    else { const p = project(x0, y0, z1); c.transform(HW / 100, HH / 100, -HW / 100, HH / 100, p[0], p[1]); fn(c, (x1 - x0) * 100, (y1 - y0) * 100); }
    c.restore();
  }
  // 로컬 면 이름 → 현재 회전에서 보이는 두 면
  const LEFT_FACE = ['front', 'right', 'back', 'left'], RIGHT_FACE = ['right', 'back', 'left', 'front'];

  function hexPts(b) {
    const [x0, y0, z0, x1, y1, z1] = b;
    return [project(x0, y0, z1), project(x1, y0, z1), project(x1, y0, z0), project(x1, y1, z0), project(x0, y1, z0), project(x0, y1, z1)];
  }
  function drawBox(c, p, b, rot) {
    const [x0, y0, z0, x1, y1, z1] = b, r = p.r ?? 1.2, col = p.c;
    if (p.ghost) { const L = p.f[LEFT_FACE[rot]], R = p.f[RIGHT_FACE[rot]]; if (L) onFace(c, b, 'L', L); if (R) onFace(c, b, 'R', R); return; }
    c.lineJoin = 'round';
    const path = (pts) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); };
    path(hexPts(b)); c.strokeStyle = dark(col, 0.5); c.lineWidth = r * 2 + 1.8; c.stroke();
    const face = (pts, f) => { path(pts); c.fillStyle = c.strokeStyle = f; c.lineWidth = r * 2; c.stroke(); c.fill(); };
    face([project(x0, y1, z1), project(x1, y1, z1), project(x1, y1, z0), project(x0, y1, z0)], col);
    face([project(x1, y1, z1), project(x1, y0, z1), project(x1, y0, z0), project(x1, y1, z0)], dark(col, 0.2));
    face([project(x0, y0, z1), project(x1, y0, z1), project(x1, y1, z1), project(x0, y1, z1)], lite(p.top || col, p.top ? 0 : 0.28));
    if (r > 3) { const a = project(x0, y1, z1), m = project(x1, y1, z1); line(c, [a, m], lite(col, 0.45), 1.6); }
    if (p.f) {
      const L = p.f[LEFT_FACE[rot]], R = p.f[RIGHT_FACE[rot]];
      if (L) onFace(c, b, 'L', L);
      if (R) onFace(c, b, 'R', (g, w, h) => { R(g, w, h); g.fillStyle = 'rgba(58,35,80,.16)'; g.fillRect(0, 0, w, h); });
      if (p.f.top) onFace(c, b, 'T', p.f.top);
    }
  }
  function drawCyl(c, p, b) {
    const cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2, r = (b[3] - b[0]) / 2, rx = r * Math.SQRT2 * HW, ry = rx / 2;
    const [sx, sb] = project(cx, cy, b[2]), st = sb - (b[5] - b[2]) * ZP, col = p.c;
    const g = c.createLinearGradient(sx - rx, 0, sx + rx, 0);
    g.addColorStop(0, col); g.addColorStop(0.3, lite(col, 0.25)); g.addColorStop(1, dark(col, 0.3));
    c.beginPath(); c.ellipse(sx, sb, rx, ry, 0, 0, Math.PI); c.lineTo(sx - rx, st); c.ellipse(sx, st, rx, ry, 0, Math.PI, 0); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = dark(col, 0.5); c.lineWidth = 1.6; c.stroke();
    (p.bands || []).forEach((z) => { c.beginPath(); c.ellipse(sx, sb - z * ZP, rx, ry, 0, 0, Math.PI); c.strokeStyle = dark(col, 0.35); c.lineWidth = 3; c.stroke(); });
    c.beginPath(); c.ellipse(sx, st, rx, ry, 0, 0, 7); c.fillStyle = p.top || lite(col, 0.3); c.fill(); c.strokeStyle = dark(col, 0.5); c.lineWidth = 1.2; c.stroke();
    if (p.deco) { c.save(); c.translate(sx, sb); p.deco(c, rx, sb - st); c.restore(); }
  }
  // 좌표는 [x0,y0,z0,x1,y1,z1] 로컬 칸 단위
  const box = (b, c, o = {}) => ({ b, c, ...o });
  const cyl = (x, y, r, z0, z1, c, o = {}) => ({ b: [x - r, y - r, z0, x + r, y + r, z1], c, cyl: true, ...o });
  const art = (x, y, z, r, h, draw) => ({ b: [x - r, y - r, z, x + r, y + r, z + h], draw }); // 바닥점에 세우는 그림
  // 투명한 판: 앞뒤에서 보이는 그림만 있다(철망, 거치된 물건 등)
  const panel = (b, draw) => ({ b, c: '#000000', ghost: true, f: { front: draw, back: (c, w, h) => { c.translate(w, 0); c.scale(-1, 1); draw(c, w, h); } } });
  const legs = (w, d, h, c, i = 0.08, t = 0.09) => [[i, i], [w - i - t, i], [i, d - i - t], [w - i - t, d - i - t]].map(([x, y]) => box([x, y, 0, x + t, y + t, h], c));

  // ---- 가구 재료 ----
  const WOOD = '#c98a56', PALE = '#e6b980', STEEL = '#8fa3b5', CORAL = '#e8697a', TEAL = '#3f9f93', SUN = '#f6c556';
  const grain = (c, w, h) => { for (let y = 25; y < h; y += 28) { c.fillStyle = 'rgba(90,40,50,.28)'; c.fillRect(0, y, w, 2.5); } };
  const patch = (col) => (c, w, h) => { rr(c, w * 0.6, h * 0.25, 26, 26, 3, col); c.setLineDash([5, 4]); rr(c, w * 0.6 + 3, h * 0.25 + 3, 20, 20, 2, null, '#fff8ea', 2); c.setLineDash([]); };

  function leaf(c, x, y, len, a, col) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.35, -len * 0.5, 0, -len); c.quadraticCurveTo(-len * 0.35, -len * 0.5, 0, 0);
    c.fillStyle = col; c.fill(); c.strokeStyle = dark(col, 0.3); c.lineWidth = 0.9; c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len * 0.75); c.stroke(); c.restore();
  }
  function tomato(c) {
    line(c, [[0, 0], [0, -36]], '#a97b4d', 2);
    [[-0.9, 17, -8], [0.9, 17, -10], [-0.7, 16, -20], [0.8, 15, -22], [-0.3, 14, -30], [0.4, 13, -30]].forEach(([a, l, y], i) => leaf(c, 0, y, l, a, i % 2 ? '#4fae62' : '#3c9457'));
    [[-8, -12], [8, -17], [-3, -25]].forEach(([x, y]) => { oval(c, x, y, 4.3, 4, '#ee5a4f'); oval(c, x - 1.2, y - 1.4, 1.2, 0.9, '#ffc9b8'); });
  }
  function lettuce(c) {
    for (const [a, l] of [[-1.2, 15], [1.2, 15], [-0.7, 17], [0.7, 17], [0, 16]]) leaf(c, 0, 0, l, a, a ? '#8fcf5f' : '#b7e07d');
  }
  function carrotTop(c) { for (const a of [-0.6, -0.25, 0.15, 0.5]) leaf(c, 0, 0, 20, a, '#5fb46a'); oval(c, 0, 0, 5, 3, '#f0883e'); }
  const cup = (col) => (c) => { rr(c, -4, -8, 8, 8, 2, col, dark(col, 0.45), 1); c.beginPath(); c.arc(5, -4, 2.4, -1.4, 1.4); c.strokeStyle = dark(col, 0.3); c.lineWidth = 1.4; c.stroke(); };
  function can(c, x, y, col) { rr(c, x, y, 20, 26, 3, '#d5dde4', dark(STEEL, 0.4), 1.5); c.fillStyle = col; c.fillRect(x + 1, y + 6, 18, 14); oval(c, x + 10, y + 13, 4, 4, '#fff8ea'); }

  // furniture.js가 쓰는 그리기 도구 모음
  // 나무 개머리판의 수제 소총. 원점은 개머리 끝, +x가 총구.
  function rifle(c, k = 1, tape = TEAL) {
    c.save(); c.scale(k, k);
    line(c, [[18, 0], [46, 0]], '#40435c', 3.4); line(c, [[44, -2.4], [44, 0]], '#40435c', 1.8);
    c.beginPath(); c.moveTo(0, -1); c.lineTo(12, -2.4); c.lineTo(32, -2); c.lineTo(32, 2); c.lineTo(17, 3); c.lineTo(13, 7.5); c.lineTo(10, 7); c.lineTo(11, 3.4); c.lineTo(1, 7); c.closePath();
    c.fillStyle = '#b06f45'; c.fill(); c.strokeStyle = '#5e3a40'; c.lineWidth = 1; c.stroke(); c.fillStyle = tape; c.fillRect(24, -2.4, 4.5, 4.8); rr(c, 13, -6, 13, 3, 1.4, '#40435c'); c.restore();
  }
  // 자원량에 따라 그림이 달라지는 가구(물탱크, 식료품 상자)가 읽는다. 0~4단계.
  const env = { food: 2, water: 2, parts: 2 };
  const kit = { env, INK, WOOD, PALE, STEEL, CORAL, TEAL, SUN, lite, dark, mix, rand, rr, oval, line, poly, box, cyl, art, panel, rifle, legs, grain, patch, leaf, can, cup, tomato, lettuce, carrotTop };

  const partCache = new Map();
  function parts(type) { if (!partCache.has(type)) partCache.set(type, C.CATALOG[type].parts()); return partCache.get(type); }

  // people: [{ seat, draw }] 이면 앉은 주민을 부품 사이에 끼워 정렬한다.
  function drawItem(c, type, rot, people = []) {
    const k = C.CATALOG[type];
    const list = parts(type).map((p) => ({ p, box: C.rotBox(p.b, k.w, k.d, rot) }));
    for (const person of people) {
      const s = person.seat, x = s.x - s.item.x, y = s.y - s.item.y;
      if (s.pose === 'lie') {
        const h = C.rotBox([0.2, 0.24, 1.65, 0.6, 0.76, 2.1], k.w, k.d, rot), b = C.rotBox([0.66, 0.28, 1.65, 1.7, 0.72, 1.82], k.w, k.d, rot);
        list.push({ box: h, person }, { box: b, p: { c: '#f2856d', r: 6 } });
      } else list.push({ box: [x - 0.19, y - 0.19, s.z + 0.005, x + 0.19, y + 0.19, s.z + 1.7], person });
    }
    for (const { p, box: b, person } of C.depthSort(list)) {
      if (person) person.draw(c, b);
      else if (p.draw) { const o = project((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, b[2]); c.save(); c.translate(...o); p.draw(c); c.restore(); }
      else if (p.cyl) drawCyl(c, p, b);
      else drawBox(c, p, b, rot);
    }
  }
  function silhouettes(type, rot) {
    const k = C.CATALOG[type];
    return parts(type).map((p) => hexPts(C.rotBox(p.b, k.w, k.d, rot)));
  }
  function shadow(c, it) {
    const [w, d] = C.size(it.type, it.rot), m = 0.02;
    const g = [[m, m], [w - m, m], [w + 0.1, d - m + 0.08], [m, d + 0.06]].map(([x, y]) => project(it.x + x, it.y + y));
    poly(c, g, 'rgba(60,30,70,.2)');
  }

  // ---- 벽과 바닥 (100단위 = 1칸) ----
  const wallPaint = {
    plaster: (c, w, h) => { c.fillStyle = '#f6ead2'; c.fillRect(0, 0, w, h); const r = rand(5); for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.45)' : 'rgba(214,180,150,.22)'; c.beginPath(); c.ellipse(r() * w, r() * h, 20 + r() * 50, 6 + r() * 14, 0, 0, 7); c.fill(); }
      line(c, [[w * 0.44, 0], [w * 0.455, 30], [w * 0.445, 52], [w * 0.46, 84]], '#cfae93', 2); },
    wood: (c, w, h) => { const r = rand(9); for (let x = 0; x < w; x += 50) { c.fillStyle = mix('#d99f68', '#b87850', r()); c.fillRect(x, 0, 50, h); c.fillStyle = 'rgba(80,35,50,.35)'; c.fillRect(x, 0, 2.5, h); oval(c, x + 12, 12, 2, 2, 'rgba(60,30,50,.5)'); if (r() < 0.5) oval(c, x + 25, 60 + r() * 200, 5, 10, 'rgba(100,50,50,.25)'); } },
    mint: (c, w, h) => { c.fillStyle = '#a9dbc8'; c.fillRect(0, 0, w, h); const r = rand(23); for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 15; poly(c, [[x, y], [x + s, y - s * 0.4], [x + s * 1.5, y + s * 0.4], [x + s * 0.5, y + s]], '#e9e3cd'); } c.fillStyle = '#8bc9b4'; for (let x = 0; x < w; x += 100) c.fillRect(x, 0, 3, h); },
    brick: (c, w, h) => { c.fillStyle = '#e8cdb9'; c.fillRect(0, 0, w, h); const r = rand(31); for (let j = 0, y = 2; y < h; y += 20, j++) for (let x = j % 2 ? -25 : 0; x < w; x += 50) { const x0 = Math.max(x + 2, 0); rr(c, x0, y, Math.min(x + 48, w) - x0, 16, 2, mix('#d98268', '#b95f5c', r())); } },
  };
  const floorPaint = {
    oak: (c, w, h) => { const r = rand(3); c.fillStyle = '#cf9558'; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); const a = 25, L = 75;
      // 헤링본: 가로 널과 세로 널을 계단식으로 채운다
      for (let i = -16; i < 60; i++) for (let j = -14; j < 30; j++) {
        const x = i * a + j * L, y = i * a - j * L;
        for (const [bx, by, bw, bh] of [[x, y, L, a], [x, y + a, a, L]]) { const col = mix('#e3ad70', '#bf8049', r()); if (bx > w || by > h || bx + bw < 0 || by + bh < 0) continue; c.fillStyle = col; c.fillRect(bx, by, bw, bh); c.strokeStyle = 'rgba(105,50,45,.35)'; c.lineWidth = 1.5; c.strokeRect(bx, by, bw, bh); }
      } c.restore(); },
    plank: (c, w, h) => { const r = rand(17); for (let y = 0; y < h; y += 33.34) { let x = -r() * 200; while (x < w) { const L = 180 + r() * 160, x0 = Math.max(0, x), x1 = Math.min(w, x + L); c.fillStyle = mix('#a5694c', '#7c4a45', r()); c.fillRect(x0, y, x1 - x0, 33); c.strokeStyle = 'rgba(50,20,45,.45)'; c.lineWidth = 1.6; c.strokeRect(x0, y, x1 - x0, 33); oval(c, x0 + 7, y + 16, 2, 2, 'rgba(40,20,40,.5)'); x += L; } } },
    lino: (c, w, h) => { const r = rand(29); for (let x = 0; x < w; x += 50) for (let y = 0; y < h; y += 50) { c.fillStyle = (x + y) % 100 ? '#f4e8cf' : mix('#76b8a9', '#8cc6b6', r()); c.fillRect(x, y, 50, 50); } c.strokeStyle = 'rgba(90,60,90,.13)'; c.lineWidth = 1; for (let i = 0; i <= w; i += 50) { c.strokeRect(i, 0, 0.1, h); c.strokeRect(0, i, w, 0.1); } },
    concrete: (c, w, h) => { c.fillStyle = '#b9b7c2'; c.fillRect(0, 0, w, h); const r = rand(41); for (let i = 0; i < 260; i++) oval(c, r() * w, r() * h, 1 + r() * 4, 1 + r() * 3, r() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(80,70,100,.16)'); c.strokeStyle = 'rgba(80,70,100,.3)'; c.lineWidth = 3; for (let i = 0; i <= w; i += 250) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
      line(c, [[610, 420], [660, 460], [650, 510], [720, 560]], 'rgba(80,70,100,.4)', 3); },
  };
  // 방 껍데기: 바닥판, 벽 두 면, 걸레받이, 문, 줄전구
  function drawRoom(c, wall, floor, doors) {
    const slab = 0.3;
    poly(c, [project(0, N, 0), project(N, N, 0), project(N, N, -slab), project(0, N, -slab)], '#6b4a5e');
    poly(c, [project(N, N, 0), project(N, 0, 0), project(N, 0, -slab), project(N, N, -slab)], '#543a55');
    onFace(c, [0, 0, 0, N, N, 0], 'T', floorPaint[floor]);
    const wainscot = (g, w, h) => { g.fillStyle = 'rgba(90,50,70,.75)'; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#fff3dc'; g.fillRect(0, 0, w, 7); };
    onFace(c, [0, 0, 0, N, 0, WALL], 'L', (g, w, h) => { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); wallPaint[wall](g, w, h); wainscot(g, w, h); g.restore(); });
    onFace(c, [0, 0, 0, 0, N, WALL], 'R', (g, w, h) => { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); wallPaint[wall](g, w, h); wainscot(g, w, h); g.fillStyle = 'rgba(70,40,90,.13)'; g.fillRect(0, 0, w, h); g.restore(); });
    for (const d of doors) {
      const b = d.rot === 0 ? [d.pos, 0, 0, d.pos + 1, 0, 2.3] : [0, d.pos, 0, 0, d.pos + 1, 2.3];
      onFace(c, b, d.rot === 0 ? 'L' : 'R', (g, w, h) => {
        const out = d.to === 'out', col = out ? '#6d7c94' : '#b97a50';
        rr(g, 4, 2, w - 8, h - 2, [10, 10, 0, 0], dark(col, 0.5)); rr(g, 11, 10, w - 22, h - 10, [6, 6, 0, 0], col);
        if (out) { // 바깥 철문
          rr(g, 22, 24, w - 44, 40, 5, '#ffc38a', dark(col, 0.45), 4); g.fillStyle = '#75528d'; g.fillRect(28, 48, 14, 14); g.fillRect(48, 42, 12, 20);
          for (let x = 11; x < w - 11; x += 22) poly(g, [[x, h - 30], [x + 11, h - 30], [x + 4, h - 16], [Math.max(11, x - 7), h - 16]], SUN);
          g.beginPath(); g.arc(w / 2, h * 0.52, 17, 0, 7); g.strokeStyle = '#d5dde4'; g.lineWidth = 5; g.stroke(); line(g, [[w / 2 - 15, h * 0.52], [w / 2 + 15, h * 0.52]], '#d5dde4', 4);
        } else { grain(g, 0, 0); for (let x = 30; x < w - 12; x += 20) { g.fillStyle = dark(col, 0.3); g.fillRect(x, 12, 2.5, h - 12); } rr(g, 24, 34, w - 48, 24, 4, '#fff3dc'); line(g, [[36, 46], [62, 46]], TEAL, 4); line(g, [[54, 39], [62, 46], [54, 53]], TEAL, 4); oval(g, w - 24, h * 0.55, 5, 5, SUN); }
      });
      const m = d.rot === 0 ? [d.pos + 0.14, 0.1, 0, d.pos + 0.86, 0.72, 0] : [0.1, d.pos + 0.14, 0, 0.72, d.pos + 0.86, 0];
      onFace(c, m, 'T', (g, w, h) => { rr(g, 0, 0, w, h, 8, '#7a8a58', '#5c6b45', 4); rr(g, 12, 12, w - 24, h - 24, 4, null, '#dfe6b8', 3); });
    }
    // 벽 두께
    const t = 0.16, E = N;
    poly(c, [project(0, 0, WALL), project(E, 0, WALL), project(E, -t, WALL), project(-t, -t, WALL), project(-t, E, WALL), project(0, E, WALL)], '#8d6278');
    poly(c, [project(E, 0, WALL), project(E, -t, WALL), project(E, -t, -slab), project(E, 0, -slab)], '#6b4a5e');
    poly(c, [project(0, E, WALL), project(-t, E, WALL), project(-t, E, -slab), project(0, E, -slab)], '#7a5469');
    // 벽과 바닥이 만나는 곳의 그늘
    onFace(c, [0, 0, 0, N, N, 0], 'T', (g, w, h) => {
      let q = g.createLinearGradient(0, 0, 0, 90); q.addColorStop(0, 'rgba(60,30,80,.28)'); q.addColorStop(1, 'rgba(60,30,80,0)'); g.fillStyle = q; g.fillRect(0, 0, w, 90);
      q = g.createLinearGradient(0, 0, 90, 0); q.addColorStop(0, 'rgba(60,30,80,.28)'); q.addColorStop(1, 'rgba(60,30,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 90, h);
    });
    // 줄전구
    for (const side of [1, -1]) for (let i = 0; i < 4; i++) {
      const at = (u) => { const [x, y] = side > 0 ? project(u, 0, WALL - 0.12) : project(0, u, WALL - 0.12); return [x, y]; };
      const a = at(i * 2.5), b = at((i + 1) * 2.5), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26];
      c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...m, ...b); c.strokeStyle = '#4c3a5e'; c.lineWidth = 1.5; c.stroke();
      for (const t2 of [0.2, 0.5, 0.8]) { const q = (k) => (1 - t2) ** 2 * a[k] + 2 * t2 * (1 - t2) * m[k] + t2 * t2 * b[k]; const g = c.createRadialGradient(q(0), q(1) + 4, 1, q(0), q(1) + 4, 20); g.addColorStop(0, 'rgba(255,222,130,.6)'); g.addColorStop(1, 'rgba(255,222,130,0)'); oval(c, q(0), q(1) + 4, 20, 20, g); oval(c, q(0), q(1) + 4, 3.4, 4.6, '#fff0b0'); }
    }
  }
  const BOUNDS = [-N * HW - 12, -WALL * ZP - 14, N * HW * 2 + 24, N * HH * 2 + WALL * ZP + 40];

  // 바깥: 해 질 녘 무너진 도시와 금 간 달
  function drawBackdrop(c, w, h, t, ground = h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#34386f'); g.addColorStop(0.6, '#7d6aa6'); g.addColorStop(1, '#d58fa2'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rand(77); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h * 0.6; oval(c, x, y, 0.8 + r(), 0.8 + r(), `rgba(255,248,220,${0.3 + 0.4 * Math.abs(Math.sin(t * 0.6 + i))})`); }
    const m = Math.min(w, h) * 0.075, mx = w * 0.88, my = h * 0.22; c.beginPath(); c.arc(mx, my, m, -0.25, Math.PI * 2 - 1.15); c.lineTo(mx + m * 0.5, my - m * 0.45); c.closePath(); c.fillStyle = '#f7e6c2'; c.fill(); // 한쪽이 깨져 나간 달
    line(c, [[mx + m * 0.1, my - m], [mx + m * 0.3, my - m * 0.4], [mx, my], [mx + m * 0.35, my + m * 0.5]], '#8d7db4', 3);
    const k = (t % 11) / 1.6; if (k < 1) { const x = w * (0.95 - 0.35 * k), y = h * (0.03 + 0.2 * k); line(c, [[x + 60, y - 34], [x, y]], `rgba(255,236,190,${0.7 * (1 - k)})`, 2.5); }
    c.fillStyle = 'rgba(66,50,105,.55)'; const q = rand(8); for (let x = -20; x < w; ) { const bw = 34 + q() * 52, bh = h * (0.05 + q() * 0.14), cut = q() * 26; c.beginPath(); c.moveTo(x, ground); c.lineTo(x, ground - bh); c.lineTo(x + bw * 0.45, ground - bh - cut); c.lineTo(x + bw * 0.6, ground - bh + cut * 0.4); c.lineTo(x + bw, ground - bh + cut * 0.2); c.lineTo(x + bw, ground); c.fill(); x += bw + q() * 26; } c.fillRect(0, ground - 1, w, h);
  }

  // ---- 주민 ----
  const LOOKS = [
    { style: 'short', outfit: 'apron', hair: '#6d4a3f', hair2: '#523430', skin: '#f8d3b4', eye: '#4a6f9c', top: '#f4efe4', dress: '#2f766e', legs: '#4c4a63', shoe: '#8a5a45', tape: SUN },
    { style: 'braid', outfit: 'blazer', hair: '#f2a65e', hair2: '#d97f48', skin: '#ffe2cc', eye: '#3f9f6b', top: '#fff0cf', dress: '#c9475f', legs: '#fff6e2', shoe: '#6b4a5e', tape: '#8fcf5f' },
    { style: 'pony', outfit: 'sailor', hair: '#3f5674', hair2: '#2c3c58', skin: '#fbd9bd', eye: '#a8632e', top: '#e9ae3c', dress: '#3c4a7c', legs: '#3a3a58', shoe: '#8a5a45', tape: CORAL },
  ];
  // 원점은 발(서기) 또는 엉덩이(앉기). dir: 0 왼앞, 1 왼뒤, 2 오른뒤, 3 오른앞
  function drawPerson(c, id, dir, o) {
    const L = LOOKS[id], back = dir === 1 || dir === 2, flip = dir === 2 || dir === 3, girl = L.outfit !== 'apron', aim = o.act === 'guard';
    c.save();
    if (flip) c.scale(-1, 1);
    const sw = o.walk ? Math.sin(o.phase * 9) : 0, bob = o.walk ? Math.abs(Math.cos(o.phase * 9)) * 2.2 : Math.sin(o.phase * 2) * 0.6;
    const joy = o.joy > 0 ? Math.sin(o.joy * 10) * 5 : 0;
    const leg = L.legs;
    if (!o.sit) {
      for (const s of [1, -1]) { const x = s * 5, d = sw * s * 5; line(c, [[x, -21], [x + d * 0.6, -5]], s > 0 ? dark(leg, 0.15) : leg, 7); oval(c, x + d * 0.7 - (back ? 0 : 2), -3 - Math.max(0, d) * 0.4, 6, 3.8, L.shoe); }
    } else if (!back) for (const s of [1, -1]) { const x = -9 + s * 4.6, y = 3 + s * 2; line(c, [[s * 4, -4], [x, y], [x - 1, y + 11]], s > 0 ? dark(leg, 0.12) : leg, 7); oval(c, x - 3, y + 14, 6, 3.8, L.shoe); }
    c.translate(0, (o.sit ? 0 : -19) - bob * (o.sit ? 0.4 : 1) - Math.max(0, joy));
    const sling = () => { c.save(); c.translate(13, 4); c.rotate(-2.05); rifle(c, 0.95, L.tape); c.restore(); };
    if (!back && !aim) sling(); // 앞모습에서는 등 뒤로 총이 살짝 보인다
    const braid = (x, y, s) => { for (let i = 0; i < 4; i++) oval(c, x + s * i * 1.5 - sw * i * 0.4, y + i * 7, 5.4 - i * 0.6, 5, i % 2 ? L.hair2 : L.hair); oval(c, x + s * 5.5 - sw * 1.6, y + 26, 4, 3, '#8fcf5f'); };
    const pony = () => { c.beginPath(); c.moveTo(6, -54); c.bezierCurveTo(30, -58, 27 - sw * 3, -30, 21 - sw * 4, -17); c.bezierCurveTo(17, -28, 15, -36, 5, -44); c.closePath(); c.fillStyle = L.hair2; c.fill(); c.strokeStyle = dark(L.hair, 0.45); c.lineWidth = 1.1; c.stroke(); };
    if (L.style === 'braid' && !back) { braid(-15, -31, -1); braid(16, -31, 1); }
    if (L.style === 'pony' && !back) pony();
    // 몸통: 세 사람 모두 출신이 다른 옷차림
    const edge = dark(L.top, 0.45);
    if (girl) { // 무릎까지 오는 주름치마
      c.beginPath(); c.moveTo(-9, -12); c.lineTo(9, -12); c.lineTo(15, 5); c.quadraticCurveTo(0, 10, -15, 5); c.closePath(); c.fillStyle = L.dress; c.fill(); c.strokeStyle = dark(L.dress, 0.5); c.lineWidth = 1.2; c.stroke();
      for (const x of [-6, 0, 6]) line(c, [[x * 0.8, -8], [x * 1.4, 5.5]], dark(L.dress, 0.3), 1.1);
      if (L.outfit === 'blazer') line(c, [[-13.6, 1], [0, 4.6], [13.6, 1]], SUN, 1.6);
      rr(c, -10.5, -27, 21, 18, [7, 7, 3, 3], L.top, edge, 1.2);
    } else rr(c, -11.5, -27, 23, 29, [7, 7, 5, 5], L.top, edge, 1.2);
    if (L.outfit === 'blazer') { if (!back) { poly(c, [[-7, -27], [2, -27], [-3, -17]], '#ffffff'); poly(c, [[-9, -21], [-3, -18.5], [-9, -15.5]], '#8fcf5f'); poly(c, [[3, -21], [-3, -18.5], [3, -15.5]], '#8fcf5f'); rr(c, 3, -17, 5, 5, 1, L.dress); } line(c, [[-10, -10], [10, -10]], L.dress, 1.8); }
    if (L.outfit === 'sailor') { poly(c, back ? [[-9, -27], [9, -27], [8, -16], [-8, -16]] : [[-10, -27], [4, -27], [8, -25], [-3, -15.5]], L.dress); if (back) line(c, [[-6, -18], [6, -18]], '#fff8ea', 1.3); else { line(c, [[-3, -16], [-6, -9]], CORAL, 3); line(c, [[-3, -16], [0, -9]], CORAL, 3); } }
    if (L.outfit === 'apron') { if (back) { line(c, [[-8, -26], [7, -8]], L.dress, 2.6); line(c, [[8, -26], [-7, -8]], L.dress, 2.6); line(c, [[-11, -8], [11, -8]], L.dress, 3); } else { rr(c, -10.5, -20, 18, 23, [3, 3, 4, 4], L.dress); line(c, [[-9, -20], [-6, -27]], L.dress, 2.2); line(c, [[5, -20], [3, -27]], L.dress, 2.2); rr(c, -7, -9, 11, 7, 2, lite(L.dress, 0.3)); poly(c, [[-5, -27], [1, -27], [-2, -22]], CORAL); } }
    if (!back) line(c, [[8, -26], [-8, -11]], '#6b4a5e', 2); // 멜빵
    else if (!aim) sling();
    // 팔과 소품
    const sleeve = L.top, busy = o.act && !back && !aim, up = busy ? 1 : 0;
    if (o.carry && back) { c.save(); c.translate(-6, -12); bundle(c, o.carry); c.restore(); }
    const arm = (s) => { const x = s * 11, d = sw * -s * 5; const hx = aim ? (s < 0 ? -15 : 3) : s < 0 && up ? -19 : x + s * 3 + d, hy = aim ? (s < 0 ? -15 : -10) : s < 0 && up ? -14 + Math.sin(o.phase * 7) * 1.5 : o.sit ? -8 : -7; line(c, [[x, -22], [hx, hy]], dark(sleeve, s > 0 ? 0.18 : 0.08), 6.4); oval(c, hx, hy, 3.2, 3.2, L.skin); return [hx, hy]; };
    if (aim) { // 총구를 비스듬히 위로 든 경계 자세
      c.save(); c.translate(14, -4); c.rotate(Math.PI + 0.42); c.scale(1, -1); rifle(c, 1, L.tape); c.restore();
    }
    arm(1); const hand = arm(-1);
    if (busy) { c.save(); c.translate(...hand); prop(c, o.act, o.phase); c.restore(); }
    if (o.carry && !back) { c.save(); c.translate(-6, -6); bundle(c, o.carry); oval(c, -13, -5, 3.2, 3.2, L.skin); oval(c, 13, -5, 3.2, 3.2, L.skin); c.restore(); }
    c.save(); c.translate(0, -42); c.rotate(o.walk ? sw * 0.02 : Math.sin(o.phase * 1.3) * 0.02 + (aim ? Math.sin(o.phase * 0.7) * 0.05 : 0));
    head(c, id, L, back, o);
    c.restore();
    if (L.style === 'pony' && back) { c.save(); c.translate(-8, 2); pony(); c.restore(); }
    c.restore();
  }
  function head(c, id, L, back, o) {
    const line2 = dark(L.hair, 0.45);
    c.save(); if (!back) { c.beginPath(); c.rect(-30, -30, 60, L.style === 'short' ? 33 : 41); c.clip(); } // 앞모습은 턱선이 드러나게
    oval(c, 0, 0, 21.5, 20.5, line2); oval(c, 0, 0, 20.3, 19.3, L.hair); c.restore();
    if (!back && L.style === 'short') oval(c, 15.5, 4.5, 3.4, 4.6, L.skin);
    if (back) {
      if (L.style === 'braid') { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) oval(c, s * (9 + i), 14 + i * 6, 5.4 - i * 0.6, 4.6, i % 2 ? L.hair2 : L.hair); line(c, [[0, -8], [0, 17]], L.hair2, 1.6); }
      else if (L.style === 'short') for (const [x, y, a] of [[-15, 12, 2.6], [-6, 16, 3], [5, 16, 3.3], [14, 12, 3.7]]) leaf(c, x, y, 9, a, L.hair);
    } else {
      c.beginPath(); c.moveTo(-18, -2); c.quadraticCurveTo(-18, 12, -5, 18); c.quadraticCurveTo(10, 17, 15, 3); c.quadraticCurveTo(14, -10, -2, -11); c.quadraticCurveTo(-16, -11, -18, -2); c.fillStyle = L.skin; c.fill(); c.strokeStyle = dark(L.skin, 0.4); c.lineWidth = 0.9; c.stroke();
      const blink = o.sleep || o.phase % 4.2 < 0.13 || o.joy > 0, cool = L.style === 'pony';
      for (const x of [-10.5, 4.5]) {
        if (blink) { c.beginPath(); c.arc(x, o.sleep ? 2 : 6, 3.6, o.sleep ? 0.2 : Math.PI + 0.2, o.sleep ? 2.9 : -0.2); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke(); }
        else {
          const ry = L.style === 'short' ? 4.2 : cool ? 4.4 : 5.1;
          oval(c, x, 3.6, 3.5, ry, INK); oval(c, x, 5, 2.7, ry * 0.62, L.eye); oval(c, x - 1, 1.6, 1.3, 1.5, '#fff'); oval(c, x + 1.2, 6.2, 0.8, 0.8, 'rgba(255,255,255,.8)');
          if (cool) line(c, [[x - 4.3, -0.4], [x + 4.3, -0.4]], INK, 2); else line(c, [[x - 4, 0.6], [x, -1.6], [x + 4, 0.2]], INK, 1.5);
        }
      }
      if (L.style === 'short') for (const x of [-10.5, 4.5]) line(c, [[x - 3.5, -4.6], [x + 3.5, -4.8]], L.hair2, 1.8);
      oval(c, -14, 9.5, 3, 1.8, 'rgba(240,110,110,.4)'); oval(c, 9.5, 9.5, 3, 1.8, 'rgba(240,110,110,.4)');
      if (o.talk) oval(c, -3, 12, 2.2, 2.6, '#b5424f'); else if (cool) line(c, [[-4.8, 11.8], [-1.2, 11.8]], '#a3485a', 1.4); else { c.beginPath(); c.arc(-3, 10, 2.4, 0.3, 2.8); c.strokeStyle = '#a3485a'; c.lineWidth = 1.4; c.stroke(); }
      // 앞머리
      c.beginPath(); c.moveTo(-20, 5); c.quadraticCurveTo(-22, -18, 0, -20.5); c.quadraticCurveTo(21, -18, 19.5, 8); c.quadraticCurveTo(15.5, 2, 13.5, -4.5);
      if (L.style === 'braid') { c.quadraticCurveTo(7, -3, 2, -9); c.quadraticCurveTo(-3, -2.5, -13, -3); c.quadraticCurveTo(-17, -1, -20, 5); }
      else if (L.style === 'pony') { c.lineTo(9, -2.5); c.lineTo(-13, -2.5); c.quadraticCurveTo(-16, 0, -17, 12); c.lineTo(-20.5, 10); c.closePath(); }
      else { c.lineTo(8, -4.5); c.lineTo(5, -9); c.lineTo(-1.5, -4); c.lineTo(-4, -9); c.lineTo(-12, -4); c.lineTo(-15, -6); c.closePath(); }
      c.fillStyle = L.hair; c.fill(); c.strokeStyle = line2; c.lineWidth = 1.1; c.stroke();
      line(c, [[-11, -13], [-4, -15.5]], lite(L.hair, 0.55), 2.6);
    }
    if (L.style === 'braid' && !o.sleep) { oval(c, 3, -17.5, 17, 7.5, dark('#6fa552', 0.45), 0.12); oval(c, 3, -18, 15.8, 6.6, '#7fb95d', 0.12); oval(c, 0, -20, 9, 2.6, '#a3d47c', 0.12); line(c, [[4, -24], [5, -28]], '#5b8f47', 2.4); }
    if (L.style === 'short') for (const [x, y, a] of [[-4, -17, -0.6], [3, -18, 0.2], [9, -15, 0.9]]) leaf(c, x, y, 9, a, L.hair);
    if (L.style === 'pony' && !o.sleep) { // 땜질 고글
      line(c, [[-20, -8], [0, -14], [20, -7]], '#6b4a5e', 3.4); if (!back) for (const x of [-9, 3]) { oval(c, x, -13, 5.4, 4.6, '#8a5a45'); oval(c, x, -13, 3.6, 3, '#8ce0d8'); }
    }
  }
  function prop(c, act, t) {
    if (act === 'water') { c.rotate(-0.35); rr(c, -13, -4, 13, 11, 3, '#5b9fd0', dark('#5b9fd0', 0.5), 1.2); line(c, [[-13, 2], [-22, -3]], '#5b9fd0', 3); for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1; oval(c, -23 - k * 5 + (i % 2) * 3, -2 + k * 20, 1.4, 2.1, `rgba(120,215,245,${1 - k * 0.6})`); } }
    else if (act === 'hammer') { c.rotate(Math.sin(t * 8) * 0.35 - 0.4); line(c, [[0, 3], [0, -13]], '#8a5a45', 3); rr(c, -7, -18, 14, 6, 2, '#cfd6e2', dark(STEEL, 0.4), 1); }
    else if (act === 'ladle') { line(c, [[0, 2], [-5, -14]], '#cfd6e2', 2.6); oval(c, -6, -16, 5, 3.6, '#cfd6e2'); oval(c, -6, -17, 3.6, 2, '#ffb35a'); }
    else if (act === 'list') { rr(c, -12, -13, 13, 16, 2, '#fff8ea', '#8a5a45', 1.6); for (const y of [-8, -4, 0]) line(c, [[-9, y], [-3, y]], '#8d7db4', 1.4); }
    else if (act === 'book') { poly(c, [[-14, -8], [-5, -4], [-5, 6], [-14, 2]], CORAL); poly(c, [[4, -8], [-5, -4], [-5, 6], [4, 2]], '#f58f98'); }
    else if (act === 'cup') { rr(c, -9, -8, 9, 11, 2, '#e8f6ff', dark('#5b9fd0', 0.4), 1.2); rr(c, -8, -3, 7, 5, 1, '#48c0e8'); }
    else if (act === 'cloth') { c.save(); c.translate(-16, 6); c.rotate(-0.5); rifle(c, 0.75, TEAL); c.restore(); rr(c, -3 + Math.sin(t * 7) * 5, -4, 9, 7, 2, '#fff8ea', '#cfae93', 1); }
    else if (act === 'watch') { rr(c, -14, -13, 13, 8, 3, '#40435c'); oval(c, -14, -9, 2.5, 4.5, '#8ce0d8'); }
  }
  // 바깥에서 들고 오는 짐
  function bundle(c, res) {
    if (res === 'food') { rr(c, -13, -15, 26, 17, 3, PALE, dark(PALE, 0.5), 1.4); grain(c, 0, 0); for (const [x, col] of [[-8, '#ee5a4f'], [0, '#8fcf5f'], [8, '#f0883e']]) oval(c, x, -16, 5, 4.6, col); }
    else if (res === 'water') { rr(c, -11, -19, 22, 21, 5, '#5b9fd0', dark('#5b9fd0', 0.5), 1.4); rr(c, -4, -23, 8, 5, 2, '#fff8ea'); line(c, [[-6, -8], [6, -8]], '#bfe4f7', 3); }
    else { rr(c, -13, -13, 26, 15, 3, CORAL, dark(CORAL, 0.5), 1.4); line(c, [[-6, -13], [-9, -24]], '#cfd6e2', 3.4); oval(c, 5, -15, 6, 6, '#98a2ba'); oval(c, 5, -15, 2.5, 2.5, '#40435c'); }
  }

  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';
  // (x,y)는 꼬리 끝. 화면 픽셀 기준.
  function drawBubble(c, x, y, text, age, life) {
    const k = Math.min(1, age / 0.14, (life - age) / 0.14); if (k <= 0) return;
    c.save(); c.translate(x, y); c.scale(k, k); c.font = '700 14px ' + FONT;
    const w = Math.max(30, c.measureText(text).width + 22), h = 30;
    c.beginPath(); c.roundRect(-w / 2, -h - 8, w, h, 12); c.moveTo(-6, -9); c.lineTo(0, 0); c.lineTo(7, -9); c.closePath();
    c.shadowColor = 'rgba(47,42,74,.3)'; c.shadowBlur = 6; c.shadowOffsetY = 2; c.fillStyle = '#fffdf6'; c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = text === '♥' ? CORAL : INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, -h / 2 - 7.5); c.restore();
  }

  root.Art = { kit, parts, env, drawItem, silhouettes, shadow, drawRoom, drawBackdrop, drawPerson, head, LOOKS, drawBubble, wallPaint, floorPaint, BOUNDS, poly, oval, hexPts };
})(globalThis);

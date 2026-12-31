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

  function down(c, y0, y1, ...cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; }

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
  // 색으로 재질을 짐작해 나뭇결, 금속 광택, 천 주름을 입힌다
  const matCache = new Map();
  function material(col, r) {
    if (r >= 3.4) return 'cloth';
    if (!matCache.has(col)) {
      const [R, G, B] = rgb(col).map((v) => v / 255), hi = Math.max(R, G, B), lo = Math.min(R, G, B), l = (hi + lo) / 2, d = hi - lo, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
      const hue = !d ? 0 : hi === R ? ((G - B) / d * 60 + 360) % 360 : hi === G ? (B - R) / d * 60 + 120 : (R - G) / d * 60 + 240;
      matCache.set(col, hue > 8 && hue < 44 && sat > 0.2 && sat < 0.75 && l < 0.78 ? 'wood' : sat < 0.24 && l > 0.3 ? 'metal' : 'plain');
    }
    return matCache.get(col);
  }
  function surface(c, w, h, kind, col, seed) {
    const r = rand(seed), long = w >= h, L = long ? w : h, S = long ? h : w;
    if (S < 5) return;
    c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    if (kind === 'wood') {
      if (!long) { c.translate(w, 0); c.rotate(Math.PI / 2); }
      c.lineWidth = 1; c.strokeStyle = dark(col, 0.45); c.globalAlpha = 0.42;
      for (let y = 3 + r() * 4; y < S; y += 5 + r() * 6) { const x = r() * L * 0.4, e = L * (0.55 + r() * 0.45), a = (r() - 0.5) * 4; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(L * 0.3, y + a, L * 0.6, y - a, e, y + a * 0.4); c.stroke(); }
      if (S > 14 && L > 40 && r() < 0.6) { const x = L * (0.2 + r() * 0.6), y = S * (0.3 + r() * 0.4); for (const k of [5, 3, 1.2]) { c.beginPath(); c.ellipse(x, y, k * 1.7, k * 0.8, 0, 0, 7); c.stroke(); } }
      c.globalAlpha = 0.3; c.strokeStyle = lite(col, 0.6); for (let i = 0; i < 2; i++) { const y = r() * S, x = r() * L * 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + L * 0.3, y); c.stroke(); }
    } else if (kind === 'metal') {
      c.fillStyle = 'rgba(255,255,255,.2)'; const x = w * 0.16; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w * 0.16, 0); c.lineTo(x + w * 0.16 - h * 0.12, h); c.lineTo(x - h * 0.12, h); c.fill();
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(w * 0.4, 0, w * 0.04, h);
    } else if (kind === 'cloth' && S > 12) {
      c.strokeStyle = dark(col, 0.4); c.globalAlpha = 0.26; c.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) { const x = w * (0.15 + r() * 0.7), y = h * (0.2 + r() * 0.5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 7, y + 4, x + 15 + r() * 8, y + 1); c.stroke(); }
      c.globalAlpha = 0.45; c.strokeStyle = lite(col, 0.5); c.setLineDash([4, 3.4]); c.lineWidth = 1.1; if (h > 16 && w > 24) c.strokeRect(4, 4, w - 8, h - 8);
    }
    c.restore();
  }
  // 윗면 밝게, 왼쪽 중간, 오른쪽 어둡게. 모서리마다 빛과 그늘을 더한다.
  function drawBox(c, p, b, rot) {
    const [x0, y0, z0, x1, y1, z1] = b, r = p.r ?? 1.2, col = p.c;
    if (p.ghost) { const L = p.f[LEFT_FACE[rot]], R = p.f[RIGHT_FACE[rot]]; if (L) onFace(c, b, 'L', L); if (R) onFace(c, b, 'R', R); return; }
    c.lineJoin = 'round';
    const path = (pts) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); };
    path(hexPts(b)); c.strokeStyle = dark(col, 0.72); c.lineWidth = r * 2 + 2.3; c.stroke();
    const kind = material(col, r), seed = Math.round(((p.b || b)[0] * 971 + (p.b || b)[1] * 577 + (p.b || b)[2] * 331 + (p.b || b)[3] * 113) * 100) % 99991 + 7, topCol = p.top || lite(col, 0.36), rightCol = mix(dark(col, 0.32), '#4a3a86', 0.1);
    const face = (pts, f, name, base) => {
      const ys = pts.map((q) => q[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
      if (name === 'T') { g.addColorStop(0, lite(f, 0.2)); g.addColorStop(1, f); } else { g.addColorStop(0, lite(f, name === 'L' ? 0.14 : 0.05)); g.addColorStop(0.55, f); g.addColorStop(1, dark(f, 0.22)); }
      path(pts); c.fillStyle = c.strokeStyle = g; c.lineWidth = r * 2; c.stroke(); c.fill();
      onFace(c, b, name, (q, w, h) => {
        surface(q, w, h, kind, base, seed + name.charCodeAt(0));
        if (name === 'T' || Math.min(w, h) < 5) return;
        q.fillStyle = `rgba(255,248,230,${name === 'L' ? 0.42 : 0.2})`; q.fillRect(0, 0, w, 1.9);
        if (h > 18) { q.fillStyle = `rgba(48,24,66,${name === 'L' ? 0.12 : 0.16})`; q.fillRect(0, h - Math.min(9, h * 0.16), w, Math.min(9, h * 0.16)); }
      });
    };
    face([project(x0, y1, z1), project(x1, y1, z1), project(x1, y1, z0), project(x0, y1, z0)], col, 'L', col);
    face([project(x1, y1, z1), project(x1, y0, z1), project(x1, y0, z0), project(x1, y1, z0)], rightCol, 'R', rightCol);
    face([project(x0, y0, z1), project(x1, y0, z1), project(x1, y1, z1), project(x0, y1, z1)], topCol, 'T', topCol);
    // 앞 모서리: 면이 갈리는 세로선은 어둡게, 윗모서리는 밝게
    const m = project(x1, y1, z1); line(c, [m, project(x1, y1, z0)], dark(col, 0.42), 0.8);
    line(c, [project(x0, y1, z1), m, project(x1, y0, z1)], lite(topCol, 0.65), r > 3 ? 1.8 : 1.1);
    if (p.f) {
      const L = p.f[LEFT_FACE[rot]], R = p.f[RIGHT_FACE[rot]];
      if (L) onFace(c, b, 'L', L);
      if (R) onFace(c, b, 'R', (g, w, h) => { R(g, w, h); if (R !== grain) { g.fillStyle = 'rgba(52,30,92,.24)'; g.fillRect(0, 0, w, h); } });
      if (p.f.top) onFace(c, b, 'T', p.f.top);
    }
  }
  function drawCyl(c, p, b) {
    const cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2, r = (b[3] - b[0]) / 2, rx = r * Math.SQRT2 * HW, ry = rx / 2;
    const [sx, sb] = project(cx, cy, b[2]), st = sb - (b[5] - b[2]) * ZP, col = p.c, ol = dark(col, 0.72);
    const g = c.createLinearGradient(sx - rx, 0, sx + rx, 0);
    [[0, dark(col, 0.12)], [0.12, lite(col, 0.12)], [0.24, lite(col, 0.55)], [0.34, lite(col, 0.2)], [0.6, col], [0.86, dark(col, 0.42)], [1, dark(col, 0.26)]].forEach((q) => g.addColorStop(...q));
    c.beginPath(); c.ellipse(sx, sb, rx, ry, 0, 0, Math.PI); c.lineTo(sx - rx, st); c.ellipse(sx, st, rx, ry, 0, Math.PI, 0); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = ol; c.lineWidth = 2; c.stroke();
    (p.bands || []).forEach((z) => { for (const [dy, k, w] of [[0, dark(col, 0.5), 3.2], [-1.8, lite(col, 0.45), 1.1]]) { c.beginPath(); c.ellipse(sx, sb - z * ZP + dy, rx - 0.6, ry, 0, 0, Math.PI); c.strokeStyle = k; c.lineWidth = w; c.stroke(); } });
    c.beginPath(); c.ellipse(sx, st, rx, ry, 0, 0, 7); c.fillStyle = p.top || lite(col, 0.38); c.fill(); c.strokeStyle = ol; c.lineWidth = 1.4; c.stroke();
    if (rx > 9) { c.beginPath(); c.ellipse(sx, st + 0.6, rx - 2.4, ry - 1.6, 0, 0.2, Math.PI - 0.2); c.strokeStyle = 'rgba(255,248,230,.5)'; c.lineWidth = 1.1; c.stroke(); }
    if (p.deco) { c.save(); c.translate(sx, sb); p.deco(c, rx, sb - st); c.restore(); }
  }
  // 좌표는 [x0,y0,z0,x1,y1,z1] 로컬 칸 단위
  const box = (b, c, o = {}) => ({ b, c, ...o });
  const cyl = (x, y, r, z0, z1, c, o = {}) => ({ b: [x - r, y - r, z0, x + r, y + r, z1], c, cyl: true, ...o });
  const art = (x, y, z, r, h, draw, o = {}) => ({ b: [x - r, y - r, z, x + r, y + r, z + h], draw, ...o }); // 바닥점에 세우는 그림
  // 투명한 판: 앞뒤에서 보이는 그림만 있다(철망, 거치된 물건 등)
  const panel = (b, draw) => ({ b, c: '#000000', ghost: true, f: { front: draw, back: (c, w, h) => { c.translate(w, 0); c.scale(-1, 1); draw(c, w, h); } } });
  const legs = (w, d, h, c, i = 0.08, t = 0.09) => [[i, i], [w - i - t, i], [i, d - i - t], [w - i - t, d - i - t]].map(([x, y]) => box([x, y, 0, x + t, y + t, h], c));

  // ---- 가구 재료 ----
  const WOOD = '#c98a56', PALE = '#e6b980', STEEL = '#8fa3b5', CORAL = '#e8697a', TEAL = '#3f9f93', SUN = '#f6c556';
  // 판자 이음새: 어두운 틈, 밝은 윗모서리, 못
  const grain = (c, w, h) => { for (let y = 25; y < h - 6; y += 28) { c.fillStyle = 'rgba(70,26,44,.5)'; c.fillRect(0, y, w, 2.2); c.fillStyle = 'rgba(255,240,210,.28)'; c.fillRect(0, y + 2.2, w, 1.3); } if (w > 60 && h > 40) for (let y = 13; y < h; y += 28) for (const x of [7, w - 7]) { oval(c, x, y, 1.9, 1.9, '#4a2f3c'); oval(c, x - 0.6, y - 0.6, 0.7, 0.7, '#e6cda0'); } };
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
  const cup = (col) => (c) => { const ol = dark(col, 0.62); c.beginPath(); c.arc(5.4, -5, 2.9, -1.4, 1.4); c.strokeStyle = ol; c.lineWidth = 2.8; c.stroke(); c.strokeStyle = col; c.lineWidth = 1.2; c.stroke(); rr(c, -5, -10, 10, 10, [1, 1, 3, 3], col, ol, 1.2); rr(c, -3.4, -7.6, 2, 6, 1, 'rgba(255,255,255,.6)'); oval(c, 0, -10, 5, 1.9, ol); oval(c, 0, -10, 4, 1.3, '#8a4f3a'); };
  function can(c, x, y, col) { const ol = '#3b4058'; rr(c, x, y, 20, 26, 3, '#cfd8e0', ol, 1.4); c.fillStyle = col; c.fillRect(x + 0.8, y + 6, 18.4, 14); c.fillStyle = dark(col, 0.3); c.fillRect(x + 14, y + 6, 5.2, 14); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 3, y + 2.4, 2.4, 21); oval(c, x + 10, y + 13, 4.6, 4.6, '#fff8ea'); oval(c, x + 10, y + 13, 2.6, 2.6, dark(col, 0.1)); oval(c, x + 10, y + 1.6, 9.4, 2.4, '#eef3f7'); c.strokeStyle = ol; c.lineWidth = 0.8; c.stroke(); }
  // 색색의 병. h는 높이
  function bottle(c, x, y, col, h = 22) { const ol = dark(col, 0.65); rr(c, x - 2, y - h, 4, 8, 1, lite(col, 0.2), ol, 1); rr(c, x - 4.6, y - h + 6, 9.2, h - 6, [3.6, 3.6, 2, 2], col, ol, 1.2); rr(c, x - 3, y - h + 9, 1.8, h - 12, 0.9, 'rgba(255,255,255,.65)'); rr(c, x - 3.8, y - h * 0.46, 7.6, h * 0.26, 0.6, '#fff8ea'); rr(c, x - 2.4, y - h - 2, 4.8, 3, 1, '#8a5a45'); }
  // 봉제 인형
  function plush(c, x, y, k, col, ear = 'round') { c.save(); c.translate(x, y); c.scale(k, k); const ol = dark(col, 0.6), o = (X, Y, a, b, f = col) => { oval(c, X, Y, a + 0.9, b + 0.9, ol); oval(c, X, Y, a, b, f); };
    if (ear === 'long') { o(-4, -28, 2.6, 7); o(4, -28, 2.6, 7); oval(c, -4, -28, 1.2, 5, '#ffc9c4'); oval(c, 4, -28, 1.2, 5, '#ffc9c4'); } else { o(-6.4, -23, 3.6, 3.6); o(6.4, -23, 3.6, 3.6); oval(c, -6.4, -23, 1.8, 1.8, lite(col, 0.5)); oval(c, 6.4, -23, 1.8, 1.8, lite(col, 0.5)); }
    o(0, -7, 8, 7.4); oval(c, 0, -6, 5, 5, lite(col, 0.45)); o(-7, -1.6, 3.6, 2.8); o(7, -1.6, 3.6, 2.8); o(0, -18, 8.6, 7.4); oval(c, -3, -21, 3, 1.6, 'rgba(255,255,255,.35)'); oval(c, 0, -15.6, 3.6, 2.6, lite(col, 0.55)); oval(c, -3.4, -18.4, 1.2, 1.5, INK); oval(c, 3.4, -18.4, 1.2, 1.5, INK); oval(c, 0, -16.6, 1.4, 1, INK); line(c, [[-5, -11], [5, -11]], CORAL, 2.4); c.restore(); }
  // 액자/포스터 그림
  function flower(c, x, y, col, len = 16) { line(c, [[x, y], [x + 1, y - len]], '#4d8a4a', 1.4); for (let a = 0; a < 5; a++) oval(c, x + 1 + Math.cos(a * 1.257) * 2.8, y - len + Math.sin(a * 1.257) * 2.8, 2.1, 2.1, col); oval(c, x + 1, y - len, 1.5, 1.5, SUN); }

  // furniture.js가 쓰는 그리기 도구 모음
  // 나무 개머리판의 수제 소총. 원점은 개머리 끝, +x가 총구. kind: 0 카빈, 1 짧은 총, 2 조준경 달린 긴 총
  function rifle(c, k = 1, tape = TEAL, kind = 0) {
    c.save(); c.scale(k, k); c.lineJoin = 'round';
    const end = [47, 41, 55][kind], ol = '#2b2038', M = '#565c7c', path = (d, f, w = 1.1) => { const p = new Path2D(d); c.fillStyle = f; c.fill(p); c.strokeStyle = ol; c.lineWidth = w; c.stroke(p); };
    line(c, [[20, -0.6], [end, -0.6]], ol, 4.2); line(c, [[20, -0.6], [end, -0.6]], M, 2.5); line(c, [[24, -1.3], [end - 1, -1.3]], '#a9b2cf', 0.8);
    rr(c, end - 5, -2.6, 6, 4, 1, '#3b4058', ol, 0.9); line(c, [[end - 3, -2.8], [end - 3, -5]], ol, 1.6);
    path('M0 -1.4C4 -2.6 9 -3.4 13 -3.4L34 -3C35 -1 35 1 34 2.2L19 3L16.6 3.4L14.4 8.4L10.8 7.8L11.8 3.6C8 4 5 6 1.4 7.6C-.4 5 -.8 1.4 0 -1.4Z', '#b5713f');
    line(c, [[2, 0], [10, -1.8]], '#e6ad6c', 1.3); line(c, [[20, -1.6], [32, -1.4]], '#e6ad6c', 1); line(c, [[0.6, -1], [1.6, 7]], '#3b2738', 1.8);
    c.beginPath(); c.arc(18, 4, 2.6, 0, Math.PI); c.strokeStyle = ol; c.lineWidth = 1.2; c.stroke();
    rr(c, 13, -5, 11, 4, 1.2, M, ol, 1); line(c, [[15, -4], [22, -4]], '#a9b2cf', 0.8); line(c, [[17, -2.6], [15, 0.4]], '#cfd6e2', 1.5);
    c.fillStyle = tape; c.fillRect(26, -3.2, 3, 5.6); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(26, 0.4, 3, 2); c.fillStyle = tape; c.fillRect(30.4, -3, 1.6, 5.4);
    if (kind === 1) { rr(c, 20.6, 2, 5, 9, 1.4, M, ol, 1); oval(c, 7, 2, 1.7, 1.7, '#fff3dc'); }
    if (kind === 2) { rr(c, 13, -10, 16, 4, 1.8, '#3b4058', ol, 1); rr(c, 27, -11, 4, 6, 1.4, '#3b4058', ol, 1); oval(c, 31, -8, 1, 2.2, '#8ce0d8'); line(c, [[17, -6], [17, -4]], ol, 1.8); line(c, [[25, -6], [25, -4]], ol, 1.8); }
    c.restore();
  }
  // 자원량에 따라 그림이 달라지는 가구(물탱크, 식료품 상자)가 읽는다. 0~4단계.
  const env = { food: 2, water: 2, parts: 2, power: true };
  const kit = { env, bottle, plush, flower, down, INK, WOOD, PALE, STEEL, CORAL, TEAL, SUN, lite, dark, mix, rand, rr, oval, line, poly, box, cyl, art, panel, rifle, legs, grain, patch, leaf, can, cup, tomato, lettuce, carrotTop };

  // ---- 그림 파일 ----
  const S = root.SPRITES || {}, pics = new Map();
  const TEXTURES = ['floor-wood', 'floor-cement', 'floor-tile', ...['cream', 'cement', 'board'].flatMap((w) => [`wall-${w}-l`, `wall-${w}-r`])];
  async function loadPic(name, file) {
    const im = new Image(); im.src = file; await im.decode();
    const levels = [im]; // 작게 그릴 때 자글거리지 않도록 절반씩 줄인 그림을 미리 만든다
    for (let k = 2; k <= 4; k *= 2) try { levels.push(await createImageBitmap(im, { resizeWidth: Math.max(1, Math.round(im.width / k)), resizeHeight: Math.max(1, Math.round(im.height / k)), resizeQuality: 'high' })); } catch { break; }
    pics.set(name, levels);
  }
  const load = (v = '') => Promise.all([...Object.keys(S), ...TEXTURES].map((n) => loadPic(n, `assets/web/${n}.webp${v}`)));
  function pic(c, name, x, y, w, h) {
    const levels = pics.get(name); if (!levels) return;
    const m = c.getTransform(), need = Math.max(Math.hypot(m.a, m.b) * w, Math.hypot(m.c, m.d) * h) * 0.95;
    let im = levels[0]; for (const q of levels) if (Math.max(q.width, q.height) >= need) im = q;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, x, y, w, h);
  }

  const partCache = new Map();
  function parts(type) { if (!partCache.has(type)) partCache.set(type, C.CATALOG[type].parts()); return partCache.get(type); }

  // 그림 가구의 자리. 원점은 가구의 가장 뒤 모서리. 그림은 2방향이라 나머지 방향은 좌우를 뒤집는다.
  function place(type, rot) {
    const d = C.CATALOG[type], m = S[d.img], [a, b] = C.size(type, rot), k = d.k ?? 1, flip = rot !== d.native, w = (a + b) * HW * k, h = w * m.h / m.w;
    return { m, flip, w, h, x: (a - b) * HW / 2 + (d.dx || 0) * (flip ? -1 : 1) - w / 2, y: (a + b) * HH * (0.5 + 0.5 * k) + (d.dy || 0) - h };
  }
  // 시트 좌표를 가구 원점 기준 화면 좌표로(원래 방향)
  function fromSheet(type, [X, Y]) { const q = place(type, C.CATALOG[type].native), [x0, y0, x1, y1] = q.m.area; return [q.x + (X - x0) / (x1 - x0) * q.w, q.y + (Y - y0) / (y1 - y0) * q.h]; }
  // 탁자 윗면의 높이: 시트에서 윗면 가운데를 짚는다
  function topAt(type, at) { const d = C.CATALOG[type]; return ((d.w + d.d) * HH / 2 - fromSheet(type, at)[1]) / ZP; }
  // 앉는 자리: 시트에서 엉덩이가 닿는 점과, 깊이를 정할 칸 좌표의 합 → 3차원 좌표
  function seatAt(type, at, sum, pose, dir) { const [sx, sy] = fromSheet(type, at), u = sx / HW; return [(u + sum) / 2, (sum - u) / 2, (sum * HH - sy) / ZP, pose, dir]; }

  // 켜진 네온관
  function tube(c, pts, color) { c.save(); c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); for (const [w, a] of [[9, 0.16], [5.5, 0.35], [3.2, 1]]) { c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = w; c.stroke(); } c.globalAlpha = 0.9; c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); c.restore(); }
  // people: [{ seat, draw }] 이면 앉은 주민을 부품 사이에 끼워 정렬한다.
  function drawItem(c, type, rot, people = []) {
    const k = C.CATALOG[type];
    if (k.img) {
      const q = place(type, rot), [x0, y0, x1, y1] = q.m.area;
      const put = (mask) => { c.save(); c.translate(q.flip ? q.x + q.w : q.x, q.y); if (q.flip) c.scale(-1, 1);
        if (mask) { c.beginPath(); for (const p of mask) { p.forEach(([X, Y], i) => c[i ? 'lineTo' : 'moveTo']((X - x0) / (x1 - x0) * q.w, (Y - y0) / (y1 - y0) * q.h)); c.closePath(); } c.clip(); }
        pic(c, k.img, 0, 0, q.w, q.h);
        if (k.use && !env.power && !mask) for (const sc of k.screen || []) poly(c, sc.map(([X, Y]) => [(X - x0) / (x1 - x0) * q.w, (Y - y0) / (y1 - y0) * q.h]), 'rgba(16,20,30,.7)'); // 정전이면 화면이 꺼진다
        if (k.lit && env.power && !mask) for (const t of k.lit) tube(c, t.pts.map(([X, Y]) => [(X - x0) / (x1 - x0) * q.w, (Y - y0) / (y1 - y0) * q.h]), t.color);
        c.restore(); };
      put(); if (!people.length) return;
      people.slice().sort((a, b) => a.seat.x + a.seat.y - b.seat.x - b.seat.y).forEach((p) => p.draw(c));
      if (k.front) put(k.front); // 주민 앞을 가리는 난간, 식탁, 팔걸이
      return;
    }
    const list = parts(type).map((p) => ({ p, box: C.rotBox(p.b, k.w, k.d, rot) }));
    for (const person of people) { const s = person.seat, x = s.x - s.item.x, y = s.y - s.item.y; list.push({ box: [x - 0.19, y - 0.19, s.z + 0.005, x + 0.19, y + 0.19, s.z + 1.7], person }); }
    for (const { p, box: b, person } of C.depthSort(list)) {
      if (person) person.draw(c);
      else if (p.draw) { const o = project((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, b[2]); c.save(); c.translate(...o); if (!p.air) { const q = (b[3] - b[0]) * 40; oval(c, q * 0.12, 0.6, q, q * 0.46, 'rgba(48,24,66,.26)'); } p.draw(c); c.restore(); }
      else if (p.cyl) drawCyl(c, p, b);
      else drawBox(c, p, b, rot);
    }
  }
  function silhouettes(type, rot) {
    const k = C.CATALOG[type];
    if (k.img) { const q = place(type, rot); return [q.m.poly.map(([x, y]) => [q.x + (q.flip ? 1 - x : x) * q.w, q.y + y * q.h])]; }
    return parts(type).map((p) => hexPts(C.rotBox(p.b, k.w, k.d, rot)));
  }
  const boundCache = new Map();
  function bounds(type, rot) {
    const k = type + rot;
    if (!boundCache.has(k)) { const pts = silhouettes(type, rot).flat(), pad = C.CATALOG[type].img ? [4, 4, 4, 4] : [34, 48, 34, 22], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x = Math.floor(Math.min(...xs)) - pad[0], y = Math.floor(Math.min(...ys)) - pad[1]; boundCache.set(k, [x, y, Math.ceil(Math.max(...xs)) + pad[2] - x, Math.ceil(Math.max(...ys)) + pad[3] - y]); }
    return boundCache.get(k);
  }
  // 빛은 왼쪽 위에서 온다. 바닥 그림자는 오른쪽으로 번진다.
  function shadow(c, it, z = 0) {
    if (z) { const [x, y] = project(it.x + 0.5, it.y + 0.5, z), q = HW * (C.CATALOG[it.type].k ?? 1); oval(c, x + 3, y + 1, q * 0.8, q * 0.4, 'rgba(52,24,50,.16)'); return; }
    const d = C.CATALOG[it.type], [w, h] = C.size(it.type, it.rot), tall = d.img ? 0.5 : Math.min(1, Math.max(...parts(it.type).map((p) => p.b[5])) / 2), n = d.img ? (1 - (d.k ?? 1)) * 0.5 : 0, i0 = n * w + (d.img ? 0.1 : 0), j0 = n * h + (d.img ? 0.1 : 0);
    if (d.round) { const [x, y] = project(it.x + w / 2, it.y + h / 2), q = (w + h) * HW * (d.k ?? 1) / 2; for (let i = 0; i < 3; i++) oval(c, x + 7, y + 2, q * (0.86 + i * 0.1), q * (0.44 + i * 0.05), 'rgba(52,24,50,.11)'); return; }
    for (let i = 0; i < 4; i++) { const e = i * 0.045; poly(c, [[i0 - e, j0 - e], [w - i0 - 0.06 + tall * 0.34 - e, j0 - e + 0.05], [w - i0 + tall * 0.34 - e, h - j0 - 0.04 + e], [w - i0 - 0.1, h - j0 + 0.08 + e], [i0 - e, h - j0 + 0.02 + e]].map(([x, y]) => project(it.x + x, it.y + y)), `rgba(52,24,60,${d.img ? 0.085 : 0.1})`); }
  }

  // ---- 벽과 바닥 (100단위 = 1칸) ----
  // 허리 몰딩과 패널. y0부터 바닥까지
  function panels(c, w, h, y0, col, step) {
    c.fillStyle = down(c, y0, h, col, dark(col, 0.14)); c.fillRect(0, y0, w, h - y0);
    for (let x = 0; x < w; x += step) { rr(c, x + 7, y0 + 16, step - 14, h - y0 - 42, 2, dark(col, 0.1), dark(col, 0.34), 1.3); line(c, [[x + 9, h - 28], [x + step - 8, h - 28], [x + step - 8, y0 + 18]], lite(col, 0.55), 1.6); }
    c.fillStyle = lite(col, 0.4); c.fillRect(0, y0 - 5, w, 5); c.fillStyle = col; c.fillRect(0, y0, w, 5); c.fillStyle = dark(col, 0.42); c.fillRect(0, y0 + 5, w, 2.4);
  }
  const wallPaint = {
    plaster: (c, w, h) => {
      c.fillStyle = down(c, 0, h, '#fdf3dc', '#f3dfbf'); c.fillRect(0, 0, w, h); const r = rand(5);
      for (let i = 0; i < 480; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(205,165,130,.2)'; const x = r() * w, y = r() * h, l = 5 + r() * 20; c.beginPath(); c.ellipse(x, y, l, 0.8 + r() * 1.6, (r() - 0.5) * 0.8, 0, 7); c.fill(); }
      for (let x = 25; x < w; x += 50) for (let y = 42 + (x % 100 ? 0 : 25); y < h - 125; y += 50) { leaf(c, x, y, 10, 0.5, '#b9cfa0'); leaf(c, x, y, 10, -0.5, '#cfdcb4'); oval(c, x, y - 9, 1.7, 1.7, '#ee9d8d'); }
      for (const x of [w * 0.43, w * 0.86]) { line(c, [[x, 0], [x + 9, 18], [x + 3, 34], [x + 12, 56]], '#b98f72', 1.5); line(c, [[x + 3, 34], [x - 6, 44]], '#b98f72', 1.1); }
      panels(c, w, h, h - 100, '#d9a873', 50);
    },
    wood: (c, w, h) => { const r = rand(9);
      for (let x = 0; x < w; x += 40) { const col = mix('#dda56e', '#b0714b', r()); c.fillStyle = down(c, 0, h, lite(col, 0.12), col, dark(col, 0.12)); c.fillRect(x, 0, 40, h); c.save(); c.translate(x, 0); surface(c, 40, h, 'wood', col, 50 + x); c.restore(); c.fillStyle = 'rgba(66,26,44,.6)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,236,200,.35)'; c.fillRect(x + 2, 0, 1.6, h); for (const y of [16, 150, h - 30]) { oval(c, x + 9, y, 1.7, 1.7, '#4a2f3c'); oval(c, x + 32, y, 1.7, 1.7, '#4a2f3c'); } }
      for (const y of [h * 0.35, h - 108]) { c.fillStyle = '#a4673f'; c.fillRect(0, y, w, 13); c.fillStyle = '#d99a63'; c.fillRect(0, y, w, 2.4); c.fillStyle = 'rgba(50,20,40,.4)'; c.fillRect(0, y + 13, w, 4); } },
    mint: (c, w, h) => { c.fillStyle = down(c, 0, h, '#bfe8d6', '#97cfbb'); c.fillRect(0, 0, w, h); const r = rand(23);
      for (let x = 0; x < w; x += 25) { c.fillStyle = x % 50 ? 'rgba(255,255,255,.2)' : 'rgba(60,140,120,.1)'; c.fillRect(x, 0, 12, h); }
      for (let i = 0; i < 22; i++) { const x = r() * w, y = r() * 200, k = 4 + r() * 11, q = [[x, y], [x + k, y - k * 0.4], [x + k * 1.5, y + k * 0.4], [x + k * 0.5, y + k]]; poly(c, q.map(([a, b]) => [a + 1.2, b + 1.6]), 'rgba(40,90,80,.4)'); poly(c, q, '#efe6cd'); }
      for (let x = 0; x < w; x += 25) for (let y = h - 104; y < h; y += 25) rr(c, x + 1, y + 1, 23, 23, 2, mix('#f7f7ee', '#d8ebe3', r()), '#a7c4b9', 0.9); c.fillStyle = '#4f9b88'; c.fillRect(0, h - 111, w, 8); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(0, h - 111, w, 2); },
    brick: (c, w, h) => { c.fillStyle = '#d8b49c'; c.fillRect(0, 0, w, h); const r = rand(31);
      for (let j = 0, y = 1; y < h; y += 17, j++) for (let x = j % 2 ? -20 : 0; x < w; x += 40) { const x0 = Math.max(x + 1, 0), bw = Math.min(x + 38.4, w) - x0; if (bw <= 0) continue; const col = mix('#dc8a6c', '#a9525a', r()); rr(c, x0, y, bw, 14.6, 1.6, down(c, y, y + 14, lite(col, 0.14), col, dark(col, 0.16))); c.fillStyle = 'rgba(70,24,50,.3)'; c.fillRect(x0 + 1, y + 13, bw - 2, 1.8); for (let k = 0; k < 3; k++) oval(c, x0 + r() * bw, y + 3 + r() * 9, 1, 0.7, r() < 0.5 ? 'rgba(255,230,200,.5)' : 'rgba(80,20,40,.35)'); }
      for (const [x, y] of [[w * 0.3, 150], [w * 0.72, 90]]) { rr(c, x, y, 78, 40, 3, 'rgba(240,226,200,.32)'); }
      // 벽을 따라가는 배관
      for (const [y, col] of [[212, '#b98a5a'], [226, '#7f93a8']]) { c.fillStyle = 'rgba(50,16,40,.35)'; c.fillRect(0, y + 8, w, 5); c.fillStyle = down(c, y, y + 9, lite(col, 0.5), col, dark(col, 0.4)); c.fillRect(0, y, w, 9); for (let x = 60; x < w; x += 170) { rr(c, x, y - 2, 13, 13, 2, dark(col, 0.15), dark(col, 0.6), 1); } } },
  };
  const floorPaint = {
    oak: (c, w, h) => { const r = rand(3); c.fillStyle = '#8a4f35'; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); const a = 25, L = 75;
      // 헤링본: 가로 널과 세로 널을 계단식으로 채운다
      for (let i = -16; i < 80; i++) for (let j = -16; j < 34; j++) {
        const x = i * a + j * L, y = i * a - j * L; if (x > w || y > h || x + L < 0 || y + a + L < 0) continue;
        for (const [bx, by, bw, bh] of [[x, y, L, a], [x, y + a, a, L]]) { const col = mix(mix('#ecbb7d', '#c07c46', r()), '#a3603f', r() < 0.12 ? 0.45 : 0); if (bx > w || by > h || bx + bw < 0 || by + bh < 0) continue;
          c.fillStyle = col; c.fillRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2); c.save(); c.translate(bx, by); surface(c, bw, bh, 'wood', col, 11 + ((i + 20) * 61 + (j + 20) * 7 + bw) % 9000); c.restore();
          c.fillStyle = 'rgba(255,240,205,.4)'; c.fillRect(bx + 1, by + 1, bw - 2, 1.3); c.fillRect(bx + 1, by + 1, 1.3, bh - 2); c.fillStyle = 'rgba(80,30,40,.22)'; c.fillRect(bx + 1, by + bh - 2.4, bw - 2, 1.4); }
      } c.restore(); },
    plank: (c, w, h) => { const r = rand(17); for (let y = 0; y < h; y += 25) { let x = -r() * 200; while (x < w) { const L = 160 + r() * 160, x0 = Math.max(0, x), x1 = Math.min(w, x + L), col = mix('#b0745a', '#754544', r()); if (x1 > x0) { c.fillStyle = col; c.fillRect(x0, y, x1 - x0, 25); c.save(); c.translate(x0, y); surface(c, x1 - x0, 25, 'wood', col, 9 + Math.floor(r() * 9000)); c.restore(); c.strokeStyle = 'rgba(40,14,38,.7)'; c.lineWidth = 1.6; c.strokeRect(x0, y, x1 - x0, 25); c.fillStyle = 'rgba(255,225,190,.25)'; c.fillRect(x0 + 1, y + 1, x1 - x0 - 2, 1.4); for (const q of [6, 19]) { oval(c, x0 + 6, y + q, 1.5, 1.5, '#38203a'); oval(c, x1 - 6, y + q, 1.5, 1.5, '#38203a'); } } x += L; } } },
    lino: (c, w, h) => { const r = rand(29); for (let x = 0; x < w; x += 50) for (let y = 0; y < h; y += 50) { const col = (x + y) % 100 ? mix('#fbf1da', '#eadcbd', r()) : mix('#6fb5a5', '#8accba', r()); c.fillStyle = col; c.fillRect(x, y, 50, 50); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, 50, 1.6); c.fillRect(x, y, 1.6, 50); c.fillStyle = 'rgba(70,40,80,.16)'; c.fillRect(x, y + 48.4, 50, 1.6); c.fillRect(x + 48.4, y, 1.6, 50); for (let k = 0; k < 4; k++) oval(c, x + r() * 50, y + r() * 50, 1.4, 0.7, dark(col, 0.14)); if (r() < 0.05) poly(c, [[x + 50, y + 50], [x + 34, y + 50], [x + 50, y + 38]], '#b99f8d'); } },
    concrete: (c, w, h) => { c.fillStyle = '#b8b3bd'; c.fillRect(0, 0, w, h); const r = rand(41);
      for (let i = 0; i < 160; i++) oval(c, r() * w, r() * h, 20 + r() * 60, 14 + r() * 40, r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(80,66,100,.06)', r() * 3);
      for (let i = 0; i < 4000; i++) oval(c, r() * w, r() * h, 0.6 + r() * 1.7, 0.6 + r() * 1.2, r() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(74,62,96,.28)');
      for (let i = 0; i <= w; i += 125) for (const v of [0, 1]) { c.save(); if (v) { c.transform(0, 1, 1, 0, 0, 0); } c.fillStyle = 'rgba(66,54,90,.5)'; c.fillRect(i - 1, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(i + 1, 0, 1.4, h); c.restore(); }
      for (const q of [[[610, 420], [640, 446], [634, 470], [668, 500], [660, 530]], [[250, 700], [286, 716], [300, 748], [340, 756]], [[820, 180], [846, 214], [838, 246]]]) { line(c, q, 'rgba(62,50,84,.65)', 1.8); line(c, q.map(([a, b]) => [a + 1.6, b + 1.6]), 'rgba(255,255,255,.35)', 1); }
      for (const [x, y] of [[420, 640], [660, 220]]) { oval(c, x, y, 30, 22, 'rgba(66,50,92,.16)', 0.4); oval(c, x + 24, y + 16, 9, 7, 'rgba(66,50,92,.16)'); }
      c.globalAlpha = 0.75; for (let x = 100; x < w - 100; x += 22) poly(c, [[x, h - 232], [x + 11, h - 232], [x + 3, h - 218], [x - 8, h - 218]], '#e9b949'); c.globalAlpha = 1; },
  };
  for (const id of ['wood', 'cement', 'tile']) floorPaint[id] = (c, w, h) => { for (let y = 0; y < h; y += 300) for (let x = 0; x < w; x += 300) pic(c, `floor-${id}`, x, y, 300.6, 300.6); };
  for (const id of ['cream', 'cement', 'board']) wallPaint[id] = (c, w, h, side = 'r') => { for (let x = 0; x < w - 1; x += 360) pic(c, `wall-${id}-${side}`, x, 0, 360.6, h); };
  const painted = (id) => id === 'cream' || id === 'cement' || id === 'board';
  // 방 껍데기: 바닥판, 벽 두 면, 걸레받이, 문, 줄전구
  function drawRoom(c, wall, floor, doors) {
    const slab = 0.3;
    poly(c, [project(0, N, 0), project(N, N, 0), project(N, N, -slab), project(0, N, -slab)], '#6b4a5e');
    poly(c, [project(N, N, 0), project(N, 0, 0), project(N, 0, -slab), project(N, N, -slab)], '#543a55');
    onFace(c, [0, 0, 0, N, N, 0], 'T', floorPaint[floor]);
    const wainscot = (g, w, h) => { // 걸레받이와 천장 몰딩
      g.fillStyle = down(g, h - 17, h, '#a26a55', '#6b3f47'); g.fillRect(0, h - 17, w, 17); g.fillStyle = 'rgba(255,230,200,.5)'; g.fillRect(0, h - 17, w, 1.8); g.fillStyle = 'rgba(48,20,50,.35)'; g.fillRect(0, h - 20, w, 3);
      g.fillStyle = down(g, 0, 13, '#fff6e2', '#e0bd93'); g.fillRect(0, 0, w, 13); g.fillStyle = 'rgba(80,40,60,.55)'; g.fillRect(0, 13, w, 1.8); g.fillStyle = down(g, 15, 40, 'rgba(60,30,80,.24)', 'rgba(60,30,80,0)'); g.fillRect(0, 15, w, 25); };
    onFace(c, [0, 0, 0, N, 0, WALL], 'L', (g, w, h) => { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); wallPaint[wall](g, w, h, 'r'); if (!painted(wall)) wainscot(g, w, h); g.restore(); });
    onFace(c, [0, 0, 0, 0, N, WALL], 'R', (g, w, h) => { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); wallPaint[wall](g, w, h, 'l'); if (!painted(wall)) { wainscot(g, w, h); g.fillStyle = 'rgba(70,40,90,.13)'; g.fillRect(0, 0, w, h); } g.restore(); });
    for (const d of doors) {
      const o = d.to === 'out' ? 0.3 : 0.12, z = d.to === 'out' ? 2.48 : 2.4, b = d.rot === 0 ? [d.pos - o, 0, 0, d.pos + 1 + o, 0, z] : [0, d.pos - o, 0, 0, d.pos + 1 + o, z];
      onFace(c, b, d.rot === 0 ? 'L' : 'R', (g, w, h) => {
        if (d.to === 'out') return pic(g, 'door', 0, 0, w, h); // 보강 철문
        const col = '#a8703f';
        rr(g, 4, 2, w - 8, h - 2, [10, 10, 0, 0], dark(col, 0.5)); rr(g, 11, 10, w - 22, h - 10, [6, 6, 0, 0], col);
        { grain(g, 0, 0); for (let x = 30; x < w - 12; x += 20) { g.fillStyle = dark(col, 0.3); g.fillRect(x, 12, 2.5, h - 12); } rr(g, 24, 34, w - 48, 24, 4, '#fff3dc'); line(g, [[36, 46], [62, 46]], TEAL, 4); line(g, [[54, 39], [62, 46], [54, 53]], TEAL, 4); oval(g, w - 24, h * 0.55, 5, 5, SUN); }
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
  }
  const BOUNDS = [-N * HW - 12, -WALL * ZP - 14, N * HW * 2 + 24, N * HH * 2 + WALL * ZP + 40];

  // 바깥: 해 질 녘 무너진 도시와 금 간 달. 멈춘 그림이라 한 번만 그려 둔다.
  function paintSky(c, w, h, ground) {
    c.fillStyle = down(c, 0, h, '#23275a', '#4a4890', '#8a6bab', '#e08f9c', '#f7b98c'); c.fillRect(0, 0, w, h);
    const r = rand(77); for (let i = 0; i < 110; i++) { const x = r() * w, y = r() * h * 0.62, k = 0.4 + r() * 1.1; oval(c, x, y, k, k, `rgba(255,248,220,${0.35 + r() * 0.6})`); if (k > 1.3) { line(c, [[x - 4, y], [x + 4, y]], 'rgba(255,248,220,.5)', 0.6); line(c, [[x, y - 4], [x, y + 4]], 'rgba(255,248,220,.5)', 0.6); } }
    const m = Math.min(w, h) * 0.075, mx = w * 0.88, my = h * 0.24, g = c.createRadialGradient(mx, my, m * 0.8, mx, my, m * 2.6); g.addColorStop(0, 'rgba(255,236,190,.4)'); g.addColorStop(1, 'rgba(255,236,190,0)'); oval(c, mx, my, m * 2.6, m * 2.6, g);
    c.save(); c.beginPath(); c.arc(mx, my, m, -0.25, Math.PI * 2 - 1.15); c.lineTo(mx + m * 0.36, my - m * 0.62); c.lineTo(mx + m * 0.5, my - m * 0.36); c.closePath(); c.fillStyle = down(c, my - m, my + m, '#fff7dc', '#f0d3a6'); c.fill(); c.clip();
    for (const [x, y, k] of [[-0.4, -0.3, 0.2], [0.2, 0.35, 0.26], [-0.45, 0.4, 0.12], [0.5, 0, 0.1]]) { oval(c, mx + x * m, my + y * m, k * m, k * m, 'rgba(196,150,130,.4)'); oval(c, mx + x * m + 1.5, my + y * m + 1.5, k * m, k * m, 'rgba(255,248,225,.45)'); } line(c, [[mx + m * 0.4, my - m * 0.5], [mx + m * 0.05, my - m * 0.1], [mx + m * 0.25, my + m * 0.3], [mx - m * 0.1, my + m]], '#8d7db4', 2); c.restore();
    for (const [dx, dy, k] of [[1.05, -0.75, 0.13], [1.3, -0.5, 0.07], [0.95, -1.05, 0.08]]) poly(c, [[0, -1], [1, -0.2], [0.5, 1], [-0.8, 0.5]].map(([a, b]) => [mx + (dx + a * k) * m, my + (dy + b * k) * m]), '#f3dcb2');
    for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.12 + r() * 0.5), k = 30 + r() * 70; for (let q = 0; q < 4; q++) oval(c, x + (q - 1.5) * k * 0.45, y + (q % 2) * 4, k * 0.5, k * 0.09, 'rgba(255,205,200,.13)'); }
    for (const [seed, col, lo, hi, a] of [[21, '#9a78b0', 0.09, 0.13, 0.6], [8, '#54407c', 0.05, 0.15, 1]]) { const q = rand(seed); c.globalAlpha = a;
      for (let x = -20; x < w; ) { const bw = 30 + q() * 46, bh = h * (lo + q() * hi), cut = q() * 22, y = ground - bh; c.beginPath(); c.moveTo(x, ground); c.lineTo(x, y); c.lineTo(x + bw * 0.3, y - cut * 0.5); c.lineTo(x + bw * 0.45, y - cut); c.lineTo(x + bw * 0.55, y + cut * 0.4); c.lineTo(x + bw * 0.8, y); c.lineTo(x + bw, y + cut * 0.3); c.lineTo(x + bw, ground); c.closePath(); c.fillStyle = down(c, y, ground, lite(col, 0.12), col); c.fill();
        if (a === 1) { c.fillStyle = 'rgba(255,190,160,.25)'; c.fillRect(x, y + 2, 1.6, bh); for (let wy = y + 14; wy < ground - 6; wy += 11) for (let wx = x + 6; wx < x + bw - 8; wx += 9) { const k = q(); c.fillStyle = k < 0.05 ? '#ffd98a' : k < 0.7 ? 'rgba(36,24,66,.5)' : 'rgba(0,0,0,0)'; c.fillRect(wx, wy, 4.4, 5.6); } if (q() < 0.3) { line(c, [[x + bw * 0.7, y], [x + bw * 0.7, y - 22]], col, 1.6); line(c, [[x + bw * 0.7 - 5, y - 16], [x + bw * 0.7 + 5, y - 16]], col, 1.2); } }
        x += bw + q() * (a === 1 ? 14 : 60); } }
    c.globalAlpha = 1; c.fillStyle = '#54407c'; c.fillRect(0, ground - 1, w, h);
  }
  function drawSparks(c, w, h, t) {
    const r = rand(5); for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h * 0.5; oval(c, x, y, 1.3, 1.3, `rgba(255,250,225,${Math.abs(Math.sin(t * 0.8 + i * 1.7))})`); }
    const k = (t % 11) / 1.6; if (k < 1) { const x = w * (0.95 - 0.35 * k), y = h * (0.03 + 0.2 * k); line(c, [[x + 60, y - 34], [x, y]], `rgba(255,236,190,${0.7 * (1 - k)})`, 2.5); }
  }
  // 조명 빛 번짐. 가구 정의의 glow: { at: [x, y, z] 또는 px: [시트 좌표], r, color }
  function drawGlow(c, it, t, z = 0) {
    const d = C.CATALOG[it.type], g0 = d.glow; if (!g0 || (d.use && !env.power)) return;
    let x, y; const [ox, oy] = project(it.x, it.y, z);
    if (g0.px) { const q = fromSheet(it.type, g0.px), s = it.rot === d.native ? 1 : -1; x = ox + q[0] * s; y = oy + q[1]; } // 그림 가구: 시트 좌표
    else { const [a, b] = C.rotPoint(g0.at[0], g0.at[1], d.w, d.d, it.rot); [x, y] = project(it.x + a, it.y + b, g0.at[2]); }
    const r = g0.r * (1 + Math.sin(t * 5 + it.id) * 0.02), g = c.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, g0.color + '5c'); g.addColorStop(0.35, g0.color + '24'); g.addColorStop(1, g0.color + '00');
    c.save(); c.globalCompositeOperation = 'lighter'; oval(c, x, y, r, r, g); c.restore();
  }
  // 창문으로 들어와 바닥에 떨어지는 노을빛
  function drawBeam(c, it) {
    const p = Math.max(it.x, it.y), q = (u, v) => (it.rot === 0 ? project(p + u + v * 0.25, v) : project(v, p + u + v * 0.25));
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [a, b] of [[0.2, 0.94], [1.06, 1.8]]) for (const [e, f] of [[0.35, 1.25], [1.37, 2.3]]) poly(c, [q(a, e), q(b, e), q(b, f), q(a, f)], `rgba(255,170,130,${0.17 - e * 0.045})`);
    c.restore();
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

  root.Art = { load, pic, place, seatAt, topAt, kit, parts, env, bounds, paintSky, drawSparks, drawGlow, drawBeam, drawItem, silhouettes, shadow, drawRoom, drawBubble, wallPaint, floorPaint, BOUNDS, poly, oval, hexPts };
})(globalThis);

// 화면, 입력, 저장 연결
(function () {
  'use strict';
  const C = Core, A = Art, $ = (id) => document.getElementById(id);
  const { N, HW, CATALOG, ZONES } = C;
  const canvas = $('stage'), ctx = canvas.getContext('2d');
  const store = new C.Store(Platform.storage);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let state, folk, zi = 0, nextId = 1, tab = 'living';
  let selected = null, drag = null, viewing = false, slide = null;
  let view = { x: 0, y: 0, z: 1 }, fitZ = 1, W = 0, H = 0, dpr = 1, clock = 0, toastTimer = 0;
  const zone = () => state.zones[zi], items = () => zone().items, byId = (id) => items().find((i) => i.id === id);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---- 저장과 되돌리기 ----
  function save() { if (!store.saveCurrent(state)) toast('저장 공간이 부족해 자동 저장하지 못했습니다'); }
  function commit(added) { folk.setLayout(zi, items(), added); save(); }
  function useState(s) {
    // 번호를 늘 새로 매겨, 걷던 주민의 목표가 다른 가구로 바뀌지 않게 한다
    state = s; s.zones.forEach((z) => z.items.forEach((i) => { i.id = nextId++; }));
    folk.stock = state.stock; s.zones.forEach((z, i) => folk.setLayout(i, z.items)); select(null); stockChanged(); renderCards(); save();
  }
  const layoutOnly = (s) => ({ ...clone(s), stock: state.stock }); // 자원은 배치와 따로 흐른다
  function toast(text, undo) {
    const t = $('toast'); t.firstElementChild.textContent = text; t.lastElementChild.hidden = !undo;
    t.lastElementChild.onclick = () => { undo(); t.hidden = true; };
    t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, undo ? 6500 : 2600);
  }

  // ---- 그림 캐시 ----
  const cache = new Map();
  function bucket() { const need = view.z * dpr; return [0.75, 1, 1.5, 2, 3, 4].find((s) => s >= need) || 4; }
  function sprite(key, s, x, y, w, h, draw) {
    const k = key + '@' + s;
    let hit = cache.get(k);
    if (hit) { cache.delete(k); cache.set(k, hit); return hit; }
    const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
    const g = c.getContext('2d'); g.scale(s, s); g.translate(-x, -y); draw(g);
    hit = { c, x, y, w, h }; cache.set(k, hit);
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    return hit;
  }
  function itemSprite(type, rot, s) {
    const lv = CATALOG[type].level;
    return sprite(`${type}${rot}${lv ? A.env[lv] : ''}`, s, -110, -190, 220, 270, (g) => A.drawItem(g, type, rot));
  }
  const envLevel = (v) => (v <= 0 ? 0 : Math.min(4, Math.ceil(v / 5)));

  // ---- 장면 ----
  function personOpts(g, sit) {
    return { sit, walk: g.mode === 'walk' && g.wait === 0 && !calm.matches, phase: calm.matches ? 1 : g.phase, joy: g.joy, act: g.act, carry: g.carry && g.carry.res, talk: g.emote && g.emote.age < 0.9 };
  }
  function drawScene(g, w, h, scale, ui) {
    g.setTransform(scale, 0, 0, scale, 0, 0);
    A.drawBackdrop(g, w, h, calm.matches ? 3 : clock, h - trayH());
    const off = slide ? slide.dx * (1 - slide.k) ** 3 : 0;
    g.translate(view.x + off, view.y); g.scale(view.z, view.z);
    const s = bucket(), B = A.BOUNDS, room = zone();
    const bg = sprite(`room-${zi}-${room.wall}-${room.floor}`, Math.min(s, 3), ...B, (q) => A.drawRoom(q, room.wall, room.floor, ZONES[zi].doors));
    g.drawImage(bg.c, bg.x, bg.y, bg.w, bg.h);
    const put = (it) => { const [x, y] = C.project(it.x, it.y), sp = itemSprite(it.type, it.rot, s); g.drawImage(sp.c, x + sp.x, y + sp.y, sp.w, sp.h); };

    const moving = drag && drag.item, list = items().filter((i) => !moving || i.id !== moving.id);
    const walls = list.filter((i) => CATALOG[i.type].wall), solids = list.filter((i) => !CATALOG[i.type].wall);
    if (ui && (moving || selected)) grid(g, moving || byId(selected));
    walls.forEach(put);
    solids.forEach((i) => A.shadow(g, i));
    if (ui && selected && !moving) mark(g, byId(selected), '#ffd15c', 0.9);
    if (moving) mark(g, moving, drag.ok ? '#6fe0b0' : '#ff6b7d', 0.75);

    const ents = solids.map((it) => { const [a, b] = C.size(it.type, it.rot); return { it, box: [it.x, it.y, 0, it.x + a, it.y + b, 3], people: [] }; });
    if (moving && drag.ok && !CATALOG[moving.type].wall) { const [a, b] = C.size(moving.type, moving.rot); ents.push({ it: moving, box: [moving.x, moving.y, 0, moving.x + a, moving.y + b, 3], people: [] }); }
    const here = folk.list.filter((p) => p.zone === zi && folk.visible(p));
    for (const p of here) {
      const seat = folk.seatForDraw(p), e = seat && ents.find((q) => q.it && q.it.id === seat.item.id);
      if (e) { e.people.push({ p, seat }); continue; }
      const [sx, sy] = C.project(p.x, p.y); A.oval(g, sx, sy, 17, 8, 'rgba(60,30,70,.25)');
      ents.push({ p, box: [p.x - 0.22, p.y - 0.22, 0, p.x + 0.22, p.y + 0.22, 1.6] });
    }
    for (const e of C.depthSort(ents)) {
      if (e.p) { const [x, y] = C.project(e.p.x, e.p.y, e.p.z); g.save(); g.translate(x, y); A.drawPerson(g, e.p.id, e.p.dir, personOpts(e.p, false)); g.restore(); }
      else if (e.people.length) seated(g, e); else put(e.it);
    }
    if (moving && (!drag.ok || CATALOG[moving.type].wall)) { g.globalAlpha = drag.ok ? 1 : 0.6; put(moving); g.globalAlpha = 1; }

    // 말풍선은 확대율과 무관하게 같은 크기
    g.setTransform(scale, 0, 0, scale, 0, 0);
    for (const p of here) if (p.emote) { const [x, y] = headAt(p); A.drawBubble(g, x + off, y, p.emote.text, p.emote.age, p.emote.t); }
  }
  // 소파처럼 두 명이 앉는 가구는 부품 사이에 두 명을 함께 넣는다
  function seated(g, e) {
    const [x, y] = C.project(e.it.x, e.it.y);
    g.save(); g.translate(x, y);
    A.drawItem(g, e.it.type, e.it.rot, e.people.map(({ p, seat }) => ({ seat, draw(c, b) {
      c.save();
      if (seat.pose === 'lie') { const o = C.project((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, 1.78); c.translate(...o); if (e.it.rot === 2 || e.it.rot === 3) c.scale(-1, 1); c.rotate(-0.25); A.head(c, p.id, A.LOOKS[p.id], false, { ...personOpts(p, true), sleep: true }); }
      else { const o = C.project(p.x - e.it.x, p.y - e.it.y, p.z); c.translate(...o); A.drawPerson(c, p.id, p.dir, personOpts(p, seat.pose === 'sit')); }
      c.restore();
    } })));
    g.restore();
  }
  function headAt(p) {
    const lie = p.mode === 'sit' && p.seat.pose === 'lie';
    const [x, y] = C.project(p.x, p.y, p.z);
    return [view.x + x * view.z, view.y + (y - (lie ? 34 : p.mode === 'sit' && p.seat.pose === 'sit' ? 74 : 92)) * view.z];
  }
  function grid(g, it) {
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath();
    if (it && CATALOG[it.type].wall) for (let i = 0; i <= N; i++) for (const s of [1, -1]) { const p = s > 0 ? [i, 0] : [0, i]; g.moveTo(...C.project(...p, 1)); g.lineTo(...C.project(...p, 3)); }
    else for (let i = 0; i <= N; i++) { g.moveTo(...C.project(i, 0)); g.lineTo(...C.project(i, N)); g.moveTo(...C.project(0, i)); g.lineTo(...C.project(N, i)); }
    g.stroke();
    if (!it || !CATALOG[it.type].wall) for (const d of ZONES[zi].doors) { const [x, y] = C.doorCell(d); tile(g, x, y, 'rgba(255,107,125,.4)'); }
  }
  function tile(g, x, y, fill, stroke) { A.poly(g, [C.project(x, y), C.project(x + 1, y), C.project(x + 1, y + 1), C.project(x, y + 1)], fill); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2.5; g.stroke(); } }
  function mark(g, it, col, alpha) {
    if (!it) return;
    g.save(); g.globalAlpha = alpha;
    for (const [x, y] of C.cells(it)) {
      if (!CATALOG[it.type].wall) tile(g, x, y, col, '#fffdf6');
      else { const a = it.rot === 0 ? [x, 0] : [0, y], b = it.rot === 0 ? [x + 1, 0] : [0, y + 1]; A.poly(g, [C.project(...a, 1), C.project(...b, 1), C.project(...b, 3), C.project(...a, 3)], col); }
    }
    g.restore();
  }

  // ---- 시점 ----
  function trayH() { return viewing ? 0 : $('tray').offsetHeight + 16; }
  function fit() {
    const B = A.BOUNDS, top = viewing ? 16 : W < 700 ? 150 : 24, bottom = trayH() + 8, h = H - top - bottom;
    fitZ = view.z = Math.min((W - 24) / B[2], h / B[3], 2.4);
    view.x = W / 2 - (B[0] + B[2] / 2) * view.z; view.y = top + h / 2 - (B[1] + B[3] / 2) * view.z;
  }
  function clamp() {
    const [bx, by, bw, bh] = A.BOUNDS, m = 90, z = view.z;
    view.x = Math.min(W - m - bx * z, Math.max(m - (bx + bw) * z, view.x));
    view.y = Math.min(H - m - trayH() - by * z, Math.max(m - (by + bh) * z, view.y));
  }
  function zoomAt(x, y, z) { z = Math.max(0.3, Math.min(3.2, z)); view.x = x - (x - view.x) * z / view.z; view.y = y - (y - view.y) * z / view.z; view.z = z; }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); fit(); draw();
  }
  const world = (x, y) => [(x - view.x) / view.z, (y - view.y) / view.z];
  function go(i) {
    if (i < 0 || i >= ZONES.length || i === zi) return;
    const dir = Math.sign(i - zi);
    cancelDrag(); select(null); zi = i; fit();
    if (!calm.matches) slide = { dx: dir * W, k: 0 };
    if (tab === 'living' || tab === 'work') tab = ZONES[i].id === 'work' ? 'work' : 'living';
    renderZones(); renderCards();
  }

  // ---- 고르기 ----
  function inPoly([x, y], p) { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; }
  function itemAt(sx, sy) {
    const p = world(sx, sy);
    const boxOf = (it) => { const [a, b] = C.size(it.type, it.rot); return [it.x, it.y, 0, it.x + a, it.y + b, 3]; };
    const wall = (it) => CATALOG[it.type].wall;
    const order = [...items().filter(wall), ...C.depthSort(items().filter((i) => !wall(i)), boxOf)].reverse();
    for (const it of order) { const [ox, oy] = C.project(it.x, it.y); if (A.silhouettes(it.type, it.rot).some((h) => inPoly([p[0] - ox, p[1] - oy], h))) return it; }
    const [cx, cy] = C.unproject(...p).map(Math.floor);
    return C.occupancy(items()).get(C.key(cx, cy)) || null;
  }
  function personAt(x, y) {
    return folk.list.find((p) => { if (p.zone !== zi || !folk.visible(p)) return false; const [hx, hy] = headAt(p); return Math.abs(x - hx) < Math.max(12, 17 * view.z) && y > hy - 4 && y < hy + 60 * view.z; });
  }
  function select(id) { selected = id; $('tools').hidden = !id || !!drag; if (id) $('btnRotate').lastElementChild.textContent = CATALOG[byId(id).type].wall ? '옆 벽으로' : '돌리기'; }

  // ---- 가구 끌기 ----
  function startDrag(item, isNew, sx, sy) {
    const u = C.unproject(...world(sx, sy)), wall = CATALOG[item.type].wall;
    drag = { item: { ...item }, from: isNew ? null : { ...item }, isNew, ok: false, grab: isNew ? null : [u[0] - item.x, u[1] - item.y] };
    if (wall && !isNew) drag.grabWall = Math.abs(world(sx, sy)[0]) / HW - Math.max(item.x, item.y);
    if (!isNew) folk.setLayout(zi, items().filter((i) => i.id !== item.id));
    $('tools').hidden = true;
    moveDrag(sx, sy);
  }
  function moveDrag(sx, sy) {
    const it = drag.item, def = CATALOG[it.type], [wx, wy] = world(sx, sy), overTray = sy > H - trayH();
    let out = overTray;
    if (def.wall) {
      const rot = wx < 0 ? 3 : 0, pos = Math.abs(wx) / HW, p = Math.round(pos - (drag.grabWall ?? def.w / 2));
      Object.assign(it, C.onWall(it, rot, Math.max(0, Math.min(N - def.w, p))));
      if (pos > N + 1.5) out = true;
    } else {
      const [w, d] = C.size(it.type, it.rot), [ux, uy] = C.unproject(wx, wy), g = drag.grab || [w / 2, d / 2];
      const x = Math.round(ux - g[0]), y = Math.round(uy - g[1]);
      it.x = Math.max(0, Math.min(N - w, x)); it.y = Math.max(0, Math.min(N - d, y));
      if (Math.abs(it.x - x) > 2 || Math.abs(it.y - y) > 2) out = true;
    }
    drag.ok = !out && C.canPlace(items(), it, zi); drag.out = out;
  }
  function endDrag() {
    const { item, from, isNew, ok, out } = drag; drag = null;
    if (ok) {
      if (isNew) items().push(item); else Object.assign(byId(item.id), item);
      commit(isNew ? item : null); select(item.id);
    } else {
      if (!isNew) { folk.setLayout(zi, items()); select(from.id); }
      if (!(isNew && out)) toast(out ? '방 안에 놓아 주세요' : '이미 자리가 찼거나 문 앞입니다');
    }
  }
  function cancelDrag() { if (!drag) return; const f = drag.from; drag = null; folk.setLayout(zi, items()); if (f) select(f.id); }
  function addAt(type) {
    const near = C.unproject(...world(W / 2, (H - trayH()) / 2)), it = C.findSpot(items(), type, zi, near);
    if (!it) return toast('놓을 자리가 없습니다. 가구를 치우거나 옮겨 주세요');
    it.id = nextId++; items().push(it); commit(it); select(it.id);
  }
  function rotate() {
    const it = byId(selected); if (!it || drag) return;
    const r = C.rotated(items(), it, zi);
    if (!r) return toast(CATALOG[it.type].wall ? '옆 벽에 빈자리가 없습니다' : '돌릴 자리가 없습니다. 주변을 비워 주세요');
    Object.assign(it, r); commit();
  }
  function remove() {
    const it = byId(selected), z = zi; if (!it || drag) return;
    select(null); zone().items = items().filter((i) => i !== it); commit();
    toast(`${CATALOG[it.type].name}: 치웠습니다`, () => {
      const list = state.zones[z].items;
      if (!C.canPlace(list, it, z)) return setTimeout(() => toast('그 자리에 다른 가구가 있어 되돌리지 못했습니다'));
      list.push(it); folk.setLayout(z, list); save();
    });
  }
  function nudge(dx, dy) {
    const it = byId(selected); if (!it || drag) return;
    const n = CATALOG[it.type].wall ? C.onWall(it, it.rot, Math.max(it.x, it.y) + (it.rot === 0 ? dx + dy : -(dx + dy))) : { ...it, x: it.x + dx, y: it.y + dy };
    if (C.canPlace(items(), n, zi)) { Object.assign(it, n); commit(); }
  }

  // ---- 포인터 ----
  const pts = new Map();
  let press = null, pinch = null;
  function pinchStart() { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: view.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    canvas.setPointerCapture(e.pointerId); slide = null;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { clearTimeout(press && press.timer); press = null; cancelDrag(); pinchStart(); return; }
    if (pts.size > 2) return;
    const hit = viewing ? null : itemAt(e.clientX, e.clientY);
    press = { x: e.clientX, y: e.clientY, at: e.timeStamp, hit, mouse: e.pointerType === 'mouse', moved: false, vx: view.x, vy: view.y };
    if (hit && !press.mouse && hit.id !== selected) press.timer = setTimeout(() => {
      if (!press || press.moved || !byId(hit.id)) return;
      Platform.vibrate(15); select(hit.id); press.moved = true; startDrag(byId(hit.id), false, press.x, press.y);
    }, 380);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      view.x += mx - pinch.mx; view.y += my - pinch.my; pinch.mx = mx; pinch.my = my;
      zoomAt(mx, my, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d); clamp(); return;
    }
    if (drag) return moveDrag(p.x, p.y);
    if (!press) return;
    const dx = p.x - press.x, dy = p.y - press.y;
    if (!press.moved && Math.hypot(dx, dy) < (press.mouse ? 4 : 10)) return;
    if (!press.moved) {
      press.moved = true; clearTimeout(press.timer);
      if (press.hit && byId(press.hit.id) && (press.mouse || press.hit.id === selected)) { select(press.hit.id); startDrag(byId(press.hit.id), false, press.x, press.y); return moveDrag(p.x, p.y); }
      press.pan = true;
    }
    if (press.pan) { view.x = press.vx + dx; view.y = press.vy + dy; clamp(); }
  });
  function up(e) {
    if (!pts.delete(e.pointerId)) return;
    if (pinch) { pinch = null; press = null; if (pts.size >= 2) pinchStart(); else if (pts.size === 1) { const [p] = pts.values(); press = { x: p.x, y: p.y, moved: true, pan: true, vx: view.x, vy: view.y, at: -1e9 }; } return; }
    if (press) clearTimeout(press.timer);
    const p = press; press = null;
    if (drag) return e.type === 'pointercancel' ? cancelDrag() : endDrag();
    if (!p || e.type === 'pointercancel') return;
    if (p.pan) { // 방이 다 보이는 배율에서 옆으로 빠르게 쓸면 구역 이동
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.mouse && view.z <= fitZ * 1.15 && e.timeStamp - p.at < 600 && Math.abs(dx) > 90 && Math.abs(dx) > (e.timeStamp - p.at) * 0.5 && Math.abs(dx) > Math.abs(dy) * 2) { const n = zi - Math.sign(dx); if (n >= 0 && n < ZONES.length) return go(n); }
      return;
    }
    if (p.moved) return;
    const who = personAt(p.x, p.y);
    if (who) return folk.poke(who);
    if (viewing) return showExit();
    select(p.hit ? p.hit.id : null);
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, view.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); clamp(); }, { passive: false });

  addEventListener('keydown', (e) => {
    if ($('slots').open) return;
    if (e.key === 'Escape') return viewing ? setViewing(false) : drag ? cancelDrag() : select(null);
    if (viewing || !selected || e.target.closest('.cards,.tabs')) return;
    const k = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (k) { e.preventDefault(); nudge(...k); }
    else if (e.key === 'r' || e.key === 'R' || e.key === 'ㄱ') rotate();
    else if (e.key === 'Delete' || e.key === 'Backspace') remove();
  });

  // ---- 재료 선반 ----
  function thumb(cv, draw) { const k = Math.min(3, Math.max(2, devicePixelRatio || 1)); cv.width = 88 * k; cv.height = 82 * k; const g = cv.getContext('2d'); g.scale(k, k); draw(g); }
  function itemThumb(g, type) {
    const d = CATALOG[type], hexes = A.silhouettes(type, 0).flat(), xs = hexes.map((p) => p[0]), ys = hexes.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) - (d.wall ? 2 : 6), y1 = Math.max(...ys), s = Math.min(82 / (x1 - x0), 76 / (y1 - y0), 0.95);
    g.translate(44, 41); g.scale(s, s); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); A.drawItem(g, type, 0);
  }
  function renderCards() {
    const box = $('cards'), surface = tab === 'wall' ? C.WALLS : tab === 'floor' ? C.FLOORS : null; box.replaceChildren(); box.scrollLeft = 0;
    document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    const card = (name, draw) => { const b = document.createElement('button'), cv = document.createElement('canvas'); b.type = 'button'; thumb(cv, draw); b.append(cv, name); box.append(b); return b; };
    if (surface) for (const [id, name] of Object.entries(surface)) {
      const b = card(name, (g) => { g.beginPath(); g.roundRect(4, 6, 80, 70, 10); g.clip(); g.scale(0.4, 0.4); (tab === 'wall' ? A.wallPaint : A.floorPaint)[id](g, 1000, 1000); });
      b.dataset.surface = id; b.setAttribute('aria-pressed', zone()[tab] === id);
      b.onclick = () => { zone()[tab] = id; save(); for (const o of box.children) o.setAttribute('aria-pressed', o === b); };
    } else for (const [type, d] of Object.entries(CATALOG)) if (d.group === tab) { const b = card(d.name, (g) => itemThumb(g, type)); b.dataset.type = type; cardInput(b, type); }
  }
  // 위로 끌면 가구를 꺼내고, 옆으로 밀면 목록이 넘어간다(touch-action: pan-x).
  function cardInput(b, type) {
    let s = null, dragged = false;
    b.addEventListener('pointerdown', (e) => { if (e.button > 0 || drag) return; dragged = false; s = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; });
    b.addEventListener('pointermove', (e) => {
      if (!s || e.pointerId !== s.id) return;
      const lift = s.mouse ? 0 : 44, dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!dragged && (s.mouse ? Math.hypot(dx, dy) > 6 : dy < -10 && -dy > Math.abs(dx))) {
        dragged = true; b.setPointerCapture(e.pointerId); select(null);
        startDrag({ id: nextId++, type, x: 0, y: 0, rot: 0 }, true, e.clientX, e.clientY - lift);
      } else if (dragged && drag) moveDrag(e.clientX, e.clientY - lift);
    });
    const end = (e) => { if (!s || e.pointerId !== s.id) return; s = null; if (dragged && drag) (e.type === 'pointerup' ? endDrag : cancelDrag)(); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.onclick = () => { if (dragged) { dragged = false; return; } addAt(type); };
  }

  // ---- 구역, 자원, 주민 ----
  function renderZones() {
    $('zones').replaceChildren(...ZONES.map((z, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = z.name; b.setAttribute('aria-pressed', i === zi); b.onclick = () => go(i); return b; }));
  }
  function stockChanged() {
    for (const k of Object.keys(C.RES)) { $('stock-' + k).textContent = state.stock[k]; A.env[k] = envLevel(state.stock[k]); }
  }
  const folkEls = [];
  function renderFolk() {
    folk.list.forEach((g, i) => {
      if (!folkEls[i]) {
        const b = document.createElement('button'), cv = document.createElement('canvas'), t = document.createElement('span'); b.type = 'button'; cv.width = cv.height = 120;
        const q = cv.getContext('2d'); q.scale(2.3, 2.3); q.translate(26, 29); A.head(q, i, A.LOOKS[i], false, { phase: 1 });
        b.append(cv, t); b.title = `${g.name}, ${g.role} 담당`; b.onclick = () => { if (g.mode !== 'out') go(g.zone); }; $('folk').append(b); folkEls[i] = t;
      }
      const text = `${g.name}\n${g.doing}`; if (folkEls[i].textContent !== text) folkEls[i].textContent = text;
    });
  }

  // ---- 보관함 ----
  function snapshot(w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    ZONES.forEach((z, i) => { // 구역들을 나란히
      const B = A.BOUNDS, cw = w / ZONES.length, s = Math.min(cw / B[2], h / B[3]) * 0.98, r = state.zones[i];
      g.setTransform(s, 0, 0, s, cw * i + cw / 2 - (B[0] + B[2] / 2) * s, h / 2 - (B[1] + B[3] / 2) * s);
      A.drawRoom(g, r.wall, r.floor, z.doors);
      const boxOf = (it) => { const [a, b] = C.size(it.type, it.rot); return [it.x, it.y, 0, it.x + a, it.y + b, 3]; }, wall = (it) => CATALOG[it.type].wall;
      for (const it of [...r.items.filter(wall), ...C.depthSort(r.items.filter((q) => !wall(q)), boxOf)]) { g.save(); g.translate(...C.project(it.x, it.y)); A.drawItem(g, it.type, it.rot); g.restore(); }
    });
    return cv.toDataURL('image/webp', 0.8);
  }
  function renderSlots() {
    const slots = store.slots();
    const btn = (text, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = cls; b.onclick = fn; return b; };
    const put = (i, rec) => { if (!store.setSlot(i, rec)) toastInDialog('저장 공간이 부족해 저장하지 못했습니다'); renderSlots(); };
    $('slotGrid').replaceChildren(...slots.map((s, i) => {
      const el = document.createElement('div'); el.className = 'slot'; el.dataset.slot = i;
      const pic = document.createElement('div'); pic.className = 'pic' + (s ? '' : ' empty');
      if (s && s.thumb) pic.style.backgroundImage = `url("${s.thumb}")`; else pic.textContent = s ? '' : `빈 칸 ${i + 1}`;
      const time = document.createElement('time'); time.textContent = s ? `${i + 1}번, ${new Date(s.at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '';
      const row = document.createElement('div'), save1 = () => { put(i, { state: clone(state), thumb: snapshot(480, 330), at: Date.now() }); toastInDialog(`${i + 1}번 칸에 저장했습니다`, s && (() => put(i, s))); };
      if (s) row.append(
        btn('불러오기', 'main', () => { const old = clone(state); useState(layoutOnly(s.state)); $('slots').close(); toast(`${i + 1}번 배치를 불러왔습니다`, () => useState(layoutOnly(old))); }),
        btn('덮어쓰기', '', save1), btn('삭제', 'del', () => { put(i, null); toastInDialog(`${i + 1}번 칸을 비웠습니다`, () => put(i, s)); }));
      else row.append(btn('여기에 저장', 'main', save1));
      el.append(pic, time, row); return el;
    }));
  }
  function toastInDialog(text, undo) {
    const n = $('slotNote'); n.replaceChildren(text);
    if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '되돌리기'; b.onclick = () => { undo(); n.textContent = '되돌렸습니다'; }; n.append(b); }
  }

  // ---- 감상과 사진 ----
  let exitTimer = 0;
  function showExit() { const b = $('btnExit'); b.classList.remove('faded'); clearTimeout(exitTimer); exitTimer = setTimeout(() => b.classList.add('faded'), 3000); }
  function setViewing(v) { viewing = v; cancelDrag(); select(null); document.body.classList.toggle('viewing', v); $('btnExit').hidden = !v; fit(); if (v) showExit(); else clearTimeout(exitTimer); }
  function shoot() {
    const cv = document.createElement('canvas'), k = Math.max(2, dpr); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const old = { ...view }, was = viewing; viewing = true; if (!was) fit(); // 선반이 가리던 자리까지 방을 채운다
    try { drawScene(cv.getContext('2d'), W, H, k, false); } finally { viewing = was; view = old; if (!was) { fit(); view = old; } }
    const d = new Date(), z = (n) => String(n).padStart(2, '0');
    cv.toBlob(async (blob) => {
      try { if (!blob) throw 0; await Platform.savePng(blob, `dalgrak-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.png`); toast('사진을 저장했습니다'); }
      catch { toast('사진을 만들지 못했습니다. 다른 앱을 닫고 다시 눌러 주세요'); }
    }, 'image/png');
  }

  // ---- 반복 ----
  function draw() {
    if (!W || !state) return;
    drawScene(ctx, W, H, dpr, !viewing);
    const it = selected && !drag && byId(selected);
    if (it) {
      const tools = $('tools'), [a, b] = C.size(it.type, it.rot), tw = tools.offsetWidth, th = tools.offsetHeight;
      const wall = CATALOG[it.type].wall, [x] = C.project(it.x + a / 2, it.y + b / 2), top = Math.min(...A.silhouettes(it.type, it.rot).flat().map((p) => p[1])) + C.project(it.x, it.y)[1];
      const bottom = C.project(it.x + a, it.y + b, wall ? 1 : 0)[1], sx = view.x + x * view.z;
      let y = view.y + top * view.z - th - 14; if (y < 78) y = view.y + bottom * view.z + 14;
      tools.style.transform = `translate(${Math.max(8, Math.min(W - tw - 8, sx - tw / 2))}px,${Math.max(78, Math.min(H - trayH() - th - 8, y))}px)`;
    }
  }
  let last = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; clock += dt;
    if (slide && (slide.k += dt / 0.4) >= 1) slide = null;
    folk.update(dt); renderFolk(); draw(); requestAnimationFrame(frame);
  }

  async function boot() {
    await Platform.storage.ready();
    state = store.loadCurrent() || C.defaultState();
    folk = new Residents(Math.random, state.stock);
    let saveTimer = 0; folk.onStock = () => { stockChanged(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };
    useState(state); renderZones();
    document.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; renderCards(); }; });
    $('btnRotate').onclick = rotate; $('btnDelete').onclick = remove; $('btnDone').onclick = () => select(null);
    $('btnFit').onclick = fit; $('btnShot').onclick = shoot; $('btnView').onclick = () => setViewing(true);
    $('btnExit').onclick = () => { if ($('btnExit').classList.contains('faded')) showExit(); else setViewing(false); };
    $('btnSlots').onclick = () => { cancelDrag(); $('slotNote').textContent = ''; renderSlots(); $('slots').showModal(); };
    $('btnClose').onclick = () => $('slots').close();
    $('btnNew').onclick = () => { const old = clone(state), z = zi; const s = clone(state); s.zones[z].items = []; useState(s); $('slots').close(); toast(`${ZONES[z].name}: 비웠습니다`, () => useState(layoutOnly(old))); };
    addEventListener('resize', resize); resize();
    // 자동화 테스트와 디버깅용
    window.shelter = { get state() { return state; }, get zone() { return zi; }, get view() { return view; }, get selected() { return selected; }, get drag() { return drag; }, folk, useState, go, select, itemAt,
      toScreen(x, y, z = 0) { const p = C.project(x, y, z); return [view.x + p[0] * view.z, view.y + p[1] * view.z]; } };
    requestAnimationFrame(frame);
  }
  boot();
})();

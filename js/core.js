// 좌표, 점유, 깊이 정렬, 길찾기, 저장. DOM에 의존하지 않아 Node에서도 테스트한다.
(function (root) {
  'use strict';
  const N = 18;          // 바닥 한 변의 칸 수
  const HW = 48, HH = 24; // 타일 반폭, 반높이
  const ZP = 56;         // 높이 1칸의 픽셀
  const WALL = 4;        // 벽 높이(칸)

  // front(앞면)는 로컬 +y. rot은 시계 방향 90도 단위.
  // 가구 목록은 furniture.js가 register로 채운다.
  const CATALOG = {}, SETS = {}; // SETS: 테마 세트의 이름
  const register = (id, def) => { CATALOG[id] = { w: 1, d: 1, ...def }; };

  // 구역 목록. 3, 4구역은 여기에 항목을 더하고 doors로 이으면 된다.
  // door: 뒷벽(rot 0은 오른쪽 벽, rot 3은 왼쪽 벽)의 pos 칸. 문 앞 칸은 늘 비워 둔다. to: 'out'은 바깥.
  const ZONES = [
    { id: 'living', name: '생활 구역', wall: 'cream', floor: 'wood', doors: [{ rot: 0, pos: 15, to: 'work' }], layout: [
      // 침실: 왼쪽 뒷벽의 이층 침대 세 개와 맞은편 간이 침대
      ['bunk', 0, 0, 3], ['bunk', 0, 3, 3], ['bunk', 0, 6, 3], ['nightstand', 0, 9, 3], ['rug', 2, 1, 0], ['cot', 3, 2, 3], ['nightstand', 3, 4, 3], ['cot', 3, 5, 3],
      // 주방: 오른쪽 뒷벽의 조리대 줄과 가운데 조리 탁자
      ['pantry', 2, 0, 0], ['fridge', 4, 0, 0], ['kitchen', 5, 0, 0], ['kitchen', 7, 0, 0], ['coffee', 9, 0, 0], ['bakery', 11, 0, 0], ['cooler', 14, 0, 0],
      ['logcabinet', 5, 2, 0], ['logcabinet', 7, 2, 0], ['cookies', 5, 2, 3], ['teapot', 8, 2, 0], ['crate', 4, 2, 3], ['bottles', 9, 2, 3],
      // 식당: 식탁과 둥근 탁자
      ['rug', 4, 4, 0], ['diner', 5, 4, 3], ['rug', 7, 3, 0], ['teatable', 8, 4, 3], ['wicker', 7, 4, 3], ['wicker', 8, 3, 0], ['wicker', 9, 3, 0], ['wildflower', 8, 4, 3], ['teapot', 9, 5, 0], ['monstera', 10, 4, 3],
      // 씻는 곳: 샤워, 드럼통 욕조, 수건과 빨래
      ['shower', 12, 2, 0], ['drumbath', 12, 4, 3], ['towelrack', 14, 2, 3], ['laundry', 14, 4, 3], ['clothscreen', 11, 4, 3], ['bottles', 16, 1, 3], ['washtub', 16, 2, 0], ['tank', 16, 6, 3], ['crate', 16, 7, 3],
      // 거실: 소파, 텔레비전, 쿠션
      ['stove', 3, 7, 3], ['nightstand', 4, 7, 3], ['sofa', 5, 7, 0], ['tv', 8, 7, 0], ['redsofa', 3, 8, 3], ['rug', 4, 8, 0], ['rug', 7, 8, 0], ['cushions', 5, 9, 3], ['beanbags', 8, 9, 3],
      ['nightstand', 3, 11, 3], ['armchair', 5, 12, 3], ['rug', 4, 11, 0], ['plushpile', 7, 11, 3], ['bunting', 5, 14, 0], ['neon', 8, 14, 0],
      // 사물함과 겨울 난로, 트리
      ['vending', 0, 10, 3], ['locker', 0, 12, 3], ['locker', 0, 14, 3], ['chair', 2, 10, 3], ['ironstove', 2, 11, 3], ['planktree', 2, 13, 3], ['gifts', 4, 14, 3],
      // 전기 설비와 오락 기계
      ['battery', 11, 7, 0], ['battery', 13, 7, 0], ['generator', 11, 8, 3], ['server', 12, 8, 0], ['pcdesk', 13, 8, 0], ['bikegen', 13, 9, 3], ['arcade', 11, 11, 3], ['hammock', 13, 11, 3], ['claw', 11, 13, 0], ['monstera', 8, 16, 3], ['fieldradio', 9, 16, 3], ['binocular', 16, 12, 3],
      // 방어선: 바깥에 드러난 앞쪽 두 변(y=17, x=17)을 끊김 없이 두른다
      ['tower', 0, 16, 0], ['sandbag', 2, 17, 0], ['barricade', 4, 16, 0], ['fence', 8, 17, 0], ['wire', 10, 17, 0], ['sandbag', 12, 17, 0], ['fence', 14, 17, 0], ['tower', 16, 16, 3],
      ['fence', 17, 0, 3], ['sandbag', 17, 2, 3], ['wire', 17, 4, 3], ['fence', 17, 6, 3], ['barricade', 16, 8, 3], ['sandbag', 17, 12, 3], ['wire', 17, 14, 3],
      ['gunrack', 2, 16, 0], ['sandbag', 10, 16, 0], ['sandbag', 16, 4, 3], ['supplies', 14, 15, 3],
      ['bulbs', 1, -1, 0], ['map', 4, -1, 0], ['clock', 6, -1, 0], ['boarded', 7, -1, 0], ['bulbs', 9, -1, 0], ['boarded', 13, -1, 0], ['tapestry', 16, -1, 0], ['bulbs', -1, 1, 3], ['boarded', -1, 4, 3], ['bulbs', -1, 6, 3], ['boarded', -1, 10, 3], ['clock', -1, 12, 3], ['bulbs', -1, 14, 3],
    ] },
    { id: 'work', name: '작업 구역', wall: 'cement', floor: 'cement', doors: [{ rot: 3, pos: 15, to: 'living' }, { rot: 0, pos: 15, to: 'out' }], layout: [
      // 오른쪽 뒷벽: 공방
      ['tank', 0, 0, 3], ['partshelf', 1, 0, 0], ['workbench', 3, 0, 0], ['workbench', 5, 0, 0], ['locker', 7, 0, 0], ['battery', 9, 0, 0], ['battery', 11, 0, 0], ['generator', 13, 0, 0],
      // 왼쪽 뒷벽: 무기고
      ['tank', 0, 1, 3], ['partshelf', 0, 2, 3], ['radio', 0, 4, 3], ['gunrack', 0, 6, 3], ['crate', 0, 8, 3], ['stove', 0, 9, 3], ['supplies', 0, 10, 3], ['server', 0, 12, 0],
      // 발전 구역
      ['bikegen', 3, 3, 3], ['wind', 6, 3, 3], ['solar', 9, 3, 0],
      // 가운데 작업장
      ['solder', 6, 9, 0], ['barrow', 9, 7, 3], ['energybox', 8, 9, 3],
      // 작전실
      ['rug', 3, 11, 0], ['blackboard', 3, 10, 0], ['pcdesk', 2, 11, 3], ['officechair', 3, 12, 3], ['laptop', 5, 12, 3], ['podium', 2, 13, 3],
      // 정찰 캠프
      ['tent', 8, 11, 3], ['maptable', 12, 12, 0], ['fieldradio', 12, 14, 3], ['ammobox', 14, 13, 3], ['binocular', 16, 13, 3],
      // 체력 단련장
      ['punchbag', 3, 6, 0], ['tires', 6, 6, 3], ['gymmat', 5, 3, 3], ['dumbbells', 5, 8, 0],
      // 텃밭과 빗물
      ['rainbarrel', 13, 3, 3], ['purifier', 14, 9, 3], ['planter', 11, 6, 3], ['planter', 14, 6, 3], ['planter', 11, 9, 3], ['tank', 12, 5, 3],
      // 방어선: 앞쪽 두 변. 왼쪽 문 앞(0~1, 14~16)은 통로로 비운다
      ['sandbag', 0, 17, 0], ['tower', 2, 16, 0], ['barricade', 4, 16, 0], ['wire', 8, 17, 0], ['sandbag', 10, 17, 0], ['barricade', 12, 16, 0], ['tower', 16, 16, 3],
      ['sandbag', 17, 0, 3], ['fence', 17, 2, 3], ['wire', 17, 4, 3], ['fence', 17, 6, 3], ['barricade', 16, 8, 3], ['sandbag', 17, 12, 3], ['wire', 17, 14, 3],
      ['gunrack', 4, 15, 0], ['sandbag', 8, 16, 0], ['sandbag', 16, 4, 3],
      ['map', 1, -1, 0], ['map', 4, -1, 0], ['boarded', 7, -1, 0], ['bulbs', 9, -1, 0], ['clock', 13, -1, 0], ['boarded', -1, 2, 3], ['bulbs', -1, 4, 3], ['map', -1, 8, 3], ['boarded', -1, 11, 3],
    ] },
  ];
  const doorCell = (d) => (d.rot === 0 ? [d.pos, 0] : [0, d.pos]);
  const reserved = (zi, x, y) => ZONES[zi].doors.some((d) => { const [a, b] = doorCell(d); return a === x && b === y || (d.rot === 0 ? x === d.pos && y === -1 : x === -1 && y === d.pos); });
  const WALLS = { cream: '크림 페인트', cement: '콘크리트 벽', board: '보강 판자벽', plaster: '밝은 회벽', wood: '판자벽', mint: '민트 페인트', brick: '벽돌' };
  const FLOORS = { wood: '나무 마루', cement: '콘크리트 판', tile: '낡은 타일', oak: '헤링본 마루', plank: '낡은 널마루', lino: '체크 장판', concrete: '거친 콘크리트' };
  const DIRS = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // rot → 앞 방향

  const project = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z * ZP];
  const unproject = (sx, sy) => [(sx / HW + sy / HH) / 2, (sy / HH - sx / HW) / 2];

  function size(type, rot) {
    const c = CATALOG[type];
    return rot % 2 ? [c.d, c.w] : [c.w, c.d];
  }
  function rotPoint(x, y, w, d, rot) {
    switch (rot) {
      case 1: return [d - y, x];
      case 2: return [w - x, d - y];
      case 3: return [y, w - x];
      default: return [x, y];
    }
  }
  function rotBox(b, w, d, rot) {
    const p = rotPoint(b[0], b[1], w, d, rot), q = rotPoint(b[3], b[4], w, d, rot);
    return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), b[2], Math.max(p[0], q[0]), Math.max(p[1], q[1]), b[5]];
  }
  function cells(it) {
    const [w, d] = size(it.type, it.rot), out = [];
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push([it.x + i, it.y + j]);
    return out;
  }
  const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

  const key = (x, y) => (y + 1) * (N + 2) + x + 1;
  function fits(it) {
    const [w, d] = size(it.type, it.rot);
    if (!CATALOG[it.type].wall) return inside(it.x, it.y) && inside(it.x + w - 1, it.y + d - 1);
    return it.rot === 0 ? it.y === -1 && it.x >= 0 && it.x + w <= N : it.rot === 3 && it.x === -1 && it.y >= 0 && it.y + d <= N;
  }

  // 층: 0 가구, 1 러그(flat, 가구 아래에 깔린다), 2 작은 물건(top, 바닥이나 surface가 있는 탁자 위에 놓는다). 같은 층끼리만 겹침을 따진다.
  const layer = (type) => (CATALOG[type].flat ? 1 : CATALOG[type].top ? 2 : 0);
  function occupancy(items, exceptId, level = 0) {
    const m = new Map();
    for (const it of items) if (it.id !== exceptId && layer(it.type) === level) for (const [x, y] of cells(it)) m.set(key(x, y), it);
    return m;
  }
  function canPlace(items, it, zi = 0) {
    const level = layer(it.type), occ = occupancy(items, it.id, level), other = level === 1 ? null : occupancy(items, it.id, 2 - level); // 가구와 작은 물건은 탁자에서만 겹친다
    return fits(it) && cells(it).every(([x, y]) => { const k = key(x, y), o = other && other.get(k); return !occ.has(k) && (!o || CATALOG[(level ? o : it).type].surface) && (level === 1 || !reserved(zi, x, y)); });
  }
  // 주민이 지나갈 수 없는 칸: 가구와 바닥에 놓인 작은 물건
  function blockers(items) { const m = occupancy(items, null, 2); for (const [k, it] of occupancy(items)) m.set(k, it); return m; }
  // 작은 물건이 놓인 높이. 탁자를 치우면 바닥으로 내려온다
  function heightOf(items, it) { if (layer(it.type) !== 2) return 0; const o = occupancy(items).get(key(it.x, it.y)); return (o && CATALOG[o.type].surface) || 0; }
  function sceneBox(it, z = 0) { const [a, b] = size(it.type, it.rot); return [it.x, it.y, z, it.x + a, it.y + b, CATALOG[it.type].surface || 3 + z]; }
  // 탁자를 from에서 next로 옮길 때 위에 놓인 물건도 함께 옮긴다. 놓을 수 없으면 null, 되면 옮긴 물건 목록
  const ridersOf = (items, it) => { if (!CATALOG[it.type].surface) return []; const at = new Set(cells(it).map(([x, y]) => key(x, y))); return items.filter((q) => layer(q.type) === 2 && at.has(key(q.x, q.y))); };
  function carry(items, from, next, zi, riders = ridersOf(items, from)) {
    const all = items.filter((q) => q.id !== from.id && !riders.some((r) => r.id === q.id)), out = [];
    if (!canPlace(all, next, zi)) return null;
    all.push(next);
    for (const r of riders) { const m = { ...r, x: r.x + next.x - from.x, y: r.y + next.y - from.y }; if (!canPlace(all, m, zi)) return null; all.push(m); out.push(m); }
    return out;
  }
  // 제자리 회전이 막히면 한 칸 안에서 밀어 본다. 불가능하면 null.
  // 벽 소품은 돌리는 대신 맞은편 벽으로 옮긴다.
  function rotated(items, it, zi) {
    if (CATALOG[it.type].wall) return wallSpot(items, it, it.rot === 0 ? 3 : 0, Math.max(it.x, it.y), zi);
    const rot = CATALOG[it.type].mirror ? 3 - it.rot : (it.rot + 1) % 4; // 그림 가구는 좌우 반전 두 방향
    for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1]]) {
      const next = { ...it, rot, x: it.x + dx, y: it.y + dy };
      if (canPlace(items, next, zi)) return next;
    }
    return null;
  }
  const onWall = (it, rot, pos) => ({ ...it, rot, x: rot === 0 ? pos : -1, y: rot === 0 ? -1 : pos });
  function wallSpot(items, it, rot, pos, zi) {
    for (let k = 0; k < N; k++) for (const p of [pos - k, pos + k]) {
      const next = onWall(it, rot, p);
      if (canPlace(items, next, zi)) return next;
    }
    return null;
  }
  function findSpot(items, type, zi, near = [N / 2, N / 2]) {
    if (CATALOG[type].wall) return wallSpot(items, { id: -1, type }, 0, 4, zi) || wallSpot(items, { id: -1, type }, 3, 4, zi);
    let best = null, bd = Infinity;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const it = { id: -1, type, x, y, rot: 0 };
      const [w, d] = size(type, 0);
      const dist = Math.hypot(x + w / 2 - near[0], y + d / 2 - near[1]);
      if (dist < bd && canPlace(items, it, zi)) { best = it; bd = dist; }
    }
    return best;
  }

  // 화면 광선은 (1,1,k) 방향. 어느 축에서든 A가 끝난 뒤 B가 시작하면 A는 B를 가릴 수 없다.
  // 양방향 모두 성립하면 화면에서 겹치지 않는 쌍이므로 순서를 정하지 않는다.
  const E = 1e-6;
  function behind(a, b) { return a[3] <= b[0] + E || a[4] <= b[1] + E || a[5] <= b[2] + E; }
  function overlapX(a, b) { return a[0] - a[4] < b[3] - b[1] - E && b[0] - b[4] < a[3] - a[1] - E; }

  function depthSort(list, boxOf = (o) => o.box) {
    const n = list.length, B = list.map(boxOf);
    const key = B.map((b) => b[0] + b[3] + b[1] + b[4] + b[2] * 0.01);
    const out = Array.from({ length: n }, () => []), deg = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (!overlapX(B[i], B[j])) continue;
      const ij = behind(B[i], B[j]), ji = behind(B[j], B[i]);
      if (ij && !ji) { out[i].push(j); deg[j]++; }
      else if (ji && !ij) { out[j].push(i); deg[i]++; }
    }
    const res = [], done = new Array(n).fill(false);
    for (let k = 0; k < n; k++) {
      let pick = -1;
      for (let i = 0; i < n; i++) if (!done[i] && deg[i] <= 0 && (pick < 0 || key[i] < key[pick])) pick = i;
      if (pick < 0) for (let i = 0; i < n; i++) if (!done[i] && (pick < 0 || key[i] < key[pick])) pick = i;
      done[pick] = true;
      res.push(list[pick]);
      for (const j of out[pick]) deg[j]--;
    }
    return res;
  }

  // 너비 우선 탐색. 시작 칸에서 닿는 모든 칸의 이전 칸을 기록한다.
  function flood(blocked, sx, sy) {
    const prev = new Map([[sy * N + sx, -1]]), q = [[sx, sy]];
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const [dx, dy] of DIRS) {
        const a = x + dx, b = y + dy, k = b * N + a;
        if (!inside(a, b) || prev.has(k) || blocked(a, b)) continue;
        prev.set(k, y * N + x);
        q.push([a, b]);
      }
    }
    return { cells: q, has: (x, y) => inside(x, y) && prev.has(y * N + x), to(x, y) {
      let k = y * N + x;
      if (!inside(x, y) || !prev.has(k)) return null;
      const path = [];
      while (prev.get(k) !== -1) { path.unshift([k % N, Math.floor(k / N)]); k = prev.get(k); }
      return path;
    } };
  }

  // 그림 가구의 자리는 [x, y, z, 자세, 방향]이며 원래 방향 기준. 뒤집으면 x와 y, 방향 0과 3이 바뀐다.
  function seatsOf(it) {
    const c = CATALOG[it.type];
    return (c.seats || []).map(([x, y, z, pose = 'sit', dir], idx) => {
      const same = it.rot === c.native, [a, b] = c.mirror ? (same ? [x, y] : [y, x]) : rotPoint(x, y, c.w, c.d, it.rot);
      return { item: it, idx, x: it.x + a, y: it.y + b, z, pose, rot: c.mirror ? (same ? dir : 3 - dir) : it.rot };
    });
  }

  const RES = { food: '식량', water: '물', parts: '부품' };
  const MAX_STOCK = 20;

  const VERSION = 4; // 4: 생활 구역 기본 배치를 새로 짰다
  function defaultState() {
    let id = 0;
    return { v: VERSION, stock: { food: 8, water: 8, parts: 5 }, power: 70, zones: ZONES.map((z) => ({ id: z.id, wall: z.wall, floor: z.floor,
      items: z.layout.map(([type, x, y, rot]) => ({ id: ++id, type, x, y, rot })) })) };
  }
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // 10x10칸이던 버전(v2 이하)의 기본 배치. 손대지 않았으면 새 기본 배치로 바꾸고, 직접 꾸민 구역은 옮겨 온다.
  const OLD_N = 10, OLD_DEFAULTS = { living: [2671061024, 1932971398], work: [4027529082, 3475291255] };
  const V3_DEFAULTS = { work: [2532166240] }; // 18x18칸이 된 뒤의 지난 작업 구역 기본 배치
  function signature(z) { const t = z.items.map((i) => i && [i.type, i.x, i.y, i.rot].join()).sort().join('|'); let k = 5381; for (let i = 0; i < t.length; i++) k = (k * 33 + t.charCodeAt(i)) >>> 0; return k; }
  // 예전 방 안에 있던 가구만 받는다. 앞쪽 가장자리의 방어 가구는 새 가장자리로 밀어낸다.
  function widen(it) {
    const [w, d] = size(it.type, it.rot), edge = OLD_N - 1, wall = CATALOG[it.type].wall;
    if (wall ? Math.max(it.x, it.y) > edge : it.x < 0 || it.y < 0 || it.x > edge || it.y > edge) return false;
    if (CATALOG[it.type].group === 'guard' && !wall) { if (it.y === edge) it.y = N - d; if (it.x === edge) it.x = N - w; }
    return true;
  }

  // 저장 데이터가 깨졌거나 겹쳐 있어도 유효한 배치만 살린다. 나중에 생긴 구역은 기본 배치로 채운다.
  // 목록에서 사라진 가구는 버린다.
  // fresh: 4판 전의 저장이면 생활 구역은 꾸몄더라도 새 기본 배치로 바꾸고, 작업 구역은 손대지 않은 지난 기본 배치만 바꾼다(보관함에 일부러 넣어 둔 배치는 그대로 둔다)
  function sanitize(s, fresh = false) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.zones)) return null;
    const out = defaultState(), old = ![3, 4].includes(s.v), renew = fresh && s.v !== VERSION;
    let id = 0;
    for (const k of Object.keys(RES)) { const v = s.stock && s.stock[k]; if (Number.isFinite(v)) out.stock[k] = Math.max(0, Math.min(MAX_STOCK, Math.round(v))); }
    if (Number.isFinite(s.power)) out.power = Math.max(0, Math.min(100, s.power));
    out.zones = out.zones.map((base, zi) => {
      const z = s.zones.find((q) => q && q.id === base.id && Array.isArray(q.items));
      if (!z || (old && OLD_DEFAULTS[base.id].includes(signature(z)))) return { ...base, items: base.items.map((it) => ({ ...it, id: ++id })) };
      const r = { id: base.id, wall: has(WALLS, z.wall) ? z.wall : base.wall, floor: has(FLOORS, z.floor) ? z.floor : base.floor, items: [] };
      if (renew && (base.id === 'living' || !old && V3_DEFAULTS.work.includes(signature(z)))) return { ...r, items: base.items.map((it) => ({ ...it, id: ++id })) };
      const homeless = [];
      for (const q of z.items) {
        if (!q || !has(CATALOG, q.type) || ![q.x, q.y, q.rot].every(Number.isInteger) || q.rot < 0 || q.rot > 3) continue;
        const it = { id: ++id, type: q.type, x: q.x, y: q.y, rot: q.rot }, def = CATALOG[q.type];
        if (def.mirror && (it.rot === 1 || it.rot === 2)) it.rot = it.rot === 2 ? 0 : 3; // 네 방향이던 가구를 같은 칸 모양의 두 방향으로
        if (old && !widen(it)) continue;
        if (canPlace(r.items, it, zi)) r.items.push(it); else if (old) homeless.push(it);
      }
      // 커진 그림과 겹치게 된 가구는 가까운 빈자리로 옮긴다
      for (const it of homeless) { const spot = findSpot(r.items, it.type, zi, [it.x, it.y]); if (spot) r.items.push({ ...spot, id: it.id }); }
      return r;
    });
    id = 0; out.zones.forEach((z) => z.items.forEach((it) => { it.id = ++id; }));
    return out;
  }

  const SLOT_COUNT = 6;
  class Store {
    // storage: { get(key) → 문자열|null, set(key, 문자열) }. 구현은 platform.js에 있다.
    constructor(storage) { this.s = storage; }
    read(k) { try { return JSON.parse(this.s.get(k)); } catch { return null; } }
    write(k, v) { try { this.s.set(k, JSON.stringify(v)); return true; } catch { return false; } }
    loadCurrent() {
      const raw = this.read('iso-cafe.current'), s = sanitize(raw, true);
      if (s && raw.v !== VERSION) this.write('iso-cafe.before-v4', raw); // 바꾸기 전 배치의 원본. 화면에는 나오지 않는다
      return s;
    }
    saveCurrent(state) { return this.write('iso-cafe.current', state); }
    slots() {
      const raw = this.read('iso-cafe.slots');
      return Array.from({ length: SLOT_COUNT }, (_, i) => {
        const r = Array.isArray(raw) ? raw[i] : null, state = r && sanitize(r.state);
        if (!state) return null;
        const thumb = typeof r.thumb === 'string' && r.thumb.startsWith('data:image/') ? r.thumb : '';
        return { state, thumb, at: Number(r.at) || 0 };
      });
    }
    setSlot(i, rec) { const a = this.slots(); a[i] = rec; return this.write('iso-cafe.slots', a); }
  }

  root.Core = { N, HW, HH, ZP, WALL, CATALOG, SETS, register, ZONES, doorCell, reserved, WALLS, FLOORS, RES, MAX_STOCK, DIRS, SLOT_COUNT, project, unproject,
    size, rotPoint, rotBox, cells, inside, key, onWall, layer, occupancy, blockers, heightOf, sceneBox, ridersOf, carry, canPlace, rotated, findSpot, depthSort, flood, seatsOf, defaultState, sanitize, Store };
})(globalThis);

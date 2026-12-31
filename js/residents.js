// 함께 사는 주민 세 명의 하루: 맡은 일, 식사, 휴식, 구역 이동, 바깥에서 자원 구해 오기.
(function (root) {
  'use strict';
  const C = root.Core, { N, DIRS, CATALOG, ZONES } = C;

  // 역할은 좋아하는 일에 가중치를 줄 뿐, 서로의 일도 돕는다.
  // art.js의 LOOKS와 순서가 같다.
  const PEOPLE = [
    { name: '점장', role: '요리와 살림', likes: { kitchen: 5, crate: 2, fridge: 2, shower: 2, armory: 2, barricade: 2 }, zone: 0, cell: [6, 5], tap: ['다들 밥은 먹었어?', '문단속은 했지?', '오늘도 잘 버텼다'] },
    { name: '라임', role: '텃밭', likes: { planter: 6, tank: 3, sandbag: 1.5, bookshelf: 2 }, zone: 0, cell: [3, 5], tap: ['으응, 왔어?', '토마토 하나 줄까', '천천히 해도 돼'] },
    { name: '보리', role: '경비', likes: { tower: 6, lookout: 3, gunrack: 3, workbench: 2, wire: 2 }, zone: 1, cell: [6, 6], tap: ['이상 없어', '…방심은 금물', '뒤는 내가 볼게'] },
  ];
  const EAT = ['잘 먹겠습니다', '따뜻해', '반 나눠 줄게', '맛있다!', '♥'];
  const REST = ['♪', '밖이 조용하네', '쉬어 가자', '별이 떨어진다'];
  const LIE = ['쿨쿨…', 'z z z', '음냐, 딸기…'];
  const WATCH = ['이상 없음', '저쪽에서 끄응 소리가…', '아무도 못 지나가', '바람 소리였네', '교대는 언제지'];
  const FOUND = { food: '통조림 찾았다!', water: '깨끗한 물이야', parts: '쓸 만한 부품이야' };

  class Residents {
    constructor(rng = Math.random, stock = { food: 8, water: 8, parts: 5 }) {
      this.rng = rng;
      this.stock = stock;
      this.onStock = () => {};
      this.zones = ZONES.map(() => ({ items: [], occ: new Map() }));
      this.list = PEOPLE.map((p, id) => ({ ...p, id, x: p.cell[0] + 0.5, y: p.cell[1] + 0.5, z: 0, dir: 3, mode: 'idle', t: 0.6 + id,
        path: [], task: null, at: null, seat: null, emote: null, act: null, carry: null, doing: '둘러보기', phase: id * 1.7, wait: 0, tired: 0, hungry: false }));
    }
    pick(a) { return a[Math.floor(this.rng() * a.length)]; }
    say(g, text, t = 2.6) { g.emote = { text, t, age: 0 }; }
    solid(zi, x, y) { return this.zones[zi].occ.has(C.key(x, y)); }
    visible(g) { return g.mode !== 'out' && g.mode !== 'hidden'; }
    taken(g, zi, x, y) { return this.list.some((o) => o !== g && o.zone === zi && this.visible(o) && o.mode !== 'sit' && o.cell[0] === x && o.cell[1] === y); }
    seatTaken(g, id, idx) {
      return this.list.some((o) => o !== g && ((o.seat && o.seat.item.id === id && o.seat.idx === idx) || (o.task && o.task.kind === 'seat' && o.task.id === id && o.task.idx === idx)));
    }
    find(id) { for (let zi = 0; zi < this.zones.length; zi++) { const it = this.zones[zi].items.find((i) => i.id === id); if (it) return { it, zi }; } return null; }
    change(delta, g) {
      const text = [];
      for (const [k, v] of Object.entries(delta)) {
        const next = Math.max(0, Math.min(C.MAX_STOCK, this.stock[k] + v));
        if (next !== this.stock[k]) { text.push(`${C.RES[k]} ${v > 0 ? '+' : '−'}${Math.abs(next - this.stock[k])}`); this.stock[k] = next; }
      }
      if (text.length) { this.onStock(); if (g) this.say(g, text.join(', '), 2.4); }
    }

    // 배치가 바뀔 때마다 구역별로 호출. 가구에 깔린 주민은 가까운 빈칸으로 비켜난다.
    setLayout(zi, items, added) {
      this.zones[zi] = { items, occ: C.occupancy(items) };
      for (const g of this.list) {
        if (g.task && g.task.id != null && !this.find(g.task.id)) { g.task = null; if (g.mode === 'walk' && g.zone !== zi) { g.path = g.path.slice(0, 1); } }
        if (g.zone !== zi || g.mode === 'out') continue;
        if (g.seat) {
          const it = items.find((i) => i.id === g.seat.item.id), s = it && C.seatsOf(it)[g.seat.idx];
          if (s && s.x === g.seat.x && s.y === g.seat.y && s.rot === g.seat.rot) { g.seat = s; continue; }
          g.seat = null; this.evict(g);
        } else if (g.mode === 'hidden' || this.solid(zi, ...g.cell) || (g.mode !== 'hop' && this.solid(zi, Math.floor(g.x), Math.floor(g.y)))) this.evict(g);
        else if (g.mode === 'walk' && (!g.task || g.path.some(([x, y]) => this.solid(zi, x, y)))) {
          const p = g.path[0]; // 넘어가던 칸까지만 가고 다시 생각한다
          g.path = p && !this.solid(zi, ...p) ? [p] : [g.cell]; g.task = null;
        }
      }
      if (added && !CATALOG[added.type].wall) {
        const g = this.list.filter((o) => o.zone === zi && !o.carry && (o.mode === 'idle' || o.mode === 'walk'))
          .sort((a, b) => Math.hypot(a.x - added.x, a.y - added.y) - Math.hypot(b.x - added.x, b.y - added.y))[0];
        if (g) { this.say(g, '새 가구다!', 1.6); g.want = added.id; if (g.mode === 'idle') g.t = 0.8; }
      }
    }
    evict(g) {
      let c = null, bd = Infinity;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const d = Math.hypot(x + 0.5 - g.x, y + 0.5 - g.y);
        if (d < bd && !this.solid(g.zone, x, y) && !this.taken(g, g.zone, x, y)) { bd = d; c = [x, y]; }
      }
      g.task = null; g.path = []; g.act = null;
      if (!c) { g.mode = 'hidden'; return; }
      if (g.mode === 'hidden') return this.appear(g, g.zone, c);
      this.say(g, '앗', 1.2);
      this.hop(g, c[0] + 0.5, c[1] + 0.5, 0, c, null);
    }
    appear(g, zi, cell) { g.zone = zi; g.cell = cell; g.x = cell[0] + 0.5; g.y = cell[1] + 0.5; g.z = 0; g.mode = 'idle'; g.t = 0.3; g.path = []; }
    hop(g, x, y, z, cell, seat) {
      g.mode = 'hop'; g.act = null; g.hopFrom = [g.x, g.y, g.z]; g.hopTo = [x, y, z]; g.k = 0;
      g.fromSeat = g.seat; g.seat = seat; g.cell = cell;
      if (seat) g.dir = seat.rot;
    }
    accessCells(zi, s) {
      const cx = Math.floor(s.x), cy = Math.floor(s.y);
      // 등받이 쪽(rot+2)으로는 드나들지 않는다. 감시대는 어느 쪽으로든 오른다.
      return (s.pose === 'guard' ? [0, 1, 2, 3] : [0, 1, 3]).map((k) => DIRS[(s.rot + k) % 4]).map(([dx, dy]) => [cx + dx, cy + dy]).filter(([x, y]) => C.inside(x, y) && !this.solid(zi, x, y));
    }

    // 다른 구역이면 그쪽으로 이어지는 첫 문을 찾는다. 구역이 늘어도 그대로 쓴다.
    doorToward(from, to) {
      const seen = new Set([from]), q = [[from, null]];
      for (const [zi, first] of q) for (const d of ZONES[zi].doors) {
        if (d.to === to) return first || d;
        const next = ZONES.findIndex((z) => z.id === d.to);
        if (next >= 0 && !seen.has(next)) { seen.add(next); q.push([next, first || d]); }
      }
      return null;
    }
    // 길이 있으면 출발하고 true
    go(g, task) {
      const zi = g.zone, map = C.flood((x, y) => this.solid(zi, x, y) || this.taken(g, zi, x, y), ...g.cell);
      let at = null;
      if (task.zone !== zi) {
        const door = this.doorToward(zi, task.zone === 'out' ? 'out' : ZONES[task.zone].id);
        const c = door && C.doorCell(door);
        if (c && map.has(...c)) at = { kind: 'door', door, cell: c };
      } else if (task.kind === 'seat') {
        const { it } = this.find(task.id), a = this.accessCells(zi, C.seatsOf(it)[task.idx]).filter((c) => map.has(...c));
        if (a.length && !this.seatTaken(g, task.id, task.idx)) at = { kind: 'seat', cell: this.pick(a) };
      } else if (task.kind === 'stroll') at = { kind: 'stroll', cell: this.pick(map.cells) };
      else {
        const { it } = this.find(task.id), near = [];
        for (const [x, y] of C.cells(it)) DIRS.forEach(([dx, dy], d) => { if (map.has(x + dx, y + dy)) near.push({ kind: 'visit', cell: [x + dx, y + dy], face: (d + 2) % 4, front: d === it.rot }); });
        const front = near.filter((n) => n.front);
        if (near.length) at = this.pick(front.length ? front : near);
      }
      if (!at) return false;
      g.task = task; g.at = at; g.path = map.to(...at.cell); g.mode = 'walk'; g.wait = 0; g.act = null; g.doing = task.doing;
      return true;
    }
    tasks(g) {
      const seats = [], jobs = [];
      this.zones.forEach((z, zone) => z.items.forEach((it) => {
        const def = CATALOG[it.type], here = zone === g.zone ? 1 : 0.45;
        if (def.wall) return;
        C.seatsOf(it).forEach((s) => { if (this.seatTaken(g, it.id, s.idx)) return; if (s.pose === 'guard') jobs.push({ kind: 'seat', zone, id: it.id, idx: s.idx, w: here * (g.likes[it.type] || 0.7), doing: '경비 서기' }); else seats.push({ kind: 'seat', zone, id: it.id, idx: s.idx, w: here * (g.hungry && this.tableAhead(zone, s) ? 30 : 1), doing: g.hungry ? '식사' : '휴식' }); });
        const short = def.job && Object.entries(def.job.cost || {}).some(([k, v]) => this.stock[k] < v);
        if (!short && !(def.seats && def.seats[0][3] === 'guard')) jobs.push({ kind: 'visit', zone, id: it.id, w: here * (g.likes[it.type] || (def.job ? 1 : 0.4)), doing: def.job ? def.job.name : '둘러보기' });
      }));
      return { seats, jobs };
    }
    // 가중치 순서로 뽑아 갈 수 있는 첫 일을 고른다
    tryAll(g, list, tries = 6) {
      const pool = list.slice();
      while (pool.length && tries--) {
        let r = this.rng() * pool.reduce((a, t) => a + t.w, 0), i = 0;
        while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
        if (this.go(g, pool.splice(i, 1)[0])) return true;
      }
      return false;
    }
    decide(g) {
      g.act = null; g.task = null;
      if (g.carry) {
        const spots = [];
        this.zones.forEach((z, zone) => z.items.forEach((it) => { if (CATALOG[it.type].stores === g.carry.res) spots.push({ kind: 'store', zone, id: it.id, w: 1, doing: '짐 나르기' }); }));
        if (this.tryAll(g, spots, 4)) return;
        return this.unload(g); // 둘 곳이 없으면 그 자리에 내려놓는다
      }
      const want = g.want && this.find(g.want); g.want = null;
      if (want && this.go(g, { kind: 'visit', zone: want.zi, id: want.it.id, doing: '구경' })) return;
      const { seats, jobs } = this.tasks(g), low = Math.min(...Object.values(this.stock)) < 6;
      const away = this.list.some((o) => o !== g && (o.mode === 'out' || (o.task && o.task.zone === 'out')));
      if (!g.hungry && !away && this.rng() < (low ? 0.4 : 0.12) && this.go(g, { kind: 'out', zone: 'out', doing: '밖에 나갈 채비' })) return;
      if ((g.hungry || g.tired >= 3 || this.rng() < 0.28) && this.tryAll(g, seats)) return;
      if (this.tryAll(g, jobs)) return;
      this.go(g, { kind: 'stroll', zone: g.zone, doing: '산책' });
    }
    unload(g) { const { res, n } = g.carry; g.carry = null; this.change({ [res]: n }, g); g.mode = 'idle'; g.t = 2.2; g.tired++; }

    arrive(g) {
      const { task, at } = g;
      g.mode = 'idle'; g.t = 0.6 + this.rng();
      if (!task) return;
      if (at.kind === 'door') {
        if (at.door.to === 'out') {
          g.mode = 'out'; g.t = 12 + this.rng() * 10; g.task = null; g.doing = '바깥에서 자원 찾기'; g.exit = { zone: g.zone, cell: at.cell }; g.emote = null;
          return;
        }
        const zi = ZONES.findIndex((z) => z.id === at.door.to), back = ZONES[zi].doors.find((d) => d.to === ZONES[g.zone].id), c = C.doorCell(back);
        if (this.taken(g, zi, ...c)) { g.t = 0.8; g.retry = task; return; }
        this.appear(g, zi, c); g.dir = back.rot;
        g.t = 0.15; g.retry = task;
        return;
      }
      const f = task.id != null && this.find(task.id);
      g.task = null;
      if (!f) return;
      if (task.kind === 'seat') {
        const s = C.seatsOf(f.it)[task.idx];
        if (!this.seatTaken(g, task.id, task.idx)) this.hop(g, s.x, s.y, s.z, g.cell, s);
        return;
      }
      g.dir = at.face;
      if (task.kind === 'store') return this.unload(g);
      const def = CATALOG[f.it.type], job = def.job;
      this.say(g, this.pick(def.lines));
      g.act = job ? job.act : null; g.t = 3.4 + this.rng() * 1.6; g.tired++;
      if (job && (job.cost || job.gain || job.meal)) g.finish = { job, id: task.id };
    }
    tableAhead(zi, s) {
      const [dx, dy] = DIRS[s.rot], it = this.zones[zi].occ.get(C.key(Math.floor(s.x) + dx, Math.floor(s.y) + dy));
      return !!it && !!CATALOG[it.type].table;
    }
    poke(g) { this.say(g, this.pick(g.tap), 2.2); g.joy = 0.6; }

    update(dt) {
      for (const g of this.list) {
        if (g.emote) { g.emote.age += dt; if (g.emote.age > g.emote.t) g.emote = null; }
        if (g.joy > 0) g.joy -= dt;
        if (g.mode === 'hidden') continue;
        g.phase += dt;
        if (g.mode === 'out') this.outside(g, dt);
        else if (g.mode === 'idle') this.idle(g, dt);
        else if (g.mode === 'walk') this.walk(g, dt);
        else if (g.mode === 'hop') this.hopping(g, dt);
        else if (g.mode === 'sit') this.sitting(g, dt);
      }
    }
    idle(g, dt) {
      if ((g.t -= dt) > 0) return;
      if (g.finish) {
        const { job, id } = g.finish; g.finish = null;
        const cost = job.cost || {}, ok = this.find(id) && Object.entries(cost).every(([k, v]) => this.stock[k] >= v);
        if (ok) {
          const d = { ...(job.gain || {}) }; for (const [k, v] of Object.entries(cost)) d[k] = (d[k] || 0) - v;
          this.change(d, g);
          if (job.meal) { this.say(g, '밥 다 됐어!'); this.list.forEach((o) => { o.hungry = true; }); }
          g.act = null; g.t = 1.6; return;
        }
      }
      const r = g.retry; g.retry = null;
      if (r && (r.zone === 'out' || r.id == null || this.find(r.id)) && this.go(g, r)) return;
      this.decide(g);
    }
    outside(g, dt) {
      if ((g.t -= dt) > 0) return;
      const { zone, cell } = g.exit;
      if (this.taken(g, zone, ...cell)) return;
      const need = Object.keys(this.stock).sort((a, b) => this.stock[a] - this.stock[b]);
      const res = this.rng() < 0.7 ? need[0] : this.pick(need);
      this.appear(g, zone, cell); g.dir = 0; g.t = 1.1;
      g.carry = { res, n: 3 + Math.floor(this.rng() * 3) }; g.doing = '짐 나르기';
      this.say(g, FOUND[res]);
    }
    hopping(g, dt) {
      g.k = Math.min(1, g.k + dt / 0.38);
      const a = g.hopFrom, b = g.hopTo, k = g.k;
      g.x = a[0] + (b[0] - a[0]) * k; g.y = a[1] + (b[1] - a[1]) * k; g.z = a[2] + (b[2] - a[2]) * k + Math.sin(k * Math.PI) * 0.45;
      if (k < 1) return;
      g.z = b[2]; g.fromSeat = null;
      if (!g.seat) { g.mode = 'idle'; g.t = 0.5 + this.rng(); return; }
      g.mode = 'sit'; g.t = 9 + this.rng() * 7; g.talk = 1.2; g.tired = 0;
      g.act = g.seat.pose === 'guard' ? 'guard' : null;
      g.doing = g.act ? '경비 서기' : g.seat.pose === 'lie' ? '낮잠' : g.hungry && this.tableAhead(g.zone, g.seat) ? '식사' : '휴식';
      if (g.doing === '식사') g.hungry = false;
    }
    sitting(g, dt) {
      g.t -= dt;
      if ((g.talk -= dt) <= 0) { this.say(g, this.pick(g.seat.pose === 'guard' ? WATCH : g.seat.pose === 'lie' ? LIE : this.tableAhead(g.zone, g.seat) ? EAT : REST)); g.talk = 4 + this.rng() * 3; }
      if (g.t > 0) return;
      const out = this.accessCells(g.zone, g.seat).filter(([x, y]) => !this.taken(g, g.zone, x, y));
      if (!out.length) { g.t = 2; return; }
      const c = this.pick(out);
      this.hop(g, c[0] + 0.5, c[1] + 0.5, 0, c, null);
    }
    walk(g, dt) {
      const next = g.path[0];
      if (!next) return this.arrive(g);
      const [nx, ny] = next;
      if ((nx !== g.cell[0] || ny !== g.cell[1]) && this.taken(g, g.zone, nx, ny)) {
        if ((g.wait += dt) > 0.7) { g.retry = g.task; g.task = null; g.path = []; g.mode = 'idle'; g.t = 0.2 + this.rng() * 0.8; }
        return;
      }
      g.wait = 0;
      g.cell = next; // 들어서는 순간 칸을 예약한다
      const dx = nx + 0.5 - g.x, dy = ny + 0.5 - g.y, d = Math.hypot(dx, dy), step = 1.5 * dt;
      if (d > 0.01) g.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 0 : 2);
      if (d <= step) { g.x = nx + 0.5; g.y = ny + 0.5; g.path.shift(); if (!g.path.length) this.arrive(g); }
      else { g.x += dx / d * step; g.y += dy / d * step; }
    }
    // 점프 중에는 의자에 가까운 절반 동안 의자와 한 몸으로 정렬한다.
    seatForDraw(g) {
      if (g.mode === 'sit') return g.seat;
      if (g.mode === 'hop') return g.seat && g.k >= 0.5 ? g.seat : g.fromSeat && g.k < 0.5 ? g.fromSeat : null;
      return null;
    }
  }
  root.Residents = Residents;
})(globalThis);

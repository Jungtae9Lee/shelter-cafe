// 셸터의 전기. 발전기가 만들고, 축전지가 모으고, 전자기기가 쓴다. 두 구역의 전선은 이어져 있다.
(function (root) {
  'use strict';
  const { CATALOG } = root.Core;
  class Power {
    constructor(folk, percent = 70) { this.folk = folk; this.time = 0; this.on = true; this.percent = percent; this.make = this.use = 0; this.count(); this.charge = this.cap * percent / 100; folk.lowPower = () => this.uses > 0 && this.percent < 45; }
    // 배치가 바뀌면 다시 센다. 저장된 양은 용량이 줄면 넘치는 만큼 사라진다.
    count() {
      let make = 0, gust = 0, use = 0, cap = 20;
      for (const z of this.folk.zones) for (const it of z.items) { const d = CATALOG[it.type]; if (d.gust) gust += d.make; else make += d.make || 0; use += d.use || 0; cap += d.store || 0; }
      Object.assign(this, { steady: make, gusty: gust, uses: use, cap }); if (this.charge > cap) this.charge = cap;
    }
    update(dt) {
      this.time += dt;
      const pedal = this.folk.list.reduce((a, g) => a + (g.mode === 'sit' && g.seat.pose === 'pedal' ? CATALOG[g.seat.item.type].pedal : 0), 0);
      this.make = this.steady + this.gusty * (1 + Math.sin(this.time * 0.13) * 0.8) + pedal; this.pedal = pedal > 0;
      this.use = this.on ? this.uses : 0;
      this.charge = Math.max(0, Math.min(this.cap, this.charge + (this.make - this.use) * dt));
      this.percent = this.charge / this.cap * 100;
      // 바닥나면 꺼지고, 조금 모여야 다시 켜져서 깜빡거리지 않는다
      if (this.on ? this.charge <= 0 && this.make < this.uses : this.percent > 8) this.on = !this.on;
    }
  }
  root.Power = Power;
})(globalThis);

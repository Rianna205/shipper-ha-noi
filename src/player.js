// Vật lý xe máy của người chơi: ga, phanh, bám đường, trượt đuôi, va chạm.
import { P, SIZE, clamp, lerp, lightAt, N } from './config.js';

const RADIUS = 0.6, WALL = 21.4;   // WALL: nửa cạnh phần nhà không đi vào được

export class Player {
  constructor(events) { this.on = events; this.reset(); }
  reset() { Object.assign(this, { x: 2 * P + 5, z: 1.32 * P, h: Math.PI, vx: 0, vz: 0, steer: 0, lean: 0, spin: 0, stun: 0, boost: 0.5, boosting: false, drift: 0, wasIn: true, crashCool: 0 }); }
  get speed() { return this.vx * Math.sin(this.h) + this.vz * Math.cos(this.h); }

  update(dt, input, wet, cars, time) {
    const px = this.x, pz = this.z;
    this.stun = Math.max(0, this.stun - dt); this.crashCool = Math.max(0, this.crashCool - dt);
    const gas = this.stun ? 0 : input.gas, brake = this.stun ? 0 : input.brake;
    this.steer = lerp(this.steer, input.steer, 1 - Math.exp(-dt * 9));
    let v = this.speed, side = this.vx * Math.cos(this.h) - this.vz * Math.sin(this.h);

    this.boosting = !!(input.boost && this.boost > 0.02 && gas && v > 2);
    if (this.boosting) this.boost = Math.max(0, this.boost - dt * 0.3);
    const top = this.boosting ? 30 : 21;
    if (gas) v += (this.boosting ? 22 : 12) * Math.max(-0.4, 1 - v / top) * dt;
    if (brake) v = v > 0.3 ? Math.max(0, v - 26 * dt) : Math.max(-4, v - 7 * dt);
    if (!gas && !brake) v *= Math.exp(-0.55 * dt);
    if (input.drift) v *= Math.exp(-0.5 * dt);

    const turn = this.steer * 2.5 * clamp(v / 6, -1, 1) / (1 + Math.abs(v) / 30) * (input.drift ? 1.45 : 1);
    this.vx = Math.sin(this.h) * v + Math.cos(this.h) * side; this.vz = Math.cos(this.h) * v - Math.sin(this.h) * side;
    this.h += turn * dt;                                              // đổi hướng xe, vận tốc cũ vẫn giữ đà
    v = this.speed; side = this.vx * Math.cos(this.h) - this.vz * Math.sin(this.h);
    side *= Math.exp(-(input.drift ? 1.7 : wet ? 4.5 : 9) * dt);      // lốp bám đường kéo xe hết trượt ngang
    this.vx = Math.sin(this.h) * v + Math.cos(this.h) * side; this.vz = Math.cos(this.h) * v - Math.sin(this.h) * side;
    this.drift = Math.abs(side);
    if (this.drift > 3 && v > 8) this.boost = Math.min(1, this.boost + dt * 0.12);

    this.x += this.vx * dt; this.z += this.vz * dt; this.spin += v * dt / 0.31;
    this.lean = lerp(this.lean, clamp(-turn * v * 0.028, -0.62, 0.62), 1 - Math.exp(-dt * 8));

    this.hitWalls(); this.hitCars(cars); this.checkRedLight(px, pz, time);
  }

  // Đẩy xe ra khỏi vật cản theo pháp tuyến (nx, nz)
  bounce(nx, nz, depth, bodyVx = 0, bodyVz = 0) {
    this.x += nx * depth; this.z += nz * depth;
    const into = -((this.vx - bodyVx) * nx + (this.vz - bodyVz) * nz); if (into <= 0) return 0;
    this.vx += nx * into * 1.25; this.vz += nz * into * 1.25;
    return into;
  }
  hitWalls() {
    let hit = 0;
    const lx = this.x - (Math.floor(this.x / P) + 0.5) * P, lz = this.z - (Math.floor(this.z / P) + 0.5) * P, L = WALL + RADIUS;
    if (Math.abs(lx) < L && Math.abs(lz) < L) {
      const ox = L - Math.abs(lx), oz = L - Math.abs(lz);
      hit = ox < oz ? this.bounce(Math.sign(lx) || 1, 0, ox) : this.bounce(0, Math.sign(lz) || 1, oz);
    }
    const lo = -8.6 + RADIUS, hi = SIZE + 8.6 - RADIUS;
    if (this.x < lo) hit = Math.max(hit, this.bounce(1, 0, lo - this.x)); if (this.x > hi) hit = Math.max(hit, this.bounce(-1, 0, this.x - hi));
    if (this.z < lo) hit = Math.max(hit, this.bounce(0, 1, lo - this.z)); if (this.z > hi) hit = Math.max(hit, this.bounce(0, -1, this.z - hi));
    if (hit > 8) this.crash(hit); else if (hit > 2.5) this.on.scrape(hit);
  }
  hitCars(cars) {
    for (const c of cars) {
      const dx = this.x - c.x, dz = this.z - c.z; if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
      const s = Math.sin(c.h), k = Math.cos(c.h), lx = dx * k - dz * s, lz = dx * s + dz * k, [w, l] = c.half;   // sang hệ toạ độ của xe kia
      const ox = w + RADIUS - Math.abs(lx), oz = l + RADIUS - Math.abs(lz);
      if (ox > 0 && oz > 0) {
        const n = ox < oz ? [Math.sign(lx) || 1, 0] : [0, Math.sign(lz) || 1];
        const hit = this.bounce(n[0] * k + n[1] * s, -n[0] * s + n[1] * k, Math.min(ox, oz), s * c.v, k * c.v);
        c.near = 3; if (hit > 2) { c.stun = 1.2; c.v = 0; }
        if (hit > 7) this.crash(hit); else if (hit > 2) this.on.scrape(hit);
      } else if (!c.near && this.speed > 12 && ox > -1.1 && oz > 0) { c.near = 4; this.boost = Math.min(1, this.boost + 0.16); this.on.nearMiss(); }
    }
  }
  crash(force) {
    if (this.crashCool) return;
    this.crashCool = 0.8; this.stun = 0.55; this.vx *= 0.35; this.vz *= 0.35; this.on.crash(force);
  }
  checkRedLight(px, pz, time) {
    const i = Math.round(this.x / P), j = Math.round(this.z / P), dx = Math.abs(this.x - i * P), dz = Math.abs(this.z - j * P), isIn = dx < 7.5 && dz < 7.5;
    if (isIn && !this.wasIn && Math.hypot(this.vx, this.vz) > 3 && i >= 0 && j >= 0 && i <= N && j <= N) {
      const axis = Math.abs(px - i * P) >= 7.5 ? 'x' : 'z';
      if (lightAt(i, j, axis, time) === 'red') this.on.redLight();
    }
    this.wasIn = isIn;
  }
}

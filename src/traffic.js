// Xe cộ tự lái: đi bên phải, giữ khoảng cách, dừng đèn đỏ, rẽ ngẫu nhiên ở ngã tư.
import * as THREE from 'three';
import { N, P, DIRS, rightOf, clamp, rand, pick, lightAt } from './config.js';
import { models } from './vehicles.js';

const EDGE = 9;   // khoảng cách từ tâm ngã tư tới chỗ bắt đầu rẽ
const inside = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;

export class Traffic {
  constructor(scene, count) {
    this.cars = []; this.meshes = {};
    const plan = { car: 0.22, taxi: 0.1, bus: 0.05, moto: 0.63 };
    for (const type in plan) {
      const n = Math.max(1, Math.round(count * plan[type])), M = models[type];
      const body = new THREE.InstancedMesh(M.body(), new THREE.MeshLambertMaterial({ vertexColors: true }), n);
      const lights = new THREE.InstancedMesh(M.lights(), new THREE.MeshBasicMaterial({ vertexColors: true }), n);
      lights.instanceMatrix = body.instanceMatrix; body.frustumCulled = lights.frustumCulled = false;
      scene.add(body, lights); this.meshes[type] = body;
      for (let k = 0; k < n; k++) { body.setColorAt(k, new THREE.Color(pick(M.colors))); this.cars.push(this.spawn(type, k)); }
    }
  }
  spawn(type, index) {
    for (let tries = 0; ; tries++) {
      const i = Math.floor(rand(0, N + 1)), j = Math.floor(rand(0, N + 1)), d = Math.floor(rand(0, 4));
      if (!inside(i + DIRS[d][0], j + DIRS[d][1])) continue;
      const off = type === 'moto' ? rand(4.3, 5.7) : 2.4;
      const c = { type, index, half: models[type].half, i, j, d, off, s: rand(EDGE + 6, P - 14), v: 5, cruise: type === 'moto' ? rand(8, 11.5) : type === 'bus' ? 7 : rand(8, 10), turn: null, stun: 0, near: 0, lean: 0, wait: 0, push: 0 };
      this.place(c);
      if (tries < 60 && this.cars.some(o => o.index + o.type !== index + type && Math.hypot(o.x - c.x, o.z - c.z) < 8)) continue;
      return c;
    }
  }
  place(c) {
    if (c.turn) {
      const { a, b, m } = c.turn, t = c.turn.t, u = 1 - t;
      c.x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0]; c.z = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
      c.h = Math.atan2(u * (m[0] - a[0]) + t * (b[0] - m[0]), u * (m[1] - a[1]) + t * (b[1] - m[1]));
    } else {
      const [dx, dz] = DIRS[c.d], [rx, rz] = rightOf(DIRS[c.d]);
      c.x = c.i * P + dx * c.s + rx * c.off; c.z = c.j * P + dz * c.s + rz * c.off; c.h = Math.atan2(dx, dz);
    }
  }
  startTurn(c) {
    const [dx, dz] = DIRS[c.d], i = c.i + dx, j = c.j + dz;
    const options = [c.d, c.d, (c.d + 1) % 4, (c.d + 3) % 4].filter(d => inside(i + DIRS[d][0], j + DIRS[d][1]));
    const nd = pick(options), [nx, nz] = DIRS[nd], [rx, rz] = rightOf(DIRS[c.d]), [qx, qz] = rightOf(DIRS[nd]), X = i * P, Z = j * P, o = c.off;
    const a = [X - dx * EDGE + rx * o, Z - dz * EDGE + rz * o], b = [X + nx * EDGE + qx * o, Z + nz * EDGE + qz * o];
    const m = nd === c.d ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [X + rx * o + qx * o, Z + rz * o + qz * o];
    const side = nd === c.d ? 0 : nd === (c.d + 1) % 4 ? -1 : 1;
    c.turn = { a, b, m, t: 0, len: (Math.hypot(a[0] - b[0], a[1] - b[1]) + Math.hypot(a[0] - m[0], a[1] - m[1]) + Math.hypot(b[0] - m[0], b[1] - m[1])) / 2, next: nd, i, j, side };
  }
  update(dt, time, player) {
    for (const c of this.cars) {
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      let limit = c.turn && c.turn.side ? c.cruise * 0.65 : c.cruise;
      const yieldTo = (x, z, half, h, any) => {
        const ox = x - c.x, oz = z - c.z, ahead = ox * fx + oz * fz; if (ahead <= 0 || ahead > 16) return;
        if (Math.abs(ox * fz - oz * fx) > c.half[0] + 0.7 || (!any && Math.cos(h - c.h) < 0.3)) return;
        const gap = ahead - half - c.half[1] - 0.9; limit = Math.min(limit, Math.max(0, gap * 1.6));
      };
      if (!c.push) for (const o of this.cars) if (o !== c && Math.abs(o.x - c.x) < 16 && Math.abs(o.z - c.z) < 16) yieldTo(o.x, o.z, o.half[1], o.h, false);
      if (player) yieldTo(player.x, player.z, 0.9, player.h, true);
      if (!c.turn) {
        const [dx, dz] = DIRS[c.d], stop = P - 12.4 - c.half[1], dist = stop - c.s;
        const light = lightAt(c.i + dx, c.j + dz, dx ? 'x' : 'z', time);
        if (dist > -1 && (light === 'red' || (light === 'yellow' && dist > 5))) limit = Math.min(limit, Math.max(0, dist * 1.5));
      }
      c.stun = Math.max(0, c.stun - dt); if (c.stun) limit = 0;
      c.near = Math.max(0, c.near - dt); c.push = Math.max(0, c.push - dt);
      // Gỡ kẹt xe: chờ lâu hơn một lượt đèn đỏ thì chen lên, hoặc đổi chỗ khác nếu người chơi không nhìn thấy.
      c.wait = c.v < 0.4 ? c.wait + dt : 0;
      if (c.wait > 13) {
        c.wait = 0;
        if (player && Math.hypot(c.x - player.x, c.z - player.z) < 90) c.push = 3;
        else { Object.assign(c, this.spawn(c.type, c.index)); continue; }
      }
      c.v += clamp(limit - c.v, -16 * dt, 5 * dt);
      const step = Math.max(0, c.v) * dt;
      if (c.turn) {
        c.turn.t += step / c.turn.len;
        if (c.turn.t >= 1) { c.i = c.turn.i; c.j = c.turn.j; c.d = c.turn.next; c.s = EDGE; c.turn = null; }
      } else if ((c.s += step) >= P - EDGE) this.startTurn(c);
      const target = c.type === 'moto' && c.turn ? c.turn.side * 0.3 : 0; c.lean += (target - c.lean) * Math.min(1, dt * 6);
      this.place(c);
    }
    this.draw();
  }
  draw() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const c of this.cars) this.meshes[c.type].setMatrixAt(c.index, m.compose(v.set(c.x, 0.03, c.z), q.setFromEuler(e.set(0, c.h, -c.lean)), one));
    for (const t in this.meshes) this.meshes[t].instanceMatrix.needsUpdate = true;
  }
}

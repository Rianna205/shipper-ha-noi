// GPS: tìm đường ngắn nhất trên lưới phố bằng thuật toán A*.
import * as THREE from 'three';
import { N, P, clamp } from './config.js';

// Tìm đoạn đường gần (x, z) nhất: trả về hai ngã tư đầu, cuối và điểm chiếu lên tim đường.
export function segmentAt(x, z) {
  const i = clamp(Math.round(x / P), 0, N), j = clamp(Math.round(z / P), 0, N);
  if (Math.abs(x - i * P) <= Math.abs(z - j * P)) {
    const k = clamp(Math.floor(z / P), 0, N - 1);
    return { ends: [[i, k], [i, k + 1]], x: i * P, z: clamp(z, 0, N * P) };
  }
  const k = clamp(Math.floor(x / P), 0, N - 1);
  return { ends: [[k, j], [k + 1, j]], x: clamp(x, 0, N * P), z: j * P };
}

const same = (a, b) => a.ends.every((e, k) => e[0] === b.ends[k][0] && e[1] === b.ends[k][1]);
const manhattan = (ax, az, bx, bz) => Math.abs(ax - bx) + Math.abs(az - bz);

export function findPath(start, goal, heading = null) {
  if (same(start, goal)) return [[start.x, start.z], [goal.x, goal.z]];
  const key = (i, j) => i * (N + 1) + j, cost = new Map(), from = new Map(), open = [];
  const push = (i, j, g, prev) => {
    const k = key(i, j); if (cost.has(k) && cost.get(k) <= g) return;
    cost.set(k, g); from.set(k, prev);
    open.push({ i, j, g, f: g + manhattan(i * P, j * P, goal.x, goal.z) });
  };
  for (const [i, j] of start.ends) {
    const dx = i * P - start.x, dz = j * P - start.z;
    const behind = heading !== null && dx * Math.sin(heading) + dz * Math.cos(heading) < -3;
    push(i, j, Math.abs(dx) + Math.abs(dz) + (behind ? 30 : 0), null);   // tránh bắt người chơi quay đầu
  }
  let best = Infinity, last = null;
  while (open.length) {
    open.sort((a, b) => b.f - a.f);
    const n = open.pop(); if (n.f >= best) break;
    if (n.g > cost.get(key(n.i, n.j))) continue;
    if (goal.ends.some(e => e[0] === n.i && e[1] === n.j)) {
      const total = n.g + manhattan(n.i * P, n.j * P, goal.x, goal.z);
      if (total < best) { best = total; last = [n.i, n.j]; }
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = n.i + dx, j = n.j + dz;
      if (i >= 0 && j >= 0 && i <= N && j <= N) push(i, j, n.g + P, [n.i, n.j]);
    }
  }
  const path = [[goal.x, goal.z]];
  for (let n = last; n; n = from.get(key(...n))) path.unshift([n[0] * P, n[1] * P]);
  path.unshift([start.x, start.z]);
  return path;
}

export const pathLength = path => path.slice(1).reduce((s, p, k) => s + manhattan(...p, ...path[k]), 0);

// Vẽ các mũi tên phát sáng trên mặt đường theo lộ trình.
export function routeArrows(scene) {
  const MAX = 90, shape = new THREE.Shape([[-1, -0.5], [0, 0.5], [1, -0.5], [1, 0.1], [0, 1.1], [-1, 0.1]].map(p => new THREE.Vector2(...p)));
  const mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), MAX);
  mesh.frustumCulled = false; mesh.renderOrder = 4; scene.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return (path, color, time) => {
    let count = 0, skip = 7 + (time * 5) % 5;
    for (let k = 1; path && k < path.length; k++) {
      const [ax, az] = path[k - 1], [bx, bz] = path[k], len = manhattan(ax, az, bx, bz); if (len < 0.1) continue;
      q.setFromAxisAngle(up, Math.atan2(bx - ax, bz - az));
      let s = skip;
      for (; s < len && count < MAX; s += 5) mesh.setMatrixAt(count++, m.compose(v.set(ax + (bx - ax) * s / len, 0.07, az + (bz - az) * s / len), q, one));
      skip = s - len;
    }
    mesh.count = count; mesh.material.color.set(color).multiplyScalar(1.8); mesh.instanceMatrix.needsUpdate = true;
  };
}

// Công cụ ghép nhiều khối nhỏ thành một mesh lớn để giảm số lần vẽ (draw call).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.frame(0, 0, 0); }
  // Đặt hệ toạ độ cục bộ: gốc (x, z) và góc xoay quanh trục đứng.
  frame(x, z, angle) { this.fx = x; this.fz = z; this.c = Math.cos(angle); this.s = Math.sin(angle); return this; }
  quad(points, normal, uvs, color) {
    const base = this.pos.length / 3, { c, s } = this;
    points.forEach(([x, y, z], i) => {
      this.pos.push(this.fx + x * c + z * s, y, this.fz - x * s + z * c);
      this.nor.push(normal[0] * c + normal[2] * s, normal[1], -normal[0] * s + normal[2] * c);
      this.uv.push(uvs[i][0], uvs[i][1]);
      this.col.push(color.r, color.g, color.b);
    });
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // Mặt phẳng đứng nhìn ra hướng +z. rect = [u0, v0, u1, v1]
  front(x, y, z, w, h, rect, color) {
    const [a, b, c, d] = rect, l = x - w / 2, r = x + w / 2;
    this.quad([[l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z]], [0, 0, 1], [[a, b], [c, b], [c, d], [a, d]], color);
  }
  flat(x, y, z, w, d, color, rect = [0, 0, 1, 1]) {
    const [a, b, c, e] = rect;
    this.quad([[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]], [0, 1, 0], [[a, b], [c, b], [c, e], [a, e]], color);
  }
  // Khối hộp, y là đáy. tile = [mét mỗi ô ngang, mét mỗi ô dọc], shift = lệch hoa văn.
  box(x, y, z, w, h, d, color, tile = null, shift = [0, 0]) {
    const X = w / 2, Z = d / 2, t = y + h;
    const uv = len => {
      if (!tile) return [[0, 0], [0, 0], [0, 0], [0, 0]];
      const a = shift[0], b = shift[1], u = a + Math.max(1, Math.round(len / tile[0])) / 4, v = b + Math.round(h / tile[1]) / 4;
      return [[a, b], [u, b], [u, v], [a, v]];
    };
    this.quad([[x - X, y, z + Z], [x + X, y, z + Z], [x + X, t, z + Z], [x - X, t, z + Z]], [0, 0, 1], uv(w), color);
    this.quad([[x + X, y, z - Z], [x - X, y, z - Z], [x - X, t, z - Z], [x + X, t, z - Z]], [0, 0, -1], uv(w), color);
    this.quad([[x + X, y, z + Z], [x + X, y, z - Z], [x + X, t, z - Z], [x + X, t, z + Z]], [1, 0, 0], uv(d), color);
    this.quad([[x - X, y, z - Z], [x - X, y, z + Z], [x - X, t, z + Z], [x - X, t, z - Z]], [-1, 0, 0], uv(d), color);
    this.quad([[x - X, t, z + Z], [x + X, t, z + Z], [x + X, t, z - Z], [x - X, t, z - Z]], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], color);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

// Tô màu và đặt vị trí cho một hình cơ bản, rồi ghép lại bằng merge().
export function part(geometry, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, glow = 1) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  const c = new THREE.Color(color).multiplyScalar(glow), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
export const merge = parts => mergeGeometries(parts);

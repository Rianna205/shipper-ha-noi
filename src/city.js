// Dựng thành phố: nhà ống, biển hiệu, công trình biểu tượng, cây, dây điện, đèn đường, mặt đường.
import * as THREE from 'three';
import { N, P, ROAD, SIZE, DIRS, rightOf, seeded, lightAt } from './config.js';
import { Geo, part, merge } from './geo.js';
import * as T from './textures.js';

const WALLS = ['#f0b93f', '#e9c46a', '#f3d38a', '#e8dcc0', '#d9a441', '#c9d3b8', '#e6b8a0', '#b8cdd0', '#f0e0a0'].map(c => new THREE.Color(c));
const WHITE = new THREE.Color('#ffffff');
const col = c => new THREE.Color(c);
const LANDMARKS = { '2,1': 'lake', '3,2': 'market', '1,1': 'church', '4,4': 'tower', '2,4': 'park', '4,1': 'flag' };

export function buildCity(scene, quality) {
  const r = seeded(2024), choose = list => list[Math.floor(r() * list.length)];
  const houses = [new Geo(), new Geo(), new Geo()], plain = new Geo(), signs = new Geo(), verticals = new Geo(), shops = new Geo();
  const ground = new Geo(), marks = new Geo(), lampHeads = new Geo();
  const pools = [], trees = [], wires = [], lanterns = [];

  for (let bi = -1; bi <= N; bi++) for (let bj = -1; bj <= N; bj++) {
    const cx = (bi + 0.5) * P, cz = (bj + 0.5) * P, kind = LANDMARKS[bi + ',' + bj] || 'houses';
    ground.frame(cx, cz, 0);
    ground.box(0, -0.02, 0, 46, 0.2, 46, col('#6d6670'));
    ground.flat(0, 0.19, 0, 45.4, 45.4, ['park', 'lake', 'flag'].includes(kind) ? col('#5f8f5a') : WHITE, [0, 0, 12, 12]);

    for (let side = 0; side < 4; side++) {
      const angle = side * Math.PI / 2;
      for (const g of [...houses, plain, signs, verticals, shops, lampHeads]) g.frame(cx, cz, angle);
      const world = (x, z) => [cx + x * Math.cos(angle) + z * Math.sin(angle), cz - x * Math.sin(angle) + z * Math.cos(angle)];
      if (kind === 'houses') row(side % 2 ? 20 : 40);

      for (const lx of [-14, 14]) {                         // cột đèn đường
        plain.box(lx, 0, 21.3, 0.16, 7, 0.16, col('#3b4048'));
        plain.box(lx, 6.9, 22.7, 0.12, 0.12, 2.9, col('#3b4048'));
        lampHeads.box(lx, 6.74, 23.9, 0.34, 0.14, 0.9, col('#ffc67a').multiplyScalar(3.2));
        const [x, z] = world(lx, 24.4); pools.push([x, z]);
      }
      const [ax, az] = world(-14, 21.3), [bx, bz] = world(14, 21.3);   // chùm dây điện
      for (let k = 0; k < 6; k++) {
        const h = 6.5 - k * 0.17, sag = 0.5 + r() * 0.9;
        for (let s = 0; s < 10; s++) for (const t of [s / 10, (s + 1) / 10])
          wires.push(ax + (bx - ax) * t, h - sag * 4 * t * (1 - t), az + (bz - az) * t);
      }
      for (const lx of kind === 'park' ? [-20, -8, -3, 3, 8, 20] : kind === 'lake' ? [-19, 19] : [-6, 7]) if (r() < 0.8) { const [x, z] = world(lx, 21); trees.push([x, z, 0.75 + r() * 0.5]); }

      if (side < 2 && r() < 0.45 && bi >= 0 && bj >= 0 && bi < N && bj < N) {   // dây đèn lồng ngang đường
        const lx = r() * 16 - 8;
        for (let k = 0; k <= 8; k++) { const t = k / 8, [x, z] = world(lx, 21 + t * 18); lanterns.push([x, 7.6 - 5 * t * (1 - t), z]); }
      }
    }
    for (const g of [...houses, plain, signs, verticals, shops, lampHeads]) g.frame(cx, cz, 0);
    if (kind === 'houses') {
      const h = 18 + r() * 20;
      if (r() < 0.75) houses[2].box(0, 0, 0, 13, Math.round(h / 3.4) * 3.4, 13, choose(WALLS), [3.2, 3.4], [Math.floor(r() * 4) / 4, 0]);
    } else ({ market, church, tower, park, lake, flag })[kind]();
  }

  // Một dãy nhà ống dọc theo cạnh ô phố
  function row(length) {
    let x = -length / 2;
    while (x < length / 2 - 0.1) {
      let w = 5 + r() * 2.4; if (length / 2 - x - w < 4.5) w = length / 2 - x;
      const floors = 2 + Math.floor(r() * r() * 6), h = 3.6 + floors * 3.4, depth = 9 + r(), m = x + w / 2, face = 20;
      const wall = choose(WALLS), style = r() < 0.55 ? 0 : 1, g = houses[style], shift = [Math.floor(r() * 4) / 4, Math.floor(r() * 4) / 4];
      plain.box(m, 0, face - depth / 2, w, 3.6, depth, wall);
      g.box(m, 3.6, face - depth / 2, w, floors * 3.4, depth, wall, [3, 3.4], shift);
      plain.box(m, h, face - 0.2, w, 0.7, 0.4, wall);
      const shop = Math.floor(r() * 8), u = (shop % 4) / 4, v = 0.5 - Math.floor(shop / 4) / 2;
      shops.front(m, 0.2, face + 0.03, w - 0.5, 2.7, [u, v, u + 0.25, v + 0.5], WHITE);
      if (r() < 0.85) {
        const s = Math.floor(r() * (T.SIGNS.length - 1)), su = (s % 2) / 2, sv = 1 - (Math.floor(s / 2) + 1) / 16;
        plain.box(m, 3, face + 0.12, w - 0.4, 0.95, 0.22, col('#2a2230'));
        signs.front(m, 3.03, face + 0.25, w - 0.5, 0.88, [su, sv, su + 0.5, sv + 1 / 16], WHITE);
      }
      if (r() < 0.6) {                                    // mái hiên
        const a = choose(['#e2483d', '#2e9e8f', '#f0a030', '#3d6fc4']), L = m - w / 2 + 0.2, R = m + w / 2 - 0.2;
        plain.quad([[L, 2.45, face + 1.7], [R, 2.45, face + 1.7], [R, 2.95, face + 0.2], [L, 2.95, face + 0.2]], [0, 0.95, 0.3], [[0, 0], [0, 0], [0, 0], [0, 0]], col(a));
        plain.box(m, 2.25, face + 1.7, w - 0.4, 0.22, 0.04, col(a).multiplyScalar(0.8));
      }
      for (let f = 0; f < floors; f++) if (r() < 0.45) {  // ban công
        const y = 3.6 + f * 3.4;
        plain.box(m, y, face + 0.45, w - 0.8, 0.14, 0.9, col('#cfc6b8'));
        plain.box(m, y + 0.75, face + 0.86, w - 0.8, 0.06, 0.06, col('#4c5560'));
        for (let k = 0; k <= 5; k++) plain.box(m + (k / 5 - 0.5) * (w - 0.9), y + 0.1, face + 0.86, 0.04, 0.66, 0.04, col('#4c5560'));
        if (r() < 0.5) plain.box(m + r() - 0.5, y + 0.14, face + 0.6, 0.9, 0.5, 0.35, col('#3f8a4b'));
      }
      if (floors > 1 && r() < 0.5) {                      // biển dọc
        const k = Math.floor(r() * 8), z = face + 0.75, X = m + w / 2 - 0.35, y = 4.3, uvA = [k / 8, 0, (k + 1) / 8, 1];
        const q = (sx, n) => verticals.quad(n > 0
          ? [[sx, y, z + 0.55], [sx, y, z - 0.55], [sx, y + 4.4, z - 0.55], [sx, y + 4.4, z + 0.55]]
          : [[sx, y, z - 0.55], [sx, y, z + 0.55], [sx, y + 4.4, z + 0.55], [sx, y + 4.4, z - 0.55]], [n, 0, 0], [[uvA[0], 0], [uvA[2], 0], [uvA[2], 1], [uvA[0], 1]], WHITE);
        q(X + 0.09, 1); q(X - 0.09, -1); plain.box(X, y, z, 0.16, 4.4, 1.1, col('#1a1020'));
      }
      if (r() < 0.6) {                                    // bồn nước inox trên mái
        plain.box(m, h, face - depth * 0.6, 1.5, 0.8, 1.5, col('#7d7480')); plain.box(m, h + 0.8, face - depth * 0.6, 1.3, 1.5, 1.3, col('#c9d2da'));
      }
      x += w;
    }
  }

  // Chợ Đồng Xuân: mặt tiền năm vòm nhọn
  function market() {
    const y = col('#f0dcae'), roof = col('#a8553c');
    plain.box(0, 0, 0, 38, 6, 34, y); plain.box(0, 6, 0, 40, 0.8, 36, roof); plain.box(0, 6.8, -2, 26, 3, 22, y); plain.box(0, 9.8, -2, 28, 0.8, 24, roof);
    for (const a of [1, 2, 3]) {
      const z = a % 2 ? 19 : 17, w = a % 2 ? 32 : 36;
      shops.frame(plain.fx, plain.fz, a * Math.PI / 2); signs.frame(plain.fx, plain.fz, a * Math.PI / 2);
      for (let k = 0; k < 6; k++) { const u = (k % 3) / 4; shops.front((k - 2.5) * (w / 6), 0.2, z + 0.05, w / 6 - 0.9, 3.4, [u, 0.5, u + 0.25, 1], WHITE);
        const s = (k * 7 + a * 5) % 31, su = (s % 2) / 2, sv = 1 - (Math.floor(s / 2) + 1) / 16; signs.front((k - 2.5) * (w / 6), 4, z + 0.08, w / 6 - 0.7, 0.75, [su, sv, su + 0.5, sv + 1 / 16], WHITE); }
    }
    shops.frame(plain.fx, plain.fz, 0); signs.frame(plain.fx, plain.fz, 0);
    for (let k = -2; k <= 2; k++) {
      const x = k * 7.6, top = k === 0 ? 11 : 9.4;
      plain.box(x, 0, 18.2, 7.5, top, 2.4, y);
      for (let s = 0; s < 7; s++) plain.box(x, top + s * 0.55, 18.2, 7.5 - s * 1.05, 0.55, 2.4, y);           // đầu hồi tam giác
      shops.front(x, 0.2, 19.45, 5, 4.4, [(k + 2) % 3 / 4, 0.5, (k + 2) % 3 / 4 + 0.25, 1], WHITE);
      for (let s = 0; s < 5; s++) { const h = Math.sqrt(1 - ((s + 0.5) / 5) ** 2) * 2.2; for (const m of [-1, 1]) lampHeads.box(x + m * (s + 0.5) * 0.44, 6.3, 19.42, 0.4, h, 0.06, col('#ffc773').multiplyScalar(1.3)); }
      plain.box(x - 3.75, 0, 19.3, 0.5, top, 0.5, col('#d8bf86')); plain.box(x + 3.75, 0, 19.3, 0.5, top, 0.5, col('#d8bf86'));
    }
    plain.box(0, 4.7, 19.5, 14, 1.5, 0.2, col('#2a1c22')); signs.front(0, 4.75, 19.65, 13.7, 1.4, [0.5, 0, 1, 1 / 16], WHITE);
  }
  // Nhà Thờ Lớn: đá xám, hai tháp vuông
  function church() {
    const b = col('#d2cabd'), d = col('#a59d92');
    plain.box(0, 0, -3, 17, 14, 32, b); for (let k = 0; k < 6; k++) plain.box(0, 14 + k * 0.7, -3, 17 - k * 2.8, 0.7, 32, d);
    plain.box(0, 0, 13, 9, 17, 4, b); for (let k = 0; k < 5; k++) plain.box(0, 17 + k * 0.6, 13, 9 - k * 1.8, 0.6, 4, b);
    plain.box(0, 20, 13, 0.25, 2.8, 0.25, d); plain.box(0, 21.6, 13, 1.4, 0.25, 0.25, d);
    for (const x of [-7.4, 7.4]) {
      plain.box(x, 0, 13, 6.4, 25, 6.4, b); for (const y of [7, 14, 20.5, 25]) plain.box(x, y, 13, 7, 0.5, 7, d);
      for (const [px, pz] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) plain.box(x + px, 25.5, 13 + pz, 0.9, 1.6, 0.9, b);
      for (const y of [2.5, 9, 15.6]) for (const m of [-1, 1]) lampHeads.box(x + m * 1.1, y, 16.24, 1, 3.4, 0.06, col('#ffcf8a').multiplyScalar(1.3));
    }
    lampHeads.box(0, 10, 15.05, 3.2, 3.2, 0.08, col('#ffb35c').multiplyScalar(1.5)); plain.box(0, 0, 15.1, 3.2, 5.4, 0.3, col('#4a2a20'));
  }
  // Cụm cao ốc phía tây thành phố: một tháp cao, hai tháp thấp hơn
  function tower() {
    for (const [x, z, w, h] of [[0, -7, 17, 102], [-10.5, 9, 13, 61.2], [10.5, 9, 13, 61.2]]) {
      houses[2].box(x, 0, z, w, h, w, col('#a9c4e8'), [3.2, 3.4]);
      for (const y of [h * 0.5, h]) lampHeads.box(x, y, z, w + 0.3, 0.3, w + 0.3, col('#6fa8ff').multiplyScalar(2.2));
    }
    lampHeads.box(0, 102, -7, 0.4, 12, 0.4, col('#ff4d5e').multiplyScalar(3));
  }
  // Hồ Gươm: Tháp Rùa giữa hồ và cầu Thê Húc
  function lake() {
    lampHeads.flat(0, 0.24, 0, 38, 38, col('#0d3a40'));
    for (const a of [0, 1, 2, 3]) { plain.frame(plain.fx, plain.fz, a * Math.PI / 2); lampHeads.frame(plain.fx, plain.fz, a * Math.PI / 2);
      plain.box(0, 0.2, 19.2, 38.8, 0.35, 0.5, col('#b9b2a6')); for (let k = -9; k <= 9; k++) lampHeads.box(k * 2, 0.55, 19.2, 0.16, 0.16, 0.16, col('#ffd27a').multiplyScalar(3)); }
    plain.frame(plain.fx, plain.fz, 0); lampHeads.frame(plain.fx, plain.fz, 0);
    const stone = col('#c9bfa6'), lit = col('#ffb95e').multiplyScalar(1.7);
    plain.box(3, 0.2, 5, 11, 0.7, 9, col('#4f7f4c'));
    for (const [y, w, d, h] of [[0.9, 6.4, 4.6, 3], [4.2, 5, 3.6, 2.6], [7.1, 3.4, 2.6, 2.2]]) {
      plain.box(3, y, 5, w, h, d, stone); plain.box(3, y + h, 5, w + 0.8, 0.3, d + 0.8, col('#8a8272'));
      const n = w > 4 ? 3 : 1; for (let k = 0; k < n; k++) { const x = 3 + (k - (n - 1) / 2) * 1.7; lampHeads.box(x, y + 0.3, 5, 0.95, h - 1, d + 0.06, lit); lampHeads.box(x, y + h - 0.7, 5, 0.55, 0.3, d + 0.06, lit); }
      for (const m of n > 1 ? [-0.8, 0.8] : [0]) lampHeads.box(3, y + 0.3, 5 + m, w + 0.06, h - 1, 0.85, lit);
    }
    plain.box(3, 9.6, 5, 2.6, 0.5, 2, col('#8a8272')); plain.box(3, 10.1, 5, 1.2, 0.9, 1, stone);
    for (let k = 1; k <= 6; k++) lampHeads.flat(3, 0.26, 10 + k * 1.2, 4.6 - k * 0.35, 0.5, col('#7a5426').multiplyScalar(1.1 - k * 0.13));       // ánh tháp trên mặt nước
    plain.box(-13, 0.2, -10, 9, 0.7, 10, col('#4f7f4c')); plain.box(-13.5, 0.9, -10, 5, 2.6, 5, col('#d8b98a')); plain.box(-13.5, 3.5, -10, 6.6, 0.5, 6.6, col('#8c3f2e')); plain.box(-13.5, 4, -10, 4.4, 0.7, 4.4, col('#8c3f2e'));
    const red = col('#e8342a');
    for (let k = 0; k < 16; k++) {                                         // cầu đỏ cong
      const t = (k + 0.5) / 16, z = -5 + t * 24, y = 0.7 + Math.sin(t * Math.PI) * 1.7;
      plain.box(-13, y, z, 2.4, 0.18, 1.6, red); for (const m of [-1.15, 1.15]) { plain.box(-13 + m, y + 0.85, z, 0.12, 0.12, 1.6, red); plain.box(-13 + m, 0.2, z, 0.14, y + 0.7, 0.14, red); if (k % 2) lampHeads.box(-13 + m, y + 1, z, 0.2, 0.2, 0.2, col('#ff9a4a').multiplyScalar(2.6)); }
    }
    for (const [x, z] of [[-15, -13], [-10.5, -13], [6.5, 2.5]]) trees.push([plain.fx + x, plain.fz + z, 0.7]);
  }
  // Cột cờ Hà Nội
  function flag() {
    const b = col('#b98a63'), e = col('#d9b48c');
    for (const [w, y, h] of [[30, 0.2, 2.6], [21, 2.8, 3.2], [13, 6, 4.2]]) { plain.box(0, y, 0, w, h, w, b); plain.box(0, y + h, 0, w + 0.5, 0.35, w + 0.5, e); }
    for (let k = 0; k < 4; k++) { plain.frame(plain.fx, plain.fz, k * Math.PI / 8); plain.box(0, 10.4, 0, 3.6, 12, 3.6, b); plain.box(0, 22.4, 0, 4.4, 2.6, 4.4, e); }
    plain.frame(plain.fx, plain.fz, 0); plain.box(0, 25, 0, 0.18, 9, 0.18, col('#c9ccd2'));
    lampHeads.box(3.4, 29.4, 0, 6.6, 4.4, 0.06, col('#e01d1d'));
    const gold = col('#ffdf2e').multiplyScalar(1.1), at = (a, q) => [Math.sin(a) * q, Math.cos(a) * q];
    for (const side of [1, -1]) for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 0.4, p = [[0, 0], at(a - Math.PI / 5, 0.56), at(a, 1.45), at(a + Math.PI / 5, 0.56)].map(([x, y]) => [3.4 + x, 31.6 + y, side * 0.05]);
      lampHeads.quad(side > 0 ? p.reverse() : p, [0, 0, side], [[0, 0], [0, 0], [0, 0], [0, 0]], gold);
    }
    for (const m of [-1, 1]) lampHeads.box(m * 5, 6.4, 6.55, 1.2, 2.4, 0.06, col('#ffc878').multiplyScalar(1.4));
  }
  function park() {
    for (let k = 0; k < 26; k++) trees.push([plain.fx + r() * 34 - 17, plain.fz + r() * 34 - 17, 0.9 + r() * 0.8]);
    plain.box(0, 0.2, 0, 9, 0.6, 9, col('#b9b2a6')); lampHeads.box(0, 0.8, 0, 7.6, 0.06, 7.6, col('#2fb7c9').multiplyScalar(0.8)); plain.box(0, 0.8, 0, 1.4, 2.4, 1.4, col('#d8d2c4'));
  }

  // Vạch kẻ đường, vạch qua đường
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) DIRS.forEach(([dx, dz], d) => {
    marks.frame(i * P, j * P, Math.atan2(dx, dz));
    const ni = i + dx, nj = j + dz; if (ni < 0 || nj < 0 || ni > N || nj > N) return;
    for (let k = -3; k <= 3; k++) marks.flat(k * 1.8, 0.035, 9.2, 0.9, 2.6, col('#d8d4cc'));
    marks.flat(3.4, 0.035, 11.6, 6.4, 0.35, col('#d8d4cc'));
    if (d < 2) for (let z = 14; z < P - 13; z += 5) marks.flat(0, 0.035, z, 0.2, 2.6, col('#e8b93c'));
    for (const s of [-1, 1]) marks.flat(s * 6.7, 0.035, P / 4 + 5, 0.12, P / 2 - 22, col('#aaa6a0'));
  });
  // Rào chắn ở rìa thành phố
  for (let k = 0; k <= N; k++) [[-9.5, k * P, Math.PI / 2], [SIZE + 9.5, k * P, Math.PI / 2], [k * P, -9.5, 0], [k * P, SIZE + 9.5, 0]].forEach(([x, z, a]) => {
    plain.frame(x, z, a);
    for (let s = -3; s <= 3; s++) { plain.box(s * 2, 0.5, 0, 2, 0.6, 0.2, col(s % 2 ? '#e8413a' : '#f4f0e6')); plain.box(s * 2, 0, 0, 0.15, 1.1, 0.4, col('#555')); }
  });

  // ---- Chuyển thành mesh ----
  const city = new THREE.Group();
  const lambert = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  houses.forEach((g, k) => { const [map, glow] = T.facade(k, 11 + k); city.add(new THREE.Mesh(g.build(), lambert({ map, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: 1.15 }))); });
  city.add(new THREE.Mesh(plain.build(), lambert()));
  const basic = (map, power) => new THREE.MeshBasicMaterial({ map, vertexColors: true, color: new THREE.Color(power, power, power) });
  city.add(new THREE.Mesh(signs.build(), basic(T.signAtlas(), 1.55)), new THREE.Mesh(verticals.build(), basic(T.verticalAtlas(), 1.7)), new THREE.Mesh(shops.build(), basic(T.shopAtlas(), 0.85)));
  city.add(new THREE.Mesh(lampHeads.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
  scene.add(city);

  const lantern = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 10, 8), new THREE.MeshBasicMaterial(), lanterns.length), m4 = new THREE.Matrix4();
  lanterns.forEach((p, k) => { lantern.setMatrixAt(k, m4.makeTranslation(...p)); lantern.setColorAt(k, new THREE.Color(k % 3 ? '#ff4a2e' : '#ffb52e').multiplyScalar(2)); });
  city.add(lantern);

  // Phản chiếu trên đường ướt: lật ngược cả thành phố xuống dưới mặt đường bán trong suốt.
  if (quality.reflections) { const mirror = city.clone(); mirror.scale.y = -1; scene.add(mirror); }

  const pavingTex = T.paving();
  scene.add(new THREE.Mesh(ground.build(), lambert({ map: pavingTex })));
  scene.add(new THREE.Mesh(marks.build(), lambert({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  const wet = T.asphalt(); wet.repeat.set(1400 / 16, 1400 / 16);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: wet, transparent: quality.reflections }));
  road.position.set(SIZE / 2, 0, SIZE / 2); road.renderOrder = 1; scene.add(road);

  const line = new THREE.BufferGeometry(); line.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: '#15121c' })));

  const spot = T.glowSpot();
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spot, color: '#8a5220', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), pools.length);
  pools.forEach(([x, z], k) => pool.setMatrixAt(k, m4.makeTranslation(x, 0.24, z))); pool.renderOrder = 2; scene.add(pool);

  const leaf = new THREE.IcosahedronGeometry(1.5, 1);
  const tree = merge([part(new THREE.CylinderGeometry(0.14, 0.24, 3.6, 7), '#5a4636', 0, 1.8, 0), part(leaf, '#3f8a4f', 0, 4.4, 0), part(leaf, '#4f9c55', 1, 3.8, 0.4), part(leaf, '#35794a', -0.8, 3.9, -0.6), part(leaf, '#5aa75c', 0.1, 5.4, 0.3)]);
  const treeMesh = new THREE.InstancedMesh(tree, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), trees.length), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  trees.forEach(([x, z, s], k) => treeMesh.setMatrixAt(k, m4.compose(new THREE.Vector3(x, 0.1, z), q.setFromAxisAngle(up, k), new THREE.Vector3(s, s, s)))); scene.add(treeMesh);

  // Đường chân trời xa
  const far = new Geo();
  for (let k = 0; k < 90; k++) {
    const a = k / 90 * Math.PI * 2 + r() * 0.05, d = 360 + r() * 110, w = 14 + r() * 20;
    far.frame(SIZE / 2 + Math.cos(a) * d, SIZE / 2 + Math.sin(a) * d, r() * 3);
    far.box(0, 0, 0, w, 24 + r() * r() * 110, w, WHITE, [5, 5], [r(), r()]);
  }
  const [, farGlow] = T.facade(2, 77);
  scene.add(new THREE.Mesh(far.build(), new THREE.MeshLambertMaterial({ color: '#2b2347', emissiveMap: farGlow, emissive: '#9a7a78', emissiveIntensity: 0.6, fog: false })));

  scene.add(sky());
  return { spot, signals: trafficSignals(scene) };
}

function sky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d;
      void main(){
        float h = abs(d.y);
        float sun = pow(max(0., dot(normalize(vec3(d.x,0.,d.z)), normalize(vec3(-.55,0.,-1.)))), 3.);
        vec3 horizon = mix(vec3(.115,.06,.19), vec3(.85,.24,.12), sun);
        vec3 c = mix(horizon, vec3(.055,.035,.15), smoothstep(0.,.32,h));
        c = mix(c, vec3(.008,.012,.045), smoothstep(.2,.85,h));
        vec2 s = floor(d.xz / (h + .25) * 170.);
        float star = step(.9965, fract(sin(dot(s, vec2(12.99,78.23))) * 43758.5)) * smoothstep(.25,.6,h);
        gl_FragColor = vec4(c + star * .5, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), mat); m.position.set(SIZE / 2, 0, SIZE / 2); m.renderOrder = -1;
  return m;
}

function trafficSignals(scene) {
  const poles = new Geo(), spots = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (const dir of DIRS) {
    const [dx, dz] = dir, [rx, rz] = rightOf(dir), from = [i - dx, j - dz];
    if (from[0] < 0 || from[1] < 0 || from[0] > N || from[1] > N) continue;
    poles.frame(i * P + dx * 9.2, j * P + dz * 9.2, Math.atan2(dx, dz));
    poles.box(-9, 0, 0, 0.18, 5.8, 0.18, new THREE.Color('#3b4048'));
    poles.box(-6.5, 5.6, 0, 5, 0.14, 0.14, new THREE.Color('#3b4048'));
    poles.box(-4.2, 4.7, 0, 0.55, 1.6, 0.4, new THREE.Color('#16181d'));
    for (let k = 0; k < 3; k++) spots.push({ i, j, axis: dx ? 'x' : 'z', lamp: k, x: i * P + dx * 8.95 + rx * 4.2, y: 6 - k * 0.5, z: j * P + dz * 8.95 + rz * 4.2 });
  }
  scene.add(new THREE.Mesh(poles.build(), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial(), spots.length), m = new THREE.Matrix4();
  spots.forEach((s, k) => bulbs.setMatrixAt(k, m.makeTranslation(s.x, s.y, s.z)));
  const on = [new THREE.Color(4, 0.25, 0.2), new THREE.Color(4, 2.2, 0.2), new THREE.Color(0.2, 3.4, 1.2)], off = new THREE.Color('#15181c');
  scene.add(bulbs);
  let last = -1;
  return time => {
    const tick = Math.floor(time * 4); if (tick === last) return; last = tick;
    spots.forEach((s, k) => { const l = lightAt(s.i, s.j, s.axis, time); bulbs.setColorAt(k, ['red', 'yellow', 'green'][s.lamp] === l ? on[s.lamp] : off); });
    bulbs.instanceColor.needsUpdate = true;
  };
}

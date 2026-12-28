// Dựng thành phố: nhà ống, biển hiệu, công trình biểu tượng, cây, dây điện, đèn đường, mặt đường.
import * as THREE from 'three';
import { N, P, ROAD, SIZE, DIRS, rightOf, seeded, lightAt } from './config.js';
import { Geo, part, merge } from './geo.js';
import * as T from './textures.js';

const WALLS = ['#f2c14e', '#8fcfc3', '#f19c79', '#e8dcc0', '#9db4e0', '#e58c9b', '#b9d48b', '#d9c7e8', '#f0e0a0'].map(c => new THREE.Color(c));
const WHITE = new THREE.Color('#ffffff');
const col = c => new THREE.Color(c);
const LANDMARKS = { '3,2': 'market', '1,1': 'church', '4,4': 'tower', '2,4': 'park', '4,1': 'park' };

export function buildCity(scene, quality) {
  const r = seeded(2024), choose = list => list[Math.floor(r() * list.length)];
  const houses = [new Geo(), new Geo(), new Geo()], plain = new Geo(), signs = new Geo(), verticals = new Geo(), shops = new Geo();
  const ground = new Geo(), marks = new Geo(), lampHeads = new Geo();
  const pools = [], trees = [], wires = [], lanterns = [];

  for (let bi = -1; bi <= N; bi++) for (let bj = -1; bj <= N; bj++) {
    const cx = (bi + 0.5) * P, cz = (bj + 0.5) * P, kind = LANDMARKS[bi + ',' + bj] || 'houses';
    ground.frame(cx, cz, 0);
    ground.box(0, -0.02, 0, 46, 0.2, 46, col('#6d6670'));
    ground.flat(0, 0.19, 0, 45.4, 45.4, kind === 'park' ? col('#5f8f5a') : WHITE, [0, 0, 12, 12]);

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
      for (const lx of kind === 'park' ? [-20, -8, -3, 3, 8, 20] : [-6, 7]) if (r() < 0.8) { const [x, z] = world(lx, 21); trees.push([x, z, 0.75 + r() * 0.5]); }

      if (side < 2 && r() < 0.45 && bi >= 0 && bj >= 0 && bi < N && bj < N) {   // dây đèn lồng ngang đường
        const lx = r() * 16 - 8;
        for (let k = 0; k <= 8; k++) { const t = k / 8, [x, z] = world(lx, 21 + t * 18); lanterns.push([x, 7.6 - 5 * t * (1 - t), z]); }
      }
    }
    for (const g of [...houses, plain, signs, verticals, shops, lampHeads]) g.frame(cx, cz, 0);
    if (kind === 'houses') {
      const h = 18 + r() * 20;
      if (r() < 0.75) houses[2].box(0, 0, 0, 13, Math.round(h / 3.4) * 3.4, 13, choose(WALLS), [3.2, 3.4], [Math.floor(r() * 4) / 4, 0]);
    } else ({ market, church, tower, park })[kind]();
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
        const s = Math.floor(r() * T.SIGNS.length), su = (s % 2) / 2, sv = 1 - (Math.floor(s / 2) + 1) / 16;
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

  // Chợ có tháp đồng hồ
  function market() {
    const y = col('#f0cf86'), roof = col('#b4523a');
    plain.box(0, 0, 0, 38, 6, 34, y); plain.box(0, 6, 0, 40, 0.8, 36, roof); plain.box(0, 6.8, 0, 26, 3, 22, y); plain.box(0, 9.8, 0, 28, 0.8, 24, roof);
    for (const a of [0, 1, 2, 3]) {
      const z = a % 2 ? 19 : 17, w = a % 2 ? 32 : 36;
      shops.frame(plain.fx, plain.fz, a * Math.PI / 2); signs.frame(plain.fx, plain.fz, a * Math.PI / 2);
      for (let k = 0; k < 6; k++) { const u = (k % 3) / 4; shops.front((k - 2.5) * (w / 6), 0.2, z + 0.05, w / 6 - 0.9, 3.4, [u, 0.5, u + 0.25, 1], WHITE);
        const s = (k * 7 + a * 5) % 32, su = (s % 2) / 2, sv = 1 - (Math.floor(s / 2) + 1) / 16; signs.front((k - 2.5) * (w / 6), 4, z + 0.08, w / 6 - 0.7, 0.75, [su, sv, su + 0.5, sv + 1 / 16], WHITE); }
    }
    plain.box(0, 0, 15.5, 9, 15, 7, y); plain.box(0, 15, 15.5, 6.4, 6, 6, y); plain.box(0, 21, 15.5, 7.4, 0.8, 7, roof); plain.box(0, 21.8, 15.5, 4.4, 2, 4.4, y); plain.box(0, 23.8, 15.5, 5, 0.6, 5, roof);
    lampHeads.box(0, 16.4, 18.5, 3.4, 3.4, 0.12, col('#fff2c8').multiplyScalar(1.5));
    plain.box(0, 18, 18.6, 0.2, 1.4, 0.1, col('#222')); plain.box(0.5, 18, 18.6, 1.1, 0.2, 0.1, col('#222'));
    for (let k = -9; k <= 9; k++) lampHeads.box(k * 2, 7, 18.2, 0.22, 0.22, 0.22, col('#ffd27a').multiplyScalar(3));
  }
  // Nhà thờ gạch đỏ hai tháp chuông
  function church() {
    const b = col('#b5533f'), d = col('#7c8a96');
    plain.box(0, 0, -3, 16, 13, 32, b); plain.box(0, 13, -3, 10, 3, 30, d);
    for (const x of [-6.5, 6.5]) {
      plain.box(x, 0, 14, 7, 24, 7, b); plain.box(x, 24, 14, 5.6, 2, 5.6, col('#e6d8c4'));
      for (let k = 0; k < 7; k++) plain.box(x, 26 + k * 1.7, 14, 5 - k * 0.7, 1.7, 5 - k * 0.7, d);
      for (const y of [6, 12, 18]) lampHeads.box(x, y, 17.52, 1.4, 3.4, 0.06, col('#ffcf8a').multiplyScalar(1.4));
    }
    lampHeads.box(0, 8, 13.1, 3.4, 3.4, 0.1, col('#9fd8ff').multiplyScalar(1.5)); plain.box(0, 0, 13.2, 3.4, 5, 0.3, col('#4a2a20'));
  }
  // Cao ốc có sân bay trực thăng
  function tower() {
    const steps = [[24, 0, 20], [21, 20, 24], [18, 44, 24], [14, 68, 20], [9, 88, 14]];
    for (const [w, y, h] of steps) houses[2].box(0, y, 0, w, h, w * 0.85, col('#a9c4e8'), [3.2, 3.4]);
    plain.box(9, 62, 0, 16, 1, 13, col('#dfe6ee'));
    for (const z of [-6.5, 6.5]) lampHeads.box(9, 63, z, 16, 0.2, 0.2, col('#4de3ff').multiplyScalar(3));
    for (const [w, y, h] of steps) lampHeads.box(0, y + h, 0, w + 0.3, 0.3, w * 0.85 + 0.3, col('#6fa8ff').multiplyScalar(2.2));
    lampHeads.box(0, 102, 0, 0.4, 12, 0.4, col('#ff4d5e').multiplyScalar(3));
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

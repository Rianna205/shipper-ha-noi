// Mô hình xe, ghép từ các khối cơ bản. Đầu xe hướng về +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, merge } from './geo.js';

const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const wheel = (r, w) => new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2);
const W = '#ffffff', DARK = '#15171c', GLASS = '#182433';

function fourWheels(x, z, r) { return [[-x, z], [x, z], [-x, -z], [x, -z]].flatMap(([a, b]) => [part(wheel(r, 0.26), DARK, a, r, b), part(wheel(r * 0.55, 0.28), '#b8bec6', a, r, b)]); }

export const models = {
  car: {
    half: [0.95, 2.15], colors: ['#d94436', '#f2f0ea', '#2f5fa8', '#30343c', '#c9ccd2', '#7a2434'],
    body: () => merge([part(box(1.86, 0.62, 4.3, 0.2), W, 0, 0.66, 0), part(box(1.6, 0.62, 2.2, 0.26), GLASS, 0, 1.2, -0.2), part(box(1.5, 0.1, 1.7, 0.05), W, 0, 1.52, -0.2), ...fourWheels(0.86, 1.35, 0.36), part(box(0.6, 0.16, 0.06), '#e8e8e8', 0, 0.5, -2.15)]),
    lights: () => merge([...[-0.62, 0.62].flatMap(x => [part(box(0.4, 0.16, 0.08), '#fff0cc', x, 0.76, 2.13, 0, 0, 0, 4), part(box(0.42, 0.14, 0.08), '#ff1c14', x, 0.8, -2.13, 0, 0, 0, 3)])]),
  },
  taxi: {
    half: [0.98, 2.2], colors: ['#12a05c', '#f5f5f0', '#f4c21f'],
    body: () => merge([part(box(1.9, 0.72, 4.4, 0.2), W, 0, 0.72, 0), part(box(1.68, 0.7, 2.9, 0.22), GLASS, 0, 1.36, -0.45), part(box(1.6, 0.1, 2.6, 0.05), W, 0, 1.74, -0.45), ...fourWheels(0.88, 1.4, 0.37)]),
    lights: () => merge([part(box(0.8, 0.24, 0.3), '#ffe27a', 0, 1.92, -0.2, 0, 0, 0, 2.4), ...[-0.64, 0.64].flatMap(x => [part(box(0.4, 0.18, 0.08), '#fff0cc', x, 0.84, 2.18, 0, 0, 0, 4), part(box(0.3, 0.3, 0.08), '#ff1c14', x, 0.92, -2.18, 0, 0, 0, 3)])]),
  },
  bus: {
    half: [1.25, 4.6], colors: ['#2f9e5b', '#e8a92a', '#3b7fd0'],
    body: () => merge([part(box(2.4, 2.4, 9.2, 0.2), W, 0, 1.7, 0), part(box(2.44, 0.95, 8.4, 0.05), GLASS, 0, 2.1, 0), part(box(2.1, 1.2, 0.1), GLASS, 0, 2, 4.58), ...fourWheels(1.1, 2.9, 0.48)]),
    lights: () => merge([part(box(1.7, 0.3, 0.06), '#ffb52e', 0, 2.78, 4.6, 0, 0, 0, 2.6), ...[-1, 1].flatMap(s => [part(box(0.05, 0.6, 7.8), '#ffe9b8', s * 1.225, 2.15, 0, 0, 0, 0, 0.85), part(box(0.4, 0.2, 0.08), '#fff0cc', s * 0.85, 0.9, 4.6, 0, 0, 0, 4), part(box(0.3, 0.4, 0.08), '#ff1c14', s * 0.95, 1, -4.6, 0, 0, 0, 3)])]),
  },
  moto: {
    half: [0.42, 0.95], colors: ['#e2574c', '#4aa3df', '#f1c40f', '#f4f1ea', '#58b368', '#c86bd0', '#ef8f3c'],
    body: () => merge([part(wheel(0.3, 0.12), DARK, 0, 0.3, 0.66), part(wheel(0.3, 0.14), DARK, 0, 0.3, -0.62), part(box(0.3, 0.34, 1), '#454b57', 0, 0.55, -0.15), part(box(0.34, 0.6, 0.14), '#5b6270', 0, 0.75, 0.42, -0.25), part(box(0.3, 0.12, 0.8), DARK, 0, 0.8, -0.25), part(box(0.7, 0.06, 0.06), DARK, 0, 1.08, 0.42), ...rider(W, W)]),
    lights: () => merge([part(new THREE.SphereGeometry(0.09, 8, 6), '#fff0cc', 0, 0.98, 0.54, 0, 0, 0, 5), part(box(0.2, 0.09, 0.05), '#ff1c14', 0, 0.72, -0.72, 0, 0, 0, 3.4)]),
  },
};

function rider(shirt, helmet) {
  return [part(box(0.46, 0.6, 0.3, 0.12), shirt, 0, 1.2, -0.22, 0.12), part(new THREE.SphereGeometry(0.2, 12, 10), helmet, 0, 1.7, -0.12), part(box(0.28, 0.13, 0.08), GLASS, 0, 1.68, 0.05),
    ...[-1, 1].flatMap(s => [part(box(0.13, 0.13, 0.62), shirt, s * 0.29, 1.2, 0.12, 0.25), part(box(0.17, 0.17, 0.55), '#28304a', s * 0.2, 0.86, 0.06), part(box(0.14, 0.5, 0.15), '#28304a', s * 0.2, 0.58, 0.28)])];
}

// Xe của người chơi: chi tiết hơn, nghiêng khi vào cua, bánh trước đánh lái.
export function playerBike(spot) {
  const root = new THREE.Group(), lean = new THREE.Group(), fork = new THREE.Group(), RED = '#ff5a36', CREAM = '#fff0d2';
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.15 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  lean.add(new THREE.Mesh(merge([
    part(box(0.36, 0.36, 0.8, 0.14), RED, 0, 0.62, -0.42), part(box(0.34, 0.1, 0.7), '#5a463a', 0, 0.3 + 0.06, 0.12), part(box(0.46, 0.72, 0.12, 0.06), RED, 0, 0.76, 0.42, -0.22), part(box(0.3, 0.5, 0.05), CREAM, 0, 0.78, 0.5, -0.22),
    part(box(0.33, 0.14, 0.72, 0.06), '#3a2420', 0, 0.87, -0.4), part(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 10).rotateX(Math.PI / 2), '#c4cad2', 0.24, 0.32, -0.62), ...rider('#16b384', '#16b384'),
    part(box(0.2, 0.1, 0.02), CREAM, 0, 1.36, -0.4), part(box(0.7, 0.62, 0.62, 0.05), '#16b384', 0, 1.22, -0.92), part(box(0.72, 0.1, 0.64, 0.04), '#0d7d5c', 0, 1.53, -0.92), part(box(0.42, 0.3, 0.02), CREAM, 0, 1.22, -1.24),
  ]), paint));
  lean.add(new THREE.Mesh(merge([part(box(0.3, 0.12, 0.05), '#ff1c14', 0, 0.74, -0.83, 0, 0, 0, 3.4), part(box(0.7, 0.03, 0.02), '#7dffd8', 0, 0.98, -1.235, 0, 0, 0, 2)]), glow));
  const spokes = r => merge([part(wheel(r, 0.13), DARK), part(wheel(r * 0.62, 0.14), '#d2d7dd'), part(box(0.15, r * 1.2, 0.05, 0.01), '#7a828c'), part(box(0.15, 0.05, r * 1.2, 0.01), '#7a828c')]);
  const back = new THREE.Mesh(spokes(0.31), paint), front = new THREE.Mesh(spokes(0.31), paint);
  back.position.set(0, 0.31, -0.62); front.position.set(0, 0.31, 0.18); lean.add(back);
  fork.position.set(0, 0, 0.52);
  fork.add(front, new THREE.Mesh(merge([part(box(0.2, 0.12, 0.6, 0.05), RED, 0, 0.66, 0.16), part(box(0.1, 0.6, 0.08), '#c4cad2', 0, 0.6, 0.1, -0.25), part(box(0.78, 0.06, 0.06), DARK, 0, 1.13, -0.08), part(box(0.3, 0.24, 0.2, 0.08), RED, 0, 1.05, 0.04),
    ...[-1, 1].flatMap(s => [part(box(0.02, 0.24, 0.02), '#999', s * 0.33, 1.25, -0.08), part(new THREE.SphereGeometry(0.08, 8, 6), '#8895a5', s * 0.35, 1.4, -0.08)])]), paint), new THREE.Mesh(part(new THREE.SphereGeometry(0.1, 10, 8), '#fff0cc', 0, 1.06, 0.14, 0, 0, 0, 4), glow));
  lean.add(fork); root.add(lean);

  const lamp = new THREE.SpotLight('#ffe2b0', 260, 46, 0.5, 0.7, 1.7); lamp.position.set(0, 1.3, 0.6); lamp.target.position.set(0, 0, 14); root.add(lamp, lamp.target);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spot, color: '#000', transparent: true, opacity: 0.75, depthWrite: false })); shadow.position.y = 0.05; shadow.renderOrder = 3; root.add(shadow);
  return { root, lean, fork, wheels: [front, back] };
}

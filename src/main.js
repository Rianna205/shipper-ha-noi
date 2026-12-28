// Điểm khởi đầu: dựng cảnh, nhận điều khiển, chạy vòng lặp game.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SHIFT_SECONDS, SIZE, clamp, lerp } from './config.js';
import { buildCity } from './city.js';
import { playerBike } from './vehicles.js';
import { Traffic } from './traffic.js';
import { Player } from './player.js';
import { Orders } from './orders.js';
import { segmentAt, findPath, pathLength, routeArrows } from './route.js';
import { Sound } from './audio.js';
import { $, vnd, toast, drawHud, drawMap } from './hud.js';

const phone = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = new Sound(), keys = {};
let state = 'loading', time = 0, timeLeft = 0, rain = 0, rainTarget = 0, shake = 0, view = 0, path = null, pathClock = 0, left = 0, fines = 0, nearMisses = 0, hornCool = 0;
let best = 0; try { best = Number(localStorage.getItem('shipper3d-best')) || 0; } catch {}

// ---- Đồ hoạ ----
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#33204a', 45, 330);
const camera = new THREE.PerspectiveCamera(62, 1, 0.2, 1500), camPos = new THREE.Vector3(), look = new THREE.Vector3();
scene.add(new THREE.HemisphereLight('#a6a0f0', '#8a5648', 1.9)); const moon = new THREE.DirectionalLight('#ffb48a', 0.9); moon.position.set(-0.55, 0.5, -1); scene.add(moon);
let pixelRatio = Math.min(devicePixelRatio, phone ? 1.5 : 1.75), composer, bloom, useBloom = true;

function resize() {
  const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false); composer.setPixelRatio(pixelRatio); composer.setSize(w, h);
}

let city, bike, traffic, arrows, beacon, rainMesh;
const player = new Player({
  scrape: f => { sound.thud(0.3); orders.damage(f * 0.9, player); hurt(0.12); },
  crash: f => { sound.thud(1); orders.damage(clamp(f * 1.9, 14, 40), player); hurt(0.5); toast('Rầm!', 'bad'); },
  nearMiss: () => { if (state !== 'play') return; nearMisses++; orders.pay(1); toast('Lách sát +1.000đ', 'small'); sound.tone(990, 0, 0.1); },
  redLight: () => { fines++; orders.pay(-5); toast('Vượt đèn đỏ -5.000đ', 'bad'); sound.notes([330, 262]); },
});
const orders = new Orders({
  created: () => { pathClock = 0; },
  picked: o => { pathClock = 0; toast('Đã lấy ' + o.item, 'good'); sound.notes([523, 659, 784]); },
  delivered: (o, stars, fee, tip) => { toast('★'.repeat(stars) + '☆'.repeat(5 - stars), 'good'); toast('+' + vnd(fee + tip), 'good'); sound.notes([659, 784, 988, 1319]); player.boost = Math.min(1, player.boost + 0.3); },
  lost: () => { toast('Đổ hết món rồi!', 'bad'); sound.notes([294, 247, 196], 0.14); },
});
function hurt(power) { if (!calm) shake = Math.max(shake, power); $('order').classList.add('hurt'); setTimeout(() => $('order').classList.remove('hurt'), 220); }

async function init() {
  await Promise.all([document.fonts.load('40px Bungee', 'PHỞ CÀ Ơ'), document.fonts.load('500 16px Viet', 'aơ'), document.fonts.load('800 16px Viet', 'aơ')]);
  city = buildCity(scene, { reflections: true });
  bike = playerBike(city.spot); scene.add(bike.root);
  traffic = new Traffic(scene, phone ? 60 : 110); arrows = routeArrows(scene); beacon = makeBeacon(); rainMesh = makeRain();
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: phone ? 0 : 4 }));
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.55, 0.9);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
  resize(); addEventListener('resize', resize); setState('menu'); requestAnimationFrame(loop);
}

// Cột sáng đánh dấu điểm đến
function makeBeacon() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), s = x.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,255,255,.38)'); x.fillStyle = s; x.fillRect(0, 0, 4, 128);
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 34, 28, 1, true).translate(0, 17, 0), mat), ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); ring.position.y = 0.26; beam.renderOrder = ring.renderOrder = 5;
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshBasicMaterial()); g.add(beam, ring, pin); g.visible = false; scene.add(g);
  return { g, beam, ring, pin };
}
function makeRain() {
  const n = phone ? 500 : 1100, pos = new Float32Array(n * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b9c6ff', transparent: true, opacity: 0, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
  const drops = Array.from({ length: n }, () => [Math.random() * 44, Math.random() * 22, Math.random() * 44]), wrap = (v, s) => ((v % s) + s) % s;
  return dt => {
    m.visible = rain > 0.02; if (!m.visible) return; m.material.opacity = rain * 0.4; const { x, y, z } = camera.position;
    drops.forEach((d, k) => { d[1] -= 30 * dt; const X = x - 22 + wrap(d[0] - x, 44), Y = y - 9 + wrap(d[1] - y, 22), Z = z - 22 + wrap(d[2] - z, 44); pos.set([X, Y, Z, X + 0.05, Y + 0.85, Z], k * 6); });
    g.attributes.position.needsUpdate = true;
  };
}

// ---- Trạng thái ----
function setState(s) {
  state = s; document.body.dataset.state = s; sound.playing = s === 'play';
  for (const k in keys) keys[k] = false; document.querySelectorAll('#touch .on').forEach(b => b.classList.remove('on'));
  $('best').textContent = best ? 'Kỷ lục của bạn: ' + vnd(best) : '';
  const focus = { menu: 'play', pause: 'resume', result: 'again' }[s]; if (focus) $(focus).focus({ preventScroll: true }); else document.activeElement?.blur();
}
function startShift() {
  sound.start(); player.reset(); timeLeft = SHIFT_SECONDS; fines = nearMisses = 0; rain = rainTarget = 0; camPos.set(0, 0, 0);
  for (const c of traffic.cars) if (Math.hypot(c.x - player.x, c.z - player.z) < 14) Object.assign(c, traffic.spawn(c.type, c.index));
  setState('play'); orders.start(player); toast('Chạy theo mũi tên cam', 'small');
}
function finish() {
  const n = orders.stars.length, avg = n ? orders.stars.reduce((a, b) => a + b, 0) / n : 0, record = orders.money > best;
  if (record) { best = orders.money; try { localStorage.setItem('shipper3d-best', best); } catch {} }
  $('rank').textContent = orders.money >= 320 ? 'Huyền thoại đường phố' : orders.money >= 220 ? 'Shipper năm sao' : orders.money >= 120 ? 'Tay lái cứng' : 'Tài xế tập sự';
  $('total').textContent = vnd(orders.money); $('bill').replaceChildren(...[['Đơn đã xong', n], ['Đánh giá trung bình', n ? avg.toFixed(1).replace('.', ',') + ' sao' : 'Chưa có'], ['Lách sát', nearMisses + ' lần'], ['Vượt đèn đỏ', fines + ' lần'], ['Kỷ lục', record ? 'Mới lập!' : vnd(best)]].map(row => { const tr = document.createElement('tr'); row.forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); }); return tr; }));
  sound.notes([523, 659, 784, 1047], 0.13); setState('result');
}

// ---- Điều khiển ----
const MAP = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'drift' };
const toggleMute = () => { sound.mute(!sound.muted); $('btnMute').classList.toggle('off', sound.muted); };
const horn = () => { if (hornCool > 0) return; hornCool = 0.4; sound.horn(); };
addEventListener('keydown', e => {
  if (state === 'play' && MAP[e.code]) { keys[MAP[e.code]] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'play') setState('pause'); else if (state === 'pause') setState('play'); }
  if (state !== 'play') return;
  if (e.code === 'KeyC') { view = (view + 1) % 3; camPos.set(0, 0, 0); } if (e.code === 'KeyH') horn();
});
addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = false; });
const autoPause = () => { if (state === 'play') setState('pause'); };
addEventListener('blur', autoPause); document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
document.querySelectorAll('#touch button').forEach(b => {
  const set = on => { keys[b.dataset.key] = on; b.classList.toggle('on', on); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => set(false));
});
$('play').onclick = $('again').onclick = startShift; $('resume').onclick = () => setState('play'); $('quit').onclick = finish; $('btnPause').onclick = autoPause; $('btnMute').onclick = () => { toggleMute(); $('btnMute').blur(); };

// ---- Mỗi khung hình ----
function step(dt) {
  time += dt;
  const playing = state === 'play';
  if (playing) {
    timeLeft -= dt; hornCool -= dt;
    rainTarget = timeLeft < 125 && timeLeft > 45 ? 1 : 0;
    if (rainTarget && rain === 0) toast('Mưa rồi, đường trơn đấy!', 'small');
    rain = clamp(rain + Math.sign(rainTarget - rain) * dt * 0.3, 0, 1);
    const auto = phone && !keys.brake;                 // điện thoại: tự lên ga
    player.update(dt, { gas: keys.gas || auto, brake: keys.brake, steer: (keys.left ? 1 : 0) - (keys.right ? 1 : 0), boost: keys.boost, drift: keys.drift }, rain > 0.4, traffic.cars, time);
    orders.update(dt, player);
    if ((pathClock -= dt) <= 0) { pathClock = 0.2; const t = orders.order.target; path = findPath(segmentAt(player.x, player.z), segmentAt(t.x, t.z), player.h); left = pathLength(path); }
    if (timeLeft <= 0) { timeLeft = 0; finish(); }
  }
  if (state !== 'pause') traffic.update(dt, time, playing ? player : null);
  city.signals(time);
}

function render(dt) {
  const v = player.speed, playing = state === 'play', shown = playing || state === 'pause';
  bike.root.position.set(player.x, 0.03, player.z); bike.root.rotation.y = player.h;
  bike.lean.rotation.z = player.lean; bike.lean.rotation.x = player.stun ? Math.sin(player.stun * 22) * 0.12 : 0; bike.fork.rotation.y = player.steer * 0.35 / (1 + Math.abs(v) / 14);
  bike.wheels.forEach(w => { w.rotation.x = player.spin; });
  beacon.g.visible = shown;
  if (shown) {
    const o = orders.order, color = o.phase === 'deliver' ? '#19e0a0' : '#ff8a2e'; beacon.g.position.set(o.target.x, 0, o.target.z);
    beacon.beam.material.color.set(color); beacon.ring.material.color.set(color).multiplyScalar(1.8); beacon.pin.material.color.set(color).multiplyScalar(2); beacon.ring.scale.setScalar(1 - o.hold * 0.6); beacon.pin.position.y = 4 + Math.sin(time * 3) * 0.4; beacon.pin.rotation.y = time * 2;
    arrows(path, color, time); drawHud(orders, player, timeLeft, left); drawMap(player, path, o, traffic.cars);
  } else arrows(null, '#fff', 0);
  $('speedlines').style.opacity = playing && player.boosting ? 1 : 0;
  moveCamera(dt, v); rainMesh(dt); shake = Math.max(0, shake - dt);
  sound.drive(Math.abs(v), playing && (keys.gas || phone), player.boosting, player.drift > 2.5 ? player.drift * 0.03 : 0, rain, playing);
  if (useBloom) composer.render(dt); else renderer.render(scene, camera);
}

function moveCamera(dt, v) {
  const s = Math.sin(player.h), c = Math.cos(player.h); let fov = 62;
  if (state === 'menu' || state === 'result') {
    const a = 0.75 + Math.sin(time * 0.12) * 0.5, wide = innerWidth > 640; camera.position.set(player.x - Math.sin(a) * 6.4, 1.7 + Math.sin(time * 0.2) * 0.3, player.z - Math.cos(a) * 7);
    camera.lookAt(player.x, 1.3, player.z); if (wide) camera.rotateY(0.3); else camera.rotateX(-0.12); camera.position.y = Math.max(camera.position.y, 0.6); fov = 55;
  } else {
    const [back, high, ahead] = [[5.6, 2.7, 7], [9.5, 5.2, 9], [-0.25, 1.75, 12]][view];
    const want = new THREE.Vector3(player.x - s * back, high, player.z - c * back), aim = new THREE.Vector3(player.x + s * ahead, view === 2 ? 1.3 : 1.1, player.z + c * ahead);
    const jump = camPos.lengthSq() === 0, k = jump || view === 2 ? 1 : 1 - Math.exp(-dt * 9);
    camPos.lerp(want, k); if (jump) look.copy(aim); else look.lerp(aim, view === 2 ? 1 : 1 - Math.exp(-dt * 12));
    camera.position.copy(camPos); if (shake) camera.position.add(new THREE.Vector3().randomDirection().multiplyScalar(shake * 0.35));
    camera.lookAt(look); camera.rotateZ(player.lean * (view === 2 ? 0.6 : 0.12)); fov = 62 + Math.max(0, v) * 0.55 + (player.boosting ? 6 : 0); if (camera.aspect < 0.8) fov += 10;
    bike.lean.visible = view !== 2;
  }
  if (state === 'menu' || state === 'result') bike.lean.visible = true;
  camera.fov = lerp(camera.fov, fov, 1 - Math.exp(-dt * 5)); camera.updateProjectionMatrix();
}

// Máy yếu thì tự giảm chất lượng để giữ game mượt.
let last = 0, slow = 0, frames = 0, slowRuns = 0;
function autoQuality(ms) {
  if (ms > 200 || document.hidden || time < 4) return;
  slow += ms; if (++frames < 90) return; const avg = slow / frames; slow = frames = 0;
  if (avg < 24) { slowRuns = 0; return; } if (++slowRuns < 2) return;
  if (pixelRatio > 0.8) { pixelRatio = Math.max(0.75, pixelRatio * 0.8); resize(); } else useBloom = false;
}
function loop(now) {
  const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now; autoQuality(ms);
  step(dt); render(dt); requestAnimationFrame(loop);
}

window.game = { player, orders, keys, step, render, get traffic() { return traffic; }, get state() { return state; }, get path() { return path; }, get time() { return time; }, get timeLeft() { return timeLeft; }, renderer, camera, get quality() { return [pixelRatio, useBloom]; } };
init().catch(e => { console.error(e); $('loading').textContent = 'Trình duyệt này không chạy được đồ hoạ 3D (WebGL). Bạn thử mở bằng Chrome hoặc Edge bản mới nhé.'; });

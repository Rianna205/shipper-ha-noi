// Mọi hình ảnh trong game đều được vẽ bằng code lên canvas, không dùng file ảnh nào.
import * as THREE from 'three';
import { seeded } from './config.js';

function canvas(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Mặt tiền nhà: 4 x 4 ô cửa sổ, trả về [màu tường, ánh đèn].
export function facade(style, seed) {
  const r = seeded(seed), lit = Array.from({ length: 16 }, () => r() < (style === 2 ? 0.5 : 0.38) ? 0.45 + r() * 0.55 : 0);
  const tones = ['255,196,110', '255,226,170', '170,214,255', '255,170,120'];
  const tone = Array.from({ length: 16 }, () => tones[Math.floor(r() * (style === 2 ? 3 : 4))]);
  const windows = (g, fn) => { for (let k = 0; k < 16; k++) {
    const x = (k % 4) * 128, y = Math.floor(k / 4) * 128;
    if (style === 0) fn(x + 34, y + 26, 60, 70, k);
    if (style === 1) { fn(x + 14, y + 20, 44, 84, k); fn(x + 70, y + 20, 44, 84, k); }
    if (style === 2) fn(x + 6, y + 14, 116, 92, k);
  } };
  const map = canvas(512, 512, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(60,50,50,${r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 3 + r() * 10, 40 + r() * 160); }  // vệt nước mưa
    for (let y = 0; y < 512; y += 128) { g.fillStyle = 'rgba(40,30,40,.28)'; g.fillRect(0, y + 120, 512, 8); }
    windows(g, (x, y, w, h) => {
      g.fillStyle = '#d8d2c4'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
      if (style === 0) { g.fillStyle = '#4f8a6c'; g.fillRect(x - 28, y - 3, 22, h + 6); g.fillRect(x + w + 6, y - 3, 22, h + 6); }   // cửa chớp xanh
      g.fillStyle = '#1b2436'; g.fillRect(x, y, w, h);
      g.fillStyle = '#8f8a80'; g.fillRect(x + w / 2 - 2, y, 4, h);
    });
  });
  const glow = canvas(512, 512, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    windows(g, (x, y, w, h, k) => {
      if (!lit[k]) return;
      const s = g.createLinearGradient(0, y, 0, y + h);
      s.addColorStop(0, `rgba(${tone[k]},${lit[k]})`); s.addColorStop(1, `rgba(${tone[k]},${lit[k] * 0.45})`);
      g.fillStyle = s; g.fillRect(x, y, w, h);
      g.fillStyle = '#000'; g.fillRect(x + w / 2 - 2, y, 4, h);
      if (k % 3 === 0) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y, w * 0.3, h); }                     // rèm cửa
    });
  });
  return [map, glow];
}

export const SIGNS = ['PHỞ BÒ', 'CÀ PHÊ TRỨNG', 'BÚN CHẢ', 'TRÀ ĐÁ', 'BÚN ĐẬU', 'CHẢ CÁ', 'NHÀ THUỐC', 'CẮT TÓC', 'KARAOKE', 'SỬA XE', 'BÁNH CUỐN', 'KEM', 'TẠP HOÁ', 'ỐC LUỘC', 'NEM RÁN', 'VÀNG BẠC',
  'XÔI XÉO', 'HIỆU SÁCH', 'BÚN THANG', 'Ô MAI', 'LẨU', 'HOA TƯƠI', 'BÚN RIÊU', 'KHÁCH SẠN', 'PHỞ GÀ', 'CỐM', 'NƯỚC SẤU', 'GIẶT LÀ', 'CHÁO SƯỜN', 'TƠ LỤA', 'BIA HƠI', 'CHỢ ĐỒNG XUÂN'];
const NEON = ['#ff4d6d', '#ffd23f', '#35e0c2', '#ff8a3d', '#6fb7ff', '#ff6fd8', '#9dff70', '#fff1c9'];

export const signAtlas = () => canvas(1024, 1024, g => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach((text, k) => {
    const x = (k % 2) * 512, y = Math.floor(k / 2) * 64, c = NEON[(k * 5) % 8], solid = k % 3 === 0;
    g.fillStyle = solid ? c : '#1a1020'; g.fillRect(x, y, 512, 64);
    g.strokeStyle = solid ? '#fff' : c; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, 502, 54);
    g.font = '42px Bungee'; g.fillStyle = solid ? '#23101c' : c; g.fillText(text, x + 256, y + 35, 470);
  });
}, false);

export const VERTICAL = ['PHỞ', 'KEM', 'CỐM', 'BÚN', 'ỐC', 'XÔI', 'CHÈ', 'LẨU'];
export const verticalAtlas = () => canvas(1024, 512, g => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  VERTICAL.forEach((text, k) => {
    const x = k * 128, c = NEON[(k * 3 + 1) % 8];
    g.fillStyle = '#1a1020'; g.fillRect(x, 0, 128, 512);
    g.strokeStyle = c; g.lineWidth = 7; g.strokeRect(x + 9, 9, 110, 494);
    g.fillStyle = c; g.font = '92px Bungee';
    [...text].forEach((ch, i) => g.fillText(ch, x + 64, 256 + (i - (text.length - 1) / 2) * 142, 96));
  });
}, false);

// 8 kiểu cửa hàng tầng trệt: quán sáng đèn hoặc cửa cuốn đã đóng.
export const shopAtlas = () => canvas(1024, 512, g => {
  const r = seeded(9);
  for (let k = 0; k < 8; k++) {
    const x = (k % 4) * 256, y = Math.floor(k / 4) * 256;
    if (k % 4 === 3) {
      g.fillStyle = ['#39505c', '#5b4a4a'][k >> 2]; g.fillRect(x, y, 256, 256);
      for (let i = 0; i < 256; i += 12) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y + i, 256, 4); }
      continue;
    }
    const s = g.createLinearGradient(0, y, 0, y + 256);
    s.addColorStop(0, ['#ffdf9e', '#ffc27a', '#d5ecff', '', '#ffe9c0', '#ffb8a0', '#c8ffe6'][k]); s.addColorStop(1, '#5c3626');
    g.fillStyle = s; g.fillRect(x, y, 256, 256);
    for (let row = 0; row < 3; row++) {
      g.fillStyle = 'rgba(70,35,25,.75)'; g.fillRect(x + 14, y + 72 + row * 36, 228, 5);
      for (let i = 0; i < 13; i++) { g.fillStyle = `hsla(${r() * 360},55%,45%,.85)`; const h = 12 + r() * 14; g.fillRect(x + 18 + i * 17, y + 72 + row * 36 - h, 11, h); }
    }
    g.fillStyle = '#3c2320'; g.fillRect(x + 20, y + 186, 130, 60);
    for (const px of [80, 190]) { g.beginPath(); g.arc(x + px, y + 150, 17, 0, 7); g.fill(); g.fillRect(x + px - 24, y + 164, 48, 92); }   // người trong quán
    g.fillStyle = '#2a1c22'; g.fillRect(x, y, 8, 256); g.fillRect(x + 248, y, 8, 256);
  }
}, false);

// Mặt đường ướt: chỗ trong suốt hơn là vũng nước, nhìn xuyên xuống thành phố soi ngược.
export const asphalt = () => canvas(512, 512, (g, w) => {
  const r = seeded(3), img = g.createImageData(w, w), d = img.data;
  const blobs = Array.from({ length: 16 }, () => [r() * w, r() * w, 26 + r() * 60]);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    let puddle = 0;
    for (const [bx, by, br] of blobs) {
      const dx = Math.min(Math.abs(x - bx), w - Math.abs(x - bx)), dy = Math.min(Math.abs(y - by), w - Math.abs(y - by));
      puddle = Math.max(puddle, 1 - Math.hypot(dx, dy * 1.6) / br);
    }
    const n = r() * 16, i = (y * w + x) * 4, p = Math.min(1, Math.max(0, puddle) * 2.4);
    d[i] = 74 + n - p * 26; d[i + 1] = 72 + n - p * 24; d[i + 2] = 88 + n - p * 20; d[i + 3] = 244 - p * 50;
  }
  g.putImageData(img, 0, 0);
});

export const paving = () => canvas(256, 256, g => {
  const r = seeded(5);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = 150 + r() * 40; g.fillStyle = `rgb(${v},${v - 8},${v - 14})`; g.fillRect(x * 32, y * 32, 31, 31);
  }
});

export const glowSpot = () => canvas(128, 128, g => {
  const s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.35, 'rgba(255,255,255,.42)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 128, 128);
}, false);

// Giao diện 2D: thẻ đơn hàng, bản đồ nhỏ, thông báo.
import { N, P, SIZE } from './config.js';

export const $ = id => document.getElementById(id);
export const vnd = k => (Math.round(k) * 1000).toLocaleString('vi-VN') + 'đ';
const setText = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

export function toast(text, kind = '') {
  const e = document.createElement('div'); e.className = 'toast ' + kind; e.textContent = text;
  $('toasts').append(e); while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => e.remove(), kind === 'small' ? 1300 : 2200);
}

export function drawHud(orders, player, timeLeft, left) {
  const o = orders.order, deliver = o.phase === 'deliver', rest = o.limit - o.time;
  $('order').dataset.phase = o.phase;
  setText('phase', deliver ? `Giao cho ${o.client}, phố ${o.target.street}` : 'Tới quán lấy món'); setText('item', o.item);
  setText('where', deliver ? `“${o.note}”` : `${o.shop}, phố ${o.target.street}, còn ${Math.round(left)} m`);
  if (deliver) { setText('orderTime', rest >= 0 ? `Còn ${Math.ceil(rest)} giây, ${Math.round(left)} m` : `Trễ ${Math.ceil(-rest)} giây`); setText('orderHp', `Món nguyên ${Math.round(o.hp)}%`); }
  const share = deliver ? Math.max(0, rest / o.limit) : 1;
  $('orderBar').style.transform = `scaleX(${share})`; $('orderBar').style.background = !deliver ? 'var(--pick)' : share > 0.3 ? 'var(--go)' : 'var(--bad)';
  const s = Math.ceil(timeLeft); setText('clock', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('clock').classList.toggle('low', s <= 20);
  setText('money', vnd(orders.money)); setText('streak', orders.streak > 1 ? `Chuỗi 5 sao: ${orders.streak}` : '');
  setText('kmh', String(Math.round(Math.abs(player.speed) * 3))); $('boostBar').style.transform = `scaleX(${player.boost})`;
  setText('hint', o.tooFast ? 'Chậm lại để ' + (deliver ? 'giao món' : 'nhận món') : '');
}

export function drawMap(player, path, order, cars) {
  const c = $('map'), g = c.getContext('2d'), k = 1.75, near = (x, z) => Math.hypot(x - player.x, z - player.z) < 110;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#5d5575'; g.fillRect(0, 0, 360, 360);
  g.translate(180, 215); g.rotate(player.h + Math.PI); g.scale(k, k); g.translate(-player.x, -player.z);   // bản đồ xoay theo hướng xe
  g.fillStyle = '#211a38';
  for (let i = -1; i <= N; i++) for (let j = -1; j <= N; j++) g.fillRect(i * P + 7, j * P + 7, 46, 46);
  g.fillRect(-300, -300, 291, SIZE + 600); g.fillRect(SIZE + 9, -300, 300, SIZE + 600); g.fillRect(-300, -300, SIZE + 600, 291); g.fillRect(-300, SIZE + 9, SIZE + 600, 300);
  const color = order.phase === 'deliver' ? '#2fe0a6' : '#ff9a4d';
  if (path) { g.strokeStyle = color; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); path.forEach(([x, z], n) => n ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); }
  g.fillStyle = '#cfc6e6'; for (const v of cars) if (near(v.x, v.z)) { g.beginPath(); g.arc(v.x, v.z, v.type === 'moto' ? 1.3 : 2.3, 0, 7); g.fill(); }
  let { x, z } = order.target; const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz); if (d > 82) { x = player.x + dx / d * 82; z = player.z + dz / d * 82; }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, z, 7, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, z, 5, 0, 7); g.fill();
  g.setTransform(1, 0, 0, 1, 180, 215); g.fillStyle = '#ffd23f'; g.strokeStyle = '#1c1230'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 6); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill();
}

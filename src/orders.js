// Đơn hàng: chọn quán, chọn khách, tính giờ, tính tiền và số sao.
import { N, P, clamp, rand, pick } from './config.js';
import { segmentAt, findPath, pathLength } from './route.js';

const MENU = [['Phở bò tái', 'Phở Cô Ba'], ['Cơm tấm sườn bì', 'Cơm Tấm Bụi'], ['Bánh mì đặc biệt', 'Bánh Mì Ông Tư'], ['Trà sữa trân châu', 'Trà Sữa Mây'], ['Bún bò Huế', 'Bún Bò O Lài'], ['Cà phê sữa đá', 'Cà Phê Vợt'], ['Hủ tiếu gõ', 'Hủ Tiếu Dì Năm'], ['Ốc hương xào', 'Ốc Đêm 47']];
const CLIENTS = [['Chị Thảo', 'Em ơi chị đói xỉu rồi, lẹ giúp chị nha!'], ['Anh Khoa', 'Tới nơi đừng bấm chuông, em bé đang ngủ.'], ['Bé Na', 'Chú shipper ơi, đừng làm đổ nước nha.'], ['Bác Sáu', 'Cứ từ từ mà chạy, an toàn là trên hết.'], ['Chị Vy', 'Chị đang họp, 5 phút nữa phải có đồ ăn!'], ['Anh Tín', 'Nhà anh ngay chỗ đèn xanh, dễ thấy lắm.'], ['Cô Hạnh', 'Nhớ lấy thêm ớt giùm cô nghen.'], ['Anh Phúc', 'Mưa thì mặc áo mưa vô nha em.']];

// Chọn một điểm bên lề đường, cách vị trí hiện tại một quãng vừa phải.
function place(from, min, max) {
  for (let k = 0; ; k++) {
    const i = Math.floor(rand(0, N)), j = Math.floor(rand(0, N + 1)), t = rand(0.35, 0.65), side = pick([-1, 1]), vertical = Math.random() < 0.5;
    const spot = vertical ? { x: j * P + side * 5, z: (i + t) * P } : { x: (i + t) * P, z: j * P + side * 5 };
    const d = pathLength(findPath(segmentAt(from.x, from.z), segmentAt(spot.x, spot.z)));
    if ((d >= min && d <= max) || k > 80) return { ...spot, distance: d };
  }
}

export class Orders {
  constructor(events) { this.on = events; }
  start(player) { this.money = 0; this.stars = []; this.streak = 0; this.order = null; this.next(player); }
  next(player) {
    const [item, shop] = pick(MENU), [client, note] = pick(CLIENTS), target = place(player, 70, 170);
    this.order = { phase: 'pickup', item, shop, client, note, target, hp: 100, hold: 0, time: 0, limit: 0, fee: 0 };
    this.on.created(this.order);
  }
  update(dt, player) {
    const o = this.order, near = Math.hypot(player.x - o.target.x, player.z - o.target.z) < 5.2;
    if (o.phase === 'deliver') o.time += dt;
    const slow = Math.abs(player.speed) < 7;
    o.hold = clamp(o.hold + (near && slow ? dt / 0.45 : -dt * 2), 0, 1); o.tooFast = near && !slow;
    if (o.hold < 1) return;
    if (o.phase === 'pickup') {
      const target = place(player, 150, 300);
      Object.assign(o, { phase: 'deliver', target, hold: 0, limit: Math.round(target.distance / 9.5 + 9), fee: 15 + Math.round(target.distance / 12) });
      this.on.picked(o);
    } else {
      const late = o.time - o.limit, stars = clamp(5 - (late > 0 ? 1 + Math.floor(late / 6) : 0) - Math.floor((100 - o.hp) / 30), 1, 5);
      this.streak = stars === 5 ? this.streak + 1 : 0;
      const tip = (stars === 5 ? 10 : stars === 4 ? 4 : 0) + Math.min(this.streak, 5) * 3;
      this.stars.push(stars); this.money += o.fee + tip;
      this.on.delivered(o, stars, o.fee, tip, this.streak); this.next(player);
    }
  }
  damage(amount, player) {
    const o = this.order; if (o.phase !== 'deliver') return;
    o.hp = Math.max(0, o.hp - amount);
    if (o.hp === 0) { this.stars.push(1); this.streak = 0; this.on.lost(o); this.next(player); }
  }
  pay(amount) { this.money = Math.max(0, this.money + amount); }
}

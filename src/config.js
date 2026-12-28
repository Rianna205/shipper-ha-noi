// Kích thước thành phố (đơn vị: mét) và các hàm dùng chung.
export const N = 6;               // số ô phố mỗi chiều
export const P = 60;              // khoảng cách giữa hai con đường
export const ROAD = 14;           // bề rộng mặt đường
export const SIZE = N * P;
export const SHIFT_SECONDS = 180; // một ca chạy dài 3 phút

// Tên phố: 7 đường dọc và 7 đường ngang (thành phố trong game là phiên bản tưởng tượng).
export const STREETS = {
  doc: ['Hàng Bông', 'Hàng Gai', 'Hàng Đào', 'Hàng Ngang', 'Hàng Đường', 'Hàng Giấy', 'Hàng Đậu'],
  ngang: ['Tràng Tiền', 'Hàng Khay', 'Lương Văn Can', 'Hàng Bạc', 'Hàng Buồm', 'Lãn Ông', 'Hàng Mã'],
};

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];  // đông, nam, tây, bắc
export const rightOf = ([dx, dz]) => [-dz, dx];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];

// Bộ sinh số ngẫu nhiên có hạt giống: thành phố luôn giống nhau ở mọi lần chơi.
export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Đèn giao thông: chu kỳ 16 giây, hai trục đường xanh đỏ luân phiên.
export function lightAt(i, j, axis, time) {
  const t = (time + ((i + j) % 2) * 8 + (axis === 'z' ? 8 : 0)) % 16;
  return t < 6.5 ? 'green' : t < 8 ? 'yellow' : 'red';
}

# Shipper Hà Nội 3D

Game 3D chạy trên trình duyệt: lái xe máy giao đồ ăn giữa Hà Nội về đêm, mỗi ca 3 phút.
Mở `index.html` là chơi được, không cần cài đặt hay kết nối mạng.

## Điểm kỹ thuật

- **Đồ hoạ:** Three.js, hiệu ứng phát sáng (bloom), mặt đường ướt phản chiếu thành phố, trời mưa.
- **Thành phố dựng bằng code:** nhà, biển hiệu, xe và cây đều do code tạo ra, không dùng file ảnh hay mô hình 3D có sẵn.
- **Bối cảnh Hà Nội:** Hồ Gươm với Tháp Rùa và cầu Thê Húc, Nhà Thờ Lớn, chợ Đồng Xuân, Cột cờ, phố cổ (bản đồ tưởng tượng, không theo tỉ lệ thật).
- **GPS:** tìm đường ngắn nhất bằng thuật toán A* (`src/route.js`).
- **Giao thông:** xe tự lái giữ khoảng cách, dừng đèn đỏ, rẽ ở ngã tư, tự gỡ kẹt (`src/traffic.js`).
- **Vật lý xe máy:** quán tính, trượt đuôi, đường trơn khi mưa (`src/player.js`).
- **Âm thanh:** tổng hợp bằng Web Audio (`src/audio.js`).
- **Hiệu năng:** gộp hình và vẽ theo lô (instancing), tự giảm chất lượng khi máy yếu.

## Sửa và đóng gói lại

```
npm install
npm run build
```

Bản 2D đầu tiên nằm ở `ban-2d.html`.

Dự án được làm cùng Claude (AI).

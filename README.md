# PIXEL TFT — Đấu Trường Chân Lý Pixel

Dự án mô phỏng **Teamfight Tactics (TFT)** của Riot Games theo phong cách **Pixel Art 16-bit**, hỗ trợ cả **Chơi Đơn (1 vs 7 Bot)** và **Chơi Online 2–10 người không cần server riêng (WebRTC P2P)**.

## Tính năng nổi bật

- **Bàn cờ lục giác 8×7 (4 hàng ta / 4 hàng địch) + Hàng chờ 9 ô** kèm kéo-thả mượt mà.
- **16 Tướng lấy cảm hứng từ LMHT/TFT** (bậc 1–5 vàng): Garen, Vayne, Darius, Annie, Shen, Zed, Swain, Ashe, Lux, Katarina, Yasuo, Jinx, Leona, Akali, Mordekaiser, Aurelion Sol — mỗi tướng có **ảnh đại diện pixel art tạo bằng AI**, **sprite pixel art có animation chiến đấu**, và **kỹ năng riêng biệt**.
- **9 Tộc / Hệ**: Demacia, Noxus, Ionia, Tinh Tú, Tiên Phong, Đấu Sĩ, Xạ Thủ, Sát Thủ, Pháp Sư với cơ chế kích mốc và Sát Thủ nhảy ra tuyến sau.
- **Hệ thống 6 mảnh trang bị → 21 trang bị hoàn chỉnh**: Kéo hoặc nhấp lắp lên tướng, tự động ghép khi đặt 2 mảnh lên cùng 1 tướng, có xem trước công thức và Sổ Tay ghép đồ.
- **15 Lõi Công Nghệ (Augments)** 3 bậc Bạc / Vàng / Kim Cương ở các vòng 2-1, 3-2, 4-2 kèm 1 lượt đổi miễn phí mỗi lõi.
- **Vòng Quái PvE rớt Hộp Chiến Lợi Phẩm** (Lính, Người Đá Krug, Sói Hắc Ám, Chim Biến Dị) rớt vàng, mảnh trang bị hoặc tướng.
- **Chơi Online 2–10 người (WebRTC P2P)**: Tạo phòng bằng mã 4 ký tự, gửi link mời `?room=XXXX`, chat phòng chờ, tự bù Bot AI nếu thiếu người, ghép cặp đấu đội hình thật và **Soi nhà bạn bè (Scouting)**.
- **Bảng Sát Thương trực tiếp** (Vật lý / Phép / Chuẩn, Chống chịu, Hồi máu) & **Âm thanh Retro Chiptune** (Web Audio API).

---

## Cách chơi nhiều người (2–10 người qua mạng)

### Bước 1: Đưa game lên web (chỉ cần làm 1 lần)
1. Vào https://app.netlify.com/drop
2. Kéo-thả thư mục `D:\hoangqv\pixel-tft\dist` vào khung upload.
3. Nhận đường link công khai (ví dụ: `https://pixel-tft-xxx.netlify.app`).

### Bước 2: Chủ Phòng tạo phòng & mời bạn bè
1. Mở đường link web game → bấm **👑 TẠO PHÒNG (8–10 NGƯỜI)**.
2. Nhập tên của bạn, chọn cỡ phòng (**4 / 6 / 8 / 10 người**), chọn có **Bù Bot AI** cho các slot trống hay không → bấm **▶ TẠO PHÒNG NGAY**.
3. Bấm **🔗 Copy Link Mời** (hoặc **Copy Mã** 4 ký tự) gửi vào nhóm Zalo / Discord / Messenger.

### Bước 3: Bạn bè vào phòng & chiến đấu
1. Bạn bè chỉ cần bấm thẳng vào **Link Mời** (mã phòng được điền sẵn) hoặc mở link web → bấm **🔗 VÀO PHÒNG BẰNG MÃ** → nhập tên & mã 4 ký tự → bấm **▶ VÀO PHÒNG NGAY**.
2. Trong phòng chờ mọi người có thể chat và xem danh sách đã vào đủ chưa. Khi sẵn sàng, **Chủ Phòng** bấm **▶ BẮT ĐẦU TRẬN ĐẤU**.
3. **Trong trận Online:**
   - Mọi người đồng bộ cùng vòng đấu (1-1 đến 1-3 đánh Quái PvE, từ 2-1 bắt đầu chọn Lõi & ghép cặp đấu PvP đội hình thật của nhau!).
   - Ở giai đoạn Chuẩn bị, bấm **SẴN SÀNG** trên thanh trên cùng — khi tất cả người chơi còn sống đều bấm Sẵn sàng, giao tranh sẽ bắt đầu ngay không cần đợi hết giờ.
   - Mở tab **🏆 LOBBY** bên phải → bấm biểu tượng **👁️** cạnh tên bạn bè để **Soi đội hình** trực tiếp!
   - *(Lưu ý: Chủ Phòng không nên đóng tab trình duyệt giữa trận vì máy Chủ Phòng giữ vai trò điều phối đồng bộ vòng đấu cho cả phòng).*

---

## Cách chạy cục bộ trên máy

- **Chơi ngay:** Nhấp đúp `run-pixel-tft.bat` rồi mở http://localhost:5173 (có thể mở 2 tab trình duyệt để tự test chế độ nhiều người!).
- **Build lại `dist/` (không cần cài Node.js):** Nhấp đúp `build-dist.bat`.

## Phím tắt

- `D`: Đổi cửa hàng (2 vàng)
- `F`: Mua XP (4 vàng)
- `E`: Bán tướng đang chọn
- `Space`: Đấu ngay (Chơi đơn) / Sẵn sàng (Online)
- `Esc`: Hủy chọn / Đóng cửa sổ

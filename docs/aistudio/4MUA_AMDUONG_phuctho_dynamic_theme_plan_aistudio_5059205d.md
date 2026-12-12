# Kế Hoạch Nâng Cấp Hệ Thống Giao Diện Động Đa Chủ Đề & Mobile-First (AI Studio Plan)

Tài liệu này mô tả kiến trúc Frontend, bộ Design Tokens (CSS Variables), trải nghiệm ưu tiên Smartphone (Mobile-First) và hệ thống Backend lập lịch xoay vòng chủ đề tự động cho website **Thực Dưỡng Phúc Thọ**.

---

## 1. Mục Tiêu & Nguyên Tắc Thiết Kế

* **Chủ đề tích hợp (3 Hệ quy chiếu):**
  1. **Tứ Quý:** Xuân – Hạ – Thu – Đông.
  2. **Tứ Đại:** Đất – Nước – Gió – Lửa.
  3. **Âm Dương – Ngũ Hành:** Quân Bình Âm Dương, Kim, Mộc, Thủy, Hỏa, Thổ.
* **Cảm giác thị giác (Aesthetic Guardrails):** Mọi chủ đề đều phải giữ tinh thần **nhẹ nhàng, ấm áp, thuận tự nhiên**. Tuyệt đối không dùng màu neon chói hoặc nền tối gắt làm giảm cảm giác ngon miệng của thực phẩm thực dưỡng. Card sản phẩm luôn giữ nền trắng/kem sáng để ảnh món ăn trung thực màu sắc; độ tương phản chữ luôn đạt chuẩn **WCAG >= 4.5:1**.
* **Chuyển cảnh mượt mà (Gentle Transition):** Khi đổi chủ đề, toàn bộ màu nền, viền, nút bấm và họa tiết nền chuyển dần trong `1.2s ease-in-out` bằng CSS Custom Properties (`[data-theme="..."]`), không giật trang, không reload.
* **Ưu tiên Smartphone (Mobile-First):** Thiết kế từ màn hình `360px–430px` trước, tối ưu vùng ngón cái (thumb-zone), sau đó mở rộng lên Tablet và Desktop.

---

## 2. Bộ Design Tokens Cho Các Chủ Đề (CSS Variables)

Toàn bộ giao diện sử dụng chung 6 biến màu cốt lõi để AI Studio chỉ cần thay đổi thuộc tính `data-theme` trên thẻ `<html>`:

* `--bg-page`: Màu nền tổng thể (luôn dịu mắt).
* `--bg-surface`: Màu nền khối phụ / header / thanh cam kết.
* `--color-primary`: Màu chủ đạo (Header/Top bar, tiêu đề lớn, icon).
* `--color-accent`: Màu nút CTA (*Mua ngay*, badge nổi bật).
* `--text-main`: Màu chữ chính (tương phản cao).
* `--ambient-motif`: Họa tiết SVG/Gradient siêu nhẹ (độ mờ `3%–6%`) ở góc banner hoặc nền.

### Bảng Token Nhóm 1: Tứ Quý (Xuân – Hạ – Thu – Đông)

| Mã Theme (`data-theme`) | Tên hiển thị | `--bg-page` | `--bg-surface` | `--color-primary` | `--color-accent` | Sắc thái & Họa tiết nhẹ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `season-spring` | **Xuân Khởi Sinh** | `#F6F9F4` | `#EBF3E8` | `#2D6A4F` | `#D97736` | Xanh mạ non dịu, điểm nhấn hoa mai/lá non mờ nhẹ |
| `season-summer` | **Hạ Nắng Ấm** | `#FDFBF5` | `#F9F2E2` | `#8C4A27` | `#C85A32` | Vàng nắng rơm ấm, ánh sáng dịu như nắng sớm |
| `season-autumn` | **Thu An Hòa** | `#FAF6F0` | `#F2E9DC` | `#6B4423` | `#B85D19` | Nâu hổ phách & vàng lúa chín, cảm giác sum vầy |
| `season-winter` | **Đông Ấm Áp** | `#F7F5F2` | `#EDE8E1` | `#3B4252` | `#A64B2A` | Xám ấm & đỏ đất nung, gợi tách trà nóng ngày đông |

### Bảng Token Nhóm 2: Tứ Đại (Đất – Nước – Gió – Lửa)

| Mã Theme (`data-theme`) | Tên hiển thị | `--bg-page` | `--bg-surface` | `--color-primary` | `--color-accent` | Sắc thái & Họa tiết nhẹ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `element-earth` | **Đất Mẹ Vững Chãi** | `#F8F5F0` | `#EFE8DC` | `#5C4033` | `#B5651D` | Nâu đất phù sa & màu gạo lứt, vân đất gốm nhẹ |
| `element-water` | **Nước Nguồn Tinh Khiết** | `#F4F8FA` | `#E6F0F5` | `#1D4E68` | `#2A7B9B` | Xanh lam nhạt thanh mát, gợn sóng nước tĩnh lặng |
| `element-wind` | **Gió Lành Thư Thái** | `#F5F8F7` | `#E9F0EE` | `#3D635B` | `#6B8E4E` | Xanh bạc hà/khói sương nhẹ, đường nét thoáng rộng |
| `element-fire` | **Lửa Bếp Ấm Nồng** | `#FCF7F4` | `#F7EAE2` | `#7A2E1D` | `#C84B31` | Cam đất nung & hồng đào ấm, gợi bếp lửa gia đình |

### Bảng Token Nhóm 3: Âm Dương – Ngũ Hành

| Mã Theme (`data-theme`) | Tên hiển thị | `--bg-page` | `--bg-surface` | `--color-primary` | `--color-accent` | Sắc thái & Triết lý Thực dưỡng |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `wuxing-balance` | **Quân Bình Âm Dương** | `#F7F4EE` | `#ECE6DA` | `#1E4D3B` | `#C85A32` | Chủ đề mặc định khi tắt tự động; hài hòa Âm – Dương |
| `wuxing-kim` | **Hành Kim (Thu Liễm)** | `#F8F8F6` | `#EEEEEC` | `#4A5568` | `#B7791F` | Trắng ngà & vàng đồng nhạt, tinh gọn, thanh khiết |
| `wuxing-moc` | **Hành Mộc (Sinh Trưởng)** | `#F4F8F3` | `#E6EFE4` | `#276749` | `#C05621` | Xanh lục tự nhiên, hỗ trợ rau củ & ngũ cốc |
| `wuxing-thuy` | **Hành Thủy (Tàng Trữ)** | `#F3F6F9` | `#E4EBF2` | `#234E70` | `#8C583A` | Xanh chàm trầm ấm, tĩnh tại, cân bằng vị mặn tự nhiên |
| `wuxing-hoa` | **Hành Hỏa (Ấm Áp)** | `#FDF6F4` | `#F8E8E3` | `#822727` | `#DD6B20` | Đỏ gạch dịu & cam ấm, kích thích vị giác lành mạnh |
| `wuxing-tho` | **Hành Thổ (Dưỡng Tỳ)** | `#FAF6EC` | `#F3EBD8` | `#744210` | `#B75E24` | Vàng đất ấm & màu hạt kê, trung tâm nuôi dưỡng tỳ vị |

---

## 3. Thiết Kế Full Responsive & Ưu Tiên Smartphone (Mobile-First)

### Quy chuẩn Breakpoints
* **Mobile (`< 640px` — Ưu tiên thiết kế gốc):**
  * **Header gọn nhẹ:** Chỉ giữ Logo (trái), Icon Tìm kiếm mở rộng (giữa), Icon Giỏ hàng + Badge (phải). Thanh tìm kiếm luôn hiển thị dạng pill dưới Header để người dùng gõ bằng 1 tay.
  * **Thanh Điều Hướng Đáy (Sticky Bottom Bar):** Cố định dưới đáy màn hình (`height: 60px + env(safe-area-inset-bottom)`), gồm 4 nút trong tầm ngón cái: `Trang chủ` | `Danh mục` | `Tư vấn Zalo` | `Giỏ hàng`.
  * **Lưới sản phẩm Mobile:** Cố định **2 cột** (`grid-template-columns: repeat(2, 1fr); gap: 12px`), ảnh vuông `1:1`, nút `+ Thêm` có vùng chạm tối thiểu `44x44px`.
  * **Trang chi tiết sản phẩm (PDP) trên Mobile:** Gallery ảnh vuốt ngang (Swipe Carousel), cụm nút `Mua ngay` / `Thêm vào giỏ` ghim cố định ở thanh đáy khi cuộn trang; 4 Tab nội dung chuyển thành dạng **Accordion (Đóng/Mở dọc)** để tránh cuộn ngang khó bấm.
  * **Hiệu năng Mobile:** Tắt hiệu ứng hạt rơi phức tạp trên thiết bị yếu hoặc khi `prefers-reduced-motion: reduce`; chỉ dùng CSS `opacity` và `transform` để đạt 60fps.
* **Tablet (`640px – 1023px`):** Ẩn Bottom Bar, chuyển sang Header đầy đủ, lưới sản phẩm **3 cột**, bộ lọc dạng Drawer trượt từ bên trái.
* **Desktop (`>= 1024px`):** Lưới sản phẩm **4 cột**, bộ lọc cố định bên trái trang danh mục (`260px`), tối đa độ rộng khung nội dung `1280px` căn giữa.

---

## 4. Kiến Trúc Backend & Hệ Thống Lập Lịch Xoay Vòng

### A. Mô hình dữ liệu cấu hình (Database Schema / JSON Config)

Backend lưu một bản ghi cấu hình duy nhất (`theme_scheduler_config`) với các trường:

```json
{
  "enabled": true,
  "default_theme": "wuxing-balance",
  "mode": "interval",
  "interval_unit": "minutes",
  "interval_value": 30,
  "start_anchor": "2026-12-06T00:00:00+07:00",
  "timezone": "Asia/Ho_Chi_Minh",
  "rotation_queue": [
    "season-spring",
    "season-summer",
    "season-autumn",
    "season-winter",
    "element-earth",
    "element-water",
    "element-wind",
    "element-fire",
    "wuxing-kim",
    "wuxing-moc",
    "wuxing-thuy",
    "wuxing-hoa",
    "wuxing-tho"
  ],
  "custom_schedules": [
    {
      "theme_id": "season-spring",
      "start_at": "2027-02-01T00:00:00+07:00",
      "end_at": "2027-02-28T23:59:59+07:00",
      "priority": 10
    }
  ],
  "allow_user_override": true,
  "updated_at": "2026-12-06T09:20:00+07:00"
}
```

### B. 3 Chế Độ Lập Lịch Trong Admin Backend

Trang quản trị (`/admin/theme-scheduler` — được bảo vệ bằng đăng nhập & phân quyền) cho phép Admin cấu hình trực quan:

1. **Công tắc Tổng (Master Switch):** `Bật / Tắt` chế độ tự động đổi giao diện. Khi **Tắt**, toàn bộ website lập tức quay về `default_theme` (`Quân Bình Âm Dương`).
2. **Chế độ 1 — Xoay vòng theo chu kỳ (Interval Rotation):**
   * Cho phép nhập số nguyên + chọn đơn vị: **Phút** (ví dụ: 5 phút, 15 phút, 30 phút), **Giờ** (ví dụ: 2 giờ, 6 giờ, 12 giờ), hoặc **Ngày** (ví dụ: 1 ngày, 7 ngày).
   * Thuật toán tính toán thuần xác định (Deterministic) dựa trên `now - start_anchor`: mọi người dùng truy cập cùng thời điểm đều thấy cùng một chủ đề, không cần cron job nặng để ghi DB liên tục.
   * Công thức: `index = Math.floor((nowMs - anchorMs) / intervalMs) % rotation_queue.length`.
3. **Chế độ 2 — Theo Khung Giờ Sinh Học (Circadian Day-Part):**
   * `05:00 – 10:59`: Xuân / Hành Mộc (Khởi đầu tươi mới).
   * `11:00 – 14:59`: Hạ / Hành Hỏa (Năng lượng ấm áp).
   * `15:00 – 18:59`: Thu / Hành Thổ (Dịu dàng, cân bằng).
   * `19:00 – 04:59`: Đông / Hành Thủy (An tĩnh, thư giãn mắt buổi tối).
4. **Chế độ 3 — Theo Lịch Ngày Giờ Cụ Thể (Calendar / Campaign Override):**
   * Admin chọn khoảng ngày giờ bắt đầu (`start_at`) và kết thúc (`end_at`) cho các dịp đặc biệt (ví dụ: Tết Nguyên Đán tự khóa `season-spring`, Rằm/Mùng 1 khóa `wuxing-balance`). Chế độ này có độ ưu tiên cao nhất (`priority`).
5. **Quản lý danh sách xoay vòng & Xem trước (Live Preview):**
   * Cho phép kéo thả sắp xếp thứ tự hoặc tick bật/tắt từng chủ đề trong `rotation_queue`.
   * Có nút **"Xem trước chủ đề này"** và **"Áp dụng ngay"** trong Admin.

### C. API Endpoints & Đồng Bộ Thời Gian Thực (Real-time Sync)

| Method & Endpoint | Vai trò | Chi tiết xử lý |
| :--- | :--- | :--- |
| `GET /api/public/theme-state` | Frontend lấy trạng thái hiện tại | Trả về `active_theme`, `next_switch_at` (timestamp lần đổi kế tiếp), `transition_ms: 1200`, `enabled`. |
| `PUT /api/admin/theme-config` | Admin lưu lịch & bật/tắt | Validate dữ liệu (`interval_value >= 1`), lưu DB, xóa cache Redis (nếu có) và phát sự kiện cập nhật. |
| `GET /api/public/theme-stream` | Đồng bộ tức thì (SSE) | Server-Sent Events hoặc WebSocket đẩy lệnh đổi theme ngay khi Admin bấm lưu hoặc khi đến mốc phút/giờ mới. |

**Cơ chế tự động chuyển trên Frontend (Không cần F5):**
* Khi mở trang, Frontend đọc `active_theme` và `next_switch_at` từ API `GET /api/public/theme-state`.
* Đặt một `setTimeout` chính xác đến thời điểm `next_switch_at` để tự động chuyển `document.documentElement.setAttribute('data-theme', nextTheme)` kèm hiệu ứng mờ dần ấm áp (`1.2s`).
* Nếu `allow_user_override = true`, khách hàng vẫn có thể bấm vào một nút nhỏ tinh tế ở Footer hoặc Top bar (*"Sắc thái hiện tại: Thu An Hòa"*) để tự chọn chủ đề yêu thích (lưu vào `localStorage`, tự reset khi hết phiên).

---

## 5. Checklist Nghiệm Thu Cho AI Studio

* [ ] Đầy đủ 14 chủ đề thuộc 3 nhóm (Xuân/Hạ/Thu/Đông, Đất/Nước/Gió/Lửa, Âm Dương/Kim/Mộc/Thủy/Hỏa/Thổ) với bảng màu nhẹ nhàng, ấm áp, tương phản đạt chuẩn đọc chữ.
* [ ] Chuyển đổi giữa các chủ đề mượt mà (`1.2s`), không nhấp nháy màn hình trắng, không làm lệch màu ảnh sản phẩm.
* [ ] Giao diện Mobile (`375px`) hiển thị chuẩn 2 cột, có Sticky Bottom Bar trong tầm ngón cái, PDP tab chuyển thành Accordion, nút CTA dễ bấm (`>= 44px`).
* [ ] Trang Admin có công tắc Bật/Tắt tổng, chọn danh sách xoay vòng, và thiết lập chu kỳ theo **Phút / Giờ / Ngày** hoặc **Ngày-Giờ cụ thể** hoạt động chính xác theo múi giờ `Asia/Ho_Chi_Minh`.
* [ ] Đang mở trang trên trình duyệt, khi đến đúng phút/giờ cấu hình (hoặc khi Admin bấm tắt/đổi), giao diện Frontend tự động chuyển sắc thái mà không cần tải lại trang.

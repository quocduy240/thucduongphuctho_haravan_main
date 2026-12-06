# Kế Hoạch Nâng Cấp Website Thực Dưỡng Phúc Thọ (AI Studio Implementation Plan)

Tài liệu này là bản đặc tả thiết kế giao diện (Wireframe), nội dung chuẩn thực dưỡng (Copywriting) và yêu cầu kỹ thuật (Technical Specs) dùng để triển khai nâng cấp website **https://phucthoharavan.duyvo.win/** trên Google AI Studio hoặc cho đội ngũ phát triển.

---

## 1. Thông Tin Thương Hiệu & Định Hướng Thiết Kế

* **Tên thương hiệu:** Thực Dưỡng Phúc Thọ (`HỘ KINH DOANH CỬA HÀNG PHÚC THỌ`)
* **GPKD:** `089185004882` cấp ngày `23/10/2025` tại Phòng Kinh Tế Thành phố Hồ Chí Minh
* **Địa chỉ:** Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh
* **Hotline / Zalo:** `0767.518.592` – `0858.816.070`
* **Email:** `thucduonghiendaiphuctho@gmail.com`
* **Tông màu chủ đạo (Palette):**
  * **Chính (Primary):** Xanh rừng sâu `#1E4D3B` (tạo cảm giác tự nhiên, tin cậy, chữa lành).
  * **Nền phụ (Surface):** Màu gạo lứt/kem ấm `#F7F4EE` (giảm mỏi mắt, gợi chất liệu hữu cơ).
  * **Nhấn (Accent / CTA):** Cam đất ấm `#C85A32` (dùng cho nút *Mua ngay*, badge giảm giá, thanh freeship).
  * **Chữ (Text):** Than chì `#22252A` (nội dung chính) và `#5C646D` (mô tả phụ).
* **Typography:** Font không chân hiện đại, hỗ trợ tiếng Việt tốt cho UI (`Be Vietnam Pro` hoặc `Inter`) kết hợp font có chân nhẹ cho tiêu đề lớn (`Lora` hoặc `Merriweather`) để tăng cảm giác truyền thống, an lành.

---

## 2. Các Lỗi Hiện Tại BẮT BUỘC Khắc Phục Ngay

Trước khi xây dựng tính năng mới, AI Studio cần xử lý triệt để các lỗi đang tồn tại trên trang hiện tại:

1. **Bảo mật & Quyền truy cập:**
   * Gỡ bỏ hoàn toàn nút **Quản trị** trên Top bar và liên kết **Quản trị Haravan (`/admin`)** ở cột *Liên kết* dưới Footer.
   * Tách trang quản trị sang đường dẫn bảo mật có xác thực (Auth Guard / RBAC), không hiển thị với khách vãng lai.
2. **Làm sạch Điều hướng & Dữ liệu lỗi thời:**
   * Gỡ bỏ mục **Khuyến Mãi 30/04/2026** (đã quá hạn) khỏi menu chính và menu thả xuống.
   * Sửa menu con *Thực Phẩm Thực Dưỡng*: bỏ mục lặp lại chính nó, bỏ liên kết *Trang chủ* khỏi danh sách danh mục, sửa lỗi khoảng trắng dư (`Thực Phẩm Dinh Dưỡng Ăn Liền (Cháo, Súp, Bún ăn liền...)`).
   * Xóa icon **Google+ (`G+`)** ở Footer vì nền tảng đã ngừng hoạt động.
3. **Sửa lỗi Hiển thị & Chồng lấn (UI Collisions):**
   * **Chữ đè ảnh:** Không dùng ảnh nền có sẵn chữ thiết kế (Hero Banner và các thẻ *Gạo Sạch Hữu Cơ*, *Thức Uống Dưỡng Sinh*). Dùng ảnh chụp sạch 100% và render chữ bằng HTML/CSS kèm lớp phủ gradient tối nhẹ (`linear-gradient`) để đảm bảo độ tương phản WCAG >= 4.5:1.
   * **Nút nổi che chữ:** Gom cụm nút nổi (Gọi điện, Zalo, Email, Chat) thành 1 nút bong bóng thu gọn ở góc dưới bên phải (`z-index: 40`), thêm `padding-bottom` hoặc giới hạn chiều rộng vùng chữ để không bao giờ che nội dung ở khối *Về chúng tôi*, mô tả sản phẩm và Footer.
   * **Toast che Header:** Đổi vị trí thông báo *"Đã thêm sản phẩm vào giỏ hàng"* sang góc dưới bên trái hoặc ngay dưới thanh Header để không che nút *Tài khoản* và *Giỏ hàng*.
   * **Ảnh watermark & Tỷ lệ ảnh:** Thay ảnh có logo ngôi sao Gemini AI ở khối *Về chúng tôi* bằng ảnh thật cửa hàng/nguyên liệu. Ép toàn bộ thẻ sản phẩm về tỷ lệ `aspect-ratio: 1 / 1` (`object-fit: cover` hoặc `contain` trên nền trắng đồng nhất).

---

## 3. Bộ Khung Cấu Trúc Lại Trang Chủ (Homepage Blueprint)

Thiết kế theo thứ tự từ trên xuống dưới (Top-to-Bottom), tối ưu phễu **Nhận diện -> Tin tưởng -> Chọn theo nhu cầu -> Mua hàng**.

### Khối 1: Top Bar & Sticky Header
* **Top Bar (Nền `#1E4D3B`, chữ trắng):**
  * Trái: `Tư vấn thực dưỡng miễn phí: 0767.518.592 – 0858.816.070`
  * Phải: `Miễn phí vận chuyển cho đơn từ 500.000₫` | `Kiểm tra đơn hàng`
* **Sticky Header (Nền trắng, cao ~72px):**
  * Logo **PHÚC THỌ** (bên trái).
  * Thanh tìm kiếm lớn ở giữa: Placeholder `"Tìm gạo lứt, tương Tamari, trà dưỡng sinh hoặc theo nhu cầu..."`.
  * Menu chính: `Sản Phẩm` (Mega-menu sạch) | `Chọn Theo Nhu Cầu` | `Combo Liệu Trình` | `Cẩm Nang Sức Khỏe` | `Về Phúc Thọ` | `Liên Hệ`.
  * Góc phải: `Tài khoản` + Icon `Giỏ hàng` (kèm badge số lượng).

### Khối 2: Hero Carousel (3 Slides — Ảnh sạch, chữ HTML sắc nét)
* **Slide 1 (Định vị thương hiệu):**
  * **Tag nhỏ:** `THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ`
  * **Tiêu đề (H1):** `Ăn Lành Từ Tự Nhiên – Nuôi Dưỡng Thân Tâm An Thọ`
  * **Mô tả:** `Tuyển chọn hạt gạo sạch hữu cơ, gia vị ủ tự nhiên lâu năm và thức uống quân bình Âm – Dương cho bữa cơm gia đình khỏe mạnh mỗi ngày.`
  * **CTA Chính:** `KHÁM PHÁ SẢN PHẨM` | **CTA Phụ:** `TƯ VẤN CHỌN MÓN`
* **Slide 2 (Sản phẩm chủ lực):**
  * **Tiêu đề:** `Gạo Lứt Sạch Hữu Cơ – Giữ Trọn Lớp Cám Vàng Dinh Dưỡng`
  * **Mô tả:** `Canh tác an toàn, không thuốc trừ sâu, không chất bảo quản. Phù hợp cho người ăn thực dưỡng, người kiểm soát đường huyết và ăn chay trường.`
  * **CTA:** `XEM CÁC LOẠI GẠO SẠCH`
* **Slide 3 (Combo tiện lợi):**
  * **Tiêu đề:** `Bộ Khởi Đầu Thực Dưỡng 7 Ngày Cho Người Mới`
  * **Mô tả:** `Kết hợp sẵn gạo lứt, muối mè, tương Tamari và trà gạo lứt rang – kèm hướng dẫn nấu chuẩn tỷ lệ.`
  * **CTA:** `XEM COMBO TIẾT KIỆM`

### Khối 3: Thanh Cam Kết Niềm Tin (Trust Bar — 4 Cột)
Đặt ngay dưới Hero Banner trên nền `#F7F4EE`:

| Biểu tượng | Tiêu đề ngắn | Mô tả 1 dòng |
| :--- | :--- | :--- |
| Lá cây | **100% Thuận Tự Nhiên** | Không hóa chất bảo quản, không phẩm màu, không phụ gia tổng hợp. |
| Khiên kiểm định | **Nguồn Gốc Minh Bạch** | Đầy đủ hồ sơ vùng trồng, giấy kiểm định VSATTP và thông tin nhà sản xuất. |
| Chuyên gia | **Tư Vấn Thực Dưỡng 1-1** | Hỗ trợ chọn nguyên liệu và cách nấu phù hợp với từng thể trạng. |
| Giao hàng | **Giao Nhanh & Freeship** | Miễn phí vận chuyển toàn quốc cho đơn hàng từ 500.000₫. |

### Khối 4: Chọn Nhanh Theo Nhu Cầu Sức Khỏe (Solution-Based Grid — 4 Thẻ)
* **Tiêu đề khối:** `Bạn Đang Tìm Giải Pháp Thực Dưỡng Cho Ai?`
* **4 thẻ bấm vào lọc thẳng danh mục tương ứng:**
  1. **Người Mới Bắt Đầu:** *Gạo lứt dẻo dễ ăn, cháo/bún ăn liền, gia vị cơ bản.*
  2. **Kiểm Soát Đường Huyết & Tim Mạch:** *Gạo lứt huyết rồng, yến mạch, hạt dinh dưỡng ít đường.*
  3. **Thanh Lọc & Dưỡng Sinh Hằng Ngày:** *Trà bình minh, trà gạo lứt đậu đen, bột ngũ cốc.*
  4. **Gia Vị Ướp Ủ Tự Nhiên:** *Tương Tamari lâu năm, nước mắm thực dưỡng, muối hầm.*

### Khối 5: Danh Mục Nguyên Liệu Cốt Lõi (3 Thẻ Lớn)
* **Gạo Sạch Hữu Cơ:** `Hạt ngọc thuần khiết – Dẻo thơm, giữ trọn dưỡng chất tự nhiên` -> `[Xem ngay]`
* **Gia Vị Tự Nhiên:** `Ủ chượp truyền thống – Đậm đà vị ngọt thanh từ rau củ và đỗ tương` -> `[Xem ngay]`
* **Thức Uống Dưỡng Sinh:** `Ấm bụng, an thần – Bổ sung năng lượng lành mỗi sáng` -> `[Xem ngay]`

### Khối 6: Sản Phẩm Bán Chạy & Combo Liệu Trình
* Chia 2 Tab chuyển nhanh trên cùng 1 khu vực để trang chủ gọn hơn: Tab `Sản Phẩm Bán Chạy` và Tab `Combo Tiết Kiệm`.
* Lưới 4 cột (Desktop) / 2 cột (Mobile).
* **Cấu trúc mỗi Product Card (Chuẩn hóa 100%):**
  * Ảnh vuông `1:1` sắc nét (góc trên trái hiện badge `-10%` hoặc `Bán chạy`).
  * Tên sản phẩm tối đa 2 dòng (`line-clamp: 2`), viết hoa chữ cái đầu (Title Case), không bị cắt cụt giữa từ.
  * Nhãn phụ nhỏ 1 dòng: ví dụ `Túi 2kg • Cỏ May` hoặc `Phù hợp người mới`.
  * Giá bán nổi bật + Giá gốc gạch ngang (nếu giảm).
  * Nút bấm nhanh dưới thẻ: `[+ Thêm vào giỏ]`.

### Khối 7: Về Phúc Thọ & Chứng Nhận Chất Lượng (2 Cột Cân Đối)
* **Cột trái:** Ảnh chụp thật không gian cửa hàng/kệ hàng tại Bình Hưng (tuyệt đối không có watermark AI), kèm 2–3 ảnh nhỏ huy hiệu/giấy chứng nhận VSATTP có thể bấm phóng to.
* **Cột phải (Copywriting viết lại chuẩn mực, bỏ viết IN HOA toàn bộ):**
  * **Tiêu đề (H2):** `Thực Dưỡng Phúc Thọ – Gìn Giữ Bữa Ăn Lành Từ Tâm`
  * **Nội dung:**
    > Tại Phúc Thọ, chúng tôi tin rằng sức khỏe bền vững bắt đầu từ những hạt gạo sạch và chén cơm lành mỗi ngày. Với phương châm **"Ăn Lành – Hưởng Phúc – Sống Thọ"**, từng sản phẩm trên kệ đều được tuyển chọn khắt khe từ các vùng canh tác an toàn, ưu tiên quy trình ủ chượp tự nhiên, không chất bảo quản và minh bạch nguồn gốc.
    >
    > Dù bạn là người đã ăn thực dưỡng lâu năm hay mới bắt đầu làm quen với lối sống thuận tự nhiên, đội ngũ Phúc Thọ luôn sẵn sàng lắng nghe và đồng hành hướng dẫn bạn cách phối hợp món ăn quân bình nhất cho gia đình.
  * **Nút:** `TÌM HIỂU CÂU CHUYỆN PHÚC THỌ`

### Khối 8: Khách Hàng Nói Gì Về Phúc Thọ (Social Proof — 3 Thẻ)
Hiển thị 3 đánh giá thực tế dạng thẻ ngang, mỗi thẻ gồm: Số sao (`5/5`), Nội dung nhận xét ngắn, Tên khách hàng, Tag sản phẩm đã mua (ví dụ: *Đã mua Gạo lứt nâu Cỏ May 2kg*).

### Khối 9: Cẩm Nang Sức Khỏe (3 Bài Viết)
* Sử dụng ảnh chụp món ăn thực tế (không dùng chung 1 ảnh minh họa vector).
* Mỗi bài viết hiển thị: Ảnh `16:9` -> Tiêu đề -> Mô tả 2 dòng -> Tag thời gian đọc (`3 phút đọc`).

### Khối 10: Đăng Ký Nhận Tin & Footer 4 Cột
* **Thanh Newsletter:** `Nhận thực đơn thực dưỡng 7 ngày miễn phí qua Email` + Ô nhập email + Nút `ĐĂNG KÝ`.
* **Footer 4 cột:**
  1. **Giới Thiệu:** Thông tin Hộ kinh doanh, GPKD `089185004882`, **Logo Bộ Công Thương chính thức** có link xác thực `online.gov.vn`, 4 icon mạng xã hội hiện hành (`Facebook`, `Zalo`, `TikTok/Instagram`, `YouTube` — bỏ `G+`).
  2. **Thông Tin Liên Hệ:** Địa chỉ, Hotline, Email, Giờ mở cửa.
  3. **Hỗ Trợ Khách Hàng:** Chính sách đổi trả, Chính sách bảo mật, Chính sách vận chuyển, Chính sách kiểm hàng, Hướng dẫn thanh toán.
  4. **Danh Mục Sản Phẩm:** Các liên kết danh mục chính (tuyệt đối không có link `/admin`).

---

## 4. Bộ Khung Trang Chi Tiết Sản Phẩm Mẫu (PDP Blueprint + Copywriting)

Lấy sản phẩm thực tế trên hệ thống làm chuẩn: **Gạo Lứt Nâu Nguyên Cám Cỏ May (Túi 2kg)** (`SKU: PT-030-1`).

### Phần Trên (Above the Fold — Bố Cục 2 Cột 50/50)

#### Cột Trái: Bộ Sưu Tập Ảnh (Media Gallery)
* **Ảnh chính:** Tỷ lệ `1:1`, độ phân giải cao, cho phép zoom khi di chuột.
* **4 ảnh thumbnail bên dưới hoặc bên trái:** **Preload sẵn toàn bộ 4 ảnh** ngay khi mở trang để không bị lỗi ô trắng khi người dùng chưa bấm chuyển ảnh.
* **Badge nổi trên ảnh:** `Không biến đổi gen (Non-GMO)` | `Canh tác an toàn`.

#### Cột Phải: Khối Mua Hàng & Tư Vấn (Buy Box)
1. **Breadcrumb:** `Trang chủ / Gạo Sạch Hữu Cơ / Gạo Lứt Nâu Nguyên Cám Cỏ May (2kg)`
2. **Tiêu đề (H1):** `Gạo Lứt Nâu Nguyên Cám Cỏ May (Túi 2kg)` (viết hoa chuẩn Title Case).
3. **Dòng thông tin nhanh:** `Thương hiệu: CỎ MAY` | `Mã SKU: PT-030-1` | `Tình trạng: Còn hàng (16)` | `★ 4.9 (24 đánh giá)`
4. **Giá bán:** `110.000₫`
5. **Thanh nhắc Freeship động:**
   * Hiển thị thanh tiến trình: `"Mua thêm 390.000₫ nữa để được Miễn phí vận chuyển (Đơn từ 500.000₫)"`.
6. **Chọn quy cách & Số lượng:**
   * Phân loại: `[Túi 2kg]` (active)
   * Số lượng: `[-]` `1` `[+]`
7. **Cụm 2 Nút Hành Động (CTA):**
   * **Nút Chính (Nền `#C85A32`, chữ trắng):** `MUA NGAY` (chuyển thẳng đến trang thanh toán).
   * **Nút Phụ (Viền `#1E4D3B`, chữ `#1E4D3B`):** `THÊM VÀO GIỎ HÀNG`
8. **Khối Gợi Ý Mua Kèm Cho Đủ Liệu Trình (Cross-sell Box):**
   * Tiêu đề nhỏ: `Thường được nấu kèm để đạt vị quân bình:`
   * Checkbox tích chọn nhanh: `[ ] Muối Mè Đen Rang Sẵn (Hũ 200g) — 45.000₫`
   * Checkbox tích chọn nhanh: `[ ] Nước Tương Tamari Ủ Lâu Năm (250ml) — 95.000₫`
   * Nút nhỏ: `Thêm các món đã chọn vào giỏ`
9. **Hộp Tư Vấn Chuyên Sâu:**
   * `"Cần tư vấn cách ăn phù hợp với thể trạng (tiểu đường, dạ dày, ăn kiêng)? Gọi ngay 0767.518.592 hoặc chat Zalo để được hướng dẫn miễn phí."`

### Phần Dưới: Nội Dung Chi Tiết Dạng 4 Tab (Copywriting Chuẩn Thực Dưỡng)

Thay thế đoạn mô tả văn bản thuần dễ sai chính tả bằng 4 Tab rõ ràng:

#### Tab 1: Đặc Tính Thực Dưỡng & Công Dụng
* **Tính chất:** Gạo lứt nâu nguyên cám giữ nguyên lớp màng cám giàu chất xơ, vitamin nhóm B (B1, B6) và khoáng chất tự nhiên. Trong thực dưỡng, gạo lứt nâu là thực phẩm có tính **quân bình Âm – Dương** tốt nhất, dễ tiêu hóa và làm ấm tỳ vị.
* **Đặc điểm hạt cơm:** Hạt gạo màu nâu tự nhiên (sửa lỗi chính tả *"mà nâu"*), khi nấu chín cho cơm mềm dẻo vừa phải, thơm bùi đặc trưng, không bị khô cứng như một số dòng gạo lứt thông thường.
* **Đối tượng khuyên dùng:** Người ăn thực dưỡng hằng ngày, người mới bắt đầu chuyển từ gạo trắng sang gạo lứt, người cần kiểm soát đường huyết, người ăn chay trường và người lớn tuổi.

#### Tab 2: Hướng Dẫn Ngâm & Nấu Ngon Nhất
1. **Vo nhẹ:** Vo gạo 1 lần thật nhanh với nước sạch để loại bỏ bụi cám, tránh chà xát mạnh làm mất dưỡng chất lớp vỏ lụa.
2. **Ngâm gạo:** Ngâm gạo với nước ấm hoặc nước lọc trong **4 – 6 tiếng** (hoặc ngâm qua đêm) cùng một nhúm nhỏ muối hầm để hạt gạo mềm và giảm axit phytic, giúp dễ hấp thu hơn.
3. **Tỷ lệ nước:** Đong theo tỷ lệ **1 chén gạo : 1,8 – 2 chén nước** (điều chỉnh tăng/giảm tùy khẩu vị ăn mềm hay ráo).
4. **Cách nấu:** Nấu bằng nồi áp suất hoặc nồi cơm điện có chế độ *Brown Rice / Gạo lứt*. Sau khi nồi nhảy nút, ủ thêm 15–20 phút cho hạt cơm rền và dẻo.
5. **Cách ăn chuẩn thực dưỡng:** Nhai kỹ từng miếng cơm (khoảng 30–50 lần) trước khi nuốt, có thể rắc thêm 1 thìa nhỏ muối mè rang.

#### Tab 3: Nguồn Gốc & Chứng Nhận An Toàn
* **Thương hiệu:** Cỏ May (Đồng Tháp, Việt Nam).
* **Quy trình canh tác:** Lúa được trồng tại vùng nguyên liệu kiểm soát nghiêm ngặt, không sử dụng thuốc trừ sâu hóa học, không chất tẩy trắng và không chất bảo quản.
* **Tiêu chuẩn chất lượng:** Sản phẩm **không chứa Gluten**, đạt chuẩn an toàn thực phẩm **BRC (Châu Âu)** và sử dụng giống lúa **Non-GMO (Không biến đổi gen)** *(đã sửa chuẩn xác câu văn và dấu ngoặc bị sai trên bản cũ)*.
* **Bảo quản:** Đóng túi 2kg hút chân không tiện lợi. Bảo quản nơi khô ráo, thoáng mát; sau khi mở túi nên đậy kín hoặc bảo quản trong ngăn mát tủ lạnh để tránh mọt tự nhiên.

#### Tab 4: Đánh Giá & Hỏi Đáp (Reviews & Q&A)
* Hiển thị bộ lọc đánh giá theo số sao (`Tất cả`, `5 sao`, `Có hình ảnh`) và nút `Viết đánh giá của bạn`.
* Khối Hỏi Đáp nhanh (Q&A):
  * *Hỏi: Người bị đau dạ dày có ăn được gạo lứt nâu này không?* -> *Đáp: Có, nhưng nên ngâm đủ 6 tiếng, nấu thật mềm hoặc nấu thành cháo/cơm nát và nhai thật kỹ.*

### Khối Cuối Trang: Sản Phẩm Liên Quan
* Hiển thị 4–5 sản phẩm bổ trợ (ví dụ: *Gạo lứt huyết rồng*, *Muối mè*, *Tương Tamari*, *Trà gạo lứt đậu đen*) với tỷ lệ ảnh `1:1` đồng bộ.

---

## 5. Yêu Cầu Kỹ Thuật Cho AI Studio (Technical & DevOps Specs)

Khi sinh mã nguồn nâng cấp website, AI Studio cần tuân thủ các quy chuẩn kỹ thuật sau:

| Hạng mục | Yêu cầu kỹ thuật chi tiết |
| :--- | :--- |
| **Routing & SEO** | Chuyển từ Hash URL (`/#/products/...`) sang **History API / Clean URL** (`/products/gao-lut-nau-2kg`). Nếu dùng framework SPA, cấu hình SSR/SSG hoặc Pre-rendering; bổ sung `ScrollToTop` khi chuyển trang; gắn thẻ `meta description`, OpenGraph và Schema `Product` JSON-LD. |
| **Dynamic Filter** | Bộ lọc trang danh mục phải render động theo danh mục hiện tại. Ví dụ: danh mục *Gạo Sạch Hữu Cơ* chỉ hiện bộ lọc *Khối lượng*, *Thương hiệu*, *Khoảng giá*, *Nhu cầu*; **ẩn** bộ lọc *Dung tích (250ml/500ml/1000ml)* và sửa lỗi CSS tự tô xanh tùy chọn `500ml` khi chưa được chọn. |
| **Media Pipeline** | Chuyển đổi ảnh sang định dạng `WebP`, đặt `aspect-ratio: 1 / 1` cho mọi ảnh sản phẩm. Ảnh đầu tiên và 4 ảnh thumbnail trang chi tiết dùng `loading="eager"` kết hợp Skeleton UI để loại bỏ tình trạng ô trắng khi tải. |
| **Layout & Z-Index** | Cấm tuyệt đối chữ đè lên ảnh có chữ sẵn. Cụm nút liên hệ nổi gộp thành 1 nút Floating Action Button duy nhất ở góc dưới phải (`bottom: 24px; right: 24px; z-index: 40`), không che chữ ở mọi kích thước màn hình (`375px`, `768px`, `1280px`). |
| **Bảo mật & Vận hành** | Xóa hoàn toàn route/nút `/admin` khỏi giao diện public. Kiểm tra toàn bộ chính tả tiếng Việt, dấu câu và đảm bảo không còn banner/link khuyến mãi hết hạn. |

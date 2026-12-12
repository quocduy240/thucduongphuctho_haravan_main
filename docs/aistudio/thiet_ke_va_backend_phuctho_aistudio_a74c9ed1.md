# Bản Đặc Tả Tái Thiết Kế Website & Kiến Trúc Backend — Thực Dưỡng Phúc Thọ (Dành Cho Google AI Studio)

Tài liệu này phân tích chi tiết giao diện trực quan của [Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ](https://phuctho.myharavan.com/) và suy luận kiến trúc backend theo chuẩn nền tảng thương mại điện tử phổ biến tại Việt Nam (Haravan / Sapo), được biên soạn để đưa trực tiếp vào **Google AI Studio** nhằm tái xây dựng lại website giống bản gốc nhất có thể.

> **Lưu ý về độ chính xác dữ liệu:** Nội dung văn bản, danh mục, 14 sản phẩm mẫu, cấu trúc bố cục và liên kết được trích xuất trực tiếp từ [phuctho.myharavan.com](https://phuctho.myharavan.com/), trang danh mục [Gạo Sạch Hữu Cơ](https://phuctho.myharavan.com/collections/gao-sach-huu-co) và trang chi tiết [Gạo Lứt ST25 Export - túi 2kg](https://phuctho.myharavan.com/products/gao-lut-st25-export-tui-2kg). Các mã màu Hex và tên font là giá trị ước lượng sát nhất theo hiển thị thực tế; phần kiến trúc backend được suy luận theo mô hình thương mại điện tử Haravan tiêu chuẩn tại Việt Nam.

---

## 1. Thông Tin Thương Hiệu & Dữ Liệu Cốt Lõi

| Thuộc tính | Giá trị chính thức từ bản gốc |
| :--- | :--- |
| **Tên thương hiệu** | **PHÚC THỌ** (Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ) |
| **Phương châm (Slogan)** | `ĂN LÀNH - HƯỞNG PHÚC - SỐNG THỌ` |
| **Đơn vị pháp lý** | HỘ KINH DOANH CỬA HÀNG PHÚC THỌ |
| **Giấy phép kinh doanh** | GPKD số `089185004882` cấp ngày `23/10/2025` tại Phòng Kinh Tế Thành phố Hồ Chí Minh |
| **Địa chỉ** | Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh |
| **Hotline / Tư vấn** | `0767.518.592 - 0858.816.070` |
| **Email** | `thucduonghiendaiphuctho@gmail.com` |
| **Thông điệp Topbar** | `Liên hệ mua hàng : 0767.518.592 - 0858.816.070 Tư vấn miễn phí - nhiệt tình` |
| **Bản quyền Footer** | `Copyright © 2026 PHÚC THỌ.` (có thể bỏ hoặc giữ dòng `Powered by Haravan` tùy nhu cầu) |

---

## 2. Hệ Thống Thiết Kế (Design System)

### 2.1. Bảng màu (Color Palette)

| Vai trò | Mã màu tham khảo (Hex) | Vị trí áp dụng |
| :--- | :--- | :--- |
| **Primary Green** | `#00A63F` | Nền Topbar, Logo text `PHÚC THỌ`, nút Tìm kiếm, icon Tài khoản & Giỏ hàng, hover menu, nút CTA (`ĐĂNG KÝ`, `THÊM VÀO GIỎ`) |
| **Primary Green Hover** | `#008A34` | Trạng thái hover cho các nút CTA chính |
| **Text Navy (Primary)** | `#1E3A5F` | Chữ menu ngang, tiêu đề section, giá sản phẩm không giảm, văn bản khối "Về chúng tôi", tiêu đề Footer |
| **Text Dark (Body)** | `#252A2B` | Tên sản phẩm, nội dung mô tả chi tiết, chữ nhập liệu |
| **Text Muted** | `#939393` | Giá gốc gạch ngang, breadcrumb trang hiện tại, placeholder ô input |
| **Sale / Alert Red** | `#F94C43` | Badge giảm giá (`-4%`, `-67%`), giá khuyến mãi, giá tại trang chi tiết sản phẩm, số hotline ở thanh đăng ký nhận tin |
| **Surface White** | `#FFFFFF` | Nền trang chính, Header, Footer, thẻ sản phẩm, nút `XEM NGAY` trên banner |
| **Surface Light Gray** | `#F8F9FA` | Nền cột văn bản bên phải khối "Về chúng tôi" |
| **Surface Subtle Gray** | `#F2F2F2` | Nền thanh Breadcrumb, thanh "Đăng ký nhận tin" |
| **Border Gray** | `#E5E5E5` / `#EDEDED` | Viền ô tìm kiếm, đường kẻ phân cách Footer, đường kẻ đứt (dashed) trên trang chi tiết sản phẩm |

### 2.2. Typography & Spacing

* **Font Family:** `Quicksand` hoặc `Roboto` (Google Fonts hỗ trợ đầy đủ dấu tiếng Việt, nét tròn/đều, hiện đại, sans-serif).
* **Container Max-Width:** `1280px` (căn giữa, padding ngang `16px` trên mobile, `24px` trên desktop).
* **Phân cấp chữ:**
  * Logo dạng chữ: `28px–32px`, `font-weight: 800`, uppercase, `letter-spacing: 1px`, màu `#00A63F`.
  * Tiêu đề Section (`Sản phẩm mới`, `Sản phẩm bán chạy`, `SẢN PHẨM LIÊN QUAN`): `24px–28px`, `font-weight: 600–700`, căn giữa, màu `#1E3A5F`.
  * Menu điều hướng: `14px–15px`, `font-weight: 500`, màu `#1E3A5F`.
  * Tên sản phẩm trên card: `14px`, `font-weight: 500`, giới hạn 1 dòng (`text-overflow: ellipsis; white-space: nowrap; overflow: hidden`).
  * Giá sản phẩm trên card: `14px–15px`, `font-weight: 700`.
  * Tiêu đề sản phẩm trang chi tiết: `22px–24px`, `font-weight: 700`.
  * Giá trang chi tiết: `24px–26px`, `font-weight: 700`, màu `#F94C43`.

---

## 3. Phân Tích Bố Cục Từng Khu Vực (Storefront UI Blueprint)

### 3.1. Trang Chủ (`/`) — Từ Trên Xuống Dưới

1. **Topbar (Announcement Bar):**
   * Full-width, nền `#00A63F`, chiều cao `34px–38px`, chữ trắng `13px` căn giữa:
     `Liên hệ mua hàng : 0767.518.592 - 0858.816.070 Tư vấn miễn phí - nhiệt tình`
2. **Header 2 tầng (Desktop) & Sticky Header:**
   * **Tầng 1 (Main Header):** Nền trắng, chia 3 cụm (Flexbox):
     * *Trái:* Logo chữ **PHÚC THỌ** in hoa đậm màu `#00A63F`.
     * *Giữa:* Ô tìm kiếm lớn (chiều rộng ~45–50%): input trắng viền `#E5E5E5`, placeholder `"Tìm kiếm sản phẩm..."`, gắn liền nút icon kính lúp nền `#00A63F` bên phải (hỗ trợ live search dropdown).
     * *Phải:*
       * Cụm **Tài khoản**: Icon user trong vòng tròn viền `#00A63F` + 2 dòng chữ `"Đăng nhập / Đăng ký"` và `"Tài khoản của tôi v"` (bấm mở dropdown đăng nhập / khôi phục mật khẩu / tạo tài khoản).
       * Cụm **Giỏ hàng**: Icon túi xách viền `#00A63F` có badge số lượng (`0`) ở giữa + chữ `"Giỏ hàng"` (bấm mở mini-cart dropdown hiển thị danh sách sản phẩm, `TỔNG TIỀN`, 2 nút `Xem giỏ hàng` và `Thanh toán`).
   * **Tầng 2 (Navigation Bar):** Nền trắng, căn trái, 5 mục chính:
     1. `Khuyến Mãi`
     2. `Thực Phẩm Thực Dưỡng v` — hover đổi chữ sang `#00A63F`, mũi tên xoay lên `^`, mở dropdown nền trắng có bóng nhẹ gồm 6 danh mục con:
        * `Gạo Sạch Hữu Cơ`
        * `Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ`
        * `Bún Phở Mì Hủ Tíu Khô`
        * `Thực Phẩm Dinh Dưỡng Ăn Liền (Cháo, Súp, Bún ăn liền…)`
        * `Gia Vị Tự Nhiên`
        * `Thức Uống Dưỡng Sinh`
     3. `Cẩm Nang Sức Khỏe`
     4. `Liên Hệ`
     5. `Khuyến Mãi 30/04/2026`
   * **Sticky Header (khi cuộn trang xuống > 150px):** Thu gọn thành 1 thanh cố định trên cùng (`position: sticky; top: 0; z-index: 50; box-shadow`), nền trắng: Logo `PHÚC THỌ` bên trái, menu ngang ở giữa, 3 icon tối giản (Tìm kiếm, Tài khoản, Giỏ hàng có badge số) bên phải.
3. **Hero Slider (Full-Width):**
   * Ảnh banner ngang tràn toàn màn hình (tỉ lệ khoảng `16:6` đến `16:5` trên desktop), nút mũi tên điều hướng trái/phải (`‹` `›`) và chấm pagination.
   * Slide chính hiển thị nhận diện thương hiệu bên trái: *"Thực dưỡng PHÚC THỌ - Ăn Lành, Hưởng Phúc, Sống Thọ"*.
4. **Khối Banner Danh Mục Nổi Bật (3 cột ngang):**
   * Grid 3 cột đều nhau (`grid-cols-1 md:grid-cols-3 gap-4`), hiển thị 3 danh mục trọng điểm:
     1. **Gia Vị Tự Nhiên** -> nút `XEM NGAY` (trỏ về `/collections/gia-vi-tu-nhien` — khắc phục lỗi link 404 tên miền cũ ở bản gốc).
     2. **Gạo Sạch Hữu Cơ** -> nút `XEM NGAY` (trỏ về `/collections/gao-sach-huu-co`).
     3. **Thức Uống Dưỡng Sinh** -> nút `XEM NGAY` (trỏ về `/collections/thuc-uong-duong-sinh`).
   * Kiểu card: Ảnh nền tràn khung (tỉ lệ `4:3` hoặc `16:10`), phủ gradient tối ở cạnh dưới, tiêu đề chữ trắng + nút chữ nhật nền trắng chữ `#1E3A5F` (`XEM NGAY`), hiệu ứng zoom ảnh nhẹ khi hover.
5. **Khối "Sản phẩm mới" & Khối "Sản phẩm bán chạy":**
   * Tiêu đề căn giữa (`Sản phẩm mới`, `Sản phẩm bán chạy`).
   * Lưới **5 cột trên desktop**, 3 cột tablet, 2 cột mobile (`grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4`).
   * **Cấu trúc thẻ sản phẩm (Product Card):**
     * Không viền khung nặng, nền trắng tối giản.
     * Khung ảnh vuông (`aspect-square`), ảnh sản phẩm căn giữa (`object-contain` hoặc `object-cover`).
     * **Góc trên trái ảnh:** Badge giảm giá (ví dụ `-4%`, `-67%`, nền trắng, chữ `#F94C43`, font bold nhỏ) khi `compare_at_price > price`.
     * **Góc trên phải / dưới ảnh (tùy trạng thái quà tặng):** Icon quà tặng nhỏ cho sản phẩm có chương trình tặng kèm.
     * **Hover trên ảnh:** Hiện nút nhanh `Mua ngay` / thêm vào giỏ (hoặc overlay nhẹ).
     * **Bên dưới ảnh:** Tên sản phẩm (1 dòng cắt `...`), tiếp theo là hàng giá:
       * Không giảm giá: `352,000₫` màu `#1E3A5F`.
       * Có giảm giá: `2,400,000₫` màu `#F94C43` nằm cạnh `2,500,000₫` gạch ngang màu `#939393`.
6. **Khối "Về chúng tôi" (Split 50/50):**
   * Bố cục 2 cột ngang bằng nhau (`grid-cols-1 lg:grid-cols-2`), không khoảng cách giữa 2 cột:
     * *Cột trái:* Ảnh kệ hàng cửa hàng thực dưỡng có lớp phủ tối nhẹ, ở giữa/góc dưới đặt tiêu đề lớn màu trắng `Về chúng tôi` và nút chữ nhật trắng `XEM NGAY`.
     * *Cột phải:* Nền `#F8F9FA`, padding rộng (`48px`), đoạn văn bản in hoa màu `#1E3A5F`:
       * `CỬA HÀNG THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ`
       * `VỚI PHƯƠNG CHÂM : ĂN LÀNH - HƯỞNG PHÚC - SỐNG THỌ`
       * `CHÚNG TÔI CHUYÊN CUNG CẤP CÁC SẢN PHẨM THỰC DƯỠNG - THẢO DƯỢC - THỨC ĂN - THỨC UỐNG - GIA VỊ SẠCH HỮU CƠ CHẤT LƯỢNG UY TÍN - VỚI MONG MUỐN MANG ĐẾN CHO QUÝ KHÁCH HÀNG SỰ AN TÂM KHI ĐƯỢC DÙNG CÁC SẢN PHẨM ĐẢM BẢO SỨC KHỎE, CHỮA LÀNH TỰ NHIÊN !`
       * `CHÚNG TÔI LUÔN TRI ÂN SỰ TIN TƯỞNG ỦNG HỘ CỦA QUÝ KHÁCH DÀNH CHO CHÚNG TÔI !`
7. **Thanh "Đăng ký nhận tin" & Hotline:**
   * Thanh ngang full-width nền `#F2F2F2`, chia 3 phần trên desktop:
     * *Trái:* Icon phong bì + nhãn `Đăng ký nhận tin`.
     * *Giữa:* Input `"Nhập email của bạn"` nền trắng + nút `ĐĂNG KÝ` nền `#00A63F` chữ trắng.
     * *Phải:* Icon điện thoại nền tròn đen + chữ `"Hỗ trợ / Mua hàng:"` + hotline `0767.518.592 - 0858.816.070` màu đỏ `#F94C43`.
8. **Footer (4 cột):**
   * Nền trắng, padding trên dưới thoáng, chia 4 cột:
     1. **Giới thiệu:** Tên hộ kinh doanh, số GPKD, mô tả ngắn, huy hiệu xanh `"ĐÃ THÔNG BÁO BỘ CÔNG THƯƠNG"` và dãy 5 icon mạng xã hội viền vuông (Facebook, Twitter/X, Instagram, Google+, YouTube).
     2. **Thông tin liên hệ:** Địa chỉ (`Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh`), SĐT, Email kèm icon tương ứng.
     3. **Hỗ trợ:** Danh sách 5 liên kết chính sách (`Chính sách đổi trả`, `Chính sách bảo mật`, `Chính sách vận chuyển`, `Chính sách kiểm hàng`, `Chính sách thanh toán`).
     4. **Liên kết:** Cột liên kết nhanh (bản gốc hiện để trống; có thể bổ sung link danh mục chính hoặc fanpage).
   * Đường kẻ ngang mảnh `#EDEDED` và dòng bản quyền căn giữa ở đáy.
9. **Tiện ích nổi (Floating Widgets) & Popup:**
   * **Cụm nút liên hệ cố định góc dưới phải (xếp dọc):**
     * Nút **Gọi điện** (tròn đỏ `#E53935`, bấm gọi `tel:0767518592`).
     * Nút **Zalo** (tròn xanh dương `#0068FF`, mở chat Zalo).
     * Nút **Để lại lời nhắn** (tròn xanh ngọc `#00BFA5`, mở modal form tên/SĐT/email/lời nhắn + thông báo thành công tự đóng sau 5 giây).
     * Nút **Messenger** (tròn xanh dương lớn hơn ở vị trí thấp nhất).
   * **Popup Đăng ký nhận tin:** Bật lên sau vài giây vào trang (chỉ hiện 1 lần/session qua `sessionStorage`), bố cục 2 cột: ảnh bên trái, form nhập email + 3 mục quyền lợi (`Giảm giá sản phẩm`, `Sản phẩm mới`, `Sản phẩm bán chạy`) bên phải, nút đóng `×` tròn góc trên phải.
   * **Modal Thông báo khuyến mãi:** Hiện khi sản phẩm có chương trình mua kèm/tặng quà nhưng khách chưa chọn đủ số lượng (`Ở lại trang` / `Vẫn thêm vào giỏ hàng`).

### 3.2. Trang Danh Mục (`/collections/:handle`)

* **Breadcrumb:** Nền `#F2F2F2` (`Trang chủ / Danh mục / Gạo Sạch Hữu Cơ`).
* **Banner danh mục:** Ảnh ngang lớn full-width.
* **Bố cục 2 cột (`25%` / `75%`):**
  * **Sidebar bộ lọc bên trái:**
    * Cây danh mục sản phẩm có nút đóng/mở (`-` / `+`).
    * Bộ lọc **THƯƠNG HIỆU** (checkbox).
    * Bộ lọc **GIÁ SẢN PHẨM** (checkbox theo khoảng giá: Dưới 100.000₫, 100.000₫–300.000₫, 300.000₫–500.000₫, Trên 500.000₫).
    * Bộ lọc **DUNG TÍCH** (checkbox/tag).
    * Bộ lọc **KHỐI LƯỢNG** (dạng nút tag viền mảnh: `100gr`, `200gr`, `450gr`, `500gr`, `900gr`, `1kg`, `2kg`).
  * **Khu vực sản phẩm bên phải:**
    * Thanh tiêu đề danh mục (trái) + Dropdown sắp xếp (`Sản phẩm nổi bật`, `Giá: Tăng dần`, `Giá: Giảm dần`, `Tên: A-Z`, `Tên: Z-A`, `Cũ nhất`, `Mới nhất`, `Bán chạy nhất`) ở bên phải.
    * Lưới sản phẩm **4 cột trên desktop** (2 cột trên mobile) + phân trang (Pagination).

### 3.3. Trang Chi Tiết Sản Phẩm (`/products/:handle`)

* **Breadcrumb:** `Trang chủ / Thực Phẩm Thực Dưỡng / [Tên sản phẩm]`.
* **Bố cục 2 cột (`45%` / `55%`):**
  * **Cột trái (Gallery):** Dải ảnh thumbnail nhỏ xếp dọc bên trái + ảnh lớn bên cạnh (có sticky khi cuộn và icon kính lúp phóng to lightbox).
  * **Cột phải (Thông tin & Mua hàng):**
    * Tên sản phẩm đậm + mã SKU + tình trạng tồn kho (`Còn hàng` / `Hết hàng`).
    * Đường kẻ đứt mảnh (`border-dashed`).
    * Giá bán màu đỏ đậm `#F94C43` (kèm giá gốc gạch ngang và badge `-X%` nếu có).
    * Đường kẻ đứt mảnh.
    * Bộ chọn biến thể (nếu có nhiều quy cách khối lượng, ví dụ `450g` / `1kg`).
    * Bộ chọn số lượng (`-` | `1` | `+`) + nút lớn full-width nền `#00A63F` chữ trắng `THÊM VÀO GIỎ`.
    * Khu vực **Mô tả sản phẩm**: trình bày rõ các mục *Đặc tính*, *Bảo quản*, *Cách sử dụng*, *Nguồn gốc*, *Hạn sử dụng*, *Quy cách đóng gói*.
* **Bên dưới:** Khối `SẢN PHẨM LIÊN QUAN` (tiêu đề in hoa căn giữa, lưới **5 cột** trên desktop).

---

## 4. Dữ Liệu Sản Phẩm Mẫu (Trích Từ Trang Chủ Hiện Tại)

Dùng trực tiếp 14 sản phẩm thật dưới đây để seed dữ liệu ban đầu cho AI Studio:

| STT | Tên sản phẩm | Giá bán | Giá gốc | Giảm | Nhóm hiển thị | Danh mục suy luận |
| :--- | :--- | ---: | ---: | :---: | :--- | :--- |
| 1 | Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói) | 352,000₫ | — | — | Mới & Bán chạy | Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ |
| 2 | Bột Sắn Dây 460gr | 135,000₫ | — | — | Sản phẩm mới | Thức Uống Dưỡng Sinh |
| 3 | Bột Nêm Ngưu Báng 1kg | 198,000₫ | — | — | Mới & Bán chạy | Gia Vị Tự Nhiên |
| 4 | Bột Ngũ Cốc Tami Green 300gr | 198,000₫ | — | — | Sản phẩm mới | Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ |
| 5 | Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/H) | 2,400,000₫ | 2,500,000₫ | -4% | Sản phẩm mới | Thức Uống Dưỡng Sinh |
| 6 | GẠO LỨT NÂU NGUYÊN CÁM (2KG) | 110,000₫ | — | — | Sản phẩm mới | Gạo Sạch Hữu Cơ |
| 7 | Bột Nêm Ngưu Báng 450g | 99,000₫ | — | — | Sản phẩm bán chạy | Gia Vị Tự Nhiên |
| 8 | Bột Ngũ Cốc TAMI 900 G (18 G X 50 gói) | 318,000₫ | — | — | Sản phẩm bán chạy | Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ |
| 9 | Canh rong biển 1,2,3 Ngon 55g | 46,000₫ | 140,000₫ | -67% | Sản phẩm bán chạy | Thực Phẩm Dinh Dưỡng Ăn Liền |
| 10 | Cháo Gạo Lứt Rong Biển - Ly 45gr | 15,000₫ | — | — | Sản phẩm bán chạy | Thực Phẩm Dinh Dưỡng Ăn Liền |
| 11 | ĐẬU HÀ LAN HỮU CƠ MARKAL (xanh & vàng) 500G | 119,000₫ | — | — | Sản phẩm bán chạy | Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ |
| 12 | Đậu Lăng Đỏ Hữu Cơ C'Lavie 200g | 46,000₫ | — | — | Sản phẩm bán chạy | Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ |
| 13 | Gạo Lứt ST25 Export - túi 2kg | 98,000₫ | — | — | Sản phẩm bán chạy | Gạo Sạch Hữu Cơ |
| 14 | Gạo lứt tím than Export - 1kg | 60,000₫ | — | — | Sản phẩm bán chạy | Gạo Sạch Hữu Cơ |

---

## 5. Suy Luận Kiến Trúc Backend Chuẩn Haravan (Nền Tảng Bán Hàng VN)

Dựa trên đặc trưng vận hành của **Haravan** (và các nền tảng bán lẻ đa kênh phổ biến tại Việt Nam như Sapo, Nhanh.vn), backend được tổ chức theo mô hình **Multi-module Commerce Core** tách biệt rõ **Storefront API** (cho khách mua) và **Admin API** (cho chủ shop quản trị).

### 5.1. Kiến trúc tổng thể đề xuất

* **Frontend Storefront:** React + Vite + TypeScript + Tailwind CSS (chạy tốt trong Google AI Studio, hỗ trợ SSR/SEO hoặc deploy tĩnh lên Cloudflare Pages).
* **Admin Portal (`/admin`):** Quản lý sản phẩm, biến thể, tồn kho, danh mục, đơn hàng, khuyến mãi, bài viết, giao diện banner và khách hàng.
* **Backend API Layer:** RESTful JSON API (tương thích triển khai trên Cloudflare Workers + D1, Node.js/Express + PostgreSQL, hoặc Supabase).
* **Storage:** Lưu ảnh sản phẩm/banner trên Cloudflare R2 / S3 / Supabase Storage (có CDN + tối ưu WebP).

### 5.2. Thiết kế Cơ sở dữ liệu (Relational Schema — Chuẩn Haravan)

#### Nhóm 1: Danh mục & Sản phẩm (Catalog & Variants)

```sql
-- Bảng sản phẩm chính (tương đương Haravan Product)
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,          -- URL slug: gao-lut-st25-export-tui-2kg
  body_html TEXT,                       -- Mô tả chi tiết (Đặc tính, Bảo quản, Cách dùng...)
  vendor TEXT,                          -- Thương hiệu: TAMI, Markal, C'Lavie, Phúc Thọ...
  product_type TEXT,                    -- Loại sản phẩm
  tags TEXT,                            -- CSV tags phục vụ lọc: "huu-co,gao-lut,khong-duong"
  has_gift_promo INTEGER DEFAULT 0,     -- Hiển thị icon quà tặng trên Product Card
  is_new INTEGER DEFAULT 0,             -- Đưa vào khối "Sản phẩm mới"
  is_best_seller INTEGER DEFAULT 0,     -- Đưa vào khối "Sản phẩm bán chạy"
  status TEXT DEFAULT 'active',         -- active | draft | archived
  seo_title TEXT,
  seo_description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Bảng biến thể sản phẩm (Haravan luôn có ít nhất 1 variant cho mỗi product)
CREATE TABLE product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'Mặc định',        -- Ví dụ: "450g", "1kg", "Túi 2kg"
  sku TEXT UNIQUE,
  barcode TEXT,
  price INTEGER NOT NULL,               -- Đơn vị: VNĐ (số nguyên, không dùng float)
  compare_at_price INTEGER,             -- Giá gốc trước khi giảm (tính badge -X%)
  weight_grams INTEGER DEFAULT 0,       -- Phục vụ lọc KHỐI LƯỢNG & tính phí ship
  volume_ml INTEGER DEFAULT 0,          -- Phục vụ lọc DUNG TÍCH
  option1_label TEXT,                   -- Ví dụ: "Khối lượng"
  option1_value TEXT,                   -- Ví dụ: "500gr", "1kg"
  inventory_quantity INTEGER DEFAULT 0,
  inventory_policy TEXT DEFAULT 'deny', -- deny (hết hàng không cho mua) | continue
  position INTEGER DEFAULT 1
);

-- Bảng hình ảnh sản phẩm
CREATE TABLE product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  src TEXT NOT NULL,
  alt TEXT,
  position INTEGER DEFAULT 1
);

-- Bảng nhóm sản phẩm / danh mục (Haravan Collections)
CREATE TABLE collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,          -- gao-sach-huu-co, gia-vi-tu-nhien...
  description TEXT,
  banner_url TEXT,
  parent_id INTEGER REFERENCES collections(id) ON DELETE SET NULL,
  sort_order INTEGER DEFAULT 0,
  is_featured_banner INTEGER DEFAULT 0  -- 3 banner danh mục nổi bật trên trang chủ
);

CREATE TABLE product_collections (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  position INTEGER DEFAULT 0,
  PRIMARY KEY (product_id, collection_id)
);
```

#### Nhóm 2: Khách hàng, Giỏ hàng & Đơn hàng (Customers, Cart & Orders — Chuẩn VN)

```sql
CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  phone TEXT,
  full_name TEXT NOT NULL,
  password_hash TEXT,
  accepts_marketing INTEGER DEFAULT 0,
  orders_count INTEGER DEFAULT 0,
  total_spent INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Địa chỉ 3 cấp chuẩn giao nhận Việt Nam (Tỉnh/TP - Quận/Huyện - Phường/Xã)
CREATE TABLE customer_addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  district_code TEXT NOT NULL,
  district_name TEXT NOT NULL,
  ward_code TEXT NOT NULL,
  ward_name TEXT NOT NULL,
  street_address TEXT NOT NULL,
  is_default INTEGER DEFAULT 0
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT UNIQUE NOT NULL,      -- Ví dụ: PT20260001
  customer_id INTEGER REFERENCES customers(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  shipping_address_json TEXT NOT NULL,  -- Snapshot địa chỉ 3 cấp tại thời điểm đặt
  subtotal_price INTEGER NOT NULL,
  discount_amount INTEGER DEFAULT 0,
  shipping_fee INTEGER DEFAULT 0,
  total_price INTEGER NOT NULL,
  payment_method TEXT NOT NULL,         -- COD | BANK_TRANSFER_VIETQR | MOMO | VNPAY
  financial_status TEXT DEFAULT 'pending',      -- pending | paid | refunded | cancelled
  fulfillment_status TEXT DEFAULT 'unfulfilled',-- unfulfilled | packing | shipping | delivered | returned
  shipping_carrier TEXT,                -- GHN | GHTK | VIETTEL_POST | AHAMOVE | SELF_DELIVERY
  tracking_code TEXT,
  promo_code TEXT,
  customer_note TEXT,
  admin_note TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  variant_id INTEGER,
  title_snapshot TEXT NOT NULL,
  variant_title_snapshot TEXT,
  sku_snapshot TEXT,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  is_gift INTEGER DEFAULT 0             -- Đánh dấu dòng quà tặng từ khuyến mãi
);
```

#### Nhóm 3: Khuyến mãi, CMS, Menu & Chăm sóc khách hàng

```sql
-- Khuyến mãi & Quà tặng (hỗ trợ cả mã giảm giá và rule "Mua X tặng Y" như popup trên web)
CREATE TABLE promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,                   -- Ví dụ: "Khuyến Mãi 30/04/2026"
  code TEXT UNIQUE,                     -- Null nếu tự động áp dụng
  promo_type TEXT NOT NULL,             -- PERCENT | FIXED_AMOUNT | FREE_SHIPPING | BUY_X_GET_Y
  min_order_amount INTEGER DEFAULT 0,
  min_quantity INTEGER DEFAULT 1,       -- Trigger thông báo "Số lượng đặt chưa đủ..."
  discount_value INTEGER DEFAULT 0,
  gift_variant_id INTEGER REFERENCES product_variants(id),
  starts_at DATETIME,
  ends_at DATETIME,
  usage_limit INTEGER,
  usage_count INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1
);

-- Nội dung CMS: Cẩm Nang Sức Khỏe & Trang tĩnh (Về chúng tôi, 5 Chính sách)
CREATE TABLE articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  blog_handle TEXT NOT NULL,            -- cam-nang-suc-khoe
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,
  excerpt TEXT,
  body_html TEXT,
  cover_image TEXT,
  published_at DATETIME,
  is_published INTEGER DEFAULT 1
);

CREATE TABLE pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,                  -- Chính sách đổi trả, Chính sách bảo mật...
  handle TEXT UNIQUE NOT NULL,
  body_html TEXT,
  is_published INTEGER DEFAULT 1
);

-- Cấu hình giao diện & Leads (Đăng ký nhận tin, Để lại lời nhắn)
CREATE TABLE store_settings (
  key TEXT PRIMARY KEY,                 -- topbar_text, hero_slides, featured_banners, hotlines, zalo_url
  value_json TEXT NOT NULL
);

CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_type TEXT NOT NULL,              -- NEWSLETTER | CONTACT_MESSAGE
  full_name TEXT,
  email TEXT,
  phone TEXT,
  message TEXT,
  interests_json TEXT,                  -- ["Giảm giá sản phẩm", "Sản phẩm mới", "Sản phẩm bán chạy"]
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 5.3. Hệ thống REST API Endpoints

| Nhóm | Method & Endpoint | Chức năng chính |
| :--- | :--- | :--- |
| **Storefront** | `GET /api/storefront/home` | Trả về cấu hình Topbar, Hero slides, 3 banner danh mục, 10 sản phẩm mới, 10 sản phẩm bán chạy, nội dung Về chúng tôi |
| **Storefront** | `GET /api/storefront/collections/:handle` | Lấy sản phẩm theo danh mục + hỗ trợ query `?vendor=&price_min=&price_max=&weight=&volume=&sort=title-asc&page=1` |
| **Storefront** | `GET /api/storefront/products/:handle` | Chi tiết sản phẩm, tất cả ảnh, biến thể, chương trình quà tặng áp dụng và 5 sản phẩm liên quan |
| **Storefront** | `GET /api/storefront/search?q=` | Tìm kiếm nhanh theo tên sản phẩm, SKU, tags (phục vụ live search trên Header) |
| **Cart & Promo** | `POST /api/storefront/cart/validate-promo` | Kiểm tra điều kiện khuyến mãi/tặng quà; trả về cảnh báo nếu chưa đủ số lượng (kích hoạt Modal Thông báo khuyến mãi) |
| **Checkout** | `POST /api/storefront/orders` | Tạo đơn hàng, trừ tồn kho an toàn (transaction), sinh mã đơn `PT...`, trả về QR chuyển khoản VietQR nếu khách chọn chuyển khoản |
| **Auth** | `POST /api/auth/register`, `/login`, `/forgot-password` | Đăng ký, đăng nhập (JWT/Session), khôi phục mật khẩu khách hàng |
| **Leads** | `POST /api/storefront/leads` | Lưu email đăng ký nhận tin (thanh footer & popup) hoặc lời nhắn từ nút nổi |
| **Admin** | `GET/POST/PUT/DELETE /api/admin/products` | Quản lý sản phẩm, biến thể, giá, tồn kho, upload ảnh |
| **Admin** | `GET/PATCH /api/admin/orders/:id` | Xác nhận đơn, cập nhật trạng thái thanh toán/giao hàng, gán mã vận đơn GHN/GHTK |
| **Admin** | `GET/POST/PUT /api/admin/promotions` | Tạo chương trình giảm giá, mã coupon, combo tặng quà |
| **Admin** | `GET/PUT /api/admin/settings` | Sửa hotline topbar, banner slider, link Zalo/Messenger, thông tin GPKD |

### 5.4. Nghiệp vụ đặc thù Thương mại điện tử Việt Nam

1. **Địa chỉ giao hàng 3 cấp:** Form thanh toán tích hợp danh sách Tỉnh/Thành phố → Quận/Huyện → Phường/Xã chuẩn Việt Nam để tính đúng phí vận chuyển.
2. **Phương thức thanh toán ưu tiên tại VN:**
   * **COD (Thanh toán khi nhận hàng):** Mặc định được chọn sẵn.
   * **Chuyển khoản ngân hàng (VietQR):** Tự động hiển thị mã QR động chứa sẵn số tiền và nội dung chuyển khoản theo mã đơn hàng (`PT2026xxxx`).
3. **Vận chuyển & Phí ship:** Quy tắc linh hoạt (ví dụ: đồng giá nội thành TP.HCM `20,000₫`, ngoại tỉnh `30,000₫`, miễn phí vận chuyển cho đơn từ `500,000₫`).
4. **Logic Khuyến mãi & Quà tặng (Haravan Promotion Engine):** Khi khách bấm `Mua ngay` hoặc `THÊM VÀO GIỎ` trên sản phẩm có gắn cờ `has_gift_promo`, hệ thống kiểm tra `quantity < promo.min_quantity`; nếu chưa đạt thì hiển thị đúng modal *"Số lượng đặt sản phẩm của bạn chưa đủ để được tặng/giảm sản phẩm"* với 2 lựa chọn `Ở lại trang` hoặc `Vẫn thêm vào giỏ hàng`.

---

## 6. Prompt Triển Khai Trực Tiếp Cho Google AI Studio

Sao chép toàn bộ khối hướng dẫn dưới đây (hoặc đính kèm trực tiếp file `.md` này) vào **Google AI Studio** để xây dựng dự án:

```text
Bạn là Senior Full-Stack & UI/UX Engineer chuyên xây dựng website thương mại điện tử Việt Nam.
Hãy xây dựng lại website cửa hàng "Thực Dưỡng Hiện Đại PHÚC THỌ" giống sát bản gốc phuctho.myharavan.com nhất có thể, dựa trên toàn bộ bản đặc tả trong tài liệu này.

YÊU CẦU KỸ THUẬT:
1. Công nghệ: React + TypeScript + Tailwind CSS + Lucide Icons (sử dụng font Quicksand/Roboto hỗ trợ đầy đủ tiếng Việt).
2. Cấu trúc kiến trúc rõ ràng:
   - src/data/mockDb.ts: Dữ liệu seed gồm đầy đủ 14 sản phẩm thật, 6 danh mục con, 5 trang chính sách, bài viết Cẩm Nang Sức Khỏe và cấu hình khuyến mãi.
   - src/services/api.ts: Lớp giả lập REST API theo đúng cấu trúc Haravan Backend (Storefront API + Admin API + lưu trạng thái vào localStorage để thao tác thêm/sửa/xóa và đặt hàng hoạt động thật, sẵn sàng đổi sang Cloudflare Workers + D1 sau này).
   - src/components/: Topbar, Header (2 tầng + Sticky Header + Dropdown 6 danh mục + Live Search + Mini-Cart + Account Modal), HeroSlider, FeaturedBanners (3 cột), ProductCard (badge giảm giá, icon quà tặng, giá đỏ + gạch ngang), ProductGrid (5 cột trang chủ / 4 cột trang danh mục), AboutSection (split 50/50), NewsletterBar, Footer (4 cột + huy hiệu Bộ Công Thương + 5 icon MXH), FloatingWidgets (Gọi điện, Zalo, Lời nhắn modal tự tắt sau 5s, Messenger), NewsletterPopup (2 cột), PromoWarningModal.
   - src/pages/: HomePage, CollectionPage (Sidebar lọc Thương hiệu, Giá, Dung tích, Khối lượng + Sắp xếp), ProductDetailPage (Gallery ảnh dọc + nút phóng to + stepper số lượng + nút THÊM VÀO GIỎ màu #00A63F + Sản phẩm liên quan 5 cột), CartPage, CheckoutPage (Địa chỉ 3 cấp VN + COD/VietQR), PolicyPage, BlogPage, AdminPage (/admin quản lý sản phẩm, đơn hàng, khuyến mãi, leads).
3. Độ trung thực giao diện:
   - Tuân thủ nghiêm ngặt bảng màu (#00A63F xanh lá chủ đạo, #1E3A5F xanh navy chữ chính, #F94C43 đỏ giá sale, nền trắng tối giản).
   - Giữ đúng toàn bộ nội dung tiếng Việt, số hotline 0767.518.592 - 0858.816.070, địa chỉ Ấp 1 Xã Bình Hưng TP.HCM, GPKD 089185004882 và 14 sản phẩm thật.
   - Đảm bảo Responsive mượt mà trên cả Desktop và Mobile (có menu drawer mobile cho danh mục "Thực Phẩm Thực Dưỡng").
4. Khắc phục lỗi của bản gốc:
   - Tất cả 3 banner danh mục trên trang chủ phải điều hướng nội bộ chuẩn (/collections/gia-vi-tu-nhien, /collections/gao-sach-huu-co, /collections/thuc-uong-duong-sinh), không bị lỗi 404.
   - Bổ sung nút Back-to-top gọn gàng khi cuộn trang.
```

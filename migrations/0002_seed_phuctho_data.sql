-- ============================================================================
-- Migration 0002: Seed Data for Thực Dưỡng Hiện Đại Phúc Thọ (14 Real Products)
-- Database: thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- ============================================================================

INSERT OR IGNORE INTO collections (id, title, handle, description, sort_order, is_featured_banner) VALUES
  (1, 'Gạo Sạch Hữu Cơ', 'gao-sach-huu-co', 'Tuyển chọn các dòng gạo lứt hữu cơ nguyên cám ST25 Export, gạo lứt nâu, gạo lứt tím than giàu dinh dưỡng.', 1, 1),
  (2, 'Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ', 'ngu-coc-dau-hat-sach-huu-co', 'Bột ngũ cốc thực dưỡng TAMI, đậu hà lan hữu cơ Markal, đậu lăng đỏ hữu cơ C''Lavie.', 2, 0),
  (3, 'Bún Phở Mì Hủ Tíu Khô', 'bun-pho-mi-hu-tiu-kho', 'Các sản phẩm bún gạo lứt, phở lứt, mì rau củ và hủ tíu khô làm từ gạo lứt nguyên cám.', 3, 0),
  (4, 'Thực Phẩm Dinh Dưỡng Ăn Liền (Cháo, Súp, Bún ăn liền…)', 'thuc-pham-dinh-duong-an-lien', 'Canh rong biển 1,2,3 Ngon, Cháo gạo lứt rong biển ăn liền tiện lợi.', 4, 0),
  (5, 'Gia Vị Tự Nhiên', 'gia-vi-tu-nhien', 'Bột nêm ngưu báng, tương tamari lâu năm, muối hầm thực dưỡng không bột ngọt hóa học.', 5, 1),
  (6, 'Thức Uống Dưỡng Sinh', 'thuc-uong-duong-sinh', 'Canh dưỡng sinh hòa tan, bột sắn dây nguyên chất, trà gạo lứt dưỡng sinh.', 6, 1);

INSERT OR IGNORE INTO products (id, title, handle, vendor, product_type, tags, has_gift_promo, gift_min_quantity, is_new, is_best_seller, status) VALUES
  (1, 'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)', 'bot-ngu-coc-tami-khong-duong-900g', 'TAMI', 'Ngũ Cốc Thực Dưỡng', 'ngu-coc,tami,khong-duong,900gr', 1, 2, 1, 1, 'active'),
  (2, 'Bột Sắn Dây 460gr', 'bot-san-day-460gr', 'Phúc Thọ', 'Thức Uống Dưỡng Sinh', 'bot-san-day,duong-sinh,450gr', 0, 2, 1, 0, 'active'),
  (3, 'Bột Nêm Ngưu Báng 1kg', 'bot-nem-nguu-bang-1kg', 'Phúc Thọ', 'Gia Vị Tự Nhiên', 'bot-nem,nguu-bang,gia-vi,1kg', 1, 2, 1, 1, 'active'),
  (4, 'Bột Ngũ Cốc Tami Green 300gr', 'bot-ngu-coc-tami-green-300gr', 'TAMI', 'Ngũ Cốc Thực Dưỡng', 'ngu-coc,tami-green,450gr', 0, 2, 1, 0, 'active'),
  (5, 'Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/H)', 'chiet-xuat-rau-cu-hon-hop-canh-duong-sinh-60-goi', 'Phúc Thọ', 'Thức Uống Dưỡng Sinh', 'canh-duong-sinh,rau-cu,khuyen-mai,900gr', 1, 2, 1, 0, 'active'),
  (6, 'GẠO LỨT NÂU NGUYÊN CÁM (2KG)', 'gao-lut-nau-nguyen-cam-2kg', 'Phúc Thọ', 'Gạo Sạch Hữu Cơ', 'gao-lut,nguyen-cam,huu-co,2kg', 0, 2, 1, 0, 'active'),
  (7, 'Bột Nêm Ngưu Báng 450g', 'bot-nem-nguu-bang-450g', 'Phúc Thọ', 'Gia Vị Tự Nhiên', 'bot-nem,nguu-bang,gia-vi,450gr', 0, 2, 0, 1, 'active'),
  (8, 'Bột Ngũ Cốc TAMI 900 G (18 G X 50 gói)', 'bot-ngu-coc-tami-900g-50-goi', 'TAMI', 'Ngũ Cốc Thực Dưỡng', 'ngu-coc,tami,900gr', 1, 2, 0, 1, 'active'),
  (9, 'Canh rong biển 1,2,3 Ngon 55g', 'canh-rong-bien-1-2-3-ngon-55g', '1,2,3 Ngon', 'Thực Phẩm Dinh Dưỡng Ăn Liền', 'canh-rong-bien,an-lien,khuyen-mai,100gr', 0, 2, 0, 1, 'active'),
  (10, 'Cháo Gạo Lứt Rong Biển - Ly 45gr', 'chao-gao-lut-rong-bien-ly-45gr', 'Phúc Thọ', 'Thực Phẩm Dinh Dưỡng Ăn Liền', 'chao-gao-lut,rong-bien,an-lien,100gr', 0, 2, 0, 1, 'active'),
  (11, 'ĐẬU HÀ LAN HỮU CƠ MARKAL (xanh & vàng) 500G', 'dau-ha-lan-huu-co-markal-500g', 'MARKAL', 'Đậu Hạt Hữu Cơ', 'dau-ha-lan,markal,huu-co,500gr', 0, 2, 0, 1, 'active'),
  (12, 'Đậu Lăng Đỏ Hữu Cơ C''Lavie 200g', 'dau-lang-do-huu-co-clavie-200g', 'C''Lavie', 'Đậu Hạt Hữu Cơ', 'dau-lang-do,clavie,huu-co,200gr', 0, 2, 0, 1, 'active'),
  (13, 'Gạo Lứt ST25 Export - túi 2kg', 'gao-lut-st25-export-tui-2kg', 'Phúc Thọ Export', 'Gạo Sạch Hữu Cơ', 'gao-lut,st25,export,huu-co,2kg', 1, 2, 0, 1, 'active'),
  (14, 'Gạo lứt tím than Export - 1kg', 'gao-lut-tim-than-export-1kg', 'Phúc Thọ Export', 'Gạo Sạch Hữu Cơ', 'gao-lut,tim-than,export,huu-co,1kg', 0, 2, 0, 1, 'active');

INSERT OR IGNORE INTO product_variants (id, product_id, title, sku, price, compare_at_price, weight_grams, volume_ml, option1_label, option1_value, inventory_quantity) VALUES
  (101, 1, '900G (50 gói x 18g)', 'PT-TAMI-KD-900', 352000, NULL, 900, 0, 'Khối lượng', '900gr', 45),
  (102, 2, '460gr', 'PT-BSD-460', 135000, NULL, 460, 500, 'Khối lượng', '450gr', 60),
  (103, 3, '1kg', 'PT-BNNB-1KG', 198000, NULL, 1000, 0, 'Khối lượng', '1kg', 38),
  (104, 4, '300gr', 'PT-TAMI-GR-300', 198000, NULL, 300, 0, 'Khối lượng', '450gr', 42),
  (105, 5, 'Hộp 60 gói', 'PT-CDS-60G', 2400000, 2500000, 900, 1000, 'Quy cách', '900gr', 18),
  (106, 6, 'Túi 2kg', 'PT-GLN-2KG', 110000, NULL, 2000, 0, 'Khối lượng', '2kg', 55),
  (107, 7, '450g', 'PT-BNNB-450', 99000, NULL, 450, 0, 'Khối lượng', '450gr', 70),
  (108, 8, '900G (50 gói x 18g)', 'PT-TAMI-900', 318000, NULL, 900, 0, 'Khối lượng', '900gr', 50),
  (109, 9, 'Gói 55g', 'PT-CRB-55G', 46000, 140000, 55, 0, 'Khối lượng', '100gr', 85),
  (110, 10, 'Ly 45gr', 'PT-CGL-45G', 15000, NULL, 45, 0, 'Khối lượng', '100gr', 120),
  (111, 11, 'Đậu Xanh 500G', 'PT-MK-DHL-500X', 119000, NULL, 500, 0, 'Phân loại', '500gr', 35),
  (112, 12, '200g', 'PT-CLV-DLD-200', 46000, NULL, 200, 0, 'Khối lượng', '200gr', 64),
  (113, 13, 'Túi 2kg', 'PT-ST25-EXP-2KG', 98000, NULL, 2000, 0, 'Khối lượng', '2kg', 90),
  (114, 14, 'Túi 1kg', 'PT-GLTT-1KG', 60000, NULL, 1000, 0, 'Khối lượng', '1kg', 75);

INSERT OR IGNORE INTO product_collections (product_id, collection_id, position) VALUES
  (1, 2, 1), (2, 6, 1), (3, 5, 1), (4, 2, 2), (5, 6, 2),
  (6, 1, 1), (7, 5, 2), (8, 2, 3), (9, 4, 1), (10, 4, 2),
  (11, 2, 4), (12, 2, 5), (13, 1, 2), (14, 1, 3);

INSERT OR IGNORE INTO promotions (id, name, code, promo_type, min_order_amount, min_quantity, discount_value, gift_variant_id, is_active) VALUES
  (1, 'Khuyến Mãi 30/04/2026 — Giảm 10% Đơn Từ 300K', 'PHUCTHO304', 'PERCENT', 300000, 1, 10, NULL, 1),
  (2, 'Ưu Đãi Khách Hàng Mới — Giảm 30,000₫ Đơn Từ 200K', 'ANLANH30K', 'FIXED_AMOUNT', 200000, 1, 30000, NULL, 1),
  (3, 'Mua Từ 2 Sản Phẩm Thực Dưỡng Tặng Quà Dưỡng Sinh', NULL, 'BUY_X_GET_Y', 0, 2, 0, 110, 1);

INSERT OR IGNORE INTO pages (id, title, handle, body_html, is_published) VALUES
  (1, 'Chính sách đổi trả', 'chinh-sach-doi-tra', '<p>Hỗ trợ đổi trả trong vòng 07 ngày kể từ ngày nhận hàng qua Hotline 0767.518.592 - 0858.816.070.</p>', 1),
  (2, 'Chính sách bảo mật', 'chinh-sach-bao-mat', '<p>Bảo mật tuyệt đối thông tin cá nhân khách hàng tại HỘ KINH DOANH CỬA HÀNG PHÚC THỌ.</p>', 1),
  (3, 'Chính sách vận chuyển', 'chinh-sach-van-chuyen', '<p>Đồng giá nội thành TP.HCM 20,000₫, ngoại tỉnh 30,000₫, miễn phí vận chuyển đơn từ 500,000₫.</p>', 1),
  (4, 'Chính sách kiểm hàng', 'chinh-sach-kiem-hang', '<p>Quý khách được đồng kiểm tra hàng trước khi thanh toán cho nhân viên giao hàng.</p>', 1),
  (5, 'Chính sách thanh toán', 'chinh-sach-thanh-toan', '<p>Hỗ trợ Thanh toán khi nhận hàng (COD) và Chuyển khoản ngân hàng qua mã VietQR.</p>', 1),
  (6, 'Về chúng tôi', 've-chung-toi', '<p>CỬA HÀNG THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ — Phương châm: ĂN LÀNH - HƯỞNG PHÚC - SỐNG THỌ. GPKD số 089185004882.</p>', 1);

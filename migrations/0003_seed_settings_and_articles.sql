-- ============================================================================
-- Migration 0003: Seed Multi-Variants, Articles & Store Settings for D1
-- Database: thucduongphuctho-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- ============================================================================

INSERT OR IGNORE INTO product_variants (id, product_id, title, sku, price, compare_at_price, weight_grams, volume_ml, option1_label, option1_value, inventory_quantity, position) VALUES
  (1112, 11, 'Đậu Vàng 500G', 'PT-MK-DHL-500V', 119000, NULL, 500, 0, 'Phân loại', '500gr', 28, 2),
  (1132, 13, 'Combo 2 Túi (4kg)', 'PT-ST25-EXP-4KG', 190000, 196000, 4000, 0, 'Khối lượng', '2kg', 45, 2);

INSERT OR IGNORE INTO articles (id, blog_handle, title, handle, excerpt, body_html, published_at, is_published) VALUES
  (
    1,
    'cam-nang-suc-khoe',
    'Cách nấu Gạo Lứt ST25 mềm dẻo, giữ trọn lớp cám dinh dưỡng cho người mới bắt đầu',
    'cach-nau-gao-lut-st25-mem-deo-giu-tron-dinh-duong',
    'Hướng dẫn chi tiết bí quyết vo gạo, tỉ lệ nước và thời gian ủ giúp nồi cơm gạo lứt ST25 Export dẻo thơm, dễ tiêu hóa và giàu dưỡng chất.',
    '<p>Gạo lứt ST25 Export là lựa chọn tuyệt vời cho những ai muốn chuyển sang chế độ ăn thực dưỡng hiện đại mà không sợ cơm khô cứng. Chỉ cần xả nhẹ 1 lần nước để giữ lớp cám vitamin B và nấu theo tỉ lệ 1 chén gạo : 1.4 chén nước sạch, ủ thêm 15 phút sau khi chín.</p>',
    '2026-03-10T09:00:00Z',
    1
  ),
  (
    2,
    'cam-nang-suc-khoe',
    'Công dụng của Canh Dưỡng Sinh và củ Ngưu Báng trong chế độ ăn kiềm hóa cơ thể',
    'cong-dung-canh-duong-sinh-va-cu-nguu-bang',
    'Tìm hiểu công thức 5 loại rau củ (Ngưu báng, cà rốt, củ cải trắng, lá củ cải, nấm đông cô) giúp cân bằng âm dương và bồi bổ sức khỏe tự nhiên.',
    '<p>Canh dưỡng sinh được tạo nên từ 5 nguyên liệu thực vật có tính kiềm cao: Củ ngưu báng, cà rốt, củ cải trắng, lá củ cải trắng và nấm đông cô. Dòng Canh dưỡng sinh hòa tan 60 gói/hộp tại Phúc Thọ giúp tiết kiệm thời gian đun nấu mà vẫn giữ nguyên tinh chất tự nhiên.</p>',
    '2026-03-18T09:00:00Z',
    1
  ),
  (
    3,
    'cam-nang-suc-khoe',
    'Cách pha Bột Sắn Dây và Bột Ngũ Cốc TAMI đúng chuẩn dưỡng sinh mỗi sáng',
    'cach-pha-bot-san-day-va-bot-ngu-coc-tami',
    'Bữa sáng thực dưỡng nhẹ bụng, giàu năng lượng chỉ trong 3 phút với Bột Ngũ Cốc TAMI Không Đường và Bột Sắn Dây nguyên chất.',
    '<p>Một ly Bột Ngũ Cốc TAMI Không Đường kết hợp từ các loại hạt nguyên cám cung cấp nguồn năng lượng bền bỉ suốt buổi sáng. Buổi trưa hoặc tối, khuấy chín 2 muỗng Bột Sắn Dây nguyên chất giúp thanh nhiệt và làm dịu đường ruột hiệu quả.</p>',
    '2026-03-25T09:00:00Z',
    1
  );

INSERT OR IGNORE INTO store_settings (key, value_json) VALUES (
  'main',
  '{"brand_name":"PHÚC THỌ","legal_entity":"HỘ KINH DOANH CỬA HÀNG PHÚC THỌ","business_license":"GPKD số 089185004882 cấp ngày 23/10/2025 tại Phòng Kinh Tế Thành phố Hồ Chí Minh","address":"Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh","hotlines":"0767.518.592 - 0858.816.070","primary_phone":"0767518592","secondary_phone":"0858816070","email":"thucduonghiendaiphuctho@gmail.com","topbar_text":"Liên hệ mua hàng : 0767.518.592 - 0858.816.070 Tư vấn miễn phí - nhiệt tình","slogan":"ĂN LÀNH - HƯỞNG PHÚC - SỐNG THỌ","copyright_text":"Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.","zalo_url":"https://zalo.me/0767518592","messenger_url":"https://m.me/thucduongphuctho"}'
);

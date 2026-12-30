/**
 * Kho Tri Thức Lõi 200 Câu Hỏi (Đợt 1 + Đợt 2) — Hỏi Nhanh Thực Dưỡng Hiện Đại Phúc Thọ
 * Nguồn biên soạn chuẩn Đông – Tây Y:
 * - Đợt 1 (100 câu): quick_qa_100_thuc_duong_hien_dai (10 nhóm chuyên đề × 10 câu).
 * - Đợt 2 (100 câu): 02_tieu_duong_chuyen_hoa_va_giam_can (60 câu Tiểu đường & Đường huyết + 40 câu Giảm cân & Chuyển hóa).
 * - Đồ thị câu hỏi gợi ý khép kín (Closed-Loop Follow-ups) khớp Tầng 1 trực tiếp.
 * - Ánh xạ chính xác sản phẩm thực tế & 60 bài viết Cẩm Nang Sức Khỏe trên thucduongphuctho.net.
 * - Tự động hợp nhất & mở rộng không giới hạn khi đồng bộ thêm các đợt Google Sheets (Đợt 3 → Đợt 10, hướng tới 1.000+ câu).
 */

import type { QuickQaItem } from '../types/quickQa';

export const QUICK_QA_CORE_SEED: QuickQaItem[] = [
  {
    "id": "qa-nentang-01",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Thực dưỡng là gì và Thực Dưỡng Hiện Đại khác gì thực dưỡng cổ điển?",
    "aliases": [
      "thuc duong la gi",
      "thực dưỡng hiện đại khác gì ohsawa",
      "thực dưỡng cổ điển và hiện đại",
      "khái niệm thực dưỡng khoa học"
    ],
    "short_answer": "Thực dưỡng là lối sống ăn uống thuận tự nhiên lấy ngũ cốc nguyên cám và thực vật toàn phần làm gốc; Thực Dưỡng Hiện Đại kế thừa triết lý cân bằng Âm – Dương nhưng cá thể hóa theo dinh dưỡng học Tây Y, không cực đoan kiêng khem.",
    "answer": "Theo Đông Y và triết lý phương Đông, thực dưỡng (Macrobiotics) hướng tới việc dùng thực phẩm tự nhiên, theo mùa, ít chế biến để lập lại cân bằng Âm – Dương và củng cố Tỳ Vị. Tuy nhiên, thực dưỡng cổ điển đôi khi bị áp dụng cứng nhắc (như chỉ ăn gạo lứt muối mè kéo dài), dễ dẫn đến sụt cân, thiếu đạm và vi chất.\nThực Dưỡng Hiện Đại kết hợp triết lý cân bằng nội môi (Homeostasis) của Tây Y: lấy ngũ cốc lứt (40–50%), rau củ đa dạng theo mùa (25–30%), đậu hạt và đạm sạch (15–20%), kèm thực phẩm lên men tự nhiên (Miso, Tamari) và rong biển vừa phải. Mô hình này giúp kiểm soát đường huyết, giảm viêm mạn tính nhưng vẫn đảm bảo đủ năng lượng, axit amin và vi chất thiết yếu.",
    "caution": "Thực dưỡng hiện đại là phương pháp dinh dưỡng và lối sống hỗ trợ sức khỏe, không phải phác đồ điều trị y tế thay thế phác đồ điều trị y khoa hay chỉ định của bác sĩ.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan",
      "giai-ma-7-hieu-lam-pho-bien-nhat-ve-thuc-duong-hien-dai-tuyen-ngon-khoa-hoc"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Thực dưỡng số 7 có an toàn không theo góc nhìn y khoa hiện đại?",
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
      "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?"
    ],
    "priority": 95,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-02",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Thực Dưỡng Hiện Đại khác gì ăn chay trường (Vegan) và chế độ ăn Địa Trung Hải?",
    "aliases": [
      "thuc duong khac gi an chay",
      "so sánh thực dưỡng và ăn chay vegan",
      "thực dưỡng và chế độ ăn địa trung hải",
      "mediterranean vs macrobiotic"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại không bắt buộc thuần chay tuyệt đối như Vegan, chú trọng ngũ cốc nguyên cám và thực phẩm lên men Á Đông hơn chế độ Địa Trung Hải vốn giàu dầu ô-liu và sữa lên men.",
    "answer": "Cả ba mô hình đều có điểm chung được y học hiện đại chứng minh lợi ích tim mạch và chuyển hóa: ưu tiên thực phẩm toàn phần giàu chất xơ, hạn chế thịt đỏ chế biến sẵn và đường tinh luyện.\nTuy nhiên, có 3 khác biệt cốt lõi: (1) So với ăn chay trường (Vegan), Thực Dưỡng Hiện Đại linh hoạt hơn, cho phép dùng lượng nhỏ cá cơm, cá thịt trắng hoặc trứng sạch tùy thể trạng để ngừa thiếu Vitamin B12 và đạm; đồng thời hạn chế đồ chay giả mặn nhiều tinh bột tinh chế và phụ gia. (2) So với chế độ Địa Trung Hải, Thực Dưỡng Hiện Đại phù hợp nông sản và thói quen bếp Á Đông (gạo lứt, đậu hạt, miso, tamari, trà bancha) và chú trọng tính nhiệt – hàn (Âm – Dương) theo thể trạng từng người.",
    "caution": "Dù chọn mô hình dinh dưỡng nào, người có bệnh mạn tính nên đối chiếu chỉ số xét nghiệm định kỳ để điều chỉnh khẩu phần phù hợp.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?",
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?"
    ],
    "priority": 85,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-03",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Nguyên lý cân bằng Âm – Dương trong thực dưỡng nhìn từ góc độ khoa học Tây Y là gì?",
    "aliases": [
      "am duong trong thuc duong la gi",
      "cân bằng âm dương và cân bằng nội môi",
      "homeostasis thực dưỡng",
      "khoa học giải thích âm dương"
    ],
    "short_answer": "Dưới lăng kính Tây Y, cân bằng Âm – Dương tương ứng với cơ chế cân bằng nội môi (Homeostasis): điều hòa hệ thần kinh giao cảm – phó giao cảm, điện giải Kali/Natri, chuyển hóa nhiệt và đường huyết ổn định.",
    "answer": "Trong Đông Y, Âm đại diện cho tính ly tâm, mát, ẩm, giãn nở (như trái cây ngọt, đồ lạnh, đường tinh luyện); Dương đại diện cho tính hướng tâm, ấm, khô, co rút (như muối khoáng, thực phẩm nướng lâu, thịt đỏ). Cơ thể khỏe mạnh khi không lệch cực về bên nào.\nDưới góc nhìn sinh lý học Tây Y, nguyên lý này phản ánh sự cân bằng nội môi (Homeostasis): cân đối giữa phản ứng đồng hóa và dị hóa, giữa thần kinh giao cảm (kích thích, tăng nhịp tim) và phó giao cảm (nghỉ ngơi, tiêu hóa), giữa khoáng chất Kali (nội bào) và Natri (ngoại bào), cũng như ổn định đường huyết không tăng vọt rồi tụt sâu. Khi ăn quá nhiều thực phẩm 'cực Âm' (đường, nước ngọt) hoặc 'cực Dương' (mặn gắt, nhiều thịt đỏ nướng), phản ứng viêm nền và rối loạn chuyển hóa dễ kích hoạt.",
    "caution": "Phân loại Âm – Dương mang tính định hướng thể trạng, không thay thế chẩn đoán sinh hóa hay xét nghiệm điện giải đồ trong bệnh viện.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Cách phân loại thực phẩm Âm – Dương thực tế trong bếp hằng ngày như thế nào?",
      "Người gầy yếu, huyết áp thấp ăn thực dưỡng bị sụt cân phải điều chỉnh ra sao?",
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-04",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Thực dưỡng số 7 (chỉ ăn gạo lứt muối mè) có an toàn không theo góc nhìn y khoa hiện đại?",
    "aliases": [
      "thuc duong so 7 co tot khong",
      "ăn gạo lứt muối mè kéo dài có sao không",
      "nguy hiểm của bài ăn số 7",
      "thực dưỡng số 7 chữa bệnh"
    ],
    "short_answer": "Không khuyến nghị áp dụng thực dưỡng số 7 kéo dài vì dễ gây suy dinh dưỡng, mất khối cơ, thiếu Vitamin B12, C, D, sắt và rối loạn điện giải, đặc biệt nguy hiểm với người bệnh nặng hoặc đang sụt cân.",
    "answer": "Bài ăn số 7 (100% gạo lứt và muối mè) từng được mô tả trong thực dưỡng cổ điển như một chế độ thanh lọc cực ngắn. Tuy nhiên, các đánh giá lâm sàng Tây Y (như tổng quan trên Nutrition in Clinical Practice và PMC) chỉ rõ rằng ăn đơn điệu gạo lứt muối mè kéo dài sẽ thiếu nghiêm trọng protein hoàn chỉnh, Vitamin C, Vitamin B12, Vitamin D, Canxi sinh khả dụng và axit béo thiết yếu Omega-3.\nTheo Đông Y hiện đại, cơ thể người bệnh vốn đang Chính khí hư suy; nếu ép ăn quá khắc nghiệt sẽ làm hao tổn khí huyết, suy giảm miễn dịch và teo cơ. Do đó, Thực Dưỡng Hiện Đại chủ trương chế độ cân bằng đa dạng (tương đương nhóm số 3 đến -3 linh hoạt), đặt mục tiêu nuôi dưỡng thể trạng bền vững lên hàng đầu.",
    "caution": "Tuyệt đối không áp dụng thực dưỡng số 7 kéo dài cho trẻ em, phụ nữ mang thai, người gầy yếu, người ung thư đang hóa xạ trị hoặc người tiểu đường đang dùng insulin.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Bệnh nhân ung thư đang hóa trị, xạ trị có nên ăn thực dưỡng nghiêm ngặt không?",
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?"
    ],
    "priority": 94,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-05",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Nhai kỹ trong thực dưỡng có cơ sở sinh học nào theo Tây Y?",
    "aliases": [
      "tai sao phai nhai ky",
      "nhai kỹ cơm gạo lứt có tác dụng gì",
      "nhai bao nhiêu lần mỗi miếng",
      "enzyme nước bọt amylase"
    ],
    "short_answer": "Nhai kỹ kích hoạt enzyme amylase nước bọt tiêu hóa tinh bột sớm, giảm gánh nặng cơ học cho dạ dày và kích thích hormone no (CCK, GLP-1, leptin) giúp kiểm soát đường huyết và cân nặng.",
    "answer": "Thực dưỡng luôn nhấn mạnh 'uống thức ăn rắn và nhai thức ăn lỏng'. Dưới góc nhìn sinh lý học Tây Y, cơ chế này hoàn toàn có cơ sở khoa học:\n1. Tiêu hóa hóa học sớm: Tuyến nước bọt tiết enzyme alpha-amylase thủy phân tinh bột phức trong gạo lứt ngay tại khoang miệng, đồng thời nghiền vỡ lớp vỏ cám giúp giải phóng dưỡng chất và giảm đầy bụng.\n2. Tín hiệu no và đường huyết: Nhai chậm 25–40 lần mỗi miếng giúp kéo dài thời gian bữa ăn ít nhất 20 phút, đủ để ruột tiết GLP-1, PYY và não nhận tín hiệu no, từ đó giảm lượng ăn thừa và làm phẳng đỉnh đường huyết sau ăn.\n3. Theo Đông Y: Nhai kỹ tạo tân dịch, hỗ trợ Tỳ Vị vận hóa, giảm tình trạng thực tích (đình trệ thức ăn).",
    "caution": "Người lớn tuổi răng yếu hoặc đang viêm loét dạ dày cấp không nên cố nhai cơm quá khô cứng; hãy nấu cơm mềm hoặc cháo gạo lứt rồi vẫn nhai chậm, kỹ.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người đau dạ dày, viêm loét hang vị ăn cơm gạo lứt cứng có làm tổn thương niêm mạc không?",
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?",
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-06",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Cách phân loại thực phẩm Âm – Dương thực tế trong bếp hằng ngày như thế nào?",
    "aliases": [
      "phan loai thuc pham am duong",
      "bảng thực phẩm âm dương thực dưỡng",
      "cách nhận biết thức ăn âm hay dương"
    ],
    "short_answer": "Thực phẩm được đánh giá dựa trên đặc tính sinh học (hàm lượng nước, tỷ lệ Kali/Natri, tốc độ sinh trưởng) và phương pháp nấu nướng (nhiệt, thời gian, áp suất, muối).",
    "answer": "Thay vì học thuộc lòng máy móc, Thực Dưỡng Hiện Đại phân loại Âm – Dương theo 4 tiêu chí trực quan kết hợp sinh hóa:\n1. Nhóm quân bình (trung tâm): Ngũ cốc nguyên cám (gạo lứt, yến mạch nguyên hạt, kê), các loại đậu (đậu đỏ, đậu đen, đậu gà), rau củ mọc cân đối (cà rốt, bí đỏ, cải bắp, củ sen).\n2. Nhóm thiên Âm (nhiều nước, giàu Kali, vị ngọt/chua mạnh, mọc nhanh trên mặt đất): Trái cây nhiệt đới ngọt, đường tinh luyện, rượu bia, cà phê, nhóm họ Cà (cà chua, cà tím, khoai tây), đồ uống đá lạnh.\n3. Nhóm thiên Dương (ít nước, giàu Natri/đạm động vật, cấu trúc chắc): Muối biển, tương lên men lâu năm, thịt đỏ, trứng, cá khô.\n4. Điều chỉnh bằng kỹ thuật nấu: Nấu nhanh/hấp/trộn giúp món ăn mát (Âm hơn); hầm lâu/nướng/áp suất/thêm chút muối hoặc gừng giúp món ăn ấm (Dương hơn).",
    "caution": "Người thể trạng nhiệt (nóng trong, táo bón, huyết áp cao) không nên ăn quá Dương (mặn, nướng khô); người thể trạng hàn (tay chân lạnh, tiêu lỏng) nên hạn chế đồ sống lạnh quá Âm.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml",
      "bot-san-day-460gr"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "khoa-hoc-uong-nuoc-dung-cach-trong-thuc-duong-efsa-iom-uong-nuoc-khi-an"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Nguyên lý cân bằng Âm – Dương trong thực dưỡng nhìn từ góc độ khoa học Tây Y là gì?",
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
      "Người hay bị đau nhức xương khớp khi trời lạnh nên chọn món thực dưỡng nào?"
    ],
    "priority": 80,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-07",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Người bình thường khỏe mạnh có cần ăn thực dưỡng 100% nghiêm ngặt không?",
    "aliases": [
      "nguoi khoe manh an thuc duong nhu the nao",
      "có cần ăn thực dưỡng 100% không",
      "quy tắc 80 20 trong thực dưỡng"
    ],
    "short_answer": "Không cần kiêng khem cực đoan 100%; người khỏe mạnh chỉ cần áp dụng quy tắc 80/20 (80% bữa ăn chuẩn thực dưỡng hiện đại, 20% linh hoạt xã giao) để duy trì sức khỏe bền vững và tâm lý thoải mái.",
    "answer": "Mục tiêu của Thực Dưỡng Hiện Đại là tạo ra lối sống nuôi dưỡng cơ thể lâu dài, không phải gánh nặng tâm lý hay sự cô lập xã hội. Theo cả tâm lý học hành vi Tây Y lẫn tinh thần dưỡng sinh Đông Y, sự căng thẳng khi kiêng khem quá mức (tăng hormone cortisol) đôi khi còn bất lợi hơn một bữa ăn linh hoạt.\nVới người khỏe mạnh, áp dụng quy tắc 80/20 là tối ưu: duy trì đều đặn cơm gạo lứt (hoặc lứt pha trắng), rau củ đa dạng theo mùa, đậu hạt, súp miso và hạn chế đường/đồ chiên công nghiệp trong các bữa chính ở nhà; vẫn giữ sự linh hoạt, vui vẻ khi dùng bữa cùng gia đình, đối tác.",
    "caution": "Nếu bạn có bệnh lý nền chuyển hóa (tiểu đường, gout, thận mạn), tỷ lệ linh hoạt nên tuân theo giới hạn an toàn mà bác sĩ điều trị đã khuyến nghị.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan",
      "giai-ma-7-hieu-lam-pho-bien-nhat-ve-thuc-duong-hien-dai-tuyen-ngon-khoa-hoc"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Thực đơn mẫu 1 ngày chuẩn Thực Dưỡng Hiện Đại cho người bận rộn đi làm văn phòng?",
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 78,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-08",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
    "aliases": [
      "ty le dia an thuc duong",
      "tháp dinh dưỡng thực dưỡng hiện đại",
      "cơ cấu bữa ăn thực dưỡng chuẩn",
      "tỷ lệ tinh bột rau đạm thực dưỡng"
    ],
    "short_answer": "Đĩa ăn chuẩn Thực Dưỡng Hiện Đại gồm khoảng 40–50% ngũ cốc nguyên cám, 25–30% rau củ đa dạng theo mùa, 15–20% đậu hạt và đạm sạch, cùng 5–10% súp lên men, rong biển, hạt và dầu ép lạnh.",
    "answer": "Cơ cấu bữa ăn Thực Dưỡng Hiện Đại cân đối cả năng lượng đa lượng (Carb phức – Đạm – Béo tốt) lẫn vi chất:\n- Ngũ cốc nguyên cám (40–50%): Gạo lứt (đỏ, đen, ST25), kê, yến mạch, lúa mạch; cung cấp năng lượng bền, chất xơ và vitamin nhóm B.\n- Rau củ theo mùa (25–30%): Kết hợp rau lá xanh đậm, củ rễ (cà rốt, củ cải, củ sen, ngưu bàng) và rau họ cải; ưu tiên hấp, luộc, xào ít dầu.\n- Nguồn đạm (15–20%): Đậu đỏ, đậu đen, đậu gà, đậu lăng, đậu phụ, tempeh, natto; có thể bổ sung 2–3 bữa/tuần cá nhỏ thịt trắng hoặc trứng sạch tùy thể trạng.\n- Gia vị lên men & vi chất (5–10%): Súp Miso, tương Tamari, mè rang, rong biển lượng nhỏ, dầu mè/dầu ô-liu ép lạnh.",
    "caution": "Người tiểu đường cần giảm tỷ lệ tinh bột xuống khoảng 25–35% đĩa ăn và tăng rau xanh, đạm sạch để kiểm soát đường huyết sau ăn.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "nhiet-do-nau-an-an-toan-duong-chat-diem-khoi-dau-an-acrylamide-ages"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?",
      "Thực đơn mẫu 1 ngày chuẩn Thực Dưỡng Hiện Đại cho người bận rộn đi làm văn phòng?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-09",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?",
    "aliases": [
      "an thuc duong co an ca khong",
      "thực dưỡng có ăn thịt trứng sữa không",
      "có phải kiêng đạm động vật hoàn toàn"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại không cấm tuyệt đối đạm động vật; chỉ khuyến nghị hạn chế thịt đỏ, thịt chế biến sẵn và sữa công nghiệp nhiều đường, đồng thời linh hoạt dùng cá nhỏ, cá thịt trắng hoặc trứng sạch khi cơ thể cần.",
    "answer": "Một hiểu nhầm phổ biến là đồng nhất thực dưỡng với ăn chay trường khắt khe. Trên thực tế, ngay trong hệ thống thực dưỡng kinh điển (từ cấp độ số 3 đến -3) và đặc biệt là Thực Dưỡng Hiện Đại, cá thịt trắng, cá cơm nhỏ (ăn cả xương giàu canxi), hải sản sạch lượng nhỏ hoặc trứng gà thả vườn vẫn có thể xuất hiện 1–3 lần/tuần tùy tuổi tác và thể trạng.\nTheo dinh dưỡng học Tây Y, việc giữ một tỷ lệ nhỏ cá giàu Omega-3 hoặc trứng sạch (hoặc bổ sung vi chất chủ động nếu thuần chay) giúp phòng ngừa thiếu hụt Vitamin B12, sắt heme, kẽm và mất khối cơ ở người lớn tuổi, phụ nữ mang thai hoặc người đang hồi phục sau bệnh nặng.",
    "caution": "Người đang theo chế độ thuần chay 100% cần chủ động bổ sung Vitamin B12 và xét nghiệm công thức máu, ferritin, B12 định kỳ.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml",
      "canh-rong-bien-1-2-3-ngon-55g"
    ],
    "article_slugs": [
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan",
      "giai-ma-7-hieu-lam-pho-bien-nhat-ve-thuc-duong-hien-dai-tuyen-ngon-khoa-hoc"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-nentang-10",
    "topic": "Nền tảng Thực Dưỡng Hiện Đại",
    "question": "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào để không bị sốc tiêu hóa?",
    "aliases": [
      "bat dau an thuc duong nhu the nao",
      "lộ trình ăn thực dưỡng cho người mới",
      "mới ăn gạo lứt bị đầy bụng mệt mỏi"
    ],
    "short_answer": "Nên chuyển đổi từ từ trong 4 tuần: tuần 1 cắt đồ ngọt và gia vị công nghiệp, tuần 2 pha 30–50% gạo lứt với gạo trắng, tuần 3 thêm súp miso và đậu hạt, tuần 4 ổn định tỷ lệ đĩa ăn chuẩn theo thể trạng.",
    "answer": "Hệ vi sinh đường ruột và men tiêu hóa cần 2–4 tuần để thích nghi với lượng chất xơ tăng đột biến từ ngũ cốc nguyên cám. Nếu đổi đột ngột sang 100% gạo lứt khô, người mới rất dễ đầy hơi, chướng bụng hoặc mệt mỏi do hụt calo.\nLộ trình 4 tuần chuẩn Thực Dưỡng Hiện Đại:\n- Tuần 1 (Làm sạch nền): Giảm đường tinh luyện, nước ngọt, đồ chiên công nghiệp, thay nước tương hóa học bằng tương Tamari và muối biển tự nhiên.\n- Tuần 2 (Làm quen ngũ cốc lứt): Nấu cơm trộn 30–50% gạo lứt mềm (đã ngâm 6–8 tiếng) với gạo trắng xát dối, tập nhai chậm.\n- Tuần 3 (Bồi bổ vi sinh & đạm thực vật): Thêm 1 chén súp Miso ấm mỗi ngày, bổ sung đậu đỏ/đậu gà hầm mềm và rau củ hấp.\n- Tuần 4 (Cá thể hóa): Tăng dần tỷ lệ gạo lứt lên 70–100% nếu tiêu hóa êm, theo dõi chất lượng giấc ngủ, cân nặng và phân hằng ngày.",
    "caution": "Nếu sau 2 tuần chuyển đổi bạn bị sụt cân nhanh, chóng mặt hoặc tiêu chảy kéo dài, hãy giảm tỷ lệ chất xơ thô và tăng đạm dễ tiêu.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?",
      "Cách ngâm, ủ nảy mầm gạo lứt và đậu để giảm đầy bụng khó tiêu?",
      "Phản ứng thải độc khi mới ăn thực dưỡng khác gì dấu hiệu thiếu chất?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-01",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường tuýp 2 ăn gạo lứt có làm tăng đường huyết không?",
    "aliases": [
      "tieu duong an gao lut duoc khong",
      "gạo lứt cho người đái tháo đường",
      "chỉ số đường huyết gạo lứt",
      "ma-pi 2 tiểu đường"
    ],
    "short_answer": "Gạo lứt vẫn chứa tinh bột nên sẽ làm tăng đường huyết nếu ăn quá nhiều, nhưng nhờ lớp cám giàu chất xơ, magie và chỉ số GI thấp hơn gạo trắng, gạo lứt giúp đường huyết tăng chậm và ổn định hơn đáng kể khi ăn đúng khẩu phần.",
    "answer": "Về mặt sinh hóa, gạo lứt giữ nguyên lớp cám và phôi giàu chất xơ hòa tan, magie, vitamin nhóm B và polyphenol, giúp làm chậm tốc độ rỗng dạ dày và làm phẳng đỉnh đường huyết sau ăn so với gạo trắng tinh chế (GI gạo lứt thường khoảng 50–55 so với 70–75 ở gạo trắng).\nĐặc biệt, thử nghiệm lâm sàng ngẫu nhiên có đối chứng MADIAB (đăng trên Nutrition & Metabolism và BMJ Open Diabetes Research & Care) so sánh chế độ ăn thực dưỡng Ma-Pi 2 với chế độ ăn tiêu chuẩn cho thấy nhóm thực dưỡng cải thiện rõ rệt đường huyết đói, đường huyết sau ăn, HbA1c, độ nhạy insulin và chỉ số viêm IGF-1.\nTheo Đông Y, chứng Tiêu khát liên quan đến Âm hư táo nhiệt và Tỳ vận hóa kém; ngũ cốc nguyên cám thanh đạm giúp dưỡng Tỳ mà không sinh thấp nhiệt như đường tinh luyện.",
    "caution": "Người tiểu đường cần đo đường huyết sau ăn 2 giờ để cá thể hóa lượng cơm và tuyệt đối không tự ý ngưng thuốc hạ đường huyết hay insulin khi chưa có chỉ định của bác sĩ.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "gao-lut-tim-than-export-1kg",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "gao-trang-st25-vs-gao-lut-st25-vs-gao-lut-den-ty-le-phoi-tron"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nên chọn loại gạo lứt nào cho người tiểu đường?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc không?"
    ],
    "priority": 95,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-02",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Nên chọn loại gạo lứt nào cho người tiểu đường (lứt đỏ, lứt đen, lứt trắng hay lứt nảy mầm)?",
    "aliases": [
      "tieu duong nen an gao lut nao",
      "gạo lứt đỏ hay gạo lứt đen tốt cho tiểu đường",
      "gạo lứt huyết rồng tiểu đường",
      "gạo lứt nảy mầm tiểu đường"
    ],
    "short_answer": "Người tiểu đường nên ưu tiên gạo lứt tím than (lứt đen), gạo lứt đỏ không dẻo hoặc gạo lứt nảy mầm; cần thận trọng với gạo lứt huyết rồng vì có chỉ số đường huyết (GI) cao hơn.",
    "answer": "Không phải loại gạo lứt nào cũng có đáp ứng đường huyết giống nhau:\n- Gạo lứt tím than (lứt đen) & gạo lứt đỏ thường: Giàu chất xơ, anthocyanin và proanthocyanidin — các chất chống oxy hóa hỗ trợ ức chế một phần enzyme alpha-glucosidase phân giải tinh bột, giúp đường huyết lên êm.\n- Gạo lứt nảy mầm (GABA rice): Quá trình ngâm ủ làm tăng GABA, giảm axit phytic, hạt mềm dễ nhai hơn và vẫn giữ chỉ số GI thấp.\n- Lưu ý quan trọng về gạo lứt huyết rồng: Dù giàu dinh dưỡng cho người gầy yếu, một số giống huyết rồng có hàm lượng amylopectin cao và GI khá cao (xấp xỉ 70–75), người tiểu đường ăn nhiều dễ tăng đường huyết sau ăn.",
    "caution": "Hãy kiểm tra đường huyết mao mạch sau ăn 2 giờ khi đổi sang một loại gạo lứt mới để xác nhận loại nào phù hợp nhất với cơ địa của bạn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "gao-lut-den-huyen-ngoc-2kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết?",
      "Phân biệt các loại gạo lứt phổ biến và chọn loại phù hợp thể trạng?"
    ],
    "priority": 92,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-03",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
    "aliases": [
      "tieu duong an bao nhieu com gao lut",
      "lượng cơm gạo lứt mỗi bữa cho người đái tháo đường",
      "1 chén cơm gạo lứt bao nhiêu carb"
    ],
    "short_answer": "Mức khởi điểm an toàn thường là 1/2 đến 1 chén cơm gạo lứt nhỏ (khoảng 80–130g cơm chín, cung cấp ~20–30g tinh bột) mỗi bữa, kết hợp nhiều rau xanh và đạm sạch.",
    "answer": "Dù gạo lứt có chỉ số đường huyết (GI) thấp hơn gạo trắng, tổng tải lượng đường huyết (Glycemic Load – GL) vẫn phụ thuộc trực tiếp vào lượng cơm bạn ăn.\nTheo nguyên tắc Đĩa Ăn Tiểu Đường kết hợp Thực Dưỡng Hiện Đại: chỉ dành 1/4 đĩa cho cơm gạo lứt (khoảng 80–130g cơm chín tùy cân nặng và mức độ vận động), 1/2 đĩa là rau củ không tinh bột (rau lá xanh, bông cải, mướp đắng, đậu bắp) và 1/4 đĩa là đạm sạch (đậu phụ, tempeh, đậu hạt, cá nhỏ hoặc trứng). Nên ăn theo thứ tự: Rau xanh trước → Đạm và chất béo tốt → Cơm gạo lứt sau cùng, nhai kỹ, giúp giảm đỉnh đường huyết sau ăn 20–35%.",
    "caution": "Người lao động nặng hoặc đang dùng thuốc dễ gây hạ đường huyết cần tham khảo bác sĩ hoặc chuyên gia dinh dưỡng để điều chỉnh lượng tinh bột an toàn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc không?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-04",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết như thế nào?",
    "aliases": [
      "cach nau com gao lut cho nguoi tieu duong",
      "tinh bột kháng gạo lứt",
      "nấu gạo lứt với đậu giảm đường huyết"
    ],
    "short_answer": "Nên nấu gạo lứt trộn 15–20% đậu hạt (đậu đỏ, đậu đen, đậu lăng), nấu chín vừa không quá nhừ nát, tránh xay thành cháo nhuyễn mịn và có thể tận dụng cơ chế tạo tinh bột kháng (Resistant Starch).",
    "answer": "Cấu trúc vật lý của hạt tinh bột quyết định rất lớn đến tốc độ hấp thu glucose ở ruột non:\n1. Trộn đậu hạt khi nấu: Thêm 15–20% đậu đỏ nhỏ, đậu đen hoặc đậu gà vào nồi cơm gạo lứt giúp tăng protein và chất xơ hòa tan, kéo giảm chỉ số GI của cả bữa ăn.\n2. Không nấu quá nhừ nát: Cháo ninh nhuyễn hoặc bột gạo lứt xay mịn làm tăng diện tích tiếp xúc với enzyme tiêu hóa, khiến đường huyết tăng nhanh hơn cơm nguyên hạt.\n3. Tạo tinh bột kháng tự nhiên: Để cơm nguội bớt (hoặc bảo quản lạnh 12 giờ rồi hâm ấm lại ở mức vừa) giúp một phần tinh bột chuyển thành tinh bột kháng (RS3), không bị hấp thu thành đường ngay mà đi xuống nuôi lợi khuẩn đại tràng.",
    "caution": "Nếu bảo quản cơm trong tủ lạnh để tạo tinh bột kháng, cần làm nguội nhanh trong vòng 1–2 giờ sau nấu và giữ ở dưới 4°C để tránh vi khuẩn Bacillus cereus gây ngộ độc thực phẩm.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g"
    ],
    "article_slugs": [
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Xích tiểu đậu và bí đỏ trong thực dưỡng có thật sự tốt cho người tiểu đường?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-05",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết hoặc insulin không?",
    "aliases": [
      "an thuc duong bo thuoc tieu duong duoc khong",
      "ngưng thuốc tiểu đường khi ăn gạo lứt",
      "bỏ insulin theo thực dưỡng"
    ],
    "short_answer": "Tuyệt đối không tự ý ngưng thuốc hạ đường huyết hay insulin; chế độ ăn thực dưỡng chỉ hỗ trợ kiểm soát đường huyết tốt hơn, và mọi thay đổi liều thuốc phải do bác sĩ chuyên khoa quyết định dựa trên chỉ số xét nghiệm.",
    "answer": "Đây là nguyên tắc an toàn y khoa quan trọng nhất. Khi áp dụng Thực Dưỡng Hiện Đại đúng cách (giảm tinh bột tinh chế, tăng chất xơ, giảm cân lành mạnh), độ nhạy insulin thường cải thiện sau vài tuần đến vài tháng, khiến đường huyết có xu hướng hạ xuống mức ổn định hơn.\nLúc này, việc cần làm là ghi chép nhật ký đường huyết đói và sau ăn 2 giờ, mang theo kết quả tái khám (bao gồm HbA1c) để bác sĩ chủ động giảm liều thuốc từng bước an toàn. Tự ý bỏ thuốc đột ngột có thể gây tăng đường huyết cấp tính, nhiễm toan ceton (đặc biệt ở tuýp 1) hoặc âm thầm thúc đẩy biến chứng võng mạc, thận và thần kinh ngoại biên.",
    "caution": "Cảnh báo y khoa: Ngưng thuốc tiểu đường đột ngột có thể dẫn đến biến chứng nguy hiểm. Luôn phối hợp chặt chẽ với bác sĩ nội tiết trong quá trình điều chỉnh chế độ ăn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Người tiền tiểu đường áp dụng thực dưỡng hiện đại thế nào để cải thiện HbA1c?",
      "Người tiểu đường tuýp 2 ăn gạo lứt có làm tăng đường huyết không?"
    ],
    "priority": 95,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-06",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Xích tiểu đậu (đậu đỏ nhỏ) và bí đỏ trong thực dưỡng có thật sự tốt cho người tiểu đường?",
    "aliases": [
      "xich tieu dau bi do tieu duong",
      "món đậu đỏ bí đỏ phổ tai",
      "bí đỏ có làm tăng đường huyết không"
    ],
    "short_answer": "Món xích tiểu đậu hầm bí đỏ phổ tai giàu chất xơ hòa tan và khoáng chất hỗ trợ tiêu hóa, ổn định đường huyết, nhưng bí đỏ chứa tinh bột nên cần ăn lượng vừa phải và tính vào khẩu phần tinh bột của bữa.",
    "answer": "Trong thực dưỡng, món xích tiểu đậu hầm bí đỏ và phổ tai (kombu) là món dưỡng Tỳ, bổ Thận rất nổi tiếng. Theo phân tích dinh dưỡng Tây Y:\n- Xích tiểu đậu (đậu đỏ hạt nhỏ): Có chỉ số GI rất thấp (~25–30), giàu chất xơ hòa tan, protein thực vật, kali và polyphenol hỗ trợ cải thiện độ nhạy insulin.\n- Bí đỏ: Giàu beta-carotene và polysaccharide hỗ trợ chống oxy hóa, nhưng khi nấu chín mềm, bí đỏ có GI trung bình–cao (~65–75) dù tải lượng đường huyết (GL) trên 100g không quá cao (~4–6).\nVì vậy, người tiểu đường hoàn toàn có thể ăn món này với tỷ lệ nhiều đậu đỏ, ít bí đỏ (khoảng 1/2 chén nhỏ/bữa) và giảm tương ứng một phần cơm gạo lứt trong bữa đó.",
    "caution": "Người tiểu đường có kèm bệnh thận mạn (đang phải hạn chế Kali) hoặc bệnh tuyến giáp cần lưu ý lượng đậu đỏ và phổ tai (giàu i-ốt) trong món này.",
    "product_handles": [
      "xich-tieu-dau-song-1-kg",
      "bot-nem-tao-bien-hu-350gr"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết?",
      "Người bệnh thận mạn ăn gạo lứt, đậu và rong biển có nguy hiểm không?",
      "Người bị suy giáp và cường giáp ăn rong biển cần lưu ý gì?"
    ],
    "priority": 84,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-07",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiền tiểu đường và kháng insulin áp dụng thực dưỡng hiện đại thế nào để cải thiện HbA1c?",
    "aliases": [
      "tien tieu duong an thuc duong",
      "kháng insulin ăn gạo lứt",
      "giảm hba1c bằng thực dưỡng",
      "phòng ngừa tiểu đường tuýp 2"
    ],
    "short_answer": "Giai đoạn tiền tiểu đường là 'thời điểm vàng': áp dụng Thực Dưỡng Hiện Đại giảm tinh bột tinh chế, tăng chất xơ 30g/ngày kết hợp giảm 5–7% cân nặng thừa và đi bộ sau ăn giúp cải thiện độ nhạy insulin rõ rệt.",
    "answer": "Tiền tiểu đường (HbA1c từ 5,7% đến 6,4%) là giai đoạn tế bào beta tụy vẫn còn khả năng phục hồi tốt nếu giảm áp lực kháng insulin. Chiến lược Thực Dưỡng Hiện Đại tập trung vào 4 mũi nhọn:\n1. Thay thế 100% tinh bột trắng (cơm trắng, bánh mì trắng, bún phở trắng) bằng ngũ cốc lứt và đậu hạt trong khẩu phần vừa đủ.\n2. Loại bỏ hoàn toàn đường lỏng (trà sữa, nước ngọt, nước ép trái cây lọc bỏ xơ) để giảm gánh nặng fructose lên gan.\n3. Tăng chất xơ hòa tan và thực phẩm lên men tự nhiên (Miso, Natto) giúp lợi khuẩn sinh axit béo chuỗi ngắn (SCFA như butyrate), trực tiếp tăng nhạy cảm insulin.\n4. Kết hợp vận động nhẹ 15–20 phút sau bữa ăn chính (đi bộ chậm) để cơ xương tiêu thụ glucose không cần nhiều insulin.",
    "caution": "Cần tái kiểm tra đường huyết đói và HbA1c sau mỗi 3–6 tháng để đánh giá hiệu quả thực tế và kịp thời điều chỉnh.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Người gan nhiễm mỡ ăn thực dưỡng hiện đại có cải thiện không?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 87,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-08",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Trái cây và đồ ngọt tự nhiên (mạch nha, đường thốt nốt): người tiểu đường ăn thực dưỡng dùng sao cho an toàn?",
    "aliases": [
      "tieu duong an trai cay gi",
      "mạch nha cho người tiểu đường",
      "đường thốt nốt thực dưỡng tiểu đường",
      "người tiểu đường ăn ngọt tự nhiên"
    ],
    "short_answer": "Mạch nha, đường thốt nốt hay mật hoa dừa vẫn là đường đơn/đôi làm tăng đường huyết nhanh nên người tiểu đường cần hạn chế tối đa; với trái cây, chỉ chọn loại ít ngọt nguyên múi (ổi, táo xanh, bưởi, dâu) với lượng nhỏ.",
    "answer": "Một sai lầm thường gặp là nghĩ rằng chất tạo ngọt tự nhiên trong thực dưỡng như mạch nha gạo lứt hay đường thốt nốt 'an toàn cho người tiểu đường'. Thực tế sinh hóa cho thấy mạch nha chứa maltose có chỉ số GI rất cao (thậm chí cao hơn đường trắng), còn đường thốt nốt chủ yếu là sucrose — đều gây tăng vọt đường huyết sau ăn.\nVới trái cây, người tiểu đường nên chọn nhóm ít đường, giàu chất xơ (ổi, bưởi, táo xanh, thanh long trắng, quả mọng), ăn nguyên quả thay vì ép nước, lượng khoảng 80–100g/lần và dùng ngay sau bữa ăn chính hoặc làm bữa phụ kèm vài hạt hạnh nhân/óc chó để làm chậm hấp thu đường.",
    "caution": "Không dùng nước ép trái cây, trái cây sấy khô tẩm đường hoặc si-rô tự nhiên thay thế bữa ăn ở người đang kiểm soát đường huyết.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Đường tinh luyện tác động thế nào đến môi trường viêm và nguy cơ bệnh mạn tính?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-09",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
    "aliases": [
      "ha duong huyet khi an thuc duong",
      "run tay vã mồ hôi khi ăn gạo lứt",
      "xử trí hạ đường huyết"
    ],
    "short_answer": "Người đang uống thuốc nhóm Sulfonylurea hoặc tiêm Insulin nếu đột ngột giảm cơm khi chuyển sang thực dưỡng rất dễ bị hạ đường huyết (run tay, vã mồ hôi, chóng mặt); cần áp dụng ngay quy tắc 15–15.",
    "answer": "Khi bạn chuyển sang ăn thực dưỡng ít tinh bột hơn nhưng vẫn giữ nguyên liều thuốc hạ đường huyết cũ, đường huyết có thể tụt xuống dưới 70 mg/dL (3,9 mmol/L). Triệu chứng sớm gồm: run tay, đói cồn cào, vã mồ hôi lạnh, tim đập nhanh, hoa mắt.\nCách xử trí chuẩn y khoa (Quy tắc 15–15): Nạp ngay 15g đường hấp thu nhanh (1/2 ly nước đường ấm, 3–4 viên kẹo glucose hoặc 1 thìa canh mật ong) — lúc này tuyệt đối không ăn cơm gạo lứt vì hấp thu quá chậm. Đợi 15 phút rồi đo lại đường huyết; nếu vẫn dưới 70 mg/dL thì lặp lại thêm 15g. Khi đường huyết ổn định, ăn nhẹ một phần tinh bột phức (như nửa chén cơm lứt hoặc bánh gạo lứt) để tránh tụt lại, và báo ngay cho bác sĩ để giảm liều thuốc.",
    "caution": "Hạ đường huyết nặng có thể gây hôn mê. Luôn mang theo máy đo đường huyết cá nhân và nguồn đường nhanh trong tuần đầu điều chỉnh chế độ ăn.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc không?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Phản ứng thải độc khi mới ăn thực dưỡng khác gì dấu hiệu thiếu chất?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-tieuduong-10",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Thực dưỡng cho phụ nữ tiểu đường thai kỳ cần những lưu ý bắt buộc nào?",
    "aliases": [
      "tieu duong thai ky an gao lut",
      "thực dưỡng cho bà bầu tiểu đường",
      "ăn gạo lứt khi mang thai bị tiểu đường"
    ],
    "short_answer": "Mẹ bầu tiểu đường thai kỳ có thể dùng gạo lứt thay gạo trắng với khẩu phần chia nhỏ 5–6 bữa/ngày, nhưng bắt buộc phải đảm bảo đủ đạm, sắt, canxi, folate, DHA và tuyệt đối không kiêng khem cực đoan gây thiếu ceton cho thai nhi.",
    "answer": "Tiểu đường thai kỳ đòi hỏi vừa giữ đường huyết ổn định (đói < 95 mg/dL, sau ăn 1 giờ < 140 mg/dL hoặc 2 giờ < 120 mg/dL tùy phác đồ), vừa cung cấp đủ năng lượng và dưỡng chất cho thai nhi phát triển.\nNguyên tắc Thực Dưỡng Hiện Đại cho mẹ bầu tiểu đường thai kỳ:\n- Chọn gạo lứt mềm, yến mạch nguyên hạt, đậu hạt với khẩu phần chia đều 3 bữa chính + 2–3 bữa phụ nhỏ để không tăng đỉnh đường huyết và không để đói kéo dài.\n- Đảm bảo đủ protein sạch mỗi bữa (đậu phụ, đậu hạt, trứng, cá nhỏ ít thủy ngân, thịt nạc trắng) cùng rau xanh đậm.\n- Tránh ăn quá mặn (tương, mơ muối dùng rất ít) để phòng ngừa tiền sản giật, và tránh rong biển giàu i-ốt quá mức như kombu.",
    "caution": "Mọi kế hoạch dinh dưỡng trong tiểu đường thai kỳ phải được theo dõi sát cùng bác sĩ sản khoa và chuyên gia dinh dưỡng lâm sàng.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Phụ nữ mang thai và đang cho con bú có nên ăn thực dưỡng không?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-01",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Ăn thực dưỡng có hỗ trợ kiểm soát tăng huyết áp không? Cơ chế Đông – Tây Y là gì?",
    "aliases": [
      "cao huyet ap an thuc duong duoc khong",
      "thực dưỡng cho người tăng huyết áp",
      "ăn gạo lứt hạ huyết áp"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại phiên bản giảm muối hỗ trợ kiểm soát huyết áp rất tốt nhờ giàu Kali, Magie, chất xơ hòa tan và ít chất béo bão hòa — tương đồng với cơ chế của chế độ ăn DASH trong tim mạch học hiện đại.",
    "answer": "Dưới góc nhìn Tây Y, tăng huyết áp liên quan mật thiết đến thừa Natri, thiếu Kali/Magie, xơ cứng thành mạch và kháng insulin. Chế độ ăn Thực Dưỡng Hiện Đại (nhiều ngũ cốc nguyên cám, rau củ giàu kali, đậu hạt giàu magie, hạn chế thịt đỏ và đồ ăn công nghiệp) giúp cải thiện chức năng nội mô mạch máu, tăng sản xuất oxit nitric (NO) làm giãn mạch và giảm huyết áp tâm thu tương tự mô hình DASH.\nTheo Đông Y, tăng huyết áp thường thuộc phạm trù Huyễn vựng (Can dương thượng cang, Đàm trọc ứ trệ). Ăn uống thanh đạm, ít dầu mỡ, ít rượu bia giúp hóa đàm, bình can và hạ hỏa.\nĐiểm mấu chốt: Phải điều chỉnh giảm lượng muối, tương và dưa muối xuống mức an toàn (dưới 5g muối/ngày theo WHO).",
    "caution": "Người tăng huyết áp cần duy trì uống thuốc huyết áp đều đặn theo toa bác sĩ, đo huyết áp tại nhà mỗi ngày và không tự ý ngưng thuốc.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "tra-la-sen-20-goi",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Muối mè có thay thế hoàn toàn muối ăn cho người tim mạch không?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?"
    ],
    "priority": 94,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-02",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
    "aliases": [
      "cao huyet ap an tuong tamari duoc khong",
      "người huyết áp cao ăn miso mơ muối",
      "miso có làm tăng huyết áp không"
    ],
    "short_answer": "Vẫn có thể dùng với lượng nhỏ có kiểm soát (ví dụ 1 chén súp miso loãng hoặc 1 thìa cà phê tamari/ngày) và trừ vào tổng định mức muối dưới 5g/ngày; tránh ăn mơ muối nguyên trái thường xuyên nếu huyết áp chưa ổn định.",
    "answer": "Đây là câu hỏi rất quan trọng về mặt lâm sàng. Các gia vị lên men thực dưỡng như Tamari, Miso và Mơ muối đều có hàm lượng Natri cao để bảo quản tự nhiên. Tuy nhiên, một tổng quan nghiên cứu trên PMC (2020) về thói quen ăn súp Miso ở Nhật Bản cho thấy: khác với muối tinh luyện đơn thuần, các peptide sinh học tạo ra trong quá trình lên men đậu nành ở Miso có tác dụng làm dịu hoạt động hệ thần kinh giao cảm, nên việc dùng 1 chén súp miso loãng hằng ngày trong các nghiên cứu quan sát không làm tăng huyết áp tương ứng như lượng muối tương đương.\nDù vậy, với người đã chẩn đoán tăng huyết áp hoặc suy tim, nguyên tắc an toàn Tây Y vẫn là kiểm soát tổng lượng Natri dưới 2.000 mg/ngày (tương đương < 5g muối). Hãy nêm nhạt, pha loãng súp miso với nhiều rau củ giàu Kali (củ cải, hành baro, wakame ngâm kỹ) và hạn chế mơ muối.",
    "caution": "Người tăng huyết áp khó kiểm soát, suy tim hoặc bệnh thận có phù cần tham khảo bác sĩ về giới hạn Natri nghiêm ngặt (thường < 1.500 mg/ngày).",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Ăn thực dưỡng có hỗ trợ kiểm soát tăng huyết áp không?",
      "Muối mè có thay thế hoàn toàn muối ăn cho người tim mạch không?",
      "Tương Miso: cách nấu súp Miso chuẩn không làm chết lợi khuẩn?"
    ],
    "priority": 91,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-03",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao (LDL-C, Triglyceride, HDL-C)?",
    "aliases": [
      "mo mau cao an thuc duong",
      "cholesterol cao ăn gạo lứt",
      "giảm mỡ máu bằng thực dưỡng",
      "rối loạn lipid máu thực dưỡng"
    ],
    "short_answer": "Chế độ ăn Thực Dưỡng Hiện Đại giúp giảm rõ rệt Cholesterol toàn phần và LDL-C ('mỡ xấu') nhờ loại bỏ chất béo bão hòa/trans, đồng thời tăng chất xơ hòa tan kéo muối mật ra ngoài; riêng Triglyceride cần kiểm soát thêm lượng tinh bột và đường.",
    "answer": "Cơ chế sinh hóa của Thực Dưỡng Hiện Đại đối với rối loạn lipid máu gồm 3 tầng:\n1. Giảm LDL-C: Chất xơ hòa tan (beta-glucan trong yến mạch, pectin trong rau củ, chất xơ đậu hạt) gắn kết với axit mật trong ruột và đào thải qua phân, buộc gan phải lấy cholesterol LDL trong máu để tổng hợp axit mật mới. Thử nghiệm lâm sàng MADIAB (Ma-Pi 2) ghi nhận mức giảm LDL-C và tỷ số LDL/HDL vượt trội.\n2. Kiểm soát Triglyceride: Lưu ý rằng ăn quá nhiều cơm gạo lứt (dư thừa tổng calo tinh bột) vẫn có thể làm Triglyceride khó giảm. Do đó cần cân đối tinh bột ở mức vừa phải và tăng dầu béo không bão hòa (hạt lanh, óc chó, cá béo).\n3. Bảo vệ HDL-C: Kết hợp chất béo lành mạnh (mè, dầu ô-liu, cá) và vận động aerobic đều đặn.",
    "caution": "Nếu bạn có chỉ số LDL-C rất cao hoặc có nguy cơ tim mạch cao đang dùng thuốc Statin, cần tiếp tục dùng thuốc theo chỉ định bác sĩ song song với điều chỉnh chế độ ăn.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Ăn gạo lứt, đậu hạt có ảnh hưởng đến Triglyceride tăng cao không?",
      "Vai trò của chất xơ hòa tan, phytosterol và dầu mè trong phòng ngừa xơ vữa động mạch?",
      "Người gan nhiễm mỡ ăn thực dưỡng hiện đại có cải thiện không?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-04",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Vai trò của chất xơ hòa tan, phytosterol và dầu mè nguyên chất trong phòng ngừa xơ vữa động mạch?",
    "aliases": [
      "xo vua dong mach an thuc duong",
      "dầu mè nguyên chất tốt cho tim mạch",
      "phytosterol trong mè và gạo lứt"
    ],
    "short_answer": "Phytosterol trong mè và cám gạo lứt cạnh tranh làm giảm hấp thu cholesterol tại ruột, còn sesamin/sesamol trong dầu mè ép lạnh và chất xơ hòa tan giúp giảm oxy hóa LDL — bước khởi đầu của mảng xơ vữa.",
    "answer": "Xơ vữa động mạch không chỉ do cholesterol cao mà còn do quá trình oxy hóa LDL và viêm mạn tính tại lớp nội mô mạch máu. Thực Dưỡng Hiện Đại cung cấp bộ ba bảo vệ tự nhiên:\n- Phytosterol (có nhiều trong hạt mè, cám gạo lứt, đậu nành): Cấu trúc tương tự cholesterol nên cạnh tranh hấp thu ở ruột non, giúp giảm lượng cholesterol đi vào máu.\n- Lignan (sesamin, sesamolin) và Vitamin E trong mè/dầu mè ép lạnh: Chống oxy hóa mạnh, hạn chế biến đổi LDL thành dạng LDL oxy hóa dễ bám thành mạch.\n- Chất xơ hòa tan: Nuôi lợi khuẩn sản xuất propionate giúp ức chế nhẹ enzyme tổng hợp cholesterol tại gan.",
    "caution": "Dầu mè nguyên chất rất giàu năng lượng (~120 kcal/thìa canh), nên dùng vừa phải (1–2 thìa cà phê/bữa) và không đun ở nhiệt độ quá cao gây cháy khét.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl",
      "nhiet-do-nau-an-an-toan-duong-chat-diem-khoi-dau-an-acrylamide-ages"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?",
      "Người bệnh mạch vành và sau đặt stent nên ăn gì và tránh gì?",
      "Dầu ăn trong thực dưỡng dùng loại nào để không bị oxy hóa khi nấu nướng?"
    ],
    "priority": 79,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-05",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Người đang dùng thuốc chống đông máu (như Warfarin) ăn rong biển, Natto và rau xanh đậm cần lưu ý gì?",
    "aliases": [
      "uong thuoc chong dong mau an natto duoc khong",
      "warfarin và vitamin k thực dưỡng",
      "thuốc kháng đông ăn rong biển rau xanh"
    ],
    "short_answer": "Người dùng thuốc kháng vitamin K (Warfarin/Acenocoumarol) cần tuyệt đối tránh Natto (quá giàu Vitamin K2) và phải giữ lượng rau lá xanh đậm ổn định mỗi ngày, không ăn lúc quá nhiều lúc bỏ hẳn.",
    "answer": "Đây là tương tác thuốc – thực phẩm cực kỳ quan trọng trong tim mạch học:\n- Natto (đậu nành lên men) chứa hàm lượng Vitamin K2 (MK-7) cực cao, có thể đối kháng mạnh làm mất tác dụng của thuốc kháng đông Warfarin/Sintrom, gây nguy cơ hình thành cục máu đông. Do đó, người đang dùng nhóm thuốc này không nên ăn Natto.\n- Với rau lá xanh đậm (cải xoăn, cải bó xôi, bông cải) và rong biển: Chúng chứa Vitamin K1. Bạn không cần kiêng tuyệt đối, nhưng phải duy trì khẩu phần ổn định đều đặn hằng ngày để bác sĩ chỉnh liều thuốc đạt chỉ số INR mục tiêu.\n- Lưu ý: Các thuốc chống đông thế hệ mới (DOAC như Rivaroxaban, Apixaban, Dabigatran) không tương tác với Vitamin K, nhưng vẫn cần thận trọng với thảo dược đậm đặc (như gừng liều cao, nghệ liều cao).",
    "caution": "Luôn hỏi trực tiếp bác sĩ tim mạch về loại thuốc chống đông bạn đang dùng (kháng Vitamin K hay DOAC) trước khi thêm Natto, trà thảo mộc hoặc thực phẩm bổ sung vào thực đơn.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh",
      "tang-cuong-mien-dich-duong-ho-hap-giao-mua-beta-glucan-yen-mach-nam-dong-co"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Người bệnh mạch vành và sau đặt stent nên ăn gì và tránh gì?",
      "Vai trò của Vitamin D và Vitamin K2 trong hấp thu canxi ở người ăn thực dưỡng?",
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-06",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Thực dưỡng cho người bệnh mạch vành và sau đặt stent: nên ăn gì và tránh gì?",
    "aliases": [
      "benh mach vanh an thuc duong",
      "sau đặt stent tim ăn gạo lứt được không",
      "chế độ ăn thực dưỡng cho người bệnh tim"
    ],
    "short_answer": "Người bệnh mạch vành sau đặt stent nên ăn nhạt, ưu tiên ngũ cốc lứt mềm, rau củ hấp, đậu hạt, cá béo giàu Omega-3 2–3 bữa/tuần; tránh tuyệt đối mỡ động vật bão hòa, đồ chiên đi chiên lại, thực phẩm quá mặn và đường tinh luyện.",
    "answer": "Sau đặt stent mạch vành, mục tiêu dinh dưỡng là chống tái hẹp stent, ổn định mảng xơ vữa và kiểm soát đồng thời 3 yếu tố: huyết áp, mỡ máu và đường huyết.\n- Nên ưu tiên: Cơm gạo lứt mềm/yến mạch, rau củ đa màu sắc giàu chất chống oxy hóa, đậu lăng/đậu đỏ, cá biển nhỏ giàu Omega-3 (cá trích, cá mòi, cá hồi tự nhiên), hạt lanh/óc chó, súp rau củ ấm nêm nhạt.\n- Nên tránh: Da mỡ động vật, nội tạng, bơ thực vật chứa trans-fat, đồ muối mặn lâu ngày, nước ngọt và rượu bia.\n- Lưu ý dùng bữa: Ăn thành 3 bữa chính vừa phải, không ăn quá no vào buổi tối để tránh tăng áp lực lên tim và cơ hoành.",
    "caution": "Người sau đặt stent thường phải dùng thuốc kháng kết tập tiểu cầu kép (như Aspirin + Clopidogrel/Ticagrelor). Không tự ý ngưng thuốc và cần thông báo với bác sĩ nếu có dấu hiệu bầm tím bất thường hoặc đau ngực.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl",
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Người đang dùng thuốc chống đông máu ăn rong biển, Natto và rau xanh đậm cần lưu ý gì?",
      "Ăn thực dưỡng có hỗ trợ kiểm soát tăng huyết áp không?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-07",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Muối mè (Gomasio) có thay thế hoàn toàn muối ăn cho người tim mạch không? Tỷ lệ pha chuẩn là bao nhiêu?",
    "aliases": [
      "muoi me gomasio cho nguoi cao huyet ap",
      "tỷ lệ làm muối mè chuẩn",
      "ăn muối mè có bị tăng huyết áp không"
    ],
    "short_answer": "Muối mè tỷ lệ nhạt (15–20 phần mè : 1 phần muối biển) giúp giảm đáng kể lượng Natri nạp vào so với chấm muối trực tiếp, nhưng vẫn chứa muối nên người tăng huyết áp chỉ nên dùng 1–2 thìa cà phê/ngày.",
    "answer": "Trong thực dưỡng, muối mè (Gomasio) được nghiền thủ công bằng cối suribachi để tinh dầu mè bao bọc quanh hạt muối nhỏ, tạo cảm giác đậm đà tự nhiên dù lượng muối thực tế rất ít.\n- Tỷ lệ cho người tim mạch, tăng huyết áp: Nên pha nhạt ở mức 16:1 đến 20:1 (16–20 phần mè rang vàng : 1 phần muối biển rang), thay vì tỷ lệ mặn 10:1 hoặc 12:1 của thực dưỡng cổ điển.\n- Lợi ích sinh học: Mè giàu chất béo không bão hòa, magie, canxi và sesamin tốt cho mạch máu. Khi rắc 1 thìa cà phê muối mè tỷ lệ 18:1 lên cơm, lượng muối nạp vào chỉ khoảng 0,2–0,3g, thấp hơn nhiều so với việc chấm nước mắm hay nước tương công nghiệp.",
    "caution": "Nếu bạn đang phải ăn kiêng Natri nghiêm ngặt (suy tim, thận mạn có phù), hãy dùng mè rang giã dập không pha muối.",
    "product_handles": [
      "muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g",
      "hat-me-vang-huu-co-c-lavie-200g"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Ăn thực dưỡng có hỗ trợ kiểm soát tăng huyết áp không?",
      "Mè đen, cá cơm nhỏ và rau họ cải: so sánh nguồn canxi thực tế?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-08",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Chế độ ăn thực dưỡng có giúp giảm nhịp tim nhanh, hồi hộp do rối loạn thần kinh thực vật không?",
    "aliases": [
      "hoi hop tim dap nhanh an thuc duong",
      "rối loạn thần kinh thực vật thực dưỡng",
      "giảm nhịp tim nhanh bằng ăn uống"
    ],
    "short_answer": "Chế độ ăn thực dưỡng giúp ổn định đường huyết, cắt chất kích thích (cà phê, đường tinh luyện) và bổ sung magie, vitamin B1 — từ đó hỗ trợ làm dịu hệ thần kinh giao cảm và giảm cơn hồi hộp chức năng.",
    "answer": "Nhiều cơn hồi hộp, tim đập nhanh không do bệnh thực thể tại tim mà bắt nguồn từ tăng hoạt động thần kinh giao cảm, tụt đường huyết phản ứng sau khi ăn quá nhiều đồ ngọt, thiếu magie/kali hoặc dùng nhiều caffeine.\nThực Dưỡng Hiện Đại hỗ trợ ổn định nhịp tim chức năng qua 3 cơ chế:\n1. Đường huyết phẳng: Ngũ cốc nguyên cám giải phóng glucose từ từ, tránh hiện tượng tụt đường huyết kích hoạt tiết adrenaline gây trống ngực.\n2. Giàu Magie & Vitamin B1: Lớp cám gạo lứt, hạt bí, đậu hạt và rau xanh là nguồn magie tự nhiên giúp ổn định điện thế màng tế bào cơ tim và làm dịu thần kinh.\n3. Cắt tác nhân kích thích: Thay cà phê, trà đặc, nước tăng lực bằng trà bancha hoặc trà gạo lứt rang không/rất ít caffeine.",
    "caution": "Tim đập nhanh, hồi hộp kèm khó thở, đau ngực hoặc choáng váng cần đi khám chuyên khoa tim mạch (điện tâm đồ, xét nghiệm tuyến giáp, thiếu máu) để loại trừ rối loạn nhịp thực thể hoặc cường giáp.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Căng thẳng kéo dài, lo âu và rối loạn thần kinh thực vật: ăn uống thực dưỡng điều chỉnh ra sao?",
      "Người bị suy giáp và cường giáp ăn rong biển cần lưu ý gì?",
      "Đồ uống thực dưỡng tốt cho hệ tim mạch gồm những loại nào?"
    ],
    "priority": 77,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-09",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Ăn gạo lứt, đậu hạt có ảnh hưởng đến chỉ số Triglyceride tăng cao không?",
    "aliases": [
      "triglyceride cao an gao lut duoc khong",
      "tăng triglyceride có nên ăn nhiều cơm gạo lứt",
      "giảm triglyceride bằng thực dưỡng"
    ],
    "short_answer": "Gạo lứt tốt hơn hẳn cơm trắng và đường, nhưng nếu ăn quá nhiều cơm gạo lứt vượt nhu cầu năng lượng, gan vẫn chuyển tinh bột dư thành Triglyceride; do đó cần giảm khẩu phần cơm, cắt sạch đường lỏng và tăng Omega-3.",
    "answer": "Một kết quả thú vị ngay trong thử nghiệm lâm sàng MADIAB (so sánh chế độ thực dưỡng Ma-Pi 2 giàu carbohydrate với chế độ chuẩn) là nhóm thực dưỡng giảm LDL-C rất mạnh nhưng mức giảm Triglyceride lại khiêm tốn hơn nhóm ăn ít carb hơn. Lý do sinh hóa rất rõ: gan tổng hợp Triglyceride chủ yếu từ đường fructose, rượu bia và phần carbohydrate dư thừa năng lượng.\nĐể hạ Triglyceride hiệu quả theo Thực Dưỡng Hiện Đại:\n- Giữ lượng cơm gạo lứt ở mức vừa đủ (khoảng 1 chén nhỏ/bữa), thay một phần cơm bằng đậu hạt và rau xanh.\n- Cắt tuyệt đối rượu bia, nước ngọt, bánh kẹo và hạn chế trái cây quá ngọt.\n- Tăng cường axit béo Omega-3 (cá béo 2–3 bữa/tuần, hạt lanh xay, hạt chia) và vận động thể lực ít nhất 150 phút/tuần.",
    "caution": "Nếu chỉ số Triglyceride vượt trên 500 mg/dL (5,6 mmol/L), bạn có nguy cơ viêm tụy cấp và cần tuân thủ thuốc hạ mỡ máu của bác sĩ ngay lập tức.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?",
      "Người gan nhiễm mỡ ăn thực dưỡng hiện đại có cải thiện không?",
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng chất béo tốt như thế nào?"
    ],
    "priority": 81,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-timmach-10",
    "topic": "Tim mạch, Huyết áp & Mỡ máu",
    "question": "Đồ uống thực dưỡng tốt cho hệ tim mạch gồm những loại nào?",
    "aliases": [
      "tra thuc duong tot cho tim mach",
      "trà gạo lứt rang tim mạch",
      "trà đậu đen xanh lòng huyết áp",
      "trà bancha tim mạch"
    ],
    "short_answer": "Ba loại thức uống thực dưỡng thân thiện nhất cho tim mạch là trà Bancha (Kukicha) ít caffeine giàu catechin, trà đậu đen xanh lòng rang giàu anthocyanin/kali và trà gạo lứt rang ấm bụng không gây kích thích nhịp tim.",
    "answer": "Người có bệnh tim mạch hoặc tăng huyết áp thường nhạy cảm với caffeine cao và đường trong đồ uống công nghiệp. Thực Dưỡng Hiện Đại ưu tiên các thức uống tự nhiên giàu polyphenol bảo vệ thành mạch:\n1. Trà Bancha / Kukicha (trà cành 3 năm): Hàm lượng caffeine rất thấp, giàu chất chống oxy hóa catechin và L-theanine giúp thư giãn mạch máu, không gây mất ngủ hay đánh trống ngực.\n2. Trà đậu đen xanh lòng rang: Vỏ đậu đen chứa anthocyanin hỗ trợ chống oxy hóa mạch máu và giàu kali tự nhiên.\n3. Trà gạo lứt rang: Không chứa caffeine, giúp giữ ấm Tỳ Vị, thay thế hoàn hảo cho nước ngọt hay trà sữa.\nLưu ý: Uống nước ấm rải đều trong ngày, không uống quá đặc vào sát giờ đi ngủ.",
    "caution": "Người suy tim sung huyết hoặc bệnh thận mạn có chỉ định hạn chế dịch nhập cần tính cả lượng trà vào tổng lượng nước cho phép trong ngày.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Trà gạo lứt rang, trà Bancha và trà đậu đen xanh lòng: cách pha và thời điểm uống phù hợp?",
      "Ăn thực dưỡng có hỗ trợ kiểm soát tăng huyết áp không?",
      "Chế độ ăn thực dưỡng có giúp giảm nhịp tim nhanh, hồi hộp không?"
    ],
    "priority": 78,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-01",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Người đau dạ dày, viêm loét hang vị ăn cơm gạo lứt cứng có làm tổn thương niêm mạc không?",
    "aliases": [
      "dau da day an gao lut duoc khong",
      "viêm loét dạ dày ăn cơm gạo lứt",
      "gạo lứt có hại dạ dày không",
      "viêm hang vị ăn thực dưỡng"
    ],
    "short_answer": "Cơm gạo lứt nấu khô cứng và nhai vội có thể gây cọ xát cơ học và đầy bụng ở người đang viêm loét dạ dày cấp; giải pháp đúng là chọn gạo lứt mềm, ngâm kỹ, nấu cháo/kem gạo lứt hoặc pha 50% gạo trắng và nhai thật nhuyễn.",
    "answer": "Gạo lứt chứa nhiều chất xơ không hòa tan ở lớp vỏ cám. Khi niêm mạc dạ dày đang sung huyết hoặc có ổ loét cấp, thức ăn thô cứng làm tăng thời gian co bóp dạ dày và kích thích tiết axit dịch vị nếu không được nghiền kỹ.\nĐể vừa tận dụng lợi ích của thực dưỡng vừa bảo vệ dạ dày:\n- Giai đoạn đau cấp: Ưu tiên cháo gạo lứt nấu nhừ lọc cám (kem gạo lứt), cháo gạo trắng nấu cùng bột sắn dây chín, súp bí đỏ cà rốt nghiền mềm và ăn chia nhỏ 4–5 bữa.\n- Giai đoạn ổn định: Chuyển sang cơm gạo lứt mềm (như gạo lứt ST25 hoặc gạo lứt nảy mầm) ngâm 6–8 tiếng, nấu nhiều nước hơn bình thường và nhai kỹ thành dạng lỏng trước khi nuốt.\n- Theo Đông Y: Dạ dày (Vị) ưa ấm, mềm, sợ lạnh và thô ráp; ăn ấm và đúng giờ là nguyên tắc vàng.",
    "caution": "Nếu đau thượng vị kéo dài, nôn ra máu, đi ngoài phân đen hoặc sụt cân nhanh, cần nội soi dạ dày và tuân thủ phác đồ điều trị của bác sĩ tiêu hóa.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-san-day-460gr",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc",
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
      "Trào ngược dạ dày thực quản ăn thực dưỡng thế nào để giảm ợ chua?",
      "Nhai kỹ trong thực dưỡng có cơ sở sinh học nào theo Tây Y?"
    ],
    "priority": 94,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-02",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Trào ngược dạ dày thực quản (GERD) ăn thực dưỡng thế nào để giảm ợ chua, nóng rát?",
    "aliases": [
      "trao nguoc da day an thuc duong",
      "chào ngược dạ dày ăn gạo lứt",
      "gerd thực dưỡng",
      "ợ chua nóng cổ ăn gì"
    ],
    "short_answer": "Người trào ngược nên ăn bữa nhỏ, khô ráo vừa phải (tránh chan nhiều canh lúc ăn), cắt đồ chua cay, cà phê, dầu mỡ, ăn tối trước khi ngủ ít nhất 3 tiếng và nhai thật kỹ để giảm áp lực dạ dày.",
    "answer": "Trào ngược dạ dày thực quản (GERD) xảy ra khi cơ thắt thực quản dưới giãn bất thường hoặc áp lực trong dạ dày tăng cao đẩy axit lên thực quản. Thực Dưỡng Hiện Đại hỗ trợ giảm triệu chứng qua 4 điều chỉnh cụ thể:\n1. Tách lỏng và đặc: Không uống nhiều nước hay chan ngập canh trong bữa ăn vì làm giãn căng dạ dày; uống nước ấm trước bữa ăn 30 phút hoặc sau ăn 1–2 giờ.\n2. Chọn thực phẩm kiềm tính dịu nhẹ: Cơm lứt mềm, củ cải, cà rốt, bí đỏ, bắp cải hấp, bột sắn dây nấu chín; hạn chế cà chua, cam chanh chua, đồ chiên rán, sô-cô-la, bạc hà và cà phê.\n3. Kiểm soát giờ ăn tối: Kết thúc bữa tối trước 19h (tối thiểu 3 giờ trước khi nằm ngủ) và kê cao đầu giường 15 cm nếu trào ngược về đêm.\n4. Theo Đông Y: Trào ngược liên quan đến Vị khí nghịch và Can khí phạm Vị — ăn chậm, giữ tinh thần thư thái giúp giáng nghịch khí.",
    "caution": "Trào ngược kéo dài có thể gây viêm loét thực quản hoặc thực quản Barrett; cần thăm khám bác sĩ tiêu hóa và không tự ý ngưng thuốc ức chế bơm proton (PPI) đột ngột.",
    "product_handles": [
      "bot-san-day-460gr",
      "gao-lut-st25-export-tui-2kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc",
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
      "Trà Bình Minh uống khi nào tốt nhất và ai không nên uống?",
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo Đông – Tây Y?"
    ],
    "priority": 93,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-03",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
    "aliases": [
      "bot san day chua da day",
      "bột xắn dây đau dạ dày",
      "uống bột sắn dây sống hay chín",
      "tác dụng khoa học bột sắn dây"
    ],
    "short_answer": "Bột sắn dây nấu chín tạo lớp gel tinh bột mịn bao phủ làm dịu niêm mạc dạ dày, chứa tinh bột kháng nuôi lợi khuẩn và isoflavone (puerarin, daidzein) giúp giảm co thắt ruột, hỗ trợ tiêu hóa.",
    "answer": "Củ sắn dây (Pueraria lobata — Cát căn trong Đông Y) là vị thuốc – thực phẩm quý trong thực dưỡng. Dưới góc nhìn Tây Y:\n- Khi khuấy chín trong nước nóng, bột sắn dây tạo độ sánh mượt có tính kiềm nhẹ, giúp bao phủ tạm thời niêm mạc dạ dày đang kích ứng và làm dịu cảm giác cồn cào.\n- Bột sắn dây giàu tinh bột kháng giúp nuôi vi khuẩn có lợi ở đại tràng, hỗ trợ cầm tiêu chảy nhẹ.\n- Các hợp chất isoflavone tự nhiên như puerarin và daidzein có tác dụng hỗ trợ giãn cơ trơn, giảm co thắt tiêu hóa và chống oxy hóa.\nLưu ý quan trọng: Luôn nấu chín trong suốt trước khi dùng (không nên pha sống với nước lạnh dễ gây lạnh bụng, đầy hơi) và chọn bột sắn dây nguyên chất không ướp hương liệu hay tẩy trắng.",
    "caution": "Bột sắn dây vẫn là tinh bột tinh chế, nên người tiểu đường chỉ dùng lượng nhỏ (1–2 thìa cà phê) khi cần thiết; phụ nữ mang thai có dấu hiệu dọa sảy hoặc người thể hàn lạnh nhiều nên hỏi ý kiến chuyên môn.",
    "product_handles": [
      "bot-san-day-460gr",
      "giam-tao-huu-co-bragg-473ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus",
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Trà Bình Minh uống khi nào tốt nhất và ai không nên uống?",
      "Người đau dạ dày, viêm loét hang vị ăn cơm gạo lứt cứng có làm tổn thương niêm mạc không?",
      "Người bị tiêu chảy mạn tính hoặc đại tràng co thắt ăn thực dưỡng cần điều chỉnh gì?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-04",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Trà Bình Minh uống khi nào tốt nhất và ai không nên uống?",
    "aliases": [
      "tra binh minh uong luc nao",
      "cách pha trà bình minh thực dưỡng",
      "ai không nên uống trà bình minh",
      "tác dụng trà bình minh"
    ],
    "short_answer": "Trà Bình Minh (trà bancha, bột sắn dây chín, mơ muối, tương tamari, vài giọt gừng) uống ấm vào buổi sáng trước ăn 20–30 phút giúp làm ấm Tỳ Vị và kích thích tiêu hóa; người tăng huyết áp nặng, loét dạ dày chảy máu hoặc bệnh thận nên thận trọng.",
    "answer": "Trà Bình Minh là thức uống dưỡng sinh quen thuộc của thực dưỡng, kết hợp bột sắn dây nấu chín (làm dịu niêm mạc), nước trà bancha ấm (chống oxy hóa), một chút thịt mơ muối (axit hữu cơ kích thích nhẹ tiêu hóa), vài giọt tương tamari (lợi khuẩn/axit amin) và 1–2 giọt nước cốt gừng (làm ấm, chống buồn nôn).\n- Thời điểm uống: Uống ấm vào buổi sáng sớm khi bụng đói, nhấp từng ngụm nhỏ, sau đó nghỉ 20–30 phút mới ăn sáng.\n- Đối tượng cần thận trọng hoặc điều chỉnh: Người tăng huyết áp hoặc suy thận (do mơ muối và tamari có Natri — cần giảm rất nhạt hoặc bỏ muối); người đang loét dạ dày cấp tính hoặc trào ngược nặng (vị chua của mơ muối và tính cay của gừng có thể gây xót — nên chỉ uống bột sắn dây nấu chín loãng); người tiểu đường cần tính lượng bột sắn dây vào bữa sáng.",
    "caution": "Trà Bình Minh là thức uống hỗ trợ buổi sáng, không thay thế bữa sáng đầy đủ dinh dưỡng và không thay thế phác đồ điều trị y khoa điều trị bệnh tiêu hóa.",
    "product_handles": [
      "bot-san-day-460gr",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "giam-tao-huu-co-bragg-473ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
      "Mơ muối lâu năm có tác dụng gì và cách dùng hợp lý cho từng thể trạng?",
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?"
    ],
    "priority": 92,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-05",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Hội chứng ruột kích thích (IBS) và đầy hơi khi mới ăn ngũ cốc nguyên cám: nguyên nhân và cách khắc phục?",
    "aliases": [
      "hoi chung ruot kich thich an gao lut",
      "ibs ăn thực dưỡng",
      "ăn gạo lứt bị đầy hơi chướng bụng",
      "fodmap thực dưỡng"
    ],
    "short_answer": "Đầy hơi ở người IBS thường do tăng đột ngột chất xơ không hòa tan và nhóm đường lên men FODMAP (trong một số đậu, hành tỏi); khắc phục bằng cách tăng chất xơ chậm, ngâm đãi kỹ đậu hạt và ưu tiên rau củ ít FODMAP nấu chín.",
    "answer": "Người mắc hội chứng ruột kích thích (IBS) có trục não–ruột nhạy cảm cao. Khi chuyển đột ngột sang thực dưỡng nhiều cám và đậu hạt, vi khuẩn đường ruột lên men nhanh tạo nhiều khí gây đau quặn, đầy hơi.\nCách điều chỉnh Thực Dưỡng Hiện Đại thân thiện với IBS:\n1. Chọn tinh bột dễ dung nạp: Gạo lứt mềm (hoặc lứt pha trắng) và yến mạch vốn thuộc nhóm ít FODMAP; tránh lúa mì nguyên cám nếu nhạy cảm fructan.\n2. Xử lý đậu đúng kỹ thuật: Ngâm đậu 12–24 giờ (thay nước 2 lần), bỏ nước ngâm và hầm chín kỹ cùng một miếng phổ tai (kombu) giúp phân giải phần lớn oligosaccharide gây sinh hơi.\n3. Ưu tiên chất xơ hòa tan (bí đỏ, cà rốt, bột sắn dây chín, hạt chia ngâm nở) và tăng dần khẩu phần trong 3–4 tuần.",
    "caution": "Nếu rối loạn đại tiện kèm sụt cân, sốt, đi ngoài ra máu hoặc thiếu máu, cần đi khám chuyên khoa tiêu hóa để loại trừ bệnh viêm ruột (IBD) hoặc bệnh lý thực thể khác.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-nem-tao-bien-hu-350gr",
      "bot-san-day-460gr"
    ],
    "article_slugs": [
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Cách ngâm, ủ nảy mầm gạo lứt và đậu để phân giải axit phytic, giảm đầy bụng?",
      "Người bị tiêu chảy mạn tính hoặc đại tràng co thắt ăn thực dưỡng cần điều chỉnh gì?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?"
    ],
    "priority": 84,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-06",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Mối liên hệ giữa thực phẩm lên men tự nhiên (Miso, Natto, Tamari) và hệ vi sinh đường ruột là gì?",
    "aliases": [
      "thuc pham len men duong ruot",
      "miso natto lợi khuẩn",
      "gut microbiome thực dưỡng",
      "men vi sinh tự nhiên trong thực dưỡng"
    ],
    "short_answer": "Thực phẩm lên men tự nhiên không tiệt trùng cung cấp lợi khuẩn (probiotics), enzyme tiêu hóa và chất chuyển hóa hậu sinh học (postbiotics), phối hợp cùng chất xơ ngũ cốc (prebiotics) giúp phục hồi đa dạng hệ vi sinh đường ruột.",
    "answer": "Khoa học thế kỷ 21 coi hệ vi sinh đường ruột (Gut Microbiome) là 'cơ quan miễn dịch và chuyển hóa thứ hai' của cơ thể — nơi tập trung khoảng 70% tế bào miễn dịch. Điểm xuất sắc của Thực Dưỡng Hiện Đại là mô hình cộng sinh (Synbiotic) hoàn chỉnh:\n- Prebiotics (thức ăn cho lợi khuẩn): Chất xơ hòa tan và tinh bột kháng từ gạo lứt, đậu hạt, ngưu bàng, củ sen.\n- Probiotics & Postbiotics: Tương Miso lên men tự nhiên (chứa Aspergillus oryzae, vi khuẩn lactic), Natto (Bacillus subtilis natto), tương Tamari ủ thùng gỗ và dưa muối cám (nukazuke).\nKhi lợi khuẩn lên men chất xơ, chúng tạo ra axit béo chuỗi ngắn (SCFA như butyrate) giúp nuôi tế bào niêm mạc đại tràng, củng cố hàng rào ruột và giảm viêm toàn thân.",
    "caution": "Để giữ nguyên lợi khuẩn, không đun sôi súp Miso mà chỉ hòa Miso khi đã tắt bếp (nhiệt độ dưới 60°C). Người nhạy cảm với histamin hoặc tyramine cần dùng lượng nhỏ thăm dò.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "nguoi-benh-gut-co-an-duoc-dau-hat-khong-giai-oan-dam-thuc-vat"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Tương Miso: cách nấu súp Miso chuẩn không làm chết lợi khuẩn và enzyme?",
      "Mối liên hệ giữa đường ruột rò rỉ và các đợt bùng phát viêm khớp tự miễn?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-07",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Người bị táo bón mạn tính áp dụng thực dưỡng sao cho đi tiêu đều đặn?",
    "aliases": [
      "tao bon an thuc duong",
      "ăn gạo lứt bị táo bón phải làm sao",
      "chữa táo bón bằng thực dưỡng"
    ],
    "short_answer": "Táo bón khi ăn gạo lứt thường do tăng chất xơ nhưng uống quá ít nước hoặc thiếu chất béo tốt; cần uống đủ nước ấm, tăng rau xanh nấu chín, rong biển wakame, hạt chia/mè và vận động đều đặn.",
    "answer": "Một nghịch lý hay gặp là người mới ăn thực dưỡng bị táo bón nặng hơn. Nguyên nhân sinh lý rất đơn giản: chất xơ trong gạo lứt giống như miếng bọt biển — nếu bạn nghe theo quan niệm cũ 'uống thật ít nước', chất xơ sẽ hút cạn nước trong ruột làm phân khô cứng.\nCách khắc phục chuẩn Đông – Tây Y:\n1. Uống đủ nước ấm (1,5–2 lít/ngày tùy cân nặng và thời tiết), khởi đầu ngày mới bằng 1 ly nước ấm.\n2. Kết hợp cả chất xơ hòa tan (đậu bắp, mồng tơi, củ cải, bí đỏ, rong biển wakame, hạt chia ngâm nở) lẫn chất xơ không hòa tan từ gạo lứt.\n3. Đừng kiêng hoàn toàn dầu ăn: 1–2 thìa cà phê dầu mè hoặc dầu ô-liu ép lạnh mỗi bữa giúp bôi trơn đường ruột (nhuận tràng theo Đông Y).\n4. Duy trì 1 chén súp Miso ấm/ngày để nuôi lợi khuẩn đại tràng.",
    "caution": "Táo bón mới khởi phát ở người trên 50 tuổi, táo bón xen kẽ tiêu chảy hoặc đi ngoài ra máu cần đi khám nội soi đại tràng sớm.",
    "product_handles": [
      "canh-rong-bien-1-2-3-ngon-55g",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh",
      "tang-cuong-mien-dich-duong-ho-hap-giao-mua-beta-glucan-yen-mach-nam-dong-co"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng không?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Dầu ăn trong thực dưỡng dùng thế nào cho đúng?"
    ],
    "priority": 85,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-08",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Người bị tiêu chảy mạn tính hoặc đại tràng co thắt (Tỳ hư hàn) ăn thực dưỡng cần điều chỉnh gì?",
    "aliases": [
      "viem dai trang an gao lut",
      "tiêu chảy kéo dài ăn thực dưỡng",
      "tỳ hư hàn ăn gì",
      "đại tràng co thắt thực dưỡng"
    ],
    "short_answer": "Người tiêu chảy mạn tính cần ăn ấm, chín kỹ, ưu tiên gạo lứt rang nấu cháo/nước, bột sắn dây nấu chín với chút tương tamari, củ sen, cà rốt hầm; tránh tuyệt đối rau sống, đồ lạnh, nước đá và trái cây nhiều nước.",
    "answer": "Theo Đông Y, tình trạng ăn đồ lạ dễ đau bụng, đi phân lỏng nát thuộc chứng Tỳ Dương hư (hàn thấp). Theo Tây Y, đây thường là biểu hiện của nhu động ruột tăng nhanh, rối loạn hệ vi sinh hoặc kém hấp thu.\nNguyên tắc Thực Dưỡng Hiện Đại cho người đại tràng nhạy cảm:\n- Ưu tiên các món 'thu liễm' và ấm bụng: Cháo gạo lứt rang (giúp làm săn phân), bột sắn dây nấu chín thêm vài giọt tương tamari lâu năm, cà rốt/củ sen/bí đỏ hầm mềm, súp miso nóng có vài lát gừng.\n- Tránh các yếu tố kích thích nhu động ruột: Rau sống, sinh tố lạnh, nước đá, sữa bò (nếu bất dung nạp lactose), đồ chiên nhiều dầu mỡ và cà phê.\n- Ăn chậm, nhai kỹ, giữ ấm vùng bụng và bàn chân.",
    "caution": "Tiêu chảy kéo dài trên 2 tuần, có nhầy máu, sốt hoặc mất nước cần được bác sĩ tiêu hóa xét nghiệm phân và nội soi để tìm nguyên nhân chính xác.",
    "product_handles": [
      "bot-san-day-460gr",
      "tra-la-sen-20-goi",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
      "Hội chứng ruột kích thích và đầy hơi khi mới ăn ngũ cốc nguyên cám khắc phục sao?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-09",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Nhiễm vi khuẩn HP dạ dày: chế độ ăn thực dưỡng đóng vai trò gì bên cạnh phác đồ của bác sĩ?",
    "aliases": [
      "vi khuan hp an thuc duong",
      "diệt hp bằng thực dưỡng",
      "viêm dạ dày hp ăn gạo lứt"
    ],
    "short_answer": "Thực dưỡng không tiêu diệt được vi khuẩn HP thay cho kháng sinh, nhưng giúp bảo vệ niêm mạc dạ dày, giảm tác dụng phụ của thuốc và phục hồi hệ vi sinh đường ruột sau khi kết thúc phác đồ tiệt trừ HP.",
    "answer": "Vi khuẩn Helicobacter pylori (HP) là nguyên nhân hàng đầu gây viêm loét dạ dày và làm tăng nguy cơ ung thư dạ dày. Khi có chỉ định tiệt trừ HP, phác đồ kháng sinh kết hợp thuốc giảm tiết axit của bác sĩ là điều trị nền tảng không thể thay thế.\nVai trò hỗ trợ thiết thực của Thực Dưỡng Hiện Đại:\n1. Trong thời gian uống thuốc: Ăn đồ mềm ấm, dễ tiêu (cháo gạo lứt mềm, rau củ hầm, bông cải xanh giàu sulforaphane — hoạt chất được nghiên cứu hỗ trợ ức chế tăng sinh HP), tránh chua cay, rượu bia và đồ quá mặn (ăn mặn làm tăng nguy cơ tổn thương niêm mạc khi nhiễm HP).\n2. Sau phác đồ kháng sinh: Kháng sinh làm suy giảm lợi khuẩn ruột; bổ sung súp Miso ấm, thực phẩm lên men dịu nhẹ và chất xơ hòa tan giúp tái lập hệ vi sinh nhanh hơn.",
    "caution": "Cần uống đủ liều và đúng thời gian phác đồ tiệt trừ HP của bác sĩ để tránh tình trạng vi khuẩn HP kháng kháng sinh; kiểm tra lại hơi thở/nội soi sau ngưng thuốc đúng hẹn.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-san-day-460gr",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Người đau dạ dày, viêm loét hang vị ăn cơm gạo lứt cứng có làm tổn thương niêm mạc không?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-daday-10",
    "topic": "Dạ dày & Tiêu hóa",
    "question": "Cách ngâm, ủ nảy mầm gạo lứt và đậu để phân giải axit phytic, giảm đầy bụng khó tiêu?",
    "aliases": [
      "ngam gao lut bao lau",
      "axit phytic trong gạo lứt",
      "ủ gạo lứt nảy mầm tại nhà",
      "ngâm đậu giảm đầy hơi"
    ],
    "short_answer": "Ngâm gạo lứt 6–8 tiếng (hoặc ủ nảy mầm 18–24 tiếng, thay nước mỗi 6–8 tiếng) và ngâm đậu 12–16 tiếng rồi bỏ nước ngâm giúp kích hoạt enzyme phytase phân giải axit phytic, tăng hấp thu sắt/kẽm và giúp hạt mềm dễ tiêu hơn.",
    "answer": "Lớp vỏ cám của gạo lứt và hạt đậu chứa axit phytic (phytate) — chất bảo vệ tự nhiên của hạt nhưng có thể gắn kết với khoáng chất (sắt, kẽm, canxi) làm giảm hấp thu và gây đầy bụng ở người tiêu hóa yếu.\nQuy trình sơ chế chuẩn khoa học tại bếp:\n- Gạo lứt: Vo sạch nhẹ tay (không chà xát mạnh mất vitamin B), ngâm nước ấm (40–45°C) 6–8 tiếng, có thể thêm 1 thìa cà phê giấm táo hoặc vài giọt chanh để kích hoạt mạnh enzyme phytase. Trước khi nấu, đổ bỏ nước ngâm và xả lại bằng nước sạch.\n- Ủ gạo lứt nảy mầm: Sau khi ngâm 8–10 tiếng, vớt ra rổ thoáng đậy khăn ẩm 12–16 tiếng (xả nước mỗi 6 tiếng) đến khi nhú mầm trắng nhỏ ~0,5–1 mm là đạt (giàu GABA và rất mềm).\n- Các loại đậu: Ngâm 12–16 tiếng, đổ bỏ nước ngâm, nấu chung với 1 miếng nhỏ phổ tai (kombu) để làm mềm vỏ và giảm khí sinh hơi.",
    "caution": "Trong thời tiết nóng ẩm, cần thay nước ngâm định kỳ mỗi 6–8 tiếng để tránh gạo hoặc đậu bị lên men chua hỏng.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg",
      "bot-nem-tao-bien-hu-350gr"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?",
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?",
      "Hội chứng ruột kích thích và đầy hơi khi mới ăn ngũ cốc nguyên cám khắc phục sao?"
    ],
    "priority": 87,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-01",
    "topic": "Gan, Thận & Gout",
    "question": "Người gan nhiễm mỡ không do rượu (MASLD/NAFLD) ăn thực dưỡng hiện đại có cải thiện không?",
    "aliases": [
      "gan nhiem mo an thuc duong",
      "gạo lứt cho người gan nhiễm mỡ",
      "hạ men gan bằng thực dưỡng",
      "masld nafld thực dưỡng"
    ],
    "short_answer": "Có. Thực Dưỡng Hiện Đại giúp cắt đường fructose, tinh bột tinh chế và chất béo bão hòa — ba thủ phạm chính gây tích tụ mỡ tại gan — đồng thời hỗ trợ giảm 5–10% cân nặng thừa để cải thiện rõ rệt độ nhiễm mỡ và men gan.",
    "answer": "Gan nhiễm mỡ chuyển hóa (MASLD, trước đây gọi là NAFLD) liên quan chặt chẽ đến kháng insulin, thừa cân vùng bụng và chế độ ăn nhiều đường/thực phẩm siêu chế biến. Hiện nay, thay đổi lối sống và dinh dưỡng vẫn là nền tảng hiệu quả nhất.\nCơ chế hỗ trợ của Thực Dưỡng Hiện Đại:\n1. Giảm tổng hợp mỡ mới tại gan (De novo lipogenesis): Thay cơm trắng, bánh kẹo, nước ngọt bằng ngũ cốc nguyên cám khẩu phần vừa đủ giúp giảm mạnh lượng insulin và fructose đổ về gan.\n2. Tăng chất xơ & choline/betaine thực vật: Rau lá xanh đậm, bông cải, củ cải trắng, đậu nành/đậu phụ và súp miso nuôi hệ vi sinh đường ruột, giảm nội độc tố đi qua tĩnh mạch cửa lên gan.\n3. Theo Đông Y: Gan nhiễm mỡ thuộc chứng Đàm thấp ứ trệ ở Can; ăn thanh đạm, thêm vị đắng nhẹ (mướp đắng, bồ công anh, trà xanh) giúp sơ can, thanh nhiệt và hóa đàm.",
    "caution": "Cần giảm cân từ từ (khoảng 0,5–1 kg/tuần); giảm cân quá nhanh bằng nhịn ăn hoặc thực dưỡng số 7 có thể làm tăng huy động axit béo tự do khiến tình trạng viêm gan nhiễm mỡ nặng thêm.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "tra-la-sen-20-goi",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "che-do-an-ngu-coc-nguyen-cam-va-tra-thao-moc-ho-tro-gan-nhiem-mo",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên theo góc nhìn sinh hóa?",
      "Ăn gạo lứt, đậu hạt có ảnh hưởng đến chỉ số Triglyceride tăng cao không?",
      "Người tiền tiểu đường áp dụng thực dưỡng hiện đại thế nào để cải thiện HbA1c?"
    ],
    "priority": 91,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-02",
    "topic": "Gan, Thận & Gout",
    "question": "Viêm gan B, C mạn tính và xơ gan còn bù ăn thực dưỡng cần chú ý gì về đạm và nấm mốc?",
    "aliases": [
      "viem gan b an thuc duong",
      "xơ gan ăn gạo lứt được không",
      "nấm mốc aflatoxin gạo lứt đậu",
      "bệnh gan mạn ăn đạm gì"
    ],
    "short_answer": "Người bệnh gan mạn cần đảm bảo đủ đạm thực vật/đạm trắng dễ tiêu để ngừa teo cơ, ăn nhạt tuyệt đối nếu có xơ gan, và đặc biệt phải kiểm soát chặt nguy cơ nấm mốc Aflatoxin trong gạo lứt, đậu, mè bảo quản ẩm.",
    "answer": "Gan là nhà máy tổng hợp protein và giải độc của cơ thể. Người viêm gan B, C mạn tính hoặc xơ gan còn bù khi áp dụng Thực Dưỡng Hiện Đại cần ghi nhớ 3 nguyên tắc sống còn:\n1. Tránh tuyệt đối nấm mốc Aflatoxin: Độc tố Aflatoxin (từ nấm Aspergillus trong hạt đậu, lạc, mè, gạo lứt bị ẩm mốc) là tác nhân hàng đầu làm tăng mạnh nguy cơ ung thư gan ở người nhiễm viêm gan B/C. Luôn chọn ngũ cốc, đậu, mè mới, đóng gói hút chân không, bảo quản kín khô mát và bỏ ngay nếu có mùi hôi dầu hay mốc.\n2. Không kiêng đạm quá mức: Người xơ gan cần khoảng 1,2–1,5g đạm/kg cân nặng/ngày để ngừa suy mòn cơ; đạm thực vật (đậu phụ, đậu hạt, súp đậu lăng) và cá trắng rất thân thiện với gan vì ít sinh amoniac hơn thịt đỏ.\n3. Ăn nhạt và không rượu bia: Giảm muối, tương xuống mức tối thiểu để ngừa giữ nước cổ trướng.",
    "caution": "Người viêm gan B/C mạn cần theo dõi tải lượng virus, siêu âm gan và AFP định kỳ 3–6 tháng, tuyệt đối không tự ý ngưng thuốc kháng virus.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat",
      "che-do-an-ngu-coc-nguyen-cam-va-tra-thao-moc-ho-tro-gan-nhiem-mo"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Người gan nhiễm mỡ ăn thực dưỡng hiện đại có cải thiện không?",
      "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên theo góc nhìn sinh hóa?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?"
    ],
    "priority": 85,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-03",
    "topic": "Gan, Thận & Gout",
    "question": "Người bị bệnh Gout và tăng acid uric máu ăn đậu hạt, gạo lứt, đậu nành lên men có làm bùng phát cơn gout không?",
    "aliases": [
      "benh gout an gao lut duoc khong",
      "gút ăn đậu nành miso được không",
      "purin thực vật và bệnh gout",
      "tăng acid uric ăn thực dưỡng"
    ],
    "short_answer": "Các nghiên cứu thuần tập quy mô lớn (trên 122.000 người, JAMA/PMC 2024) chứng minh chế độ ăn thực vật lành mạnh giàu ngũ cốc nguyên cám và đậu hạt KHÔNG làm tăng nguy cơ gout mà ngược lại giúp giảm nguy cơ khởi phát gout so với thịt đỏ, nội tạng và rượu bia.",
    "answer": "Nỗi lo phổ biến nhất của người bị Gout là purin trong đậu hạt và gạo lứt. Tuy nhiên, y học hiện đại đã phân biệt rất rõ giữa purin động vật và purin thực vật:\n- Purin từ thịt đỏ, nội tạng, hải sản có vỏ, nước hầm xương đậm đặc, bia và đường fructose làm tăng mạnh acid uric máu và kích hoạt cơn gout cấp.\n- Ngược lại, đậu hạt, đậu phụ, tương miso và ngũ cốc nguyên cám chứa purin chủ yếu ở dạng ít chuyển hóa thành acid uric, đồng thời đi kèm chất xơ, vitamin C, polyphenol và kiềm hóa nhẹ nước tiểu giúp hỗ trợ thận đào thải acid uric. Nghiên cứu theo dõi hơn 122.679 người trưởng thành (đăng trên PMC/JAMA Network Open 2024) khẳng định chế độ ăn thực vật lành mạnh gắn liền với tỷ lệ mắc gout thấp hơn đáng kể.\nDù vậy, trong lúc đang lên cơn gout cấp sưng nóng đỏ đau, bạn vẫn nên ăn nhẹ, giảm bớt nấm, măng tây, đậu hạt đậm đặc và uống thật nhiều nước ấm.",
    "caution": "Người bệnh Gout cần duy trì uống đủ 2–2,5 lít nước/ngày, kiêng tuyệt đối bia rượu và tuân thủ thuốc hạ acid uric (Allopurinol/Febuxostat) theo chỉ định bác sĩ.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "nguoi-benh-gut-co-an-duoc-dau-hat-khong-giai-oan-dam-thuc-vat",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Trà đậu đỏ rang, canh dưỡng sinh và nước gạo lứt rang có giúp đào thải acid uric không?",
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng với người bệnh thận và gout không?",
      "Người bị sỏi thận cần tránh loại rau củ, hạt và trà nào khi ăn thực dưỡng?"
    ],
    "priority": 94,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-04",
    "topic": "Gan, Thận & Gout",
    "question": "Trà đậu đỏ rang, canh dưỡng sinh và nước gạo lứt rang có giúp đào thải acid uric không?",
    "aliases": [
      "tra dau do rang thai acid uric",
      "nước gạo lứt rang cho người gout",
      "canh dưỡng sinh bệnh gút"
    ],
    "short_answer": "Các thức uống ấm này giúp tăng lượng nước nạp vào, cung cấp khoáng chất kiềm nhẹ (kali, magie) và hỗ trợ lợi tiểu tự nhiên, nhờ đó tạo điều kiện thuận lợi để thận đào thải acid uric — nhưng không thay thế phác đồ điều trị y khoa hạ acid uric.",
    "answer": "Khoảng 70% lượng acid uric của cơ thể được đào thải qua thận. Khi nước tiểu đậm đặc và có tính axit cao, tinh thể urat dễ lắng đọng gây sỏi thận và tăng acid uric máu.\n- Trà gạo lứt rang và trà đậu đỏ/đậu đen rang loãng: Không đường, không cồn, giúp người bệnh gout dễ dàng uống đủ 2–2,5 lít nước mỗi ngày hơn so với nước lọc đơn thuần, đồng thời bổ sung polyphenol chống viêm.\n- Canh dưỡng sinh rau củ (củ cải trắng, cà rốt, ngưu bàng): Giàu chất xơ và muối khoáng kiềm tính giúp cân bằng pH nước tiểu.\nLưu ý: Pha trà ở độ loãng vừa phải, không nấu quá đặc như nước sắc thuốc, và người gout không nên uống nước hầm xương hay nước luộc nấm quá đậm đặc.",
    "caution": "Nếu chỉ số acid uric máu trên 7–8 mg/dL hoặc có hạt tophi, cần điều trị bằng thuốc theo đơn bác sĩ chuyên khoa Cơ Xương Khớp.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "nguoi-benh-gut-co-an-duoc-dau-hat-khong-giai-oan-dam-thuc-vat",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Người bị bệnh Gout ăn đậu hạt, gạo lứt, đậu nành lên men có làm bùng phát cơn gout không?",
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng không?",
      "Người bị sỏi thận cần tránh loại rau củ, hạt và trà nào khi ăn thực dưỡng?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-05",
    "topic": "Gan, Thận & Gout",
    "question": "Người bệnh thận mạn (CKD giai đoạn 3–5) ăn gạo lứt, đậu và rong biển có nguy hiểm vì Kali và Phốt-pho không?",
    "aliases": [
      "suy than an gao lut duoc khong",
      "bệnh thận mạn ăn thực dưỡng",
      "kali photpho trong gạo lứt",
      "suy thận ăn đậu rong biển"
    ],
    "short_answer": "Cần cá thể hóa nghiêm ngặt theo giai đoạn suy thận và xét nghiệm máu (Kali, Phốt-pho, eGFR): phốt-pho thực vật trong gạo lứt hấp thu thấp (<50%) nhưng ở CKD giai đoạn 4–5 hoặc khi Kali/Phốt-pho máu tăng, phải kiểm soát chặt gạo lứt, đậu, muối và rong biển.",
    "answer": "Đây là lĩnh vực mà Thực Dưỡng Hiện Đại phải tuân thủ tuyệt đối dinh dưỡng lâm sàng thận học:\n1. Về Phốt-pho: Gạo lứt có tổng lượng phốt-pho cao hơn gạo trắng, nhưng các hướng dẫn thận học mới (NKF/KDOQI & PMC 2024) chỉ ra rằng phốt-pho thực vật gắn với phytate chỉ được ruột hấp thu dưới 40–50% (thấp hơn nhiều so với 90–100% ở phụ gia phốt-phat trong đồ chế biến sẵn). Do đó, ở CKD giai đoạn 1–3a có xét nghiệm phốt-pho bình thường, có thể ăn gạo lứt pha gạo trắng lượng kiểm soát.\n2. Về Kali, Natri và Đạm: Ở CKD giai đoạn 3b–5 (chưa chạy thận), thận thải Kali, Natri và ure kém. Người bệnh cần hạn chế tối đa tương Tamari, Miso, mơ muối (nhiều Natri), tránh rong biển khô và các loại đậu/rau củ quá giàu Kali khi Kali máu tăng; ưu tiên gạo trắng xát dối, luộc rau bỏ nước đầu để giảm Kali và ăn lượng đạm đúng theo cân nặng bác sĩ chỉ định.",
    "caution": "Cảnh báo y khoa: Tăng Kali máu có thể gây rối loạn nhịp tim nguy hiểm. Người bệnh thận mạn không tự ý áp dụng thực đơn thực dưỡng đại trà khi chưa có xét nghiệm điện giải và tư vấn của bác sĩ thận học.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Người đang lọc máu chạy thận nhân tạo có nên áp dụng thực dưỡng không?",
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng với người bệnh thận và gout không?",
      "Người bị sỏi thận cần tránh loại rau củ, hạt và trà nào khi ăn thực dưỡng?"
    ],
    "priority": 95,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-06",
    "topic": "Gan, Thận & Gout",
    "question": "Người bị sỏi thận (canxi oxalat, acid uric) cần tránh loại rau củ, hạt và trà nào khi ăn thực dưỡng?",
    "aliases": [
      "soi than an thuc duong duoc khong",
      "sỏi canxi oxalat kiêng gì",
      "gạo lứt có nhiều oxalat không",
      "sỏi thận ăn mè được không"
    ],
    "short_answer": "Người sỏi canxi oxalat cần hạn chế thực phẩm giàu oxalat (rau bina/cải bó xôi, củ dền, măng, ca cao, trà đặc, lượng lớn hạt hạnh nhân/mè nguyên vỏ), ăn nhạt, uống đủ 2–2,5 lít nước và không kiêng canxi quá mức.",
    "answer": "Khoảng 75–80% sỏi thận là sỏi canxi oxalat. Khi ăn thực dưỡng, người có tiền sử sỏi thận cần lưu ý:\n- Kiểm soát oxalat: Hạn chế rau chân vịt (cải bó xôi), củ dền đỏ, khế, măng, đại hoàng, trà đen đặc và không ăn quá nhiều cám gạo hay mè/hạnh nhân nguyên vỏ cùng lúc. Gạo lứt có oxalat cao hơn gạo trắng một chút nên có thể pha 50% gạo lứt với gạo trắng và ngâm xả kỹ.\n- Ăn đủ Canxi tự nhiên trong bữa ăn: Nghịch lý khoa học là kiêng canxi lại làm tăng nguy cơ sỏi, vì canxi trong thức ăn giúp gắn kết oxalat ngay tại ruột để thải qua phân thay vì đi qua thận.\n- Giảm muối (Natri): Ăn mặn làm tăng thải canxi qua nước tiểu — cần hạn chế tương mặn và mơ muối.\n- Uống đủ nước để nước tiểu luôn trong vàng nhạt.",
    "caution": "Nếu có cơn đau quặn thận, tiểu buốt hoặc tiểu ra máu, cần siêu âm kiểm tra kích thước sỏi và điều trị chuyên khoa tiết niệu.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "nguoi-benh-gut-co-an-duoc-dau-hat-khong-giai-oan-dam-thuc-vat",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng không?",
      "Người bệnh thận mạn ăn gạo lứt, đậu và rong biển có nguy hiểm không?",
      "Người bị bệnh Gout ăn đậu hạt, gạo lứt có làm bùng phát cơn gout không?"
    ],
    "priority": 84,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-07",
    "topic": "Gan, Thận & Gout",
    "question": "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên theo góc nhìn sinh hóa và Đông Y?",
    "aliases": [
      "mon an thuc duong giai doc gan",
      "thải độc gan bằng thực dưỡng",
      "sơ can thanh nhiệt thực dưỡng"
    ],
    "short_answer": "Gan tự giải độc qua 2 pha sinh hóa (Phase I & II) cần axit amin, vitamin nhóm B, lưu huỳnh hữu cơ và chất chống oxy hóa; các món như canh rau họ cải, củ cải trắng – ngưu bàng, súp miso đậu phụ và trà bồ công anh hỗ trợ rất tốt quá trình này.",
    "answer": "Khoa học hiện đại khẳng định không có loại nước 'detox' thần kỳ nào rửa sạch gan trong vài ngày; chính gan tự thực hiện giải độc liên tục qua Pha I (oxy hóa độc tố) và Pha II (liên hợp để thải qua mật và nước tiểu).\nThực Dưỡng Hiện Đại cung cấp đúng nguyên liệu sinh hóa cho 2 pha này:\n- Nhóm rau họ cải (bông cải xanh, cải bắp, củ cải trắng, cải xoong): Giàu glucosinolate/sulforaphane kích hoạt mạnh enzyme giải độc Pha II tại gan.\n- Củ ngưu bàng, cà rốt, atisô, bồ công anh: Giàu chất xơ inulin và hợp chất hỗ trợ lợi mật, tương ứng với tác dụng Sơ can – Thanh nhiệt trong Đông Y.\n- Đậu phụ, đậu lăng, mè, gạo lứt: Cung cấp vitamin nhóm B và axit amin (glycine, cysteine, methionine) cần thiết cho tổng hợp glutathione — chất chống oxy hóa nội sinh quan trọng nhất của gan.",
    "caution": "Không lạm dụng các loại thảo mộc lạ không rõ nguồn gốc để 'thải độc gan' vì có thể gây tổn thương gan do thuốc/thảo dược (DILI).",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "che-do-an-ngu-coc-nguyen-cam-va-tra-thao-moc-ho-tro-gan-nhiem-mo",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Người gan nhiễm mỡ ăn thực dưỡng hiện đại có cải thiện không?",
      "Viêm gan B, C mạn tính và xơ gan còn bù ăn thực dưỡng cần chú ý gì?",
      "Tác dụng và giới hạn của dầu mè, nghệ, trà bồ công anh trong chăm sóc gan mật?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-08",
    "topic": "Gan, Thận & Gout",
    "question": "Người đang lọc máu (chạy thận nhân tạo) có nên áp dụng thực dưỡng không?",
    "aliases": [
      "chay than nhan tao an thuc duong",
      "lọc máu ăn gạo lứt được không",
      "dinh dưỡng thực dưỡng cho người chạy thận"
    ],
    "short_answer": "Người đang chạy thận nhân tạo KHÔNG nên áp dụng thực dưỡng thuần chay hay thực dưỡng nhiều ngũ cốc thô/đậu/tương mặn, vì quá trình lọc máu làm mất nhiều đạm và cơ thể cần kiểm soát rất chặt Kali, Phốt-pho, Natri và lượng nước.",
    "answer": "Nhu cầu dinh dưỡng của người đang chạy thận nhân tạo khác hoàn toàn so với người bệnh thận giai đoạn sớm:\n- Nhu cầu đạm tăng cao (1,2g/kg/ngày) với tỷ lệ cao đạm giá trị sinh học cao (lòng trắng trứng, cá trắng, thịt nạc trắng) để bù lượng axit amin thất thoát qua màng lọc và chống suy dinh dưỡng.\n- Phải hạn chế nghiêm ngặt Kali, Phốt-pho, Natri và lượng nước uống giữa hai lần lọc máu.\nVì vậy, các món đặc trưng của thực dưỡng như tương Tamari, súp Miso, rong biển, đậu hạt nguyên vỏ hay trà uống nhiều nước đều không phù hợp cho đa số bệnh nhân lọc máu. Chỉ có thể vận dụng tinh thần 'ăn sạch, không phụ gia công nghiệp, nấu chín nhẹ nhàng' theo đúng thực đơn bác sĩ dinh dưỡng thận học thiết kế riêng.",
    "caution": "Mọi thay đổi chế độ ăn ở bệnh nhân lọc máu đều phải được bác sĩ thận học phê duyệt dựa trên xét nghiệm sinh hóa hàng tháng.",
    "product_handles": [],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Người bệnh thận mạn ăn gạo lứt, đậu và rong biển có nguy hiểm không?",
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng không?",
      "Người cao tuổi ăn thực dưỡng thế nào để không sụt cân và không mất cơ?"
    ],
    "priority": 80,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-09",
    "topic": "Gan, Thận & Gout",
    "question": "Uống nước trong thực dưỡng: quan niệm 'uống ít nước' có đúng với người bệnh thận và gout không?",
    "aliases": [
      "an thuc duong uong bao nhieu nuoc",
      "uống ít nước theo thực dưỡng có đúng không",
      "lượng nước mỗi ngày khi ăn gạo lứt"
    ],
    "short_answer": "Quan niệm ép 'uống thật ít nước' trong thực dưỡng cổ điển không phù hợp với khí hậu nhiệt đới Việt Nam và đặc biệt nguy hiểm với người bị gout, sỏi thận hoặc táo bón; nguyên tắc đúng là uống nước ấm theo nhu cầu cơ thể và màu nước tiểu vàng nhạt.",
    "answer": "Thực dưỡng cổ điển từng khuyến nghị hạn chế nước để 'giữ dương tính', nhưng áp dụng máy móc điều này ở vùng khí hậu nóng ẩm dễ gây mất nước mạn tính, cô đặc nước tiểu, tăng nguy cơ sỏi thận, bùng phát cơn gout và táo bón nặng do gạo lứt nhiều chất xơ.\nNguyên tắc uống nước khoa học của Thực Dưỡng Hiện Đại:\n- Uống đủ nước ấm (trung bình khoảng 30–35 ml/kg cân nặng/ngày, tính cả nước canh và trà loãng; người gout và sỏi thận cần 2–2,5 lít/ngày).\n- Dấu hiệu chuẩn nhất để tự kiểm tra: Nước tiểu có màu vàng rơm nhạt, đi tiểu 5–7 lần/ngày.\n- Cách uống đúng: Uống từng ngụm nhỏ rải đều trong ngày, tránh uống ực một lúc quá nhiều hoặc uống nước đá lạnh; tránh uống nhiều nước ngay trong lúc ăn cơm.",
    "caution": "Riêng người suy tim nặng, xơ gan cổ trướng hoặc bệnh thận mạn giai đoạn cuối có thiểu niệu phải tuân theo định mức hạn chế nước riêng của bác sĩ.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "nguoi-benh-gut-co-an-duoc-dau-hat-khong-giai-oan-dam-thuc-vat",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Người bị táo bón mạn tính áp dụng thực dưỡng sao cho đi tiêu đều đặn?",
      "Người bị sỏi thận cần tránh loại rau củ, hạt và trà nào?",
      "Trà đậu đỏ rang và nước gạo lứt rang có giúp đào thải acid uric không?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ganthan-10",
    "topic": "Gan, Thận & Gout",
    "question": "Tác dụng và giới hạn của dầu mè, nghệ và trà bồ công anh trong chăm sóc gan mật?",
    "aliases": [
      "nghe va tra bo cong anh cho gan",
      "dầu mè có hại gan không",
      "chăm sóc gan mật bằng thực dưỡng"
    ],
    "short_answer": "Nghệ (curcumin) hỗ trợ chống viêm, trà bồ công anh hỗ trợ lợi mật nhẹ và dầu mè ép lạnh cung cấp chất béo tốt bảo vệ màng tế bào gan; tuy nhiên cần dùng ở liều thực phẩm vừa phải và thận trọng nếu đang bị sỏi mật tắc nghẽn.",
    "answer": "Trong chăm sóc gan mật theo Thực Dưỡng Hiện Đại, ba nguyên liệu tự nhiên này có cơ sở dược lý rõ ràng khi dùng đúng mức:\n- Nghệ vàng (Curcuma longa): Hoạt chất curcumin hỗ trợ chống oxy hóa và giảm phản ứng viêm tại nhu mô gan; dùng 1/2–1 thìa cà phê bột nghệ trong nấu ăn kèm chút tiêu đen và chất béo tốt giúp tăng hấp thu.\n- Trà bồ công anh (rễ/lá): Theo Đông Y giúp thanh can lợi đởm; theo Tây Y chứa chất đắng taraxacin kích thích nhẹ tiết dịch mật và tiêu hóa chất béo.\n- Dầu mè ép lạnh: Cung cấp axit béo không bão hòa và sesamin hỗ trợ giảm stress oxy hóa ở gan, dùng 1–2 thìa cà phê/ngày.\nGiới hạn cần biết: Không uống viên nghệ liều quá cao kéo dài (đã có báo cáo hiếm gặp gây tăng men gan do lạm dụng thực phẩm chức năng nghệ liều cao).",
    "caution": "Người bị sỏi túi mật có triệu chứng đau, tắc ống mật chủ hoặc đang dùng thuốc chống đông máu cần hỏi ý kiến bác sĩ trước khi dùng nghệ liều cao hoặc trà lợi mật.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "nhiet-do-nau-an-an-toan-duong-chat-diem-khoi-dau-an-acrylamide-ages"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên theo góc nhìn sinh hóa?",
      "Người gan nhiễm mỡ ăn thực dưỡng hiện đại có cải thiện không?",
      "Viêm gan B, C mạn tính ăn thực dưỡng cần chú ý gì?"
    ],
    "priority": 76,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-01",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Thực dưỡng có 'loại bỏ hoàn toàn' hoặc 'bỏ đói tế bào ung thư' được không? Sự thật khoa học Đông – Tây Y?",
    "aliases": [
      "thuc duong chua ung thu duoc khong",
      "bỏ đói tế bào ung thư bằng gạo lứt",
      "ăn thực dưỡng bỏ hóa trị",
      "sự thật thực dưỡng ung thư"
    ],
    "short_answer": "KHÔNG. Chưa có bất kỳ thử nghiệm lâm sàng nào chứng minh thực dưỡng loại bỏ hoàn toàn ung thư hay 'bỏ đói' được tế bào ung thư; ngược lại, nhịn ăn hoặc kiêng khem cực đoan khiến cơ thể suy kiệt nhanh hơn khối u.",
    "answer": "Đây là ranh giới khoa học và đạo đức y khoa tối quan trọng. Các tổng quan y văn từ Viện Ung thư Quốc gia Hoa Kỳ (NCI), Hội Ung thư Lâm sàng (ASCO) và bài đánh giá trên PMC (PMC6220645) đều thống nhất: không có bằng chứng khoa học cho thấy chế độ ăn thực dưỡng có thể tiêu diệt tế bào ung thư hay thay thế phẫu thuật, hóa trị, xạ trị, liệu pháp đích/miễn dịch.\nVề quan niệm 'bỏ đói tế bào ung thư': Tế bào ung thư có khả năng cướp glucose và axit amin từ chính khối cơ của bệnh nhân ngay cả khi bạn nhịn ăn. Việc bỏ đói bản thân sẽ đẩy bệnh nhân vào hội chứng suy mòn (cachexia) — nguyên nhân làm giảm sức chịu đựng điều trị và tăng nguy cơ tử vong.\nGiá trị đúng đắn của Thực Dưỡng Hiện Đại là dinh dưỡng hỗ trợ: ăn sạch, giảm viêm, giàu chất chống oxy hóa, đủ năng lượng và đạm để nâng đỡ thể trạng trong và sau điều trị chuẩn.",
    "caution": "Cảnh báo y khoa nghiêm trọng: Tuyệt đối không từ bỏ hoặc trì hoãn phác đồ điều trị ung thư của bác sĩ chuyên khoa để theo các chế độ ăn kiêng cực đoan.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Bệnh nhân ung thư đang hóa trị, xạ trị có nên ăn thực dưỡng nghiêm ngặt không?",
      "Vai trò thực sự của Thực Dưỡng Hiện Đại trong giai đoạn phục hồi sau điều trị ung thư?",
      "Cách đảm bảo đủ năng lượng và protein sạch cho bệnh nhân ung thư?"
    ],
    "priority": 95,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-02",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Bệnh nhân ung thư đang hóa trị, xạ trị có nên ăn thực dưỡng nghiêm ngặt (số 7 hoặc kiêng đạm) không?",
    "aliases": [
      "dang hoa tri an thuc duong duoc khong",
      "xạ trị có nên ăn gạo lứt muối mè",
      "nguy cơ suy mòn ung thư"
    ],
    "short_answer": "Tuyệt đối KHÔNG ăn thực dưỡng số 7 hay kiêng đạm khi đang hóa trị, xạ trị; giai đoạn này cơ thể cần tăng nhu cầu protein (1,2–1,5g/kg/ngày) và năng lượng sạch dễ tiêu để tái tạo tế bào máu, niêm mạc và hoàn thành đủ chu kỳ điều trị.",
    "answer": "Trong quá trình hóa trị và xạ trị, cơ thể chịu áp lực chuyển hóa rất lớn, bạch cầu dễ giảm, niêm mạc miệng và đường tiêu hóa nhạy cảm. Nếu áp dụng thực dưỡng khô cứng, ít đạm, ít calo:\n- Bệnh nhân nhanh chóng tụt cân, teo cơ (suy mòn – cachexia), hạ bạch cầu kéo dài dẫn đến phải hoãn phác đồ điều trị.\n- Thức ăn thô cứng nhiều cám có thể gây trầy xước niêm mạc miệng hoặc tiêu chảy nặng hơn khi đang xạ trị vùng bụng/chậu.\nCách vận dụng Thực Dưỡng Hiện Đại hợp lý trong giai đoạn này: Chọn thức ăn sạch, không hóa chất, nấu mềm ấm dễ tiêu (cháo gạo lứt lọc cám, súp rau củ hầm nhừ, đậu phụ non, cháo đậu lăng, cá trắng hấp, trứng sạch) và ưu tiên đủ năng lượng mỗi ngày.",
    "caution": "Khi bạch cầu trung tính giảm thấp sau hóa trị, cần tuyệt đối ăn chín uống sôi, tránh thực phẩm sống và tránh thực phẩm lên men chưa tiệt trùng (như dưa muối sống, miso sống chưa nấu) để phòng nhiễm trùng cơ hội.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "gao-lut-st25-export-tui-2kg",
      "bot-san-day-460gr"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Cách xử lý tình trạng chán ăn, buồn nôn, loét miệng bằng món thực dưỡng mềm dễ tiêu?",
      "Cách đảm bảo đủ năng lượng và protein sạch cho bệnh nhân ung thư?",
      "Vai trò thực sự của Thực Dưỡng Hiện Đại sau điều trị ung thư?"
    ],
    "priority": 94,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-03",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Vai trò thực sự của Thực Dưỡng Hiện Đại trong giai đoạn phục hồi sau điều trị ung thư và phòng ngừa tái phát?",
    "aliases": [
      "phuc hoi sau ung thu an thuc duong",
      "dinh dưỡng phòng ngừa ung thư tái phát",
      "thực dưỡng cho người đã điều trị ung thư"
    ],
    "short_answer": "Sau khi hoàn thành điều trị và thể trạng ổn định, Thực Dưỡng Hiện Đại khớp rất cao với khuyến nghị của Quỹ Nghiên cứu Ung thư Thế giới (WCRF/AICR): giàu ngũ cốc nguyên cám, rau củ, đậu hạt, hạn chế thịt đỏ, đường và rượu bia để giảm viêm nền.",
    "answer": "Giai đoạn phục hồi dài hạn (survivorship) là lúc Thực Dưỡng Hiện Đại phát huy giá trị tốt nhất. Theo khuyến nghị dự phòng ung thư của WCRF/AICR và Hiệp hội Ung thư Hoa Kỳ (ACS):\n1. Duy trì cân nặng hợp lý, tránh thừa mỡ nội tạng (mô mỡ tiết nhiều cytokine gây viêm và estrogen dư thừa).\n2. Lấy thực phẩm thực vật toàn phần làm nền tảng (ngũ cốc nguyên cám, rau họ cải, đậu hạt, nấm, trà xanh) cung cấp dồi dào chất xơ và hoạt chất thực vật (phytochemicals).\n3. Hạn chế tối đa thịt chế biến sẵn (xúc xích, thịt xông khói), giảm thịt đỏ, tránh đường tinh luyện và kiêng rượu bia.\n4. Kết hợp lối sống vận động đều đặn, ngủ đủ giấc và quản lý căng thẳng — đúng với triết lý dưỡng sinh toàn diện Đông – Tây Y.",
    "caution": "Vẫn cần tái khám tầm soát định kỳ đúng lịch hẹn của bác sĩ ung bướu và theo dõi cân nặng, công thức máu, Vitamin D, B12.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Người ung thư vú ăn đậu nành lên men (Miso, Natto, Tamari) có an toàn không?",
      "Canh dưỡng sinh có giá trị dinh dưỡng và chống oxy hóa thế nào?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-04",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Người ung thư vú hoặc ung thư phụ thuộc nội tiết (ER+) ăn đậu nành lên men (Miso, Natto, Tamari) có an toàn không?",
    "aliases": [
      "ung thu vu an dau nanh duoc khong",
      "ung thư vú ăn miso tamari",
      "isoflavone đậu nành và ung thư vú er+"
    ],
    "short_answer": "Có, hoàn toàn an toàn ở mức thực phẩm tự nhiên (1–2 khẩu phần đậu phụ, súp miso, tempeh/ngày). Các nghiên cứu dịch tễ lớn từ ACS và WCRF cho thấy thực phẩm đậu nành toàn phần không làm tăng tái phát ung thư vú mà còn liên quan đến tiên lượng tốt hơn.",
    "answer": "Trước đây từng có lo ngại rằng phytoestrogen (isoflavone) trong đậu nành có thể kích thích tế bào ung thư vú dương tính với thụ thể estrogen (ER+). Tuy nhiên, các nghiên cứu lâm sàng và dịch tễ quy mô lớn trên hàng chục nghìn phụ nữ trong hơn 15 năm qua đã làm sáng tỏ:\n- Isoflavone trong đậu nành gắn ưu tiên vào thụ thể estrogen beta (ER-beta) — có tác dụng điều hòa và ức chế tăng sinh — khác với estrogen nội sinh gắn mạnh vào ER-alpha.\n- Hiệp hội Ung thư Hoa Kỳ (ACS) và AICR khẳng định việc ăn 1–2 khẩu phần thực phẩm đậu nành toàn phần hoặc lên men tự nhiên mỗi ngày (đậu phụ, súp miso, tương tamari, edamame) là an toàn cho cả bệnh nhân ung thư vú ER+ và người đang dùng Tamoxifen.\n- Điều duy nhất cần tránh là các viên uống chiết xuất isoflavone cô đặc liều cao.",
    "caution": "Nếu đang điều trị nội tiết hoặc hóa trị, nên dùng thực phẩm đậu nành tự nhiên ở mức vừa phải và không dùng thực phẩm chức năng chiết xuất mầm đậu nành liều cao.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Người bị u xơ tử cung, u nang buồng trứng điều chỉnh thực dưỡng thế nào?",
      "Phụ nữ tiền mãn kinh, mãn kinh áp dụng thực dưỡng và phytoestrogen tự nhiên?",
      "Vai trò thực sự của Thực Dưỡng Hiện Đại sau điều trị ung thư?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-05",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Canh dưỡng sinh (củ cải trắng, lá củ cải, cà rốt, ngưu bàng, nấm đông cô) có giá trị dinh dưỡng và chống oxy hóa thế nào?",
    "aliases": [
      "canh duong sinh co tac dung gi",
      "cách nấu canh dưỡng sinh chuẩn",
      "canh dưỡng sinh cho người ung thư"
    ],
    "short_answer": "Canh dưỡng sinh là món súp rau củ giàu beta-carotene, vitamin C, kali, chất xơ prebiotic inulin (từ ngưu bàng) và beta-glucan (từ nấm đông cô), rất tốt để bổ sung vi chất, chống oxy hóa và làm dịu tiêu hóa.",
    "answer": "Dưới góc nhìn dinh dưỡng học hiện đại, sức mạnh của Canh Dưỡng Sinh nằm ở sự cộng hưởng của 5 loại rau củ toàn phần:\n- Củ cải trắng & lá củ cải: Chứa glucosinolate, vitamin C và canxi thực vật.\n- Cà rốt: Giàu beta-carotene và falcarinol hỗ trợ bảo vệ tế bào.\n- Củ ngưu bàng (Burdock root): Nguồn inulin tự nhiên dồi dào nuôi lợi khuẩn đại tràng và polyphenol chống viêm.\n- Nấm đông cô (Shiitake): Chứa hoạt chất lentinan (một loại beta-glucan) được nghiên cứu rộng rãi về khả năng hỗ trợ điều hòa miễn dịch tự nhiên.\nNên nấu bằng nồi thủy tinh hoặc inox sạch ở lửa nhỏ để giữ dưỡng chất, dùng làm món canh khai vị ấm áp hằng ngày thay vì kỳ vọng thay thế phác đồ điều trị y khoa điều trị.",
    "caution": "Người bệnh thận mạn phải hạn chế Kali cần lưu ý lượng nước canh rau củ đậm đặc; người đang hóa trị hạ bạch cầu cần rửa cực sạch nguyên liệu và đun sôi kỹ.",
    "product_handles": [
      "chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi",
      "bot-nem-nguu-bang-450g"
    ],
    "article_slugs": [
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen",
      "canh-duong-sinh-5-loai-rau-cu-ngu-hanh-cong-dung-va-cach-dung"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Vai trò thực sự của Thực Dưỡng Hiện Đại sau điều trị ung thư?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?",
      "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên?"
    ],
    "priority": 87,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-06",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Cách đảm bảo đủ năng lượng và protein sạch cho bệnh nhân ung thư theo nguyên tắc thực dưỡng hiện đại?",
    "aliases": [
      "benh nhan ung thu an dam gi",
      "đủ năng lượng cho người ung thư ăn thực dưỡng",
      "protein sạch cho người ung bướu"
    ],
    "short_answer": "Kết hợp đa dạng đạm thực vật dễ tiêu (đậu phụ, tempeh, đậu lăng, đậu gà, hạt bí, sữa hạt không đường) cùng cá thịt trắng hấp hoặc trứng sạch nếu không thuần chay, và chia thành 5–6 bữa nhỏ giàu dinh dưỡng mỗi ngày.",
    "answer": "Nhu cầu protein của bệnh nhân ung thư thường cao hơn người bình thường (khoảng 1,2–1,5g/kg cân nặng/ngày) để duy trì khối cơ và phục hồi mô lành. Để đáp ứng mục tiêu này theo Thực Dưỡng Hiện Đại:\n1. Tăng mật độ dinh dưỡng trong từng bữa nhỏ: Nấu cháo gạo lứt mềm cùng đậu lăng đỏ, thêm 1 thìa dầu mè/dầu ô-liu ép lạnh và 1 thìa bột hạt bí/mè nghiền mịn giúp tăng năng lượng mà không gây đầy bụng.\n2. Xoay vòng nguồn đạm sạch: Đậu phụ non, đậu gà hầm, sữa hạt óc chó/hạnh nhân không đường, kèm 3–4 bữa/tuần cá thịt trắng hấp gừng hoặc trứng gà sạch.\n3. Tránh làm loãng bữa ăn bằng quá nhiều nước trà hay canh loãng trước khi ăn món chính giàu đạm.",
    "caution": "Theo dõi cân nặng mỗi tuần; nếu sụt quá 5% cân nặng trong 1 tháng, cần gặp chuyên gia dinh dưỡng lâm sàng để được hỗ trợ sản phẩm dinh dưỡng y học chuyên biệt.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Bệnh nhân ung thư đang hóa trị, xạ trị có nên ăn thực dưỡng nghiêm ngặt không?",
      "Cách xử lý tình trạng chán ăn, buồn nôn, loét miệng bằng món thực dưỡng mềm dễ tiêu?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-07",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Chống viêm mạn tính bằng chế độ ăn thực dưỡng: mối liên hệ giữa CRP, hệ vi sinh và miễn dịch tự nhiên?",
    "aliases": [
      "chong viem man tinh thuc duong",
      "giảm crp bằng thực dưỡng",
      "thực dưỡng tăng cường miễn dịch"
    ],
    "short_answer": "Viêm mạn tính âm ỉ là nền tảng chung của tiểu đường, tim mạch, thoái hóa khớp và ung thư; Thực Dưỡng Hiện Đại giúp hạ các dấu ấn viêm (hs-CRP, IL-6, TNF-alpha) nhờ giàu chất xơ, polyphenol, chất béo không bão hòa và cắt thực phẩm siêu chế biến.",
    "answer": "Khác với viêm cấp tính giúp làm lành vết thương, viêm mạn tính mức độ thấp kéo dài âm thầm phá hủy thành mạch, làm kháng insulin và suy yếu hàng rào miễn dịch. Phân tích hậu kiểm của thử nghiệm lâm sàng MADIAB (BMJ Open Diabetes Research & Care 2015) ghi nhận chế độ ăn thực dưỡng Ma-Pi 2 giúp giảm rõ rệt các chỉ số viêm hệ thống (hs-CRP, IL-6, TNF-alpha) và tăng mạnh năng lực chống oxy hóa huyết tương chỉ sau 21 ngày.\nCơ chế cốt lõi đến từ việc loại bỏ các chất tiền viêm (đường tinh luyện, dầu tinh luyện giàu Omega-6 dư thừa, thịt chế biến sẵn) và thay bằng thực phẩm toàn phần giàu chất xơ nuôi lợi khuẩn sản xuất butyrate — chất điều hòa miễn dịch tự nhiên mạnh mẽ tại niêm mạc ruột.",
    "caution": "Chế độ ăn chống viêm hỗ trợ phòng ngừa và cải thiện nền tảng sức khỏe lâu dài, không thay thế phác đồ điều trị y khoa kháng viêm hoặc thuốc điều hòa miễn dịch khi bệnh đang tiến triển cấp tính.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Viêm khớp dạng thấp và bệnh tự miễn: chế độ ăn thực dưỡng chống viêm ra sao?"
    ],
    "priority": 85,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-08",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm và nguy cơ bệnh mạn tính?",
    "aliases": [
      "duong tinh luyen gay viem",
      "thực phẩm siêu chế biến và ung thư",
      "tại sao thực dưỡng kiêng đường trắng"
    ],
    "short_answer": "Tiêu thụ nhiều đường tinh luyện và thực phẩm siêu chế biến gây tăng vọt insulin, kích hoạt đường truyền tín hiệu IGF-1, sản sinh sản phẩm glycat hóa bền vững (AGEs) và rối loạn hệ vi sinh ruột — thúc đẩy viêm nền và nguy cơ bệnh mạn tính.",
    "answer": "Nguyên tắc loại bỏ đường trắng và thực phẩm siêu chế biến (UPF) của thực dưỡng nay được y học hiện đại xác nhận bằng nhiều cơ chế sinh học phân tử:\n1. Tăng insulin và IGF-1: Đỉnh đường huyết lặp đi lặp lại làm tăng tiết insulin và yếu tố tăng trưởng IGF-1, thúc đẩy tích mỡ nội tạng và tạo môi trường thuận lợi cho tăng sinh tế bào bất thường.\n2. Stress oxy hóa và AGEs: Đường dư thừa gắn kết với protein tạo hợp chất AGEs làm lão hóa sớm thành mạch, khớp và da.\n3. Rối loạn hàng rào ruột: Chất nhũ hóa, phụ gia và đường đơn trong đồ công nghiệp làm suy giảm lớp chất nhầy bảo vệ niêm mạc ruột, tăng nguy cơ viêm hệ thống.\nDo đó, cắt đường tinh luyện là bước chuyển đổi mang lại lợi ích sức khỏe lớn nhất cho mọi nhóm bệnh mạn tính.",
    "caution": "Hạn chế đường tinh luyện khác với việc 'kiêng hoàn toàn tinh bột'; cơ thể vẫn cần tinh bột phức từ ngũ cốc nguyên cám và rau củ để duy trì năng lượng cho não và hồng cầu.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?",
      "Trái cây và đồ ngọt tự nhiên: người tiểu đường ăn thực dưỡng dùng sao cho an toàn?",
      "Trục não – ruột: vì sao ăn nhiều đường tinh luyện dễ gây mệt mỏi, uể oải?"
    ],
    "priority": 84,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-09",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Người bị u xơ tử cung, u nang buồng trứng, u tuyến giáp lành tính điều chỉnh thực dưỡng thế nào?",
    "aliases": [
      "u xo tu cung an thuc duong",
      "u nang buồng trứng ăn gạo lứt",
      "u tuyến giáp lành tính ăn thực dưỡng"
    ],
    "short_answer": "Tập trung vào chế độ ăn giàu chất xơ hòa tan (giúp đào thải estrogen dư thừa qua đường ruột), tăng rau họ cải nấu chín, hạn chế thịt đỏ nhiều mỡ, sữa công nghiệp và đường tinh luyện; riêng u tuyến giáp cần kiểm soát lượng rong biển giàu i-ốt.",
    "answer": "Các khối u lành tính vùng phụ khoa (u xơ tử cung, u nang buồng trứng) thường nhạy cảm với tình trạng ưu thế estrogen và viêm nền. Thực Dưỡng Hiện Đại hỗ trợ cân bằng nội tiết tự nhiên qua:\n1. Tăng chất xơ từ gạo lứt, đậu hạt, hạt lanh xay (1 thìa canh/ngày): Chất xơ giúp liên kết estrogen đã chuyển hóa ở gan và đưa ra ngoài qua phân, giảm tái hấp thu ngược vào máu (chu trình gan–ruột).\n2. Bổ sung rau họ cải (bông cải xanh, cải xoăn, bắp cải) đã nấu chín: Chứa hợp chất indole-3-carbinol (DIM) hỗ trợ gan chuyển hóa estrogen theo hướng lành tính.\n3. Hạn chế thịt đỏ nhiều mỡ, đồ chiên công nghiệp, đường và rượu bia.\n4. Với u tuyến giáp lành tính: Không lạm dụng rong biển kombu quá giàu i-ốt; dùng lượng i-ốt vừa đủ theo khuyến nghị bác sĩ nội tiết.",
    "caution": "Cần siêu âm theo dõi kích thước khối u định kỳ 6 tháng/lần; không tự ý tin theo mẹo truyền miệng làm teo u mà bỏ qua theo dõi chuyên khoa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen",
      "tang-cuong-mien-dich-duong-ho-hap-giao-mua-beta-glucan-yen-mach-nam-dong-co"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Người ung thư vú ăn đậu nành lên men có an toàn không?",
      "Người bị suy giáp và cường giáp ăn rong biển cần lưu ý gì về I-ốt?",
      "Rau họ cải có chứa goitrogen gây hại tuyến giáp không?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-ungthu-10",
    "topic": "Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch",
    "question": "Cách xử lý tình trạng chán ăn, buồn nôn, loét miệng ở người đang điều trị ung thư bằng món thực dưỡng mềm dễ tiêu?",
    "aliases": [
      "chan an buon non hoa tri an gi",
      "loét miệng khi xạ trị ăn thực dưỡng",
      "món mềm thực dưỡng cho người yếu"
    ],
    "short_answer": "Chia 6 bữa nhỏ, dùng món mềm nguội/ấm vừa (kem gạo lứt, súp bí đỏ đậu lăng xay mịn, bột sắn dây chín, đậu phụ non hấp), thêm chút gừng tươi giảm buồn nôn và tránh tuyệt đối đồ mặn, chua, cay hay quá nóng khi bị loét miệng.",
    "answer": "Tác dụng phụ tiêu hóa trong hóa xạ trị làm người bệnh rất sợ mùi thức ăn và đau rát khi nuốt. Các điều chỉnh thực dưỡng nhẹ nhàng giúp người bệnh duy trì được dinh dưỡng:\n- Khi buồn nôn: Ưu tiên món ít mùi, ăn nguội hoặc ấm nhẹ (như cháo gạo lứt lọc cám loãng, bánh gạo lứt nhạt, nhấp từng ngụm trà gừng ấm loãng hoặc nước bột sắn dây chín nhạt).\n- Khi loét miệng: Tuyệt đối bỏ tương mặn, mơ muối, gừng cay, gia vị chua; chuyển sang súp cà rốt – bí đỏ – đậu lăng đỏ xay nhuyễn, đậu phụ non hấp mềm, sữa hạt ấm.\n- Khi chán ăn, thay đổi vị giác (vị kim loại): Dùng thìa sứ/gỗ thay thìa kim loại, ăn nhiều vào buổi sáng khi thể lực còn tốt nhất.",
    "caution": "Nếu buồn nôn kéo dài không uống được nước hoặc loét miệng nặng không nuốt được trên 24 giờ, cần báo ngay cho bác sĩ ung bướu để được kê thuốc chống nôn và hỗ trợ dinh dưỡng kịp thời.",
    "product_handles": [
      "bot-san-day-460gr",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "dinh-duong-ho-tro-phuc-hoi-ung-buou"
    ],
    "follow_ups": [
      "Bệnh nhân ung thư đang hóa trị, xạ trị có nên ăn thực dưỡng nghiêm ngặt không?",
      "Cách đảm bảo đủ năng lượng và protein sạch cho bệnh nhân ung thư?",
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?"
    ],
    "priority": 81,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-01",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Ăn thực dưỡng kiêng sữa bò có gây thiếu Canxi và loãng xương không?",
    "aliases": [
      "an thuc duong co bi thieu canxi khong",
      "kiêng sữa bò có loãng xương không",
      "nguồn canxi trong thực dưỡng"
    ],
    "short_answer": "Có nguy cơ thiếu Canxi nếu chỉ ăn cơm gạo lứt muối mè đơn điệu; nhưng nếu áp dụng Thực Dưỡng Hiện Đại đủ rau họ cải ít oxalat, đậu phụ làm bằng muối canxi, mè đen, rong biển, cá cơm nhỏ và đủ Vitamin D, hoàn toàn có thể đáp ứng nhu cầu Canxi cho xương.",
    "answer": "Các nghiên cứu lâm sàng về mật độ khoáng xương (như tổng quan trên ResearchGate/Clinical Practice) cho thấy người ăn thực dưỡng hoặc thuần chay có lượng Canxi nạp vào dưới 525 mg/ngày sẽ tăng nguy cơ gãy xương so với nhóm đạt đủ khuyến nghị (800–1.000 mg/ngày ở người trưởng thành).\nĐể xương chắc khỏe khi hạn chế sữa bò, Thực Dưỡng Hiện Đại kết hợp 4 nguồn Canxi sinh khả dụng cao:\n1. Rau họ cải ít oxalat (cải thìa, cải ngọt, bông cải xanh, cải xoăn): Tỷ lệ hấp thu canxi lên đến 50–60% (thậm chí cao hơn sữa bò ~30%).\n2. Đậu phụ kết tủa bằng muối canxi (calcium sulfate) và sữa đậu nành/sữa hạt tăng cường canxi.\n3. Hạt mè đen/mè vàng nguyên vỏ giã nhỏ, hạnh nhân, rong biển wakame.\n4. Cá cơm nhỏ, tép nhỏ ăn cả xương (nếu không thuần chay).\nĐồng thời ăn nhạt (giảm muối giúp giảm thất thoát canxi qua nước tiểu) và tắm nắng đủ Vitamin D.",
    "caution": "Phụ nữ sau mãn kinh và người trên 60 tuổi nên đo mật độ xương (DEXA) định kỳ; nếu đã loãng xương cần tuân thủ bổ sung Canxi + Vitamin D3/K2 và thuốc theo bác sĩ chuyên khoa.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "canh-rong-bien-1-2-3-ngon-55g",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Mè đen, cá cơm nhỏ, rong biển và rau họ cải: so sánh hàm lượng và tỷ lệ hấp thu canxi?",
      "Vai trò của Vitamin D, Vitamin K2 và vận động chịu lực trong hấp thu canxi?",
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?"
    ],
    "priority": 92,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-02",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Người thoái hóa khớp, đau lưng mỏi gối áp dụng thực dưỡng thế nào để giảm viêm và bảo vệ sụn khớp?",
    "aliases": [
      "thoai hoa khop an thuc duong",
      "đau lưng mỏi gối ăn gạo lứt",
      "bảo vệ sụn khớp bằng thực dưỡng"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại giúp giảm tải trọng lên khớp gối (nhờ kiểm soát cân nặng), cắt thực phẩm sinh viêm (đường, đồ chiên) và bổ sung chất chống oxy hóa, Omega-3, đạm sạch để nuôi dưỡng sụn và khối cơ quanh khớp.",
    "answer": "Thoái hóa khớp vừa do hao mòn cơ học vừa do phản ứng viêm âm ỉ trong dịch khớp. Theo Tây Y, giảm mỗi 1 kg cân nặng thừa giúp giảm khoảng 4 kg áp lực lên khớp gối khi bước đi.\nNguyên tắc dinh dưỡng cho người thoái hóa khớp:\n- Ăn nền thực vật chống viêm: Ngũ cốc nguyên cám, rau củ đậm màu (bông cải xanh giàu sulforaphane được nghiên cứu hỗ trợ làm chậm thoái hóa sụn), nghệ, gừng, quả mọng.\n- Bổ sung chất béo chống viêm Omega-3 từ cá béo (cá hồi, cá thu nhỏ, cá trích), hạt lanh xay, hạt chia, óc chó.\n- Đảm bảo đủ protein sạch và Vitamin C (từ rau củ tươi) để cơ thể tự tổng hợp collagen cho sụn khớp và giữ chắc cơ đùi, cơ lưng.\n- Theo Đông Y: Đau lưng mỏi gối liên quan đến Can Thận bất túc — ưu tiên nhóm thực phẩm màu đen bổ Thận như đậu đen xanh lòng, mè đen, nấm mộc nhĩ đen.",
    "caution": "Chế độ ăn hỗ trợ giảm viêm và bảo vệ khớp lâu dài; khi khớp sưng nóng đỏ đau cấp tính cần đi khám chuyên khoa Cơ Xương Khớp và kết hợp vật lý trị liệu phù hợp.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol",
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng tỷ lệ Omega-6/Omega-3 để giảm viêm khớp?",
      "Người hay bị đau nhức xương khớp khi trời lạnh nên chọn món thực dưỡng nào?",
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-03",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Viêm khớp dạng thấp và bệnh tự miễn (Lupus, vảy nến): chế độ ăn thực dưỡng chống viêm và lưu ý nhóm rau họ Cà?",
    "aliases": [
      "viem khop dang thap an thuc duong",
      "bệnh tự miễn ăn thực dưỡng",
      "rau họ cà nightshades viêm khớp",
      "lupus vảy nến thực dưỡng"
    ],
    "short_answer": "Chế độ ăn thực dưỡng giàu thực vật chống viêm, Omega-3 và phục hồi hệ vi sinh ruột giúp giảm độ nặng các đợt viêm khớp; một số người nhạy cảm với alkaloid (solanine) trong rau họ Cà (cà chua, cà tím, khoai tây, ớt chuông) có thể thử loại trừ 2–4 tuần để tự kiểm chứng.",
    "answer": "Bệnh tự miễn như viêm khớp dạng thấp, vảy nến hay Lupus xảy ra khi hệ miễn dịch nhận nhầm mô cơ thể và tấn công gây viêm kéo dài. Thực Dưỡng Hiện Đại hỗ trợ điều hòa nền viêm qua:\n1. Phục hồi hàng rào ruột và hệ vi sinh (chất xơ prebiotic + súp miso ấm) nhằm giảm kích thích miễn dịch quá mức tại ruột.\n2. Loại bỏ đường tinh luyện, chất béo trans, thịt đỏ chế biến sẵn và tăng mạnh Omega-3.\n3. Về nhóm rau họ Cà (Nightshades: cà chua, cà tím, khoai tây, ớt): Thực dưỡng xếp nhóm này vào loại Âm mạnh; Tây Y ghi nhận chúng chứa một lượng nhỏ glycoalkaloid (solanine). Dù bằng chứng khoa học chưa kết luận tất cả bệnh nhân viêm khớp đều phải kiêng, việc thử tạm ngưng 3 tuần rồi ăn lại từng món để theo dõi mức độ đau khớp là cách tiếp cận cá thể hóa rất khoa học.",
    "caution": "Bệnh tự miễn cần được kiểm soát chặt bằng thuốc chống thấp khớp tác dụng chậm (DMARDs) hoặc thuốc sinh học theo chỉ định bác sĩ; tuyệt đối không tự ý ngưng thuốc.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Mối liên hệ giữa đường ruột rò rỉ và các đợt bùng phát viêm khớp tự miễn?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?",
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng chất béo để giảm viêm khớp?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-04",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Vai trò của Vitamin D, Vitamin K2 (trong Natto) và vận động chịu lực trong hấp thu canxi ở người ăn thực dưỡng?",
    "aliases": [
      "vitamin d vitamin k2 cho xuong",
      "natto giàu vitamin k2",
      "tại sao ăn nhiều canxi vẫn loãng xương"
    ],
    "short_answer": "Canxi chỉ là 'gạch xây'; muốn gắn chắc vào xương bắt buộc phải có Vitamin D3 (đưa canxi từ ruột vào máu), Vitamin K2 (định hướng canxi vào xương, tránh lắng đọng mạch máu) và vận động chịu lực (kích thích tế bào tạo xương).",
    "answer": "Nhiều người ăn rất nhiều thực phẩm giàu canxi nhưng mật độ xương vẫn giảm vì thiếu bộ ba điều phối sinh học:\n- Vitamin D3: Giúp niêm mạc ruột tổng hợp protein vận chuyển canxi vào máu. Người ăn thực dưỡng thuần chay dễ thiếu Vitamin D nếu ít tiếp xúc ánh nắng — nên tắm nắng buổi sáng 15–20 phút hoặc xét nghiệm 25(OH)D để bổ sung phù hợp.\n- Vitamin K2 (MK-7): Kích hoạt protein osteocalcin gắn canxi vào khung xương và protein MGP ngăn canxi vôi hóa thành mạch. Natto (đậu nành lên men của Nhật Bản) là nguồn thực phẩm tự nhiên giàu Vitamin K2 nhất thế giới.\n- Vận động chịu lực (đi bộ nhanh, leo cầu thang, tập kháng lực nhẹ): Tạo tín hiệu cơ học kích hoạt tế bào tạo xương (osteoblast) giữ khoáng chất ở lại trong xương.",
    "caution": "Người đang dùng thuốc chống đông máu kháng Vitamin K (như Warfarin/Sintrom) KHÔNG được ăn Natto hoặc tự ý uống bổ sung Vitamin K2.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "canh-rong-bien-1-2-3-ngon-55g"
    ],
    "article_slugs": [
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop",
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Ăn thực dưỡng kiêng sữa bò có gây thiếu Canxi và loãng xương không?",
      "Người đang dùng thuốc chống đông máu ăn rong biển, Natto cần lưu ý gì?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 84,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-05",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Mè đen (vừng đen), cá cơm nhỏ, rong biển và rau họ cải: so sánh hàm lượng và tỷ lệ hấp thu canxi thực tế?",
    "aliases": [
      "me den nhieu canxi khong",
      "so sánh canxi mè đen và rau cải",
      "cá cơm nhỏ canxi",
      "canxi thực vật hấp thu bao nhiêu"
    ],
    "short_answer": "Mè đen nguyên vỏ rất giàu canxi (~975 mg/100g) nhưng chứa oxalat và phytate làm giảm hấp thu nếu không rang giã; trong khi rau họ cải ít oxalat (cải thìa, bông cải xanh) tuy hàm lượng thấp hơn nhưng tỷ lệ hấp thu lên tới 50–60%.",
    "answer": "Khi đánh giá nguồn Canxi thực dưỡng, Tây Y không chỉ nhìn tổng hàm lượng mà nhìn lượng Canxi thực sự hấp thu được (sinh khả dụng):\n- Rau họ cải ít oxalat (cải thìa, cải xoăn, bông cải xanh): 100g cải thìa chứa ~105 mg canxi, tỷ lệ hấp thu ~54% → hấp thu thực tế ~57 mg.\n- Đậu phụ làm bằng muối canxi: 100g chứa ~200–350 mg canxi, tỷ lệ hấp thu ~31% → hấp thu rất tốt.\n- Mè đen nguyên vỏ: Hàm lượng rất cao (~975 mg/100g), nhưng phần lớn nằm ở vỏ và đi kèm oxalat; cần rang chín và giã nhuyễn để phá vỡ vỏ cứng, dùng 1–2 thìa canh/ngày.\n- Cá cơm nhỏ ăn cả xương: Nguồn canxi + Vitamin D + đạm sinh khả dụng cao cho người ăn thực dưỡng linh hoạt.\n- Lưu ý: Rau chân vịt (cải bó xôi) dù giàu canxi nhưng quá nhiều oxalat nên tỷ lệ hấp thu chỉ khoảng 5%.",
    "caution": "Người có tiền sử sỏi thận canxi oxalat nên ưu tiên canxi từ rau họ cải ít oxalat và đậu phụ, hạn chế dùng lượng lớn mè nguyên vỏ.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "canh-rong-bien-1-2-3-ngon-55g"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Ăn thực dưỡng kiêng sữa bò có gây thiếu Canxi và loãng xương không?",
      "Người bị sỏi thận cần tránh loại rau củ, hạt và trà nào khi ăn thực dưỡng?",
      "Vai trò của Vitamin D, Vitamin K2 và vận động chịu lực trong hấp thu canxi?"
    ],
    "priority": 81,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-06",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Người hay bị đau nhức xương khớp khi trời lạnh (Phong Hàn Thấp theo Đông Y) nên chọn món thực dưỡng nào?",
    "aliases": [
      "dau nhuc xuong khop troi lanh an gi",
      "phong hàn thấp ăn thực dưỡng",
      "món ấm cho người đau khớp"
    ],
    "short_answer": "Nên ưu tiên các món nấu ấm nóng, có gia vị ôn trung tán hàn (gừng, hành baro, tỏi, nghệ, tiêu) như súp miso củ rễ nấu gừng, cháo đậu đen mè đen, trà bancha gừng và tránh tuyệt đối đồ sống lạnh, nước đá.",
    "answer": "Khi thời tiết chuyển lạnh hoặc ẩm, mạch máu ngoại vi co lại, dịch khớp tăng độ nhớt khiến người thoái hóa khớp hoặc viêm khớp mạn cảm thấy đau cứng rõ rệt hơn (Đông Y gọi là chứng Tý do Phong – Hàn – Thấp xâm nhập kinh lạc).\nThực đơn Thực Dưỡng Hiện Đại giúp làm ấm và lưu thông khí huyết:\n- Món ăn ấm áp: Cơm gạo lứt nóng, canh củ sen – cà rốt – ngưu bàng hầm nấm đông cô, súp Miso thêm 2–3 lát gừng tươi giã dập, đậu đỏ hầm nghệ.\n- Đồ uống: Trà bancha pha vài giọt nước cốt gừng hoặc trà đậu đen rang ấm.\n- Cần tránh: Rau sống, sinh tố lạnh, nước đá, trái cây tính hàn nhiều nước (dưa hấu, thanh long ướp lạnh) vào buổi tối.\nKết hợp ngâm chân nước ấm muối gừng 15 phút trước khi ngủ để hỗ trợ tuần hoàn ngoại vi.",
    "caution": "Nếu khớp đang trong đợt viêm cấp có biểu hiện sưng đỏ, sờ vào thấy nóng rát (thể Nhiệt Tý), không nên chườm nóng hay dùng nhiều gừng cay; cần đi khám bác sĩ.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Người thoái hóa khớp, đau lưng mỏi gối áp dụng thực dưỡng thế nào?",
      "Cách phân loại thực phẩm Âm – Dương thực tế trong bếp hằng ngày?",
      "Người gầy yếu, huyết áp thấp ăn thực dưỡng cần điều chỉnh ra sao?"
    ],
    "priority": 78,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-07",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Dầu cá Omega-3 và hạt lanh/hạt chia/óc chó: cân bằng tỷ lệ Omega-6/Omega-3 để giảm viêm khớp như thế nào?",
    "aliases": [
      "omega 3 trong thuc duong",
      "tỷ lệ omega 6 omega 3 giảm viêm",
      "hạt lanh hạt chia cho người ăn thực dưỡng"
    ],
    "short_answer": "Chế độ ăn thực vật nhiều dầu mè, dầu đậu nành dễ bị dư Omega-6 so với Omega-3; cần giảm dầu tinh luyện, thêm 1–2 thìa hạt lanh xay/hạt chia/óc chó mỗi ngày và cân nhắc cá béo hoặc dầu vi tảo (DHA/EPA) để hạ phản ứng viêm khớp.",
    "answer": "Axit béo Omega-6 (tiền chất tạo eicosanoid tiền viêm nếu dư thừa) và Omega-3 (EPA, DHA tạo resolvin chống viêm) cạnh tranh cùng một hệ enzyme chuyển hóa. Tỷ lệ tối ưu theo Tây Y là khoảng 4:1 trở xuống, trong khi chế độ ăn hiện đại thường lên tới 15:1.\nĐiều cần lưu ý trong thực dưỡng:\n- Dầu mè và các loại hạt thông thường chứa nhiều Omega-6. Nếu ăn thuần chay không dùng cá, nguồn Omega-3 thực vật (ALA từ hạt lanh xay, hạt chia, óc chó) chỉ chuyển hóa thành EPA/DHA trong cơ thể người với tỷ lệ thấp (~5–10%).\n- Giải pháp chuẩn Thực Dưỡng Hiện Đại: Giảm dầu thực vật tinh luyện, bổ sung 1–2 thìa canh hạt lanh xay hoặc hạt chia mỗi ngày; nếu không ăn cá béo 2 bữa/tuần, nên bổ sung Omega-3 từ dầu vi tảo (microalgae oil) để cung cấp trực tiếp EPA và DHA.",
    "caution": "Người đang dùng thuốc chống đông máu hoặc sắp phẫu thuật cần hỏi ý kiến bác sĩ trước khi dùng viên bổ sung Omega-3 liều cao (> 2g/ngày).",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol",
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Người thoái hóa khớp, đau lưng mỏi gối áp dụng thực dưỡng thế nào?",
      "Dầu ăn trong thực dưỡng dùng thế nào để không bị oxy hóa?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-08",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Cách phòng ngừa thiếu hụt khối cơ (Sarcopenia) ở người cao tuổi ăn thực dưỡng bị đau xương khớp?",
    "aliases": [
      "mat co nguoi cao tuoi an thuc duong",
      "sarcopenia thực dưỡng",
      "người già ăn gạo lứt bị teo cơ"
    ],
    "short_answer": "Người trên 60 tuổi cần tăng đạm lên 1,0–1,2g/kg/ngày chia đều 3 bữa (ưu tiên đậu nành, đậu lăng, hạt bí, cá trắng, trứng sạch), kết hợp bài tập kháng lực nhẹ 2–3 buổi/tuần để bảo vệ khối cơ nâng đỡ cột sống và khớp gối.",
    "answer": "Sau tuổi 50, cơ thể mất tự nhiên 1–2% khối cơ mỗi năm (chứng thiểu cơ – Sarcopenia). Nếu người cao tuổi ăn thực dưỡng chỉ ăn cơm gạo lứt với rau luộc và muối mè, khối cơ quanh khớp gối và cột sống sẽ teo nhanh, làm khớp càng yếu, dễ đau nhức và dễ té ngã.\nChiến lược bảo vệ khối cơ theo Thực Dưỡng Hiện Đại:\n1. Mỗi bữa chính đều phải có ít nhất 20–25g protein dễ tiêu (ví dụ: 150g đậu phụ + đậu lăng, hoặc 100g cá hấp/2 quả trứng sạch + cơm lứt mềm).\n2. Chú trọng axit amin Leucine (có nhiều trong đậu nành, hạt bí, đậu lăng, cá, trứng) — 'công tắc' kích hoạt tổng hợp cơ ở người lớn tuổi.\n3. Kết hợp vận động kháng lực nhẹ nhàng (đứng lên ngồi xuống ghế, tập dây kháng lực, thái cực quyền) 2–3 buổi/tuần.",
    "caution": "Người cao tuổi có bệnh thận mạn giai đoạn 3b–5 chưa lọc máu cần điều chỉnh lượng đạm theo chỉ định riêng của bác sĩ thận học.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "xich-tieu-dau-song-1-kg",
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol",
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Người cao tuổi ăn thực dưỡng thế nào để dễ nhai nuốt và không sụt cân?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?",
      "Người thoái hóa khớp, đau lưng mỏi gối áp dụng thực dưỡng thế nào?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-09",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Món cháo dưỡng sinh, canh hầm củ rễ và đậu gà/đậu lăng cho người phục hồi sau gãy xương?",
    "aliases": [
      "phuc hoi sau gay xuong an thuc duong",
      "món thực dưỡng liền xương",
      "gãy xương ăn gì nhanh lành"
    ],
    "short_answer": "Quá trình liền xương cần đủ protein (tạo khung collagen), Canxi, Vitamin D, Vitamin C, Kẽm và Magie; các món như cháo gạo lứt đậu gà/đậu lăng, canh củ sen nấm đông cô, đậu phụ sốt mè đen và cá nhỏ kho nhừ hỗ trợ phục hồi rất tốt.",
    "answer": "Khoảng 50% thể tích xương là khung protein (collagen), phần còn lại là khoáng chất canxi–phốt-phat kết tinh trên khung đó. Vì vậy, sau gãy xương không chỉ cần canxi mà cần đồng bộ đạm và vi chất:\n- Giai đoạn 1–2 tuần đầu (giảm sưng viêm): Ưu tiên đồ mềm dễ tiêu như cháo gạo lứt hầm đậu lăng đỏ, súp bí đỏ cà rốt, rau củ giàu Vitamin C (bông cải xanh, ớt chuông, cải ngọt) và tránh đường tinh luyện, rượu bia, thuốc lá (làm chậm liền xương).\n- Giai đoạn tạo can xương (từ tuần 3 trở đi): Tăng cường đậu gà, đậu phụ, mè đen rang giã, rong biển wakame, hạt bí (giàu kẽm) và cá cơm nhỏ kho nhừ (nếu ăn mặn linh hoạt), kết hợp phơi nắng sáng nhẹ nhàng.",
    "caution": "Tuân thủ lịch tái khám chụp X-quang và bài tập phục hồi chức năng của bác sĩ chấn thương chỉnh hình; không tự ý đắp lá cây lạ lên vùng gãy xương.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "me-den-huu-co-c-lavie-vn-200g",
      "canh-rong-bien-1-2-3-ngon-55g"
    ],
    "article_slugs": [
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Ăn thực dưỡng kiêng sữa bò có gây thiếu Canxi và loãng xương không?",
      "Vai trò của Vitamin D, Vitamin K2 và vận động chịu lực trong hấp thu canxi?",
      "Mè đen, cá cơm nhỏ và rau họ cải: so sánh hàm lượng canxi?"
    ],
    "priority": 76,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-xuongkhop-10",
    "topic": "Xương khớp & Bệnh Tự miễn",
    "question": "Mối liên hệ giữa đường ruột rò rỉ (leaky gut), rối loạn hệ vi sinh và các đợt bùng phát viêm khớp tự miễn?",
    "aliases": [
      "duong ruot ro ri viem khop",
      "leaky gut thực dưỡng",
      "trục ruột khớp trong bệnh tự miễn"
    ],
    "short_answer": "Khi hàng rào niêm mạc ruột suy yếu (tăng tính thấm ruột), các mảnh vỡ vi khuẩn và độc tố đi vào máu kích hoạt hệ miễn dịch toàn thân, góp phần làm nặng thêm các đợt bùng phát viêm khớp tự miễn; chất xơ thực dưỡng và thực phẩm lên men giúp củng cố hàng rào ruột.",
    "answer": "Y học hiện đại gọi mối liên hệ này là 'Trục Ruột – Khớp' (Gut–Joint Axis). Niêm mạc ruột được bảo vệ bởi các mối nối chặt (tight junctions) và lớp chất nhầy do lợi khuẩn duy trì. Chế độ ăn nhiều đường, chất nhũ hóa công nghiệp, rượu bia và thiếu chất xơ làm bào mòn lớp chất nhầy này, tăng tính thấm ruột.\nThực Dưỡng Hiện Đại nuôi dưỡng hàng rào ruột bằng:\n- Chất xơ hòa tan và tinh bột kháng (gạo lứt, củ sen, ngưu bàng, đậu hạt, bột sắn dây chín) tạo butyrate — nguồn năng lượng chính để tế bào biểu mô ruột tự sửa chữa.\n- Thực phẩm lên men tự nhiên (súp Miso, tương Tamari ủ truyền thống) tăng đa dạng chủng lợi khuẩn.\n- Giảm stress và ngủ đủ giấc (cortisol cao trực tiếp làm tăng tính thấm ruột).",
    "caution": "Trục ruột–khớp là yếu tố nền tảng hỗ trợ điều trị, không thay thế phác đồ kiểm soát miễn dịch của bác sĩ chuyên khoa.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "bot-san-day-460gr",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "nguoi-benh-gut-co-an-duoc-dau-hat-khong-giai-oan-dam-thuc-vat",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Viêm khớp dạng thấp và bệnh tự miễn: chế độ ăn thực dưỡng chống viêm ra sao?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?"
    ],
    "priority": 79,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-01",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Người bị suy giáp (Hashimoto) và cường giáp (Basedow) ăn rong biển (Kombu, Wakame, Nori) cần lưu ý gì về I-ốt?",
    "aliases": [
      "suy giap an rong bien duoc khong",
      "cường giáp ăn rong biển",
      "tuyến giáp hashimoto basedow thực dưỡng",
      "i-ốt trong rong biển kombu wakame nori"
    ],
    "short_answer": "Cả thiếu lẫn thừa I-ốt đều gây hại tuyến giáp. Người cường giáp (Basedow) cần TRÁNH rong biển; người suy giáp tự miễn (Hashimoto) nên tránh Kombu (hàm lượng I-ốt cực cao có thể vượt ngưỡng an toàn 600–1.100 mcg/ngày chỉ với 1g) và chỉ dùng lượng rất nhỏ Nori hoặc Wakame nếu bác sĩ cho phép.",
    "answer": "Các nghiên cứu lâm sàng (PMC8077470 & PMC11176391) cho thấy hàm lượng I-ốt chênh lệch rất lớn giữa các loại rong biển thực dưỡng:\n- Kombu (phổ tai): Giàu I-ốt cực độ (có thể đạt 2.500–3.000+ mcg chỉ trong 1 gram khô), dễ vượt xa giới hạn an toàn hằng ngày (150 mcg nhu cầu, tối đa 600–1.100 mcg) và kích hoạt hiệu ứng Wolff–Chaikoff làm rối loạn nặng thêm cả suy giáp Hashimoto lẫn cường giáp.\n- Wakame: Hàm lượng I-ốt trung bình, cần ngâm nở kỹ và bỏ nước ngâm, chỉ ăn lượng nhỏ (vài sợi trong chén súp).\n- Nori (rong biển lá cuốn): Hàm lượng I-ốt thấp nhất trong ba loại (~15–40 mcg/lá), tương đối an toàn cho người bình thường.\nNgoài ra, người bệnh tuyến giáp cần chú ý bổ sung Selen (từ hạt hướng dương, đậu hạt, gạo lứt, cá) để hỗ trợ chuyển hóa hormone tuyến giáp.",
    "caution": "Người đang uống hormone tuyến giáp (Levothyroxine) cần uống thuốc lúc bụng đói trước ăn sáng 30–60 phút, cách xa đậu nành, cà phê, thực phẩm giàu chất xơ thô và viên bổ sung canxi/sắt ít nhất 4 giờ để không giảm hấp thu thuốc.",
    "product_handles": [
      "canh-rong-bien-1-2-3-ngon-55g",
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen",
      "tang-cuong-mien-dich-duong-ho-hap-giao-mua-beta-glucan-yen-mach-nam-dong-co"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Rau họ cải có chứa goitrogen gây hại tuyến giáp không?",
      "Rủi ro kim loại nặng và asen vô cơ trong một số loại rong biển?",
      "Người bị u xơ tử cung, u tuyến giáp lành tính điều chỉnh thực dưỡng thế nào?"
    ],
    "priority": 94,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-02",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Rau họ cải (bông cải xanh, cải xoăn, củ cải) có chứa goitrogen gây hại tuyến giáp không?",
    "aliases": [
      "suy giap an rau ho cai duoc khong",
      "goitrogen trong bông cải xanh",
      "bệnh tuyến giáp có phải kiêng bắp cải củ cải"
    ],
    "short_answer": "Người bệnh tuyến giáp KHÔNG cần kiêng rau họ cải miễn là nấu chín kỹ (hấp, luộc, xào) và không ăn sống với số lượng cực lớn mỗi ngày, vì nhiệt độ làm bất hoạt phần lớn enzyme sinh goitrogen.",
    "answer": "Rau họ cải (bông cải xanh, cải bắp, cải xoăn, củ cải trắng, cải thìa) chứa glucosinolate — khi nhai sống, enzyme myrosinase chuyển hóa chất này thành goitrogen có thể cạnh tranh nhẹ với quá trình thu nạp I-ốt ở tuyến giáp nếu bạn đang bị thiếu I-ốt nặng và ăn sống hàng cân rau mỗi ngày.\nTuy nhiên, các hiệp hội nội tiết hiện đại khẳng định:\n1. Khi hấp, luộc hoặc nấu canh, nhiệt độ phá hủy phần lớn enzyme myrosinase, làm giảm mạnh tác động goitrogen.\n2. Ở khẩu phần ăn chín bình thường (1–2 chén rau/ngày), lợi ích chống oxy hóa, giàu chất xơ và bảo vệ gan của rau họ cải vượt xa rủi ro lý thuyết.\n3. Riêng thực phẩm đậu nành (đậu phụ, miso) vẫn dùng được bình thường miễn là ăn cách giờ uống thuốc Levothyroxine ít nhất 4 tiếng.",
    "caution": "Tránh uống sinh tố rau cải xoăn/bắp cải sống với lượng lớn hằng ngày nếu bạn đang bị suy giáp chưa kiểm soát ổn định.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Người bị suy giáp và cường giáp ăn rong biển cần lưu ý gì về I-ốt?",
      "Người bị u xơ tử cung, u nang buồng trứng, u tuyến giáp lành tính điều chỉnh thực dưỡng thế nào?",
      "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên?"
    ],
    "priority": 85,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-03",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính, ngủ chập chờn theo cơ chế nào?",
    "aliases": [
      "mat ngu an thuc duong",
      "thực dưỡng cho người khó ngủ",
      "ngủ chập chờn ăn gì",
      "melatonin tự nhiên thực dưỡng"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại giúp cải thiện giấc ngủ nhờ cung cấp Tryptophan + Magie + Vitamin B6 (nguyên liệu tổng hợp serotonin và melatonin), ổn định đường huyết ban đêm (tránh tỉnh giấc lúc 2–3h sáng) và loại bỏ caffeine/đường về chiều tối.",
    "answer": "Khoa học giấc ngủ cho thấy khoảng 90% serotonin (tiền chất của hormone ngủ melatonin) được sản xuất tại đường ruột. Chế độ ăn thực dưỡng hiện đại tác động vào giấc ngủ qua 3 cơ chế:\n1. Nguyên liệu sinh melatonin: Gạo lứt, yến mạch, hạt bí, mè, đậu phụ và hạt sen chứa giàu axit amin tryptophan cùng magie và vitamin B6 giúp não chuyển hóa thành melatonin tự nhiên.\n2. Đường huyết đêm ổn định: Ăn bữa tối nhẹ nhàng với tinh bột phức trước 19h giúp tránh tình trạng tụt đường huyết lúc rạng sáng (gây tiết cortisol và tỉnh giấc đột ngột).\n3. Theo Đông Y: Mất ngủ liên quan đến Tâm Tỳ lưỡng hư hoặc Vị bất hòa tắc ngọa bất an (dạ dày đầy trệ khiến khó ngủ). Ăn tối nhẹ, uống 1 ly nhỏ trà bancha loãng hoặc trà hạt sen/tâm sen ấm giúp an thần tự nhiên.",
    "caution": "Nếu mất ngủ kéo dài trên 3 tháng kèm ngáy to ngưng thở khi ngủ, lo âu nặng hoặc trầm cảm, cần thăm khám bác sĩ chuyên khoa thần kinh – giấc ngủ.",
    "product_handles": [
      "gao-lut-den-huyen-ngoc-2kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "mat-ngu-man-tinh-nhip-sinh-hoc-tryptophan-magie-gaba-thuc-duong"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo Đông – Tây Y?",
      "Căng thẳng kéo dài, lo âu và rối loạn thần kinh thực vật: ăn uống thực dưỡng điều chỉnh ra sao?",
      "Trục não – ruột: vì sao ăn quá nhiều đường tinh luyện dễ gây mệt mỏi?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-04",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Căng thẳng kéo dài (stress, tăng cortisol), lo âu và rối loạn thần kinh thực vật: ăn uống thực dưỡng điều chỉnh ra sao?",
    "aliases": [
      "stress lo au an thuc duong",
      "giảm cortisol bằng ăn uống",
      "rối loạn lo âu thực dưỡng"
    ],
    "short_answer": "Ưu tiên thực phẩm giàu Magie, Vitamin nhóm B và GABA (gạo lứt nảy mầm, đậu hạt, rau lá xanh), nuôi hệ vi sinh trục não–ruột bằng súp miso, đồng thời cắt caffeine và đường tinh luyện vốn kích thích trục stress HPA.",
    "answer": "Stress mạn tính làm tăng hormone cortisol kéo dài, gây tiêu hao nhanh Magie, Vitamin C và Vitamin nhóm B, đồng thời làm rối loạn hệ thần kinh thực vật (hồi hộp, lạnh tay chân, đau dạ dày).\nCách điều chỉnh Thực Dưỡng Hiện Đại cho hệ thần kinh:\n- Bổ sung GABA tự nhiên và Vitamin B: Gạo lứt nảy mầm (GABA rice) chứa hàm lượng chất dẫn truyền thần kinh ức chế GABA cao gấp nhiều lần gạo trắng, giúp làm dịu căng thẳng thần kinh.\n- Tăng Magie từ rau lá xanh, hạt bí, đậu đen, mè đen.\n- Chăm sóc trục não–ruột: Lợi khuẩn từ súp Miso và chất xơ prebiotic giúp điều hòa dây thần kinh phế vị (Vagus nerve).\n- Thực hành 'ăn trong chánh niệm': Ăn chậm, không xem điện thoại khi ăn giúp chuyển cơ thể từ trạng thái giao cảm (chiến đấu/căng thẳng) sang phó giao cảm (nghỉ ngơi/phục hồi).",
    "caution": "Rối loạn lo âu kéo dài ảnh hưởng sinh hoạt cần được hỗ trợ song song bởi chuyên gia tâm lý hoặc bác sĩ tâm thần; dinh dưỡng là nền tảng hỗ trợ quan trọng.",
    "product_handles": [
      "gao-lut-den-huyen-ngoc-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính theo cơ chế nào?",
      "Chế độ ăn thực dưỡng có giúp giảm nhịp tim nhanh, hồi hộp không?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 84,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-05",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Phụ nữ tiền mãn kinh, mãn kinh bốc hỏa, rối loạn nội tiết áp dụng thực dưỡng hiện đại thế nào?",
    "aliases": [
      "tien man kinh an thuc duong",
      "mãn kinh bốc hỏa ăn gì",
      "phytoestrogen thực dưỡng cho phụ nữ"
    ],
    "short_answer": "Bổ sung phytoestrogen tự nhiên từ đậu nành lên men (Miso, Natto, đậu phụ) và hạt lanh xay (lignan) giúp làm dịu cơn bốc hỏa; đồng thời tăng Canxi, Vitamin D, đạm sạch để phòng loãng xương và tăng mỡ bụng sau mãn kinh.",
    "answer": "Giai đoạn tiền mãn kinh – mãn kinh đánh dấu sự suy giảm nhanh của estrogen, kéo theo bốc hỏa, mất ngủ, tăng nguy cơ loãng xương và rối loạn mỡ máu (Đông Y gọi là Thận âm hư sinh nội nhiệt).\nThực Dưỡng Hiện Đại hỗ trợ phụ nữ giai đoạn này rất hiệu quả:\n1. Phytoestrogen dịu nhẹ: 1–2 khẩu phần đậu phụ, súp Miso, Natto và 1–2 thìa hạt lanh xay mỗi ngày giúp cân bằng nhẹ nhàng thụ thể estrogen, hỗ trợ giảm tần suất bốc hỏa.\n2. Bảo vệ xương & cơ: Đảm bảo đủ đạm sạch, rau họ cải giàu canxi, mè đen và tắm nắng.\n3. Tránh các tác nhân kích hoạt bốc hỏa: Rượu bia, cà phê, đồ ăn quá cay nóng, đường tinh luyện và bữa tối quá muộn.",
    "caution": "Nếu triệu chứng tiền mãn kinh ảnh hưởng nghiêm trọng đến chất lượng sống, nên thăm khám bác sĩ sản phụ khoa để được tư vấn thêm về các giải pháp y khoa phù hợp.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "me-den-huu-co-c-lavie-vn-200g",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "tien-man-kinh-can-bang-noi-tiet-nu-phytoestrogen-isoflavone-lignan"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Ăn thực dưỡng kiêng sữa bò có gây thiếu Canxi và loãng xương không?",
      "Người ung thư vú ăn đậu nành lên men có an toàn không?",
      "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính theo cơ chế nào?"
    ],
    "priority": 85,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-06",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Hội chứng buồng trứng đa nang (PCOS) áp dụng thực dưỡng kiểm soát kháng insulin như thế nào?",
    "aliases": [
      "buong trung da nang an thuc duong",
      "pcos ăn gạo lứt được không",
      "chế độ ăn thực dưỡng cho pcos"
    ],
    "short_answer": "Khoảng 70% phụ nữ PCOS có nền tảng kháng insulin; Thực Dưỡng Hiện Đại ít đường, chỉ số GI thấp (gạo lứt tím than, đậu hạt, rau xanh, đạm sạch, chất béo tốt) giúp cải thiện độ nhạy insulin, hỗ trợ điều hòa kinh nguyệt và giảm viêm.",
    "answer": "Cơ chế bệnh sinh cốt lõi của hội chứng buồng trứng đa nang (PCOS) là tình trạng kháng insulin làm tăng tiết insulin máu, kích thích buồng trứng sản xuất nhiều androgen gây rối loạn rụng trứng, mụn trứng cá và khó kiểm soát cân nặng.\nNguyên tắc Thực Dưỡng Hiện Đại cho PCOS:\n- Không ăn quá nhiều tinh bột: Giữ ngũ cốc lứt (lứt đen, yến mạch, đậu lăng) ở mức 1/4 đĩa ăn, tăng gấp đôi rau xanh và đạm sạch (đậu phụ, đậu gà, cá nhỏ, trứng) để ổn định đường huyết.\n- Bổ sung thực phẩm giàu Inositol tự nhiên (đậu hạt, ngũ cốc nguyên cám, cam bưởi nguyên múi) và chất béo chống viêm (hạt lanh, óc chó, dầu ô-liu/dầu mè).\n- Loại bỏ hoàn toàn nước ngọt, trà sữa, bánh ngọt tinh chế và kết hợp tập kháng lực đều đặn.",
    "caution": "Phụ nữ PCOS đang mong con hoặc có rối loạn kinh nguyệt kéo dài cần theo dõi định kỳ cùng bác sĩ nội tiết – sản phụ khoa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "buong-trung-da-nang-pcos-khang-insulin-tinh-bot-cham-dau-hat"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Người tiền tiểu đường và kháng insulin áp dụng thực dưỡng hiện đại thế nào?",
      "Người bị u xơ tử cung, u nang buồng trứng điều chỉnh thực dưỡng thế nào?",
      "Đường tinh luyện tác động thế nào đến môi trường viêm?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-07",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Đau nửa đầu (Migraine) và thực phẩm lên men giàu tyramine (Miso, Tamari, mơ muối): cách nhận diện tác nhân kích hoạt?",
    "aliases": [
      "dau nua dau migraine an miso duoc khong",
      "tyramine trong thực phẩm lên men",
      "đau đầu khi ăn thực dưỡng"
    ],
    "short_answer": "Thực phẩm lên men lâu năm (Miso, Tamari, Natto, dưa muối) chứa tyramine và histamin có thể kích hoạt cơn đau nửa đầu ở một nhóm người nhạy cảm; cần ghi nhật ký ăn uống 2–4 tuần để nhận diện và chọn thực phẩm tươi nấu đơn giản nếu có phản ứng.",
    "answer": "Một điểm tinh tế ít người để ý khi áp dụng thực dưỡng: các món lên men ủ lâu năm như tương Tamari 3 năm, Hatcho Miso hay Natto rất giàu lợi khuẩn nhưng đồng thời chứa hàm lượng amin sinh học (tyramine, histamin) cao hơn thực phẩm tươi.\nỞ người mắc chứng đau nửa đầu (Migraine) nhạy cảm với tyramine, chất này có thể gây co giãn mạch máu não bất thường khởi phát cơn đau. Ngược lại, chế độ ăn thực dưỡng giàu Magie, Vitamin B2 (trong ngũ cốc nguyên cám, rau xanh, mè) và đường huyết ổn định lại giúp giảm tần suất Migraine rất tốt.\nCách xử lý khoa học: Nếu thấy cơn đau nửa đầu xuất hiện sau khi ăn Miso/Tamari, hãy tạm ngưng nhóm lên men lâu năm 3 tuần, chuyển sang nêm muối biển nhẹ và đồ tươi, giữ bữa ăn đúng giờ (không bỏ bữa gây tụt đường huyết).",
    "caution": "Cơn đau đầu dữ dội đột ngột, kèm nhìn mờ, yếu liệt tay chân hoặc sốt cần đi cấp cứu ngay để loại trừ nguyên nhân mạch máu não.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Căng thẳng kéo dài và rối loạn thần kinh thực vật: ăn uống thực dưỡng điều chỉnh ra sao?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính theo cơ chế nào?"
    ],
    "priority": 76,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-08",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Trục não – ruột và sức khỏe tinh thần: vì sao ăn quá nhiều đường tinh luyện và thực phẩm công nghiệp dễ gây mệt mỏi, uể oải?",
    "aliases": [
      "an nhieu duong bi met moi",
      "trục não ruột thực dưỡng",
      "sương mù não brain fog và ăn uống"
    ],
    "short_answer": "Đường tinh luyện gây 'tàu lượn đường huyết' (tăng vọt rồi tụt sâu gây buồn ngủ, uể oải), kích hoạt phản ứng viêm nhẹ ở hệ thần kinh và làm suy giảm lợi khuẩn sản xuất chất dẫn truyền thần kinh tại ruột.",
    "answer": "Cảm giác buồn ngủ nặng mắt sau bữa trưa nhiều cơm trắng/đồ ngọt (postprandial somnolence) và tình trạng 'sương mù não' (brain fog) có cơ sở sinh lý rất rõ ràng:\n1. Dao động đường huyết: Tinh bột tinh chế đẩy đường máu lên cao đột ngột, tụy tiết lượng lớn insulin làm đường máu tụt nhanh sau 1–2 giờ, khiến não thiếu năng lượng ổn định và gây uể oải, cáu gắt.\n2. Viêm thần kinh & hệ vi sinh: Thực phẩm siêu chế biến làm giảm lợi khuẩn ruột, giảm sản xuất tiền chất serotonin và tăng tín hiệu viêm gửi lên não.\nKhi chuyển sang Thực Dưỡng Hiện Đại (gạo lứt, đậu hạt, rau xanh, dầu béo tốt), năng lượng được giải phóng êm ái trong 4–5 giờ liền, giúp đầu óc tỉnh táo và tinh thần ổn định hơn.",
    "caution": "Tình trạng mệt mỏi kéo dài không rõ nguyên nhân cũng có thể do thiếu máu thiếu sắt, thiếu Vitamin B12, suy giáp hoặc ngưng thở khi ngủ — cần xét nghiệm tổng quát để kiểm tra.",
    "product_handles": [
      "gao-lut-den-huyen-ngoc-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm?",
      "Căng thẳng kéo dài, lo âu: ăn uống thực dưỡng điều chỉnh ra sao?",
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay?"
    ],
    "priority": 80,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-09",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Chế độ ăn thực dưỡng hỗ trợ cải thiện trí nhớ, phòng ngừa sa sút trí tuệ như thế nào (tương đồng với chế độ MIND)?",
    "aliases": [
      "thuc duong tot cho tri nho",
      "phòng ngừa alzheimer sa sút trí tuệ bằng thực dưỡng",
      "chế độ ăn mind và thực dưỡng"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại có độ giao thoa rất cao với chế độ ăn MIND (được chứng minh giúp bảo vệ não bộ): ưu tiên ngũ cốc nguyên cám, rau lá xanh đậm hằng ngày, đậu hạt, quả mọng, hạt giàu chất béo tốt và cá giàu DHA.",
    "answer": "Sa sút trí tuệ và bệnh Alzheimer liên quan mật thiết đến sức khỏe mạch máu não, kháng insulin não bộ và viêm thần kinh. Chế độ ăn MIND (kết hợp giữa Địa Trung Hải và DASH) nổi bật với 10 nhóm thực phẩm bổ não, trong đó hầu hết là trụ cột của Thực Dưỡng Hiện Đại:\n- Ngũ cốc nguyên cám (gạo lứt, yến mạch) mỗi ngày giúp ổn định dòng chảy glucose lên não.\n- Rau lá xanh đậm (giàu folate, lutein, vitamin K) làm chậm tốc độ lão hóa nhận thức.\n- Đậu hạt (giàu vitamin B, chất xơ), các loại hạt (óc chó, mè, hạt lanh) và cá béo giàu DHA (1–2 bữa/tuần hoặc dầu vi tảo DHA nếu thuần chay).\n- Hạn chế tối đa chất béo bão hòa, đồ chiên công nghiệp và đường tinh luyện.\nĐồng thời, kiểm soát tốt Vitamin B12 là điều kiện bắt buộc để bảo vệ bao myelin của dây thần kinh.",
    "caution": "Người lớn tuổi có dấu hiệu suy giảm trí nhớ tiến triển cần thăm khám bác sĩ thần kinh để tầm soát sớm và loại trừ thiếu Vitamin B12 hoặc suy giáp.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "gao-lut-den-huyen-ngoc-2kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen",
      "mat-ngu-man-tinh-nhip-sinh-hoc-tryptophan-magie-gaba-thuc-duong"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung?",
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng chất béo như thế nào?",
      "Người cao tuổi ăn thực dưỡng thế nào để không sụt cân và không mất cơ?"
    ],
    "priority": 81,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-noitiet-10",
    "topic": "Nội tiết, Tuyến giáp & Giấc ngủ",
    "question": "Nhịp sinh học ăn uống (Chrononutrition): giờ ăn tối lý tưởng theo cả Đông Y và khoa học giấc ngủ hiện đại?",
    "aliases": [
      "gio an toi ly tuong thuc duong",
      "nhịp sinh học ăn uống",
      "ăn tối trước mấy giờ tốt nhất",
      "chrononutrition thực dưỡng"
    ],
    "short_answer": "Nên hoàn tất bữa tối trước 19h (tối thiểu cách giờ đi ngủ 3 tiếng) với khẩu phần nhẹ hơn bữa trưa; điều này phù hợp cả đồng hồ sinh học insulin Tây Y lẫn nguyên lý dưỡng Tỳ Vị của Đông Y.",
    "answer": "Khoa học dinh dưỡng theo nhịp sinh học (Chrononutrition) phát hiện ra rằng độ nhạy insulin và tốc độ tiêu hóa của cơ thể đạt đỉnh vào buổi sáng – trưa và giảm mạnh vào buổi tối khi tuyến tùng bắt đầu tiết melatonin.\n- Ăn bữa tối quá muộn (sau 20h–21h) và quá thịnh soạn khiến đường huyết sau ăn tăng cao hơn tới 20–30% so với cùng một món ăn vào buổi trưa, dễ gây trào ngược dạ dày, tích mỡ nội tạng và làm giấc ngủ nông.\n- Theo Đông Y, buổi tối là lúc Dương khí thu liễm vào trong để cơ thể tự sửa chữa; bụng nhẹ nhàng giúp ngủ sâu và sáng hôm sau thức dậy tỉnh táo.\nLịch ăn lý tưởng: Ăn sáng đầy đủ trong vòng 1–2 giờ sau thức dậy, ăn trưa là bữa chính cân bằng nhất, ăn tối nhẹ nhàng trước 19h và không ăn vặt khuya.",
    "caution": "Người tiểu đường đang tiêm insulin nền buổi tối cần hỏi bác sĩ trước khi thay đổi giờ ăn tối để tránh hạ đường huyết ban đêm.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "mat-ngu-man-tinh-nhip-sinh-hoc-tryptophan-magie-gaba-thuc-duong",
      "dinh-duong-cho-tuyen-giap-suy-giap-cuong-giap-iot-rong-bien-selen"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính theo cơ chế nào?",
      "Trào ngược dạ dày thực quản ăn thực dưỡng thế nào để giảm ợ chua?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 83,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-01",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất theo y văn Tây Y?",
    "aliases": [
      "an thuc duong bi thieu chat gi",
      "thiếu vi chất khi ăn thực dưỡng",
      "nguy cơ suy dinh dưỡng thực dưỡng"
    ],
    "short_answer": "6 vi chất dễ thiếu nhất ở người ăn thực dưỡng thuần chay hoặc kiêng khem chặt là: Vitamin B12, Vitamin D, Canxi, Sắt, Kẽm và axit béo Omega-3 (EPA/DHA).",
    "answer": "Các nghiên cứu lâm sàng dài hạn trên người theo chế độ thực dưỡng (như Dagnelie và cộng sự trên Am J Clin Nutr) đã xác định rõ 6 điểm mù vi chất cần chủ động phòng ngừa:\n1. Vitamin B12: Hầu như không có dạng hoạt tính sinh học trong thực vật (kể cả rong biển hay tương miso không đủ đáng tin cậy) → bắt buộc bổ sung nếu thuần chay.\n2. Vitamin D: Ít trong thực vật → cần tắm nắng hợp lý hoặc bổ sung D3.\n3. Canxi: Cần ăn đa dạng rau họ cải ít oxalat, đậu phụ muối canxi, mè đen.\n4. Sắt & Kẽm: Sắt thực vật (non-heme) hấp thu thấp hơn thịt và bị phytate cản trở → cần ngâm ủ hạt kỹ và ăn kèm rau củ giàu Vitamin C.\n5. Omega-3 (EPA/DHA): Bổ sung cá béo 2 bữa/tuần hoặc dầu vi tảo + hạt lanh xay.\nHiểu rõ 6 vi chất này chính là điểm khác biệt cốt lõi giúp Thực Dưỡng Hiện Đại an toàn và bền vững suốt đời.",
    "caution": "Nên xét nghiệm máu kiểm tra vi chất định kỳ 6–12 tháng/lần thay vì đoán qua cảm giác chủ quan.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "xich-tieu-dau-song-1-kg",
      "gao-lut-den-huyen-ngoc-2kg"
    ],
    "article_slugs": [
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop",
      "dinh-duong-thuc-duong-giau-folate-va-dam-sach-cho-me-bau-tre-nho"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?",
      "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?"
    ],
    "priority": 95,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-02",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung, xét nghiệm định kỳ?",
    "aliases": [
      "thieu vitamin b12 khi an thuc duong",
      "rong biển miso có vitamin b12 không",
      "dấu hiệu thiếu b12",
      "bổ sung b12 cho người ăn chay thực dưỡng"
    ],
    "short_answer": "Thiếu B12 gây mệt mỏi, tê bì tay chân, giảm trí nhớ, viêm lưỡi và thiếu máu hồng cầu to; tương miso hay rong biển chủ yếu chứa chất tương tự B12 không có hoạt tính, nên người thuần chay bắt buộc phải bổ sung viên uống B12.",
    "answer": "Vitamin B12 thiết yếu cho tạo hồng cầu và bảo vệ vỏ myelin dây thần kinh. Gan dự trữ B12 đủ dùng 2–4 năm nên triệu chứng thiếu thường xuất hiện âm thầm muộn:\n- Dấu hiệu cảnh báo: Mệt mỏi kéo dài, tê rần hoặc châm chích đầu ngón tay/chân, hay quên, mất tập trung, rát lưỡi, da xanh.\n- Hiểu đúng khoa học: Các nghiên cứu phân tích sinh học xác nhận phần lớn B12 trong tảo spirulina, tương miso hay tempeh là dạng 'analog' (giả B12) không có tác dụng ở người, thậm chí cản trở hấp thu B12 thật.\n- Cách bổ sung chuẩn: Nếu ăn thực dưỡng thuần chay (hoặc ăn cá/trứng dưới 2 lần/tuần), nên bổ sung Vitamin B12 dạng Cyanocobalamin hoặc Methylcobalamin (ví dụ 25–100 mcg/ngày hoặc 1.000 mcg 2 lần/tuần theo tư vấn y tế) và xét nghiệm B12 máu mỗi năm.",
    "caution": "Thiếu B12 kéo dài có thể gây tổn thương thần kinh không hồi phục; hãy xét nghiệm ngay nếu có dấu hiệu tê bì chân tay hoặc mệt mỏi kéo dài.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "thieu-mau-thieu-sat-tay-chan-lanh-dau-lang-do-azuki-nep-cam"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?",
      "Phản ứng thải độc khi mới ăn thực dưỡng khác gì dấu hiệu thiếu chất?"
    ],
    "priority": 93,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-03",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Vấn đề Asen vô cơ trong gạo lứt: sự thật khoa học và phương pháp nấu chần (PBA) giúp giảm trên 50% asen?",
    "aliases": [
      "asen trong gao lut",
      "gạo lứt có chứa thạch tín không",
      "cách nấu gạo lứt giảm asen",
      "pba parboiled absorbed"
    ],
    "short_answer": "Gạo lứt hấp thu nhiều asen vô cơ hơn gạo trắng do asen tập trung ở lớp cám; tuy nhiên, phương pháp nấu chần sơ bỏ nước rồi hấp thụ (PBA – công bố trên Science of the Total Environment 2021) giúp loại bỏ ~54% asen vô cơ trong gạo lứt mà vẫn giữ được phần lớn vi chất.",
    "answer": "Cây lúa trồng ngập nước tự nhiên hấp thu một lượng nhỏ asen từ đất và nước, tập trung chủ yếu ở lớp vỏ cám. Để ăn gạo lứt lâu dài hoàn toàn yên tâm, khoa học khuyến nghị áp dụng phương pháp nấu PBA (Parboiled and Absorbed) do nhóm nghiên cứu Đại học Sheffield (Anh) công bố:\n1. Đun sôi 4 phần nước sạch cho mỗi 1 phần gạo lứt.\n2. Cho gạo lứt đã vo sạch vào nước sôi, đun sôi chần đúng 5 phút rồi chắt bỏ hoàn toàn phần nước luộc đầu này (nơi hòa tan lượng lớn asen vô cơ).\n3. Thêm 2 phần nước sạch mới vào nồi gạo đã chần, đậy nắp nấu chín cạn ở lửa nhỏ như bình thường.\nKết quả kiểm nghiệm ICP-MS cho thấy cách này giảm khoảng 54% asen vô cơ ở gạo lứt trong khi giữ lại gần như nguyên vẹn kẽm, magie và khoáng chất. Ngoài ra, nên luân phiên gạo lứt với yến mạch, kê, đậu hạt để đa dạng nguồn tinh bột.",
    "caution": "Trẻ nhỏ dưới 5 tuổi và phụ nữ mang thai càng nên áp dụng cách nấu PBA hoặc đa dạng hóa ngũ cốc (yến mạch, kê, gạo trắng xen kẽ gạo lứt) để giảm phơi nhiễm asen tối đa.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "gao-lut-st25-export-tui-2kg",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung",
      "gao-trang-st25-vs-gao-lut-st25-vs-gao-lut-den-ty-le-phoi-tron"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Cách ngâm, ủ nảy mầm gạo lứt và đậu để phân giải axit phytic?",
      "Phụ nữ mang thai và đang cho con bú có nên ăn thực dưỡng không?",
      "Rủi ro kim loại nặng và asen vô cơ trong một số loại rong biển?"
    ],
    "priority": 92,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-04",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Rủi ro kim loại nặng và asen vô cơ trong một số loại rong biển (như Hijiki): chọn và sơ chế sao cho an toàn?",
    "aliases": [
      "rong bien hijiki co doc khong",
      "kim loại nặng trong rong biển",
      "chọn rong biển thực dưỡng an toàn"
    ],
    "short_answer": "Cần TRÁNH rong biển Hijiki vì các cơ quan an toàn thực phẩm (FSA Anh, CFIA Canada, Bộ Y tế Nhật) cảnh báo hàm lượng asen vô cơ rất cao; ưu tiên Nori, Wakame có xuất xứ minh bạch, ngâm xả bỏ nước ngâm và chỉ ăn lượng nhỏ (2–5g khô/lần).",
    "answer": "Rong biển giàu khoáng chất vi lượng và chất xơ fucoidan, nhưng cũng dễ tích lũy i-ốt dư thừa và kim loại nặng từ môi trường biển nếu khai thác vùng ô nhiễm:\n- Rong biển Hijiki: Chứa hàm lượng asen vô cơ cao vượt trội so với các loài tảo khác; Thực Dưỡng Hiện Đại khuyến nghị loại bỏ Hijiki khỏi thực đơn hằng ngày.\n- Nori và Wakame: An toàn hơn nhiều (phần lớn asen trong tảo này ở dạng hữu cơ arsenosugar ít độc tính hơn), nhưng vẫn cần chọn sản phẩm có kiểm nghiệm vùng biển sạch, nguồn gốc rõ ràng.\n- Cách dùng an toàn: Ngâm rong biển khô 10 phút rồi đổ bỏ nước ngâm, xả sạch trước khi nấu súp; chỉ dùng 2–3 lần/tuần với lượng nhỏ như gia vị khoáng, không ăn như rau xanh với số lượng lớn mỗi ngày.",
    "caution": "Phụ nữ mang thai, trẻ nhỏ và người có bệnh tuyến giáp cần đặc biệt kiểm soát loại và lượng rong biển tiêu thụ.",
    "product_handles": [
      "canh-rong-bien-1-2-3-ngon-55g",
      "bot-nem-tao-bien-hu-350gr"
    ],
    "article_slugs": [
      "khoa-hoc-ngam-nay-mam-nau-cham-dau-hat-giam-axit-phytic-lectin-het-day-hoi",
      "tang-cuong-mien-dich-duong-ho-hap-giao-mua-beta-glucan-yen-mach-nam-dong-co"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Người bị suy giáp và cường giáp ăn rong biển cần lưu ý gì về I-ốt?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?",
      "Phụ nữ mang thai và đang cho con bú có nên ăn thực dưỡng không?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-05",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Phụ nữ mang thai và đang cho con bú có nên ăn thực dưỡng không? Nguyên tắc đảm bảo dinh dưỡng cho mẹ và bé?",
    "aliases": [
      "ba bau an thuc duong duoc khong",
      "mang thai ăn gạo lứt",
      "cho con bú ăn thực dưỡng"
    ],
    "short_answer": "Có thể áp dụng tinh thần ăn sạch, ít chế biến của Thực Dưỡng Hiện Đại nhưng TUYỆT ĐỐI không ăn kiêng khắt khe; mẹ bầu phải bổ sung đủ đạm chất lượng cao, sắt, axit folic, canxi, i-ốt vừa đủ, Vitamin B12 và DHA.",
    "answer": "Thai kỳ và giai đoạn cho con bú là lúc nhu cầu năng lượng, protein và vi chất tăng vọt để xây dựng hệ thần kinh và khung xương cho bé.\nNguyên tắc an toàn cho mẹ bầu muốn theo Thực Dưỡng Hiện Đại:\n1. Đa dạng hóa tinh bột: Xen kẽ gạo lứt mềm (nấu theo cách PBA giảm asen), gạo trắng xát dối, yến mạch, khoai lang và đậu hạt.\n2. Đủ đạm và chất béo tốt: Kết hợp đậu phụ, đậu hạt, hạt óc chó/hạnh nhân cùng trứng sạch, cá nhỏ ít thủy ngân (cá hồi, cá mòi, cá cơm) 2–3 bữa/tuần.\n3. Bổ sung vi chất bắt buộc: Dùng đầy đủ viên uống Axit Folic, Sắt, Canxi, Vitamin D3, DHA (và B12 nếu ăn chay) theo chỉ định bác sĩ sản khoa.\n4. Ăn nhạt vừa phải (tránh nhiều tương mặn, mơ muối) để phòng phù nề và tăng huyết áp thai kỳ.",
    "caution": "Chế độ ăn thực dưỡng khắc nghiệt (số 7 hoặc thuần chay thiếu B12/sắt/DHA) có thể gây thiếu máu nặng ở mẹ và ảnh hưởng phát triển thần kinh thai nhi.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "me-den-huu-co-va-tao-bien-bo-sung-canxi-magie-cho-xuong-khop"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Thực dưỡng cho phụ nữ tiểu đường thai kỳ cần những lưu ý bắt buộc nào?",
      "Trẻ nhỏ và thanh thiếu niên ăn thực dưỡng cần lưu ý cảnh báo y khoa nào?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-06",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Trẻ nhỏ và thanh thiếu niên ăn thực dưỡng: những cảnh báo y khoa để không bị suy dinh dưỡng, chậm tăng trưởng?",
    "aliases": [
      "tre em an thuc duong duoc khong",
      "bé ăn dặm gạo lứt",
      "trẻ nhỏ ăn thực dưỡng có bị còi xương"
    ],
    "short_answer": "Y văn quốc tế từng ghi nhận nhiều ca trẻ suy dinh dưỡng, thiếu B12, thiếu sắt và còi xương do cha mẹ áp dụng thực dưỡng cổ điển quá khắt khe; trẻ nhỏ cần chế độ ăn giàu năng lượng, đạm, chất béo tốt và tuyệt đối không kiêng khem cực đoan.",
    "answer": "Dạ dày của trẻ nhỏ có dung tích bé nhưng nhu cầu năng lượng, protein và chất béo trên mỗi kg cân nặng lại cao gấp nhiều lần người lớn để phát triển não bộ và chiều cao. Các nghiên cứu nhi khoa (như Dagnelie et al., Am J Clin Nutr) cho thấy chế độ ăn thực dưỡng quá nhiều chất xơ thô làm trẻ nhanh no giả trước khi nạp đủ calo, dễ dẫn đến thiếu Vitamin B12, sắt, canxi và Vitamin D.\nNếu gia đình muốn hướng trẻ theo lối sống lành mạnh của Thực Dưỡng Hiện Đại:\n- Chỉ áp dụng nguyên tắc cốt lõi: hạn chế đường tinh luyện, bánh kẹo công nghiệp, nước ngọt và đồ ăn nhanh.\n- Đảm bảo đủ đạm chất lượng cao (trứng, cá, đậu phụ, sữa/sữa hạt tăng cường canxi), chất béo lành mạnh (dầu mè, dầu ô-liu, bơ hạt) và rau củ quả tươi đa dạng.\n- Với trẻ dưới 2 tuổi: Không nên cho ăn quá nhiều cám gạo lứt thô; ưu tiên gạo xát dối mềm dễ tiêu.",
    "caution": "Luôn theo dõi biểu đồ tăng trưởng chiều cao – cân nặng của trẻ định kỳ cùng bác sĩ nhi khoa; tuyệt đối không dùng nước gạo lứt rang thay sữa mẹ hoặc sữa công thức cho trẻ dưới 1 tuổi.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "thieu-mau-thieu-sat-tay-chan-lanh-dau-lang-do-azuki-nep-cam"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay?",
      "Phụ nữ mang thai và đang cho con bú có nên ăn thực dưỡng không?"
    ],
    "priority": 91,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-07",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Người cao tuổi ăn thực dưỡng thế nào để dễ nhai nuốt, đủ đạm, không sụt cân và không mất cơ?",
    "aliases": [
      "nguoi gia an thuc duong",
      "người cao tuổi ăn gạo lứt",
      "cơm gạo lứt cho người lớn tuổi răng yếu"
    ],
    "short_answer": "Chọn gạo lứt mềm/nảy mầm nấu nhừ hoặc cháo gạo lứt đậu hạt, chia 4–5 bữa nhỏ ấm nóng, tăng đạm dễ tiêu (đậu phụ, cá hấp, trứng, bột ngũ cốc đậu hạt) và nêm nhạt vừa phải để bảo vệ cả hệ tim mạch lẫn khối cơ.",
    "answer": "Người lớn tuổi thường gặp 3 rào cản khi ăn thực dưỡng: răng yếu khó nhai gạo lứt khô, giảm tiết dịch vị/men tiêu hóa và giảm cảm giác thèm ăn dễ dẫn đến sụt cân.\nGiải pháp Thực Dưỡng Hiện Đại cho người cao tuổi:\n1. Chế biến mềm ấm: Dùng gạo lứt ST25 hoặc gạo lứt nảy mầm ngâm kỹ, nấu nhiều nước bằng nồi áp suất, hoặc xen kẽ cháo gạo lứt hầm đậu lăng/đậu xanh/hạt sen.\n2. Ưu tiên đạm mềm mỗi bữa: Đậu phụ non hấp súp miso loãng, cá thịt trắng hấp gừng, trứng hấp, sữa hạt/bột ngũ cốc nguyên cám không đường vào bữa phụ.\n3. Kiểm soát gia vị: Nêm nhạt, bổ sung thêm dầu mè/dầu ô-liu để dễ nuốt và đủ năng lượng.\n4. Chú ý bổ sung Vitamin B12 và Vitamin D (do khả năng hấp thu B12 ở dạ dày giảm dần theo tuổi tác).",
    "caution": "Nếu người cao tuổi sụt cân không chủ ý trên 5% trong 3–6 tháng, cần đi khám tổng quát để tìm nguyên nhân y khoa thay vì chỉ đổi món ăn.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "gao-lut-den-huyen-ngoc-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl",
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?",
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?"
    ],
    "priority": 87,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-08",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Người gầy yếu, thiếu máu, huyết áp thấp (thể Hư Hàn) ăn thực dưỡng bị sụt cân thêm thì phải điều chỉnh ra sao?",
    "aliases": [
      "nguoi gay an thuc duong bi sut can",
      "huyết áp thấp ăn gạo lứt",
      "thiếu máu ăn thực dưỡng tăng cân"
    ],
    "short_answer": "Sụt cân khi mới ăn thực dưỡng thường do thiếu tổng calo và đạm; cần tăng mật độ năng lượng bằng cơm gạo lứt mềm nấu cùng đậu, thêm dầu mè/bơ hạt/hạt dinh dưỡng, tăng đạm sạch, ăn thêm 2 bữa phụ và không kiêng mặn quá mức nếu huyết áp thấp.",
    "answer": "Gạo lứt và rau củ có mật độ năng lượng thấp nhưng lại nhanh no do nhiều chất xơ. Với người vốn đã gầy (BMI < 18,5), thiếu máu hoặc huyết áp thấp (thể Khí Huyết lưỡng hư theo Đông Y), nếu ăn thực dưỡng quá thanh đạm sẽ rất dễ sụt cân và chóng mặt.\nCách điều chỉnh ngay:\n1. Tăng năng lượng lành mạnh: Thêm 1–2 thìa canh dầu mè ép lạnh, dầu ô-liu, bơ mè (tahini) hoặc hạt óc chó/hạnh nhân vào bữa ăn; thêm 2 bữa phụ mỗi ngày (cháo ngũ cốc đậu đỏ, sữa hạt đặc).\n2. Tăng đạm & sắt: Kết hợp đậu đỏ, đậu đen, đậu lăng, mè đen, rau xanh đậm cùng nguồn giàu Vitamin C (giúp tăng hấp thu sắt), và cân nhắc bổ sung trứng sạch/cá nhỏ 3–4 bữa/tuần.\n3. Giữ ấm Tỳ Vị: Ăn đồ nấu chín ấm có chút gừng, súp miso vừa miệng (người huyết áp thấp không cần kiêng muối khắt khe như người tăng huyết áp).",
    "caution": "Nếu bạn bị thiếu máu thiếu sắt (ferritin thấp) hoặc huyết áp thấp kèm ngất xỉu, cần đi khám xét nghiệm công thức máu để bổ sung sắt/B12 đúng liều y khoa.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "thieu-mau-thieu-sat-tay-chan-lanh-dau-lang-do-azuki-nep-cam"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?",
      "Phản ứng thải độc khi mới ăn thực dưỡng khác gì dấu hiệu thiếu chất?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-09",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Phản ứng 'thải độc / chuyển hóa' (healing crisis) khi mới ăn thực dưỡng: cách phân biệt với dấu hiệu thiếu chất hoặc bệnh trở nặng?",
    "aliases": [
      "phan ung thai doc khi an thuc duong",
      "healing crisis thực dưỡng",
      "mới ăn gạo lứt bị mệt nổi mụn chóng mặt"
    ],
    "short_answer": "Một số triệu chứng nhẹ trong 1–2 tuần đầu (đầy hơi nhẹ, thay đổi phân, mệt nhẹ do cai cà phê/đường) là giai đoạn thích nghi tự nhiên; nhưng mệt lả kéo dài, sụt cân nhanh, rụng tóc, phù nề hay choáng váng KHÔNG phải 'thải độc' mà là cảnh báo thiếu chất hoặc bệnh tiến triển.",
    "answer": "Một quan niệm rủi ro trong thực dưỡng cực đoan là quy mọi triệu chứng bất thường thành 'phản ứng thải độc' rồi cố chịu đựng. Thực Dưỡng Hiện Đại phân định rạch ròi theo tiêu chuẩn y khoa:\n- Thích nghi bình thường (kéo dài 3–10 ngày rồi tự hết): Đầy hơi nhẹ do ruột làm quen chất xơ, đau đầu nhẹ 2–3 ngày đầu nếu vừa cắt cà phê/đường đột ngột, cảm giác thèm đồ ngọt.\n- Dấu hiệu cảnh báo nguy hiểm (KHÔNG phải thải độc): Mệt mỏi kiệt sức kéo dài trên 2 tuần, chóng mặt khi đứng dậy, rụng tóc nhiều, mất kinh nguyệt, tê bì tay chân, sụt cân liên tục khi đã gầy, sốt hoặc đau tăng dần.\nKhi gặp nhóm dấu hiệu cảnh báo, cần lập tức nới lỏng chế độ ăn (tăng năng lượng, đạm, nước) và đi khám xét nghiệm kiểm tra.",
    "caution": "Không bao giờ tự ý chịu đựng các triệu chứng bất thường kéo dài dưới danh nghĩa 'chuyển hóa thải độc'. Luôn lắng nghe cơ thể và kiểm chứng bằng chỉ số y khoa khách quan.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "che-do-an-ngu-coc-nguyen-cam-va-tra-thao-moc-ho-tro-gan-nhiem-mo",
      "lo-trinh-14-ngay-chuyen-sang-bep-thuc-duong-hien-dai-khong-soc-tieu-hoa"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?",
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-dinhduong-10",
    "topic": "An toàn Dinh dưỡng & Vi chất",
    "question": "Các xét nghiệm máu định kỳ (6–12 tháng/lần) người ăn thực dưỡng lâu dài nên làm để theo dõi sức khỏe khách quan?",
    "aliases": [
      "xet nghiem mau khi an thuc duong",
      "ăn thực dưỡng nên kiểm tra chỉ số nào",
      "theo dõi sức khỏe người ăn thực dưỡng"
    ],
    "short_answer": "Nên kiểm tra định kỳ: Công thức máu toàn phần, Ferritin (dự trữ sắt), Vitamin B12, Vitamin D (25-OH-D), Albumin/Protein toàn phần, Canxi/Điện giải đồ, Bộ mỡ máu, Đường huyết/HbA1c và chức năng Gan – Thận – Tuyến giáp (TSH).",
    "answer": "Tinh thần cốt lõi của Thực Dưỡng Hiện Đại là 'kiểm chứng bằng dữ liệu khoa học'. Thay vì chỉ dựa vào cảm nhận chủ quan, làm bộ xét nghiệm tổng quát mỗi 6–12 tháng giúp bạn thấy rõ hiệu quả thực sự và kịp thời bù đắp vi chất nếu hụt:\n1. Nhóm vi chất & dinh dưỡng: Công thức máu (CBC), Ferritin (đánh giá kho sắt), Vitamin B12, 25-OH Vitamin D, Albumin máu (đánh giá đủ đạm), Canxi và Kẽm (nếu cần).\n2. Nhóm chuyển hóa: Đường huyết đói, HbA1c, Bộ mỡ máu (Cholesterol, LDL, HDL, Triglyceride), Acid Uric.\n3. Nhóm cơ quan: Men gan (AST, ALT, GGT), chức năng thận (Creatinine, eGFR, tổng phân tích nước tiểu) và TSH (tuyến giáp, nhất là khi có ăn rong biển).",
    "caution": "Nhịn ăn 8–12 giờ (chỉ uống nước lọc) trước khi lấy máu buổi sáng để chỉ số đường huyết và mỡ máu chính xác nhất.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung?",
      "Phản ứng thải độc khi mới ăn thực dưỡng khác gì dấu hiệu thiếu chất?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-01",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Phân biệt các loại gạo lứt phổ biến (lứt đỏ, lứt huyết rồng, lứt tím than, lứt ST25, lứt trắng) và chọn loại phù hợp thể trạng?",
    "aliases": [
      "phan biet cac loai gao lut",
      "gạo lứt đỏ và gạo lứt huyết rồng khác nhau thế nào",
      "gạo lứt st25 có tốt không",
      "chọn gạo lứt theo thể trạng"
    ],
    "short_answer": "Lứt tím than và lứt đỏ thường giàu chất chống oxy hóa và GI thấp (hợp người tiểu đường, mỡ máu); lứt ST25 mềm dẻo dễ ăn (hợp người mới, người già, đau dạ dày); lứt huyết rồng ruột đỏ giàu năng lượng (hợp người gầy yếu nhưng không hợp người tiểu đường).",
    "answer": "Chọn đúng loại gạo lứt giúp bạn ăn ngon miệng và phù hợp bệnh lý hơn rất nhiều:\n- Gạo lứt tím than (lứt đen): Vỏ tím đen giàu anthocyanin chống oxy hóa mạnh, chất xơ cao, GI thấp — lựa chọn hàng đầu cho người tiểu đường, tim mạch, mỡ máu.\n- Gạo lứt đỏ thường (bẻ đôi hạt thấy lõi trắng đục): GI thấp, bùi thơm, cân bằng cho đa số mọi người.\n- Gạo lứt huyết rồng (bẻ đôi hạt thấy lõi đỏ hồng): Hạt chắc, năng lượng cao, bổ khí huyết cho người gầy yếu nhưng GI khá cao (~70–75) nên người tiểu đường cần tránh.\n- Gạo lứt ST25 / gạo lứt trắng dẻo: Mềm, thơm, ít xơ cứng hơn — lý tưởng cho người mới bắt đầu, người lớn tuổi và người dạ dày nhạy cảm.\n- Gạo lứt nảy mầm: Mềm dễ tiêu, giàu GABA tốt cho giấc ngủ và thần kinh.",
    "caution": "Luôn bảo quản gạo lứt trong hộp kín nơi khô mát (hoặc ngăn mát tủ lạnh) và dùng trong 1–2 tháng vì lớp cám giàu dầu dễ bị ôi dầu hoặc mốc.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "gao-lut-tim-than-export-1kg",
      "gao-lut-st25-export-tui-2kg",
      "gao-lut-den-huyen-ngoc-2kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet",
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?",
      "Nên chọn loại gạo lứt nào cho người tiểu đường?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?"
    ],
    "priority": 91,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-02",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Cách nấu cơm gạo lứt dẻo ngon bằng nồi áp suất, nồi cơm điện cao tần hoặc nồi đất mà không bị khô cứng?",
    "aliases": [
      "cach nau com gao lut deo ngon",
      "tỷ lệ nước nấu gạo lứt",
      "nấu gạo lứt bằng nồi áp suất",
      "nấu gạo lứt nồi cơm điện"
    ],
    "short_answer": "Ngâm gạo lứt 6–8 tiếng (xả bỏ nước ngâm), đong tỷ lệ khoảng 1 phần gạo : 1,6–2 phần nước (tùy loại gạo và nồi), thêm 1/4 thìa cà phê muối biển, nấu chín xong ủ thêm 15–20 phút trước khi xới sẽ cho hạt cơm mềm dẻo, ngọt bùi.",
    "answer": "Nhiều người bỏ cuộc với thực dưỡng chỉ vì nấu cơm gạo lứt bị sượng cứng. Bí quyết nấu cơm gạo lứt ngon chuẩn bếp Thực Dưỡng Hiện Đại:\n1. Sơ chế: Vo nhẹ 2 nước, ngâm 6–8 giờ (hoặc nấu chần PBA 5 phút để giảm asen), đổ bỏ nước ngâm.\n2. Tỷ lệ nước tham khảo: Nồi áp suất dùng 1 gạo : 1,5–1,7 nước (nấu 25–30 phút rồi để xả áp tự nhiên); Nồi cơm điện cao tần (chế độ Brown Rice) dùng 1 gạo : 1,8–2 nước; Nồi đất dùng 1 gạo : 2 nước nấu lửa nhỏ.\n3. Mẹo tăng độ dẻo ngọt: Thêm 1 nhúm nhỏ muối biển và 1 thìa cà phê dầu mè (hoặc trộn 10% nếp lứt / đậu đỏ đã ngâm) giúp hạt cơm bóng mềm, dậy mùi thơm.\n4. Ủ cơm: Sau khi nồi bật nấc chín, tuyệt đối không mở nắp ngay mà ủ thêm 15–20 phút cho hạt gạo ngậm đủ hơi nước.",
    "caution": "Người tiểu đường không nên trộn gạo nếp lứt (vì nếp có GI cao hơn gạo tẻ lứt); hãy chọn cách ngâm kỹ hoặc dùng gạo lứt nảy mầm để cơm mềm tự nhiên.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "khoa-hoc-ngam-nay-mam-nau-cham-dau-hat-giam-axit-phytic-lectin-het-day-hoi"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Cách ngâm, ủ nảy mầm gạo lứt và đậu để phân giải axit phytic?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?",
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết?"
    ],
    "priority": 90,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-03",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Tương Tamari lên men tự nhiên lâu năm khác gì nước tương công nghiệp? Cách bảo quản và liều dùng mỗi ngày?",
    "aliases": [
      "tuong tamari la gi",
      "tương tam ri khác gì nước tương thường",
      "cách dùng tương tamari lâu năm"
    ],
    "short_answer": "Tương Tamari truyền thống được ủ lên men tự nhiên 18–36 tháng từ đậu nành nguyên hạt và muối biển (không lúa mì/gluten, không chất điều vị hóa học hay 3-MCPD); nên dùng lượng nhỏ 1–2 thìa cà phê/ngày để nêm chấm và bảo quản nơi thoáng mát.",
    "answer": "Khác biệt giữa Tương Tamari truyền thống và nước tương sản xuất công nghiệp nằm ở quy trình thủy phân:\n- Nước tương công nghiệp thường thủy phân nhanh bằng axit hoặc pha trộn hương liệu, chất tạo màu caramel, chất bảo quản và có nguy cơ phát sinh 3-MCPD nếu kiểm soát kém.\n- Tương Tamari thực dưỡng lên men chậm tự nhiên nhờ nấm mốc Koji (Aspergillus oryzae) trong thùng gỗ suốt 1,5–3 năm, tạo vị ngọt umami sâu từ axit amin tự do, hoàn toàn không chứa gluten (phù hợp cả người nhạy cảm gluten).\n- Cách dùng chuẩn: Nên nêm vào cuối quá trình nấu hoặc dùng chấm trực tiếp để giữ hương thơm và hoạt chất sinh học. Liều hợp lý cho người khỏe mạnh là khoảng 1–2 thìa cà phê/ngày (tương đương ~5–10 ml), người tăng huyết áp hoặc bệnh thận cần giảm còn rất ít.",
    "caution": "Tamari có hàm lượng muối tự nhiên cao (~15–17%), không nên uống trực tiếp lượng lớn hay dùng quá mặn mỗi ngày.",
    "product_handles": [
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Tương Miso: cách nấu súp Miso chuẩn không làm chết lợi khuẩn?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-04",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Tương Miso (Hatcho, Mugimiso, Shiromiso): cách nấu súp Miso chuẩn không làm chết lợi khuẩn và enzyme?",
    "aliases": [
      "cach nau sup miso chuan",
      "phân biệt các loại tương miso",
      "nấu súp miso không chết lợi khuẩn"
    ],
    "short_answer": "Luôn nấu chín mềm rau củ và rong biển wakame trước, sau đó TẮT BẾP chờ nước nguội bớt xuống dưới 60°C rồi mới hòa tan 1 thìa cà phê tương Miso vào nồi — tuyệt đối không đun sôi lại súp Miso.",
    "answer": "Tương Miso là linh hồn của ẩm thực thực dưỡng Nhật Bản, gồm 3 dòng chính:\n- Shiromiso (Miso trắng, ủ ngắn 2–6 tháng): Vị ngọt dịu, ít mặn, nhẹ nhàng cho mùa hè hoặc người mới.\n- Mugimiso (Miso đại mạch, ủ 1–2 năm): Vị hài hòa, dễ ăn hằng ngày.\n- Hatcho Miso (100% đậu nành, ủ nén đá 2–3 năm): Màu nâu sẫm, vị đậm, giàu chất chống oxy hóa và tính ấm (Dương hơn), rất hợp mùa lạnh.\nQuy trình nấu súp Miso chuẩn bảo toàn lợi khuẩn:\n1. Nấu nước dùng dashi rau củ (hoặc nấm đông cô + vài sợi phổ tai), cho củ cải, cà rốt, bí đỏ, đậu phụ và rong biển wakame vào nấu chín.\n2. Tắt bếp, đợi 2–3 phút cho nhiệt độ hạ xuống khoảng 55–60°C.\n3. Đánh tan 1 thìa cà phê Miso với một ít nước canh ấm trong chén nhỏ rồi đổ ngược vào nồi, thêm hành lá và thưởng thức ngay.",
    "caution": "Người bệnh ung thư đang hóa trị bị hạ bạch cầu trung tính lại cần đun sôi chín hoàn toàn (kể cả miso) để đảm bảo vô khuẩn tuyệt đối; người tăng huyết áp cần pha súp thật loãng.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "canh-rong-bien-1-2-3-ngon-55g"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Tương Tamari lên men tự nhiên lâu năm khác gì nước tương công nghiệp?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-05",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Mơ muối lâu năm (Umeboshi) có tác dụng gì theo Đông – Tây Y và cách dùng hợp lý cho từng thể trạng?",
    "aliases": [
      "mo muoi lau nam co tac dung gi",
      "umeboshi thực dưỡng",
      "cách ăn mơ muối lâu năm"
    ],
    "short_answer": "Mơ muối lâu năm giàu axit citric, polyphenol (mumefural) và khoáng chất giúp kích thích tiết nước bọt/dịch tiêu hóa, giảm mệt mỏi, hỗ trợ giảm buồn nôn và kháng khuẩn nhẹ đường ruột; chỉ nên dùng 1/4–1/2 trái/lần do hàm lượng muối rất cao.",
    "answer": "Mơ muối lâu năm (Umeboshi, ủ cùng muối biển và lá tía tô đỏ ít nhất 1–3 năm) được ví như 'vị thuốc nhỏ trong gian bếp thực dưỡng':\n- Góc nhìn Tây Y: Hàm lượng axit citric cao tham gia chu trình Krebs hỗ trợ chuyển hóa năng lượng giảm mệt mỏi; hợp chất mumefural và axit hữu cơ giúp ức chế nhẹ một số vi khuẩn gây rối loạn tiêu hóa và hỗ trợ lưu thông vi tuần hoàn.\n- Góc nhìn Đông Y: Vị chua mặn đi vào kinh Can – Tỳ – Phế, giúp liễm hãn, sinh tân dịch, chỉ tả (hỗ trợ cầm tiêu chảy nhẹ) và giải cảm mệt.\n- Cách dùng hợp lý: Ngậm 1/4 trái khi mệt, đầy bụng hoặc say tàu xe; hoặc dầm 1/4–1/2 trái vào Trà Bình Minh, cháo trắng hay cơm nắm.",
    "caution": "Một trái mơ muối có thể chứa 1,5–2g muối (gần bằng 1/3–1/2 định mức muối cả ngày); người tăng huyết áp, suy thận hoặc đang loét dạ dày cấp tính cần tránh hoặc dùng rất hạn chế.",
    "product_handles": [
      "giam-tao-huu-co-bragg-473ml",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "bot-san-day-460gr"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai",
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Trà Bình Minh uống khi nào tốt nhất và ai không nên uống?",
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Người bị tiêu chảy mạn tính ăn thực dưỡng cần điều chỉnh gì?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-06",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Trà gạo lứt rang, trà Bancha (Kukicha) và trà đậu đen xanh lòng: cách pha và thời điểm uống phù hợp?",
    "aliases": [
      "cach pha tra gao lut rang",
      "trà bancha uống lúc nào",
      "trà đậu đen xanh lòng rang có tác dụng gì"
    ],
    "short_answer": "Trà Bancha uống buổi sáng/trưa giúp tỉnh táo nhẹ và chống oxy hóa; trà gạo lứt rang ấm bụng uống tốt cả ngày (đặc biệt sau bữa ăn); trà đậu đen xanh lòng rang uống buổi sáng/chiều giúp thanh mát, giàu anthocyanin — tất cả nên uống ấm và pha loãng.",
    "answer": "Ba loại trà thực dưỡng phổ biến có đặc tính riêng phù hợp từng thời điểm trong ngày:\n1. Trà Bancha / Kukicha (lá già và cành trà 3 năm): Rất ít caffeine (~1/10 so với cà phê), giàu catechin và khoáng chất; hãm 5–10g với 1 lít nước sôi 85–90°C hoặc đun nhỏ lửa 3–5 phút, uống ấm từ sáng đến đầu chiều.\n2. Trà gạo lứt rang: Hoàn toàn không caffeine, có mùi thơm dễ chịu, ấm Tỳ Vị; dùng 2–3 thìa canh gạo lứt rang đun sôi nhẹ với 1–1,5 lít nước trong 10 phút, uống ấm thay nước lọc xen kẽ (bã gạo có thể ăn kèm).\n3. Trà đậu đen xanh lòng rang: Giàu anthocyanin chống oxy hóa và tính thanh mát; rang vừa chín thơm (không cháy khét sinh acrylamide), hãm loãng uống ban ngày.\nLưu ý: Không uống trà quá đặc vào lúc bụng đói cồn cào hoặc sát giờ đi ngủ để tránh tiểu đêm.",
    "caution": "Tránh rang gạo lứt hoặc đậu đen bị cháy đen vì tinh bột cháy ở nhiệt độ quá cao có thể tạo hợp chất acrylamide không tốt cho sức khỏe; chỉ rang vàng thơm.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl",
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Đồ uống thực dưỡng tốt cho hệ tim mạch gồm những loại nào?",
      "Trà đậu đỏ rang và nước gạo lứt rang có giúp đào thải acid uric không?",
      "Uống nước trong thực dưỡng: quan niệm uống ít nước có đúng không?"
    ],
    "priority": 87,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-07",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Cách kết hợp đạm thực vật hoàn chỉnh (ngũ cốc + đậu hạt + vừng) để đủ 9 axit amin thiết yếu?",
    "aliases": [
      "dam thuc vat hoan chinh thuc duong",
      "ăn thực dưỡng có thiếu đạm không",
      "kết hợp gạo lứt và đậu đủ axit amin"
    ],
    "short_answer": "Ngũ cốc lứt giàu methionine nhưng ít lysine, còn các loại đậu lại giàu lysine nhưng ít methionine; kết hợp gạo lứt + đậu hạt + mè/hạt bí trong cùng ngày (cùng đậu phụ, tempeh, hạt diêm mạch vốn đã đủ 9 axit amin) giúp tạo nguồn đạm thực vật hoàn chỉnh.",
    "answer": "Cơ thể con người cần 9 axit amin thiết yếu mà tự thân không tổng hợp được. Nỗi lo 'đạm thực vật thiếu chất' hoàn toàn có thể giải quyết bằng nguyên tắc phối hợp bổ sung (Protein Complementation) của dinh dưỡng học hiện đại:\n- Cặp đôi kinh điển 1: Gạo lứt + Đậu đỏ / Đậu đen / Đậu lăng / Đậu gà (ngũ cốc bù methionine cho đậu, đậu bù lysine cho ngũ cốc).\n- Cặp đôi kinh điển 2: Gạo lứt + Muối mè / Hạt bí / Hạnh nhân.\n- Đạm thực vật hoàn chỉnh sẵn có: Đậu nành (đậu phụ, tempeh, natto, edamame), hạt diêm mạch (quinoa) và hạt chia đều chứa sẵn trọn vẹn 9 axit amin thiết yếu.\nBạn không bắt buộc phải ăn cả hai trong cùng 1 miếng, chỉ cần ăn đa dạng đủ các nhóm trong cùng một ngày với tổng lượng tối thiểu 0,8–1,0g đạm/kg cân nặng (1,0–1,2g ở người trên 60 tuổi).",
    "caution": "Với người lớn tuổi, người tập luyện nặng hoặc đang phục hồi bệnh, nên chủ động tính lượng đạm thực tế mỗi ngày (ví dụ 100g đậu phụ chỉ có ~8–10g đạm) để tránh ước lượng thiếu.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung",
      "lo-trinh-14-ngay-chuyen-sang-bep-thuc-duong-hien-dai-khong-soc-tieu-hoa"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?",
      "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?"
    ],
    "priority": 86,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-08",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Dầu ăn trong thực dưỡng: dùng dầu mè ép lạnh, dầu ô-liu hay dầu lạc thế nào để không bị oxy hóa khi nấu nướng?",
    "aliases": [
      "dau an nao tot cho thuc duong",
      "dầu mè ép lạnh có chiên xào được không",
      "điểm bốc khói dầu ăn thực dưỡng"
    ],
    "short_answer": "Dầu mè ép lạnh và dầu ô-liu siêu nguyên chất (Extra Virgin) giàu chất chống oxy hóa nên dùng để trộn, rưới sau khi tắt bếp hoặc áp chảo lửa vừa; tránh chiên ngập dầu ở nhiệt độ cao và tuyệt đối không dùng lại dầu đã chiên.",
    "answer": "Chất béo tốt rất cần thiết để hấp thu 4 vitamin tan trong dầu (A, D, E, K) và tổng hợp hormone. Tuy nhiên, dùng sai nhiệt độ sẽ biến dầu tốt thành chất béo oxy hóa gây viêm:\n- Dầu mè nguyên chất ép lạnh (chưa rang đậm): Chịu nhiệt trung bình (~177°C), tốt nhất nên rưới lên canh, cơm, rau hấp hoặc xào nhanh với chút nước (xào nước – water sautéing).\n- Dầu mè rang đậm: Hương thơm nồng, chỉ nên nhỏ vài giọt tạo hương khi đã tắt bếp.\n- Dầu ô-liu Extra Virgin: Giàu axit béo không bão hòa đơn (Omega-9) và polyphenol, bền nhiệt khá tốt cho xào áp chảo lửa vừa (~180–190°C) và trộn gỏi.\n- Dầu lạc (đậu phộng) ép thủ công sạch không mốc: Điểm bốc khói cao hơn (~220°C), phù hợp khi cần xào nhiệt cao hơn chút.\nNguyên tắc bếp thực dưỡng: Hạn chế món chiên rán ngập dầu, ưu tiên hấp, luộc, hầm, kho nhạt và bảo quản dầu trong chai thủy tinh tối màu nơi mát.",
    "caution": "Tránh mua dầu ép thủ công không rõ kiểm nghiệm vì dầu lạc/mè làm từ hạt ẩm mốc có thể tồn dư độc tố Aflatoxin gây hại gan.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "nhiet-do-nau-an-an-toan-duong-chat-diem-khoi-dau-an-acrylamide-ages",
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Vai trò của chất xơ hòa tan, phytosterol và dầu mè trong phòng ngừa xơ vữa động mạch?",
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng tỷ lệ Omega-6/Omega-3?",
      "Viêm gan B, C mạn tính ăn thực dưỡng cần chú ý gì về nấm mốc?"
    ],
    "priority": 82,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-09",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "Thực đơn mẫu 1 ngày chuẩn Thực Dưỡng Hiện Đại cho người bận rộn đi làm văn phòng?",
    "aliases": [
      "thuc don thuc duong 1 ngay",
      "thực đơn thực dưỡng cho người đi làm",
      "ăn thực dưỡng bận rộn văn phòng"
    ],
    "short_answer": "Nấu sẵn 1 nồi cơm gạo lứt + đậu cho 2 ngày (bảo quản mát) và chuẩn bị rau củ hấp nhanh: Sáng cháo yến mạch/bột ngũ cốc + súp miso; Trưa cơm gạo lứt đậu đỏ + đậu phụ sốt tamari + bông cải hấp + mè rang; Tối súp rau củ hầm nấm + cá hấp/tempeh + ít cơm lứt trước 19h.",
    "answer": "Thực Dưỡng Hiện Đại không đòi hỏi phải đứng bếp 3 tiếng mỗi ngày. Gợi ý thực đơn 1 ngày gọn nhẹ, cân đối đủ nhóm chất cho dân văn phòng:\n- Sáng sớm: 1 ly nước ấm (hoặc Trà Bình Minh loãng nếu tiêu hóa hàn).\n- Bữa sáng (7h00): 1 tô cháo yến mạch nguyên hạt nấu hạt chia + 1 chén súp Miso đậu phụ rong biển wakame (pha trong 5 phút) hoặc 1 ly bột ngũ cốc thực dưỡng không đường kèm 1 quả trứng luộc.\n- Bữa trưa (12h00 — mang hộp cơm từ nhà): 1 chén cơm gạo lứt nấu đậu đỏ (đã nấu sẵn), 150g đậu phụ áp chảo sốt tương Tamari gừng (hoặc cá nhỏ kho nhạt), 1 phần lớn bông cải xanh + cà rốt hấp rưới 1 thìa cà phê dầu mè, rắc 1 thìa muối mè nhạt.\n- Bữa phụ chiều (15h30 nếu đói): 1 nắm nhỏ hạt óc chó/hạnh nhân + 1 quả ổi hoặc tách trà gạo lứt rang ấm.\n- Bữa tối nhẹ (trước 19h00): Canh củ sen – nấm đông cô – cà rốt hầm, 1/2 chén cơm gạo lứt mềm và rau lá xanh luộc.",
    "caution": "Điều chỉnh lượng cơm và trái cây nếu bạn đang kiểm soát đường huyết tiểu đường hoặc giảm cân.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot",
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 88,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-thuchanh-10",
    "topic": "Thực hành Bếp & Lối sống Thực Dưỡng",
    "question": "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng để phục hồi sức khỏe bền vững là gì?",
    "aliases": [
      "loi song thuc duong hien dai",
      "5 trụ cột dưỡng sinh",
      "ăn thực dưỡng kết hợp vận động giấc ngủ"
    ],
    "short_answer": "Ăn uống chỉ chiếm khoảng 40–50% bức tranh sức khỏe; Thực Dưỡng Hiện Đại luôn đi cùng 5 trụ cột: (1) Dinh dưỡng toàn phần cân bằng, (2) Vận động đều đặn, (3) Giấc ngủ sâu đúng nhịp sinh học, (4) Hít thở – tắm nắng, và (5) Tinh thần an lạc – kết nối xã hội.",
    "answer": "Cả Y học lối sống (Lifestyle Medicine) của Tây Y lẫn Hoàng Đế Nội Kinh của Đông Y đều khẳng định: không thể chỉ sửa bữa ăn mà bỏ quên lối sống. 5 trụ cột đồng hành gồm:\n1. Ăn uống thuận tự nhiên: Toàn phần, ít chế biến, nhai kỹ, ăn đúng giờ, đủ đạm và vi chất.\n2. Vận động hằng ngày: Tối thiểu 150 phút/tuần đi bộ nhanh, đạp xe hoặc bơi kết hợp 2 buổi tập kháng lực/yoga/khí công để giữ khối cơ và tăng nhạy cảm insulin.\n3. Giấc ngủ phục hồi: Ngủ 7–8 tiếng, lên giường trước 23h, tránh ánh sáng xanh 1 giờ trước ngủ.\n4. Ánh nắng & Hít thở sâu: Tắm nắng sáng 15–20 phút tổng hợp Vitamin D và tập thở bụng sâu 5–10 phút mỗi ngày để kích hoạt dây thần kinh phế vị giảm stress.\n5. Tâm an & Kết nối lành mạnh: Sống biết ơn, giảm lo âu cực đoan về bệnh tật và duy trì mối quan hệ tích cực với gia đình, cộng đồng.",
    "caution": "Xây dựng lối sống là hành trình tích lũy từng thói quen nhỏ mỗi tuần; đừng tạo áp lực hoàn hảo khiến bản thân căng thẳng thêm.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than",
      "mat-ngu-man-tinh-nhip-sinh-hoc-tryptophan-magie-gaba-thuc-duong"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Thực dưỡng là gì và Thực Dưỡng Hiện Đại khác gì thực dưỡng cổ điển?",
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo Đông – Tây Y?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?"
    ],
    "priority": 89,
    "source": "core",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-001",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Chỉ số đường huyết (GI) và tải lượng đường huyết (GL) khác nhau thế nào khi chọn món thực dưỡng?",
    "aliases": [
      "gi va gl khac nhau the nao",
      "chỉ số đường huyết và tải lượng đường huyết",
      "cách tính gl cho người tiểu đường"
    ],
    "short_answer": "GI đo tốc độ làm tăng đường máu của 50g tinh bột trong thực phẩm, còn GL tính thêm lượng tinh bột thực tế trong một khẩu phần ăn — người tiểu đường cần ưu tiên thực phẩm vừa GI thấp vừa GL thấp.",
    "answer": "Chỉ số đường huyết (Glycemic Index – GI) chỉ phản ánh chất lượng tinh bột (thấp ≤55, trung bình 56–69, cao ≥70). Tuy nhiên, một thực phẩm có GI cao như bí đỏ hay dưa hấu nếu ăn lượng nhỏ thì tổng lượng đường đi vào máu vẫn thấp.\nVì vậy, Tây Y dùng tải lượng đường huyết (GL = GI × lượng carb thực tế trong khẩu phần / 100). Với gạo lứt (GI ~50–55), 1 chén nhỏ (~25g carb) có GL khoảng 12–14 (mức trung bình); nhưng nếu ăn 3 chén đầy, GL vượt 35 sẽ đẩy đường máu tăng vọt. Trong Thực Dưỡng Hiện Đại, kết hợp ngũ cốc nguyên cám với rau xanh và đạm sạch giúp giữ GL toàn bữa ở mức an toàn.",
    "caution": "Luôn kết hợp đọc GL với máy đo đường huyết cá nhân sau ăn 2 giờ vì đáp ứng đường huyết có thể khác nhau tùy hệ vi sinh và thể trạng mỗi người.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Thời điểm đo đường huyết tốt nhất sau khi đổi sang bữa ăn thực dưỡng là khi nào?",
      "Ăn thứ tự rau trước, đạm giữa, cơm sau giúp giảm đỉnh đường huyết thế nào?"
    ],
    "priority": 90,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-002",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Thời điểm đo đường huyết tốt nhất sau khi đổi sang bữa ăn thực dưỡng là khi nào?",
    "aliases": [
      "do duong huyet sau an bao lau",
      "kiểm tra đường huyết khi ăn gạo lứt",
      "chỉ số đường huyết mục tiêu sau ăn"
    ],
    "short_answer": "Nên đo đường huyết đói buổi sáng khi mới thức dậy và đo lại đúng 2 giờ tính từ miếng ăn đầu tiên của bữa chính; mục tiêu chung thường là đói 80–130 mg/dL và sau ăn 2 giờ dưới 180 mg/dL (tùy bác sĩ cá thể hóa).",
    "answer": "Để biết một món thực dưỡng mới (như cơm gạo lứt tím than, cháo yến mạch hay đậu đỏ bí đỏ) có hợp với cơ địa hay không, phương pháp khoa học nhất là đo cặp trước – sau ăn:\n1. Đo trước bữa ăn để có mốc nền.\n2. Đo sau ăn 2 giờ kể từ lúc bắt đầu ăn miếng đầu tiên.\nNếu chênh lệch giữa sau ăn 2 giờ và trước ăn dưới 30–40 mg/dL (1,7–2,2 mmol/L), bữa ăn đó rất thân thiện với đường huyết của bạn. Nếu tăng trên 50 mg/dL, hãy giảm lượng cơm lứt, tăng thêm rau xanh và đi bộ nhẹ 15 phút sau ăn.",
    "caution": "Mục tiêu đường huyết có thể nới lỏng hơn ở người cao tuổi hoặc người dễ bị hạ đường huyết; luôn bám sát ngưỡng mục tiêu bác sĩ nội tiết đã đặt ra cho bạn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Chỉ số đường huyết (GI) và tải lượng đường huyết (GL) khác nhau thế nào?",
      "Chỉ số HbA1c bao lâu nên xét nghiệm lại sau khi chuyển sang Thực Dưỡng Hiện Đại?",
      "Người tiểu đường tuýp 2 ăn gạo lứt có làm tăng đường huyết không?"
    ],
    "priority": 88,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-003",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Chỉ số HbA1c bao lâu nên xét nghiệm lại sau khi chuyển sang Thực Dưỡng Hiện Đại?",
    "aliases": [
      "xet nghiem hba1c bao lau mot lan",
      "hba1c giam sau bao lau an thuc duong",
      "mục tiêu hba1c tiểu đường"
    ],
    "short_answer": "Nên xét nghiệm lại HbA1c sau mỗi 3 tháng vì chỉ số này phản ánh mức đường huyết trung bình trong vòng 90–120 ngày tương ứng với vòng đời của hồng cầu.",
    "answer": "Đo đường huyết mao mạch hằng ngày chỉ cho biết bức ảnh tại một khoảnh khắc, trong khi HbA1c cho thấy toàn bộ bộ phim 3 tháng qua. Khi chuyển sang Thực Dưỡng Hiện Đại đều đặn (cắt đường, tăng chất xơ, ngủ đủ và vận động), sự cải thiện rõ rệt nhất trên HbA1c thường thấy ở mốc 3–6 tháng.\nTheo Hiệp hội Tiểu đường Hoa Kỳ (ADA), mục tiêu HbA1c chung cho đa số người lớn không mang thai là dưới 7,0% (ở giai đoạn tiền tiểu đường là kéo xuống dưới 5,7%). Lưu ý: người bị thiếu máu thiếu sắt, thiếu B12 hoặc bệnh lý huyết sắc tố có thể làm kết quả HbA1c bị sai lệch nhẹ.",
    "caution": "Không tự ý giảm hay ngưng thuốc dựa trên 1–2 lần đo đường huyết đẹp; cần kết hợp chỉ số HbA1c và đánh giá trực tiếp của bác sĩ chuyên khoa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Thời điểm đo đường huyết tốt nhất sau khi đổi sang bữa ăn thực dưỡng là khi nào?",
      "Người tiền tiểu đường và kháng insulin áp dụng thực dưỡng hiện đại thế nào?",
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?"
    ],
    "priority": 87,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-004",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
    "aliases": [
      "thu tu an giam duong huyet",
      "ăn rau trước ăn cơm sau tiểu đường",
      "mẹo hạ đường huyết sau ăn"
    ],
    "short_answer": "Ăn rau xanh giàu chất xơ trước, tiếp theo là đạm và chất béo tốt, cuối cùng mới ăn cơm gạo lứt giúp tạo lớp màng lọc chất xơ trong ruột non, làm giảm đỉnh đường huyết sau ăn từ 20% đến 35% mà không cần đổi thực đơn.",
    "answer": "Các nghiên cứu lâm sàng về trình tự bữa ăn (meal sequencing) cho thấy chất xơ hòa tan từ rau củ đi vào trước sẽ làm tăng độ nhớt của dịch tiêu hóa ở tá tràng. Đạm và chất béo tiếp theo kích thích ruột non tiết hormone GLP-1 làm chậm tốc độ rỗng dạ dày.\nNhờ đó, khi tinh bột từ cơm gạo lứt đi xuống sau cùng (sau khoảng 10–15 phút), quá trình phân giải và hấp thu glucose diễn ra êm ái hơn hẳn so với ăn cơm trước hoặc ăn trộn lẫn. Đây là kỹ thuật cực kỳ dễ áp dụng cho người tiểu đường dù đang đi ăn ngoài hay ăn tại nhà.",
    "caution": "Trình tự ăn hỗ trợ làm phẳng đường huyết sau ăn nhưng không cho phép ăn vượt tổng khẩu phần tinh bột quy định trong bữa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Đi bộ nhẹ sau ăn bao nhiêu phút là tối ưu để tiêu thụ glucose?",
      "Chỉ số đường huyết (GI) và tải lượng đường huyết (GL) khác nhau thế nào?"
    ],
    "priority": 89,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-005",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Đi bộ nhẹ sau ăn bao nhiêu phút là tối ưu để cơ xương tiêu thụ glucose không cần nhiều insulin?",
    "aliases": [
      "di bo sau an ha duong huyet",
      "vận động sau bữa ăn cho người tiểu đường",
      "đi bộ bao lâu sau khi ăn cơm gạo lứt"
    ],
    "short_answer": "Chỉ cần đi bộ chậm rãi 10–20 phút ngay sau bữa ăn chính (hoặc sau ăn 15–30 phút) giúp cơ chân hấp thu trực tiếp glucose qua kênh GLUT-4 độc lập với insulin, hạ đáng kể đỉnh đường huyết sau ăn.",
    "answer": "Cơ xương là kho tiêu thụ glucose lớn nhất trong cơ thể. Khi bạn ngồi yên hoặc nằm nghỉ ngay sau bữa ăn, toàn bộ lượng đường từ cơm gạo lứt sẽ dồn về máu buộc tụy phải tăng tiết insulin.\nNgược lại, đi bộ nhẹ nhàng ở tốc độ thư giãn 10–20 phút giúp kích hoạt thụ thể vận chuyển đường GLUT-4 trên màng tế bào cơ bắp mà không cần phụ thuộc nhiều vào insulin. Dưới góc nhìn Đông Y, 'phạn hậu bách bộ' (đi bộ chậm sau bữa ăn) cũng hỗ trợ Tỳ Vị vận hóa, tránh thực tích đầy bụng.",
    "caution": "Người lớn tuổi hoặc người tiểu đường có biến chứng thần kinh bàn chân cần mang giày thể thao êm, vừa chân để tránh trầy xước; tránh chạy bộ nặng ngay khi mới ăn no.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "lo-trinh-14-ngay-chuyen-sang-bep-thuc-duong-hien-dai-khong-soc-tieu-hoa"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
      "Tập kháng lực (tập tạ nhẹ) có giúp cải thiện kháng insulin hơn chỉ đi bộ không?",
      "Người tiền tiểu đường và kháng insulin áp dụng thực dưỡng hiện đại thế nào?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-006",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Tại sao đường huyết đói buổi sáng vẫn cao (hiện tượng bình minh) dù tối hôm trước ăn thực dưỡng rất ít?",
    "aliases": [
      "duong huyet sang som cao",
      "hiện tượng bình minh tiểu đường",
      "dawn phenomenon ăn tối ít vẫn cao đường"
    ],
    "short_answer": "Đường huyết sáng cao thường do 'hiện tượng bình minh' — từ 3h đến 7h sáng cơ thể tự tiết cortisol, adrenaline và hormone tăng trưởng ra lệnh cho gan xả đường dự trữ để chuẩn bị thức dậy, đặc biệt rõ khi bị kháng insulin ở gan.",
    "answer": "Nhiều người ăn tối rất ít cơm gạo lứt nhưng sáng đo đường huyết đói vẫn thấy 140–160 mg/dL nên rất hoang mang. Có 2 nguyên nhân sinh lý chính:\n1. Hiện tượng bình minh (Dawn phenomenon): Hormone đánh thức buổi sáng kích thích gan phân giải glycogen thành glucose trong khi insulin không đủ mạnh để hãm lại.\n2. Hiệu ứng Somogyi: Do tụt đường huyết ẩn lúc 2–3h sáng khiến cơ thể phản ứng xả đường quá đà.\nCách xử trí: Đo thử đường huyết lúc 3h sáng 1–2 đêm để phân biệt hai hiện tượng; đồng thời duy trì ăn tối nhẹ trước 19h, ngủ đủ giấc (thiếu ngủ làm tăng cortisol sáng) và đi bộ 15 phút sau bữa tối.",
    "caution": "Mang nhật ký đường huyết buổi sáng và 3h sáng tới bác sĩ nội tiết để bác sĩ điều chỉnh thời điểm hoặc liều thuốc nền buổi tối an toàn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "duong-sinh-thuan-tu-nhien-theo-4-mua-xuan-ha-thu-dong-dong-tay-y"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo cả Đông Y và khoa học giấc ngủ hiện đại?",
      "Thời điểm đo đường huyết tốt nhất sau khi đổi sang bữa ăn thực dưỡng là khi nào?",
      "Căng thẳng kéo dài (stress, tăng cortisol) làm đường huyết tăng thế nào?"
    ],
    "priority": 85,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-007",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Căng thẳng kéo dài (stress, tăng cortisol) và thiếu ngủ làm đường huyết tăng thế nào dù ăn thực dưỡng đúng?",
    "aliases": [
      "stress lam tang duong huyet",
      "mất ngủ đường huyết cao",
      "cortisol và tiểu đường thực dưỡng"
    ],
    "short_answer": "Stress và thiếu ngủ dưới 6 giờ làm tăng tiết cortisol và adrenaline, trực tiếp kích thích gan bơm thêm glucose vào máu và gây kháng insulin tạm thời ngay cả khi bạn không hề ăn thêm đồ ngọt.",
    "answer": "Cơ chế tiến hóa khiến cơ thể hiểu 'stress' là tình huống nguy hiểm cần năng lượng nhanh cho cơ bắp. Vì vậy hormone cortisol ra lệnh phân giải glycogen ở gan đẩy đường huyết tăng vọt. Thử nghiệm lâm sàng cho thấy chỉ cần ngủ 4–5 giờ mỗi đêm trong vài ngày liên tiếp đã có thể làm giảm độ nhạy insulin 20–30%.\nThực Dưỡng Hiện Đại giải quyết đồng bộ cả dinh dưỡng lẫn thần kinh: cắt caffeine chiều tối, ăn gạo lứt nảy mầm giàu GABA, bổ sung magie từ rau xanh/hạt bí, tập thở sâu 5–10 phút mỗi tối và giữ tinh thần thư thái.",
    "caution": "Nếu bạn bị ngáy to, ngưng thở khi ngủ kèm đường huyết khó kiểm soát, cần khám tầm soát hội chứng ngưng thở khi ngủ (OSA).",
    "product_handles": [
      "gao-lut-den-huyen-ngoc-2kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "stress-keo-dai-cortisol-cao-on-dinh-duong-huyet-beta-glucan-yen-mach"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính, ngủ chập chờn theo cơ chế nào?",
      "Tại sao đường huyết đói buổi sáng vẫn cao dù tối ăn thực dưỡng rất ít?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-008",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường ăn thực dưỡng có dùng được yến mạch nguyên hạt, hạt kê, diêm mạch (quinoa) thay gạo lứt không?",
    "aliases": [
      "tieu duong an yen mach duoc khong",
      "hạt kê cho người tiểu đường",
      "diêm mạch quinoa thực dưỡng tiểu đường"
    ],
    "short_answer": "Hoàn toàn được và rất khuyến khích xoay vòng: yến mạch cán dẹt/cắt thép giàu beta-glucan và diêm mạch giàu đạm có GI thấp–trung bình; riêng hạt kê khi nấu nhừ có GI cao hơn nên cần ăn lượng nhỏ kèm nhiều đậu và rau.",
    "answer": "Luân phiên ngũ cốc nguyên cám không chỉ giúp bữa ăn ngon miệng mà còn giảm nguy cơ tích lũy asen vô cơ khi ăn mỗi gạo lứt quanh năm:\n- Yến mạch cắt thép hoặc cán dẹt (tránh loại ăn liền tẩm đường): Chứa chất xơ hòa tan beta-glucan giúp tạo gel làm chậm hấp thu đường và hạ LDL-C rất tốt.\n- Diêm mạch (Quinoa): Cung cấp đủ 9 axit amin thiết yếu, nhiều chất xơ hơn gạo trắng, GI ~53.\n- Hạt kê: Giàu magie và vitamin B, nhưng nếu nấu thành cháo đặc nhuyễn thì đường huyết tăng nhanh hơn gạo lứt tím than — nên trộn kê với đậu đỏ hoặc ăn dạng cơm khô vừa phải.",
    "caution": "Tránh các loại bột yến mạch hòa tan, bánh quy yến mạch công nghiệp hoặc ngũ cốc ăn sáng có thêm đường mạch nha.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "gao-trang-st25-vs-gao-lut-st25-vs-gao-lut-den-ty-le-phoi-tron"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nên chọn loại gạo lứt nào cho người tiểu đường?",
      "Vấn đề Asen vô cơ trong gạo lứt và phương pháp nấu chần PBA?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-009",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường ăn khoai lang, khoai sọ, sắn (khoai mì) hay bắp (ngô) trong thực dưỡng thế nào cho an toàn?",
    "aliases": [
      "tieu duong an khoai lang duoc khong",
      "ăn bắp luộc có tăng đường huyết không",
      "khoai sọ thực dưỡng tiểu đường"
    ],
    "short_answer": "Khoai lang luộc, khoai sọ và bắp nếp luộc đều là nguồn tinh bột tốt giàu chất xơ hơn cơm trắng, nhưng PHẢI tính đổi ngang với cơm gạo lứt (ăn 1 củ khoai nhỏ thì bớt đi nửa chén cơm), không ăn kèm như rau.",
    "answer": "Sai lầm rất phổ biến là xem khoai, bắp như 'món ăn vặt lành mạnh' và ăn thêm ngoài khẩu phần cơm chính. Cách ăn đúng chuẩn GL:\n- Khoai lang: Nên luộc hoặc hấp nguyên vỏ (GI trung bình ~50–60), tuyệt đối tránh nướng cháy vì nhiệt khô biến đổi tinh bột thành maltose đẩy GI lên trên 80.\n- Khoai sọ / khoai mỡ: Giàu chất xơ nhầy hỗ trợ đường ruột, nhưng vẫn là tinh bột — chỉ dùng 100g chín thay khoảng 1/2 chén cơm.\n- Bắp (ngô) luộc: 1/2 trái bắp vừa tương đương khoảng 1/2 chén cơm gạo lứt.",
    "caution": "Người tiểu đường có kèm bệnh thận mạn phải kiểm soát Kali cần ngâm, luộc bỏ nước đầu đối với khoai lang và khoai tây.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Chỉ số đường huyết (GI) và tải lượng đường huyết (GL) khác nhau thế nào?",
      "Xích tiểu đậu (đậu đỏ nhỏ) và bí đỏ có thật sự tốt cho người tiểu đường?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-010",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Bún gạo lứt, phở gạo lứt, miến dong thực dưỡng: người tiểu đường ăn có tăng đường huyết nhanh hơn cơm không?",
    "aliases": [
      "tieu duong an bun gao lut duoc khong",
      "phở gạo lứt tăng đường huyết không",
      "miến dong cho người tiểu đường"
    ],
    "short_answer": "Thực phẩm dạng sợi đã xay bột (bún, phở gạo lứt) có diện tích tiếp xúc enzyme lớn hơn hạt cơm nguyên nên thường đẩy đường huyết tăng nhanh hơn cơm gạo lứt nguyên hạt; hãy ăn lượng vừa phải kèm thật nhiều rau và đạm.",
    "answer": "Cùng xuất phát từ gạo lứt, nhưng quá trình xay ướt thành bột mịn, hồ hóa rồi ép sợi đã phá vỡ một phần cấu trúc màng cám tự nhiên. Do đó, tốc độ tiêu hóa tinh bột ở bún/phở gạo lứt nhanh hơn hạt gạo lứt nấu nguyên hạt.\nCách ăn bún/phở gạo lứt an toàn cho người tiểu đường: chỉ dùng 40–50g sợi khô mỗi tô (thay vì 100g), nhúng thêm thật nhiều rau xanh (giá đỗ, cải ngọt, xà lách, rau thơm) và thêm đạm sạch (đậu phụ, nấm đông cô, trứng chần hoặc cá) để kéo giảm đỉnh đường huyết sau ăn. Riêng miến dong thực chất làm từ tinh bột củ dong nguyên chất gần như không có chất xơ và đạm nên cũng cần ăn lượng nhỏ kèm rau đạm.",
    "caution": "Đo đường huyết sau ăn 2 giờ lần đầu tiên dùng bún gạo lứt thương hiệu mới vì một số loại trên thị trường có pha thêm tinh bột gạo trắng hoặc bột sắn.",
    "product_handles": [
      "bun-gao-lut-do",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "bun-pho-mi-lut-va-mi-y-huu-co-doi-mon-thuc-duong-cho-gia-dinh",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết như thế nào?",
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 86,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-011",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Bột gạo lứt rang pha uống (bột thực dưỡng) có tốt cho người tiểu đường không?",
    "aliases": [
      "bot gao lut rang tieu duong",
      "uống bột ngũ cốc thực dưỡng tăng đường huyết không",
      "sữa gạo lứt tiểu đường"
    ],
    "short_answer": "Cần thận trọng: khi gạo lứt được rang chín và xay thật mịn rồi pha nước nóng thành sữa/bột uống lỏng, tinh bột bị hấp thu rất nhanh khiến đường huyết tăng vọt hơn nhiều so với nhai cơm nguyên hạt.",
    "answer": "Đây là bẫy đường huyết phổ biến nhất ở người mới áp dụng thực dưỡng. Thực phẩm dạng lỏng xay mịn bỏ qua bước nhai và làm tốc độ rỗng dạ dày nhanh hơn gấp đôi, đẩy GI lên mức cao.\nNếu người tiểu đường vẫn muốn dùng bột ngũ cốc vào bữa phụ sáng hoặc chiều: hãy chọn loại bột giàu đạm và chất béo tốt (tỷ lệ đậu đỏ, đậu đen, đậu gà, mè đen, óc chó cao hơn gạo lứt), KHÔNG thêm đường hay mạch nha, pha loãng vừa phải và uống kèm bữa ăn có rau hoặc hạt để làm chậm hấp thu.",
    "caution": "Tránh thay thế hoàn toàn cơm và rau củ bằng nước bột gạo lứt rang vì vừa gây dao động đường huyết vừa thiếu hụt vitamin tươi và protein.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "mat-dua-nuoc-co-dac-va-duong-mia-huu-co-giai-phap-tao-ngot-tu-nhien"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Bún gạo lứt, phở gạo lứt: người tiểu đường ăn có tăng đường huyết nhanh hơn cơm không?",
      "Trà gạo lứt rang có làm tăng đường huyết không?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-012",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Trà gạo lứt rang, trà khổ qua rừng và nước đậu đen rang có làm tăng đường huyết không?",
    "aliases": [
      "tra gao lut rang tieu duong",
      "uống trà khổ qua hạ đường huyết",
      "nước đậu đen rang cho người tiểu đường"
    ],
    "short_answer": "Trà gạo lứt rang (chỉ uống phần nước lọc bã), trà khổ qua rừng và trà đậu đen xanh lòng rang không thêm đường đều hầu như không chứa calo/đường nên an toàn để thay thế nước ngọt ở người tiểu đường.",
    "answer": "Các loại nước trà thảo mộc không đường giúp tăng lượng nước uống mỗi ngày và cung cấp polyphenol chống oxy hóa:\n- Trà gạo lứt rang: Chỉ có lượng tinh bột hòa tan cực nhỏ trong nước hãm (nếu lọc bỏ bã gạo thì hầu như không làm tăng đường máu).\n- Trà khổ qua (mướp đắng) rừng: Chứa hợp chất charantin và polypeptide-p hỗ trợ nhẹ chuyển hóa glucose, tương ứng tác dụng thanh nhiệt trong Đông Y.\n- Trà đậu đen xanh lòng rang: Giàu anthocyanin bảo vệ nội mô mạch máu nhỏ ở người tiểu đường.\nLưu ý: Uống nước ấm loãng rải đều trong ngày, không uống thay nước lọc hoàn toàn và không kỳ vọng trà làm hạ đường huyết thay thuốc.",
    "caution": "Người đang uống thuốc hạ đường huyết không nên uống nước cốt mướp đắng tươi liều cao vì có thể gây cộng hưởng hạ đường huyết quá mức hoặc khó chịu dạ dày.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "canh-duong-sinh-5-loai-rau-cu-ngu-hanh-cong-dung-va-cach-dung"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Bột gạo lứt rang pha uống có tốt cho người tiểu đường không?",
      "Đồ uống thực dưỡng tốt cho hệ tim mạch gồm những loại nào?",
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-013",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường tuýp 2 nên ăn 3 bữa chính hay chia nhỏ 5–6 bữa mỗi ngày khi theo thực dưỡng?",
    "aliases": [
      "tieu duong an may bua mot ngay",
      "chia nhỏ bữa ăn tiểu đường thực dưỡng",
      "ăn vặt cho người tiểu đường"
    ],
    "short_answer": "Đa số người tiểu đường tuýp 2 không tiêm insulin hưởng lợi từ 3 bữa chính cân bằng cách nhau 4–5 giờ (để insulin kịp hạ xuống mức nền), trừ khi đang dùng insulin/thuốc dễ tụt đường hoặc bị trào ngược dạ dày thì cần thêm bữa phụ nhỏ.",
    "answer": "Khoa học chuyển hóa hiện đại cho thấy việc ăn vặt liên tục 6 lần/ngày khiến tuyến tụy phải tiết insulin liên miên không có thời gian nghỉ, dễ làm duy trì tình trạng kháng insulin và khó giảm mỡ nội tạng.\n- Nhóm phù hợp 3 bữa chính chuẩn: Tiền tiểu đường, tiểu đường tuýp 2 mới mắc đang kiểm soát bằng ăn uống hoặc thuốc Metformin/SGLT2i.\n- Nhóm cần chia bữa phụ nhỏ: Người tiêm insulin nền/hỗn hợp, người dùng Sulfonylurea dễ hạ đường huyết xa bữa ăn, phụ nữ tiểu đường thai kỳ hoặc người cao tuổi gầy yếu. Bữa phụ nên chọn hạt không đường (óc chó, hạnh nhân, hạt bí) hoặc 1 quả ổi nhỏ.",
    "caution": "Điều chỉnh số bữa ăn cần đồng bộ với lịch uống/tiêm thuốc hạ đường huyết của bác sĩ để tránh tụt đường huyết bất ngờ.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nhịn ăn gián đoạn 16:8 kết hợp Thực Dưỡng Hiện Đại có an toàn cho người tiểu đường không?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-014",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Quế, giấm táo và nghệ trong bếp thực dưỡng có thật sự hỗ trợ cải thiện độ nhạy insulin không?",
    "aliases": [
      "giam tao ha duong huyet",
      "quế giúp giảm đường huyết tiểu đường",
      "nghệ curcumin kháng insulin"
    ],
    "short_answer": "Giấm táo pha loãng (1 thìa canh trong nước ấm hoặc trộn salad trước ăn) có bằng chứng lâm sàng rõ nhất giúp giảm 15–20% đỉnh đường huyết sau ăn; quế và nghệ chỉ mang tính hỗ trợ chống viêm nhẹ ở liều gia vị bếp.",
    "answer": "Cơ chế sinh hóa của 3 gia vị quen thuộc này trong bếp Thực Dưỡng Hiện Đại:\n- Giấm táo hữu cơ (axit acetic): Ức chế tạm thời enzyme disaccharidase ở ruột non và làm chậm rỗng dạ dày; pha loãng 1 thìa cà phê–1 thìa canh giấm táo trong ly nước lớn uống ngay trước bữa tinh bột (hoặc trộn dầu giấm với rau) giúp làm phẳng đường máu sau ăn.\n- Quế (cinnamon): Chứa polyphenol hỗ trợ nhẹ độ nhạy insulin khi rắc 1/4–1/2 thìa cà phê vào cháo yến mạch.\n- Nghệ (curcumin): Hỗ trợ giảm viêm nền mạn tính đi kèm kháng insulin.",
    "caution": "Tuyệt đối không uống giấm táo nguyên chất (gây hại men răng và loét thực quản/dạ dày); người viêm loét dạ dày cấp nên tránh uống giấm lúc đói.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "fucoidan-rong-bien-va-re-nguu-bang-ho-tro-giam-viem-man-tinh"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
      "Tác dụng và giới hạn của dầu mè, nghệ và trà bồ công anh trong chăm sóc gan mật?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-015",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường ăn thực dưỡng bị táo bón hoặc đầy hơi do tăng chất xơ đột ngột thì xử trí thế nào?",
    "aliases": [
      "tieu duong an gao lut bi tao bon",
      "đầy hơi khi ăn gạo lứt ở người tiểu đường"
    ],
    "short_answer": "Tăng lượng gạo lứt và rau xanh từ từ trong 3 tuần, uống đủ 1,5–2 lít nước ấm/ngày, thêm 1–2 thìa cà phê dầu mè/dầu ô-liu mỗi bữa và ưu tiên chất xơ hòa tan (đậu bắp, mồng tơi, hạt chia ngâm nở).",
    "answer": "Người tiểu đường thường được khuyến nghị ăn rất nhiều rau và ngũ cốc lứt. Nếu tăng đột ngột từ 10g lên 35g chất xơ/ngày mà thiếu nước hoặc thiếu chất béo tốt, ruột sẽ bị chướng hơi và phân khô cứng.\nHãy ưu tiên ngâm gạo lứt 6–8 tiếng trước nấu để hạt mềm, kết hợp cả rau nhớt hòa tan (đậu bắp, rau đay, mồng tơi) giúp làm dịu ruột và làm chậm hấp thu đường cùng lúc, đồng thời đi bộ nhẹ sau ăn để kích thích nhu động ruột.",
    "caution": "Người tiểu đường lâu năm có thể bị liệt dạ dày nhẹ do biến chứng thần kinh tự chủ; nếu thường xuyên đầy bụng buồn nôn sau ăn ít, hãy báo bác sĩ tiêu hóa.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "canh-rong-bien-1-2-3-ngon-55g",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người bị táo bón mạn tính áp dụng thực dưỡng sao cho đi tiêu đều đặn?",
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?",
      "Cách ngâm, ủ nảy mầm gạo lứt và đậu để phân giải axit phytic?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-016",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Các loại hạt dinh dưỡng (óc chó, hạnh nhân, hạt bí, mắc ca): người tiểu đường ăn bao nhiêu mỗi ngày là chuẩn?",
    "aliases": [
      "tieu duong an hat gi tot",
      "óc chó hạnh nhân cho người tiểu đường",
      "ăn nhiều hạt có tăng đường huyết không"
    ],
    "short_answer": "Một nắm tay nhỏ (~25–30g hạt rang mộc không muối không đường/ngày) cung cấp chất béo tốt, magie, chất xơ và rất ít carb, giúp ổn định đường huyết và bảo vệ tim mạch ở người tiểu đường mà không gây thừa calo.",
    "answer": "Các loại hạt sống hoặc rang mộc (óc chó, hạnh nhân, hạt bí, hạt điều lượng vừa, mắc ca, mè) là bữa phụ lý tưởng nhất cho người tiểu đường. Chúng chứa chỉ số GI gần như dưới 20, giàu magie (khoáng chất tham gia trực tiếp hoạt động insulin) và vitamin E chống oxy hóa thành mạch.\nTuy nhiên, vì hạt rất giàu năng lượng (~160–200 kcal mỗi 30g), ăn quá nhiều (như cả lon hạt mỗi tối) vẫn sẽ gây tăng cân và khó giảm kháng insulin. Hãy chia sẵn từng túi nhỏ 25–30g dùng vào bữa phụ chiều hoặc rắc lên rau hấp.",
    "caution": "Chọn hạt nguyên bản không tẩm đường, mật ong, bơ mặn hay chiên dầu công nghiệp; bảo quản kín tránh ẩm mốc sinh aflatoxin.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "mat-dua-nuoc-co-dac-va-duong-mia-huu-co-giai-phap-tao-ngot-tu-nhien"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Trái cây và đồ ngọt tự nhiên: người tiểu đường ăn thực dưỡng dùng sao cho an toàn?",
      "Người tiểu đường tuýp 2 nên ăn 3 bữa chính hay chia nhỏ 5–6 bữa?",
      "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt và dầu thế nào?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-017",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Sữa hạt (sữa đậu nành, sữa hạnh nhân, sữa óc chó, sữa gạo lứt): người tiểu đường nên chọn loại nào?",
    "aliases": [
      "sua hat cho nguoi tieu duong",
      "tiểu đường uống sữa gạo lứt được không",
      "sữa đậu nành không đường tiểu đường"
    ],
    "short_answer": "Ưu tiên sữa đậu nành, sữa hạnh nhân hoặc sữa óc chó nguyên chất không đường (rất ít tinh bột); cần TRÁNH sữa gạo lứt, sữa yến mạch công nghiệp hoặc sữa ngô vì giàu tinh bột lỏng dễ đẩy đường huyết tăng vọt.",
    "answer": "Không phải loại sữa hạt nào cũng thân thiện với đường huyết:\n- Nhóm an toàn (GL rất thấp): Sữa đậu nành nguyên chất không đường (giàu đạm thực vật ~7–8g/ly), sữa hạnh nhân không đường, sữa óc chó, sữa mè đen không đường.\n- Nhóm cần tránh hoặc hạn chế tối đa: Sữa gạo lứt, sữa hạt sen lọc bỏ bã, sữa bắp (ngô), sữa yến mạch đóng hộp — bản chất là tinh bột lỏng đã thủy phân một phần, hấp thu rất nhanh.\nKhi mua sữa hạt đóng hộp, luôn đọc nhãn dinh dưỡng xem mục 'Total Sugars / Added Sugars' bằng 0g.",
    "caution": "Sữa hạt không thay thế hoàn toàn nước lọc hoặc đạm từ bữa ăn chính; mỗi ngày nên dùng tối đa 1 ly (200–250 ml).",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "mat-dua-nuoc-co-dac-va-duong-mia-huu-co-giai-phap-tao-ngot-tu-nhien"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Bột gạo lứt rang pha uống có tốt cho người tiểu đường không?",
      "Các loại hạt dinh dưỡng: người tiểu đường ăn bao nhiêu mỗi ngày là chuẩn?",
      "Người tiểu đường ăn thực dưỡng kiêng sữa bò có thiếu Canxi không?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-018",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường tuýp 2 lâu năm bị sụt cân nhưng vẫn muốn ăn thực dưỡng thì điều chỉnh thực đơn ra sao?",
    "aliases": [
      "tieu duong bi sut can an thuc duong",
      "người tiểu đường gầy ăn gạo lứt thế nào",
      "tăng cân an toàn cho người tiểu đường"
    ],
    "short_answer": "Không cắt thêm cơm gạo lứt quá ít; hãy giữ 1 chén cơm lứt nhỏ mỗi bữa nhưng tăng mạnh mật độ calo từ chất béo tốt (dầu ô-liu/dầu mè, bơ quả, óc chó, hạnh nhân) và đạm sạch (đậu phụ, đậu hạt, trứng, cá béo) để tăng cân mà đường huyết không vọt.",
    "answer": "Người tiểu đường gầy sụt cân có thể do 2 nguyên nhân: (1) đường huyết còn quá cao chưa được kiểm soát nên glucose thoát qua nước tiểu, hoặc (2) kiêng khem quá khắt khe gây thiếu calo và teo cơ.\nChiến lược Thực Dưỡng Hiện Đại cho người tiểu đường gầy: bổ sung 1–2 thìa canh dầu ô-liu/dầu mè ép lạnh mỗi bữa, ăn thêm 1/4–1/2 quả bơ sáp, 1 nắm hạt óc chó/mắc ca giữa buổi, và đảm bảo mỗi bữa chính đều có đủ 20–25g đạm dễ tiêu.",
    "caution": "Sụt cân nhanh không chủ ý ở người tiểu đường cần khám bác sĩ để kiểm tra chỉ số HbA1c, chức năng tuyến giáp, tụy và nguy cơ thiếu insulin.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người gầy yếu, thiếu máu, huyết áp thấp ăn thực dưỡng bị sụt cân phải điều chỉnh ra sao?",
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-019",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Làm sao để biết mình có thể 'thuyên giảm tiểu đường tuýp 2' (remission) khi duy trì lối sống thực dưỡng?",
    "aliases": [
      "thuyen giam tieu duong tuyp 2",
      "tiểu đường tuýp 2 có đảo ngược được không",
      "hba1c dưới 6.5 không dùng thuốc"
    ],
    "short_answer": "Theo định nghĩa quốc tế (ADA/EASD), thuyên giảm tiểu đường tuýp 2 là khi HbA1c duy trì dưới 6,5% ít nhất 3 tháng liên tiếp mà không cần dùng thuốc hạ đường huyết — thường đạt được nhờ giảm 10–15% cân nặng thừa sớm và duy trì lối sống lành mạnh.",
    "answer": "Y học hiện đại dùng từ 'thuyên giảm' (remission) thay vì 'loại bỏ vĩnh viễn', vì nếu quay lại ăn nhiều đường, ít vận động và tăng cân, đường huyết sẽ tăng trở lại.\nNghiên cứu lâm sàng DiRECT cho thấy người mới chẩn đoán tiểu đường tuýp 2 (trong vòng 6 năm đầu) nếu giảm mỡ nội tạng vùng gan và tụy lành mạnh (kết hợp dinh dưỡng Thực Dưỡng Hiện Đại ít đường, giàu chất xơ, ngủ đủ và vận động) có tỷ lệ thuyên giảm rất cao. Toàn bộ quá trình giảm thuốc bắt buộc phải do bác sĩ theo dõi.",
    "caution": "Ngay cả khi đã đạt trạng thái thuyên giảm, vẫn phải tái khám kiểm tra HbA1c, mắt, thận và tim mạch định kỳ 6–12 tháng/lần.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?",
      "Chỉ số HbA1c bao lâu nên xét nghiệm lại sau khi chuyển sang Thực Dưỡng Hiện Đại?",
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng thế nào?"
    ],
    "priority": 86,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-020",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Uống rượu bia trong các buổi tiệc ảnh hưởng thế nào đến đường huyết người tiểu đường ăn thực dưỡng?",
    "aliases": [
      "tieu duong uong ruou bia duoc khong",
      "rượu bia gây hạ đường huyết",
      "tiệc tùng cho người tiểu đường thực dưỡng"
    ],
    "short_answer": "Bia chứa nhiều carb làm tăng đường huyết nhanh, còn rượu mạnh uống lúc đói lại ức chế gan sản xuất glucose gây nguy cơ hạ đường huyết muộn ban đêm (đặc biệt nguy hiểm nếu đang dùng insulin/sulfonylurea).",
    "answer": "Gan luôn ưu tiên giải độc cồn trước mọi nhiệm vụ khác. Khi gan bận xử lý rượu, nó ngừng giải phóng đường dự trữ vào máu, dẫn đến tụt đường huyết âm thầm sau 6–12 giờ (dễ bị nhầm với say ngủ).\nNếu tham dự tiệc xã giao, người tiểu đường nên ăn đủ chất xơ và đạm trước, tránh bia/cocktail ngọt/rượu vang ngọt và hạn chế tối đa đồ uống có cồn (không quá 1 đơn vị cồn ở nữ, 2 ở nam khi bác sĩ cho phép). Tốt nhất nên thay bằng trà gạo lứt rang hoặc nước lọc chanh ấm.",
    "caution": "Người có kèm bệnh gan nhiễm mỡ, tăng triglyceride nặng, viêm tụy hoặc bệnh thần kinh ngoại biên cần kiêng tuyệt đối rượu bia.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Người gan nhiễm mỡ không do rượu ăn thực dưỡng hiện đại có cải thiện không?",
      "Ăn gạo lứt, đậu hạt có ảnh hưởng đến chỉ số Triglyceride tăng cao không?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-021",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường tuýp 1 có áp dụng Thực Dưỡng Hiện Đại được không?",
    "aliases": [
      "tieu duong tuyp 1 an thuc duong",
      "tiểu đường phụ thuộc insulin ăn gạo lứt",
      "đếm carb tiểu đường tuýp 1"
    ],
    "short_answer": "Có thể áp dụng nguyên tắc ăn thực phẩm toàn phần, ít chế biến của Thực Dưỡng Hiện Đại để đường huyết ít dao động, nhưng BẮT BUỘC phải tiêm insulin suốt đời và học kỹ kỹ thuật đếm carbohydrate (carb counting).",
    "answer": "Tiểu đường tuýp 1 là bệnh tự miễn phá hủy tế bào beta tụy làm cơ thể ngừng sản xuất insulin hoàn toàn. Do đó, không một chế độ ăn nào (kể cả thực dưỡng) có thể thay thế được insulin ngoại sinh.\nLợi ích thực tế khi áp dụng Thực Dưỡng Hiện Đại cho người tuýp 1: tinh bột phức từ gạo lứt, đậu hạt và rau xanh giúp tốc độ hấp thu glucose đều đặn hơn, khớp nhịp với tác dụng của insulin bữa ăn, nhờ đó giảm mạnh tình trạng đường huyết lúc vọt cao lúc tụt sâu.",
    "caution": "Tuyệt đối không giảm hoặc bỏ mũi insulin nền khi ăn ít carb vì có nguy cơ nhiễm toan ceton (DKA) đe dọa tính mạng.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 85,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-022",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường có biến chứng thận giai đoạn sớm (albumin niệu vi thể) điều chỉnh thực dưỡng thế nào?",
    "aliases": [
      "bien chung than tieu duong an thuc duong",
      "albumin niệu tiểu đường ăn gạo lứt",
      "đạm cho người tiểu đường suy thận"
    ],
    "short_answer": "Cần kiểm soát đồng thời cả đường huyết, huyết áp và lượng muối dưới 5g/ngày (giảm tối đa tương tamari/miso/mơ muối), giữ lượng đạm vừa phải (~0,8g/kg/ngày) ưu tiên đạm thực vật dễ tiêu và hạn chế phụ gia thực phẩm.",
    "answer": "Biến chứng thận do tiểu đường thường khởi phát âm thầm bằng việc xuất hiện lượng nhỏ protein (microalbumin) trong nước tiểu. Các hướng dẫn thận học (KDIGO) khuyến nghị: giữ huyết áp dưới 130/80 mmHg, ăn nhạt để giảm áp lực lọc cầu thận, và ưu tiên một tỷ lệ lớn đạm thực vật (đậu hạt, đậu phụ) vì chúng giúp giảm gánh nặng tăng lọc cầu thận hơn thịt đỏ.\nNếu xét nghiệm chức năng thận (eGFR) và Kali/Phốt-pho máu còn bình thường, bạn vẫn ăn được cơm gạo lứt pha gạo trắng; khi eGFR giảm dưới 45 cần điều chỉnh sâu theo bác sĩ thận học.",
    "caution": "Tái kiểm tra tỷ số ACR (Albumin/Creatinine nước tiểu) và eGFR mỗi 6 tháng để điều chỉnh kịp thời khẩu phần muối, đạm và kali.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "dinh-duong-bao-ve-chuc-nang-than-giai-doan-som-va-phong-ngua-soi-than"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người bệnh thận mạn (CKD giai đoạn 3–5) ăn gạo lứt, đậu và rong biển có nguy hiểm không?",
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Người đang lọc máu (chạy thận nhân tạo) có nên áp dụng thực dưỡng không?"
    ],
    "priority": 88,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-023",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Biến chứng thần kinh ngoại biên (tê bì chân tay) ở người tiểu đường: dinh dưỡng thực dưỡng và lưu ý Vitamin B12?",
    "aliases": [
      "te bi chan tay tieu duong",
      "biến chứng thần kinh tiểu đường ăn gì",
      "thuốc metformin gây thiếu b12"
    ],
    "short_answer": "Người tiểu đường dùng thuốc Metformin lâu năm rất dễ bị giảm hấp thu Vitamin B12 gây nặng thêm triệu chứng tê bì chân tay; hãy bổ sung thực phẩm giàu B1, B6, B12, ALA (từ rau xanh, gạo lứt) và xét nghiệm B12 máu hằng năm.",
    "answer": "Tê bì, châm chích kiểu 'mang găng đi tất' ở bàn chân bàn tay là biến chứng phổ biến của tiểu đường do đường máu cao kéo dài làm tổn thương vi mạch nuôi dây thần kinh. Đặc biệt, Hiệp hội Tiểu đường Hoa Kỳ (ADA) cảnh báo thuốc Metformin sử dụng lâu năm làm giảm hấp thu Vitamin B12 tại hồi tràng.\nNếu bạn vừa uống Metformin vừa ăn thực dưỡng ít thịt cá, nguy cơ thiếu B12 càng tăng gấp đôi. Hãy giữ ổn định HbA1c, bổ sung Vitamin nhóm B từ cám gạo lứt, đậu hạt, rau lá xanh đậm và xét nghiệm B12 định kỳ để bù bằng viên uống khi cần.",
    "caution": "Tê bì kéo dài làm giảm cảm giác đau ở bàn chân — cần kiểm tra bàn chân mỗi tối để phát hiện sớm vết xước hoặc phồng rộp.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "thieu-mau-thieu-sat-tay-chan-lanh-dau-lang-do-azuki-nep-cam"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung?",
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?"
    ],
    "priority": 87,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-024",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Bảo vệ võng mạc mắt cho người tiểu đường bằng nhóm thực phẩm thực dưỡng giàu lutein, zeaxanthin và anthocyanin?",
    "aliases": [
      "bien chung mat tieu duong an gi",
      "bảo vệ võng mạc bằng thực dưỡng",
      "lutein anthocyanin gạo lứt tím than"
    ],
    "short_answer": "Kết hợp kiểm soát chặt đường huyết/huyết áp với rau lá xanh đậm (cải xoăn, bông cải, cải ngọt giàu lutein/zeaxanthin), cà rốt, bí đỏ (beta-carotene) và gạo lứt tím than (anthocyanin) giúp bảo vệ vi mạch võng mạc.",
    "answer": "Bệnh võng mạc tiểu đường xảy ra khi đường máu cao làm yếu thành mao mạch đáy mắt gây rò rỉ hoặc tăng sinh mạch máu bất thường. Ngoài việc duy trì HbA1c và huyết áp mục tiêu, Thực Dưỡng Hiện Đại cung cấp hệ chất chống oxy hóa chọn lọc cho điểm vàng: lutein và zeaxanthin (lọc ánh sáng xanh có hại ở mắt, tan trong chất béo nên hãy rưới thêm 1 thìa cà phê dầu ô-liu/dầu mè khi ăn rau hấp), cùng anthocyanin từ vỏ gạo lứt tím than và đậu đen xanh lòng.",
    "caution": "Cần khám đáy mắt định kỳ mỗi năm một lần tại bác sĩ nhãn khoa; ăn uống tốt không thay thế việc tầm soát và điều trị laser/tiêm nội nhãn khi có chỉ định.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "bao-ve-mat-tri-nao-hoc-sinh-nguoi-dung-man-hinh-anthocyanin-lutein",
      "gao-trang-st25-vs-gao-lut-st25-vs-gao-lut-den-ty-le-phoi-tron"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Chỉ số HbA1c bao lâu nên xét nghiệm lại sau khi chuyển sang Thực Dưỡng Hiện Đại?",
      "Vai trò của chất xơ hòa tan, phytosterol và dầu mè trong phòng ngừa xơ vữa động mạch?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-025",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Chế độ ăn thực dưỡng cho người tiểu đường đang bị loét bàn chân chậm lành cần ưu tiên nhóm chất nào?",
    "aliases": [
      "loet ban chan tieu duong an gi",
      "vết thương tiểu đường lâu lành ăn thực dưỡng",
      "đạm kẽm vitamin c liền sẹo"
    ],
    "short_answer": "Cần TĂNG cường đạm sạch (1,2–1,5g/kg/ngày), Kẽm (hạt bí, mè, đậu hạt), Vitamin C (rau củ tươi) và giữ đường huyết thật ổn định — tuyệt đối không kiêng đạm hay ăn gạo lứt muối mè khi vết thương đang hở.",
    "answer": "Tái tạo mô hạt và đóng lành vết loét bàn chân đòi hỏi lượng nguyên liệu xây dựng rất lớn: collagen (cần protein + Vitamin C), tăng sinh tế bào (cần kẽm và sắt) và kiểm soát nhiễm trùng (cần đường máu ổn định vì đường máu cao nuôi vi khuẩn phát triển).\nThực đơn Thực Dưỡng Hiện Đại ưu tiên đậu phụ, đậu lăng, cá trắng/trứng sạch (nếu không thuần chay), rau củ hấp giàu Vitamin C, hạt bí rang và súp rau củ ấm.",
    "caution": "Vết loét bàn chân tiểu đường có nguy cơ nhiễm trùng hoại tử cao; phải được bác sĩ chuyên khoa chăm sóc vết thương xử lý, tuyệt đối không tự ý đắp lá thuốc hay bột gạo lứt lên vết loét.",
    "product_handles": [
      "xich-tieu-dau-song-1-kg",
      "me-den-huu-co-c-lavie-vn-200g",
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?",
      "Biến chứng thần kinh ngoại biên ở người tiểu đường và lưu ý Vitamin B12?",
      "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-026",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường thai kỳ bị đói cồn cào vào buổi tối trước khi ngủ thì nên ăn bữa phụ thực dưỡng gì?",
    "aliases": [
      "tieu duong thai ky doi ban dem",
      "bữa phụ tối cho mẹ bầu tiểu đường",
      "ăn gì trước khi ngủ đường huyết sáng ổn"
    ],
    "short_answer": "Một bữa phụ nhỏ gồm chất đạm/béo tốt kết hợp ít tinh bột phức (như 1 nắm nhỏ hạt hạnh nhân/óc chó + 1/2 ly sữa đậu nành không đường, hoặc 1 quả trứng luộc + vài lát dưa leo) giúp no lâu và ổn định đường huyết đói sáng hôm sau.",
    "answer": "Khoảng cách nhịn ăn quá dài qua đêm (>10 giờ) dễ khiến mẹ bầu tiểu đường thai kỳ bị đói cồn cào, sinh thể ceton bất lợi cho thai nhi hoặc gây hiện tượng bình minh làm đường huyết sáng tăng cao.\nMột bữa phụ nhẹ trước ngủ 1 giờ (~150 kcal) cung cấp đạm và chất béo tốt giúp giữ đường máu êm suốt đêm mà không đẩy đường sau ăn sáng tăng vọt.",
    "caution": "Tránh ăn cháo ngọt, sữa đặc, bánh quy hoặc trái cây ngọt vào sát giờ đi ngủ; luôn trao đổi thực đơn với bác sĩ sản khoa.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g",
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "dinh-duong-thuc-duong-cho-me-bau-3-tam-ca-nguyet-tieu-duong-thai-ky-gdm"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Thực dưỡng cho phụ nữ tiểu đường thai kỳ cần những lưu ý bắt buộc nào?",
      "Phụ nữ mang thai và đang cho con bú có nên ăn thực dưỡng không?",
      "Tại sao đường huyết đói buổi sáng vẫn cao dù tối ăn thực dưỡng rất ít?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-027",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Sau khi sinh con, mẹ từng bị tiểu đường thai kỳ nên ăn thực dưỡng thế nào để phòng ngừa tiểu đường tuýp 2?",
    "aliases": [
      "sau sinh tieu duong thai ky an gi",
      "phòng tiểu đường tuýp 2 sau thai kỳ",
      "cho con bú ăn gạo lứt"
    ],
    "short_answer": "Phụ nữ từng bị tiểu đường thai kỳ có nguy cơ cao mắc tiểu đường tuýp 2 sau 5–10 năm; duy trì Thực Dưỡng Hiện Đại đủ đạm/calo cho việc cho con bú (cắt đường lỏng, ưu tiên ngũ cốc lứt, rau xanh) và nuôi con bằng sữa mẹ giúp giảm mạnh nguy cơ này.",
    "answer": "Giai đoạn cho con bú tiêu hao thêm khoảng 400–500 kcal/ngày và giúp cải thiện độ nhạy insulin tự nhiên của người mẹ. Vì vậy không nên ăn kiêng khắt khe giảm cân cấp tốc mà tập trung vào chất lượng thực phẩm: cơm gạo lứt mềm nấu đậu, canh rau củ nấm, đạm sạch (cá, trứng, đậu phụ), hạt óc chó/mè đen, hạn chế trà sữa/đồ ngọt lợi sữa nhiều đường như móng giò hầm quá béo hay sữa đặc.",
    "caution": "Bắt buộc làm lại nghiệm pháp dung nạp glucose đường uống (75g) ở mốc 6–12 tuần sau sinh để kiểm tra đường huyết đã trở về bình thường hay chưa.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dinh-duong-thuc-duong-giau-folate-va-dam-sach-cho-me-bau-tre-nho"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiền tiểu đường và kháng insulin áp dụng thực dưỡng hiện đại thế nào?",
      "Thực dưỡng cho phụ nữ tiểu đường thai kỳ cần những lưu ý bắt buộc nào?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-028",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường ăn thực dưỡng có nên dùng chất tạo ngọt không calo (như cỏ ngọt Stevia, La Hán Quả, Erythritol)?",
    "aliases": [
      "duong an kieng cho nguoi tieu duong",
      "cỏ ngọt stevia thực dưỡng",
      "la hán quả tiểu đường",
      "erythritol an toàn không"
    ],
    "short_answer": "Cỏ ngọt Stevia và chiết xuất La Hán Quả nguyên chất hầu như không làm tăng đường huyết hay insulin, dùng được lượng nhỏ trong giai đoạn cai ngọt; mục tiêu lâu dài của Thực Dưỡng Hiện Đại vẫn là làm quen lại với vị ngọt thanh tự nhiên từ ngũ cốc và rau củ.",
    "answer": "Nếu mới cắt đường trắng và còn rất thèm ngọt, dùng một lượng nhỏ lá cỏ ngọt Stevia hoặc quả La Hán Quả nấu nước giúp giảm bớt áp lực tâm lý mà không gây đỉnh đường huyết. Tuy nhiên, nếu lạm dụng vị ngọt đậm (dù 0 calo), vị giác vẫn tiếp tục bị kích thích đòi hỏi đồ ngọt.\nVới đường rượu như Erythritol hay Xylitol: một số người ăn nhiều dễ bị đầy hơi, tiêu chảy nhẹ, và một số nghiên cứu quan sát gần đây khuyến cáo không lạm dụng erythritol liều cao ở người có bệnh tim mạch.",
    "caution": "Tránh sản phẩm 'cỏ ngọt' hoặc 'la hán quả' đóng gói sẵn nhưng bảng thành phần độn thêm maltodextrin hoặc dextrose (hai chất có GI rất cao).",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "mat-dua-nuoc-co-dac-va-duong-mia-huu-co-giai-phap-tao-ngot-tu-nhien"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Trái cây và đồ ngọt tự nhiên (mạch nha, đường thốt nốt): người tiểu đường dùng sao cho an toàn?",
      "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm?",
      "Trà gạo lứt rang, trà khổ qua rừng và nước đậu đen rang có làm tăng đường huyết không?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-029",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường cao tuổi (trên 70 tuổi) ăn thực dưỡng nên nới lỏng khẩu phần như thế nào để tránh hạ đường huyết?",
    "aliases": [
      "nguoi gia tieu duong an thuc duong",
      "trên 70 tuổi tiểu đường ăn gạo lứt",
      "hạ đường huyết ở người già"
    ],
    "short_answer": "Ở người trên 70 tuổi, nguy cơ té ngã và tổn thương não do hạ đường huyết nguy hiểm hơn đường huyết hơi cao nhẹ; do đó hãy chọn gạo lứt mềm/lứt pha trắng, đủ đạm dễ tiêu, không ép kiêng khem cực đoan và giữ bữa ăn đúng giờ.",
    "answer": "Các hướng dẫn lão khoa (ADA Older Adults) khuyến nghị cá thể hóa mục tiêu HbA1c nới lỏng hơn (khoảng 7,5%–8,0% nếu có nhiều bệnh nền). Khi nấu ăn theo Thực Dưỡng Hiện Đại cho ông bà tiểu đường: ưu tiên cơm mềm hoặc cháo gạo lứt đậu hạt giàu đạm (đậu phụ non, cá hấp, trứng), chia bữa đều đặn, không để bụng đói quá lâu và uống đủ nước ấm (người già thường mất cảm giác khát).",
    "caution": "Tránh để người cao tuổi tự ý bỏ thuốc hoặc giảm cơm đột ngột khi không có người thân theo dõi đường huyết mao mạch.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người cao tuổi ăn thực dưỡng thế nào để dễ nhai nuốt, đủ đạm, không sụt cân?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-030",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Rối loạn tiêu hóa (đầy bụng, chậm tiêu) do biến chứng thần kinh dạ dày tiểu đường (gastroparesis) ăn gạo lứt sao?",
    "aliases": [
      "day bung tieu duong lau nam",
      "liệt dạ dày tiểu đường ăn thực dưỡng",
      "gastroparesis ăn gạo lứt"
    ],
    "short_answer": "Khi dạ dày rỗng chậm do biến chứng thần kinh tiểu đường, chất xơ thô trong gạo lứt nguyên cám có thể làm ứ trệ thức ăn nặng hơn; cần chuyển sang thực phẩm nấu nhừ mềm, ít chất xơ không hòa tan (kem gạo lứt, súp xay, đậu phụ non) và chia 5–6 bữa nhỏ.",
    "answer": "Người tiểu đường lâu năm đôi khi gặp tình trạng ăn rất ít đã no ứ, buồn nôn, ợ thức ăn cũ sau 3–4 giờ — đó là dấu hiệu liệt dạ dày (gastroparesis). Lúc này nguyên tắc nhiều chất xơ thô thông thường cần được đảo ngược tạm thời: giảm vỏ cám cứng, ưu tiên tinh bột nấu mềm hoặc pha gạo trắng, rau củ gọt vỏ nấu nhừ, chất béo rất ít (chất béo làm chậm rỗng dạ dày) và uống nước ấm từng ngụm.",
    "caution": "Cần nội soi và đánh giá chuyên khoa tiêu hóa để loại trừ hẹp môn vị và điều chỉnh thuốc kích thích nhu động dạ dày cùng bác sĩ.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-san-day-460gr"
    ],
    "article_slugs": [
      "bot-san-day-va-chao-gao-lut-lam-diu-da-day-trao-nguoc"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người đau dạ dày, viêm loét hang vị ăn cơm gạo lứt cứng có làm tổn thương niêm mạc không?",
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
      "Người tiểu đường ăn thực dưỡng bị táo bón hoặc đầy hơi xử trí thế nào?"
    ],
    "priority": 77,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-031",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường có kèm tăng huyết áp và mỡ máu (bộ ba chuyển hóa) nên ưu tiên quy tắc ăn thực dưỡng nào trước?",
    "aliases": [
      "tieu duong kem huyet ap mo mau",
      "bộ ba bệnh chuyển hóa ăn thực dưỡng",
      "thực đơn cho người tiểu đường huyết áp cao"
    ],
    "short_answer": "Thực hiện cùng lúc 3 nguyên tắc vàng: (1) Giảm tinh bột tinh chế và giữ cơm gạo lứt 1/4 đĩa ăn, (2) Ăn nhạt dưới 5g muối/ngày (hạn chế mơ muối/tương mặn), (3) Cắt sạch mỡ bão hòa/đồ chiên và tăng chất xơ hòa tan + cá béo/hạt.",
    "answer": "Khoảng 60–70% người tiểu đường tuýp 2 đồng thời mắc tăng huyết áp và rối loạn mỡ máu vì cùng chung gốc rễ là kháng insulin và viêm nền mạn tính. Thực Dưỡng Hiện Đại phiên bản ít muối là điểm giao thoa hoàn hảo giữa 3 phác đồ chuẩn Tây Y: đĩa ăn tiểu đường ADA + ăn nhạt DASH + giảm cholesterol/LDL Portfolio diet.\nHãy bắt đầu bằng việc thay cơm trắng bằng cơm gạo lứt tím than (1/4 đĩa), tăng rau xanh lên 1/2 đĩa, nêm nhạt và đi bộ sau ăn.",
    "caution": "Phải tuân thủ đầy đủ cả thuốc đường huyết, thuốc huyết áp và statin mỡ máu theo toa bác sĩ; không tự ý bớt một loại thuốc nào.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 89,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-032",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường bị ốm sốt, cảm cúm (ngày bệnh – sick day) nên ăn thực dưỡng mềm ra sao?",
    "aliases": [
      "tieu duong bi om sot an gi",
      "sick day rules tiểu đường thực dưỡng",
      "cảm cúm đường huyết tăng"
    ],
    "short_answer": "Khi sốt hoặc nhiễm trùng, hormone stress tự động đẩy đường huyết tăng cao dù ăn ít; hãy giữ đủ nước ấm điện giải không đường, ăn cháo gạo lứt loãng mềm dễ tiêu, đậu phụ hấp, súp rau củ ấm và đo đường huyết mỗi 4 giờ.",
    "answer": "Vào ngày bị ốm, cơ thể tăng nhu cầu năng lượng và dễ mất nước. Sai lầm nguy hiểm là nghĩ 'không ăn nên tự ý bỏ thuốc tiểu đường'. Thực tế khi sốt, đường huyết thường tăng cao hơn bình thường và nguy cơ mất nước/tăng áp lực thẩm thấu cũng cao hơn.\nBữa ăn thực dưỡng ngày bệnh nên nhẹ nhàng: cháo gạo lứt nấu đậu xanh hoặc cà rốt, nước bột sắn dây chín nhạt, súp miso loãng thêm vài lát gừng ấm (nếu không tăng huyết áp nặng) và nhấp nước ấm liên tục.",
    "caution": "Nếu nôn ói liên tục không uống được nước, thở nhanh sâu, lơ mơ hoặc đường huyết trên 300 mg/dL, cần đến cơ sở y tế ngay.",
    "product_handles": [
      "bot-san-day-460gr",
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?",
      "Bột sắn dây nguyên chất hỗ trợ dạ dày và tiêu hóa theo cơ chế khoa học nào?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-033",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường có nên dùng mật ong rừng hay mật hoa dừa thay đường khi ăn thực dưỡng không?",
    "aliases": [
      "tieu duong uong mat ong duoc khong",
      "mật hoa dừa cho người tiểu đường",
      "đường thốt nốt tiểu đường"
    ],
    "short_answer": "Không khuyến nghị dùng hằng ngày. Dù có thêm chút khoáng chất và chất chống oxy hóa, mật ong (~GI 55–65) và mật hoa dừa (~GI 35–55 tùy lô) vẫn là đường tự do chứa glucose/fructose làm tăng tải lượng đường huyết và mỡ gan.",
    "answer": "Khái niệm 'đường tự nhiên tốt cho người tiểu đường' là hiểu lầm phổ biến. Về mặt chuyển hóa trong cơ thể, tế bào và gan vẫn xử lý đường trong mật ong, mật hoa dừa, si-rô cây phong hay mạch nha gạo lứt gần giống đường ăn thông thường.\nLợi ích lớn nhất của Thực Dưỡng Hiện Đại là cai dần vị ngọt đậm. Nếu muốn tạo vị ngọt nhẹ cho món súp hoặc cháo, hãy dùng chính vị ngọt từ hành tây xào chín, cà rốt, bí đỏ hoặc táo xanh.",
    "caution": "Chỉ dùng mật ong làm nguồn đường nhanh cấp cứu khi xuất hiện cơn hạ đường huyết dưới 70 mg/dL (quy tắc 15–15).",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "mat-dua-nuoc-co-dac-va-duong-mia-huu-co-giai-phap-tao-ngot-tu-nhien"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Trái cây và đồ ngọt tự nhiên (mạch nha, đường thốt nốt): người tiểu đường dùng sao cho an toàn?",
      "Người tiểu đường ăn thực dưỡng có nên dùng chất tạo ngọt Stevia, La Hán Quả?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-034",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Rau củ nào trong bếp thực dưỡng có tác dụng hỗ trợ ổn định đường huyết tốt nhất?",
    "aliases": [
      "rau cu ha duong huyet",
      "mướp đắng đậu bắp tiểu đường",
      "rau xanh tốt nhất cho người đái tháo đường"
    ],
    "short_answer": "Nhóm rau củ ít tinh bột giàu chất xơ hòa tan và hợp chất sinh học gồm: đậu bắp, mướp đắng (khổ qua), bông cải xanh, cải xoăn, cần tây, hành tây, nấm đông cô và củ cải trắng.",
    "answer": "Nửa đĩa ăn của người tiểu đường nên dành cho nhóm rau củ này vì chúng chứa rất ít carb (3–5g/100g) nhưng rất giàu chất xơ, vitamin, kali và chất chống oxy hóa:\n- Đậu bắp & mồng tơi: Chất nhầy hòa tan bọc niêm mạc ruột, làm chậm hấp thu glucose.\n- Bông cải xanh & cải họ cải: Giàu sulforaphane được nghiên cứu hỗ trợ giảm stress oxy hóa và kháng insulin tại gan.\n- Mướp đắng & hành tây: Cung cấp flavonoid hỗ trợ nhạy cảm insulin tự nhiên.\n- Nấm đông cô & nấm mèo: Hầu như không carb, giàu beta-glucan tốt cho cả đường huyết lẫn mỡ máu.",
    "caution": "Tránh xào rau với quá nhiều dầu ăn hoặc nêm tương mặn, đường phèn làm mất lợi ích kiểm soát đường huyết và huyết áp.",
    "product_handles": [
      "bot-nem-nguu-bang-450g",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
      "Xích tiểu đậu (đậu đỏ nhỏ) và bí đỏ có thật sự tốt cho người tiểu đường?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-035",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Món cơm gạo lứt trộn đậu lăng, đậu gà hay xích tiểu đậu: tỷ lệ trộn bao nhiêu tối ưu cho đường huyết?",
    "aliases": [
      "ty le tron dau vao com gao lut",
      "gạo lứt nấu đậu gà đậu lăng tiểu đường",
      "cách tăng đạm cho cơm gạo lứt"
    ],
    "short_answer": "Tỷ lệ vàng là 75–80% gạo lứt (lứt tím than hoặc lứt đỏ) trộn với 20–25% đậu hạt đã ngâm kỹ (xích tiểu đậu, đậu đen xanh lòng, đậu gà hoặc đậu lăng đỏ/xanh).",
    "answer": "Thêm đậu vào nồi cơm gạo lứt là cách đơn giản nhất để nâng cấp giá trị dinh dưỡng của một chén cơm tiểu đường:\n- Đậu cung cấp thêm protein thực vật hoàn chỉnh (bổ sung axit amin lysine còn thiếu trong gạo) và chất xơ hòa tan giúp kéo giảm chỉ số GI của cả nồi cơm.\n- Mẹo nấu chín đều: Các loại đậu cứng (đậu đỏ, đậu đen, đậu gà) cần ngâm nước ấm 12 tiếng trước khi nấu chung; đậu lăng xanh/đỏ chín nhanh có thể vo sạch nấu cùng gạo lứt sau khi ngâm 2 tiếng.",
    "caution": "Người tiểu đường có kèm bệnh thận mạn giai đoạn 3b–5 cần kiểm soát lượng Kali từ đậu hạt theo chỉ định bác sĩ.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g"
    ],
    "article_slugs": [
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết như thế nào?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?",
      "Người bệnh thận mạn ăn gạo lứt, đậu và rong biển có nguy hiểm không?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-036",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Làm sao để kiểm tra đường huyết khi ăn ngoài quán cơm bình dân hoặc tiệc cưới mà vẫn giữ tinh thần thực dưỡng?",
    "aliases": [
      "an ngoai cho nguoi tieu duong",
      "mẹo ăn tiệc cưới không tăng đường huyết",
      "dân văn phòng tiểu đường ăn trưa"
    ],
    "short_answer": "Áp dụng mẹo 3 bước tại bàn ăn: (1) Gọi thêm đĩa rau luộc/salad ăn trước để lót dạ bằng chất xơ, (2) Ăn phần đạm sạch ít sốt ngọt (cá hấp, đậu phụ, thịt nạc trắng), (3) Chỉ ăn 1/2 chén cơm trắng (không chan nước thịt ngọt) và đi bộ 15 phút sau ăn.",
    "answer": "Thực Dưỡng Hiện Đại không cô lập bạn khỏi các buổi gặp gỡ. Khi không thể tự nấu cơm gạo lứt, hoàn toàn có thể kiểm soát tải lượng đường huyết (GL) tại nhà hàng bằng cách gạt bớt phần sốt sánh (thường chứa bột năng và đường), bỏ nước ngọt/bia/tráng miệng chè bánh, chọn trái cây ít ngọt (ổi, bưởi) và nhai thật chậm.",
    "caution": "Tránh ăn bù quá ít rồi quên thuốc hạ đường huyết của bữa đó; nên mang sẵn hộp hạt nhỏ trong túi phòng trường hợp tiệc dọn món quá muộn.",
    "product_handles": [
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "thuc-duong-khi-di-du-lich-cong-tac-an-hang-quan-khong-tao-bon-day-bung",
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
      "Người bình thường khỏe mạnh có cần ăn thực dưỡng 100% nghiêm ngặt không?",
      "Đi bộ nhẹ sau ăn bao nhiêu phút là tối ưu để tiêu thụ glucose?"
    ],
    "priority": 77,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-037",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Món súp rau củ miso đậu phụ có làm tăng đường huyết ở người tiểu đường không?",
    "aliases": [
      "sup miso tieu duong",
      "người tiểu đường ăn tương miso được không",
      "chỉ số đường huyết tương miso"
    ],
    "short_answer": "Súp miso loãng nấu với đậu phụ, rong biển wakame và rau lá xanh chứa rất ít carbohydrate (chỉ khoảng 3–5g carb/chén) nên hầu như không làm tăng đường huyết, miễn là không cho nhiều khoai tây, cà rốt quá mềm hay bí đỏ.",
    "answer": "Quá trình lên men đậu nành của tương Miso phân giải tinh bột thành axit amin và peptide sinh học, giúp tạo vị ngon đậm đà mà rất ít đường. Ăn 1 chén súp miso ấm vào đầu bữa giúp làm ấm Tỳ Vị, lấp nhẹ dạ dày và cung cấp lợi khuẩn hỗ trợ độ nhạy insulin. Lưu ý: chỉ dùng 1 thìa cà phê miso/chén (pha loãng) để không vượt lượng muối cho phép trong ngày.",
    "caution": "Người tiểu đường có kèm tăng huyết áp hoặc bệnh thận mạn cần kiểm soát chặt tổng lượng Natri từ miso.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "canh-rong-bien-1-2-3-ngon-55g"
    ],
    "article_slugs": [
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Tương Miso: cách nấu súp Miso chuẩn không làm chết lợi khuẩn?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-038",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường có dùng được thuốc Đông Y kết hợp ăn thực dưỡng không?",
    "aliases": [
      "ket hop dong y va thuc duong tieu duong",
      "uống thuốc nam tiểu đường cùng thuốc tây",
      "tương tác thảo dược hạ đường huyết"
    ],
    "short_answer": "Chỉ nên kết hợp khi có bác sĩ Đông – Tây Y theo dõi song song; tuyệt đối không tự ý uống thuốc nam không rõ nguồn gốc (một số viên trôi nổi từng bị phát hiện trộn thuốc tây gây hạ đường huyết hoặc suy thận cấp).",
    "answer": "Theo tinh thần khoa học, các thảo dược an toàn dạng thực phẩm (như khổ qua, lá ổi non, trà bancha, quế) có thể dùng như thức uống hỗ trợ nhẹ nhàng. Nhưng việc uống sắc thuốc nam liều cao cùng thuốc Tây hạ đường huyết dễ gây tương tác cộng hưởng làm tụt đường huyết bất ngờ hoặc tăng gánh nặng giải độc lên gan thận.",
    "caution": "Luôn báo đầy đủ cho bác sĩ nội tiết biết mọi loại thảo dược, trà hoặc thực phẩm chức năng bạn đang sử dụng.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?",
      "Trà gạo lứt rang, trà khổ qua rừng và nước đậu đen rang có làm tăng đường huyết không?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-039",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Tiểu đường và sức khỏe răng miệng (viêm nướu): nhai gạo lứt kỹ cần lưu ý gì?",
    "aliases": [
      "tieu duong viem nuou nhai gao lut",
      "răng lung lay tiểu đường ăn thực dưỡng",
      "bảo vệ răng lợi khi ăn cơm lứt"
    ],
    "short_answer": "Đường huyết cao làm tăng nguy cơ viêm nha chu và lung lay răng; nếu nướu đang nhạy cảm, hãy nấu gạo lứt thật mềm (ngâm 8 tiếng, dùng nồi áp suất hoặc chọn lứt ST25/lứt nảy mầm) và súc miệng sạch sau khi ăn.",
    "answer": "Viêm nha chu và tiểu đường có mối liên hệ hai chiều: viêm nướu mạn tính làm tăng phản ứng viêm hệ thống khiến đường huyết khó kiểm soát hơn. Do đó, giữ vệ sinh răng miệng kỹ và không cố nhai hạt cơm gạo lứt khô cứng khi nướu đang chảy máu là điều rất quan trọng. Ăn thực dưỡng sạch không đường tinh luyện cũng là cách tuyệt vời để giảm mảng bám sâu răng.",
    "caution": "Khám răng nha chu định kỳ mỗi 6 tháng để lấy cao răng và điều trị sớm viêm lợi.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "gao-lut-den-huyen-ngoc-2kg"
    ],
    "article_slugs": [
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt dẻo ngon không bị khô cứng?",
      "Nhai kỹ trong thực dưỡng có cơ sở sinh học nào theo Tây Y?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?"
    ],
    "priority": 75,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-040",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Phân biệt triệu chứng hạ đường huyết (Run tay, vã mồ hôi) với cơn đói bình thường khi mới chuyển sang thực dưỡng?",
    "aliases": [
      "phan biet doi va ha duong huyet",
      "mới ăn gạo lứt thấy run tay",
      "triệu chứng tụt đường máu"
    ],
    "short_answer": "Cơn đói bình thường chỉ cồn cào bụng nhẹ, giảm dần khi uống nước ấm; còn hạ đường huyết (<70 mg/dL) xuất hiện đột ngột kèm vã mồ hôi lạnh, run tay chân, tim đập nhanh, hoa mắt, nói ngọng — cần đo máy kiểm tra ngay.",
    "answer": "Trong 1–2 tuần đầu cắt đồ ngọt và giảm cơm trắng, não bộ quen dùng đường đơn nên có thể gửi tín hiệu 'thèm ăn/đói giả' rất mạnh vào buổi chiều. Nhưng nếu bạn đang uống thuốc nhóm sulfonylurea hoặc tiêm insulin, không được chủ quan coi run tay là 'thèm cơm'. Hãy luôn dùng máy đo đường huyết cá nhân kiểm chứng: nếu dưới 70 mg/dL, lập tức áp dụng quy tắc 15–15.",
    "caution": "Ghi lại thời điểm và mức đường huyết thấp để bác sĩ chỉnh giảm liều thuốc sớm nhất có thể.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?",
      "Phản ứng 'thải độc / chuyển hóa' khi mới ăn thực dưỡng khác gì dấu hiệu thiếu chất?"
    ],
    "priority": 86,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-041",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Ăn cơm gạo lứt giảm cân có hiệu quả thật không? Nguyên tắc thâm hụt calo an toàn là gì?",
    "aliases": [
      "an gao lut giam can co hieu qua khong",
      "cách ăn thực dưỡng giảm cân",
      "thâm hụt calo gạo lứt"
    ],
    "short_answer": "Gạo lứt không có tác dụng 'đốt mỡ thần kỳ' nhưng giúp giảm cân rất bền vững vì giàu chất xơ tạo cảm giác no lâu, hạn chế cơn thèm ngọt và giúp bạn tự nhiên tạo ra mức thâm hụt 300–500 kcal/ngày mà không bị đói lả.",
    "answer": "Nguyên lý cốt lõi của giảm mỡ vẫn là thâm hụt năng lượng (calo nạp vào < calo tiêu hao). Nhiều người ăn rất nhiều cơm gạo lứt (3–4 chén/bữa) hoặc ăn vô tư các loại hạt, dầu mè thì vẫn tăng cân bình thường vì gạo lứt có lượng calo gần tương đương gạo trắng (~110–120 kcal/100g chín).\nCách giảm cân chuẩn Thực Dưỡng Hiện Đại: giữ 1/2 đĩa rau xanh, 1/4 đĩa đạm sạch (để giữ khối cơ) và 1/4 đĩa cơm gạo lứt, cắt sạch đồ uống có đường và nhai chậm 25–30 lần giúp hormone no kịp hoạt động. Mục tiêu an toàn: giảm 0,5–1 kg/tuần.",
    "caution": "Tránh nhịn ăn tuyệt đối hoặc ăn mỗi gạo lứt muối mè để ép cân nhanh vì sẽ làm mất cơ, giảm chuyển hóa nền và dễ tăng cân vọt trở lại (hiệu ứng yo-yo).",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
      "Tại sao ăn gạo lứt giảm cân lại dễ chững cân sau 1 tháng?",
      "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt và dầu thế nào?"
    ],
    "priority": 90,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-042",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
    "aliases": [
      "giam mo noi tang thuc duong",
      "giảm mỡ bụng bằng gạo lứt",
      "béo bụng kháng insulin"
    ],
    "short_answer": "Mỡ nội tạng rất nhạy cảm với insulin cao, fructose, rượu bia và stress; cắt đường lỏng, giữ bữa tối nhẹ trước 19h, đủ chất xơ (30g/ngày), đủ đạm và kết hợp đi bộ nhanh + tập kháng lực là công thức giảm mỡ bụng hiệu quả nhất.",
    "answer": "Khác với mỡ dưới da, mỡ nội tạng bao quanh gan, tụy và ruột tiết ra hàng loạt cytokine gây viêm (IL-6, TNF-alpha) thúc đẩy tiểu đường, tăng huyết áp và gan nhiễm mỡ. Theo dõi vòng eo (mục tiêu nam < 90 cm, nữ < 80 cm đối với người châu Á) quan trọng không kém cân nặng.\nThực Dưỡng Hiện Đại tấn công trực tiếp vào mỡ nội tạng bằng cách hạ mức insulin nền: thay tinh bột trắng bằng ngũ cốc nguyên cám lượng vừa, tăng rau họ cải và đậu hạt nuôi lợi khuẩn ruột, ngủ đủ 7–8 tiếng để giảm cortisol (hormone tích mỡ bụng).",
    "caution": "Không tin theo các loại 'trà thải độc giảm mỡ bụng cấp tốc' chứa chất nhuận tràng mạnh gây mất nước và rối loạn điện giải.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "tra-la-sen-20-goi",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "che-do-an-ngu-coc-nguyen-cam-va-tra-thao-moc-ho-tro-gan-nhiem-mo"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người gan nhiễm mỡ không do rượu ăn thực dưỡng hiện đại có cải thiện không?",
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo cả Đông Y và khoa học giấc ngủ?",
      "Tập kháng lực có giúp cải thiện kháng insulin hơn chỉ đi bộ không?"
    ],
    "priority": 88,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-043",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao nhiều người ăn thực dưỡng giảm cân tốt tháng đầu nhưng sau đó bị chững cân (plateau)?",
    "aliases": [
      "chung can khi an thuc duong",
      "giảm cân bị đứng cân",
      "tại sao ăn gạo lứt mãi không giảm nữa"
    ],
    "short_answer": "Tháng đầu thường giảm nhanh nhờ mất nước tích trữ khi cắt muối/đường; sau đó cân nặng chững lại do thích nghi chuyển hóa (cơ thể nhỏ hơn cần ít calo hơn), ăn quá tay hạt/dầu hoặc thiếu tập kháng lực giữ cơ.",
    "answer": "Giai đoạn chững cân là phản ứng sinh lý bình thường. Để vượt qua mốc này lành mạnh mà không ép đói bản thân:\n1. Kiểm tra lại 'calo ẩn': Lượng dầu mè rưới rau, số nắm hạt óc chó/mè rang ăn vặt và kích cỡ thực tế của chén cơm lứt.\n2. Tăng tỷ lệ đạm sạch (đậu phụ, đậu hạt, cá trắng, trứng) giúp tăng hiệu ứng sinh nhiệt tiêu hóa (TEF) và bảo vệ cơ.\n3. Thêm 2–3 buổi tập kháng lực nhẹ/tuần và tăng bước chân hằng ngày (NEAT — đi bộ nhiều hơn khi nghe điện thoại, leo cầu thang).",
    "caution": "Đừng giảm calo xuống dưới mức chuyển hóa cơ bản (thường ~1.200 kcal ở nữ, ~1.500 kcal ở nam) vì dễ gây rụng tóc, mệt mỏi và rối loạn nội tiết.",
    "product_handles": [
      "xich-tieu-dau-song-1-kg",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?",
      "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt và dầu thế nào?",
      "Tập kháng lực có giúp cải thiện kháng insulin hơn chỉ đi bộ không?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-044",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt dinh dưỡng và dầu ép lạnh thế nào?",
    "aliases": [
      "dau me va hat co gay beo khong",
      "lượng dầu ăn giảm cân thực dưỡng",
      "calo của hạt óc chó mè"
    ],
    "short_answer": "Cả dầu mè ép lạnh (~120 kcal/thìa canh) lẫn các loại hạt (~170–200 kcal/30g) đều rất tốt cho sức khỏe nhưng giàu năng lượng; người giảm cân nên đong bằng thìa cà phê (1–2 thìa/bữa) và tối đa 1 nắm tay nhỏ hạt mỗi ngày.",
    "answer": "Rất nhiều người chuyển sang ăn thực dưỡng tăng cân bất ngờ dù hoàn toàn bỏ thịt mỡ và đường, thủ phạm chính là 'đổ dầu không đong' và nhâm nhi hạt rang không kiểm soát. Một muỗng canh dầu mè đã bằng năng lượng của hơn nửa chén cơm gạo lứt.\nMẹo thực hành: dùng bình xịt dầu hoặc thìa cà phê để rưới dầu lên rau hấp, thay chiên xào bằng phương pháp xào nước (water sautéing), và luôn chia hạt ra chén nhỏ thay vì ăn trực tiếp từ hũ lớn.",
    "caution": "Không cắt hoàn toàn chất béo (dưới 15–20% năng lượng) vì sẽ làm giảm hấp thu vitamin A, D, E, K và gây rối loạn hormone sinh dục.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "dau-dua-ep-lanh-nguyen-chat-su-that-khoa-hoc-va-lieu-dung-an-toan"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?",
      "Dầu ăn trong thực dưỡng dùng thế nào để không bị oxy hóa?",
      "Các loại hạt dinh dưỡng: người tiểu đường ăn bao nhiêu mỗi ngày là chuẩn?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-045",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Làm sao phân biệt giữa 'ăn thực dưỡng giảm mỡ' và 'ăn kiêng cực đoan làm mất cơ, hốc hác'?",
    "aliases": [
      "giam can bi mat co hoc hac",
      "giảm mỡ khác giảm cân thế nào",
      "ăn gạo lứt bị teo cơ"
    ],
    "short_answer": "Giảm mỡ đúng cách giúp vòng eo nhỏ lại rõ, da dẻ hồng hào, tinh thần tỉnh táo và sức bền tốt hơn; còn mất cơ do thiếu đạm/calo khiến cân nặng tụt nhanh nhưng người mệt lả, má hóp, tóc rụng, lạnh tay chân và vẫn còn mỡ bụng.",
    "answer": "Kim cân không kể hết câu chuyện. Khi bạn ăn thực dưỡng đúng chuẩn (đủ 1,0–1,2g đạm/kg cân nặng từ đậu hạt, đậu phụ, cá nhỏ/trứng + rau củ đa màu + ngũ cốc lứt vừa đủ), cơ thể sẽ đốt mỡ nội tạng trong khi vẫn giữ vững khối cơ bắp (nơi tiêu thụ năng lượng chính).\nNếu thấy tụt hơn 1 kg/tuần liên tục kèm mệt mỏi, chóng mặt hoặc rụng tóc, hãy tăng ngay nguồn đạm và bổ sung năng lượng lành mạnh.",
    "caution": "Tránh đánh giá hiệu quả thực dưỡng bằng việc sụt cân nhanh trong vài ngày đầu (chủ yếu chỉ là mất nước và glycogen).",
    "product_handles": [
      "xich-tieu-dau-song-1-kg",
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "phong-chong-teo-co-nguoi-lon-tuoi-sarcopenia-phoi-hop-dam-thuc-vat"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?",
      "Phản ứng 'thải độc / chuyển hóa' khác gì dấu hiệu thiếu chất?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-046",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Giảm cân sau tuổi 40–50 (trung niên chuyển hóa chậm) áp dụng thực dưỡng hiện đại thế nào?",
    "aliases": [
      "giam can tuoi trung nien",
      "trên 40 tuổi khó giảm cân ăn thực dưỡng",
      "tăng chuyển hóa bằng thực dưỡng"
    ],
    "short_answer": "Ở tuổi trung niên, tốc độ mất cơ tăng lên và độ nhạy insulin giảm dần; hãy giảm nhẹ lượng tinh bột buổi tối, tăng cường đạm sạch để giữ cơ, ăn tối sớm trước 19h và kết hợp tập kháng lực 2–3 buổi/tuần.",
    "answer": "Nguyên nhân chính khiến nhiều người ngoài 40 tuổi 'hít không khí cũng tăng cân' không chỉ do tuổi tác mà do ít vận động làm mất dần khối cơ (cơ quan đốt calo lớn nhất) cùng với thay đổi nội tiết (suy giảm testosterone ở nam, estrogen ở nữ).\nChiến lược Thực Dưỡng Hiện Đại hiệu quả nhất: đĩa ăn tối giàu rau xanh và đạm sạch (ít cơm gạo lứt hơn buổi trưa), hạn chế rượu bia/ăn vặt khuya, ngủ sâu 7 tiếng và ưu tiên bài tập kháng lực (như squat, chống đẩy, tập dây kháng lực).",
    "caution": "Nếu tăng cân nhanh bất thường kèm mệt mỏi, sợ lạnh, táo bón, nên xét nghiệm hormone tuyến giáp (TSH, FT4).",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "tien-man-kinh-can-bang-noi-tiet-nu-phytoestrogen-isoflavone-lignan"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Phụ nữ tiền mãn kinh, mãn kinh bốc hỏa áp dụng thực dưỡng hiện đại thế nào?",
      "Tập kháng lực có giúp cải thiện kháng insulin hơn chỉ đi bộ không?",
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo Đông – Tây Y?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-047",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Ăn thực dưỡng có nên cắt hoàn toàn tinh bột (Keto / Low-carb cực đoan) để giảm cân nhanh hơn không?",
    "aliases": [
      "thuc duong va keto",
      "so sánh thực dưỡng và low carb",
      "cắt hoàn toàn tinh bột giảm cân"
    ],
    "short_answer": "Thực Dưỡng Hiện Đại khác hoàn toàn Keto: thay vì cắt sạch tinh bột (dễ gây táo bón, thiếu chất xơ prebiotic và khó duy trì lâu dài), thực dưỡng chọn tinh bột phức toàn phần với khẩu phần kiểm soát để nuôi hệ vi sinh ruột và não bộ.",
    "answer": "Chế độ Keto cắt tinh bột dưới 20–50g/ngày giúp giảm nước và cân nặng rất nhanh ban đầu nhưng khó duy trì bền vững với văn hóa ẩm thực Á Đông; ăn quá nhiều chất béo bão hòa (thịt ba chỉ, bơ động vật) trong Keto 'bẩn' còn có thể làm tăng vọt LDL-C ('mỡ xấu').\nThực Dưỡng Hiện Đại cân bằng hơn: chỉ cắt tinh bột TINH CHẾ (đường, bánh mì trắng, cơm trắng quá nhiều) và giữ lượng vừa đủ tinh bột PHỨC (gạo lứt, yến mạch, đậu hạt) giúp giảm cân từ từ, an toàn cho tim mạch và đường ruột.",
    "caution": "Người đang dùng thuốc tiểu đường nhóm SGLT2i (như Empagliflozin, Dapagliflozin) tuyệt đối không ăn kiêng Keto cắt sạch carb vì có nguy cơ nhiễm toan ceton đẳng đường máu.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "giai-ma-7-hieu-lam-pho-bien-nhat-ve-thuc-duong-hien-dai-tuyen-ngon-khoa-hoc"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-048",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao buổi tối đói muốn ăn vặt đồ ngọt? Cách xử trí cơn thèm đường theo cơ chế sinh học?",
    "aliases": [
      "them ngot buoi toi",
      "cách cai nghiện đường tinh luyện",
      "đói ban đêm khi ăn thực dưỡng"
    ],
    "short_answer": "Cơn thèm đường ban đêm thường do ban ngày ăn quá ít đạm/calo, thiếu ngủ hoặc dao động đường huyết; khắc phục bằng bữa trưa đủ đạm/béo tốt, uống 1 ly trà gạo lứt rang ấm và ngủ trước 23h.",
    "answer": "Khi ban ngày nhịn ăn quá đà hoặc ăn bữa tối toàn tinh bột trắng ít đạm, đường huyết tụt nhẹ lúc 21–22h khiến não đòi nạp đường nhanh để tăng dopamine tức thì. Thiếu ngủ cũng làm tăng hormone gây đói (ghrelin) và giảm hormone no (leptin).\nBí quyết vượt qua cơn thèm ngọt sau 2 tuần: đảm bảo bữa chính đủ 20–25g đạm, thêm vị ngọt dịu tự nhiên từ bí đỏ/cà rốt/hành tây nướng, đánh răng sớm sau bữa tối và uống từng ngụm nước ấm hoặc trà gạo lứt rang khi thèm ăn.",
    "caution": "Nếu cơn đói đêm đi kèm vã mồ hôi run tay ở người đang tiêm insulin, cần đo đường huyết ngay thay vì cố nhịn ngủ.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "nghe-thuat-doc-nhan-thanh-phan-thuc-pham-30-giay-duong-an-natri"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm?",
      "Trục não – ruột và sức khỏe tinh thần: vì sao ăn nhiều đường dễ uể oải?",
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo Đông – Tây Y?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-049",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Mối liên hệ giữa nhai kỹ và tốc độ giảm cân: khoa học giải thích ra sao?",
    "aliases": [
      "nhai ky giam can",
      "ăn chậm giảm bao nhiêu calo",
      "hormone no glp-1 leptin"
    ],
    "short_answer": "Não bộ mất khoảng 15–20 phút kể từ lúc bắt đầu ăn để nhận được tín hiệu no đầy đủ từ ruột (CCK, GLP-1, PYY); nhai kỹ 25–35 lần mỗi miếng giúp bạn tự nhiên ăn ít hơn 10–15% lượng calo mà vẫn thấy no thỏa mãn.",
    "answer": "Các thử nghiệm lâm sàng so sánh ăn nhanh và ăn chậm trên cùng một thực đơn cho thấy nhóm ăn chậm có mức độ tiết hormone no GLP-1 cao hơn hẳn, đường huyết sau ăn thấp hơn và cảm giác no kéo dài lâu hơn sau bữa.\nCơm gạo lứt nguyên cám đòi hỏi phải nhai nhiều hơn cơm trắng, chính là 'cơ chế phanh sinh học' tự nhiên giúp bạn kiểm soát khẩu phần nhẹ nhàng mà không cần đếm từng gam thức ăn.",
    "caution": "Tránh vừa ăn vừa lướt điện thoại hay xem TV vì não bị phân tâm sẽ bỏ qua tín hiệu no và dễ ăn vượt nhu cầu.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "khoa-hoc-nhai-ky-no-lau-he-enzyme-nuoc-bot-nen-tang-thuc-duong-hien-dai"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Nhai kỹ trong thực dưỡng có cơ sở sinh học nào theo Tây Y?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?",
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-050",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Sữa chua thực vật, trà kombucha, kim chi có phù hợp khi giảm cân theo Thực Dưỡng Hiện Đại không?",
    "aliases": [
      "kombucha giam can thuc duong",
      "kim chi thực dưỡng",
      "sữa chua thực vật ăn kiêng"
    ],
    "short_answer": "Sữa chua đậu nành không đường, kim chi ít muối và kombucha rất ít đường đều bổ sung lợi khuẩn tốt cho chuyển hóa cân nặng; tuy nhiên cần đọc kỹ nhãn đường bổ sung vì nhiều loại kombucha và sữa chua đóng chai chứa lượng đường khá cao.",
    "answer": "Hệ vi sinh đường ruột đa dạng (tỷ lệ Bacteroidetes/Firmicutes cân đối) đóng vai trò lớn trong việc cơ thể hấp thu năng lượng và kiểm soát cơn thèm ăn. Thực phẩm lên men tự nhiên (súp miso, kim chi ít cay mặn, dưa muối cám, sữa chua đậu nành không đường) rất hỗ trợ quá trình này. Luôn ưu tiên dạng ít muối, không chất bảo quản và gần như 0g đường thêm vào.",
    "caution": "Người tăng huyết áp hạn chế lượng kim chi/dưa muối mặn; người trào ngược dạ dày hoặc nhạy cảm caffeine/axit nên thận trọng với kombucha.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột là gì?",
      "Tương Miso: cách nấu súp Miso chuẩn không làm chết lợi khuẩn?",
      "Trào ngược dạ dày thực quản (GERD) ăn thực dưỡng thế nào để giảm ợ chua?"
    ],
    "priority": 76,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-051",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Người béo phì có kèm đau khớp gối nên giảm cân bằng thực dưỡng và tập luyện nhẹ ra sao?",
    "aliases": [
      "beo phi dau khop goi giam can",
      "giảm cân bảo vệ khớp gối thực dưỡng"
    ],
    "short_answer": "Mỗi 1 kg cân nặng giảm được sẽ giảm khoảng 4 kg lực nén lên khớp gối; ưu tiên giảm cân nhẹ nhàng bằng Thực Dưỡng Hiện Đại chống viêm kết hợp tập không chịu lực khớp (bơi lội, đạp xe tại chỗ, đi bộ nước).",
    "answer": "Đau khớp gối tạo vòng xoắn bệnh lý: càng đau càng lười vận động, càng ít vận động càng tăng cân và làm sụn gối thoái hóa nhanh hơn. Bắt đầu từ gian bếp (giảm 300–500 kcal/ngày bằng cách tăng rau xanh, cắt đường/chiên rán, giữ đạm sạch bảo vệ cơ đùi) giúp giảm cân ngay cả khi chưa chạy bộ được. Khi cân nặng giảm 5–10%, áp lực lên khớp gối giảm hẳn và việc vận động trở nên dễ dàng hơn nhiều.",
    "caution": "Tránh nhảy dây, chạy bộ trên nền bê tông hoặc leo cầu thang dốc khi khớp gối đang sưng đau và cân nặng còn quá tải.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "dau-nhuc-xuong-khop-giao-mua-khau-phan-khang-viem-thuc-vat-polyphenol"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-xuong-khop"
    ],
    "follow_ups": [
      "Người thoái hóa khớp, đau lưng mỏi gối áp dụng thực dưỡng thế nào?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?",
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-052",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Uống nước ấm trước bữa ăn 20–30 phút có thực sự hỗ trợ giảm cân không?",
    "aliases": [
      "uong nuoc truoc bua an giam can",
      "uống nước ấm giảm cảm giác thèm ăn"
    ],
    "short_answer": "Có. Nhiều thử nghiệm lâm sàng cho thấy uống 1 ly nước lọc ấm (300–400 ml) trước bữa ăn 20–30 phút giúp tăng cảm giác đầy nhẹ, giảm lượng calo nạp vào trong bữa khoảng 10–13% và tránh nhầm lẫn giữa khát nước với đói.",
    "answer": "Trung tâm điều khiển cơn khát và cơn đói ở vùng dưới đồi nằm gần nhau nên cơ thể rất dễ gửi nhầm tín hiệu 'thèm ăn' khi thực chất đang thiếu nước nhẹ. Uống nước ấm trước ăn 30 phút vừa không làm loãng dịch vị trong lúc nhai (đúng nguyên tắc tách lỏng – đặc của thực dưỡng), vừa hỗ trợ trao đổi chất và chống táo bón khi ăn nhiều chất xơ gạo lứt.",
    "caution": "Người suy tim, thận mạn có chỉ định hạn chế nước hoặc trào ngược nặng cần điều chỉnh lượng nước uống mỗi lần cho phù hợp.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "khoa-hoc-uong-nuoc-dung-cach-trong-thuc-duong-efsa-iom-uong-nuoc-khi-an"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Uống nước trong thực dưỡng: quan niệm 'uống ít nước' có đúng không?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?",
      "Mối liên hệ giữa nhai kỹ và tốc độ giảm cân?"
    ],
    "priority": 77,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-053",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao giảm cân quá nhanh bằng gạo lứt muối mè hoặc nhịn ăn lại dễ gây sỏi mật?",
    "aliases": [
      "giam can nhanh bi soi mat",
      "ăn thực dưỡng số 7 gây sỏi túi mật",
      "nguy cơ sỏi mật khi ăn ít béo"
    ],
    "short_answer": "Khi sụt cân quá nhanh (>1,5 kg/tuần) kết hợp chế độ ăn gần như 0% chất béo, gan tăng thải cholesterol vào mật trong khi túi mật ít được kích thích co bóp tống xuất mật — tạo điều kiện kết tinh sỏi cholesterol.",
    "answer": "Nhiều người nhịn ăn hoặc theo thực dưỡng số 7 cực đoan gặp biến chứng sỏi túi mật sau vài tháng giảm cân thần tốc. Để phòng ngừa khi giảm cân: giữ tốc độ an toàn 0,5–1 kg/tuần và duy trì tối thiểu 1–2 thìa cà phê chất béo lành mạnh (dầu ô-liu, dầu mè, hạt óc chó/mè rang) trong mỗi bữa ăn để túi mật co bóp lưu thông bình thường.",
    "caution": "Đau âm ỉ hoặc đau quặn vùng hạ sườn phải sau bữa ăn béo cần đi siêu âm bụng tổng quát để tầm soát sỏi túi mật.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "giai-ma-7-hieu-lam-pho-bien-nhat-ve-thuc-duong-hien-dai-tuyen-ngon-khoa-hoc"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-gan-than"
    ],
    "follow_ups": [
      "Thực dưỡng số 7 (chỉ ăn gạo lứt muối mè) có an toàn không?",
      "Tác dụng và giới hạn của dầu mè, nghệ và trà bồ công anh trong chăm sóc gan mật?",
      "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt và dầu thế nào?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-054",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Chỉ số BMI và vòng eo bao nhiêu ở người Việt Nam được xem là thừa cân, cần điều chỉnh thực dưỡng?",
    "aliases": [
      "bmi nguoi viet nam",
      "vòng eo chuẩn châu á nguy cơ tiểu đường",
      "chỉ số thừa cân béo phì"
    ],
    "short_answer": "Theo tiêu chuẩn người châu Á (WHO WPRO), BMI từ 23–24,9 là thừa cân, ≥25 là béo phì; nguy cơ chuyển hóa tăng rõ khi vòng eo nam ≥90 cm hoặc nữ ≥80 cm dù BMI chưa quá cao.",
    "answer": "Người châu Á (bao gồm Việt Nam) có đặc điểm dễ tích mỡ nội tạng hơn người phương Tây ngay ở mức BMI thấp — gọi là kiểu 'gầy bên ngoài, béo bên trong' (TOFI). Vì vậy, đo vòng eo ngang rốn bằng thước dây mỗi tháng phản ánh nguy cơ kháng insulin, tiểu đường và gan nhiễm mỡ chính xác hơn chỉ nhìn cân nặng trên bàn cân.",
    "caution": "Người lớn tuổi hoặc vận động viên nhiều cơ bắp nên kết hợp đánh giá tỷ lệ mỡ cơ thể (InBody/DEXA) thay vì chỉ dựa vào BMI.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
      "Người gan nhiễm mỡ không do rượu ăn thực dưỡng hiện đại có cải thiện không?",
      "Làm sao để biết mình có thể thuyên giảm tiểu đường tuýp 2?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-055",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Trẻ thừa cân, béo phì có nên cho ăn kiêng cơm gạo lứt như người lớn không?",
    "aliases": [
      "tre em beo phi an gao lut",
      "giảm cân lành mạnh cho trẻ bằng thực dưỡng",
      "trẻ thừa cân cần ăn gì"
    ],
    "short_answer": "Không ép trẻ ăn kiêng cắt calo nghiêm ngặt để sụt cân vì trẻ cần phát triển chiều cao; thay vào đó áp dụng nguyên tắc sạch của Thực Dưỡng Hiện Đại: cắt sạch nước ngọt, trà sữa, bánh kẹo, đồ chiên nhanh, tăng rau củ quả và vận động ngoài trời.",
    "answer": "Mục tiêu ở trẻ thừa cân là giữ nguyên cân nặng (hoặc tăng chậm) trong khi chiều cao tiếp tục vươn lên để tỷ lệ BMI tự cân đối lại. Thay cơm trắng bằng gạo lứt mềm pha trắng (50:50), đổi bữa phụ bim bim bằng hạt/trái cây nguyên múi và cùng cả nhà ăn bữa cơm tối sạch lành mạnh sẽ hiệu quả và không gây sang chấn tâm lý cho trẻ.",
    "caution": "Theo dõi biểu đồ tăng trưởng cùng bác sĩ nhi khoa; tuyệt đối không dùng thuốc giảm cân hay chế độ ăn số 7 cho trẻ em.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "an-dam-dinh-duong-cho-tre-em-1-10-tuoi-thuc-duong-hien-dai-chat-xo-an-toan"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Trẻ nhỏ và thanh thiếu niên ăn thực dưỡng cần lưu ý cảnh báo y khoa nào?",
      "Vấn đề Asen vô cơ trong gạo lứt và cách nấu giảm trên 50% asen?",
      "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-056",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tập kháng lực (tập tạ nhẹ, dây kháng lực) có giúp cải thiện kháng insulin hơn chỉ đi bộ không?",
    "aliases": [
      "tap khang luc cai thien khang insulin",
      "tập tạ cho người tiểu đường giảm cân",
      "kết hợp thực dưỡng và gym"
    ],
    "short_answer": "Cả hai đều rất tốt, nhưng tập kháng lực xây dựng thêm khối cơ bắp — tạo ra 'kho chứa đường' lớn hơn hoạt động suốt 24 giờ kể cả khi nghỉ ngơi; kết hợp đi bộ nhanh + 2–3 buổi kháng lực/tuần cho hiệu quả giảm HbA1c cao nhất.",
    "answer": "Khoảng 70–80% lượng đường dư sau bữa ăn được đưa vào dự trữ dưới dạng glycogen trong cơ xương. Khi bạn có nhiều cơ bắp săn chắc hơn, sức chứa glucose của cơ thể tăng lên rõ rệt, giúp đường huyết phẳng hơn ngay cả khi ăn cùng một khẩu phần cơm gạo lứt. Người mới bắt đầu chỉ cần bài tập trọng lượng cơ thể nhẹ (đứng lên ngồi xuống ghế, chống đẩy tường) 20 phút mỗi buổi.",
    "caution": "Người tiểu đường có bệnh võng mạc tăng sinh nặng hoặc huyết áp chưa kiểm soát cần tránh gồng nín thở (nghiệm pháp Valsalva) và nâng tạ quá nặng.",
    "product_handles": [
      "xich-tieu-dau-song-1-kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "lo-trinh-14-ngay-chuyen-sang-bep-thuc-duong-hien-dai-khong-soc-tieu-hoa"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Đi bộ nhẹ sau ăn bao nhiêu phút là tối ưu để tiêu thụ glucose?",
      "Cách phòng ngừa thiếu hụt khối cơ ở người cao tuổi ăn thực dưỡng?",
      "Giảm cân sau tuổi 40–50 áp dụng thực dưỡng hiện đại thế nào?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-057",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Rong biển và súp miso có giúp giảm cân tốt hơn không?",
    "aliases": [
      "rong bien giam can",
      "súp miso ăn kiêng giảm mỡ",
      "chất xơ alginate rong biển"
    ],
    "short_answer": "Súp miso đậu phụ rong biển wakame rất ít calo (~50–70 kcal/chén) nhưng giàu nước và chất xơ hòa tan alginate tạo cảm giác no ấm sớm khi ăn khai vị — giúp giảm tổng lượng thức ăn nạp vào trong bữa chính.",
    "answer": "Ngoài ra, một số nghiên cứu phòng thí nghiệm quan tâm đến sắc tố fucoxanthin trong tảo nâu (như wakame) hỗ trợ nhẹ chuyển hóa mỡ, dù tác dụng ở liều thực phẩm người dùng khá khiêm tốn. Lợi ích thực tế lớn nhất vẫn là dùng 1 chén súp ấm giàu đạm/xơ để thay thế các món khai vị chiên rán nhiều năng lượng.",
    "caution": "Chỉ dùng lượng nhỏ rong biển để tránh thừa I-ốt (gây hại tuyến giáp) và pha súp loãng để hạn chế Natri.",
    "product_handles": [
      "canh-rong-bien-1-2-3-ngon-55g",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người bị suy giáp (Hashimoto) và cường giáp (Basedow) ăn rong biển cần lưu ý gì?",
      "Rủi ro kim loại nặng và asen vô cơ trong một số loại rong biển?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?"
    ],
    "priority": 76,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-058",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Người làm ca đêm muốn giảm cân và giữ đường huyết ổn định theo thực dưỡng thì sắp xếp bữa ăn thế nào?",
    "aliases": [
      "lam ca dem an thuc duong",
      "giảm cân cho người trực đêm",
      "rối loạn nhịp sinh học ăn đêm"
    ],
    "short_answer": "Hạn chế ăn bữa lớn giàu tinh bột trong khoảng 0h–5h sáng (khi cơ thể kháng insulin nhất); ăn bữa chính cân bằng trước khi vào ca đêm, mang bữa phụ nhẹ giàu đạm/xơ (hạt, đậu phụ, súp miso loãng) cho giữa ca và cắt đường/nước ngọt chống buồn ngủ.",
    "answer": "Làm việc ca đêm đảo ngược đồng hồ sinh học (cortisol và melatonin lệch pha), làm tăng nguy cơ béo bụng và tiểu đường tuýp 2. Thay vì ăn mì gói hay uống cà phê sữa đặc lúc 2h sáng, hãy nhấp trà gạo lứt rang ấm, ăn 1 nắm nhỏ hạt óc chó/hạnh nhân hoặc 1 ly sữa đậu nành không đường. Sau ca đêm về buổi sáng, ăn bữa nhẹ dễ tiêu rồi nghỉ ngơi trong phòng tối mát.",
    "caution": "Cố gắng theo dõi định kỳ đường huyết đói, huyết áp và Vitamin D vì người làm ca đêm rất dễ thiếu ánh nắng mặt trời.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "duong-sinh-thuan-tu-nhien-theo-4-mua-xuan-ha-thu-dong-dong-tay-y"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo cả Đông Y và khoa học giấc ngủ?",
      "Căng thẳng kéo dài và thiếu ngủ làm đường huyết tăng thế nào?",
      "Trục não – ruột và sức khỏe tinh thần: vì sao ăn nhiều đường dễ uể oải?"
    ],
    "priority": 75,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-059",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Làm thế nào để giữ cân nặng ổn định lâu dài sau khi đã giảm cân thành công bằng thực dưỡng?",
    "aliases": [
      "giu can sau khi giam can",
      "tránh tăng cân lại sau ăn gạo lứt",
      "duy trì vóc dáng thực dưỡng"
    ],
    "short_answer": "Tăng dần năng lượng lên mức duy trì (+200–300 kcal/ngày từ thực phẩm toàn phần), duy trì quy tắc 80/20, cân kiểm tra mỗi tuần 1 lần để chỉnh sớm nếu nhích 1–2 kg và không từ bỏ thói quen vận động hằng ngày.",
    "answer": "Nghiên cứu về những người giữ cân thành công trên 5 năm (NWCR) chỉ ra 4 thói quen chung: ăn sáng lành mạnh đều đặn, theo dõi cân nặng định kỳ, duy trì đi bộ/vận động trung bình 45–60 phút/ngày và giữ lối ăn uống nhất quán cả ngày thường lẫn cuối tuần (ít biến động thất thường). Thực Dưỡng Hiện Đại rất dễ duy trì suốt đời vì không phải nhịn đói khổ sở.",
    "caution": "Đừng coi thực dưỡng là 'đợt ép cân 30 ngày' rồi quay lại trà sữa và đồ chiên cũ ngay khi đạt mục tiêu.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người bình thường khỏe mạnh có cần ăn thực dưỡng 100% nghiêm ngặt không?",
      "5 trụ cột lối sống đồng hành cùng ăn uống thực dưỡng là gì?",
      "Thực đơn mẫu 1 ngày chuẩn Thực Dưỡng Hiện Đại cho người bận rộn?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-060",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Gạo lứt huyết rồng có phù hợp cho người đang muốn giảm cân không?",
    "aliases": [
      "gao lut huyet rong giam can",
      "ăn gạo lứt huyết rồng có béo không"
    ],
    "short_answer": "Gạo lứt huyết rồng vẫn tốt hơn cơm trắng nhưng không tối ưu bằng gạo lứt tím than hay lứt đỏ thường cho người giảm cân, vì một số giống huyết rồng có chỉ số GI cao hơn khiến đường huyết lên nhanh và mau đói hơn.",
    "answer": "Hãy bẻ đôi hạt gạo để kiểm tra: gạo lứt đỏ thường có lõi trắng đục (GI thấp, bùi chắc, no lâu), còn huyết rồng có lõi đỏ hồng (mềm, vị ngọt hơn, GI xấp xỉ 70–75). Người muốn giảm cân hoặc kiểm soát đường huyết nên chọn gạo lứt tím than, gạo lứt đỏ thường hoặc yến mạch nguyên hạt.",
    "caution": "Dù chọn loại gạo lứt nào, tổng khẩu phần mỗi bữa vẫn quyết định việc bạn giảm hay tăng cân.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "gao-trang-st25-vs-gao-lut-st25-vs-gao-lut-den-ty-le-phoi-tron"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Phân biệt các loại gạo lứt phổ biến và chọn loại phù hợp thể trạng?",
      "Nên chọn loại gạo lứt nào cho người tiểu đường?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-061",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Hội chứng chuyển hóa (Metabolic Syndrome) là gì và Thực Dưỡng Hiện Đại tác động vào 5 tiêu chí thế nào?",
    "aliases": [
      "hoi chung chuyen hoa la gi",
      "metabolic syndrome ăn thực dưỡng",
      "5 tiêu chí hội chứng chuyển hóa"
    ],
    "short_answer": "Hội chứng chuyển hóa được chẩn đoán khi có từ 3/5 yếu tố: béo bụng, tăng triglyceride, giảm HDL-C, tăng huyết áp và tăng đường huyết đói; Thực Dưỡng Hiện Đại giúp cải thiện đồng thời cả 5 yếu tố này thông qua giảm kháng insulin và viêm nền.",
    "answer": "Theo y học hiện đại, hội chứng chuyển hóa là 'trạm trung chuyển' trước khi dẫn tới tiểu đường tuýp 2 và bệnh tim mạch. Sức mạnh của Thực Dưỡng Hiện Đại (ít muối, giàu xơ, ngũ cốc nguyên cám, đậu hạt, không đường lỏng) đã được kiểm chứng trực tiếp trong nghiên cứu lâm sàng MADIAB: giảm vòng eo, giảm đường huyết đói, giảm huyết áp và cải thiện mỡ máu cùng lúc.",
    "caution": "Nếu bạn có 3/5 tiêu chí trở lên, nên khám nội khoa định kỳ để theo dõi và điều trị thuốc kịp thời khi lối sống chưa đủ kéo chỉ số về ngưỡng an toàn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "gao-lut-nguyen-cam-va-gao-trang-khac-nhau-the-nao"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiểu đường có kèm tăng huyết áp và mỡ máu nên ưu tiên quy tắc ăn nào trước?",
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
      "Chỉ số HOMA-IR là gì và đánh giá kháng insulin như thế nào?"
    ],
    "priority": 86,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-062",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Chỉ số HOMA-IR là gì và làm thế nào để giảm kháng insulin bằng ăn uống thực dưỡng?",
    "aliases": [
      "chi so homa ir la gi",
      "xét nghiệm kháng insulin",
      "cách giảm homa-ir tự nhiên"
    ],
    "short_answer": "HOMA-IR được tính từ đường huyết đói và insulin đói để phát hiện sớm tình trạng kháng insulin (thường từ 5–10 năm trước khi đường huyết tăng); giảm HOMA-IR bằng cách cắt đường lỏng, tăng chất xơ hòa tan, giảm mỡ bụng và tập vận động đều.",
    "answer": "Nhiều người thấy đường huyết đói vẫn đẹp (<100 mg/dL) nên chủ quan, nhưng thực chất tuyến tụy đang phải tiết gấp đôi gấp ba lượng insulin để giữ con số đó. Kết quả insulin đói tăng cao cùng dấu hiệu da vùng cổ nách sạm đen mượt (gai đen – acanthosis nigricans) là tín hiệu cảnh báo kháng insulin sớm.\nThực Dưỡng Hiện Đại giúp hạ HOMA-IR thông qua 3 trụ cột: tạo khoảng nghỉ giữa các bữa ăn (không ăn vặt ngọt), ưu tiên thực phẩm giàu magie/chất xơ nuôi vi sinh tạo butyrate, và tập luyện cơ xương.",
    "caution": "Xét nghiệm insulin đói và đường huyết đói cần nhịn ăn 8–12 giờ buổi sáng và trao đổi cùng bác sĩ nội tiết để đọc kết quả chuẩn xác.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiền tiểu đường và kháng insulin áp dụng thực dưỡng hiện đại thế nào?",
      "Hội chứng buồng trứng đa nang (PCOS) áp dụng thực dưỡng kiểm soát kháng insulin như thế nào?",
      "Tập kháng lực có giúp cải thiện kháng insulin hơn chỉ đi bộ không?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-063",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn và hiệu quả không?",
    "aliases": [
      "nhin an gian doan 16 8 thuc duong",
      "intermittent fasting và ăn gạo lứt",
      "nhịn ăn gián đoạn có tốt không"
    ],
    "short_answer": "Phiên bản nhẹ nhàng 12:12 đến 14:10 (ví dụ ăn trong khung 7h–17h hoặc 8h–18h, nghỉ ăn buổi tối) rất an toàn, khớp hoàn toàn với nhịp sinh học Đông – Tây Y; riêng 16:8 cần đảm bảo ăn đủ đạm/vi chất trong 2 bữa chính và KHÔNG phù hợp với nhiều nhóm đối tượng.",
    "answer": "Nhịn ăn gián đoạn theo nhịp sinh học sớm (early Time-Restricted Eating) giúp insulin có thời gian hạ thấp hoàn toàn, kích thích cơ chế tự thực (autophagy) và đốt mỡ dự trữ ban đêm.\nKết hợp chuẩn với Thực Dưỡng Hiện Đại: ưu tiên bỏ bữa ăn vặt đêm và ăn tối sớm trước 18h–19h (dễ chịu hơn nhiều so với nhịn sáng ăn khuya). Trong khung giờ ăn, bắt buộc vẫn phải đảm bảo đủ tổng đạm (1,0–1,2g/kg), chất xơ và vi chất để không mất cơ.",
    "caution": "KHÔNG áp dụng nhịn ăn gián đoạn cho: phụ nữ mang thai/cho con bú, trẻ em, người gầy yếu thiếu cân, người có tiền sử rối loạn ăn uống, người loét dạ dày cấp, hoặc người tiểu đường đang dùng insulin/sulfonylurea khi chưa có bác sĩ đồng ý.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "nhin-an-gian-doan-16-8-14-10-thuc-duong-hien-dai-cach-pha-nhin-dung-khoa-hoc",
      "duong-sinh-thuan-tu-nhien-theo-4-mua-xuan-ha-thu-dong-dong-tay-y"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Trong giờ nhịn ăn của 14:10 hay 16:8 có được uống trà gạo lứt rang, trà bancha không?",
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo cả Đông Y và khoa học giấc ngủ?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?"
    ],
    "priority": 86,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-064",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Trong giờ nhịn ăn của 14:10 hoặc 16:8 có được uống trà gạo lứt rang, trà bancha hay nước súp miso không?",
    "aliases": [
      "uong gi khi nhin an gian doan",
      "trà bancha có phá vỡ nhịn ăn không",
      "trà gạo lứt rang 16 8"
    ],
    "short_answer": "Nước lọc ấm, trà bancha loãng và trà gạo lứt rang (lọc bỏ bã, không đường) hầu như 0 calo nên không phá vỡ nhịn ăn; riêng súp miso, trà bình minh (có bột sắn dây) hay bột ngũ cốc đều có calo nên sẽ kết thúc pha nhịn ăn.",
    "answer": "Để duy trì trạng thái insulin thấp trong pha nhịn ăn, đồ uống được phép không chứa đường, sữa hay tinh bột hòa tan. Nếu bạn uống súp miso loãng vào buổi sáng thì vẫn rất nhẹ bụng cho tiêu hóa, nhưng về mặt sinh hóa calo nó được tính là bắt đầu khung giờ ăn. Nếu bị chóng mặt hoặc tụt huyết áp trong giờ nhịn, hãy ngừng nhịn ngay và ăn nhẹ ấm bụng.",
    "caution": "Người đau dạ dày không nên uống trà bancha đặc lúc bụng đói kéo dài.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "nhin-an-gian-doan-16-8-14-10-thuc-duong-hien-dai-cach-pha-nhin-dung-khoa-hoc",
      "canh-duong-sinh-5-loai-rau-cu-ngu-hanh-cong-dung-va-cach-dung"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn không?",
      "Trà Bình Minh uống khi nào tốt nhất và ai không nên uống?",
      "Người gầy yếu, thiếu máu, huyết áp thấp ăn thực dưỡng cần điều chỉnh ra sao?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-065",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Chứng 'ăn kiêng nhịn đói nhiều ngày' (water fasting / thanh lọc cực đoan) khác gì Thực Dưỡng Hiện Đại?",
    "aliases": [
      "nhin an thanh loc co tot khong",
      "water fasting chữa bệnh thực dưỡng",
      "thanh lọc cơ thể cực đoan"
    ],
    "short_answer": "Nhịn ăn kéo dài nhiều ngày không có giám sát y tế gây mất khối cơ, tụt huyết áp, rối loạn điện giải, sỏi mật và suy kiệt; Thực Dưỡng Hiện Đại không cổ xúy nhịn ăn cực đoan mà hỗ trợ cơ quan tự giải độc liên tục mỗi ngày bằng thức ăn sạch.",
    "answer": "Gan và thận của bạn làm nhiệm vụ thải độc 24/7. Để làm tốt việc đó, chúng cần liên tục nguồn axit amin (tạo glutathione), vitamin nhóm B, chất xơ kéo độc tố ra qua phân và nước ấm đào thải qua thận. Khi nhịn ăn dài ngày, cơ thể thiếu hụt chính những nguyên liệu này và rơi vào trạng thái stress dị hóa. Nếu muốn 'cho tiêu hóa nghỉ nhẹ' 1 ngày/tuần, chỉ cần ăn cháo gạo lứt rau củ thanh đạm, ấm áp.",
    "caution": "Tuyệt đối không tự ý nhịn ăn hoàn toàn trên 24 giờ khi đang mắc bệnh mạn tính, đang uống thuốc điều trị hoặc đang mang thai.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "hieu-dung-ve-thai-doc-detox-co-che-gan-pha-1-pha-2-thuc-duong-ho-tro"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Các món ăn thực dưỡng hỗ trợ giải độc gan tự nhiên theo góc nhìn sinh hóa?",
      "Thực dưỡng số 7 (chỉ ăn gạo lứt muối mè) có an toàn không?",
      "Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn không?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-066",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao phụ nữ tập nhịn ăn gián đoạn 16:8 kéo dài đôi khi bị rụng tóc, rối loạn kinh nguyệt hoặc khó ngủ?",
    "aliases": [
      "nhin an 16 8 bi mat kinh",
      "nữ giới nhịn ăn gián đoạn rụng tóc",
      "stress nội tiết phụ nữ"
    ],
    "short_answer": "Hệ nội tiết sinh sản của phụ nữ (trục hạ đồi – tuyến yên – buồng trứng) rất nhạy cảm với tình trạng thiếu năng lượng kéo dài; nhịn quá lâu kết hợp stress làm tăng cortisol, gây ức chế rụng trứng, rụng tóc và rối loạn giấc ngủ.",
    "answer": "Nếu phụ nữ thấy mất kinh, lạnh người, khó ngủ hoặc mệt mỏi sau vài tuần theo 16:8, hãy chuyển ngay về khung nhẹ 12:12 (ăn sáng đủ trong vòng 1–2 giờ sau khi dậy, ăn tối sớm trước 19h), tăng lại lượng tinh bột phức từ gạo lứt/yến mạch và chất béo tốt (hạt mè, óc chó, dầu ô-liu) cùng đạm sạch.",
    "caution": "Trễ kinh trên 2 tháng hoặc rụng tóc từng mảng cần khám bác sĩ phụ khoa và xét nghiệm tuyến giáp, ferritin sắt.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "nhin-an-gian-doan-16-8-14-10-thuc-duong-hien-dai-cach-pha-nhin-dung-khoa-hoc",
      "suc-khoe-mai-toc-mong-phong-rung-toc-sau-stress-dam-sat-kem-biotin"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn không?",
      "Phản ứng 'thải độc / chuyển hóa' khác gì dấu hiệu thiếu chất?",
      "Hội chứng buồng trứng đa nang (PCOS) áp dụng thực dưỡng kiểm soát kháng insulin như thế nào?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-067",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Sự khác biệt giữa mỡ nâu (tạo nhiệt) và mỡ trắng (tích trữ), ăn thực dưỡng có tác động gì không?",
    "aliases": [
      "mo nau va mo trang",
      "cách kích hoạt mỡ nâu giảm cân",
      "sinh nhiệt thực phẩm"
    ],
    "short_answer": "Mỡ trắng lưu trữ năng lượng dư (đặc biệt mỡ nội tạng), còn mỡ nâu đốt năng lượng sinh nhiệt; ăn uống thực dưỡng ấm nóng vừa phải với gừng, trà xanh/bancha giàu catechin, vận động và ngủ mát hỗ trợ nhẹ quá trình chuyển hóa này.",
    "answer": "Dù người trưởng thành chỉ có lượng nhỏ mỡ nâu quanh cổ và xương đòn, việc duy trì lối sống năng động, ngủ trong phòng thoáng mát dễ chịu, dùng gia vị ấm (gừng, nghệ) và polyphenol từ trà bancha giúp cơ thể linh hoạt chuyển hóa năng lượng (metabolic flexibility) tốt hơn so với ngồi lâu trong phòng điều hòa kín và ăn đồ lạnh nhiều đường.",
    "caution": "Tác động của gia vị và trà lên tốc độ đốt mỡ khá nhỏ; nền tảng vẫn là tổng năng lượng cân đối và vận động đều đặn.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "lo-trinh-14-ngay-chuyen-sang-bep-thuc-duong-hien-dai-khong-soc-tieu-hoa"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
      "Tập kháng lực có giúp cải thiện kháng insulin hơn chỉ đi bộ không?",
      "Trà gạo lứt rang, trà Bancha và trà đậu đen xanh lòng: cách pha và thời điểm uống?"
    ],
    "priority": 74,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-068",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Khả năng 'linh hoạt chuyển hóa' (Metabolic Flexibility) là gì và ăn thực dưỡng giúp cải thiện ra sao?",
    "aliases": [
      "linh hoat chuyen hoa la gi",
      "metabolic flexibility thực dưỡng",
      "chuyển đổi đốt đường sang đốt mỡ"
    ],
    "short_answer": "Linh hoạt chuyển hóa là khả năng cơ thể dễ dàng chuyển từ đốt glucose (sau bữa ăn) sang đốt mỡ dự trữ (khi xa bữa ăn); ăn thực dưỡng không ăn vặt đường liên tục kết hợp vận động giúp phục hồi năng lực này.",
    "answer": "Người có linh hoạt chuyển hóa kém luôn cảm thấy đói cồn cào, cáu gắt ('hangry') chỉ sau bữa ăn 2–3 giờ vì cơ thể 'nghiện' nguồn đường mới và không mở được kho mỡ dự trữ (do insulin luôn cao).\nThực Dưỡng Hiện Đại cải thiện điều này trong 3–4 tuần bằng cách: giữ 3 bữa chính cân bằng carb phức + đạm + béo tốt, tránh ăn vặt ngọt giữa bữa và để cơ thể nghỉ ăn tối thiểu 12 tiếng qua đêm.",
    "caution": "Người tiểu đường đang dùng insulin hoặc sulfonylurea cần phối hợp bác sĩ khi kéo dài khoảng nghỉ giữa các bữa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Tại sao buổi tối đói muốn ăn vặt đồ ngọt? Cách xử trí cơn thèm đường?",
      "Chỉ số HOMA-IR là gì và làm thế nào để giảm kháng insulin?",
      "Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn không?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-069",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Món cơm gạo lứt nguội (chứa tinh bột kháng RS3) giảm bao nhiêu calo hấp thu so với cơm nóng?",
    "aliases": [
      "com nguoi gao lut tinh bot khang",
      "tinh bột kháng rs3 giảm calo",
      "ăn cơm nguội giảm đường huyết"
    ],
    "short_answer": "Khi cơm gạo lứt được làm nguội mát 12 giờ (trong tủ lạnh <4°C) rồi hâm ấm nhẹ, một phần tinh bột kết tinh lại thành tinh bột kháng (RS3) không bị ruột non tiêu hóa ngay — giúp giảm nhẹ đỉnh đường huyết và nuôi lợi khuẩn đại tràng.",
    "answer": "Tác dụng giảm calo trực tiếp của tinh bột kháng chỉ ở mức khiêm tốn (khoảng 10–15% tùy giống gạo), nhưng lợi ích lớn nhất nằm ở 'chỉ số no' và việc nuôi vi khuẩn sinh butyrate ở đại tràng — chất chuyển hóa trực tiếp cải thiện độ nhạy insulin.\nQuy tắc an toàn thực phẩm bắt buộc: làm nguội nhanh cơm sau khi nấu (không để nhiệt độ phòng quá 2 giờ), bảo quản hộp kín ngăn mát <4°C tối đa 2–3 ngày và hâm nóng kỹ trước khi ăn.",
    "caution": "Tránh để cơm nguội ở ngoài trời nóng ẩm qua đêm vì vi khuẩn Bacillus cereus có thể sinh độc tố chịu nhiệt gây ngộ độc tiêu hóa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "gao-lut-dinh-duong-phuc-tho-1kg"
    ],
    "article_slugs": [
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết như thế nào?",
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột?",
      "Ăn cơm gạo lứt giảm cân có hiệu quả thật không?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-070",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Có phải 'ăn béo gây béo' không? Vai trò của chất béo không bão hòa trong thực dưỡng đối với cân nặng?",
    "aliases": [
      "an chat beo tot co beo khong",
      "dầu mè hạt óc chó giảm cân",
      "chất béo không bão hòa chuyển hóa"
    ],
    "short_answer": "Không hoàn toàn. Thủ phạm chính gây tích mỡ nội tạng là thừa tổng calo kết hợp đường tinh luyện và chất béo trans; một lượng vừa đủ chất béo tốt (mè, ô-liu, hạt lanh, cá béo) giúp no lâu, ổn định đường huyết và giảm thèm đồ ngọt.",
    "answer": "Các chế độ ăn 'kiêng sạch 100% chất béo' (low-fat) thường khiến người ăn nhanh đói và vô tình bù bằng thật nhiều cơm/bánh ngọt tinh chế — kết quả là tăng cân và tăng triglyceride. Thực Dưỡng Hiện Đại giữ chất béo lành mạnh ở mức khoảng 20–30% năng lượng hằng ngày từ nguồn tự nhiên chưa tinh luyện (hạt nguyên, dầu ép lạnh lượng nhỏ, cá nhỏ).",
    "caution": "Dù là chất béo tốt thì 1g vẫn cung cấp 9 kcal (gấp đôi tinh bột/đạm), nên vẫn cần đong khẩu phần vừa đủ.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "dau-dua-ep-lanh-nguyen-chat-su-that-khoa-hoc-va-lieu-dung-an-toan"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt và dầu thế nào?",
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng tỷ lệ Omega-6/Omega-3?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-071",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Người có hội chứng chuyển hóa có nên ăn sáng với cháo yến mạch không hay bỏ bữa sáng?",
    "aliases": [
      "hoi chung chuyen hoa an sang gi",
      "cháo yến mạch cho người kháng insulin",
      "có nên bỏ bữa sáng giảm cân"
    ],
    "short_answer": "Một bữa sáng cân bằng gồm yến mạch nguyên hạt nấu kèm hạt chia/đậu phụ/trứng (có đủ đạm và béo tốt) giúp ổn định đường huyết cả ngày tốt hơn so với ăn sáng bằng bún phở trắng hay bỏ bữa rồi ăn bù khuya.",
    "answer": "Nếu chỉ ăn cháo yến mạch loãng không đạm, bạn sẽ đói lại sau 2 giờ. Cách nâng cấp bát cháo sáng chuẩn Thực Dưỡng Hiện Đại: nấu 30–40g yến mạch cán dẹt + 1 thìa hạt chia + rắc hạt bí/óc chó + ăn kèm 1 quả trứng luộc hoặc 1 chén súp miso đậu phụ.",
    "caution": "Tránh các gói yến mạch ăn liền hương vị mật ong/sữa/trái cây sấy có nhiều đường.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-duong-cho-dan-van-phong-chong-buon-ngu-sau-an-trua-food-coma"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Người tiểu đường ăn thực dưỡng có dùng được yến mạch nguyên hạt, hạt kê, diêm mạch?",
      "Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn không?",
      "Hội chứng chuyển hóa là gì và Thực Dưỡng Hiện Đại tác động vào 5 tiêu chí thế nào?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-072",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Cân bằng hệ vi sinh đường ruột (Gut Microbiome) giúp giảm cân và giảm đề kháng insulin như thế nào?",
    "aliases": [
      "he vi sinh duong ruot giam can",
      "loi khuan giup giam mo bung",
      "scfa butyrate khang insulin"
    ],
    "short_answer": "Khi bạn nuôi lợi khuẩn bằng chất xơ đa dạng (từ gạo lứt, đậu hạt, rau củ) và thực phẩm lên men (miso, tamari), lợi khuẩn sinh ra axit béo chuỗi ngắn (SCFA) kích thích tiết GLP-1 tự nhiên — giúp tăng cảm giác no và cải thiện độ nhạy insulin.",
    "answer": "Các nghiên cứu so sánh hệ vi sinh giữa người mảnh mai và người béo phì cho thấy người có chế độ ăn đa dạng trên 30 loại thực vật mỗi tuần có mật độ vi khuẩn Akkermansia muciniphila và vi khuẩn sinh butyrate cao hơn rõ rệt. Thay vì chỉ ăn quanh quẩn 1 loại rau và gạo lứt muối mè, Thực Dưỡng Hiện Đại khuyến khích xoay vòng các loại đậu, củ rễ, rau lá xanh và nấm mỗi tuần.",
    "caution": "Tránh lạm dụng men vi sinh trôi nổi không rõ chủng loại; thức ăn toàn phần đa dạng vẫn là cách nuôi hệ vi sinh bền vững nhất.",
    "product_handles": [
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml",
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-pham-len-men-tu-nhien-tuong-dau-den-va-he-vi-sinh-duong-ruot"
    ],
    "book_slugs": [
      "thuc-duong-phuc-hoi-tieu-hoa"
    ],
    "follow_ups": [
      "Mối liên hệ giữa thực phẩm lên men tự nhiên và hệ vi sinh đường ruột là gì?",
      "Chống viêm mạn tính bằng chế độ ăn thực dưỡng hoạt động như thế nào?",
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-073",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Uống trà xanh hoặc trà bancha có thật sự hỗ trợ giảm cân và kiểm soát đường huyết không?",
    "aliases": [
      "tra xanh giam can",
      "uống trà bancha giảm mỡ",
      "egcg trà bancha chuyển hóa"
    ],
    "short_answer": "Catechin (EGCG) và polyphenol trong trà xanh/bancha hỗ trợ nhẹ tăng oxy hóa chất béo và chống oxy hóa mạch máu, nhưng không thay thế được chế độ ăn thâm hụt calo và vận động — xem như thức uống không đường thay thế nước ngọt.",
    "answer": "Trà bancha/kukicha (trà lá già và cành 3 năm) có lợi thế vượt trội so với trà xanh non là rất ít caffeine nên uống được cả ngày mà ít gây hồi hộp mất ngủ, đồng thời vẫn giữ nhiều khoáng chất và polyphenol hỗ trợ tiêu hóa sau bữa ăn.",
    "caution": "Không uống trà xanh hoặc trà bancha quá đặc ngay khi vừa ăn thực phẩm giàu sắt thực vật (chất tannin trong trà làm giảm nhẹ hấp thu sắt); hãy uống cách bữa ăn 30–60 phút.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "canh-duong-sinh-5-loai-rau-cu-ngu-hanh-cong-dung-va-cach-dung"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Trà gạo lứt rang, trà Bancha và trà đậu đen xanh lòng: cách pha và thời điểm uống?",
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Đồ uống thực dưỡng tốt cho hệ tim mạch gồm những loại nào?"
    ],
    "priority": 77,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-074",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao phụ nữ mắc PCOS (buồng trứng đa nang) rất khó giảm cân dù ăn rất ít? Thực dưỡng tháo gỡ thế nào?",
    "aliases": [
      "pcos kho giam can",
      "buồng trứng đa nang ăn ít vẫn béo",
      "giảm cân pcos thực dưỡng"
    ],
    "short_answer": "Insulin cao mạn tính ở người PCOS liên tục gửi tín hiệu 'tích mỡ, khóa kho đốt mỡ'; giải pháp không phải là nhịn đói thêm mà là ăn đủ đạm sạch, giảm tinh bột tinh chế, thêm chất béo tốt, ngủ đủ và tập kháng lực để hạ insulin nền.",
    "answer": "Áp dụng mô hình đĩa ăn 1/2 rau xanh + 1/4 đạm (đậu phụ, đậu hạt, cá, trứng) + 1/4 ngũ cốc lứt tím than/yến mạch giúp hạ đỉnh đường máu và giảm mức androgen dư thừa. Đồng thời bổ sung chất béo chống viêm (hạt lanh xay, óc chó, dầu ô-liu) và giữ giờ ăn tối sớm trước 19h.",
    "caution": "Người PCOS nên xét nghiệm thêm HbA1c, lipid máu và tuyến giáp để xử lý đồng bộ các rối loạn chuyển hóa đi kèm.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "buong-trung-da-nang-pcos-khang-insulin-tinh-bot-cham-dau-hat"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Hội chứng buồng trứng đa nang (PCOS) áp dụng thực dưỡng kiểm soát kháng insulin như thế nào?",
      "Chỉ số HOMA-IR là gì và làm thế nào để giảm kháng insulin?",
      "Tại sao phụ nữ tập nhịn ăn gián đoạn 16:8 kéo dài đôi khi bị rối loạn kinh nguyệt?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-075",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tỷ lệ vòng eo / chiều cao (WHtR) đánh giá nguy cơ tim mạch – chuyển hóa chuẩn hơn cân nặng thế nào?",
    "aliases": [
      "ty le vong eo chieu cao",
      "whtr đánh giá mỡ bụng",
      "cách tự đo nguy cơ chuyển hóa tại nhà"
    ],
    "short_answer": "Quy tắc đơn giản dễ nhớ nhất từ y học dự phòng: giữ vòng eo của bạn NHỎ HƠN MỘT NỬA CHIỀU CAO (WHtR < 0,5). Ví dụ cao 160 cm thì vòng eo lý tưởng nên dưới 80 cm.",
    "answer": "Chỉ số này loại bỏ được nhược điểm của BMI khi áp dụng cho người Việt Nam có khung xương nhỏ nhưng dễ tích mỡ bụng. Khi áp dụng Thực Dưỡng Hiện Đại và vận động, hãy đo lại vòng eo ngang rốn mỗi 4 tuần — đây là thước đo trung thực nhất cho việc giảm mỡ nội tạng.",
    "caution": "Phụ nữ mang thai hoặc người có bệnh lý cổ trướng, u ổ bụng không dùng chỉ số này để đánh giá mỡ thừa.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Chỉ số BMI và vòng eo bao nhiêu ở người Việt Nam được xem là thừa cân?",
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
      "Hội chứng chuyển hóa là gì và Thực Dưỡng Hiện Đại tác động thế nào?"
    ],
    "priority": 75,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-076",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Đường lỏng (trà sữa, nước ngọt, nước ép trái cây đóng hộp) hại chuyển hóa hơn đường rắn như thế nào?",
    "aliases": [
      "duong long hai gan",
      "nước ép trái cây có béo không",
      "trà sữa gây kháng insulin"
    ],
    "short_answer": "Đường lỏng không có chất xơ và không cần nhai nên đi thẳng vào ruột non và tràn về gan chỉ trong vài phút, kích hoạt tích mỡ tại gan, tăng vọt triglyceride, tăng acid uric và hầu như không kích hoạt tín hiệu no.",
    "answer": "Uống 1 ly nước ép cam vắt 3–4 quả vẫn nạp trọn 25–30g đường fructose/glucose nhưng lại vứt bỏ toàn bộ múi xơ giúp làm chậm hấp thu. Do đó, cắt bỏ 100% đường lỏng (thay bằng nước lọc ấm, trà gạo lứt rang, trà bancha, trà đậu đen rang) là bước đầu tiên mang lại kết quả giảm mỡ bụng và hạ đường huyết ngoạn mục nhất.",
    "caution": "Kể cả nước ép rau củ nếu ép quá nhiều củ ngọt (cà rốt, củ dền) và bỏ bã cũng vẫn có thể đẩy đường huyết tăng nhanh ở người tiểu đường.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "nghe-thuat-doc-nhan-thanh-phan-thuc-pham-30-giay-duong-an-natri"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Đường tinh luyện và thực phẩm siêu chế biến tác động thế nào đến môi trường viêm?",
      "Trái cây và đồ ngọt tự nhiên: người tiểu đường ăn thực dưỡng dùng sao cho an toàn?",
      "Người gan nhiễm mỡ không do rượu ăn thực dưỡng hiện đại có cải thiện không?"
    ],
    "priority": 85,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-077",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Ăn thực dưỡng có giúp giảm chứng ngủ ngáy, ngưng thở khi ngủ (OSA) ở người thừa cân không?",
    "aliases": [
      "ngu ngay ngung tho khi ngu giam can",
      "osa ăn thực dưỡng",
      "giảm mỡ cổ giảm ngáy ngủ"
    ],
    "short_answer": "Có tác động gián tiếp rất tích cực: giảm 10% cân nặng thừa nhờ Thực Dưỡng Hiện Đại giúp giảm lượng mỡ chèn ép đường thở vùng hầu họng, từ đó làm giảm rõ rệt tần suất ngáy và độ nặng cơn ngưng thở khi ngủ.",
    "answer": "Ngưng thở khi ngủ (OSA) gây thiếu oxy từng đợt ban đêm, làm tăng vọt cortisol và huyết áp sáng — là nguyên nhân thầm lặng khiến đường huyết và huyết áp cực kỳ khó kiểm soát. Giảm cân lành mạnh, ăn tối nhẹ trước 19h và tránh rượu bia buổi tối là 3 hỗ trợ thiết thực nhất bên cạnh điều trị chuyên khoa (như máy thở CPAP khi có chỉ định).",
    "caution": "Ngáy to kèm ngừng thở, thức dậy mệt mỏi đau đầu và buồn ngủ ngày cần đi khám đo đa ký giấc ngủ tại bệnh viện.",
    "product_handles": [
      "gao-lut-den-huyen-ngoc-2kg",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "mat-ngu-man-tinh-nhip-sinh-hoc-tryptophan-magie-gaba-thuc-duong"
    ],
    "book_slugs": [
      "thuc-duong-can-bang-noi-tiet"
    ],
    "follow_ups": [
      "Căng thẳng kéo dài và thiếu ngủ làm đường huyết tăng thế nào?",
      "Người béo phì ăn thực dưỡng hiện đại giảm mỡ nội tạng vùng bụng như thế nào?",
      "Thực dưỡng hiện đại hỗ trợ người mất ngủ mạn tính theo cơ chế nào?"
    ],
    "priority": 75,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-078",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao khi ăn quá ít calo kéo dài cơ thể lại hay thấy lạnh tay chân và rụng tóc?",
    "aliases": [
      "an thuc duong bi lanh tay chan",
      "ăn kiêng rụng tóc",
      "tụt chuyển hóa tuyến giáp"
    ],
    "short_answer": "Thiếu năng lượng kéo dài khiến tuyến giáp giảm chuyển đổi hormone T4 thành T3 hoạt động (để tiết kiệm năng lượng cho sinh tồn), làm chậm nhịp chuyển hóa, lạnh tứ chi, mệt mỏi và đẩy nang tóc vào pha rụng.",
    "answer": "Đây là phản ứng 'bật chế độ tiết kiệm pin' của cơ thể. Ngoài ra, rụng tóc còn có thể do thiếu đạm, sắt (ferritin), kẽm hoặc Vitamin B12 khi ăn thực dưỡng đơn điệu. Giải pháp đúng là nâng lại lượng calo hợp lý từ ngũ cốc lứt, bổ sung đủ đạm sạch, đậu hạt, mè đen, rau củ ấm có chút gừng và làm xét nghiệm kiểm tra ferritin, TSH, B12.",
    "caution": "Nếu triệu chứng lạnh người, da khô, tăng cân dù ăn ít kèm rụng tóc kéo dài, cần đi khám chuyên khoa nội tiết kiểm tra suy giáp.",
    "product_handles": [
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi",
      "me-den-huu-co-c-lavie-vn-200g",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "suc-khoe-mai-toc-mong-phong-rung-toc-sau-stress-dam-sat-kem-biotin",
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Phản ứng 'thải độc / chuyển hóa' khác gì dấu hiệu thiếu chất?",
      "Ăn thực dưỡng lâu dài có nguy cơ thiếu hụt những vi chất nào nhất?",
      "Người bị suy giáp (Hashimoto) và cường giáp (Basedow) ăn rong biển cần lưu ý gì?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-079",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Tại sao có người ăn thực dưỡng bị đầy hơi, béo giả do giữ nước khi ăn nhiều tương tamari và mơ muối?",
    "aliases": [
      "an thuc duong bi phu giu nuoc",
      "ăn mặn tương tamari tăng cân",
      "giữ nước natri"
    ],
    "short_answer": "Ăn mặn (nhiều muối biển, tương tamari, miso đậm, mơ muối) làm cơ thể tích tụ Natri kéo theo giữ nước ngoại bào khiến mặt hơi sưng và kim cân nhích lên 1–2 kg 'giả' dù không hề tăng mỡ.",
    "answer": "Một gram Natri dư có thể giữ lại hàng trăm ml nước trong mô. Khắc phục nhanh trong vài ngày: nêm nhạt trở lại, tăng rau củ quả giàu Kali (rau lá xanh, củ cải trắng, bí đao) giúp thận đẩy bớt Natri ra ngoài, và uống đủ nước ấm để cân bằng áp suất thẩm thấu.",
    "caution": "Phù nề hai mắt cá chân ấn lõm kéo dài không liên quan đến bữa mặn cần đi khám ngay để kiểm tra tim, thận và gan.",
    "product_handles": [
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "muoi-hong-himalaya-va-khuyen-nghi-duoi-5g-natri-moi-ngay-who"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Tương Tamari, Miso và Mơ muối có nhiều muối — người tăng huyết áp có dùng được không?",
      "Uống nước trong thực dưỡng: quan niệm 'uống ít nước' có đúng không?",
      "Muối mè (Gomasio) có thay thế hoàn toàn muối ăn cho người tim mạch không?"
    ],
    "priority": 77,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-080",
    "topic": "Giảm cân & Chuyển hóa",
    "question": "Thử nghiệm lâm sàng nào uy tín nhất hiện nay ủng hộ chế độ ăn thực dưỡng hiện đại trong kiểm soát chuyển hóa?",
    "aliases": [
      "nghien cuu khoa hoc thuc duong",
      "thử nghiệm madiab ma-pi 2",
      "bằng chứng tây y thực dưỡng"
    ],
    "short_answer": "Nổi bật nhất là chuỗi thử nghiệm lâm sàng ngẫu nhiên có đối chứng MADIAB (2014–2015, đăng trên Nutrition & Metabolism và BMJ Open Diabetes Research & Care) cùng hàng loạt nghiên cứu thuần tập về chế độ ăn thực vật toàn phần (Whole-Food Plant-Based).",
    "answer": "Trong thử nghiệm MADIAB trên 51 bệnh nhân tiểu đường tuýp 2 kéo dài 21 ngày, chế độ ăn thực dưỡng Ma-Pi 2 (giàu ngũ cốc nguyên cám, đậu hạt, rau củ, mè, thực phẩm lên men, không đường tinh luyện, không chất béo bão hòa) giúp giảm vượt trội đường huyết đói, sau ăn, HbA1c, LDL-C, BMI, vòng eo và chỉ số viêm IGF-1 so với nhóm đối chứng.\nLưu ý khoa học: hạn chế của MADIAB là thời gian theo dõi ngắn (21 ngày) và cỡ mẫu nhỏ, do đó Thực Dưỡng Hiện Đại kết hợp thêm hiểu biết từ các nghiên cứu dài hạn hàng chục năm của chế độ Địa Trung Hải, DASH và WCRF để bù đắp vi chất (như B12, D3, Omega-3).",
    "caution": "Khoa học dinh dưỡng luôn nhấn mạnh cá thể hóa: không có một thực đơn duy nhất hoàn hảo cho mọi bệnh lý cùng lúc.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg",
      "nuoc-tuong-huu-co-it-muoi-joyspring-210ml"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "gao-lut-nguyen-cam-va-gao-trang-khac-nhau-the-nao"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Thực dưỡng là gì và Thực Dưỡng Hiện Đại khác gì thực dưỡng cổ điển?",
      "Thực dưỡng số 7 (chỉ ăn gạo lứt muối mè) có an toàn không?",
      "Người tiểu đường tuýp 2 ăn gạo lứt có làm tăng đường huyết không?"
    ],
    "priority": 87,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-081",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Gợi ý thực đơn 1 ngày chuẩn Thực Dưỡng Hiện Đại cho người tiểu đường tuýp 2 (khoảng 1.500 kcal)?",
    "aliases": [
      "thuc don 1 ngay cho nguoi tieu duong",
      "thực đơn gạo lứt tiểu đường",
      "ăn gì 3 bữa tiểu đường thực dưỡng"
    ],
    "short_answer": "Sáng: cháo yến mạch + 1 trứng luộc + rau cải hấp; Trưa: 3/4 chén cơm gạo lứt tím than trộn đậu đỏ + đậu phụ áp chảo tamari + đĩa lớn bông cải/đậu bắp; Phụ: 25g hạt óc chó + 1 quả ổi; Tối (trước 19h): 1/2 chén cơm lứt + cá nhỏ hấp gừng + canh rau củ.",
    "answer": "Cơ cấu này đảm bảo khoảng 110–130g carbohydrate phức giàu chất xơ (~30g chất xơ/ngày), ~75–85g đạm sạch và ~45–50g chất béo tốt không bão hòa. Luôn ăn theo thứ tự: rau xanh trước → đạm và chất béo → cơm gạo lứt sau cùng, nhai chậm và đi bộ nhẹ 15 phút sau bữa trưa/tối.",
    "caution": "Điều chỉnh lượng cơm lên hoặc xuống tùy chiều cao, mức độ vận động và chỉ số đường huyết đo sau ăn 2 giờ của riêng bạn.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?",
      "Ăn theo thứ tự rau xanh trước, đạm giữa, cơm gạo lứt sau giúp giảm đỉnh đường huyết thế nào?",
      "Đi bộ nhẹ sau ăn bao nhiêu phút là tối ưu để tiêu thụ glucose?"
    ],
    "priority": 90,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-082",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người đang uống thuốc Metformin ăn thực dưỡng cần lưu ý tương tác nào với Vitamin B12 và hệ tiêu hóa?",
    "aliases": [
      "thuoc metformin va thuc duong",
      "uống metformin ăn gạo lứt",
      "metformin gây đầy hơi thiếu b12"
    ],
    "short_answer": "Metformin an toàn đi kèm Thực Dưỡng Hiện Đại nhưng có 2 điểm cần lưu ý: (1) Dùng lâu năm dễ giảm hấp thu Vitamin B12 (nhất là người ăn ít đạm động vật), (2) Giai đoạn đầu tăng chất xơ nhanh kết hợp metformin có thể gây đầy hơi, đi lỏng nhẹ.",
    "answer": "Metformin là thuốc nền tảng điều trị tiểu đường tuýp 2 và kháng insulin. Khi kết hợp với Thực Dưỡng Hiện Đại: hãy uống Metformin ngay sau bữa ăn để giảm kích ứng tiêu hóa, tăng chất xơ gạo lứt từ từ trong 3–4 tuần và xét nghiệm Vitamin B12 máu mỗi năm một lần (bổ sung viên uống B12 nếu dưới ngưỡng tối ưu).",
    "caution": "Không tự ý ngưng Metformin khi chưa có chỉ định của bác sĩ điều trị.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "thieu-mau-thieu-sat-tay-chan-lanh-dau-lang-do-azuki-nep-cam"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Biến chứng thần kinh ngoại biên ở người tiểu đường và lưu ý Vitamin B12?",
      "Dấu hiệu thiếu Vitamin B12 ở người ăn thực dưỡng thuần chay và cách bổ sung?",
      "Quá trình chuyển đổi sang ăn thực dưỡng đúng lộ trình 4 tuần như thế nào?"
    ],
    "priority": 86,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-083",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người đang dùng thuốc tiểu đường nhóm SGLT2i (Jardiance, Forxiga) ăn thực dưỡng có lưu ý gì về nước và tinh bột?",
    "aliases": [
      "thuoc sglt2i an thuc duong",
      "jardiance forxiga ăn gạo lứt",
      "mất nước khi uống thuốc tiểu đường mới"
    ],
    "short_answer": "Nhóm SGLT2i thải đường qua nước tiểu nên cần uống ĐỦ nước ấm mỗi ngày (tránh mất nước, hạ huyết áp tư thế) và TUYỆT ĐỐI không ăn kiêng cắt sạch tinh bột kiểu Keto vì dễ gây nhiễm toan ceton đẳng đường máu.",
    "answer": "Thuốc SGLT2i mang lại lợi ích bảo vệ tim và thận rất lớn ở người tiểu đường. Khi dùng thuốc này, Thực Dưỡng Hiện Đại là lựa chọn lý tưởng vì vẫn cung cấp lượng tinh bột phức an toàn (~100–130g/ngày từ gạo lứt, đậu hạt, rau củ) giúp ngăn chặn phản ứng sinh ceton bất thường. Luôn nhớ uống đủ nước và giữ vệ sinh vùng kín sạch khô.",
    "caution": "Tạm ngưng nhóm thuốc này và liên hệ bác sĩ nếu chuẩn bị phẫu thuật lớn, bị nôn ói mất nước nặng hoặc nhịn ăn kéo dài.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Ăn thực dưỡng có nên cắt hoàn toàn tinh bột (Keto) để giảm cân nhanh không?",
      "Uống nước trong thực dưỡng: quan niệm 'uống ít nước' có đúng không?",
      "Người tiểu đường bị ốm sốt, cảm cúm nên ăn thực dưỡng mềm ra sao?"
    ],
    "priority": 85,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-084",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người đang tiêm hoặc uống thuốc nhóm GLP-1 (Ozempic, Rybelsus) kết hợp Thực Dưỡng Hiện Đại cần chú ý gì?",
    "aliases": [
      "ozempic an thuc duong",
      "glp-1 ăn gạo lứt bị đầy bụng",
      "chống mất cơ khi dùng thuốc giảm cân"
    ],
    "short_answer": "Thuốc GLP-1 làm chậm rỗng dạ dày và giảm mạnh cảm giác thèm ăn; khi kết hợp Thực Dưỡng Hiện Đại cần ưu tiên ăn ĐẠM SẠCH trước trong mỗi bữa nhỏ (để ngừa mất cơ), chọn cơm mềm ít thô cứng và tránh đồ chiên béo gây buồn nôn.",
    "answer": "Vì thuốc làm bạn nhanh no, nếu lấp đầy dạ dày bằng quá nhiều cơm gạo lứt hoặc rau thô khó tiêu, bạn sẽ dễ buồn nôn, đầy bụng và bị thiếu hụt nghiêm trọng protein dẫn đến mất cơ bắp nhanh.\nHãy chia 3–4 bữa nhỏ ấm mềm, ưu tiên đậu phụ non, đậu lăng nhừ, cá trắng hấp, trứng sạch kết hợp lượng nhỏ cơm gạo lứt mềm và nhai kỹ.",
    "caution": "Uống đủ nước ấm để phòng táo bón và báo bác sĩ nếu nôn ói kéo dài hoặc đau bụng dữ dội lan ra sau lưng.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "dinh-duong-phuc-hoi-sau-om-day-sau-phau-thuat-mem-am-phu-chinh"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Làm sao phân biệt giữa 'ăn thực dưỡng giảm mỡ' và 'ăn kiêng cực đoan làm mất cơ'?",
      "Cách kết hợp đạm thực vật hoàn chỉnh để đủ 9 axit amin thiết yếu?",
      "Người đau dạ dày, viêm loét hang vị ăn cơm gạo lứt cứng có sao không?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-085",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người đang uống thuốc Acarbose (ức chế enzyme phân giải tinh bột) ăn cơm gạo lứt bị đầy hơi xì hơi nhiều thì làm sao?",
    "aliases": [
      "uong acarbose day hoi",
      "thuốc glucobay ăn gạo lứt",
      "đầy bụng khi dùng thuốc tiểu đường"
    ],
    "short_answer": "Cơ chế của Acarbose là đẩy một phần tinh bột chưa tiêu hóa xuống đại tràng cho vi khuẩn lên men, nên kết hợp lượng lớn gạo lứt/đậu nguyên vỏ dễ tăng sinh khí; hãy ngâm đậu/gạo kỹ, tăng chất xơ từ từ và ưu tiên rau lá xanh mềm.",
    "answer": "Cảm giác đầy hơi thường giảm dần sau 2–4 tuần khi hệ vi sinh ruột thích nghi. Tuy nhiên, nếu dùng Acarbose và bị hạ đường huyết bất ngờ, lưu ý quan trọng là phải xử trí bằng đường đơn GLUCOSE nguyên chất (kẹo/viên glucose) — vì Acarbose chặn phân giải đường ăn thông thường (sucrose) và tinh bột.",
    "caution": "Báo bác sĩ nội tiết nếu tình trạng đầy bụng tiêu chảy kéo dài gây khó chịu nhiều trong sinh hoạt.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg",
      "bot-nem-tao-bien-hu-350gr"
    ],
    "article_slugs": [
      "hoi-chung-ruot-kich-thich-ibs-thuc-duong-chat-xo-hoa-tan-low-fodmap"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách ngâm, ủ nảy mầm gạo lứt và đậu để phân giải axit phytic, giảm đầy bụng?",
      "Hội chứng ruột kích thích (IBS) và đầy hơi khi mới ăn ngũ cốc nguyên cám?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?"
    ],
    "priority": 78,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-086",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường nên chọn trái cây gì ít làm tăng đường huyết nhất theo Thực Dưỡng Hiện Đại?",
    "aliases": [
      "trai cay cho nguoi tieu duong",
      "ăn ổi bưởi táo xanh tiểu đường",
      "hoa quả gi thấp"
    ],
    "short_answer": "Ưu tiên nhóm quả mọng (việt quất, dâu tây), ổi, bưởi, táo xanh nguyên vỏ, lê nhỏ, thanh long trắng và bơ sáp — ăn nguyên múi với lượng 80–100g/lần ngay sau bữa chính hoặc kèm vài hạt hạnh nhân.",
    "answer": "Những loại trái cây này có chỉ số GI thấp (25–45), giàu chất xơ pectin và polyphenol bảo vệ mạch máu. Cần hạn chế tối đa nhóm quá ngọt hoặc ít xơ như sầu riêng, xoài chín mềm, mít, nhãn, vải, chôm chôm, nho ngọt và trái cây sấy khô tẩm đường.",
    "caution": "Không ăn trái cây ép nước lọc bã và không ăn quá 2 phần trái cây nhỏ mỗi ngày.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "mat-dua-nuoc-co-dac-va-duong-mia-huu-co-giai-phap-tao-ngot-tu-nhien"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Trái cây và đồ ngọt tự nhiên: người tiểu đường ăn thực dưỡng dùng sao cho an toàn?",
      "Đường lỏng hại chuyển hóa hơn đường rắn như thế nào?",
      "Chỉ số đường huyết (GI) và tải lượng đường huyết (GL) khác nhau thế nào?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-087",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Đậu nành đen, đậu xanh nguyên vỏ, đậu đỏ nhỏ (xích tiểu đậu), đậu gà: loại đậu nào tốt nhất cho đường huyết?",
    "aliases": [
      "dau nao tot cho tieu duong",
      "xích tiểu đậu đậu gà đậu đen tiểu đường",
      "so sánh các loại đậu thực dưỡng"
    ],
    "short_answer": "Cả 4 loại đậu đều thuộc nhóm chỉ số GI rất thấp (20–35) và giàu chất xơ hòa tan giúp kiểm soát đường huyết vượt trội; đậu đen xanh lòng và xích tiểu đậu nổi trội về chất chống oxy hóa, còn đậu gà và đậu lăng giàu đạm dễ nấu.",
    "answer": "Xoay vòng các loại đậu mỗi tuần giúp hệ vi sinh đường ruột đa dạng hơn. Lưu ý khi nấu: ngâm kỹ 12 giờ, bỏ nước ngâm và nấu chín mềm cùng chút phổ tai (nếu không bị bệnh tuyến giáp) để giảm oligosaccharide gây đầy bụng. Không nấu đậu thành chè ngọt bỏ đường.",
    "caution": "Người tiểu đường vẫn cần tính khoảng 15–20g tinh bột cho mỗi 1/2 chén đậu nấu chín vào khẩu phần bữa ăn.",
    "product_handles": [
      "xich-tieu-dau-song-1-kg",
      "dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g"
    ],
    "article_slugs": [
      "khoa-hoc-ngam-nay-mam-nau-cham-dau-hat-giam-axit-phytic-lectin-het-day-hoi"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Món cơm gạo lứt trộn đậu lăng, đậu gà hay xích tiểu đậu: tỷ lệ tối ưu?",
      "Xích tiểu đậu và bí đỏ trong thực dưỡng có thật sự tốt cho người tiểu đường?",
      "Người bị bệnh Gout ăn đậu hạt có làm bùng phát cơn gout không?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-088",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Cách làm bánh gạo lứt ăn vặt tại nhà không đường phù hợp cho người tiểu đường và giảm cân?",
    "aliases": [
      "banh gao lut khong duong",
      "ăn vặt thực dưỡng giảm cân",
      "bánh gạo lứt mè đen"
    ],
    "short_answer": "Trộn cơm gạo lứt tím than/đỏ nấu dẻo với mè đen rang, hạt bí, chút dầu mè và xíu muối biển, ép dẹt mỏng rồi áp chảo không dầu hoặc nướng giòn ở nhiệt độ vừa (150–160°C) — ăn mỗi lần 1–2 miếng nhỏ thay bim bim.",
    "answer": "Tự làm bánh gạo lứt giúp kiểm soát 100% thành phần (không mạch nha, không đường trắng, không dầu cọ công nghiệp). Tuy nhiên vì bánh gạo lứt giòn là dạng tinh bột khô nén mật độ cao, vẫn phải ăn lượng nhỏ kèm rau hoặc trà không đường.",
    "caution": "Không nướng quá vàng cháy ở nhiệt độ cao để tránh hình thành acrylamide.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "giam-mo-noi-tang-khoa-hoc-khong-nhin-an-cuc-doan-chat-xo-glp1",
      "ky-thuat-ngam-va-nau-gao-lut-st25-mem-deo-khong-day-bung"
    ],
    "book_slugs": [
      "cam-nang-thuc-duong-hien-dai"
    ],
    "follow_ups": [
      "Các loại hạt dinh dưỡng: người tiểu đường ăn bao nhiêu mỗi ngày là chuẩn?",
      "Tại sao buổi tối đói muốn ăn vặt đồ ngọt? Cách xử trí cơn thèm đường?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 74,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-089",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường nên chọn loại dầu ăn nào: dầu ô-liu, dầu mè ép lạnh hay dầu dừa?",
    "aliases": [
      "dau an cho nguoi tieu duong",
      "dầu dừa có tốt cho tiểu đường không",
      "dầu ô-liu dầu mè thực dưỡng"
    ],
    "short_answer": "Ưu tiên dầu ô-liu Extra Virgin và dầu mè ép lạnh (giàu chất béo không bão hòa bảo vệ tim mạch); cần HẠN CHẾ dầu dừa vì chứa trên 80–90% chất béo bão hòa làm tăng cholesterol LDL ở người vốn đã có nguy cơ tim mạch cao.",
    "answer": "Người tiểu đường có nguy cơ bệnh tim mạch gấp 2–3 lần người bình thường. Do đó, chọn nguồn chất béo không bão hòa đơn/đa từ dầu ô-liu, dầu mè, quả bơ, hạt óc chó và cá béo là nguyên tắc bảo vệ kép vừa ổn định đường huyết vừa giữ sạch lòng mạch.",
    "caution": "Tránh các loại bơ thực vật (margarine), shortening và dầu chiên công nghiệp đi chiên lại nhiều lần.",
    "product_handles": [
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "dau-dua-ep-lanh-nguyen-chat-su-that-khoa-hoc-va-lieu-dung-an-toan"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Dầu ăn trong thực dưỡng dùng thế nào để không bị oxy hóa khi nấu nướng?",
      "Vai trò của chất xơ hòa tan, phytosterol và dầu mè trong phòng ngừa xơ vữa động mạch?",
      "Người cần giảm cân ăn thực dưỡng nên kiểm soát lượng hạt và dầu thế nào?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-090",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Hạt chia và hạt lanh xay có thực sự giúp làm phẳng đỉnh đường huyết sau ăn không?",
    "aliases": [
      "hat chia ha duong huyet",
      "hạt lanh xay tiểu đường",
      "uống hạt chia khi ăn thực dưỡng"
    ],
    "short_answer": "Có. Hạt chia (ngâm nở kỹ) và hạt lanh xay mịn rất giàu chất xơ hòa tan nhớt và Omega-3 thực vật (ALA), tạo lớp gel làm chậm tốc độ tiêu hóa tinh bột và cải thiện nhẹ huyết áp, mỡ máu khi dùng 1–2 thìa canh/ngày.",
    "answer": "Bạn có thể trộn 1 thìa canh hạt chia đã ngâm nở hoặc hạt lanh xay vào cháo yến mạch, sữa đậu nành không đường hoặc rắc lên salad. Lưu ý: hạt lanh phải xay nhỏ mới hấp thu được Omega-3 (ăn nguyên hạt sẽ đi ra ngoài nguyên vẹn); hạt chia bắt buộc phải ngâm nở đủ nước trước khi dùng để tránh nguy cơ nghẹn.",
    "caution": "Tăng lượng hạt chia từ từ và uống đủ nước vì quá nhiều chất xơ cùng lúc có thể gây đầy bụng.",
    "product_handles": [
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "nhiet-do-nau-an-an-toan-duong-chat-diem-khoi-dau-an-acrylamide-ages"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Dầu cá Omega-3 và hạt lanh/hạt chia: cân bằng tỷ lệ Omega-6/Omega-3?",
      "Người tiểu đường ăn thực dưỡng bị táo bón hoặc đầy hơi xử trí thế nào?",
      "Các loại hạt dinh dưỡng: người tiểu đường ăn bao nhiêu mỗi ngày là chuẩn?"
    ],
    "priority": 81,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-091",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Chế độ ăn thực dưỡng có phòng ngừa biến chứng tim mạch ở người tiểu đường tốt hơn ăn kiêng thông thường không?",
    "aliases": [
      "phong ngua bien chung tim mach tieu duong",
      "thực dưỡng bảo vệ tim ở người đái tháo đường"
    ],
    "short_answer": "Rất hiệu quả khi thực hiện phiên bản ít muối, đủ chất béo không bão hòa: vừa giảm LDL-C, giảm chỉ số viêm hs-CRP, vừa cải thiện nội mô mạch máu và ổn định đường huyết — tác động cùng lúc vào 4 nguy cơ tim mạch lớn nhất.",
    "answer": "Phần lớn người tiểu đường tuýp 2 không gặp nguy hiểm trực tiếp vì con số đường máu đơn thuần mà vì biến chứng xơ vữa động mạch (nhồi máu cơ tim, đột quỵ). Nhờ loại bỏ thịt chế biến sẵn, mỡ bão hòa, đường tinh luyện và tăng chất xơ ngũ cốc toàn phần, Thực Dưỡng Hiện Đại đáp ứng sát khuyến nghị dinh dưỡng tim mạch AHA/ESC.",
    "caution": "Vẫn cần kiểm soát huyết áp, LDL-C bằng thuốc theo chỉ định bác sĩ tim mạch và không hút thuốc lá.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml",
      "tra-la-sen-20-goi"
    ],
    "article_slugs": [
      "gao-lut-tim-than-anthocyanin-bao-ve-tim-mach-va-mo-mau-ldl"
    ],
    "book_slugs": [
      "thuc-duong-cham-soc-tim-mach"
    ],
    "follow_ups": [
      "Người tiểu đường có kèm tăng huyết áp và mỡ máu nên ưu tiên quy tắc ăn nào trước?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?",
      "Ăn thực dưỡng có hỗ trợ kiểm soát tăng huyết áp không?"
    ],
    "priority": 83,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-092",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Tỷ lệ tinh bột – đạm – béo chuẩn trong một ngày cho người tiểu đường ăn Thực Dưỡng Hiện Đại là bao nhiêu?",
    "aliases": [
      "ty le carb dam beo tieu duong",
      "macro tiểu đường thực dưỡng",
      "phân bổ dinh dưỡng đái tháo đường"
    ],
    "short_answer": "Không có 1 tỷ lệ cứng cho tất cả, nhưng khung an toàn hiệu quả thường là: 35–45% năng lượng từ tinh bột phức (gạo lứt, đậu, rau củ), 20–25% từ đạm sạch, và 30–35% từ chất béo không bão hòa tốt (mè, ô-liu, hạt, cá béo).",
    "answer": "So với người khỏe mạnh bình thường (có thể ăn 50–55% tinh bột phức), người tiểu đường cần kéo giảm nhẹ phần tinh bột xuống 35–45% và bù bằng rau xanh, đạm thực vật/đạm trắng và chất béo lành mạnh để giữ đường huyết sau ăn êm ái mà vẫn đủ năng lượng làm việc.",
    "caution": "Nếu có bệnh thận mạn giai đoạn 3b–5, phần trăm đạm cần được bác sĩ thận học tính lại chính xác theo kg cân nặng.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "dau-dua-duong-sanh-ep-thu-cong-500ml"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Tỷ lệ đĩa ăn chuẩn của Thực Dưỡng Hiện Đại gồm những nhóm chất nào?",
      "Gợi ý thực đơn 1 ngày chuẩn Thực Dưỡng Hiện Đại cho người tiểu đường tuýp 2?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 84,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-093",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường ăn thực dưỡng bị chuột rút ban đêm có phải do thiếu magie hay kali không?",
    "aliases": [
      "chuot rut ban dem tieu duong",
      "thiếu magie kali khi ăn thực dưỡng",
      "vọp bẻ khi ăn gạo lứt"
    ],
    "short_answer": "Có thể do thiếu Magie, Kali, mất nước nhẹ hoặc biến chứng tuần hoàn/thần kinh tiểu đường; bổ sung rau lá xanh đậm, hạt bí, đậu hạt, gạo lứt nguyên cám, uống đủ nước ấm và giãn cơ nhẹ trước ngủ thường cải thiện rõ rệt.",
    "answer": "Lớp cám gạo lứt và hạt bí rất giàu magie — khoáng chất giúp thư giãn cơ bắp và ổn định dẫn truyền thần kinh. Ngoài ra, nếu bạn đang dùng thuốc lợi tiểu huyết áp hoặc thuốc hạ đường huyết thải đường qua nước tiểu, cơ thể dễ bị hụt nhẹ điện giải. Đừng quên kéo giãn nhẹ bắp chân 2 phút trước khi lên giường.",
    "caution": "Người bệnh thận mạn KHÔNG tự ý uống viên bổ sung Kali hay Magie khi chưa có xét nghiệm điện giải máu.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "me-den-huu-co-c-lavie-vn-200g"
    ],
    "article_slugs": [
      "thieu-mau-thieu-sat-tay-chan-lanh-dau-lang-do-azuki-nep-cam"
    ],
    "book_slugs": [
      "cam-nang-an-toan-vi-chat-thuc-duong"
    ],
    "follow_ups": [
      "Uống nước trong thực dưỡng: quan niệm 'uống ít nước' có đúng không?",
      "Biến chứng thần kinh ngoại biên ở người tiểu đường và lưu ý Vitamin B12?",
      "Các xét nghiệm máu định kỳ người ăn thực dưỡng lâu dài nên làm?"
    ],
    "priority": 76,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-094",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường tuýp 2 đi du lịch hoặc công tác dài ngày giữ chế độ thực dưỡng thế nào?",
    "aliases": [
      "di du lich an thuc duong tieu duong",
      "công tác mang theo đồ ăn thực dưỡng"
    ],
    "short_answer": "Chuẩn bị sẵn túi nhỏ hạt óc chó/hạnh nhân không muối, trà gạo lứt/bancha túi lọc, chai tương tamari mini và ưu tiên chọn rau luộc, đạm hấp/nướng ít sốt ngọt cùng 1/2 chén cơm tại khách sạn/quán ăn.",
    "answer": "Sự linh hoạt là chìa khóa của Thực Dưỡng Hiện Đại. Khi đi xa, đừng bỏ bữa vì sợ không có gạo lứt (bỏ bữa dễ tụt đường huyết hoặc ăn bù quá nhiều vào bữa sau). Luôn mang theo máy đo đường huyết, đủ thuốc dự phòng cho thêm 3–5 ngày và nguồn đường nhanh (kẹo glucose) phòng khi di chuyển bị trễ chuyến.",
    "caution": "Nếu bay khác múi giờ khi đang tiêm insulin, cần hỏi bác sĩ nội tiết lịch chỉnh giờ tiêm trước chuyến đi.",
    "product_handles": [
      "tra-la-sen-20-goi",
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc",
      "nuoc-tuong-dau-den-huu-co-joyspring-210ml"
    ],
    "article_slugs": [
      "thuc-duong-khi-di-du-lich-cong-tac-an-hang-quan-khong-tao-bon-day-bung",
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Làm sao để kiểm tra đường huyết khi ăn ngoài quán cơm bình dân hoặc tiệc cưới?",
      "Nguy cơ hạ đường huyết khi chuyển sang thực dưỡng và cách xử trí kịp thời?",
      "Người bình thường khỏe mạnh có cần ăn thực dưỡng 100% nghiêm ngặt không?"
    ],
    "priority": 74,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-095",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Phân biệt gạo lứt đỏ nấu với đậu đỏ so với cơm gạo lứt trắng về hiệu quả no lâu và kiểm soát đường máu?",
    "aliases": [
      "gao lut do nau dau do tieu duong",
      "so sánh cơm lứt trắng và lứt đỏ đậu đỏ"
    ],
    "short_answer": "Gạo lứt đỏ thường trộn đậu đỏ nhỏ chứa nhiều polyphenol, chất xơ không hòa tan và protein hơn hẳn gạo lứt trắng đơn thuần — tạo cảm giác no lâu hơn và giúp đường huyết sau ăn tăng êm hơn.",
    "answer": "Gạo lứt trắng (như ST25 lứt) có ưu thế mềm dẻo, dễ ăn cho người mới hoặc người đau dạ dày. Nhưng khi tiêu hóa đã quen, người tiểu đường hoặc cần giảm mỡ bụng nên nâng cấp sang gạo lứt đỏ/lứt tím than nấu trộn 20% đậu đỏ nhỏ để tối đa hóa lợi ích chống oxy hóa và ổn định đường huyết.",
    "caution": "Hãy ngâm kỹ đậu đỏ trước khi nấu chung để tránh hạt đậu bị sượng khó tiêu.",
    "product_handles": [
      "gao-lut-dinh-duong-phuc-tho-1kg",
      "xich-tieu-dau-song-1-kg",
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "gao-trang-st25-vs-gao-lut-st25-vs-gao-lut-den-ty-le-phoi-tron"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Món cơm gạo lứt trộn đậu lăng, đậu gà hay xích tiểu đậu: tỷ lệ tối ưu?",
      "Nên chọn loại gạo lứt nào cho người tiểu đường?",
      "Phân biệt các loại gạo lứt phổ biến và chọn loại phù hợp thể trạng?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-096",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Trứng gà sạch và cá béo (cá trích, cá mòi, cá hồi) có an toàn cho người tiểu đường ăn Thực Dưỡng Hiện Đại không?",
    "aliases": [
      "tieu duong an trung ga duoc khong",
      "cá béo omega 3 tiểu đường"
    ],
    "short_answer": "An toàn và rất có lợi khi ăn vừa phải (ví dụ 2–3 bữa cá béo/tuần và 3–5 quả trứng sạch/tuần tùy cholesterol máu): chúng hầu như 0g carbohydrate, giàu đạm hoàn chỉnh, Vitamin B12, Vitamin D và Omega-3 bảo vệ tim mạch.",
    "answer": "Trong mô hình Thực Dưỡng Hiện Đại linh hoạt, một lượng nhỏ cá nhỏ hoặc trứng sạch giúp người tiểu đường giảm bớt áp lực phải ăn quá nhiều tinh bột từ cơm và đậu mới đủ no, đồng thời bù đắp triệt để nguy cơ thiếu Vitamin B12 (nhất là ở người đang uống Metformin).",
    "caution": "Chế biến theo kiểu hấp, luộc, kho nhạt thay vì chiên rán ngập dầu; người có LDL-C rất cao nên hỏi bác sĩ về số lượng lòng đỏ trứng mỗi tuần.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg"
    ],
    "article_slugs": [
      "thuc-duong-hien-dai-la-gi-phan-biet-an-lanh-va-cuc-doan"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Ăn thực dưỡng có cần kiêng tuyệt đối thịt, cá, trứng, sữa không?",
      "Người đang uống thuốc Metformin ăn thực dưỡng cần lưu ý gì về Vitamin B12?",
      "Thực dưỡng hiện đại tác động thế nào lên mỡ máu cao?"
    ],
    "priority": 80,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-097",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Nước dừa tươi có tốt cho người tiểu đường đang ăn thực dưỡng không?",
    "aliases": [
      "tieu duong uong nuoc dua duoc khong",
      "nước dừa tươi tăng đường huyết không"
    ],
    "short_answer": "Nước dừa tươi chứa khoảng 6–10g đường tự nhiên mỗi 200 ml (1 trái dừa lớn có thể chứa tới 15–20g đường); người tiểu đường chỉ nên uống tối đa 1/2 trái nhỏ (100–150 ml) khi đường huyết ổn định, không uống thay nước lọc.",
    "answer": "Nước dừa giàu Kali và điện giải tự nhiên nên tốt cho người mất nước nhẹ do nắng nóng, nhưng vì ở dạng lỏng không chất xơ nên đường hấp thu khá nhanh. Đừng xem nước dừa như 'nước lọc thần kỳ' uống mỗi ngày nhiều trái.",
    "caution": "Người tiểu đường có kèm bệnh thận mạn (đang hạn chế Kali) cần tránh uống nước dừa tươi.",
    "product_handles": [
      "tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc"
    ],
    "article_slugs": [
      "khoa-hoc-uong-nuoc-dung-cach-trong-thuc-duong-efsa-iom-uong-nuoc-khi-an"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Đường lỏng hại chuyển hóa hơn đường rắn như thế nào?",
      "Người bệnh thận mạn ăn gạo lứt, đậu và rong biển có nguy hiểm không?",
      "Trà gạo lứt rang, trà khổ qua rừng và nước đậu đen rang có làm tăng đường huyết không?"
    ],
    "priority": 79,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-098",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Người tiểu đường có ăn được cháo gạo lứt buổi sáng không? Cách nấu để đường huyết không vọt?",
    "aliases": [
      "tieu duong an chao gao lut duoc khong",
      "cháo gạo lứt có làm tăng đường huyết nhanh không"
    ],
    "short_answer": "Cháo gạo lứt ninh quá nhừ có GI cao hơn cơm nguyên hạt, nhưng nếu nấu dạng cháo hạt còn nguyên (ít gạo, nhiều đậu đỏ/đậu xanh + rau xanh/nấm + rắc hạt chia/mè + ăn kèm 1 quả trứng hoặc đậu phụ) thì vẫn kiểm soát đường huyết tốt.",
    "answer": "Nguyên tắc 'làm chậm cháo' cho người tiểu đường: giảm lượng gạo lứt xuống khoảng 25–30g gạo khô/tô, tăng phần cái bằng nấm đông cô, cải ngọt, đậu phụ non, thêm 1 thìa cà phê dầu mè sau khi tắt bếp và ăn chậm thay vì húp nhanh lúc nóng bỏng.",
    "caution": "Kiểm tra đường huyết sau ăn 2 giờ lần đầu thử cháo để chỉnh lại tỷ lệ gạo – rau – đạm.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg",
      "bot-nem-nguu-bang-450g"
    ],
    "article_slugs": [
      "giai-ma-tinh-bot-khang-rs3-tu-com-gao-lut-de-nguoi-ham-am-an-toan-bacillus-cereus"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Cách nấu cơm gạo lứt giúp giảm chỉ số đường huyết như thế nào?",
      "Bột gạo lứt rang pha uống có tốt cho người tiểu đường không?",
      "Khẩu phần cơm gạo lứt mỗi bữa cho người tiểu đường bao nhiêu là phù hợp?"
    ],
    "priority": 82,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-099",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Tại sao người tiểu đường mới chuyển sang thực dưỡng nên ăn cố định giờ giấc mỗi ngày?",
    "aliases": [
      "an dung gio cho nguoi tieu duong",
      "lịch sinh học bữa ăn tiểu đường"
    ],
    "short_answer": "Ăn đúng giờ giúp đồng bộ giữa đỉnh hấp thu tinh bột từ bữa ăn với đỉnh tác dụng của thuốc hạ đường huyết hoặc insulin nội sinh, giảm mạnh dao động đường huyết và tránh hạ đường huyết bất ngờ.",
    "answer": "Đồng hồ sinh học của tuyến tụy, gan và ruột quen tiết men tiêu hóa và hormone theo nhịp lặp lại hằng ngày. Giữ bữa sáng – trưa – tối trong cùng khung giờ (ví dụ 7h – 12h – 18h30) kết hợp ngủ đủ giấc tạo nên nền tảng ổn định cực kỳ vững chắc cho người tiểu đường tuýp 2.",
    "caution": "Nếu công việc buộc phải ăn trễ hơn thường lệ trên 1 giờ, hãy ăn tạm một nắm nhỏ hạt hoặc 1 phần rau/đạm nhẹ trước.",
    "product_handles": [
      "gao-lut-st25-export-tui-2kg"
    ],
    "article_slugs": [
      "duong-sinh-thuan-tu-nhien-theo-4-mua-xuan-ha-thu-dong-dong-tay-y"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Nhịp sinh học ăn uống: giờ ăn tối lý tưởng theo cả Đông Y và khoa học giấc ngủ?",
      "Người tiểu đường tuýp 2 nên ăn 3 bữa chính hay chia nhỏ 5–6 bữa mỗi ngày?",
      "Thời điểm đo đường huyết tốt nhất sau khi đổi sang bữa ăn thực dưỡng là khi nào?"
    ],
    "priority": 77,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  },
  {
    "id": "qa-td2-100",
    "topic": "Tiểu đường & Đường huyết",
    "question": "Ba sai lầm nguy hiểm nhất người tiểu đường thường mắc phải khi nghe theo thực dưỡng truyền miệng?",
    "aliases": [
      "sai lam tieu duong an thuc duong",
      "cảnh báo thực dưỡng cho người tiểu đường"
    ],
    "short_answer": "3 sai lầm hàng đầu gồm: (1) Tự ý bỏ thuốc/insulin ngay khi mới ăn gạo lứt, (2) Ăn quá nhiều cơm gạo lứt/bột gạo lứt rang/mạch nha vì tưởng 'đồ thực dưỡng không tăng đường', (3) Theo bài ăn số 7 kéo dài gây suy kiệt, thiếu đạm và hạ đường huyết.",
    "answer": "Tránh được 3 sai lầm này, bạn đã nắm trong tay hơn 80% sự thành công khi áp dụng Thực Dưỡng Hiện Đại cho bệnh tiểu đường: luôn coi dữ liệu xét nghiệm (đường huyết mao mạch + HbA1c) và chỉ định của bác sĩ nội tiết là kim chỉ nam, coi đĩa ăn cân bằng (nhiều rau xanh, đủ đạm sạch, gạo lứt vừa phải) là nền tảng bền vững suốt đời.",
    "caution": "Bất kỳ lời khuyên nào bảo bạn 'vứt hết thuốc tiểu đường để ăn gạo lứt muối mè' đều phản khoa học và nguy hiểm đến tính mạng.",
    "product_handles": [
      "gao-lut-tim-than-export-1kg",
      "xich-tieu-dau-song-1-kg"
    ],
    "article_slugs": [
      "thuc-don-thuc-duong-cho-nguoi-tieu-duong-kiem-soat-duong-huyet"
    ],
    "book_slugs": [
      "thuc-duong-ho-tro-tieu-duong"
    ],
    "follow_ups": [
      "Người tiểu đường ăn thực dưỡng có được tự ý bỏ thuốc hạ đường huyết không?",
      "Thực dưỡng số 7 (chỉ ăn gạo lứt muối mè) có an toàn không?",
      "Người tiểu đường tuýp 2 ăn gạo lứt có làm tăng đường huyết không?"
    ],
    "priority": 94,
    "source": "core",
    "source_sheet_name": "02_tieu_duong_chuyen_hoa_va_giam_can",
    "hit_count": 0,
    "updated_at": "2026-12-30T00:00:00.000Z",
    "is_active": true
  }
];

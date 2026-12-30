import type { QuickQaItem } from '../types/quickQa';

/**
 * Curated Core Knowledge Base for "Hỏi Nhanh Thực Dưỡng Phúc Thọ".
 * Merged automatically with live Google Sheets rows from Drive folder
 * `1JAIEBklcXuzhJ91ZQkm2LgROGaIzn0zj` (Google Sheet rows take priority on same ID).
 */
export const QUICK_QA_CORE_SEED: QuickQaItem[] = [
  {
    id: 'core-01-nguoi-moi-bat-dau',
    topic: 'Nền tảng Thực Dưỡng',
    question: 'Người mới bắt đầu ăn Thực Dưỡng Hiện Đại nên bắt đầu từ đâu?',
    aliases: [
      'bat dau an thuc duong nhu the nao',
      'nguoi moi tap an thuc duong',
      'huong dan thuc duong cho nguoi moi',
      'moi an gao lut can chuan bi gi',
      'thuc duong hien dai la gi',
    ],
    short_answer:
      'Người mới không cần ăn kiêng kham khổ; chỉ cần chuyển dần 1–2 bữa/ngày sang cơm gạo lứt nấu mềm dẻo, nhai kỹ và bỏ đường tinh luyện, bột ngọt, dầu công nghiệp.',
    answer: `Thực Dưỡng Hiện Đại không phải ăn mỗi gạo lứt muối mè khô cứng mà là nghệ thuật cân bằng Âm – Dương phù hợp thể trạng từng người:

1. Bước 1 – Đổi tinh bột chính từ từ: Trong 1–2 tuần đầu, bạn có thể trộn 50% gạo lứt + 50% gạo xát dối hoặc ăn cơm gạo lứt dẻo vào bữa sáng/trưa để dạ dày quen chất xơ.
2. Bước 2 – Thay thế gia vị sạch (Chuẩn 5 Không): Bỏ bột ngọt, hạt nêm công nghiệp, đường trắng; chuyển sang tương Tamari lên men tự nhiên, tương Miso, muối biển hầm và dầu ép lạnh.
3. Bước 3 – Nhai kỹ 30–50 lần mỗi miếng: Nước bọt giàu enzyme amylase giúp chuyển hóa tinh bột ngay tại miệng, giảm gánh nặng cho dạ dày và giúp đường huyết ổn định.
4. Bước 4 – Bổ sung rau củ theo mùa & đạm thực vật sạch: Đậu hạt, rong biển, hạt mè rang, canh rau củ dương hóa hoặc Canh Dưỡng Sinh giúp cơ thể đủ vi chất và nhẹ nhàng.`,
    caution:
      'Tránh cắt đột ngột toàn bộ nhóm chất hay áp dụng số 7 (chỉ ăn gạo lứt muối mè) dài ngày khi chưa có người có chuyên môn theo dõi.',
    product_handles: ['gao-lut-huyet-rong', 'tuong-tamari', 'tra-binh-minh'],
    article_slugs: ['thuc-duong-hien-dai-la-gi-nguyen-ly-can-ban'],
    book_slugs: [],
    follow_ups: [
      'Nấu gạo lứt sao cho mềm dẻo, không bị khô cứng?',
      'Ăn thực dưỡng lâu dài có sợ thiếu chất, sụt cân không?',
      'Trà Bình Minh uống vào lúc nào là tốt nhất?',
    ],
    priority: 100,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-02-nau-gao-lut-mem-deo',
    topic: 'Nền tảng Thực Dưỡng',
    question: 'Cách nấu cơm gạo lứt mềm dẻo, dễ tiêu hóa và không bị sượng?',
    aliases: [
      'nau gao lut sao cho mem',
      'ngam gao lut bao lau',
      'an gao lut bi cung bung kho tieu',
      'cach nau com gao lut ngon',
      'ty le nuoc nau gao lut',
    ],
    short_answer:
      'Ngâm gạo lứt sạch 4–8 tiếng (tùy loại gạo lứt dẻo hay huyết rồng), thêm chút muối biển và nấu bằng nồi áp suất hoặc chế độ Brown Rice để hạt nở mềm từ bên trong.',
    answer: `Để cơm gạo lứt mềm thơm, cả người lớn tuổi hay người yếu dạ dày đều ăn ngon:

• Chọn đúng loại gạo: Người mới hoặc dạ dày yếu nên chọn gạo lứt ST25 / gạo lứt tím dẻo thay vì gạo lứt đỏ cứng.
• Ngâm đủ thời gian: Vo nhẹ 1–2 lần để giữ lớp cám quý, ngâm nước ấm nhẹ 4–6 tiếng (gạo cứng 6–8 tiếng) giúp giảm axit phytic và dễ tiêu hóa hơn.
• Tỷ lệ nước chuẩn: Khoảng 1 chén gạo : 1,6–2 chén nước (tùy nồi), thêm 1 nhúm nhỏ muối biển hầm giúp hạt cơm dương hóa và đậm vị.
• Ủ sau khi chín: Sau khi nồi nhảy nút, giữ ấm thêm 15–20 phút để hạt gạo rền và dẻo hẳn trước khi xới.`,
    product_handles: ['gao-lut-st25', 'gao-lut-tim', 'muoi-me'],
    article_slugs: ['cach-nau-gao-lut-mem-deo-khong-bi-kho-cung'],
    book_slugs: [],
    follow_ups: [
      'Người bị đau dạ dày, trào ngược có ăn được gạo lứt không?',
      'Người tiểu đường nên chọn loại gạo lứt nào?',
      'Nhai cơm gạo lứt bao nhiêu lần là đủ?',
    ],
    priority: 95,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-03-thuc-duong-co-thieu-chat',
    topic: 'Nền tảng Thực Dưỡng',
    question: 'Ăn thực dưỡng có bị thiếu chất, thiếu đạm hay sụt cân không?',
    aliases: [
      'an thuc duong co thieu chat khong',
      'an thuc duong bi sut can',
      'nguoi gay an thuc duong duoc khong',
      'an gao lut co bi thieu mau thieu dam khong',
    ],
    short_answer:
      'Thực Dưỡng Hiện Đại KHÔNG gây thiếu chất nếu ăn đa dạng ngũ cốc nguyên cám, đậu hạt, rau củ, rong biển và có thể phối hợp hợp lý một phần cá nhỏ/tép nếu thể trạng đang gầy yếu.',
    answer: `Tình trạng sụt cân, xanh xao thường xảy ra khi hiểu nhầm thực dưỡng là chỉ ăn gạo lứt muối mè kéo dài. Với Thực Dưỡng Hiện Đại chuẩn khoa học:

• Đạm thực vật đầy đủ axit amin: Kết hợp cơm gạo lứt + các loại đậu (đậu gà, đậu lăng, đậu đen, đậu đỏ), tương Miso, Natto, tàu hũ ky sạch, hạt mè và hạt bí.
• Vi chất & khoáng chất dồi dào: Rong biển phổ tai/wakame, rau củ hữu cơ giàu canxi, sắt, magie, kẽm và vitamin nhóm B từ lớp cám gạo lứt.
• Với người đang gầy yếu hoặc hồi phục bệnh: Nên tăng khẩu phần chất béo tốt (dầu mè nguyên chất, bơ mè, các loại hạt rang nhẹ), uống thêm bột ngũ cốc dinh dưỡng hoặc cháo kem gạo lứt và không kiêng quá mức.`,
    caution:
      'Nếu cân nặng giảm nhanh trên 5% trong 1 tháng hoặc thấy mệt lả, hãy điều chỉnh tăng năng lượng và thăm khám dinh dưỡng ngay.',
    product_handles: ['bot-ngu-coc', 'me-den', 'rong-bien', 'tuong-miso'],
    article_slugs: ['an-thuc-duong-co-bi-thieu-chat-khong'],
    book_slugs: [],
    follow_ups: [
      'Người gầy muốn tăng cân theo thực dưỡng nên ăn gì?',
      'Trà Bình Minh có giúp tăng hấp thu tiêu hóa không?',
      'Canh Dưỡng Sinh dùng hàng ngày có tác dụng gì?',
    ],
    priority: 92,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-04-tra-binh-minh',
    topic: 'Nền tảng Thực Dưỡng',
    question: 'Trà Bình Minh gồm những gì, uống lúc nào và có tác dụng gì?',
    aliases: [
      'tra binh minh la gi',
      'cach pha tra binh minh',
      'uong tra binh minh luc nao',
      'cong dung tra binh minh',
      'tra binh minh chua benh gi',
    ],
    short_answer:
      'Trà Bình Minh (trà Bancha, bột sắn dây, tương Tamari, mơ muối lâu năm, gừng) uống ấm vào sáng sớm lúc bụng đói giúp làm ấm tỳ vị, hỗ trợ tiêu hóa và giảm mệt mỏi.',
    answer: `Trà Bình Minh là thức uống nền tảng nổi tiếng của Thực Dưỡng Hiện Đại:

• Thành phần 5 vị cân bằng: Trà già Bancha (kiềm nhẹ), bột sắn dây nguyên chất (dịu niêm mạc), mơ muối lâu năm (tạo kiềm, sát khuẩn đường ruột), tương Tamari lâu năm (dương hóa, bổ sung men) và vài lát gừng tươi.
• Cách pha chuẩn: Khuấy tan 1 thìa cà phê bột sắn dây trong nước nguội, đổ nước trà Bancha nóng đang sôi vào khuấy chín trong, thêm thịt 1/4–1/2 quả mơ muối, 1 thìa cà phê tương Tamari và 2–3 giọt nước gừng.
• Thời điểm dùng tốt nhất: Uống nóng từng ngụm nhỏ vào sáng sớm trước ăn 20–30 phút để đánh thức tiêu hóa và giữ ấm cơ thể.`,
    caution:
      'Người huyết áp cao cần giảm lượng tương Tamari và mơ muối (chỉ dùng rất nhạt) để kiểm soát natri.',
    product_handles: ['tra-binh-minh', 'bot-san-day', 'mo-muoi', 'tuong-tamari'],
    article_slugs: ['tra-binh-minh-cong-thuc-chuan-va-cach-dung'],
    book_slugs: [],
    follow_ups: [
      'Người huyết áp cao có uống được Trà Bình Minh không?',
      'Bột sắn dây khuấy chín và sống khác nhau thế nào?',
      'Canh Dưỡng Sinh uống lúc nào tốt nhất?',
    ],
    priority: 94,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-05-canh-duong-sinh',
    topic: 'Nền tảng Thực Dưỡng',
    question: 'Canh Dưỡng Sinh có tác dụng gì và uống như thế nào cho đúng?',
    aliases: [
      'canh duong sinh la gi',
      'uong canh duong sinh co tot khong',
      'cach nau canh duong sinh',
      'canh duong sinh gom nhung gi',
      'canh duong sinh uong luc nao',
    ],
    short_answer:
      'Canh Dưỡng Sinh gồm 5 loại rau củ (củ cải trắng, lá củ cải, cà rốt, ngưu bàng, nấm đông cô) giúp hỗ trợ kiềm hóa dịch thể, thanh lọc nhẹ nhàng và bồi bổ sức đề kháng.',
    answer: `Canh Dưỡng Sinh (công thức Ngũ Sắc của chuyên gia Nhật Bản Lập Thạch Hòa) là bài canh rau củ tự nhiên dễ hấp thu:

• 5 nguyên liệu cốt lõi: Củ cải trắng, lá củ cải trắng, cà rốt, củ ngưu bàng (Burdock) và nấm đông cô khô nguyên mũ.
• Lợi ích hỗ trợ: Cung cấp chất chống oxy hóa, chất xơ hòa tan, khoáng chất kiềm giúp cơ thể đỡ mệt mỏi, hỗ trợ tiêu hóa và nâng đỡ thể trạng cho người làm việc căng thẳng hoặc có bệnh mạn tính.
• Cách dùng hợp lý: Uống ấm trước bữa ăn 15–20 phút (1–2 gói hòa tan tiện lợi hoặc tự nấu nồi thủy tinh/sứ không mở nắp trong 1 giờ).`,
    caution:
      'Canh Dưỡng Sinh là thực phẩm hỗ trợ dinh dưỡng, không thay thế thuốc điều trị bệnh. Người suy thận giai đoạn nặng (cần hạn chế kali) nên hỏi ý kiến bác sĩ trước khi dùng thường xuyên.',
    product_handles: ['canh-duong-sinh', 'nguu-bang', 'nam-dong-co'],
    article_slugs: ['canh-duong-sinh-cong-dung-va-cach-dung'],
    book_slugs: [],
    follow_ups: [
      'Người bị tiểu đường uống Canh Dưỡng Sinh được không?',
      'Người suy thận có dùng Canh Dưỡng Sinh được không?',
      'Phân biệt Canh Dưỡng Sinh gói tiện lợi và tự nấu?',
    ],
    priority: 93,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-06-tieu-duong-gao-lut',
    topic: 'Tiểu đường & Đường huyết',
    question: 'Người bị tiểu đường ăn gạo lứt có ổn định đường huyết không? Ăn thế nào cho đúng?',
    aliases: [
      'tieu duong an gao lut duoc khong',
      'nguoi bi tieu duong nen an gi',
      'cach an gao lut cho nguoi tieu duong',
      'dai thao duong an thuc duong',
      'on dinh duong huyet bang thuc duong',
      'duong huyet cao an com gao lut',
    ],
    short_answer:
      'Gạo lứt nguyên cám có chỉ số đường huyết (GI) thấp hơn cơm trắng và giàu chất xơ hòa tan giúp đường huyết tăng chậm, ổn định hơn — nhưng vẫn cần ăn đúng khẩu phần và đúng thứ tự bữa ăn.',
    answer: `Người tiểu đường tuýp 2 áp dụng Thực Dưỡng Hiện Đại rất hiệu quả khi nắm vững 4 nguyên tắc vàng:

1. Thứ tự ăn khoa học (giảm đỉnh đường huyết sau ăn): Ăn rau xanh / canh rau củ trước → đến đạm thực vật (đậu hạt, đậu hũ, mè, nấm) → sau cùng mới ăn cơm gạo lứt.
2. Kiểm soát khẩu phần hợp lý: Dù là gạo lứt, mỗi bữa chỉ nên ăn khoảng 1/2 – 1 chén nhỏ (tùy đường huyết đo được sau ăn 2 giờ), nhai thật kỹ để đường giải phóng chậm.
3. Chọn tinh bột nguyên cám giàu xơ: Ưu tiên gạo lứt tím/đen, gạo lứt đỏ, yến mạch nguyên hạt, hạt kê, đậu gà; hạn chế bún phở tinh chế, cháo nhừ quá mức và nước ép trái cây ngọt.
4. Theo dõi đường huyết cá nhân: Đo đường huyết trước ăn và sau ăn 2 giờ trong 7 ngày đầu để điều chỉnh lượng cơm gạo lứt chính xác với cơ địa mình.`,
    caution:
      'Tuyệt đối không tự ý ngưng thuốc hạ đường huyết hoặc insulin của bác sĩ. Khi ăn thực dưỡng đường huyết cải thiện tốt, hãy tái khám để bác sĩ giảm liều an toàn.',
    product_handles: ['gao-lut-huyet-rong', 'gao-lut-tim', 'hat-ke', 'canh-duong-sinh'],
    article_slugs: [
      'tieu-duong-tuyp-2-an-gao-lut-the-nao-de-on-dinh-duong-huyet',
      'thuc-don-7-ngay-kiem-soat-duong-huyet',
    ],
    book_slugs: [],
    follow_ups: [
      'Người tiểu đường nên ăn sáng món thực dưỡng gì?',
      'Người tiểu đường có uống được bột ngũ cốc hay sữa hạt không?',
      'Nên chọn gạo lứt đỏ hay gạo lứt tím cho người tiểu đường?',
    ],
    priority: 99,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-07-tieu-duong-bua-sang',
    topic: 'Tiểu đường & Đường huyết',
    question: 'Người tiểu đường nên ăn sáng món thực dưỡng gì để không tăng đường huyết?',
    aliases: [
      'bua sang cho nguoi tieu duong',
      'tieu duong an sang gi',
      'thuc don bua sang on dinh duong huyet',
      'nguoi duong huyet cao an sang gi',
    ],
    short_answer:
      'Bữa sáng lý tưởng cho người tiểu đường cần giàu chất xơ + đạm thực vật + ít tinh bột tinh chế, ví dụ: cơm gạo lứt nắm nhỏ kèm rau củ hấp & mè rang, hoặc súp Miso đậu hũ rong biển + hạt.',
    answer: `Bạn có thể luân phiên 4 thực đơn bữa sáng thực dưỡng nhẹ bụng, giữ đường huyết êm suốt buổi sáng:

• Gợi ý 1: 1/2 chén cơm gạo lứt tím/đỏ + 1 đĩa nhỏ bông cải/cải xanh luộc + 1 thìa muối mè nhạt + 1 miếng đậu hũ áp chảo.
• Gợi ý 2: 1 tô súp tương Miso rong biển wakame + đậu hũ non + nấm đông cô + 1 lát bánh tráng/cốm gạo lứt không đường.
• Gợi ý 3: 1 ly sữa hạt không đường (hạnh nhân, óc chó, mè đen hoặc đậu gà) + 1 nắm nhỏ hạt điều/hạt bí rang mộc.
• Gợi ý 4: Bún gạo lứt nấu nước dùng rau củ ngọt tự nhiên (ngưu bàng, củ cải, nấm) + nhiều rau xanh, ăn rau trước rồi mới ăn bún.`,
    caution:
      'Tránh cháo trắng, bánh mì trắng, xôi ngọt, bột ngũ cốc pha đường hoặc uống sữa hạt có đường vào buổi sáng vì dễ làm đường huyết tăng vọt.',
    product_handles: ['bun-gao-lut', 'tuong-miso', 'rong-bien', 'me-den'],
    article_slugs: ['thuc-don-7-ngay-kiem-soat-duong-huyet'],
    book_slugs: [],
    follow_ups: [
      'Người tiểu đường ăn gạo lứt có ổn định đường huyết không?',
      'Uống Canh Dưỡng Sinh buổi sáng cho người tiểu đường có tốt không?',
      'Bún gạo lứt có làm tăng đường huyết không?',
    ],
    priority: 89,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-08-da-day-trao-nguoc',
    topic: 'Dạ dày & Tiêu hóa',
    question: 'Người bị đau dạ dày, trào ngược axit ăn thực dưỡng và gạo lứt thế nào?',
    aliases: [
      'dau da day an gao lut duoc khong',
      'trao nguoc da day an thuc duong',
      'viem loet bao tu an gi',
      'bi bao tu an gao lut co kho tieu khong',
      'o chua trao nguoc an gi',
    ],
    short_answer:
      'Người đau dạ dày, trào ngược NÊN tránh cơm gạo lứt khô cứng; thay vào đó hãy dùng cháo kem gạo lứt nấu nhừ, bột sắn dây khuấy chín, nhai thật kỹ và ăn tối sớm trước ngủ 3 giờ.',
    answer: `Với người viêm loét dạ dày hoặc trào ngược thực quản (GERD), lớp cám thô của gạo lứt nấu cứng có thể cọ xát niêm mạc nếu nhai chưa kỹ. Hãy áp dụng cách ăn dịu êm sau:

1. Dạng thức ăn mềm dễ tiêu: Dùng cháo kem gạo lứt (ninh nhừ, rây mịn hoặc xay gạo lứt rang), cơm gạo lứt dẻo nấu nhiều nước, hoặc bún/nui gạo lứt nấu mềm.
2. Làm dịu niêm mạc bằng Bột Sắn Dây + Trà Bình Minh nhạt: 1 bát nhỏ bột sắn dây khuấy chín ấm (có thể thêm vài giọt tương Tamari hoặc 1/4 quả mơ muối nếu không đang loét chảy máu) giúp bao bọc và làm dịu cơn cồn cào.
3. Nhai kỹ thành nước trước khi nuốt: Giúp giảm 50% gánh nặng co bóp của dạ dày và trung hòa bớt axit nhờ tính kiềm tự nhiên của nước bọt.
4. Giờ ăn & tư thế: Chia nhỏ bữa, tuyệt đối không uống nhiều nước trong lúc ăn, ăn tối trước 19h và tránh đồ chua gắt, cà phê đói, ớt cay, chiên rán.`,
    caution:
      'Nếu đang có triệu chứng đau thượng vị dữ dội, nôn ra máu hoặc đi ngoài phân đen, cần đến cơ sở y tế khám nội soi ngay.',
    product_handles: ['bot-san-day', 'gao-lut-st25', 'tra-binh-minh', 'mo-muoi'],
    article_slugs: ['trao-nguoc-da-day-va-viem-loet-an-thuc-duong-nhu-the-nao'],
    book_slugs: [],
    follow_ups: [
      'Cách pha bột sắn dây cho người đau dạ dày?',
      'Người viêm đại tràng, hay đi ngoài lỏng nên ăn gì?',
      'Cách nấu gạo lứt mềm dẻo không bị khô cứng?',
    ],
    priority: 98,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-09-dai-trang-tieu-hoa',
    topic: 'Dạ dày & Tiêu hóa',
    question: 'Người bị viêm đại tràng, rối loạn tiêu hóa hay đi ngoài lỏng nên ăn thực dưỡng gì?',
    aliases: [
      'viem dai trang an gi',
      'di ngoai phan long an thuc duong',
      'roi loan tieu hoa an gao lut',
      'hoi chung ruot kich thich thuc duong',
      'lam sao khoe duong ruot',
    ],
    short_answer:
      'Ưu tiên thực phẩm ấm bụng, dễ tiêu như cháo gạo lứt rang, bột sắn dây khuấy chín, súp Miso lên men tự nhiên và trà gạo lứt rang; hạn chế đồ sống lạnh, sữa động vật và trái cây tính hàn.',
    answer: `Đường ruột yếu (viêm đại tràng, hội chứng ruột kích thích) rất nhạy cảm với thức ăn lạnh (Âm) và dầu mỡ tinh chế. Nguyên tắc phục hồi đường ruột theo Thực Dưỡng Hiện Đại:

• Nuôi lợi khuẩn đường ruột: Bổ sung thực phẩm lên men tự nhiên chuẩn cổ truyền (súp tương Miso nấu nhỏ lửa cuối cùng để giữ men, Natto, dưa cải muối tự nhiên lượng nhỏ).
• Cầm tiêu chảy & ấm bụng tự nhiên: Bột sắn dây khuấy chín với 1/2 thìa tương Tamari (hoặc ít mơ muối lâu năm) và nước trà gạo lứt rang ấm giúp ổn định phân rất tốt.
• Giảm kích ứng cơ học: Khi đại tràng đang nhạy cảm, ăn cơm gạo lứt dẻo/cháo kem, rau củ hầm chín mềm (cà rốt, bí đỏ, củ sen, ngưu bàng) thay vì rau sống hay sinh tố lạnh.
• Kiêng tạm thời các chất kích thích ruột: Nước đá, sữa bò tươi, cà phê sữa, đồ ngọt công nghiệp và món chiên nhiều dầu.`,
    caution:
      'Nếu đi ngoài kéo dài trên 5 ngày, sụt cân nhanh hoặc có máu trong phân, cần thăm khám bác sĩ tiêu hóa.',
    product_handles: ['tuong-miso', 'bot-san-day', 'tra-gao-lut', 'cu-sen'],
    article_slugs: ['phuc-hoi-he-vi-sinh-duong-ruot-bang-thuc-duong'],
    book_slugs: [],
    follow_ups: [
      'Người bị đau dạ dày, trào ngược ăn gạo lứt thế nào?',
      'Tương Miso nấu thế nào để không chết lợi khuẩn?',
      'Trà gạo lứt rang uống hàng ngày có tốt không?',
    ],
    priority: 91,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-10-huyet-ap-tim-mach',
    topic: 'Tim mạch, Huyết áp & Mỡ máu',
    question: 'Người cao huyết áp và bệnh tim mạch ăn thực dưỡng cần lưu ý điều gì?',
    aliases: [
      'cao huyet ap an thuc duong duoc khong',
      'huyet ap cao co an muoi me tamari duoc khong',
      'benh tim mach nen an gi',
      'tang xong an gi theo thuc duong',
      'che do an cho nguoi huyet ap cao',
    ],
    short_answer:
      'Người cao huyết áp rất hợp chế độ ăn thực vật nguyên cám, giàu kali và chất xơ của Thực Dưỡng Hiện Đại — NHƯNG bắt buộc ăn NHẠT (giảm mạnh muối, muối mè, tương Tamari, Miso và mơ muối).',
    answer: `Nhiều người hiểu lầm thực dưỡng là phải ăn mặn (nhiều muối mè, nhiều tương) — điều này RẤT KHÔNG TỐT cho người tăng huyết áp. Cách áp dụng đúng cho tim mạch & huyết áp:

1. Nguyên tắc ăn NHẠT (< 5g muối/ngày): Giảm tối đa muối ăn, dùng tương Tamari / Miso chỉ như gia vị chấm thật nhẹ, ưu tiên vị ngọt tự nhiên từ rau củ (cà rốt, củ cải, bí đỏ, hành tây, nấm).
2. Tăng cường chất xơ & Kali tự nhiên: Gạo lứt nguyên cám, đậu hạt, rau lá xanh, rong biển ngâm xả kỹ bớt muối giúp thành mạch đàn hồi và hỗ trợ đào thải natri dư thừa.
3. Chất béo lành mạnh cho tim: Bỏ mỡ động vật, dầu chiên đi chiên lại và chất béo chuyển hóa; dùng lượng vừa phải dầu mè ép lạnh, hạt óc chó, hạt lanh, mè đen.
4. Thức uống hỗ trợ nhẹ nhàng: Trà gạo lứt đậu đen rang hoặc trà thảo mộc không caffeine thay cho cà phê đặc và rượu bia.`,
    caution:
      'Luôn duy trì thuốc huyết áp theo chỉ định của bác sĩ tim mạch và đo huyết áp hàng ngày tại nhà.',
    product_handles: ['gao-lut-tim', 'tra-gao-lut', 'dau-me', 'hat-dinh-duong'],
    article_slugs: ['thuc-duong-cho-nguoi-cao-huyet-ap-va-tim-mach'],
    book_slugs: [],
    follow_ups: [
      'Người bị mỡ máu cao (cholesterol) nên ăn thực dưỡng thế nào?',
      'Người huyết áp cao có uống được Trà Bình Minh không?',
      'Uống trà gạo lứt đậu đen rang hàng ngày có tốt không?',
    ],
    priority: 97,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-11-mo-mau-cholesterol',
    topic: 'Tim mạch, Huyết áp & Mỡ máu',
    question: 'Người bị mỡ máu cao (Cholesterol, Triglyceride) nên ăn thực dưỡng ra sao?',
    aliases: [
      'mo mau cao an gi',
      'mau nhiem mo an thuc duong',
      'giam cholesterol bang gao lut',
      'triglyceride cao nen kieng gi',
      'roi loan mo mau an gi',
    ],
    short_answer:
      'Chất xơ hòa tan trong gạo lứt, yến mạch, đậu hạt, nấm và rong biển giúp bám giữ và đào thải cholesterol xấu (LDL), đồng thời cắt đường tinh luyện giúp hạ nhanh Triglyceride.',
    answer: `Chế độ ăn thực vật nguyên cám là "chìa khóa vàng" để cải thiện mỡ máu bền vững sau 8–12 tuần:

• Đẩy lùi Cholesterol xấu (LDL): Ăn gạo lứt nguyên cám, đậu gà/đậu lăng/đậu đen, nấm đông cô, mộc nhĩ, táo và rau xanh đậm giàu chất xơ hòa tan & phytosterol thực vật.
• Hạ nhanh Triglyceride: Cắt triệt để nước ngọt, bánh kẹo, cơm trắng ăn quá nhiều, trà sữa, rượu bia và đồ chiên ngập dầu.
• Bổ sung thực phẩm hỗ trợ tuần hoàn: Natto (đậu nành lên men chứa enzyme nattokinase tự nhiên), dầu mè/dầu oliu ép lạnh dùng trộn sau khi nấu, hạt óc chó và hạt chia.
• Vận động kèm theo: Đi bộ nhanh 30 phút/ngày giúp tăng Cholesterol tốt (HDL) rõ rệt.`,
    caution:
      'Xét nghiệm lại bộ mỡ máu sau 3 tháng áp dụng và phối hợp cùng bác sĩ nếu đang dùng thuốc nhóm Statin hoặc Fibrate.',
    product_handles: ['gao-lut-huyet-rong', 'natto', 'nam-dong-co', 'tra-gao-lut'],
    article_slugs: ['ha-mo-mau-va-bao-ve-tim-mach-bang-thuc-duong'],
    book_slugs: [],
    follow_ups: [
      'Người gan nhiễm mỡ nên ăn uống theo thực dưỡng như thế nào?',
      'Người cao huyết áp ăn thực dưỡng cần lưu ý gì?',
      'Natto dùng vào lúc nào tốt cho mạch máu?',
    ],
    priority: 90,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-12-gan-nhiem-mo',
    topic: 'Gan, Thận & Gout',
    question: 'Người bị gan nhiễm mỡ hoặc men gan cao áp dụng Thực Dưỡng Hiện Đại thế nào?',
    aliases: [
      'gan nhiem mo an gi',
      'men gan cao an thuc duong duoc khong',
      'thanh loc gan theo thuc duong',
      'benh gan nen an gi kieng gi',
    ],
    short_answer:
      'Cắt hoàn toàn đường tinh luyện, rượu bia và chất béo công nghiệp; ăn gạo lứt vừa phải kết hợp nhiều rau xanh đậm, củ ngưu bàng, nấm, đậu hạt và uống nước ấm/trà gạo lứt rang giúp gan tự hồi phục.',
    answer: `Gan nhiễm mỡ không do rượu thường bắt nguồn từ dư thừa đường fructose, tinh bột tinh chế và thực phẩm siêu chế biến. Để hỗ trợ gan nhẹ nhàng:

• Cắt nguồn tạo mỡ tại gan: Ngưng rượu bia, nước ngọt đóng chai, siro, bánh ngọt, đồ chiên rán và thức ăn nhanh.
• Thực phẩm thân thiện với tế bào gan: Rau lá xanh đậm (bông cải, cải bó xôi, rau má), củ ngưu bàng, củ cải trắng, nấm đông cô, đậu xanh nguyên vỏ, đậu đen xanh lòng và trà gạo lứt rang loãng.
• Ăn tối nhẹ và sớm (trước 19h30): Giúp gan có đủ thời gian ban đêm để chuyển hóa và giải độc tự nhiên thay vì phải xử lý bữa ăn muộn nhiều dầu mỡ.
• Giảm cân từ tốn (nếu thừa cân): Chỉ cần giảm 5–7% trọng lượng cơ thể bằng ăn lành + đi bộ, lượng mỡ trong gan đã cải thiện rõ rệt.`,
    caution:
      'Không tự ý dùng các loại lá cây/thuốc nam không rõ nguồn gốc để "giải độc gan" vì có thể làm tăng men gan cấp tính.',
    product_handles: ['canh-duong-sinh', 'nguu-bang', 'tra-gao-lut', 'gao-lut-tim'],
    article_slugs: ['gan-nhiem-mo-thuc-don-thuc-duong-phuc-hoi-tu-nhien'],
    book_slugs: [],
    follow_ups: [
      'Người bị mỡ máu cao nên ăn thực dưỡng thế nào?',
      'Canh Dưỡng Sinh có hỗ trợ người gan nhiễm mỡ không?',
      'Người bị Gout (acid uric cao) nên ăn thực dưỡng gì?',
    ],
    priority: 88,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-13-gout-acid-uric',
    topic: 'Gan, Thận & Gout',
    question: 'Người bị bệnh Gout (Gút / Acid Uric cao) ăn thực dưỡng có được ăn đậu và nấm không?',
    aliases: [
      'benh gout an thuc duong',
      'benh gut an gi',
      'acid uric cao an gao lut duoc khong',
      'bi gut co an duoc dau nanh dau hu khong',
      'gout co uong canh duong sinh duoc khong',
    ],
    short_answer:
      'Người Gout rất hợp gạo lứt, rau củ kiềm hóa và uống đủ nước ấm; nghiên cứu hiện đại cho thấy đạm thực vật (đậu hũ, đậu hạt lượng vừa) ít gây cơn Gout cấp hơn hẳn thịt đỏ, nội tạng, hải sản và bia rượu.',
    answer: `Nguyên tắc Thực Dưỡng Hiện Đại cho người tăng Acid Uric / bệnh Gout:

1. Loại bỏ nhóm kích phát cơn Gout mạnh nhất: Nội tạng động vật, thịt đỏ nhiều, hải sản vỏ cứng, nước hầm xương đặc, bia rượu và đặc biệt là nước ngọt chứa đường fructose.
2. Thực phẩm nên ưu tiên: Cơm gạo lứt, hạt kê, củ cải trắng, cà rốt, bí xanh, rau lá xanh, cần tây, củ sen, quả anh đào/cherry ít ngọt — giúp tạo môi trường kiềm nhẹ hỗ trợ đào thải acid uric qua nước tiểu.
3. Về đậu hạt & nấm: Trong giai đoạn ổn định, đậu hũ và các loại đậu đã ngâm kỹ (loại bỏ nước ngâm) ăn lượng vừa phải thường an toàn hơn nhiều so với thịt cá. Riêng lúc đang sưng đau cơn Gout cấp, nên tạm giảm nấm khô đậm đặc và măng tây.
4. Uống đủ 2–2,5 lít nước ấm/ngày (kết hợp trà gạo lứt loãng hoặc nước lọc ấm) để thận thải acid uric tốt hơn.`,
    caution:
      'Khi đang lên cơn Gout cấp sưng nóng đỏ đau, cần tuân thủ thuốc giảm đau/hạ acid uric của bác sĩ chuyên khoa khớp.',
    product_handles: ['gao-lut-st25', 'tra-gao-lut', 'hat-ke', 'cu-sen'],
    article_slugs: ['che-do-an-thuc-duong-cho-nguoi-benh-gout'],
    book_slugs: [],
    follow_ups: [
      'Người suy thận ăn thực dưỡng cần lưu ý gì?',
      'Người bị đau nhức xương khớp nên ăn thực dưỡng thế nào?',
      'Uống nước bao nhiêu mỗi ngày theo thực dưỡng là chuẩn?',
    ],
    priority: 92,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-14-than-suy-than',
    topic: 'Gan, Thận & Gout',
    question: 'Người bị bệnh thận / suy thận mạn có ăn gạo lứt và thực dưỡng được không?',
    aliases: [
      'suy than an gao lut duoc khong',
      'benh than an thuc duong',
      'soi than an gi theo thuc duong',
      'than yeu an gi',
    ],
    short_answer:
      'Người bệnh thận mạn (đặc biệt giai đoạn 3–5) CẦN THẬN TRỌNG với gạo lứt, đậu hạt, rong biển và tương mặn vì giàu Photpho, Kali và Natri — nên cá nhân hóa theo chỉ số xét nghiệm máu.',
    answer: `Với các bệnh lý về thận, Thực Dưỡng Hiện Đại nhấn mạnh sự khoa học và an toàn tuyệt đối theo từng mức độ:

• Sỏi thận / Thận khỏe phòng bệnh: Uống đủ nước ấm, giảm mặn, giảm thịt đỏ, ăn đa dạng rau củ và ngũ cốc nguyên cám rất tốt.
• Bệnh thận mạn giai đoạn 3–5 (eGFR giảm, Kali hoặc Photpho máu tăng):
  - Không tự ý ăn nhiều gạo lứt nguyên cám, đậu khô, hạt mè, rong biển hay Canh Dưỡng Sinh đậm đặc vì chứa lượng Kali và Photpho cao hơn gạo xát dối.
  - Bắt buộc ăn NHẠT tuyệt đối (hạn chế tương Tamari, Miso, mơ muối).
  - Nếu dùng rau củ, nên thái nhỏ và luộc bỏ nước đầu để giảm bớt Kali theo hướng dẫn dinh dưỡng lâm sàng.`,
    caution:
      'Bệnh thận mạn là nhóm bệnh bắt buộc phải xây dựng khẩu phần dựa trên xét nghiệm Creatinine, Kali, Photpho và chỉ định trực tiếp của bác sĩ chuyên khoa Thận.',
    product_handles: ['bot-san-day', 'hat-ke'],
    article_slugs: ['cham-soc-than-an-toan-theo-dinh-duong-khoa-hoc'],
    book_slugs: [],
    follow_ups: [
      'Người cao huyết áp ăn thực dưỡng cần lưu ý gì?',
      'Người bị Gout nên ăn thực dưỡng thế nào?',
      'Cách ăn nhạt mà vẫn ngon miệng theo thực dưỡng?',
    ],
    priority: 87,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-15-xuong-khop-canxi',
    topic: 'Xương khớp, Giấc ngủ & Phục hồi',
    question: 'Người bị loãng xương, thoái hóa khớp ăn thực dưỡng bổ sung canxi từ đâu?',
    aliases: [
      'xuong khop an gi',
      'loang xuong an thuc duong bo sung canxi',
      'thoai hoa khop nen an gi',
      'dau nhuc xuong khop an gao lut',
      'nguon canxi thuc vat',
    ],
    short_answer:
      'Mè đen (vừng đen) rang giã nhỏ, rong biển, đậu hũ làm từ nigari, rau lá xanh đậm (cải xoăn, cải thìa, bông cải) và tắm nắng sáng 15 phút là nguồn canxi + vitamin D tự nhiên rất dễ hấp thu.',
    answer: `Để nuôi dưỡng hệ xương khớp chắc khỏe và giảm phản ứng viêm theo Thực Dưỡng Hiện Đại:

• Top nguồn Canxi thực vật giàu và dễ hấp thu: Mè đen rang giã nhuyễn (dùng làm muối mè nhạt hoặc sữa mè đen), rong biển wakame/phổ tai, đậu hũ sạch, đậu gà, cải thìa, bông cải xanh.
• Thực phẩm hỗ trợ giảm viêm khớp: Gừng, nghệ tươi, dầu mè/hạt lanh giàu Omega-3 thực vật, rau củ nhiều chất chống oxy hóa; đồng thời giảm đường trắng, thịt chế biến sẵn và đồ chiên rán (tác nhân gây viêm âm ỉ).
• Đừng quên Vitamin D3 & Vận động nhẹ: Tắm nắng sáng sớm 15–20 phút và tập dưỡng sinh/đi bộ đều đặn giúp canxi gắn vào khung xương hiệu quả.`,
    caution:
      'Người loãng xương nặng nên đo mật độ xương định kỳ và bổ sung Canxi/Vitamin D3-K2 theo tư vấn bác sĩ.',
    product_handles: ['me-den', 'rong-bien', 'tuong-miso', 'bot-ngu-coc'],
    article_slugs: ['bo-sung-canxi-thuc-vat-va-bao-ve-xuong-khop'],
    book_slugs: [],
    follow_ups: [
      'Mè đen ăn sống hay rang chín tốt hơn?',
      'Người lớn tuổi mất ngủ nên ăn uống thế nào?',
      'Ăn thực dưỡng có bị thiếu chất không?',
    ],
    priority: 86,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-16-mat-ngu-stress',
    topic: 'Xương khớp, Giấc ngủ & Phục hồi',
    question: 'Người mất ngủ kinh niên, hay lo âu căng thẳng nên ăn uống thế nào theo thực dưỡng?',
    aliases: [
      'mat ngu an gi',
      'kho ngu uong tra gi',
      'nguoi lon tuoi mat ngu',
      'cang thang stress an thuc duong',
      'tra cu sen tra gao lut de ngu',
    ],
    short_answer:
      'Giảm đồ kích thích (cà phê, trà đậm, đường ngọt buổi tối), ăn tối nhẹ trước 19h30 bằng cơm gạo lứt/hạt kê giàu Magie & Vitamin B6, kết hợp trà gạo lứt rang hoặc trà củ sen ấm.',
    answer: `Giấc ngủ sâu gắn liền với sự ổn định của đường huyết ban đêm và hệ thần kinh thư giãn:

• Thực phẩm giàu Magie, Tryptophan & Vitamin nhóm B hỗ trợ tạo Melatonin tự nhiên: Gạo lứt nguyên cám, hạt kê, hạt sen, mè đen, đậu gà, chuối chín vừa và rau lá xanh.
• Thức uống êm dịu buổi chiều tối: Trà gạo lứt rang (không chứa caffeine), trà củ sen hoặc 1 chén nhỏ súp Miso ấm loãng — tránh trà xanh đậm, cà phê, nước ngọt và đồ quá cay sau 14h.
• Thói quen đồng hành: Ăn tối xong trước khi ngủ tối thiểu 3 tiếng, ngâm chân nước ấm pha chút muối biển và gừng 15 phút trước khi lên giường giúp dẫn khí xuống chân, rất dễ vào giấc.`,
    product_handles: ['tra-gao-lut', 'cu-sen', 'hat-ke', 'me-den'],
    article_slugs: ['cai-thien-giac-ngu-sau-tu-nhien-theo-thuc-duong'],
    book_slugs: [],
    follow_ups: [
      'Trà củ sen có tác dụng gì cho phổi và giấc ngủ?',
      'Người lớn tuổi gầy yếu ăn thực dưỡng thế nào?',
      'Cách nấu cơm gạo lứt mềm dẻo cho người lớn tuổi?',
    ],
    priority: 85,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-17-ung-thu-phuc-hoi',
    topic: 'Xương khớp, Giấc ngủ & Phục hồi',
    question: 'Người đang điều trị hoặc phục hồi sau ung thư áp dụng Thực Dưỡng Hiện Đại thế nào cho an toàn?',
    aliases: [
      'ung thu an thuc duong',
      'benh nhan ung thu an gao lut duoc khong',
      'an thuc duong ho tro phuc hoi sau hoa tri xa tri',
      'dinh duong cho nguoi ung thu',
    ],
    short_answer:
      'Thực Dưỡng Hiện Đại chỉ đóng vai trò DINH DƯỠNG HỖ TRỢ nâng thể trạng sạch và giảm viêm — tuyệt đối KHÔNG bỏ phác đồ điều trị y khoa và KHÔNG nhịn ăn hay ăn kiêng cực đoan làm suy kiệt.',
    answer: `Người bệnh ung thư cần đủ năng lượng và đạm để vượt qua phác đồ điều trị và phục hồi miễn dịch. Thực Dưỡng Hiện Đại hỗ trợ an toàn bằng 4 điểm:

1. Ăn sạch chuẩn 5 Không: Loại bỏ thực phẩm siêu chế biến, thịt xông khói/xúc xích, đường tinh luyện, dầu chiên lại và chất bảo quản.
2. Đảm bảo đủ năng lượng & đạm dễ hấp thu: Không ăn kiêng kham khổ gây sụt cân. Kết hợp ngũ cốc nguyên cám nấu mềm (cháo kem gạo lứt, hạt kê), đạm thực vật dễ tiêu (đậu hũ, súp Miso, sữa hạt không đường, bột ngũ cốc sạch) và phối hợp theo tư vấn bác sĩ dinh dưỡng ung bướu.
3. Nâng đỡ tiêu hóa & giảm mệt mỏi: Canh Dưỡng Sinh ấm, nước củ sen, bột sắn dây khuấy chín và rau củ nấu chín mềm giúp người bệnh dễ ăn khi chán ăn hoặc khô miệng.
4. Giữ tinh thần bình an & ngủ đủ giấc: Tâm lý vững vàng là nền tảng phục hồi quan trọng song hành cùng y học hiện đại.`,
    caution:
      'Thực dưỡng KHÔNG phải phương pháp chữa khỏi ung thư. Mọi thay đổi chế độ ăn trong giai đoạn hóa trị, xạ trị hoặc phẫu thuật cần trao đổi trực tiếp với bác sĩ điều trị.',
    product_handles: ['canh-duong-sinh', 'bot-san-day', 'bot-ngu-coc', 'tuong-miso'],
    article_slugs: ['thuc-duong-hien-dai-ho-tro-phuc-hoi-the-trang-an-toan'],
    book_slugs: [],
    follow_ups: [
      'Canh Dưỡng Sinh có tác dụng gì và uống lúc nào?',
      'Ăn thực dưỡng có bị thiếu chất, sụt cân không?',
      'Cách nấu cháo kem gạo lứt dễ tiêu cho người yếu?',
    ],
    priority: 96,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-18-tuong-tamari-miso',
    topic: 'Gia vị & Thực phẩm Thực Dưỡng',
    question: 'Tương Tamari và tương Miso khác gì nước tương công nghiệp? Dùng sao cho chuẩn?',
    aliases: [
      'tuong tamari la gi',
      'tuong miso la gi',
      'phan biet tamari va nuoc tuong thuong',
      'cach nau sup miso ngon',
      'tamari lau nam dung lam gi',
    ],
    short_answer:
      'Tương Tamari và Miso chuẩn thực dưỡng được ủ lên men tự nhiên từ đậu nành nguyên hạt và muối biển suốt 1–3 năm, KHÔNG hóa chất, KHÔNG chất tạo màu hay bột ngọt, giàu axit amin và lợi khuẩn.',
    answer: `Gia vị lên men cổ truyền là linh hồn của gian bếp Thực Dưỡng Hiện Đại:

• Tương Tamari lâu năm (ủ 2–3 năm trở lên): Lên men hoàn toàn tự nhiên từ đậu nành không biến đổi gen + muối biển. Vị đậm sâu tự nhiên, mang tính Dương ấm, dùng chấm rau củ hấp, nêm kho hoặc pha Trà Bình Minh.
• Tương Miso (Miso lúa mạch / Miso đậu nành): Giàu enzyme tiêu hóa và lợi khuẩn đường ruột.
• Bí quyết nấu súp Miso chuẩn: Nấu chín rau củ & rong biển trước, TẮT BẾP (hoặc hạ lửa cực nhỏ không sôi bùng), rồi mới hòa tan 1 thìa Miso vào nồi để giữ trọn lợi khuẩn quý giá.`,
    caution:
      'Vì là gia vị lên men có muối, người cao huyết áp hoặc bệnh thận nên dùng lượng nhỏ, pha loãng vừa miệng.',
    product_handles: ['tuong-tamari', 'tuong-miso', 'rong-bien'],
    article_slugs: ['gia-vi-thuc-duong-tamari-miso-muoi-bien'],
    book_slugs: [],
    follow_ups: [
      'Trà Bình Minh pha với tương Tamari theo tỷ lệ nào?',
      'Người cao huyết áp dùng tương Tamari được không?',
      'Mơ muối lâu năm dùng khi nào là tốt nhất?',
    ],
    priority: 84,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-19-bot-san-day-mo-muoi',
    topic: 'Gia vị & Thực phẩm Thực Dưỡng',
    question: 'Bột sắn dây khuấy chín hay uống sống tốt hơn? Khi nào nên kết hợp mơ muối lâu năm?',
    aliases: [
      'bot san day uong song hay chin',
      'cach pha bot san day chuan thuc duong',
      'mo muoi lau nam co tac dung gi',
      'san day mo muoi tuong tamari',
    ],
    short_answer:
      'Theo Thực Dưỡng Hiện Đại, Bột Sắn Dây NÊN KHUẤY CHÍN trong suốt rồi uống ấm (hạn chế uống sống lạnh bụng) — kết hợp mơ muối lâu năm và tương Tamari rất tốt khi lạnh bụng, mệt mỏi hoặc khó tiêu.',
    answer: `Cách dùng Bột Sắn Dây chuẩn dưỡng sinh giúp tối ưu công dụng mà không gây hàn bụng:

• Vì sao nên khuấy chín? Bột sắn dây sống mang tính Âm (hàn lạnh), người tỳ vị yếu uống sống dễ đầy bụng hoặc lạnh tay chân. Khi khuấy chín trong trên lửa nhỏ (hòa tan bằng nước nguội trước rồi mới đun khuấy đều), tinh bột chuyển sang trạng thái dịu ấm, rất êm dạ dày.
• Bài thuốc gia đình phổ biến (Sắn dây + Mơ muối + Tamari):
  - Khi chớm cảm lạnh, đầy bụng, ăn không tiêu hoặc mệt rã rời: Khuấy chín 1 thìa canh bột sắn dây với 200ml nước, thêm thịt 1/3 quả mơ muối lâu năm + 1/2 thìa tương Tamari, ăn nóng và nghỉ ngơi tránh gió.`,
    product_handles: ['bot-san-day', 'mo-muoi', 'tuong-tamari'],
    article_slugs: ['cong-dung-bot-san-day-va-mo-muoi-lau-nam'],
    book_slugs: [],
    follow_ups: [
      'Người đau dạ dày dùng bột sắn dây vào lúc nào?',
      'Trà Bình Minh pha như thế nào cho chuẩn?',
      'Trẻ em có dùng bột sắn dây khuấy chín được không?',
    ],
    priority: 83,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-20-tra-cu-sen-ho-phoi',
    topic: 'Gia vị & Thực phẩm Thực Dưỡng',
    question: 'Trà củ sen / bột củ sen có tác dụng gì cho người hay ho, viêm phế quản, hen suyễn?',
    aliases: [
      'tra cu sen co tac dung gi',
      'ho dom uong gi theo thuc duong',
      'bot cu sen pha nhu the nao',
      'viem phe quan hen suyen uong tra cu sen',
    ],
    short_answer:
      'Củ sen tính ấm, giàu chất xơ và khoáng chất giúp làm dịu cổ họng, hỗ trợ long đờm nhẹ nhàng và giữ ấm đường hô hấp khi uống nóng cùng vài lát gừng tươi.',
    answer: `Trà củ sen (hoặc bột củ sen nấu chín ấm) là thức uống dưỡng phế quen thuộc trong gian bếp Thực Dưỡng Hiện Đại:

• Hỗ trợ hô hấp: Uống nóng 1 tách trà củ sen (thêm 1–2 lát gừng mỏng và chút muối biển) giúp làm ấm cổ họng, dịu cơn ho khan/ho có đờm khi giao mùa và hỗ trợ thư giãn giấc ngủ.
• Cách dùng đơn giản: Đun sôi 1–2 thìa cà phê bột củ sen (hoặc 10–15 lát củ sen khô) với 250ml nước nhỏ lửa 10–15 phút, uống ấm từng ngụm nhỏ vào buổi sáng hoặc tối.
• Kết hợp chăm sóc phổi: Giảm tối đa nước đá lạnh, sữa bò nhiều đường và đồ chiên dầu khi đang có đờm hoặc viêm mũi họng.`,
    caution:
      'Nếu ho kéo dài trên 2 tuần, sốt cao hoặc khó thở, cần đi khám bác sĩ chuyên khoa hô hấp kịp thời.',
    product_handles: ['cu-sen', 'tra-cu-sen', 'bot-san-day'],
    article_slugs: ['tra-cu-sen-duong-phe-va-giam-ho-tu-nhien'],
    book_slugs: [],
    follow_ups: [
      'Người mất ngủ nên uống trà gì buổi tối?',
      'Trà gạo lứt rang uống thay nước lọc được không?',
      'Bột sắn dây khuấy chín dùng khi nào?',
    ],
    priority: 82,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-21-tra-gao-lut-uong-hang-ngay',
    topic: 'Gia vị & Thực phẩm Thực Dưỡng',
    question: 'Uống trà gạo lứt rang (hoặc trà gạo lứt đậu đen) thay nước lọc hàng ngày có tốt không?',
    aliases: [
      'tra gao lut uong hang ngay co tot khong',
      'uong tra gao lut dau den thay nuoc loc',
      'tra gao lut co giam can khong',
      'cach ham tra gao lut ngon',
    ],
    short_answer:
      'Trà gạo lứt rang rất tốt để uống ấm hàng ngày giúp thanh nhẹ, hỗ trợ tiêu hóa và giảm cảm giác thèm ngọt — nhưng nên uống xen kẽ nước lọc ấm (khoảng 1–1,5 lít trà loãng/ngày), không thay hoàn toàn 100% nước lọc.',
    answer: `Trà gạo lứt rang (thuần hoặc phối đậu đen xanh lòng) là thức uống không caffeine, phù hợp cho cả người lớn tuổi, người tiểu đường và mỡ máu:

• Cách hãm thơm ngon: Dùng 2–3 thìa canh trà gạo lứt hãm với 1 lít nước sôi trong bình giữ nhiệt 20–30 phút (hoặc đun nhỏ lửa 10 phút), uống ấm trong ngày. Phần xác gạo sau khi hãm có thể ăn hoặc nấu cháo rất bổ.
• Lưu ý lượng dùng hợp lý: Pha độ loãng vừa phải, uống khi khát và vẫn duy trì thêm nước lọc ấm hàng ngày để thận lọc nhẹ nhàng.
• Chọn trà chất lượng: Ưu tiên gạo lứt rang mộc không tẩm hương liệu, không chất bảo quản và rang chín vừa tới (không cháy khét).`,
    product_handles: ['tra-gao-lut', 'gao-lut-huyet-rong'],
    article_slugs: ['tra-gao-lut-rang-cong-dung-va-cach-uong-dung'],
    book_slugs: [],
    follow_ups: [
      'Người bị tiểu đường uống trà gạo lứt rang được không?',
      'Người mất ngủ uống trà gạo lứt buổi tối có bị tỉnh ngủ không?',
      'Canh Dưỡng Sinh và Trà Gạo Lứt khác nhau thế nào?',
    ],
    priority: 81,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-22-nhai-ky-uong-nuoc',
    topic: 'Nền tảng Thực Dưỡng',
    question: 'Tại sao Thực Dưỡng nhấn mạnh nhai kỹ và nên uống nước bao nhiêu mỗi ngày?',
    aliases: [
      'nhai ky bao nhieu lan',
      'tai sao phai nhai ky',
      'uong nuoc theo thuc duong',
      'co nen uong nuoc khi dang an khong',
    ],
    short_answer:
      'Nhai kỹ 30–50 lần mỗi miếng giúp enzyme nước bọt tiêu hóa tinh bột ngay tại miệng, ổn định đường huyết và nhẹ dạ dày; nên uống nước ấm từng ngụm theo nhu cầu cơ thể, tránh uống nhiều nước ngay trong bữa ăn.',
    answer: `Hai thói quen nhỏ nhưng tạo ra chuyển biến sức khỏe rất lớn trong Thực Dưỡng Hiện Đại:

• Nghệ thuật nhai kỹ: "Ăn chất lỏng, uống chất rắn" — nhai kỹ đến khi cơm gạo lứt chuyển vị ngọt dịu giúp cơ thể hấp thu trọn vi chất, phát tín hiệu no đúng lúc (hỗ trợ kiểm soát cân nặng & đường huyết) và giảm hẳn đầy hơi.
• Cách uống nước thông minh: Không ép uống ồ ạt một lúc hay uống nước đá lạnh. Uống nước ấm từng ngụm rải đều trong ngày (đặc biệt 1 ly nước ấm sau khi ngủ dậy), quan sát màu nước tiểu vàng nhạt trong là cơ thể đủ nước. Hạn chế vừa ăn cơm vừa chan nhiều canh/nước để tránh làm loãng dịch vị.`,
    product_handles: ['gao-lut-st25', 'tra-gao-lut'],
    article_slugs: ['thuc-duong-hien-dai-la-gi-nguyen-ly-can-ban'],
    book_slugs: [],
    follow_ups: [
      'Người mới bắt đầu ăn Thực Dưỡng Hiện Đại nên bắt đầu từ đâu?',
      'Cách nấu gạo lứt mềm dẻo không bị khô cứng?',
      'Người bị đau dạ dày ăn gạo lứt thế nào?',
    ],
    priority: 80,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-23-tai-sach-thuc-duong-pdf',
    topic: 'Tài liệu & Học Thực Dưỡng',
    question: 'Tôi muốn tải sách Thực Dưỡng miễn phí (PDF) để tự đọc và nghiên cứu ở nhà thì xem ở đâu?',
    aliases: [
      'tai sach thuc duong pdf mien phi',
      'thu vien sach thuc duong',
      'sach hay ve thuc duong hien dai',
      'tai lieu hoc thuc duong cho nguoi moi',
    ],
    short_answer:
      'Thực Dưỡng Phúc Thọ chia sẻ hoàn toàn miễn phí Thư Viện Sách Thực Dưỡng định dạng .PDF (xem trước ngay trên trang và tải về máy không cần đăng ký) tại mục Thư Viện Sách.',
    answer: `Bạn có thể đọc thử trực tiếp và tải về toàn bộ tủ sách Thực Dưỡng Hiện Đại hoàn toàn miễn phí ngay trên website Thực Dưỡng Phúc Thọ:

• Đọc thử PDF trực tuyến: Bấm thẳng vào bìa sách để mở trình đọc PDF ngay trên điện thoại hoặc máy tính.
• Tải bản .PDF mới nhất: Mỗi đầu sách đều được sắp xếp theo chuyên mục, đánh số khoa học và lưu đủ các phiên bản tái bản/cập nhật mới nhất.
• Gợi ý lộ trình đọc: Nếu mới tìm hiểu, bạn hãy bắt đầu từ các cuốn nền tảng Thực Dưỡng Hiện Đại, sau đó đọc thêm Cẩm Nang Sức Khỏe theo đúng tình trạng sức khỏe gia đình mình đang quan tâm.`,
    product_handles: ['gao-lut-st25', 'tra-binh-minh', 'canh-duong-sinh'],
    article_slugs: ['thuc-duong-hien-dai-la-gi-nguyen-ly-can-ban'],
    book_slugs: [],
    follow_ups: [
      'Người mới bắt đầu ăn Thực Dưỡng Hiện Đại nên bắt đầu từ đâu?',
      'Thực Dưỡng Phúc Thọ có cam kết 5 Không là gì?',
      'Mua sản phẩm thực dưỡng Phúc Thọ giao hàng và đổi trả thế nào?',
    ],
    priority: 88,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
  {
    id: 'core-24-cam-ket-5-khong-mua-hang',
    topic: 'Tư vấn & Mua hàng Phúc Thọ',
    question: 'Tiêu chuẩn "5 Không" của Thực Dưỡng Phúc Thọ là gì? Chính sách giao hàng & đồng kiểm ra sao?',
    aliases: [
      'cam ket 5 khong la gi',
      'mua hang thuc duong phuc tho',
      'phi ship bao nhieu',
      'chinh sach doi tra dong kiem',
      'san pham phuc tho co sach khong',
    ],
    short_answer:
      'Mọi thực phẩm tại Thực Dưỡng Phúc Thọ tuân thủ chuẩn 5 Không (không hóa chất bảo quản, không phẩm màu, không hương liệu nhân tạo, không đường tinh luyện, không biến đổi gen), hỗ trợ đồng kiểm khi nhận và đổi trả 07 ngày.',
    answer: `Thực Dưỡng Hiện Đại Phúc Thọ tuyển chọn kỹ từng mẻ nguyên liệu để bạn an tâm dùng hàng ngày cho cả gia đình:

• Cam kết 5 Không chuẩn mực:
  1. Không chất bảo quản hóa học
  2. Không phẩm màu tổng hợp
  3. Không hương liệu & chất điều vị nhân tạo (không bột ngọt)
  4. Không đường tinh luyện công nghiệp
  5. Không nguyên liệu biến đổi gen (Non-GMO)
• Chính sách giao hàng minh bạch: Ship toàn quốc, cho phép đồng kiểm hàng trước khi thanh toán, hỗ trợ đổi trả trong 07 ngày nếu sản phẩm lỗi hoặc hư hại vận chuyển.
• Cần tư vấn thực đơn riêng theo bệnh nền? Bạn có thể nhắn trực tiếp Zalo 0767.518.592 để được tư vấn 1-1 hoàn toàn miễn phí.`,
    product_handles: ['gao-lut-huyet-rong', 'tuong-tamari', 'canh-duong-sinh'],
    article_slugs: ['thuc-duong-hien-dai-la-gi-nguyen-ly-can-ban'],
    book_slugs: [],
    follow_ups: [
      'Người mới bắt đầu ăn Thực Dưỡng Hiện Đại nên mua những gì trước?',
      'Người tiểu đường ăn gạo lứt thế nào cho đúng?',
      'Tôi muốn tải sách Thực Dưỡng miễn phí (PDF) ở đâu?',
    ],
    priority: 79,
    source: 'core',
    hit_count: 0,
    updated_at: '2026-03-01T00:00:00.000Z',
    is_active: true,
  },
];

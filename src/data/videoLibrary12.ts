export type VideoTopicCategory =
  | 'Nền Tảng Thực Dưỡng'
  | 'Gạo Lứt & Ngũ Cốc'
  | 'Dạ Dày & Đường Ruột'
  | 'Gan, Thận & Nội Tạng'
  | 'Tiểu Đường & Trợ Phương';

export const VIDEO_TOPIC_CATEGORIES: readonly VideoTopicCategory[] = [
  'Nền Tảng Thực Dưỡng',
  'Gạo Lứt & Ngũ Cốc',
  'Dạ Dày & Đường Ruột',
  'Gan, Thận & Nội Tạng',
  'Tiểu Đường & Trợ Phương',
] as const;

export interface VideoChapter {
  time: string;
  seconds: number;
  label: string;
  keywords: string[];
  matchedProductHandle?: string;
}

export interface VideoProductLink {
  handle: string;
  role: string;
}

export interface VideoExpertMonograph {
  thucDuong: string;
  dongY: string;
  tayY: string;
  thucNghiem: string;
  protocolSteps: string[];
}

export interface VideoLibraryRecord {
  videoId: string;
  title: string;
  shortTitle: string;
  topic: VideoTopicCategory;
  duration: string;
  summary: string;
  highlightBadge: string;
  comboTitle: string;
  chapters: VideoChapter[];
  linkedProducts: VideoProductLink[];
  symptomKeywords: string[];
  ingredientKeywords: string[];
  mechanismKeywords: string[];
  monograph: VideoExpertMonograph;
}

export const VIDEO_LIBRARY_12: VideoLibraryRecord[] = [
  {
    videoId: 'UQdCQHr4cAg',
    title: 'Thực Dưỡng Hiện Đại Là Gì? Quy Tắc Khẩu Phần 5:2:1 & 4 Trụ Cột Sống Khỏe',
    shortTitle: 'Thực Dưỡng Hiện Đại & Khẩu Phần 5:2:1',
    topic: 'Nền Tảng Thực Dưỡng',
    duration: '45:19',
    summary:
      'Giải mã nền tảng thực dưỡng hiện đại thuận tự nhiên dựa trên cấu trúc 32 chiếc răng, tỷ lệ khẩu phần 5:2:1 và 4 cơ sở khoa học kinh điển giúp ăn lành bền vững không thiếu chất.',
    highlightBadge: 'Nền tảng cho người mới',
    comboTitle: 'Combo Khởi Đầu Thực Dưỡng 5:2:1 Chuẩn Khoa Học',
    chapters: [
      {
        time: '08:15',
        seconds: 495,
        label: 'Cấu tạo 32 chiếc răng & Tỷ lệ vàng 5/8 Ngũ cốc – 2/8 Rau củ – 1/8 Đạm',
        keywords: ['32 chiếc răng', '5/8', 'tỷ lệ', 'khẩu phần', 'ngũ cốc lứt'],
        matchedProductHandle: 'gao-lut-st25-export-tui-2kg',
      },
      {
        time: '17:45',
        seconds: 1065,
        label: '4 Cơ sở khoa học: The China Study, Nhân tố Enzyme & Nobel 1931 (pH 7.35)',
        keywords: ['khoa học', 'nobel', 'enzyme', '7.35', 'kiềm', 'otto warburg'],
        matchedProductHandle: 'gao-lut-dinh-duong-phuc-tho-1kg',
      },
      {
        time: '28:05',
        seconds: 1685,
        label: 'Giải đáp thực tế: Ăn thực dưỡng có thiếu Đạm, B12, Canxi không?',
        keywords: ['thiếu chất', 'đạm', 'b12', 'canxi', 'ăn chay', 'đậu đỏ'],
        matchedProductHandle: 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
      },
      {
        time: '36:40',
        seconds: 2200,
        label: 'Cách nêm nếm thực dưỡng hiện đại thuần tự nhiên không bột ngọt',
        keywords: ['gia vị', 'ngưu báng', 'bột nêm', 'không phụ gia'],
        matchedProductHandle: 'bot-nem-nguu-bang-450g',
      },
    ],
    linkedProducts: [
      {
        handle: 'gao-lut-st25-export-tui-2kg',
        role: 'Nền tảng 5/8 khẩu phần ngũ cốc lứt mềm dẻo, dễ ăn ngay từ tuần đầu.',
      },
      {
        handle: 'gao-lut-dinh-duong-phuc-tho-1kg',
        role: 'Gạo lứt trồng 6 tháng giàu vi chất cám, giúp no lâu và bền năng lượng.',
      },
      {
        handle: 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
        role: 'Bổ sung nhóm 1/8 đạm thực vật lành tính, kết hợp nấu cơm lứt đủ axit amin.',
      },
      {
        handle: 'bot-nem-nguu-bang-450g',
        role: 'Tạo vị ngọt thanh Umami từ củ ngưu báng, thay hoàn toàn hạt nêm công nghiệp.',
      },
    ],
    symptomKeywords: [
      'thực dưỡng là gì',
      'mới bắt đầu',
      'ăn chay',
      'thiếu chất',
      'thiếu đạm',
      'b12',
      'vô bệnh',
      'tuổi thọ',
      'kiêng khem',
    ],
    ingredientKeywords: [
      'toàn phần',
      '5/8',
      '2/8',
      '1/8',
      'ngũ cốc lứt',
      '32 chiếc răng',
      'gạo lứt st25',
      'đậu đỏ',
      'bột nêm ngưu báng',
    ],
    mechanismKeywords: [
      'kiềm hóa',
      '7.35',
      'the china study',
      'nhân tố enzyme',
      'otto warburg',
      'hiromi shinya',
      'âm dương',
    ],
    monograph: {
      thucDuong:
        'Thực dưỡng hiện đại không phải chế độ ăn kiêng khắc nghiệt hay chỉ ăn cơm trắng muối mè, mà là nghệ thuật ăn thực phẩm toàn phần theo đúng giải phẫu sinh học 32 chiếc răng người: 20 răng hàm (5/8) dành cho ngũ cốc nguyên cám, 8 răng cửa (2/8) cho rau củ quả theo mùa, và 4 răng nanh (1/8) cho đạm từ đậu hạt hữu cơ hoặc cá tép con. Nguyên tắc cốt lõi là sự quân bình, linh hoạt theo thể trạng và tuyệt đối tránh cực đoan.',
      dongY:
        'Đông y coi Tỳ Vị là hậu thiên chi bản — gốc nuôi dưỡng khí huyết sau khi sinh. Hạt ngũ cốc lứt còn nguyên lớp cám và phôi mang đủ ngũ vị, ngũ sắc, tính bình hòa giúp kiện Tỳ, ích Khí và sinh tinh. Khi khẩu phần đạt thế quân bình Âm – Dương, tạng phủ tự vận hành điều hòa mà không bị quá tải bởi thực phẩm tinh chế hay gia vị hóa học.',
      tayY:
        'Các luận điểm trong bài giảng quy chiếu 4 trụ cột y học hiện đại: (1) Giải Nobel Sinh lý học 1931 của TS. Otto Warburg chứng minh tế bào khỏe mạnh cần môi trường máu kiềm nhẹ pH 7.35 – 7.40; (2) Nghiên cứu dịch tễ học The China Study của GS.TS. T. Colin Campbell về lợi ích của chế độ ăn toàn phần gốc thực vật; (3) Lý thuyết Nhân tố Enzyme của BS. Hiromi Shinya nhấn mạnh bảo tồn enzyme diệu kỳ; và (4) Nguyên lý kết hợp ngũ cốc nguyên cám với họ đậu giúp hoàn thiện chuỗi 9 axit amin thiết yếu.',
      thucNghiem:
        'Áp dụng đều đặn khẩu phần 5:2:1 trong 14–21 ngày đầu, phần lớn người mới ghi nhận bụng nhẹ sau ăn, không buồn ngủ trưa, đại tiện thành khuôn nổi nhẹ và tinh thần tỉnh táo hơn. Để không bỡ ngỡ, nên bắt đầu với gạo lứt ST25 mềm dẻo nấu cùng 1 nắm đậu đỏ Azuki và nêm bằng bột nêm ngưu báng thuần thực vật.',
      protocolSteps: [
        'Tỷ lệ bữa chính: 5 phần cơm gạo lứt đậu hạt + 2 phần rau củ luộc/hấp theo mùa + 1 phần đạm thực vật (đậu, mè, nấm).',
        'Nhai kỹ 30–50 lần mỗi miếng để enzyme Amylase trong nước bọt chuyển hóa tinh bột trước khi xuống dạ dày.',
        'Duy trì vận động nhẹ 30 phút và tắm nắng sáng 15 phút để tối ưu hấp thu khoáng chất.',
      ],
    },
  },
  {
    videoId: 'ys_a1OBDOXc',
    title: '9 Chân Lý Nâng Cao Sức Khỏe Tự Thân Từ Gốc & Thải Độc Tế Bào',
    shortTitle: '9 Chân Lý Sức Khỏe Tự Thân & Autophagy',
    topic: 'Nền Tảng Thực Dưỡng',
    duration: '38:42',
    summary:
      'Tổng hợp 9 nguyên lý vàng kích hoạt cơ chế tự chữa lành nội sinh, cơ chế tự thực tế bào (Autophagy) và cách dưỡng thân – tâm bền bỉ mỗi ngày.',
    highlightBadge: 'Giải Nobel 2016 · Autophagy',
    comboTitle: 'Combo Thanh Lọc & Dưỡng Tế Bào Tự Thân',
    chapters: [
      {
        time: '06:20',
        seconds: 380,
        label: 'Triết lý Hippocrates: Hãy để thức ăn là thuốc của chính bạn',
        keywords: ['hippocrates', 'thức ăn là thuốc', 'tự chữa lành'],
        matchedProductHandle: 'bot-ngu-coc-tami-green-300gr',
      },
      {
        time: '15:10',
        seconds: 910,
        label: 'Giải Nobel Y Sinh 2016 (Yoshinori Ohsumi) về cơ chế Tự thực tế bào (Autophagy)',
        keywords: ['autophagy', 'tự thực', 'nobel 2016', 'thải độc tế bào'],
        matchedProductHandle: 'bot-san-day-460gr',
      },
      {
        time: '26:35',
        seconds: 1595,
        label: 'Vai trò của thực phẩm lên men tự nhiên & kiềm hóa nhẹ mỗi sáng',
        keywords: ['lên men', 'nước tương', 'tamari', 'sắn dây', 'kiềm hóa'],
        matchedProductHandle: 'nuoc-tuong-dau-den-huu-co-joyspring-210ml',
      },
    ],
    linkedProducts: [
      {
        handle: 'bot-san-day-460gr',
        role: 'Trợ phương thanh lọc, làm dịu đường tiêu hóa và giải nhiệt cơ thể an toàn.',
      },
      {
        handle: 'nuoc-tuong-dau-den-huu-co-joyspring-210ml',
        role: 'Gia vị lên men tự nhiên giàu axit amin có lợi cho hệ vi sinh đường ruột.',
      },
      {
        handle: 'bot-ngu-coc-tami-green-300gr',
        role: 'Bổ sung vi chất xanh và đạm thực vật nhẹ nhàng vào bữa phụ hoặc bữa sáng.',
      },
    ],
    symptomKeywords: [
      'thải độc',
      'mệt mỏi',
      'suy giảm miễn dịch',
      'lão hóa',
      'căng thẳng',
      'mất năng lượng',
      'tự chữa lành',
    ],
    ingredientKeywords: [
      'bột sắn dây',
      'tương tamari',
      'nước tương đậu đen',
      'ngũ cốc xanh',
      'tami green',
      'thực phẩm lên men',
    ],
    mechanismKeywords: [
      'autophagy',
      'tự thực tế bào',
      'yoshinori ohsumi',
      'nobel 2016',
      'hippocrates',
      'tế bào',
      'thân giáo',
    ],
    monograph: {
      thucDuong:
        'Cơ thể con người sở hữu trí tuệ tự phục hồi vượt trội khi chúng ta ngừng nạp thêm gánh nặng từ thực phẩm siêu chế biến, đường tinh luyện và chất bảo quản. 9 chân lý sức khỏe tự thân đặt trọng tâm vào 4 trụ cột song hành: ăn đúng thức ăn toàn phần, nhai kỹ, ngủ sớm theo nhịp sinh học và giữ tâm an tĩnh ("thân giáo" làm gương cho cả gia đình).',
      dongY:
        'Theo Hoàng Đế Nội Kinh, "Chính khí tồn nội, tà bất khả can" — khi chính khí (năng lực tự bảo vệ của cơ thể) vững vàng, ngoại tà khó xâm nhập. Việc ăn tối nhẹ và kết hợp các trợ phương tính bình ấm như bột sắn dây chín cùng nước tương lên men lâu năm giúp điều hòa Tỳ Vị, giữ khí huyết lưu thông thông suốt.',
      tayY:
        'Năm 2016, GS. Yoshinori Ohsumi đoạt Giải Nobel Y Sinh học nhờ khám phá cơ chế Tự thực tế bào (Autophagy): khi hệ tiêu hóa được nghỉ ngơi hợp lý (ăn tối sớm trước 19h, tránh ăn vặt liên tục), tế bào tự kích hoạt quá trình "dọn rác" — phân giải protein hư tổn và tái tạo bào quan mới, hỗ trợ làm chậm lão hóa và giảm viêm mạn tính.',
      thucNghiem:
        'Thực hành ăn tối nhẹ trước 19h kết hợp 1 ly bột sắn dây khuấy chín trong suốt khi cảm thấy nóng trong hoặc đầy bụng giúp giấc ngủ sâu hơn và buổi sáng thức dậy nhẹ đầu, không còn cảm giác đắng miệng.',
      protocolSteps: [
        'Kết thúc bữa tối trước 19h00 để hệ tiêu hóa có 12–14 giờ nghỉ ngơi kích hoạt tự làm sạch.',
        'Khuấy 1 muỗng canh bột sắn dây với 200ml nước sôi khuấy chín trong, thêm vài giọt nước tương đậu đen hữu cơ khi cần làm ấm bụng.',
        'Duy trì 1 ly Tami Green vào bữa sáng hoặc 15h chiều để bổ sung vi chất xanh tự nhiên.',
      ],
    },
  },
  {
    videoId: 'B-yzjZX9W1s',
    title: 'Thấu Hiểu Cách Ăn Số 7 (Gạo Lứt Muối Mè) Đúng Cách & Giải Pháp Váng Cháo',
    shortTitle: 'Hiểu Đúng Ăn Số 7 & Giải Pháp Váng Cháo',
    topic: 'Nền Tảng Thực Dưỡng',
    duration: '34:18',
    summary:
      'Làm rõ ranh giới giữa thực dưỡng quân bình và ăn số 7 cực đoan; cảnh báo nguy cơ sụt cân teo nhung mao ruột nếu áp dụng sai và hướng dẫn dùng váng cháo phục hồi.',
    highlightBadge: 'Cảnh báo tránh cực đoan',
    comboTitle: 'Combo Dưỡng Khí Phục Hồi & Váng Cháo Gạo Lứt',
    chapters: [
      {
        time: '04:40',
        seconds: 280,
        label: '10 bậc ăn Ohsawa & Công thức kiểm tra cân nặng chuẩn (Cao - 105/110)',
        keywords: ['số 7', 'ohsawa', 'cân nặng', 'gầy', 'sụt cân'],
        matchedProductHandle: 'gao-lut-nau-2kg',
      },
      {
        time: '14:25',
        seconds: 865,
        label: 'Vì sao ăn số 7 kéo dài quá 10 ngày dễ gây suy kiệt và teo nhung mao ruột?',
        keywords: ['suy kiệt', 'quá 10 ngày', 'nhung mao ruột', 'muối mè'],
        matchedProductHandle: 'bot-ngu-coc-tami-900-g-18-g-x-50-goi',
      },
      {
        time: '23:10',
        seconds: 1390,
        label: 'Giải pháp Váng Cháo Gạo Lứt & Bổ sung dưỡng chất phục hồi an toàn',
        keywords: ['váng cháo', 'phục hồi', 'kỷ tử', 'tami'],
        matchedProductHandle: 'ky-tu-huu-co-c-lavie-170g',
      },
    ],
    linkedProducts: [
      {
        handle: 'gao-lut-nau-2kg',
        role: 'Gạo lứt nâu nguyên cám chuẩn vị để nấu cháo lấy váng cháo dưỡng Tỳ Vị.',
      },
      {
        handle: 'ky-tu-huu-co-c-lavie-170g',
        role: 'Bổ Can Thận, dưỡng huyết lành tính cho người gầy yếu cần phục hồi.',
      },
      {
        handle: 'bot-ngu-coc-tami-900-g-18-g-x-50-goi',
        role: 'Bổ sung năng lượng thực vật dễ hấp thu, tránh tụt cân quá mức khi ăn lứt.',
      },
    ],
    symptomKeywords: [
      'ăn số 7',
      'sụt cân',
      'suy kiệt',
      'gầy yếu',
      'muối mè',
      'ăn cực đoan',
      'mệt lả',
    ],
    ingredientKeywords: [
      'gạo lứt muối mè',
      'váng cháo',
      'gạo lứt nâu',
      'kỷ tử',
      'ngũ cốc tami',
    ],
    mechanismKeywords: [
      '10 bậc ohsa',
      'ohsawa',
      'nhung mao ruột',
      'chỉ số cân nặng',
      'quân bình',
    ],
    monograph: {
      thucDuong:
        'Trong 10 cách ăn của tiên sinh Ohsawa, ăn số 7 (100% ngũ cốc lứt muối mè) chỉ là phép thanh lọc ngắn hạn tối đa 7–10 ngày cho người còn đủ thể lực, tuyệt đối không phải thực đơn ăn quanh năm. Người có cân nặng thấp hơn chuẩn (Chiều cao cm trừ 105 với nam hoặc trừ 110 với nữ) cần ưu tiên thực dưỡng hiện đại đa dạng để phục hồi khí huyết thay vì ép cơ thể ăn số 7.',
      dongY:
        'Đông y nhấn mạnh "Hư tắc bổ chi, thực tắc tả chi": người đang suy nhược, khí huyết hư tổn mà lại áp dụng phép thanh tả quá mạnh sẽ làm tổn thương Tỳ dương và Vị âm. Lúc này, phần tinh túy nhất là "váng cháo gạo lứt" (mễ du) kết hợp kỷ tử dưỡng Can Thận mới là phương pháp bồi bổ êm dịu, dễ sinh huyết.',
      tayY:
        'Dinh dưỡng lâm sàng cho thấy chế độ ăn đơn điệu kéo dài thiếu hụt axit amin thiết yếu và chất béo tốt có thể làm suy giảm tốc độ tái tạo tế bào niêm mạc ruột (nhung mao ruột) và giảm khối cơ. Khi chuyển sang cháo gạo lứt ninh nhừ kết hợp ngũ cốc đa hạt và rau củ nấu chín, ruột non dễ dàng hấp thu vi chất mà không tốn nhiều năng lượng tiêu hóa.',
      thucNghiem:
        'Nhiều cô chú từng ăn số 7 sai cách bị sụt 5–8kg, sau khi quay về phác đồ váng cháo gạo lứt nâu + ngũ cốc TAMI + rau củ nấu mềm và canh dưỡng sinh đã phục hồi sắc mặt hồng hào, tăng cân lành mạnh trở lại sau 4–6 tuần.',
      protocolSteps: [
        'Kiểm tra thể trạng bằng công thức cân nặng chuẩn trước khi nghĩ đến thanh lọc.',
        'Nấu gạo lứt nâu với tỷ lệ 1:7 nước nhỏ lửa để lấy lớp váng cháo mịn ăn ấm mỗi sáng.',
        'Bổ sung 1–2 gói bột ngũ cốc TAMI và vài hạt kỷ tử hữu cơ vào bữa phụ để giữ vững thể lực.',
      ],
    },
  },
  {
    videoId: 'hitbDrNY8o8',
    title: 'Thay Gạo Trắng Dùng Gạo Lứt Ngừa "3 Cao 1 Thấp" & Giải Mã Thực Hư Asen',
    shortTitle: 'Gạo Lứt Ngừa 3 Cao 1 Thấp & Thực Hư Asen',
    topic: 'Gạo Lứt & Ngũ Cốc',
    duration: '32:12',
    summary:
      'Phân tích vì sao ăn gạo trắng xát kỹ lâu dài góp phần gây Cao đường – Cao mỡ – Cao huyết áp – Thấp khớp, đồng thời giải mã khoa học về hàm lượng Asen và cách ngâm 21 tiếng.',
    highlightBadge: 'Giải mã Asen & 3 Cao 1 Thấp',
    comboTitle: 'Combo Chuyển Đổi Gạo Lứt Ngừa 3 Cao 1 Thấp',
    chapters: [
      {
        time: '01:53',
        seconds: 113,
        label: 'Vì sao ăn gạo trắng xát kỹ lâu dài góp phần gây "3 Cao 1 Thấp"?',
        keywords: ['3 cao 1 thấp', 'gạo trắng', 'cao đường', 'cao mỡ', 'cao máu'],
        matchedProductHandle: 'gao-lut-dinh-duong-phuc-tho-1kg',
      },
      {
        time: '10:03',
        seconds: 603,
        label: 'Cơ chế rút khoáng từ xương răng gây Thấp khớp & Vai trò Vitamin D3',
        keywords: ['thấp khớp', 'xương khớp', 'loãng xương', 'vitamin d3', 'mất khoáng'],
        matchedProductHandle: 'gao-lut-st25-export-tui-2kg',
      },
      {
        time: '22:27',
        seconds: 1347,
        label: 'Giải mã thực hư Gạo lứt chứa Asen (0,2 mg/kg) & Quy trình ngâm rửa chuẩn',
        keywords: ['asen', 'thạch tín', '21 tiếng', 'ngâm gạo', 'phân nổi'],
        matchedProductHandle: 'bun-gao-lut-do',
      },
    ],
    linkedProducts: [
      {
        handle: 'gao-lut-dinh-duong-phuc-tho-1kg',
        role: 'Gạo lứt nguyên cám 6 tháng giữ trọn Magie, Vitamin nhóm B và lớp cám chống tăng đường đột ngột.',
      },
      {
        handle: 'gao-lut-st25-export-tui-2kg',
        role: 'Hạt dài thơm dẻo, lý tưởng để cả gia đình chuyển đổi từ gạo trắng mà không bị khô cứng.',
      },
      {
        handle: 'bun-gao-lut-do',
        role: 'Đổi bữa trưa hoặc sáng nhẹ nhàng với bún gạo lứt đỏ không tẩy trắng, chỉ số GI thấp.',
      },
    ],
    symptomKeywords: [
      '3 cao 1 thấp',
      'cao đường',
      'cao mỡ',
      'cao máu',
      'huyết áp cao',
      'thấp khớp',
      'đau nhức xương khớp',
      'loãng xương',
      'đột quỵ',
      'mỡ máu',
    ],
    ingredientKeywords: [
      'gạo trắng',
      'gạo lứt',
      'vỏ cám',
      'tinh bột trắng',
      'asen',
      'thạch tín',
      'ngâm 21 tiếng',
      'bún gạo lứt',
    ],
    mechanismKeywords: [
      'xơ vữa mạch máu',
      'renin',
      'vitamin d3',
      'tắm nắng',
      'rút khoáng từ xương',
      'phân nổi',
      'chỉ số đường huyết',
    ],
    monograph: {
      thucDuong:
        'Hạt gạo trắng đã bị xay xát bỏ đi lớp vỏ cám và phôi — nơi chứa hơn 70–80% vitamin nhóm B, chất xơ hòa tan, Magie và chất chống oxy hóa. Chuyển từ gạo trắng sang gạo lứt nguyên cám là bước thay đổi đơn giản nhưng có sức lan tỏa lớn nhất để ổn định chuyển hóa đường – mỡ – đạm trong từng bữa cơm gia đình.',
      dongY:
        'Gạo lứt giữ nguyên "khí" toàn vẹn của hạt lúa trời đất sinh trưởng suốt 6 tháng. Trong Đông y, cốc khí (tinh hoa ngũ cốc toàn phần) giúp dưỡng huyết, mạnh gân cốt và điều hòa thủy dịch; ngược lại thực phẩm mất vỏ cám dễ sinh đàm thấp, tích tụ lâu ngày gây ứ trệ kinh lạc.',
      tayY:
        'Tinh bột tinh chế hấp thu quá nhanh làm tăng vọt đường huyết và Insulin, lâu dài thúc đẩy tổng hợp Triglyceride (mỡ máu), xơ vữa thành mạch và kích hoạt hệ Renin–Angiotensin gây cao huyết áp. Khi ăn tinh bột thiếu khoáng chất kiềm, cơ thể phải huy động Canxi và Magie từ xương để cân bằng pH. Về nỗi lo Asen, chuẩn kiểm nghiệm an toàn giới hạn ở mức cực nhỏ (0,2 mg/kg ~ 2 phần triệu) và có thể giảm tiếp 40–60% chỉ bằng thao tác vo sạch, ngâm gạo và thay nước trước khi nấu.',
      thucNghiem:
        'Chỉ dấu đơn giản nhất tại nhà để kiểm chứng hệ tiêu hóa hấp thu tốt gạo lứt là "phân vàng, thành khuôn và nổi nhẹ trên mặt nước". Kết hợp ăn gạo lứt sạch hữu cơ cùng tắm nắng sáng 15 phút (tổng hợp Vitamin D3) giúp giảm rõ rệt tình trạng nhức mỏi khớp khi trở trời.',
      protocolSteps: [
        'Vo gạo lứt nhẹ tay 2 nước, ngâm nước sạch 8–21 giờ (thay nước ngâm trước khi nấu) để giảm axit phytic và tồn dư tự nhiên.',
        'Giai đoạn làm quen tuần 1: có thể trộn 50% gạo lứt ST25 + 50% gạo trắng hoặc ăn hẳn gạo lứt ST25 mềm dẻo.',
        'Luân phiên đổi món 2–3 bữa/tuần với Bún Gạo Lứt Đỏ để cả nhà không bị ngán.',
      ],
    },
  },
  {
    videoId: 'UTHXhk4Sd3c',
    title: 'Bí Quyết Nấu Cơm Gạo Lứt Đậu Đen Đỏ Cùng Hạt Kê Quinoa Mềm Dẻo Như Xôi',
    shortTitle: 'Cách Nấu Cơm Gạo Lứt Ngũ Hạt Mềm Dẻo',
    topic: 'Gạo Lứt & Ngũ Cốc',
    duration: '21:39',
    summary:
      'Hướng dẫn từng bước công thức phối trộn 6 loại hạt nguyên cám ngũ sắc, kỹ thuật ngâm 21–22 tiếng kích hoạt GABA và chọn chế độ "Chè đậu" để cơm mềm dẻo cả nhà đều mê.',
    highlightBadge: 'Công thức nấu ngon mềm dẻo',
    comboTitle: 'Combo Nấu Cơm Gạo Lứt Ngũ Hạt Mềm Dẻo Chuẩn Vị',
    chapters: [
      {
        time: '01:30',
        seconds: 90,
        label: 'Công thức tỷ lệ vàng phối trộn 6 loại gạo lứt & đậu hạt nguyên cám',
        keywords: ['tỷ lệ', 'công thức', 'tím than', 'đậu đỏ', 'hạt kê', 'quinoa'],
        matchedProductHandle: 'gao-lut-tim-than-export-1kg',
      },
      {
        time: '05:00',
        seconds: 300,
        label: 'Bí quyết ngâm 21–22 tiếng kích hoạt mầm sống & hoạt chất GABA',
        keywords: ['ngâm', '21 tiếng', 'gaba', 'nảy mầm', 'hạt kê'],
        matchedProductHandle: 'hat-ke-nep-huu-co-c-lavie-vn-450g',
      },
      {
        time: '14:30',
        seconds: 870,
        label: 'Cách canh nước 1 lóng tay & nấu chế độ Chè đậu (1h30p) mềm tơi',
        keywords: ['nồi cơm', 'chè đậu', 'mềm dẻo', 'cách nấu', '1 lóng tay'],
        matchedProductHandle: 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
      },
    ],
    linkedProducts: [
      {
        handle: 'gao-lut-tim-than-export-1kg',
        role: 'Giàu Anthocyanin chống oxy hóa, hạt mềm dẻo thơm bùi tự nhiên.',
      },
      {
        handle: 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
        role: 'Bổ sung đạm thực vật và vị bùi thơm, rất hợp để nấu chung nồi cơm lứt.',
      },
      {
        handle: 'hat-ke-nep-huu-co-c-lavie-vn-450g',
        role: 'Hạt kê nếp hữu cơ giúp nồi cơm kết dính mềm dẻo, dưỡng Tỳ Vị cực tốt.',
      },
      {
        handle: 'hat-diem-mach-quinoa-trang-huu-co-c-lavie-200gr',
        role: 'Nâng cao hàm lượng đạm hoàn chỉnh và khoáng chất cho người ăn chay và trẻ nhỏ.',
      },
    ],
    symptomKeywords: [
      'khó ăn',
      'khô cứng',
      'người già',
      'trẻ em',
      'ăn lâu dài',
      'ngán gạo lứt',
      'khó tiêu',
    ],
    ingredientKeywords: [
      'nấu cơm gạo lứt',
      'gạo lứt tím than',
      'đậu đen',
      'đậu đỏ',
      'xích tiểu đậu',
      'hạt kê',
      'quinoa',
      'diêm mạch',
      'muối hột',
    ],
    mechanismKeywords: [
      'nảy mầm',
      'gaba',
      '21 tiếng',
      'chế độ chè đậu',
      '1 lóng tay',
      'ngũ sắc',
      'anthocyanin',
    ],
    monograph: {
      thucDuong:
        'Rào cản lớn nhất khiến nhiều người bỏ cuộc khi ăn thực dưỡng là nấu cơm gạo lứt bị khô, cứng và khó nhai. Khi phối trộn gạo lứt tím than cùng đậu đỏ Azuki, hạt kê nếp và diêm mạch Quinoa, nồi cơm không chỉ mềm dẻo thơm lừng mà còn hoàn thiện phổ dinh dưỡng đa hạt cho mọi lứa tuổi.',
      dongY:
        'Nồi cơm ngũ hạt hội tụ đủ Ngũ sắc dưỡng Ngũ tạng theo học thuyết Đông y: sắc tím đen (gạo lứt tím than, đậu đen) vào Thận; sắc đỏ (đậu đỏ Azuki) vào Tâm; sắc vàng (hạt kê nếp) vào Tỳ; sắc trắng ngà (diêm mạch) vào Phế. Thêm 1 nhúm nhỏ muối biển giúp dẫn vị mặn đi xuống, làm hạt cơm dương hóa và đậm đà tự nhiên.',
      tayY:
        'Quá trình ngâm gạo lứt và đậu nguyên vỏ trong nước sạch 18–22 tiếng (thay nước mỗi 6–8 tiếng) đánh thức enzyme nội sinh chuẩn bị nảy mầm, làm tăng mạnh hàm lượng GABA (Gamma-Aminobutyric Acid — chất dẫn truyền thần kinh giúp thư giãn, ngủ ngon và hỗ trợ ổn định huyết áp), đồng thời phân giải phần lớn axit phytic giúp cơ thể hấp thu Sắt, Kẽm, Magie tối ưu.',
      thucNghiem:
        'Hàng nghìn gia đình áp dụng công thức ngâm 21 tiếng + nấu chế độ "Chè đậu" (hoặc nấu chậm 90 phút) đều phản hồi hạt cơm bung nở đều, mềm như xôi nếp cẩm, ông bà lớn tuổi răng yếu và trẻ em đều ăn ngon miệng ngay từ bữa đầu tiên.',
      protocolSteps: [
        'Tỷ lệ chuẩn: 2 chén gạo lứt tím than + 2 muỗng đậu đỏ Azuki + 2 muỗng hạt kê nếp + 1 muỗng diêm mạch Quinoa.',
        'Vo sạch, ngâm 18–22 tiếng (thay nước sạch 2 lần để không chua), bỏ nước ngâm.',
        'Đong nước cao hơn mặt gạo khoảng 1 lóng tay (~1,5–2cm), thêm 1/4 muỗng cà phê muối biển, bấm chế độ "Chè đậu" hoặc nấu áp suất thấp.',
      ],
    },
  },
  {
    videoId: 'yRJLNb5xyjI',
    title: 'Chữa Lành Tự Nhiên Tận Gốc Viêm Loét & Trào Ngược Dạ Dày Thực Quản (GERD)',
    shortTitle: 'Chữa Lành Viêm Loét & Trào Ngược Dạ Dày',
    topic: 'Dạ Dày & Đường Ruột',
    duration: '22:16',
    summary:
      'Giải thích căn nguyên rối loạn thần kinh thực vật, vai trò 500ml dịch mật kiềm hóa tá tràng và hướng dẫn 3 bước thực hành trung hòa axit bằng Canh Dưỡng Sinh & muối mè 30:1.',
    highlightBadge: 'GERD & Viêm loét dạ dày',
    comboTitle: 'Combo Làm Dịu Axit & Phục Hồi Niêm Mạc Dạ Dày',
    chapters: [
      {
        time: '02:55',
        seconds: 175,
        label: 'Nguyên nhân gốc 1: Rối loạn thần kinh thực vật do căng thẳng & lo âu',
        keywords: ['thần kinh thực vật', 'stress', 'lo lắng', 'mất ngủ', 'trào ngược'],
        matchedProductHandle: 'chao-gao-lut-rong-bien-45gr',
      },
      {
        time: '09:10',
        seconds: 550,
        label: '3 Giải pháp trung hòa axit dạ dày & Mẹo ngậm bột Canh Dưỡng Sinh',
        keywords: ['trung hòa axit', 'canh dưỡng sinh', 'nước bọt', 'ợ chua', 'rát ngực'],
        matchedProductHandle: 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
      },
      {
        time: '14:35',
        seconds: 875,
        label: 'Mẹo nhai 1 muỗng Muối mè 30:1 mỗi sáng giúp êm bụng, hết sình chướng',
        keywords: ['muối mè', 'nhu động ruột', 'táo bón', 'sình bụng', 'đầy hơi'],
        matchedProductHandle: 'hat-me-vang-huu-co-c-lavie-200g',
      },
    ],
    linkedProducts: [
      {
        handle: 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
        role: 'Trợ phương kiềm hóa tự nhiên từ 5 loại rau củ, làm dịu nhanh cơn nóng rát ợ chua.',
      },
      {
        handle: 'hat-me-vang-huu-co-c-lavie-200g',
        role: 'Rang thơm làm muối mè tỷ lệ 30:1 nhai kỹ buổi sáng giúp nhuận tràng, dịu niêm mạc.',
      },
      {
        handle: 'chao-gao-lut-rong-bien-45gr',
        role: 'Bữa sáng hoặc bữa phụ ấm nóng mềm nhẹ, bảo vệ bao tử khi bận rộn.',
      },
    ],
    symptomKeywords: [
      'trào ngược dạ dày',
      'viêm loét dạ dày',
      'ợ chua',
      'đau bao tử',
      'gerd',
      'sình bụng',
      'đầy hơi',
      'rát ngực',
      'đau thượng vị',
      'dạ dày',
    ],
    ingredientKeywords: [
      'canh dưỡng sinh',
      'váng cháo',
      'muối mè',
      'mè vàng',
      'cháo gạo lứt',
      'nghệ tươi',
      'bí đỏ',
    ],
    mechanismKeywords: [
      'thần kinh thực vật',
      'axit dạ dày',
      'pepsin',
      'dịch mật',
      '500ml mật',
      'tá tràng',
      'kiềm hóa',
    ],
    monograph: {
      thucDuong:
        'Người bị trào ngược dạ dày thực quản (GERD) và viêm loét thường rơi vào vòng luẩn quẩn: căng thẳng → tiết axit bất thường → ăn vội nhai dối → đầy hơi đẩy ngược axit lên thực quản. Giải pháp bền vững của thực dưỡng hiện đại là giảm tải cơ học cho bao tử bằng thức ăn ấm mềm, nhai kỹ sinh nước bọt kiềm tính và dùng trợ phương rau củ kiềm hóa đúng thời điểm.',
      dongY:
        'Đông y gọi chứng trào ngược ợ chua là "Can khí phạm Vị" — khi tâm lý uất ức, căng thẳng làm Can khí uất kết đánh ngang sang Tỳ Vị, khiến Vị khí không giáng xuống mà nghịch lên trên. Phép trị gốc phải vừa sơ Can giải uất (thư giãn, thở sâu, ngủ sớm), vừa hòa Vị giáng nghịch bằng thức ăn ấm tính, ngọt thanh từ hạt ngũ cốc và rau củ rễ.',
      tayY:
        'Dạ dày tiết dịch vị chứa HCl và enzyme Pepsin để tiêu hóa đạm; khi thức ăn đi xuống tá tràng, gan mật cần tiết khoảng 500ml dịch mật kiềm mỗi ngày để trung hòa axit. Nếu cơ vòng thực quản dưới giãn yếu do áp lực khí lên men từ đường tinh luyện, nước ngọt có ga (chứa axit H3PO4) hoặc ăn quá no buổi tối, dịch vị sẽ trào ngược gây bỏng rát niêm mạc.',
      thucNghiem:
        'Nhiều khách hàng bị trào ngược 7–10 năm chia sẻ rằng khi kết hợp ngậm/uống ấm 1 gói Canh Dưỡng Sinh hòa tan vào lúc bụng đói (trước ăn 20 phút), nhai kỹ 1 muỗng cà phê muối mè tỷ lệ 30 mè : 1 muối mỗi sáng và bỏ hoàn toàn ăn khuya sau 19h30, triệu chứng nóng rát ngực và ợ hơi giảm rõ rệt sau 3–4 tuần.',
      protocolSteps: [
        'Sáng sớm uống 1 gói Canh Dưỡng Sinh hòa tan pha nước ấm (hoặc ngậm từng chút nhỏ khi đang cồn cào rát ngực).',
        'Nhai thật kỹ 1 muỗng cà phê muối mè vàng (30 phần mè : 1 phần muối) cho tan hoàn toàn trong nước bọt trước bữa ăn.',
        'Ăn bữa tối ấm nhẹ như Cháo Gạo Lứt Rong Biển trước 19h00, không nằm ngay sau khi ăn ít nhất 2 giờ.',
      ],
    },
  },
  {
    videoId: 'R_X4GsW2Jas',
    title: 'Sức Khỏe Đường Ruột Với Thần Kinh Giấc Ngủ, Đẹp Da & Hệ Miễn Dịch',
    shortTitle: 'Đường Ruột, Giấc Ngủ & Hệ Thần Kinh ENS',
    topic: 'Dạ Dày & Đường Ruột',
    duration: '29:45',
    summary:
      'Khám phá trục Não – Ruột (Hệ thần kinh ruột ENS với 200 triệu nơ-ron), nguồn gốc 95% hormone Serotonin giúp ngủ sâu và cách nuôi dưỡng 85% lợi khuẩn đường ruột.',
    highlightBadge: 'Trục Não – Ruột · 95% Serotonin',
    comboTitle: 'Combo Nuôi Lợi Khuẩn & Ngủ Sâu Trục Não – Ruột',
    chapters: [
      {
        time: '05:10',
        seconds: 310,
        label: 'Hệ thần kinh ruột ENS (200 triệu nơ-ron) — "Bộ não thứ hai" của con người',
        keywords: ['ens', '200 triệu nơ-ron', 'bộ não thứ hai', 'thần kinh ruột', 'michael gershon'],
        matchedProductHandle: 'bot-ngu-coc-tami-green-300gr',
      },
      {
        time: '13:40',
        seconds: 820,
        label: '95% Serotonin sinh ra tại ruột chuyển hóa thành Melatonin giúp ngủ sâu',
        keywords: ['serotonin', 'melatonin', 'giấc ngủ', 'mất ngủ', 'đẹp da'],
        matchedProductHandle: 'canh-rong-bien-1-2-3-ngon-55g',
      },
      {
        time: '21:15',
        seconds: 1275,
        label: 'Nuôi dưỡng 85% lợi khuẩn, nhịn ăn gián đoạn 16/8 & lưu ý khi dùng cà phê hữu cơ',
        keywords: ['lợi khuẩn', '16/8', 'miễn dịch', 'cà phê hữu cơ', 'rong biển'],
        matchedProductHandle: 'ca-phe-huu-co-robusta-500gr',
      },
    ],
    linkedProducts: [
      {
        handle: 'bot-ngu-coc-tami-green-300gr',
        role: 'Giàu chất xơ prebiotic từ ngũ cốc và rau xanh giúp nuôi dưỡng hệ lợi khuẩn đường ruột.',
      },
      {
        handle: 'canh-rong-bien-1-2-3-ngon-55g',
        role: 'Canh rong biển 1,2,3 Ngon giàu khoáng chất biển và chất xơ hòa tan hỗ trợ nhuận tràng.',
      },
      {
        handle: 'ca-phe-huu-co-robusta-500gr',
        role: 'Cà phê hữu cơ nguyên chất sạch không tẩm bơ hóa chất (chỉ nên dùng 1 tách sáng sớm nếu quen).',
      },
    ],
    symptomKeywords: [
      'mất ngủ',
      'ngủ không sâu',
      'đường ruột',
      'táo bón',
      'viêm đại tràng',
      'miễn dịch kém',
      'da xỉn màu',
      'lo âu',
      'rối loạn tiêu hóa',
    ],
    ingredientKeywords: [
      'tami green',
      'rong biển',
      'canh rong biển',
      'chất xơ hòa tan',
      'cà phê hữu cơ',
      'prebiotic',
    ],
    mechanismKeywords: [
      'serotonin',
      'melatonin',
      'ens',
      'michael gershon',
      '200 triệu nơ-ron',
      '85% lợi khuẩn',
      'trục não ruột',
      'nhịn ăn 16/8',
    ],
    monograph: {
      thucDuong:
        'Hơn 70% tế bào miễn dịch cư trú dọc niêm mạc đường ruột. Muốn ngủ ngon, tinh thần thư thái và làn da sáng khỏe từ bên trong, thực dưỡng hiện đại ưu tiên nuôi dưỡng "khu vườn lợi khuẩn" bằng chất xơ đa dạng từ ngũ cốc nguyên cám, rong biển và rau củ sạch thay vì phụ thuộc vào thuốc an thần.',
      dongY:
        'Trong đồng hồ sinh học Tý Ngọ Lưu Chu, giờ Đại trường vận hành mạnh nhất từ 5h00 – 7h00 sáng. Thói quen uống nước ấm và đi đại tiện sạch sẽ vào khung giờ này giúp thanh trừ trọc khí, làm Phế – Đại trường thông suốt (Phế chủ bì mao), từ đó da dẻ mịn màng và tâm trí thanh thản.',
      tayY:
        'GS. Michael Gershon (Đại học Columbia) công bố công trình về Hệ thần kinh ruột (Enteric Nervous System – ENS) với khoảng 200 triệu nơ-ron hoạt động độc lập như "bộ não thứ hai". Đáng chú ý, khoảng 95% lượng Serotonin (chất dẫn truyền thần kinh tạo cảm giác an lạc và là tiền chất tổng hợp Melatonin điều hòa giấc ngủ) được sản xuất tại đường ruột khi hệ vi sinh đạt tỷ lệ vàng ~85% lợi khuẩn.',
      thucNghiem:
        'Duy trì khung ăn gọn trong 8–10 tiếng ban ngày (nhịn ăn gián đoạn nhẹ 14/10 hoặc 16/8 tùy thể trạng), bổ sung 1 bát canh rong biển ấm bữa trưa và 1 ly Tami Green giàu chất xơ giúp nhiều người cải thiện rõ rệt chứng táo bón lâu năm và ngủ sâu giấc hơn sau 2–3 tuần.',
      protocolSteps: [
        'Uống 1 ly nước ấm ngay khi thức dậy khung 5h–7h sáng để kích thích nhu động đại trường tự nhiên.',
        'Bổ sung chất xơ prebiotic hàng ngày qua Bột Ngũ Cốc Tami Green và Canh Rong Biển ấm.',
        'Nếu dùng Cà Phê Hữu Cơ Robusta, chỉ thưởng thức 1 tách nhỏ trước 10h sáng sau bữa ăn để không ảnh hưởng chu kỳ Melatonin buổi tối.',
      ],
    },
  },
  {
    videoId: 'IOFKddSKApA',
    title: 'Vai Trò Chất Xơ Trục Độc Túi Mật, Ổn Định Đường Huyết & Làm Tan Sỏi Mật',
    shortTitle: 'Chất Xơ Trục Độc Túi Mật & Ngừa Sỏi Mật',
    topic: 'Dạ Dày & Đường Ruột',
    duration: '26:50',
    summary:
      'Cơ chế chu trình gan – ruột giải thích vì sao thiếu chất xơ làm tái hấp thu 80% độc tố trong dịch mật gây kết tủa sỏi mật, kèm công thức cháo gạo lứt bí đỏ đậu đen đậu đỏ rong biển.',
    highlightBadge: 'Chu trình Gan – Ruột & Sỏi mật',
    comboTitle: 'Combo Cháo Gạo Lứt Đậu Đỏ Rong Biển Trục Độc Mật',
    chapters: [
      {
        time: '04:15',
        seconds: 255,
        label: 'Chu trình gan – ruột: 80% độc tố tan trong dầu thải qua dịch mật đi đâu?',
        keywords: ['dịch mật', 'túi mật', 'sỏi mật', 'chu trình gan ruột', 'độc tố'],
        matchedProductHandle: 'gao-lut-dinh-duong-phuc-tho-1kg',
      },
      {
        time: '12:50',
        seconds: 770,
        label: 'Cách chất xơ hòa tan "khóa" dịch mật cũ và ngăn kết tủa sỏi mật',
        keywords: ['chất xơ', 'chất xơ hòa tan', 'tái hấp thu mật', 'cholesterol'],
        matchedProductHandle: 'canh-rong-bien-1-2-3-ngon-55g',
      },
      {
        time: '18:30',
        seconds: 1110,
        label: 'Công thức nấu Cháo Gạo Lứt Bí Đỏ Đậu Đỏ Rong Biển nêm Ngưu Báng',
        keywords: ['cháo gạo lứt', 'bí đỏ', 'đậu đỏ', 'rong biển', 'ngưu báng'],
        matchedProductHandle: 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
      },
    ],
    linkedProducts: [
      {
        handle: 'gao-lut-dinh-duong-phuc-tho-1kg',
        role: 'Cung cấp lớp cám giàu chất xơ không hòa tan và hòa tan giúp quét sạch dịch mật cũ.',
      },
      {
        handle: 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
        role: 'Giàu chất xơ hòa tan (pectin/beta-glucan) hỗ trợ đào thải cholesterol thừa qua đường tiêu hóa.',
      },
      {
        handle: 'canh-rong-bien-1-2-3-ngon-55g',
        role: 'Rong biển giàu Alginate tự nhiên kết dính kim loại nặng và dịch mật dư thừa.',
      },
      {
        handle: 'bot-nem-nguu-bang-450g',
        role: 'Nêm nồi cháo ngọt thanh tự nhiên, không dầu mỡ động vật gây co thắt túi mật.',
      },
    ],
    symptomKeywords: [
      'sỏi mật',
      'túi mật',
      'gan nhiễm mỡ',
      'mỡ máu cao',
      'đắng miệng',
      'khó tiêu dầu mỡ',
      'đầy tức hạ sườn',
    ],
    ingredientKeywords: [
      'chất xơ',
      'cháo gạo lứt',
      'bí đỏ',
      'đậu đỏ',
      'rong biển',
      'gạo lứt phúc thọ',
      'bột nêm ngưu báng',
    ],
    mechanismKeywords: [
      'dịch mật',
      'chu trình gan ruột',
      'tái hấp thu mật',
      'cholesterol',
      'trục độc',
      'alginate',
    ],
    monograph: {
      thucDuong:
        'Rất nhiều người kiêng tuyệt đối chất béo khi bị sỏi mật nhưng lại bỏ qua yếu tố then chốt nhất là chất xơ hòa tan. Một bữa ăn thực dưỡng đủ chất xơ từ gạo lứt, đậu đỏ và rong biển đóng vai trò như "tấm bọt biển sinh học" thấm hút dịch mật cũ chứa độc tố đưa thẳng ra ngoài thay vì quay vòng về gan.',
      dongY:
        'Can – Đởm (Gan và Túi mật) có quan hệ Biểu – Lý mật thiết. Khi ăn nhiều đồ chiên rán, ngọt béo khiến thấp nhiệt uất kết tại Can Đởm, dịch mật bị cô đặc dần thành cát sỏi. Các món cháo lỏng ấm từ gạo lứt, bí đỏ, đậu đỏ và rong biển có tác dụng thanh lợi thấp nhiệt, sơ thông khí cơ vùng hạ sườn.',
      tayY:
        'Gan trung hòa độc tố tan trong lipid và cholesterol dư thừa rồi đổ vào dịch mật xuống ruột non. Nếu khẩu phần thiếu chất xơ hòa tan, tới 80–90% axit mật mang theo độc tố sẽ bị tái hấp thu ngược trở lại gan qua chu trình gan – ruột (Enterohepatic Circulation), khiến dịch mật ngày càng bão hòa cholesterol và dễ kết tinh sỏi mật. Chất xơ hòa tan từ cám gạo lứt, đậu Azuki và rong biển bám giữ axit mật cũ để thải qua phân, buộc gan sản xuất dịch mật mới sạch hơn.',
      thucNghiem:
        'Duy trì 3–4 bữa cháo gạo lứt bí đỏ đậu đỏ rong biển mỗi tuần kết hợp cắt giảm dầu chiên đi chiên lại giúp giảm nhanh cảm giác đắng miệng buổi sáng, tức nhẹ mạn sườn phải và hỗ trợ chỉ số mỡ máu ổn định bền vững.',
      protocolSteps: [
        'Ninh 1/2 chén Gạo Lứt Phúc Thọ + 2 muỗng Đậu Đỏ Azuki (đã ngâm) với bí đỏ cắt khối cho nhừ mịn.',
        'Trước khi tắt bếp 3 phút, thả 1 nắm nhỏ Canh Rong Biển 1,2,3 Ngon và nêm 1 muỗng cà phê Bột Nêm Ngưu Báng.',
        'Dùng ấm vào bữa sáng hoặc bữa tối nhẹ, nhai chậm để kích thích túi mật co bóp nhịp nhàng.',
      ],
    },
  },
  {
    videoId: 'zVAJ6bPL9Ng',
    title: 'Gan — "Người Hùng Thầm Lặng": 6 Chức Năng Sống Còn & Cách Phục Hồi Gan',
    shortTitle: '6 Chức Năng Sống Còn & Phục Hồi Gan',
    topic: 'Gan, Thận & Nội Tạng',
    duration: '41:10',
    summary:
      'Hiểu rõ nhà máy sinh hóa vĩ đại của cơ thể (tổng hợp >3.000 chất, Albumin, Ferritin), khung giờ vàng Can Đởm 22h–2h sáng và cách giảm tải cho gan bằng thực dưỡng sạch.',
    highlightBadge: 'Giờ vàng Can Đởm 22h–2h',
    comboTitle: 'Combo Giảm Tải & Phục Hồi Chức Năng Gan Tự Nhiên',
    chapters: [
      {
        time: '06:00',
        seconds: 360,
        label: '6 chức năng sống còn của Gan: Tổng hợp >3.000 hóa chất, Albumin & Ferritin',
        keywords: ['chức năng gan', 'albumin', 'ferritin', '3000 hóa chất', 'đường dị sinh'],
        matchedProductHandle: 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
      },
      {
        time: '19:20',
        seconds: 1160,
        label: 'Cơ chế quá tải đạm động vật, hóa chất phụ gia & bệnh tự miễn liên quan đến gan',
        keywords: ['tự miễn', 'kháng nguyên', 'đạm động vật', 'phụ gia', 'ngưu báng'],
        matchedProductHandle: 'nhan-ban-tu-bot-nem-nguu-bang-1kg',
      },
      {
        time: '31:45',
        seconds: 1905,
        label: 'Giờ vàng thải độc 22h–2h sáng, chườm muối hột ấm & trợ phương thanh mát gan',
        keywords: ['22h', 'giờ vàng', 'chườm muối', 'sắn dây', 'phục hồi gan'],
        matchedProductHandle: 'bot-san-day-460gr',
      },
    ],
    linkedProducts: [
      {
        handle: 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
        role: 'Cung cấp dưỡng chất kiềm hóa tự nhiên từ 5 loại rau củ giúp giảm gánh nặng chuyển hóa cho tế bào gan.',
      },
      {
        handle: 'bot-san-day-460gr',
        role: 'Thanh nhiệt, giải độc nhẹ nhàng cho người nóng gan, nổi mẩn hoặc men gan tăng.',
      },
      {
        handle: 'nhan-ban-tu-bot-nem-nguu-bang-1kg',
        role: 'Thay thế hoàn toàn bột ngọt và gia vị tổng hợp — nguồn gánh nặng thầm lặng đối với gan.',
      },
    ],
    symptomKeywords: [
      'gan nhiễm mỡ',
      'men gan cao',
      'nóng gan',
      'mẩn ngứa',
      'viêm gan',
      'bệnh tự miễn',
      'thức khuya',
      'vàng da',
      'xơ gan',
    ],
    ingredientKeywords: [
      'canh dưỡng sinh',
      'bột sắn dây',
      'bột nêm ngưu báng',
      'muối hột',
      'gia vị sạch',
    ],
    mechanismKeywords: [
      'albumin',
      'ferritin',
      'đường dị sinh',
      '22h',
      'tý ngọ lưu chu',
      'chườm muối',
      'kháng nguyên',
      '3000 hóa chất',
    ],
    monograph: {
      thucDuong:
        'Gan không có dây thần kinh cảm giác đau ở nhu mô nên thường âm thầm gánh chịu quá tải suốt nhiều năm trước khi phát tín hiệu. Cách thương gan thiết thực nhất trong thực dưỡng hiện đại là "ngừng nạp rác hóa học": dọn sạch gia vị phụ gia công nghiệp trong gian bếp, hạn chế rượu bia – đường tinh luyện và ưu tiên thực phẩm hữu cơ nguyên cám.',
      dongY:
        'Theo quy luật Tý Ngọ Lưu Chu của Đông y, 23h–1h là giờ Đởm (túi mật) và 1h–3h là giờ Can (gan) tàng huyết, thanh lọc và tái tạo. "Nhân ngọa tắc huyết quy vu Can" — con người nằm ngủ sâu trước 22h30 thì huyết mới trở về nuôi dưỡng và sửa chữa tế bào gan trọn vẹn.',
      tayY:
        'Gan thực hiện hơn 500 chức năng sinh hóa và tổng hợp trên 3.000 hợp chất thiết yếu, trong đó có các protein chất mang sống còn như Albumin (giữ áp lực keo máu), Ferritin (dự trữ sắt) và cơ chế tân tạo đường (đường dị sinh) giữ ổn định năng lượng não bộ. Khi nạp quá nhiều phụ gia thực phẩm và đạm khó tiêu, hàng rào ruột suy yếu khiến các mảnh protein lạ đi qua tĩnh mạch cửa làm gan phải tăng cường xử lý miễn dịch.',
      thucNghiem:
        'Kết hợp ngủ sớm trước 22h30, chườm túi muối hột rang ấm nhẹ vùng hạ sườn phải 15 phút buổi tối, dùng bột nêm ngưu báng thay bột ngọt và uống đều Canh Dưỡng Sinh giúp nhiều người cải thiện rõ các chỉ số men gan và giảm mệt mỏi uể oải sau 6–8 tuần.',
      protocolSteps: [
        'Thay toàn bộ hạt nêm công nghiệp trong bếp bằng Bột Nêm Ngưu Báng 100% thuần thực vật.',
        'Uống 1–2 gói Canh Dưỡng Sinh hòa tan vào sáng sớm và giữa buổi chiều lúc bụng trống.',
        'Đi ngủ trước 22h30 để giữ trọn khung giờ vàng tái tạo Can – Đởm (22h–2h sáng).',
      ],
    },
  },
  {
    videoId: 'tY3lNO324gc',
    title: 'Nâng Cao Sức Khỏe Của Thận Là Gốc Của Sự Sống & Thực Nghiệm Tan Sỏi Thận',
    shortTitle: 'Dưỡng Thận Gốc Sự Sống & Tan Sỏi Thận',
    topic: 'Gan, Thận & Nội Tạng',
    duration: '1:57:01',
    summary:
      'Chuyên luận toàn diện về tạng Thận theo y lý Hải Thượng Lãn Ông ("Thủy thăng Hỏa giáng"), vai trò hormone tạo máu Erythropoietin và chứng thực tan sỏi thận 8mm sau 3 tháng.',
    highlightBadge: 'Y lý Hải Thượng Lãn Ông · Sỏi thận',
    comboTitle: 'Combo Ngũ Sắc Đen Đỏ Dưỡng Thận & Lợi Thủy',
    chapters: [
      {
        time: '08:30',
        seconds: 510,
        label: 'Y lý Hải Thượng Lãn Ông: "Thủy thăng Hỏa giáng" & Phân biệt Thận âm – Thận dương',
        keywords: ['hải thượng lãn ông', 'thủy thăng hỏa giáng', 'thận âm', 'thận dương'],
        matchedProductHandle: 'gao-lut-den-huyen-ngoc-2kg',
      },
      {
        time: '42:15',
        seconds: 2535,
        label: 'Thực phẩm "Đồng hình tương bổ" dưỡng Thận: Xích Tiểu Đậu, Gạo Lứt Đen, Mè Đen',
        keywords: ['đồng hình tương bổ', 'xích tiểu đậu', 'mè đen', 'gạo lứt đen', 'kỷ tử'],
        matchedProductHandle: 'xich-tieu-dau-song-1-kg',
      },
      {
        time: '1:21:30',
        seconds: 4890,
        label: 'Cơ chế kết tinh Sỏi thận & Chứng thực tan sỏi thận 8 ly sau 3 tháng ăn đúng',
        keywords: ['sỏi thận', 'tan sỏi', '8 ly', '8mm', 'lọc cầu thận', 'tiểu đêm'],
        matchedProductHandle: 'me-den-huu-co-c-lavie-vn-200g',
      },
    ],
    linkedProducts: [
      {
        handle: 'gao-lut-den-huyen-ngoc-2kg',
        role: 'Sắc đen quy kinh Thận, giàu Anthocyanin bảo vệ vi mạch cầu thận khỏi stress oxy hóa.',
      },
      {
        handle: 'xich-tieu-dau-song-1-kg',
        role: 'Hạt đậu có hình dáng đồng hình quả thận, tính bình lợi thủy, hỗ trợ thông tiểu giảm phù nhẹ.',
      },
      {
        handle: 'me-den-huu-co-c-lavie-vn-200g',
        role: 'Bổ Thận tinh, đen tóc, bổ sung Canxi thực vật tự nhiên dễ hấp thu không gây lắng cặn.',
      },
      {
        handle: 'ky-tu-huu-co-c-lavie-170g',
        role: 'Hãm trà hoặc nấu canh bổ Can Thận âm, hỗ trợ sáng mắt giảm đau mỏi lưng gối.',
      },
    ],
    symptomKeywords: [
      'suy thận',
      'thận yếu',
      'sỏi thận',
      'tiểu đêm',
      'đau lưng',
      'mỏi gối',
      'rụng tóc',
      'chạy thận',
      'ù tai',
      'phù chân',
    ],
    ingredientKeywords: [
      'xích tiểu đậu',
      'đậu đen',
      'mè đen',
      'gạo lứt đen',
      'huyền ngọc',
      'kỷ tử',
      'cháo nano',
    ],
    mechanismKeywords: [
      'thủy thăng hỏa giáng',
      'hải thượng lãn ông',
      'thận âm hư',
      'thận dương hư',
      'lọc cầu thận',
      'erythropoietin',
      'đồng hình tương bổ',
    ],
    monograph: {
      thucDuong:
        'Thận là "tiên thiên chi bản" — bộ lọc tinh vi quyết định độ sạch của dòng máu và sức bền tuổi thọ. Thực dưỡng bảo vệ thận tập trung vào 3 nguyên tắc: giảm mặn công nghiệp và giảm đạm động vật dư thừa (vốn sinh nhiều ure, axit uric làm quá tải cầu thận), uống nước vừa đủ theo nhu cầu từng ngụm nhỏ, và bổ sung nhóm hạt màu đen – đỏ hình quả thận.',
      dongY:
        'Đại danh y Hải Thượng Lãn Ông đúc kết nguyên lý "Thủy thăng Hỏa giáng" (Tâm Thận tương giao): Thận thủy phải đủ đầy để dâng lên làm mát Tâm hỏa, còn Tâm hỏa đi xuống sưởi ấm Thận thủy. Áp dụng nguyên lý "Đồng hình tương bổ" và "Ngũ sắc nhập tạng", các hạt mang sắc đen (Gạo Lứt Đen Huyền Ngọc, Mè Đen) và hình quả thận (Xích Tiểu Đậu) có ái lực đặc biệt giúp dưỡng Thận tinh và lợi thủy.',
      tayY:
        'Ngoài nhiệm vụ lọc khoảng 180 lít dịch cầu thận mỗi ngày để duy trì cân bằng nước – điện giải, thận còn tiết hormone Erythropoietin kích thích tủy xương tạo hồng cầu và hoạt hóa Vitamin D. Khi nước tiểu bị axit hóa kéo dài do ăn quá nhiều thịt đỏ, nước ngọt và ít rau củ kiềm, tinh thể Oxalat/Urat dễ kết tụ thành sỏi thận.',
      thucNghiem:
        'Video ghi nhận trường hợp kiểm chứng thực tế viên sỏi thận 8mm (8 ly) tiêu giảm rõ rệt sau 3 tháng chuyển sang ăn thực dưỡng kiềm hóa (gạo lứt đen, nước nấu xích tiểu đậu loãng, giảm thịt đỏ, uống nước ấm từng ngụm đều trong ngày). Lưu ý: người suy thận độ 3–4 cần tham vấn bác sĩ về định lượng Kali và đạm trước khi điều chỉnh thực đơn.',
      protocolSteps: [
        'Nấu cơm Gạo Lứt Đen Huyền Ngọc kết hợp 2–3 bữa/tuần nước hầm Xích Tiểu Đậu (đậu đỏ hạt nhỏ) không đường.',
        'Dùng 1–2 muỗng cà phê muối Mè Đen hữu cơ nhai kỹ trong bữa ăn để dưỡng tinh huyết và chắc xương tóc.',
        'Uống nước ấm chia từng ngụm nhỏ rải đều ban ngày, giảm lượng nước sau 20h để hạn chế tiểu đêm.',
      ],
    },
  },
  {
    videoId: 'NJz3kJBUpQY',
    title: 'Mới Phát Hiện Tiền Tiểu Đường Chăm Sóc Ăn Uống Sao Để Đảo Ngược Bệnh?',
    shortTitle: 'Phác Đồ Ăn Uống Tiền Tiểu Đường & Tiểu Đường',
    topic: 'Tiểu Đường & Trợ Phương',
    duration: '24:34',
    summary:
      'Giải mã nguyên nhân sâu xa của kháng Insulin do mỡ nội tạng khóa thụ thể tế bào, vai trò của Axit béo chuỗi ngắn (SCFAs) từ chất xơ cám lứt và thực đơn không đường tinh luyện.',
    highlightBadge: 'SCFAs Mở Khóa Thụ Thể Insulin',
    comboTitle: 'Combo Ổn Định Đường Huyết Không Đường Tinh Luyện',
    chapters: [
      {
        time: '05:15',
        seconds: 315,
        label: 'Cách lớp chất xơ vỏ cám hãm đà tăng vọt đường huyết sau bữa ăn',
        keywords: ['vỏ cám', 'đường huyết', 'tinh bột lứt', 'tiền tiểu đường'],
        matchedProductHandle: 'gao-lut-den-huyen-ngoc-2kg',
      },
      {
        time: '05:50',
        seconds: 350,
        label: 'Lợi khuẩn tạo Axit béo chuỗi ngắn (SCFAs) giúp mở khóa thụ thể Insulin',
        keywords: ['insulin', 'thụ thể', 'axit béo chuỗi ngắn', 'scfa', 'lợi khuẩn'],
        matchedProductHandle: 'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
      },
      {
        time: '16:20',
        seconds: 980,
        label: 'Phác đồ bữa sáng không đường, chống rò rỉ ruột & đi bộ nhẹ sau ăn 15 phút',
        keywords: ['không đường', 'tami không đường', 'rò rỉ ruột', 'canh dưỡng sinh', 'đi bộ'],
        matchedProductHandle: 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
      },
    ],
    linkedProducts: [
      {
        handle: 'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
        role: '100% không đường tinh luyện, chia sẵn gói 18g chuẩn khẩu phần bữa sáng/phụ an toàn cho người tiểu đường.',
      },
      {
        handle: 'gao-lut-den-huyen-ngoc-2kg',
        role: 'Chỉ số GI thấp, giàu chất xơ hòa tan và Anthocyanin hỗ trợ giảm tốc độ hấp thu Glucose.',
      },
      {
        handle: 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
        role: 'Hỗ trợ kiềm hóa môi trường nội mô và tăng cường vi chất rau củ giảm viêm nền mạn tính.',
      },
    ],
    symptomKeywords: [
      'tiền tiểu đường',
      'tiểu đường',
      'đái tháo đường',
      'đường huyết cao',
      'kháng insulin',
      'hạ đường huyết',
      'hba1c',
      'mỡ nội tạng',
    ],
    ingredientKeywords: [
      'tinh bột lứt',
      'ngũ cốc không đường',
      'tami không đường',
      'gạo lứt đen',
      'canh dưỡng sinh',
      'trà bancha',
    ],
    mechanismKeywords: [
      'thụ thể insulin',
      'axit béo chuỗi ngắn',
      'scfa',
      'tuyến tụy',
      'rò rỉ ruột',
      'cytokine',
      'chỉ số gi',
    ],
    monograph: {
      thucDuong:
        'Giai đoạn tiền tiểu đường là "cửa sổ vàng" để điều chỉnh chuyển hóa bằng dinh dưỡng trước khi biến chứng xảy ra. Sai lầm phổ biến là cắt sạch tinh bột khiến cơ thể mệt lả và dễ tụt đường huyết; thay vào đó, thực dưỡng hiện đại giữ lượng tinh bột phức chậm tiêu (gạo lứt đen, ngũ cốc không đường) ăn theo thứ tự: rau xanh trước → đạm đậu → cơm lứt sau cùng.',
      dongY:
        'Đông y gọi tiểu đường là chứng "Tiêu khát", liên quan chặt chẽ đến Phế táo, Vị nhiệt và Thận âm hư. Thực phẩm nguyên cám vị ngọt nhạt tự nhiên, không đường cát tinh luyện giúp tư âm nhuận táo, ổn định Tỳ vận hóa mà không làm bốc hỏa đường huyết.',
      tayY:
        'Kháng Insulin phần lớn bắt nguồn từ giọt mỡ vi thể tích tụ sai chỗ trong tế bào cơ và gan làm "kẹt ổ khóa" thụ thể Insulin, kết hợp viêm mạn tính mức độ thấp do hội chứng rò rỉ ruột (giải phóng Cytokine viêm). Khi lợi khuẩn đường ruột lên men chất xơ hòa tan từ gạo lứt và ngũ cốc nguyên cám, chúng sinh ra Axit béo chuỗi ngắn (SCFAs như Butyrate, Propionate) giúp làm lành hàng rào ruột và tăng độ nhạy thụ thể Insulin tự nhiên.',
      thucNghiem:
        'Đo đường huyết mao mạch sau ăn 2 giờ cho thấy thay bữa sáng bún phở tinh bột trắng bằng 1 gói Bột Ngũ Cốc TAMI Không Đường kết hợp đi bộ chậm 15 phút sau bữa ăn giúp đường huyết phẳng êm hơn hẳn, không bị buồn ngủ hay đói cồn cào giữa buổi. Luôn duy trì theo dõi chỉ số HbA1c định kỳ với bác sĩ.',
      protocolSteps: [
        'Bữa sáng nhanh chuẩn khẩu phần: pha 1 gói Bột Ngũ Cốc TAMI Không Đường 18g với nước ấm, tuyệt đối không thêm đường tinh luyện.',
        'Bữa trưa/tối ăn theo trình tự: 1 đĩa rau xanh luộc trước → đậu hạt → 1/2 đến 1 chén cơm Gạo Lứt Đen Huyền Ngọc nhai kỹ.',
        'Đi bộ nhẹ nhàng 15 phút sau bữa ăn để cơ bắp tiêu thụ Glucose tự nhiên không cần ép tụy tiết quá nhiều Insulin.',
      ],
    },
  },
  {
    videoId: 'GbESG7OKoaI',
    title: 'Siêu Thực Phẩm Vi Chất Xanh & Công Thức "Cháo Nano Gạo Lứt" Nồi Áp Suất',
    shortTitle: 'Vi Chất Xanh & Công Thức Cháo Nano Gạo Lứt',
    topic: 'Tiểu Đường & Trợ Phương',
    duration: '27:14',
    summary:
      'Hướng dẫn công thức "Cháo Nano Gạo Lứt" thủy phân mềm mịn bằng nồi áp suất (tỷ lệ 1 chén cơm lứt : 4 chén nước khoáng) kết hợp vi chất xanh cho người suy kiệt, hậu phẫu hoặc răng yếu.',
    highlightBadge: 'Phục hồi suy kiệt · Cháo Nano',
    comboTitle: 'Combo Cháo Nano Gạo Lứt & Vi Chất Xanh Phục Hồi',
    chapters: [
      {
        time: '04:05',
        seconds: 245,
        label: 'Vai trò 9 axit amin thiết yếu & siêu thực phẩm vi chất xanh nuôi tế bào gan',
        keywords: ['vi chất xanh', '9 axit amin', 'tảo xoắn', 'tami green', 'suy kiệt'],
        matchedProductHandle: 'bot-ngu-coc-tami-green-300gr',
      },
      {
        time: '13:20',
        seconds: 800,
        label: 'Công thức "Cháo Nano Gạo Lứt" nồi áp suất (1 chén cơm lứt : 4 nước khoáng)',
        keywords: ['cháo nano', 'nồi áp suất', 'thủy phân', '1:4', 'người bệnh'],
        matchedProductHandle: 'gao-lut-dinh-duong-phuc-tho-1kg',
      },
      {
        time: '21:10',
        seconds: 1270,
        label: 'Cách cân bằng vị thanh lành với lượng nhỏ Đường Mía Hữu Cơ khi hạ đường huyết',
        keywords: ['đường mía hữu cơ', 'hạ đường huyết', 'người lớn tuổi', 'dễ nuốt'],
        matchedProductHandle: 'duong-mia-huu-co-c-lavie-vn-450g',
      },
    ],
    linkedProducts: [
      {
        handle: 'bot-ngu-coc-tami-green-300gr',
        role: 'Bổ sung nguồn vi chất xanh, diệp lục và axit amin thực vật tinh khiết cho người cần phục hồi.',
      },
      {
        handle: 'gao-lut-dinh-duong-phuc-tho-1kg',
        role: 'Nguyên liệu chuẩn để nấu cơm rồi thủy phân áp suất thành Cháo Nano mịn như kem sữa.',
      },
      {
        handle: 'duong-mia-huu-co-c-lavie-vn-450g',
        role: 'Đường mía thô hữu cơ giữ khoáng tự nhiên (dùng lượng nhỏ cho người gầy yếu không bị tiểu đường).',
      },
    ],
    symptomKeywords: [
      'suy kiệt',
      'hậu phẫu',
      'người bệnh nặng',
      'khó nuốt',
      'răng yếu',
      'ăn không ngon',
      'thiếu chất',
      'mệt mỏi',
    ],
    ingredientKeywords: [
      'cháo nano',
      'vi chất xanh',
      'tảo xoắn',
      'tami green',
      'gạo lứt phúc thọ',
      'đường mía hữu cơ',
      'nồi áp suất',
    ],
    mechanismKeywords: [
      '9 axit amin',
      'thủy phân tinh bột',
      'áp suất cao',
      'dễ hấp thu',
      'phục hồi tế bào',
    ],
    monograph: {
      thucDuong:
        'Với người cao tuổi răng yếu, người sau ốm dậy hoặc hệ tiêu hóa đang suy kiệt, việc nhai cơm gạo lứt thông thường đôi khi vượt quá khả năng tiêu hóa. Công thức "Cháo Nano Gạo Lứt" kết hợp vi chất xanh là giải pháp cầu nối hoàn hảo: giữ nguyên giá trị hạt lứt toàn phần nhưng ở dạng mịn dễ thấm qua niêm mạc ruột nhất.',
      dongY:
        'Khi chính khí suy hư, Tỳ Vị không đủ hỏa lực để nghiền nát thức ăn thô. Phương pháp nấu hai lửa (nấu thành cơm gạo lứt trước rồi hầm tiếp dưới áp suất cao) giúp "ngoại hỏa" thay thế một phần công việc của Tỳ Vị, biến tinh hoa cốc khí thành dạng lỏng ấm dễ hóa sinh khí huyết.',
      tayY:
        'Dưới nhiệt độ và áp suất cao trong nồi áp suất (tỷ lệ 1 chén cơm gạo lứt : 4 chén nước sạch), các chuỗi tinh bột phức và màng xơ cám được hồ hóa và thủy phân sâu, giúp diện tích tiếp xúc với enzyme tiêu hóa tăng lên gấp nhiều lần. Kết hợp cùng nguồn vi chất xanh giàu 9 axit amin thiết yếu giúp gan có đủ nguyên liệu tổng hợp protein huyết tương phục hồi mô tổn thương.',
      thucNghiem:
        'Nhiều gia đình chăm sóc cha mẹ lớn tuổi hoặc người bệnh sau đợt điều trị dài ngày chia sẻ rằng bát Cháo Nano mịn mượt ấm nóng xen kẽ 1 ly Tami Green giúp người bệnh ăn ngon miệng, không đầy trướng bụng và hồi sức rõ rệt từng tuần.',
      protocolSteps: [
        'Lấy 1 chén cơm Gạo Lứt Phúc Thọ đã nấu chín, thêm 4 chén nước sạch (tỷ lệ 1:4) cho vào nồi áp suất hầm nhừ 45–60 phút rồi xay/đánh mịn.',
        'Dùng ấm vào bữa sáng hoặc bữa chiều; người gầy yếu không tiểu đường có thể thêm 1/2 muỗng Đường Mía Hữu Cơ hoặc muối mè tùy khẩu vị.',
        'Bổ sung 1 ly Bột Ngũ Cốc Tami Green giữa buổi để cung cấp thêm vi chất xanh và axit amin thiết yếu.',
      ],
    },
  },
];

export function getVideoThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getVideoById(videoId: string): VideoLibraryRecord | undefined {
  return VIDEO_LIBRARY_12.find((v) => v.videoId === videoId);
}

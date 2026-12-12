import fs from 'node:fs';
import path from 'node:path';

const TARGET_HANDLES = [
  'gao-lut-nau-2kg',
  'muoi-hong-himalaya-nguyen-hat-vipep-hu-nhua-500g',
  'muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g',
  'gao-lut-den-huyen-ngoc-2kg',
  'bot-san-day-460gr',
  'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
  'tra-la-sen-20-goi',
  'nhan-ban-tu-bot-nem-nguu-bang-1kg',
  'bot-nem-nguu-bang-450g',
  'bot-nem-nguu-bang-200-g',
  'dau-lang-do-huu-co-c-lavie-200g',
  'gao-lut-tim-than-export-1kg',
  'gao-lut-st25-export-tui-2kg',
] as const;

const SENSITIVE_REGEX =
  /(chữa|điều trị|trị bệnh|ung thư|tiểu đường|đái tháo đường|huyết áp|gout|gút|hạ đường|giải độc|thải độc|kiềm hóa|đào thải độc tố|ngăn ngừa bệnh|phòng bệnh)/gi;

const STANDARD_DISCLAIMER_TEXT =
  'Sản phẩm là thực phẩm, không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.';
const STANDARD_DISCLAIMER_HTML = `<p><em>Lưu ý: ${STANDARD_DISCLAIMER_TEXT}</em></p>`;

interface ReplacementRule {
  pattern: RegExp;
  replacement: string;
  originalSummary: string;
  replacementSummary: string;
}

interface ChangeLogEntry {
  handle: string;
  title: string;
  original: string;
  replacement: string;
}

const RULES_BY_HANDLE: Record<string, ReplacementRule[]> = {
  'gao-lut-nau-2kg': [
    {
      pattern: /Khi sử dụng sẽ giúp cơ thể luôn khỏe mạnh, phòng chống được rất nhiều căn bệnh khác nhau\./i,
      replacement:
        'Khi sử dụng thường xuyên sẽ góp phần mang lại bữa cơm giàu dưỡng chất và cân bằng hơn mỗi ngày.',
      originalSummary:
        'Khi sử dụng sẽ giúp cơ thể luôn khỏe mạnh, phòng chống được rất nhiều căn bệnh khác nhau.',
      replacementSummary:
        'Khi sử dụng thường xuyên sẽ góp phần mang lại bữa cơm giàu dưỡng chất và cân bằng hơn mỗi ngày.',
    },
    {
      pattern:
        /Trong 200 gam gạo lứt nâu có thể cung cấp cho bạn đực 248 calo, 52 gam carbohydrate, 5\.5 gam protein, 3 gam chất xơ,\.\.\.Những chất này vô cùng tốt cho sức khỏe, không gây ra những căn bệnh như máu nhiễm mỡ, tiểu đường, huyết áp,\.\./i,
      replacement:
        'Trong 200 gam gạo lứt nâu cung cấp khoảng 248 calo, 52 gam carbohydrate, 5,5 gam đạm thực vật và 3 gam chất xơ tự nhiên. Nguồn dưỡng chất nguyên cám này rất phù hợp cho bữa ăn thanh đạm, cân bằng hằng ngày của cả gia đình.',
      originalSummary:
        'Trong 200 gam gạo lứt nâu có thể cung cấp cho bạn đực 248 calo... không gây ra những căn bệnh như máu nhiễm mỡ, tiểu đường, huyết áp,..',
      replacementSummary:
        'Trong 200 gam gạo lứt nâu cung cấp khoảng 248 calo, 52 gam carbohydrate, 5,5 gam đạm thực vật và 3 gam chất xơ tự nhiên. Nguồn dưỡng chất nguyên cám này rất phù hợp cho bữa ăn thanh đạm, cân bằng hằng ngày của cả gia đình.',
    },
    {
      pattern:
        /<em><strong>Tốt cho tim:<\/strong><\/em> Khi sử dụng gạo lứt nâu sẽ giúp bạn phòng chống được nguy cơ bị đột quỵ, đau tim do loại gạo này có chứa chất proanthocyanidin và hàm lượng magie dồi dào\./i,
      replacement:
        '<em><strong>Giàu khoáng chất tự nhiên:</strong></em> Lớp cám gạo lứt nâu giữ lại hợp chất thực vật proanthocyanidin và hàm lượng magie tự nhiên dồi dào cho khẩu phần ăn hằng ngày.',
      originalSummary:
        'Tốt cho tim: Khi sử dụng gạo lứt nâu sẽ giúp bạn phòng chống được nguy cơ bị đột quỵ, đau tim do loại gạo này có chứa chất proanthocyanidin và hàm lượng magie dồi dào.',
      replacementSummary:
        'Giàu khoáng chất tự nhiên: Lớp cám gạo lứt nâu giữ lại hợp chất thực vật proanthocyanidin và hàm lượng magie tự nhiên dồi dào cho khẩu phần ăn hằng ngày.',
    },
    {
      pattern:
        /<strong><em>Ngăn ngừa và điều trị bệnh tiểu đường<\/em><\/strong>: Khi ăn gạo trắng lâu dài lượng tinh bột vào cơ thể sẽ chuyển hóa thành đường, gây thặng dư đường \(chính là nguồn gốc của bệnh tiểu đường\)\. Nhưng gạo lứt lại có khả năng kiểm soát lượng đường trong máu, hạn chế tăng glucose\. Giúp phòng chống và điều trị bệnh tiểu đường\./i,
      replacement:
        '<strong><em>Tinh bột chuyển hóa chậm, giàu chất xơ</em></strong>: So với gạo trắng tinh chế, gạo lứt nâu giữ nguyên lớp cám giàu chất xơ giúp quá trình tiêu hóa tinh bột diễn ra từ từ và tạo cảm giác no lâu. Sản phẩm là lựa chọn nguyên cám quen thuộc cho thực đơn ăn lành mạnh, hạn chế tinh bột tinh chế hằng ngày.',
      originalSummary:
        'Ngăn ngừa và điều trị bệnh tiểu đường: ... Giúp phòng chống và điều trị bệnh tiểu đường.',
      replacementSummary:
        'Tinh bột chuyển hóa chậm, giàu chất xơ: So với gạo trắng tinh chế, gạo lứt nâu giữ nguyên lớp cám giàu chất xơ giúp quá trình tiêu hóa tinh bột diễn ra từ từ và tạo cảm giác no lâu. Sản phẩm là lựa chọn nguyên cám quen thuộc cho thực đơn ăn lành mạnh, hạn chế tinh bột tinh chế hằng ngày.',
    },
  ],
  'muoi-hong-himalaya-nguyen-hat-vipep-hu-nhua-500g': [
    {
      pattern:
        /Giúp cơ thể thải độc: Muối himalaya có hơn 80 khoáng chất và nguyên tố, bao gồm kali, sắt và canxi\. Tất cả những khoáng chất này đều hổ trợ quá trình giải độc tự nhiên của cơ thể và thúc đẩy loại bỏ vi khuẩn\./i,
      replacement:
        'Giàu khoáng chất tự nhiên: Muối hồng Himalaya chứa hơn 80 khoáng chất và nguyên tố vi lượng tự nhiên như kali, sắt và canxi, mang lại vị mặn dịu thanh và hậu ngọt nhẹ cho các món canh, hầm, nướng và muối rau củ hằng ngày.',
      originalSummary:
        'Giúp cơ thể thải độc: Muối himalaya có hơn 80 khoáng chất... hổ trợ quá trình giải độc tự nhiên của cơ thể và thúc đẩy loại bỏ vi khuẩn.',
      replacementSummary:
        'Giàu khoáng chất tự nhiên: Muối hồng Himalaya chứa hơn 80 khoáng chất và nguyên tố vi lượng tự nhiên như kali, sắt và canxi, mang lại vị mặn dịu thanh và hậu ngọt nhẹ cho các món canh, hầm, nướng và muối rau củ hằng ngày.',
    },
    {
      pattern: /Góp phần làm giảm huyết áp do có chứa ít natri hơn muối ăn đã qua chế biến\./i,
      replacement:
        'Vị mặn dịu tự nhiên, không chát gắt, giúp dễ dàng nêm nếm vừa miệng theo khẩu vị thanh đạm của gia đình.',
      originalSummary: 'Góp phần làm giảm huyết áp do có chứa ít natri hơn muối ăn đã qua chế biến.',
      replacementSummary:
        'Vị mặn dịu tự nhiên, không chát gắt, giúp dễ dàng nêm nếm vừa miệng theo khẩu vị thanh đạm của gia đình.',
    },
  ],
  'muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g': [
    {
      pattern:
        /Giúp cơ thể thải độc: Muối himalaya có hơn 80 khoáng chất và nguyên tố, bao gồm kali, sắt và canxi\. Tất cả những khoáng chất này đều hổ trợ quá trình giải độc tự nhiên của cơ thể và thúc đẩy loại bỏ vi khuẩn\./i,
      replacement:
        'Giàu khoáng chất tự nhiên: Muối hồng Himalaya chứa hơn 80 khoáng chất và nguyên tố vi lượng tự nhiên như kali, sắt và canxi, dạng xay nhuyễn dễ hòa tan giúp món canh, món kho, salad và nước chấm tròn vị hơn.',
      originalSummary:
        'Giúp cơ thể thải độc: Muối himalaya có hơn 80 khoáng chất... hổ trợ quá trình giải độc tự nhiên của cơ thể và thúc đẩy loại bỏ vi khuẩn.',
      replacementSummary:
        'Giàu khoáng chất tự nhiên: Muối hồng Himalaya chứa hơn 80 khoáng chất và nguyên tố vi lượng tự nhiên như kali, sắt và canxi, dạng xay nhuyễn dễ hòa tan giúp món canh, món kho, salad và nước chấm tròn vị hơn.',
    },
    {
      pattern: /Góp phần làm giảm huyết áp do có chứa ít natri hơn muối ăn đã qua chế biến\./i,
      replacement:
        'Vị mặn dịu tự nhiên, không chát gắt, giúp dễ dàng nêm nếm vừa miệng theo khẩu vị thanh đạm của gia đình.',
      originalSummary: 'Góp phần làm giảm huyết áp do có chứa ít natri hơn muối ăn đã qua chế biến.',
      replacementSummary:
        'Vị mặn dịu tự nhiên, không chát gắt, giúp dễ dàng nêm nếm vừa miệng theo khẩu vị thanh đạm của gia đình.',
    },
  ],
  'gao-lut-den-huyen-ngoc-2kg': [
    {
      pattern:
        /Gạo giàu chất xơ, ít đường và có nhiều hợp chất thực vật giúp ngăn ngừa bệnh tim, đẩy lùi ung thư, <strong>tốt cho sức khỏe người tiểu đường<\/strong>\./i,
      replacement:
        'Gạo giàu chất xơ, ít đường và chứa nhiều hợp chất thực vật anthocyanin tự nhiên từ lớp cám đen, <strong>rất phù hợp cho thực đơn thực dưỡng và người ưu tiên tinh bột nguyên cám</strong>.',
      originalSummary:
        'Gạo giàu chất xơ, ít đường và có nhiều hợp chất thực vật giúp ngăn ngừa bệnh tim, đẩy lùi ung thư, tốt cho sức khỏe người tiểu đường.',
      replacementSummary:
        'Gạo giàu chất xơ, ít đường và chứa nhiều hợp chất thực vật anthocyanin tự nhiên từ lớp cám đen, rất phù hợp cho thực đơn thực dưỡng và người ưu tiên tinh bột nguyên cám.',
    },
  ],
  'bot-san-day-460gr': [
    {
      pattern:
        /Phù hợp cho người cần thanh nhiệt, giải độc, người ăn chay, trẻ em, người lớn tuổi và phụ nữ chăm sóc da\./i,
      replacement:
        'Phù hợp cho người thích thức uống thanh mát tự nhiên, người ăn chay, trẻ em, người lớn tuổi và cả gia đình dùng pha chín hoặc nấu chè, súp hằng ngày.',
      originalSummary:
        'Phù hợp cho người cần thanh nhiệt, giải độc, người ăn chay, trẻ em, người lớn tuổi và phụ nữ chăm sóc da.',
      replacementSummary:
        'Phù hợp cho người thích thức uống thanh mát tự nhiên, người ăn chay, trẻ em, người lớn tuổi và cả gia đình dùng pha chín hoặc nấu chè, súp hằng ngày.',
    },
  ],
  'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi': [
    {
      pattern:
        /<p><strong>Canh dưỡng sinh có tác dụng làm kiềm hóa[\s\S]*?<\/ul>/i,
      replacement: [
        '<p><strong>Canh dưỡng sinh hòa tan là thức uống rau củ ấm nóng tiện lợi từ 5 loại nguyên liệu thực vật theo tỷ lệ truyền thống, dễ kết hợp trong thực đơn hằng ngày:</strong></p>',
        '<p>+ Hương vị rau củ ngọt thanh dịu nhẹ tự nhiên, thơm mùi nấm đông cô và củ ngưu báng mà không cần mất nhiều giờ ninh hầm.</p>',
        '<p>+ Pha chế cực nhanh trong 1 phút chỉ với 80–100ml nước sôi, thưởng thức khi còn ấm trước bữa ăn khoảng 15 phút hoặc giữa giờ làm việc.</p>',
        '<p>+ Thiết kế hộp 60 gói nhỏ gọn, định lượng sẵn, rất tiện mang theo đến văn phòng, đi công tác hoặc du lịch xa nhà.</p>',
        '<p>+ Phù hợp cho người ăn chay, người ăn thực dưỡng, người bận rộn ít có thời gian nấu canh rau củ và cả gia đình muốn bổ sung nước rau củ ấm mỗi ngày.</p>',
        '<p><strong>Gợi ý kết hợp thực đơn thực dưỡng cùng Canh Dưỡng Sinh hòa tan:</strong></p>',
        '<ul>',
        '<li>Uống ấm 1 gói vào buổi sáng hoặc trước bữa ăn chính 15 phút để tạo cảm giác nhẹ bụng, ấm áp.</li>',
        '<li>Kết hợp cùng cơm gạo lứt muối mè, các món kho nhạt và rau củ hấp để bữa cơm gia đình thêm tròn vị thanh đạm.</li>',
        '<li>Có thể dùng 1–3 gói mỗi ngày tùy nhu cầu và khẩu vị cá nhân, pha bằng cốc sứ hoặc thủy tinh giữ nhiệt tốt.</li>',
        '<li>Phù hợp cho người cao tuổi, nhân viên văn phòng và người yêu thích thức uống thuần thực vật không phụ gia.</li>',
        '<li>Giữ trọn màu sắc và vị ngọt tự nhiên từ cà rốt, củ cải trắng, lá củ cải trắng, nấm đông cô và củ ngưu báng.</li>',
        '</ul>',
      ].join(''),
      originalSummary:
        'Canh dưỡng sinh có tác dụng làm kiềm hóa nhanh chóng dịch thể máu huyết... Giải độc bia rượu... Sản phẩm đào thải độc tố nhanh ra khỏi cơ thể bạn, hỗ trợ điều trị các bệnh: Cảm ho, viêm loét dạ dày, HP, Gout, Viêm gan siêu vi A, B, C, D...',
      replacementSummary:
        'Canh dưỡng sinh hòa tan là thức uống rau củ ấm nóng tiện lợi từ 5 loại nguyên liệu thực vật theo tỷ lệ truyền thống (hương vị ngọt thanh, pha nhanh 1 phút, hộp 60 gói tiện mang theo, gợi ý kết hợp bữa cơm thực dưỡng hằng ngày).',
    },
  ],
  'tra-la-sen-20-goi': [
    {
      pattern:
        /Sản phẩm phù hợp với hầu hết mọi người, Đặc biệt đối với người muốn giảm cân, kiểm soát mỡ máu, hỗ trợ tim[\s\u00a0&nbsp;]+mạch,[\s\u00a0&nbsp;]+cải thiện giấc ngủ, tiêu hóa và thanh lọc cơ thể\. Tuy nhiên, phụ nữ mang thai và người huyết áp thấp nên[\s\u00a0&nbsp;]+hạn chế sử dụng\./i,
      replacement:
        'Sản phẩm phù hợp với hầu hết mọi người yêu thích trà thảo mộc nhẹ nhàng, đặc biệt người đang theo đuổi lối sống thanh đạm, muốn thưởng thức thức uống ấm bụng sau bữa ăn và thư giãn vào buổi chiều tối. Lưu ý: phụ nữ mang thai hoặc người có thể trạng đặc biệt nên tham khảo ý kiến chuyên gia dinh dưỡng trước khi sử dụng.',
      originalSummary:
        'Sản phẩm phù hợp với hầu hết mọi người... Tuy nhiên, phụ nữ mang thai và người huyết áp thấp nên hạn chế sử dụng.',
      replacementSummary:
        'Sản phẩm phù hợp với hầu hết mọi người yêu thích trà thảo mộc nhẹ nhàng, đặc biệt người đang theo đuổi lối sống thanh đạm, muốn thưởng thức thức uống ấm bụng sau bữa ăn và thư giãn vào buổi chiều tối. Lưu ý: phụ nữ mang thai hoặc người có thể trạng đặc biệt nên tham khảo ý kiến chuyên gia dinh dưỡng trước khi sử dụng.',
    },
  ],
  'nhan-ban-tu-bot-nem-nguu-bang-1kg': [
    {
      pattern:
        /Theo tạp chí khoa học BMC \(BioMedCentral\) tại Anh, củ ngưu bàng có chứa chất chống oxy hoá, có khả năng ngăn ngừa ung thư, hạ thấp cholesterol trong máu\. Vì vậy, củ ngưu báng được mệnh danh là nhà máy lọc mỡ, lọc đường trong máu, hỗ trợ giảm béo, giảm mỡ\./i,
      replacement:
        'Củ ngưu báng vốn giàu chất xơ tự nhiên, khoáng chất và các hợp chất thực vật có lợi, mang lại vị ngọt hậu thanh tao đặc trưng cho nước dùng thực vật. Khi kết hợp cùng nấm đông cô và rau củ tươi, bột nêm giúp món canh, món kho, món xào đậm đà tròn vị mà không cần dùng đến bột ngọt công nghiệp.',
      originalSummary:
        'Theo tạp chí khoa học BMC (BioMedCentral) tại Anh, củ ngưu bàng có chứa chất chống oxy hoá, có khả năng ngăn ngừa ung thư, hạ thấp cholesterol trong máu. Vì vậy, củ ngưu báng được mệnh danh là nhà máy lọc mỡ, lọc đường trong máu, hỗ trợ giảm béo, giảm mỡ.',
      replacementSummary:
        'Củ ngưu báng vốn giàu chất xơ tự nhiên, khoáng chất và các hợp chất thực vật có lợi, mang lại vị ngọt hậu thanh tao đặc trưng cho nước dùng thực vật. Khi kết hợp cùng nấm đông cô và rau củ tươi, bột nêm giúp món canh, món kho, món xào đậm đà tròn vị mà không cần dùng đến bột ngọt công nghiệp.',
    },
  ],
  'bot-nem-nguu-bang-450g': [
    {
      pattern:
        /Theo tạp chí khoa học BMC \(BioMedCentral\) tại Anh, củ ngưu bàng có chứa chất chống oxy hoá, có khả năng ngăn ngừa ung thư, hạ thấp cholesterol trong máu\. Vì vậy, củ ngưu báng được mệnh danh là nhà máy lọc mỡ, lọc đường trong máu, hỗ trợ giảm béo, giảm mỡ\./i,
      replacement:
        'Củ ngưu báng vốn giàu chất xơ tự nhiên, khoáng chất và các hợp chất thực vật có lợi, mang lại vị ngọt hậu thanh tao đặc trưng cho nước dùng thực vật. Khi kết hợp cùng nấm đông cô và rau củ tươi, bột nêm giúp món canh, món kho, món xào đậm đà tròn vị mà không cần dùng đến bột ngọt công nghiệp.',
      originalSummary:
        'Theo tạp chí khoa học BMC (BioMedCentral) tại Anh, củ ngưu bàng có chứa chất chống oxy hoá, có khả năng ngăn ngừa ung thư, hạ thấp cholesterol trong máu. Vì vậy, củ ngưu báng được mệnh danh là nhà máy lọc mỡ, lọc đường trong máu, hỗ trợ giảm béo, giảm mỡ.',
      replacementSummary:
        'Củ ngưu báng vốn giàu chất xơ tự nhiên, khoáng chất và các hợp chất thực vật có lợi, mang lại vị ngọt hậu thanh tao đặc trưng cho nước dùng thực vật. Khi kết hợp cùng nấm đông cô và rau củ tươi, bột nêm giúp món canh, món kho, món xào đậm đà tròn vị mà không cần dùng đến bột ngọt công nghiệp.',
    },
  ],
  'bot-nem-nguu-bang-200-g': [
    {
      pattern:
        /Theo tạp chí khoa học BMC \(BioMedCentral\) tại Anh, củ ngưu bàng có chứa chất chống oxy hoá, có khả năng ngăn ngừa ung thư, hạ thấp cholesterol trong máu\. Vì vậy, củ ngưu báng được mệnh danh là nhà máy lọc mỡ, lọc đường trong máu, hỗ trợ giảm béo, giảm mỡ\./i,
      replacement:
        'Củ ngưu báng vốn giàu chất xơ tự nhiên, khoáng chất và các hợp chất thực vật có lợi, mang lại vị ngọt hậu thanh tao đặc trưng cho nước dùng thực vật. Khi kết hợp cùng nấm đông cô và rau củ tươi, bột nêm giúp món canh, món kho, món xào đậm đà tròn vị mà không cần dùng đến bột ngọt công nghiệp.',
      originalSummary:
        'Theo tạp chí khoa học BMC (BioMedCentral) tại Anh, củ ngưu bàng có chứa chất chống oxy hoá, có khả năng ngăn ngừa ung thư, hạ thấp cholesterol trong máu. Vì vậy, củ ngưu báng được mệnh danh là nhà máy lọc mỡ, lọc đường trong máu, hỗ trợ giảm béo, giảm mỡ.',
      replacementSummary:
        'Củ ngưu báng vốn giàu chất xơ tự nhiên, khoáng chất và các hợp chất thực vật có lợi, mang lại vị ngọt hậu thanh tao đặc trưng cho nước dùng thực vật. Khi kết hợp cùng nấm đông cô và rau củ tươi, bột nêm giúp món canh, món kho, món xào đậm đà tròn vị mà không cần dùng đến bột ngọt công nghiệp.',
    },
  ],
  'dau-lang-do-huu-co-c-lavie-200g': [
    {
      pattern:
        /Phòng chống lại các bệnh mạn tính như bệnh tim, bệnh béo phì, bệnh tiểu đường và duy trì một sức khoẻ lành mạnh nhờ có lượng folate trong đậu\./i,
      replacement:
        'Cung cấp nguồn folate, chất xơ và đạm thực vật tự nhiên dồi dào, góp phần đa dạng hóa khẩu phần ăn thực dưỡng và bữa ăn lành mạnh hằng ngày cho cả gia đình.',
      originalSummary:
        'Phòng chống lại các bệnh mạn tính như bệnh tim, bệnh béo phì, bệnh tiểu đường và duy trì một sức khoẻ lành mạnh nhờ có lượng folate trong đậu.',
      replacementSummary:
        'Cung cấp nguồn folate, chất xơ và đạm thực vật tự nhiên dồi dào, góp phần đa dạng hóa khẩu phần ăn thực dưỡng và bữa ăn lành mạnh hằng ngày cho cả gia đình.',
    },
  ],
  'gao-lut-tim-than-export-1kg': [
    {
      pattern:
        /2\. Bảo vệ tim mạch Gạo lứt tím hỗ trợ giảm cholesterol xấu, điều hòa huyết áp và bảo vệ thành mạch, giúp trái tim bạn khỏe mạnh hơn mỗi ngày\./i,
      replacement:
        '2. Bổ sung dưỡng chất thực vật tự nhiên: Lớp cám tím than nguyên bản cung cấp chất xơ hòa tan, khoáng chất và hợp chất thực vật tự nhiên giúp bữa cơm hằng ngày thêm phong phú và cân bằng.',
      originalSummary:
        '2. Bảo vệ tim mạch Gạo lứt tím hỗ trợ giảm cholesterol xấu, điều hòa huyết áp và bảo vệ thành mạch, giúp trái tim bạn khỏe mạnh hơn mỗi ngày.',
      replacementSummary:
        '2. Bổ sung dưỡng chất thực vật tự nhiên: Lớp cám tím than nguyên bản cung cấp chất xơ hòa tan, khoáng chất và hợp chất thực vật tự nhiên giúp bữa cơm hằng ngày thêm phong phú và cân bằng.',
    },
    {
      pattern:
        /4\. Hỗ trợ kiểm soát đường huyết và cân nặng Gạo lứt tím có chỉ số đường huyết thấp, giàu chất xơ và anthocyanin giúp kiểm soát đường huyết ổn định, hỗ trợ giảm cân và tốt cho người tiểu đường\./i,
      replacement:
        '4. Tạo cảm giác no lâu cho thực đơn lành mạnh: Gạo lứt tím giàu chất xơ nguyên cám và anthocyanin tự nhiên, giúp bữa ăn no lâu, rất phù hợp cho người ăn thực dưỡng, ăn chay và người kiểm soát khẩu phần tinh bột.',
      originalSummary:
        '4. Hỗ trợ kiểm soát đường huyết và cân nặng Gạo lứt tím có chỉ số đường huyết thấp, giàu chất xơ và anthocyanin giúp kiểm soát đường huyết ổn định, hỗ trợ giảm cân và tốt cho người tiểu đường.',
      replacementSummary:
        '4. Tạo cảm giác no lâu cho thực đơn lành mạnh: Gạo lứt tím giàu chất xơ nguyên cám và anthocyanin tự nhiên, giúp bữa ăn no lâu, rất phù hợp cho người ăn thực dưỡng, ăn chay và người kiểm soát khẩu phần tinh bột.',
    },
  ],
  'gao-lut-st25-export-tui-2kg': [
    {
      pattern:
        /Rất phù hợp cho người bị đái tháo đường, tim mạch &amp; vận động viên thể thao\./i,
      replacement:
        'Rất phù hợp cho cả gia đình, người mới bắt đầu chuyển sang ăn gạo lứt, người theo chế độ ăn thanh đạm và vận động viên thể thao.',
      originalSummary: 'Rất phù hợp cho người bị đái tháo đường, tim mạch & vận động viên thể thao.',
      replacementSummary:
        'Rất phù hợp cho cả gia đình, người mới bắt đầu chuyển sang ăn gạo lứt, người theo chế độ ăn thanh đạm và vận động viên thể thao.',
    },
  ],
};

function stripHtmlText(html: string): string {
  return html
    .normalize('NFC')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeSqlString(input: string): string {
  return input.replace(/'/g, "''");
}

function escapeMdCell(input: string): string {
  return input.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function parseOriginalProductsFromMigration0004(sqlPath: string): Map<string, { title: string; body_html: string }> {
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const map = new Map<string, { title: string; body_html: string }>();

  for (const line of sql.split('\n')) {
    if (!line.startsWith('INSERT INTO products ')) continue;
    const valsIdx = line.indexOf('VALUES (');
    if (valsIdx < 0) continue;
    const s = line.slice(valsIdx + 8);
    const fields: string[] = [];
    let i = 0;
    while (i < s.length && fields.length < 4) {
      while (s[i] === ' ' || s[i] === ',') i++;
      if (s[i] === "'") {
        i++;
        let val = '';
        while (i < s.length) {
          if (s[i] === "'") {
            if (s[i + 1] === "'") {
              val += "'";
              i += 2;
              continue;
            }
            i++;
            break;
          }
          val += s[i++];
        }
        fields.push(val);
      } else {
        let val = '';
        while (i < s.length && s[i] !== ',' && s[i] !== ')') {
          val += s[i++];
        }
        fields.push(val.trim());
      }
    }
    if (fields.length >= 4) {
      map.set(fields[2], { title: fields[1], body_html: fields[3] });
    }
  }
  return map;
}

function loadOriginalBodyMap(): {
  sourceLabel: string;
  map: Map<string, { title: string; body_html: string }>;
} {
  const tmpCatalogPath = '/tmp/catalog-original.json';
  if (fs.existsSync(tmpCatalogPath)) {
    const raw = JSON.parse(fs.readFileSync(tmpCatalogPath, 'utf8')) as {
      products?: Array<{ handle: string; title: string; body_html: string }>;
    };
    const map = new Map<string, { title: string; body_html: string }>();
    for (const p of raw.products || []) {
      map.set(p.handle, { title: p.title, body_html: p.body_html || '' });
    }
    return { sourceLabel: tmpCatalogPath, map };
  }

  const migrationPath = path.resolve(process.cwd(), 'migrations/0004_phuctho_54_products_r2_media.sql');
  return {
    sourceLabel: 'migrations/0004_phuctho_54_products_r2_media.sql',
    map: parseOriginalProductsFromMigration0004(migrationPath),
  };
}

function main(): void {
  const { sourceLabel, map: originalMap } = loadOriginalBodyMap();
  const catalogPath = path.resolve(process.cwd(), 'src/data/products-catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
    products: Array<{ handle: string; title: string; body_html: string }>;
    [key: string]: unknown;
  };

  const catalogByHandle = new Map(catalog.products.map((p) => [p.handle, p]));
  const changeLogs: ChangeLogEntry[] = [];
  const sqlStatements: string[] = [
    '-- CHỜ CHỦ SHOP DUYỆT docs/compliance/product-copy-review-v2.md TRƯỚC KHI CHẠY',
    '-- Migration 0030: Khôi phục mô tả chi tiết cho 13 sản phẩm, chỉ sửa đúng câu nhạy cảm y khoa',
    `-- Nguồn bản gốc: ${sourceLabel}`,
    '',
  ];

  let allPassed = true;
  console.log(`[restore-product-copy] Đọc bản gốc từ: ${sourceLabel}`);
  console.log('handle | gốc(chữ) | mới(chữ) | tỷ lệ | từ nhạy cảm còn lại');
  console.log('---|---|---|---|---');

  for (let idx = 0; idx < TARGET_HANDLES.length; idx++) {
    const handle = TARGET_HANDLES[idx];
    const origRecord = originalMap.get(handle);
    const catalogRecord = catalogByHandle.get(handle);

    if (!origRecord || !catalogRecord) {
      throw new Error(`Thiếu dữ liệu cho handle: ${handle}`);
    }

    const originalHtmlNfc = origRecord.body_html.normalize('NFC');
    const origTextLen = stripHtmlText(originalHtmlNfc).length;

    let updatedHtml = originalHtmlNfc;
    const rules = RULES_BY_HANDLE[handle] || [];
    for (const rule of rules) {
      if (!rule.pattern.test(updatedHtml)) {
        throw new Error(`Không khớp quy tắc sửa cho ${handle}: ${rule.originalSummary}`);
      }
      updatedHtml = updatedHtml.replace(rule.pattern, rule.replacement);
      changeLogs.push({
        handle,
        title: catalogRecord.title,
        original: rule.originalSummary,
        replacement: rule.replacementSummary,
      });
    }

    if (!updatedHtml.includes(STANDARD_DISCLAIMER_TEXT)) {
      updatedHtml = `${updatedHtml}${STANDARD_DISCLAIMER_HTML}`;
    }

    // Re-scan body excluding the mandatory legal food disclaimer sentence
    const textForAudit = stripHtmlText(updatedHtml).replace(STANDARD_DISCLAIMER_TEXT, '');
    SENSITIVE_REGEX.lastIndex = 0;
    const remainingMatches = textForAudit.match(SENSITIVE_REGEX) || [];

    const newTextLen = stripHtmlText(updatedHtml).length;
    const ratio = origTextLen > 0 ? (newTextLen / origTextLen) * 100 : 100;

    console.log(
      `${handle} | ${origTextLen} | ${newTextLen} | ${ratio.toFixed(1)}% | ${remainingMatches.length}${
        remainingMatches.length > 0 ? ` (${remainingMatches.join(', ')})` : ''
      }`
    );

    if (ratio < 85 || remainingMatches.length > 0) {
      allPassed = false;
    }

    catalogRecord.body_html = updatedHtml;
    sqlStatements.push(`-- ${idx + 1}. ${catalogRecord.title} (${handle})`);
    sqlStatements.push(
      `UPDATE products SET body_html = '${escapeSqlString(updatedHtml)}' WHERE handle = '${escapeSqlString(handle)}';`
    );
    sqlStatements.push('');
  }

  if (!allPassed) {
    throw new Error('Audit thất bại: có sản phẩm giữ dưới 85% độ dài hoặc còn từ nhạy cảm!');
  }

  // 1. Write docs/compliance/product-copy-review-v2.md
  const reviewDocPath = path.resolve(process.cwd(), 'docs/compliance/product-copy-review-v2.md');
  fs.mkdirSync(path.dirname(reviewDocPath), { recursive: true });
  const mdLines: string[] = [
    '# Đối chiếu khôi phục mô tả 13 sản phẩm (v2) — Thực Dưỡng Phúc Thọ',
    '',
    '> **Nguyên tắc:** Khôi phục toàn bộ thông tin gốc (bảng thông số, thành phần, cách nấu, hướng dẫn bảo quản, cấu trúc HTML), **chỉ sửa đúng câu chứa từ ngữ khẳng định chữa/điều trị bệnh lý** và bổ sung câu miễn trừ thực phẩm chuẩn ở cuối mô tả.',
    '> **Phạm vi:** 13 sản phẩm bị rút ngắn ở migration `0025` (giữ nguyên `mat-dua-nuoc-co-dac-huu-co-vietnipa-hop-10-goi`).',
    '> **Lưu ý trước khi chạy D1 remote:** Chủ shop duyệt bảng đối chiếu dưới đây trước khi áp dụng `migrations/0030_restore_product_copy.sql`.',
    '',
    '| handle | câu gốc | câu thay thế |',
    '|--------|---------|--------------|',
    ...changeLogs.map(
      (c) => `| \`${c.handle}\` | ${escapeMdCell(c.original)} | ${escapeMdCell(c.replacement)} |`
    ),
    '',
    '## Câu miễn trừ pháp lý chuẩn gắn cuối mô tả (13/13 sản phẩm)',
    '',
    `> *Lưu ý: ${STANDARD_DISCLAIMER_TEXT}*`,
    '',
  ];
  fs.writeFileSync(reviewDocPath, mdLines.join('\n'), 'utf8');

  // 2. Write migrations/0030_restore_product_copy.sql
  const migrationOutPath = path.resolve(process.cwd(), 'migrations/0030_restore_product_copy.sql');
  fs.writeFileSync(migrationOutPath, sqlStatements.join('\n'), 'utf8');

  // 3. Update src/data/products-catalog.json
  fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

  console.log(`\n[restore-product-copy] PASS: 13/13 sản phẩm đạt >= 85% độ dài gốc và 0 từ nhạy cảm.`);
  console.log(`[restore-product-copy] Đã xuất: docs/compliance/product-copy-review-v2.md`);
  console.log(`[restore-product-copy] Đã xuất: migrations/0030_restore_product_copy.sql`);
  console.log(`[restore-product-copy] Đã đồng bộ: src/data/products-catalog.json`);
}

main();

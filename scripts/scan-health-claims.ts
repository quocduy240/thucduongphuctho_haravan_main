import fs from 'node:fs';
import path from 'node:path';

interface RawCatalogProduct {
  id: number;
  title: string;
  handle: string;
  vendor?: string;
  product_type?: string;
  body_html?: string;
  tags?: string;
}

const HEALTH_CLAIM_REGEX =
  /(chữa|điều trị|trị bệnh|ung thư|tiểu đường|đái tháo đường|huyết áp|gout|hạ đường|giải độc|thải độc|kiềm hóa)/gi;

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMatches(text: string): string[] {
  const hits = new Set<string>();
  const re = new RegExp(HEALTH_CLAIM_REGEX.source, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    hits.add(m[0].toLowerCase());
  }
  return [...hits];
}

const COMPLIANT_BODY_HTML_BY_HANDLE: Record<string, string> = {
  'mat-dua-nuoc-co-dac-huu-co-vietnipa-hop-10-goi':
    '<p><strong>Mật Dừa Nước Cô Đặc Hữu Cơ VIETNIPA (Hộp 10 gói)</strong> là chất tạo ngọt thực vật tự nhiên thu hoạch từ cuống dừa nước tại vùng ngập mặn Cần Giờ, đạt chứng nhận hữu cơ USDA, EU, JAS.</p><ul><li><strong>Thành phần:</strong> 100% mật dừa nước hữu cơ cô đặc, không biến đổi gen, không thuốc trừ sâu, không chất bảo quản.</li><li><strong>Đặc điểm:</strong> Vị ngọt thanh dịu tự nhiên, chỉ số đường huyết thấp (GI thấp), phù hợp cho người ăn chay, ăn thực dưỡng và người muốn giảm đường tinh luyện trong bữa ăn hằng ngày.</li><li><strong>Cách dùng:</strong> Pha 1 gói với nước ấm, trà thảo mộc, sữa hạt, sinh tố hoặc dùng làm gia vị kho, làm bánh.</li><li><strong>Bảo quản:</strong> Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.</li></ul>',
  'muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g':
    '<p><strong>Muối Hồng Himalaya Xay Nhuyễn Vipep (Hũ 500g)</strong> được khai thác từ mỏ muối đá tự nhiên vùng Himalaya, không tẩy trắng, không chất chống vón và giữ nguyên sắc hồng đặc trưng.</p><ul><li><strong>Thành phần:</strong> 100% muối hồng đá tự nhiên dạng xay nhuyễn, dễ hòa tan khi nêm nếm.</li><li><strong>Đặc điểm:</strong> Vị mặn dịu thanh, không chát gắt, cung cấp khoáng chất tự nhiên giúp món canh, món kho, salad và nước chấm tròn vị hơn.</li><li><strong>Cách dùng:</strong> Dùng nêm nếm trực tiếp hằng ngày thay thế muối tinh luyện; dùng với lượng vừa phải theo khẩu vị nhạt lành mạnh của gia đình.</li><li><strong>Bảo quản:</strong> Đậy kín nắp hũ sau khi dùng, để nơi khô thoáng.</li></ul>',
  'muoi-hong-himalaya-nguyen-hat-vipep-hu-nhua-500g':
    '<p><strong>Muối Hồng Himalaya Nguyên Hạt Vipep (Hũ 500g)</strong> là muối đá tự nhiên nguyên hạt chưa qua tinh luyện hóa học, không chất tẩy trắng và không phụ gia chống vón.</p><ul><li><strong>Thành phần:</strong> 100% muối hồng Himalaya nguyên hạt.</li><li><strong>Đặc điểm:</strong> Vị mặn dịu tự nhiên, thích hợp xay trực tiếp bằng cối tiêu/muối hoặc nêm cho các món hầm, súp, nướng và muối rau củ.</li><li><strong>Cách dùng:</strong> Xay nhuyễn khi ăn hoặc hòa tan vào nước dùng, món hầm; sử dụng lượng vừa phải trong bữa ăn hằng ngày.</li><li><strong>Bảo quản:</strong> Đậy kín nắp, để nơi khô ráo, tránh độ ẩm cao.</li></ul>',
  'bot-san-day-460gr':
    '<p><strong>Bột Sắn Dây Nguyên Chất Tâm Minh Foods (460g)</strong> được tinh lọc nhiều lần từ củ sắn dây tươi chọn lọc, giữ trọn hương thơm nhẹ và sắc trắng mịn tự nhiên.</p><ul><li><strong>Thành phần:</strong> 100% tinh bột sắn dây nguyên chất, không pha trộn, không chất bảo quản, không hương liệu.</li><li><strong>Đặc điểm:</strong> Vị thanh mát dịu nhẹ, dễ kết hợp trong thực đơn hằng ngày cho cả gia đình.</li><li><strong>Cách dùng:</strong> Hòa tan 1–2 muỗng bột với ít nước nguội rồi khuấy chín trên bếp lửa nhỏ đến khi bột trong mịn; hoặc dùng tạo độ sánh cho chè, súp và món xào.</li><li><strong>Bảo quản:</strong> Đóng kín nắp/túi sau khi sử dụng, để nơi khô thoáng.</li></ul>',
  'nhan-ban-tu-bot-nem-nguu-bang-1kg':
    '<p><strong>Bột Nêm Ngưu Báng Tâm Minh Foods (1kg)</strong> là gia vị thực vật thuần tự nhiên chế biến từ củ ngưu báng canh tác sạch kết hợp nấm đông cô và rau củ, mang đến vị ngọt thanh cho gian bếp không bột ngọt.</p><ul><li><strong>Thành phần:</strong> Ngưu báng (30%), muối, nấm đông cô, cà rốt, miso, mầm lúa mì, chiết xuất nấm men, đường vàng.</li><li><strong>Ưu điểm 5 Không:</strong> Không bột ngọt công nghiệp (MSG), không đạm đậu nành, không chất bảo quản, không hương liệu/phẩm màu tổng hợp, không chất chống vón.</li><li><strong>Cách dùng:</strong> Nêm các món canh, kho, xào, lẩu, cháo thực dưỡng cho cả gia đình và trẻ nhỏ; có thể dùng chấm rau củ luộc.</li><li><strong>Bảo quản:</strong> Kéo khóa zip kín và bảo quản ngăn mát tủ lạnh sau khi mở túi để bột luôn tơi thơm. HSD: 12 tháng từ NSX.</li></ul>',
  'gao-lut-nau-2kg':
    '<p><strong>Gạo Lứt Nâu Nguyên Cám Cỏ May (Túi hút chân không 2kg)</strong> được sản xuất từ giống lúa ST25 canh tác tại vùng ven biển Đồng bằng sông Cửu Long, giữ nguyên lớp cám nâu giàu chất xơ và vitamin nhóm B.</p><ul><li><strong>Đặc tính:</strong> Hạt gạo thon dài, màu nâu tự nhiên, khi nấu cơm mềm dẻo, ngọt hậu và thơm mùi cám mới.</li><li><strong>Quy trình bảo quản:</strong> Lúa được sấy, xay xát và trữ lạnh trong hệ thống silo hiện đại, đóng túi PA hút chân không không chất bảo quản.</li><li><strong>Cách nấu gợi ý:</strong> Vo nhẹ 1 lần, ngâm 2–4 giờ (hoặc nước ấm 40°C trong 1–2 giờ), nấu tỉ lệ 1 gạo : 1,5–1,8 nước bằng nồi cơm điện hoặc nồi áp suất; ủ thêm 15 phút trước khi dùng.</li><li><strong>Bảo quản:</strong> Để nơi khô ráo, thoáng mát; sau khi mở túi nên đựng hũ kín hoặc ngăn mát tủ lạnh.</li></ul>',
  'gao-lut-den-huyen-ngoc-2kg':
    '<p><strong>Gạo Lứt Đen Huyền Ngọc Cỏ May (Túi hút chân không 2kg)</strong> là dòng gạo nguyên cám từ giống lúa không biến đổi gen canh tác tại Đồng bằng sông Cửu Long, giữ trọn lớp cám tím đen tự nhiên giàu anthocyanin và chất xơ.</p><ul><li><strong>Đặc tính:</strong> Hạt thon dài màu đen ánh tím tự nhiên, nấu chín có vị ngọt bùi, dẻo thơm đặc trưng.</li><li><strong>Tiêu chuẩn:</strong> Không biến đổi gen (Non-GMO), không chất bảo quản, không phẩm màu, đóng túi hút chân không giữ trọn độ tươi mới.</li><li><strong>Cách nấu gợi ý:</strong> Vo nhẹ 1 lần, ngâm 2–4 giờ, nấu tỉ lệ 1 gạo : 1,5–1,8 nước; có thể phối trộn cùng gạo lứt ST25 để đổi vị bữa cơm hằng ngày.</li><li><strong>Bảo quản:</strong> Để nơi khô thoáng, tránh ánh nắng trực tiếp; bảo quản kín sau khi mở bao bì.</li></ul>',
  'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi':
    '<p><strong>Chiết Xuất Rau Củ Hỗn Hợp — Canh Dưỡng Sinh Hòa Tan (Hộp 60 gói)</strong> sản xuất tại Đài Loan từ 5 loại rau củ thực vật theo tỷ lệ truyền thống, tiện lợi pha dùng nóng mỗi ngày.</p><ul><li><strong>Thành phần:</strong> Cà rốt, củ cải trắng, lá củ cải trắng, nấm đông cô, củ ngưu báng.</li><li><strong>Tiêu chuẩn chất lượng:</strong> Thuần chay 100%, đạt chứng nhận an toàn thực phẩm HACCP, ISO 22000, SGS; không chất bảo quản, không hương liệu nhân tạo.</li><li><strong>Cách dùng:</strong> Hòa 1 gói vào 80–100ml nước nóng, khuấy đều và thưởng thức khi còn ấm trước bữa ăn khoảng 15 phút. Ngày dùng 1–3 gói tùy khẩu vị.</li><li><strong>Xuất xứ &amp; Quy cách:</strong> Đài Loan · Hộp 60 gói nhỏ tiện mang theo đi làm hoặc du lịch.</li></ul>',
  'tra-la-sen-20-goi':
    '<p><strong>Trà Lá Sen Tâm Minh Foods (Hộp 20 gói)</strong> là thức uống thảo mộc thanh nhẹ được phối trộn từ lá sen tươi vùng Đồng Tháp cùng các thảo mộc quen thuộc.</p><ul><li><strong>Thành phần:</strong> Lá sen, sơn tra, cam thảo, thảo quyết minh, cỏ ngọt.</li><li><strong>Đặc điểm:</strong> Hương thơm dịu nhẹ, hậu ngọt tự nhiên từ cỏ ngọt, không phẩm màu, không chất bảo quản; thích hợp dùng thưởng trà thư giãn sau bữa ăn hoặc buổi chiều tối.</li><li><strong>Cách pha:</strong> Ngâm 1 túi lọc trong 150–200ml nước sôi 3–5 phút, uống ấm hoặc dùng nguội trong ngày.</li><li><strong>Bảo quản:</strong> Đóng kín hộp sau khi dùng, để nơi khô thoáng.</li></ul>',
  'gao-lut-tim-than-export-1kg':
    '<p><strong>Gạo Lứt Tím Than Export (Túi 1kg)</strong> giữ trọn lớp cám tím than tự nhiên giàu hợp chất thực vật anthocyanin, chất xơ, vitamin nhóm B và khoáng chất tự nhiên.</p><ul><li><strong>Đặc tính:</strong> Hạt gạo tím than nguyên cám, cơm dẻo thơm, vị bùi béo tự nhiên, thích hợp nấu cơm lứt hằng ngày, nấu cháo hoặc cuốn cơm rong biển.</li><li><strong>Tiêu chuẩn:</strong> Không chất tạo màu, không tẩy trắng, không chất bảo quản.</li><li><strong>Cách nấu gợi ý:</strong> Vo nhẹ 1 lần, ngâm 2–3 giờ, nấu tỉ lệ 1 gạo : 1,4–1,6 nước; ủ thêm 10–15 phút cho hạt cơm mềm dẻo.</li><li><strong>Bảo quản:</strong> Bảo quản nơi khô thoáng, đậy kín sau khi mở túi.</li></ul>',
  'gao-lut-st25-export-tui-2kg':
    '<p><strong>Gạo Lứt ST25 Export (Túi 2kg)</strong> là gạo nguyên cám từ giống lúa ST25 canh tác tại Sóc Trăng, giữ nguyên lớp cám giàu chất xơ, đạm thực vật, vitamin E và khoáng chất tự nhiên.</p><ul><li><strong>Đặc tính:</strong> Hạt gạo mềm dẻo, thơm nhẹ, rất dễ ăn cho cả gia đình và người mới bắt đầu chuyển sang ăn gạo lứt.</li><li><strong>Tiêu chuẩn:</strong> Không thuốc bảo vệ thực vật dư lượng, không chất tạo mùi, không tẩy trắng, không chất bảo quản.</li><li><strong>Cách nấu gợi ý:</strong> Vo nhẹ 1 lần với nước sạch, có thể ngâm 30–60 phút, nấu theo tỷ lệ 1 gạo : 1,2–1,4 nước; khi cơm chín ủ thêm 10 phút rồi xới tơi.</li><li><strong>Nguồn gốc &amp; HSD:</strong> Sóc Trăng, Việt Nam · Quy cách túi 2kg · HSD 24 tháng kể từ NSX in trên bao bì.</li></ul>',
  'dau-lang-do-huu-co-c-lavie-200g':
    '<p><strong>Đậu Lăng Đỏ Hữu Cơ C’Lavie (Túi zip 200g)</strong> đạt chứng nhận hữu cơ USDA, giàu đạm thực vật, chất xơ, sắt, kali và folate tự nhiên, nấu nhanh mềm và rất dễ tiêu hóa.</p><ul><li><strong>Thành phần:</strong> 100% đậu lăng đỏ hữu cơ tách vỏ.</li><li><strong>Đặc điểm:</strong> Thời gian nấu ngắn (~15 phút), vị bùi béo nhẹ, phù hợp cho bữa ăn thực dưỡng, người ăn chay, trẻ ăn dặm và cả gia đình.</li><li><strong>Cách dùng:</strong> Rửa sạch, cho 1 phần đậu vào 3 phần nước đun sôi nhỏ lửa khoảng 15 phút; dùng nấu súp, cháo, cà ri rau củ, xôi hoặc làm sữa hạt.</li><li><strong>Bảo quản:</strong> Kéo khóa zip kín, để nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.</li></ul>',
  'bot-nem-nguu-bang-450g':
    '<p><strong>Bột Nêm Ngưu Báng Tâm Minh Foods (450g)</strong> được chế biến từ củ ngưu báng trồng sạch tại Hải Dương kết hợp nấm đông cô và rau củ tự nhiên, giúp món canh, kho, xào đậm đà vị ngọt thanh mà không cần bột ngọt.</p><ul><li><strong>Thành phần:</strong> Ngưu báng (30%), muối, nấm đông cô, cà rốt, miso, mầm lúa mì, chiết xuất nấm men, đường vàng.</li><li><strong>Ưu điểm 5 Không:</strong> Không đạm đậu nành, không bột ngọt công nghiệp, không chất bảo quản, không hương liệu/phẩm màu tổng hợp, không chất chống vón.</li><li><strong>Cách dùng:</strong> Nêm canh, súp, kho, xào, lẩu hoặc chấm rau củ luộc; phù hợp cho cả gia đình và trẻ nhỏ.</li><li><strong>Bảo quản:</strong> Kéo khóa zip và bảo quản ngăn mát tủ lạnh sau khi mở bao bì. HSD: 12 tháng từ NSX.</li></ul>',
  'bot-nem-nguu-bang-200-g':
    '<p><strong>Bột Nêm Ngưu Báng Tâm Minh Foods (200g)</strong> là gói gia vị thực vật gọn nhẹ từ củ ngưu báng sạch và nấm đông cô, mang lại vị ngọt tự nhiên cho bữa cơm gia đình hằng ngày.</p><ul><li><strong>Thành phần:</strong> Ngưu báng (30%), muối, nấm đông cô, cà rốt, miso, mầm lúa mì, chiết xuất nấm men, đường vàng.</li><li><strong>Ưu điểm 5 Không:</strong> Không đạm đậu nành, không bột ngọt công nghiệp, không chất bảo quản, không phẩm màu/hương liệu tổng hợp, không chất chống vón.</li><li><strong>Cách dùng:</strong> Nêm nếm các món canh, kho, xào, cháo ăn dặm hoặc dùng chấm rau củ luộc.</li><li><strong>Bảo quản:</strong> Kéo khóa zip kín và bảo quản ngăn mát tủ lạnh sau khi mở túi. HSD: 12 tháng từ NSX.</li></ul>',
};

function sqlEscape(val: string): string {
  return val.replace(/'/g, "''");
}

function main() {
  const applyMode = process.argv.includes('--apply');
  const catalogPath = path.resolve(process.cwd(), 'src/data/products-catalog.json');
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
    products: RawCatalogProduct[];
    [key: string]: unknown;
  };

  if (applyMode) {
    const mdLines: string[] = [
      '# Rà soát tuân thủ mô tả sản phẩm thực phẩm — Thực Dưỡng Phúc Thọ',
      '',
      '> **Mục đích:** Loại bỏ hoàn toàn từ ngữ mang tính khẳng định chữa bệnh/điều trị bệnh lý khỏi mô tả sản phẩm thực phẩm (tuân thủ quy định quảng cáo thực phẩm & Google/Facebook Ads Policy).',
      '> **Lưu ý triển khai D1 production:** Chủ shop vui lòng kiểm tra bảng đối chiếu bên dưới trước khi chạy `migrations/0025_product_copy_compliance.sql` lên Cloudflare D1 remote.',
      '',
      '## Danh sách sản phẩm đã chuẩn hóa mô tả',
      '',
      '| # | Handle | Sản phẩm | Từ khóa nhạy cảm cũ | Trạng thái duyệt |',
      '|---|--------|----------|---------------------|------------------|',
    ];

    const sqlLines: string[] = [
      '-- CHỜ CHỦ SHOP DUYỆT docs/compliance/product-copy-review.md TRƯỚC KHI CHẠY cf:migrate:remote',
      '-- Migration 0025: Chuẩn hóa mô tả sản phẩm thực phẩm (loại bỏ từ ngữ khẳng định chữa/điều trị bệnh lý)',
      '-- Note: Numbered 0025 because 0023_seed_articles_batch3_part1.sql and 0024_reviews_trust_and_rewards.sql precede it.',
      '',
    ];

    let idx = 0;
    const detailSections: string[] = ['', '## Chi tiết đối chiếu Trước / Sau', ''];

    for (const prod of raw.products || []) {
      const replacement = COMPLIANT_BODY_HTML_BY_HANDLE[prod.handle];
      if (!replacement) continue;

      const oldPlain = stripHtml(prod.body_html || '');
      const oldMatches = findMatches(oldPlain);
      const newPlain = stripHtml(replacement);
      const newMatches = findMatches(newPlain);
      if (newMatches.length > 0) {
        throw new Error(
          `Replacement copy for ${prod.handle} still contains restricted terms: ${newMatches.join(', ')}`
        );
      }

      idx += 1;
      mdLines.push(
        `| ${idx} | \`${prod.handle}\` | ${prod.title} | ${oldMatches.join(', ') || '—'} | [ ] Chủ shop duyệt |`
      );

      detailSections.push(`### ${idx}. ${prod.title} (\`${prod.handle}\`)`);
      detailSections.push(`- **Từ khóa cần sửa:** ${oldMatches.join(', ') || 'Không'}`);
      detailSections.push(`- **Mô tả cũ (rút gọn):** ${oldPlain.slice(0, 260)}${oldPlain.length > 260 ? '...' : ''}`);
      detailSections.push(`- **Mô tả mới (chuẩn thực phẩm):** ${newPlain}`);
      detailSections.push('');

      sqlLines.push(`-- ${idx}. ${prod.title}`);
      sqlLines.push(
        `UPDATE products SET body_html = '${sqlEscape(replacement)}' WHERE handle = '${sqlEscape(prod.handle)}';`
      );
      sqlLines.push('');

      prod.body_html = replacement;
    }

    const complianceDir = path.resolve(process.cwd(), 'docs/compliance');
    fs.mkdirSync(complianceDir, { recursive: true });
    fs.writeFileSync(
      path.join(complianceDir, 'product-copy-review.md'),
      [...mdLines, ...detailSections].join('\n'),
      'utf8'
    );

    const migPath = path.resolve(process.cwd(), 'migrations/0025_product_copy_compliance.sql');
    fs.writeFileSync(migPath, sqlLines.join('\n'), 'utf8');

    fs.writeFileSync(catalogPath, `${JSON.stringify(raw, null, 2)}\n`, 'utf8');
    console.log(`Applied compliant copy to ${idx} products.`);
    console.log(`Wrote docs/compliance/product-copy-review.md and migrations/0025_product_copy_compliance.sql.`);
  }

  // Final scan verification
  const remaining: Array<{ handle: string; matches: string[] }> = [];
  for (const prod of raw.products || []) {
    const hits = findMatches(stripHtml(prod.body_html || ''));
    if (hits.length > 0) {
      remaining.push({ handle: prod.handle, matches: hits });
    }
  }
  console.log(`Post-check scan across ${raw.products.length} products: ${remaining.length} flagged.`);
  if (remaining.length > 0) {
    for (const r of remaining) {
      console.log(`  - ${r.handle}: ${r.matches.join(', ')}`);
    }
    process.exitCode = 1;
  }
}

main();

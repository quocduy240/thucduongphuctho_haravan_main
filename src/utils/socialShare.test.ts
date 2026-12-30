import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CANONICAL_SITE_ORIGIN,
  buildCanonicalShareUrl,
  buildSocialShareUrls,
  formatPhucThoShareCaption,
} from './socialShare';

test('buildCanonicalShareUrl always outputs public thucduongphuctho.net URL and blocks Google Drive leaks', () => {
  assert.equal(
    buildCanonicalShareUrl('/cam-nang-suc-khoe/gao-lut-muoi-me'),
    `${CANONICAL_SITE_ORIGIN}/cam-nang-suc-khoe/gao-lut-muoi-me`,
  );
  assert.equal(
    buildCanonicalShareUrl('http://localhost:3000/products/tra-binh-minh?ref=share'),
    `${CANONICAL_SITE_ORIGIN}/products/tra-binh-minh?ref=share`,
  );
  assert.equal(
    buildCanonicalShareUrl('https://drive.google.com/drive/folders/1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1'),
    `${CANONICAL_SITE_ORIGIN}/thu-vien-sach-thuc-duong`,
  );
});

test('formatPhucThoShareCaption generates clean Vietnamese timeline post for articles', () => {
  const caption = formatPhucThoShareCaption({
    type: 'article',
    title: '7 nguyên tắc ăn gạo lứt đúng cách theo Thực Dưỡng Hiện Đại',
    canonicalPath: '/cam-nang-suc-khoe/7-nguyen-tac-an-gao-lut',
    category: 'Nguyên lý thực dưỡng',
    readingMinutes: 6,
    summary: 'Hướng dẫn nhai kỹ, phối hợp rau củ dương hoá và lắng nghe cơ thể.',
    highlights: ['Nhai kỹ 50-100 lần mỗi miếng', 'Kết hợp canh dưỡng sinh ấm bụng'],
  });

  assert.match(caption, /🌿 7 nguyên tắc ăn gạo lứt đúng cách/);
  assert.match(caption, /Chuyên mục: Nguyên lý thực dưỡng · Đọc 6 phút/);
  assert.match(caption, /• Nhai kỹ 50-100 lần mỗi miếng/);
  assert.match(caption, /https:\/\/thucduongphuctho\.net\/cam-nang-suc-khoe\/7-nguyen-tac-an-gao-lut/);
  assert.match(caption, /Thực Dưỡng Hiện Đại Phúc Thọ/);
  assert.match(caption, /#ThucDuongPhucTho/);
});

test('formatPhucThoShareCaption generates product caption with price and 5-Không highlights', () => {
  const caption = formatPhucThoShareCaption({
    type: 'product',
    title: 'Trà Bình Minh Phúc Thọ',
    canonicalPath: '/products/tra-binh-minh-phuc-tho',
    priceText: '185.000đ',
    category: 'Trà thực dưỡng',
    summary: 'Thức uống buổi sáng giúp làm ấm tỳ vị và kiện tỳ.',
    highlights: ['Thành phần chuẩn 5 Không', 'Phối trộn theo tỷ lệ cổ truyền'],
  });

  assert.match(caption, /🌾 Trà Bình Minh Phúc Thọ/);
  assert.match(caption, /Giá tham khảo: 185\.000đ/);
  assert.match(caption, /https:\/\/thucduongphuctho\.net\/products\/tra-binh-minh-phuc-tho/);
  assert.match(caption, /#ThucPhamThucDuong/);
});

test('formatPhucThoShareCaption generates free PDF book caption without exposing Drive links', () => {
  const caption = formatPhucThoShareCaption({
    type: 'book',
    title: 'Cẩm Nang Ăn Lành Sống Thọ',
    canonicalPath: '/thu-vien-sach-thuc-duong?book=cam-nang-an-lanh-song-tho',
    author: 'Lương y Trần Ngọc Tài',
    category: 'Nền tảng Thực Dưỡng',
    versionLabel: 'v2.1',
    fileSizeText: '4.2 MB',
    summary: 'Tài liệu nền tảng dễ áp dụng ngay trong gian bếp gia đình.',
  });

  assert.match(caption, /📖 Tặng sách PDF miễn phí: Cẩm Nang Ăn Lành Sống Thọ/);
  assert.match(caption, /Ấn bản v2\.1 · 4\.2 MB/);
  assert.match(
    caption,
    /https:\/\/thucduongphuctho\.net\/thu-vien-sach-thuc-duong\?book=cam-nang-an-lanh-song-tho/,
  );
  assert.doesNotMatch(caption, /drive\.google\.com/i);
  assert.match(caption, /#ThuVienSachThucDuong/);
});

test('buildSocialShareUrls produces properly encoded URLs for Facebook, Threads, X, and Telegram', () => {
  const urls = buildSocialShareUrls({
    type: 'article',
    title: 'Sức khỏe tiêu hóa',
    canonicalPath: '/cam-nang-suc-khoe/suc-khoe-tieu-hoa',
    summary: 'Nuôi dưỡng hệ vi sinh bằng ngũ cốc nguyên cám.',
  });

  assert.ok(urls.facebook.startsWith('https://www.facebook.com/sharer/sharer.php?u='));
  assert.ok(urls.facebook.includes(encodeURIComponent('https://thucduongphuctho.net/cam-nang-suc-khoe/suc-khoe-tieu-hoa')));
  assert.ok(urls.threads.startsWith('https://www.threads.net/intent/post?text='));
  assert.ok(urls.x.startsWith('https://twitter.com/intent/tweet?text='));
  assert.ok(urls.telegram.startsWith('https://t.me/share/url?url='));
});

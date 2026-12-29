/**
 * Brand & Optimize Real Editorial Photos for "Cẩm Nang Sức Khỏe Thực Dưỡng Hiện Đại"
 *
 * Usage:
 *   npx tsx scripts/brand-article-photos.ts --batch=1
 *   npx tsx scripts/brand-article-photos.ts --ids=01,02,03
 *   npx tsx scripts/brand-article-photos.ts              (runs all entries in article-photo-sources.json)
 *
 * Pipeline:
 *   1. Reads curated free-license real photographs from scripts/article-photo-sources.json
 *      (uses local cache /tmp/pt_candidates/<key>.jpg if present, otherwise downloads cleanly).
 *   2. Smart-crops to 960x600 (16:10 editorial aspect ratio) with gentle warm editorial polish.
 *   3. Composites refined thucduongphuctho.net brand identity overlay (90%+ photo unobstructed):
 *      - Subtle 1px warm cream perimeter border
 *      - Soft bottom forest-green scrim (#1E4D3B) + 4px bottom accent bar (#1E4D3B + #C85A32)
 *      - Bottom-left series tag ("CẨM NANG THỰC DƯỠNG · BÀI XX") + concise Vietnamese topic label
 *      - Bottom-right botanical leaf seal + "THỰC DƯỠNG PHÚC THỌ" + "thucduongphuctho.net"
 *   4. Writes optimized WebP (~35-75 KB) + progressive JPEG fallback to public/blog-assets/.
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

interface BrandConfig {
  name: string;
  domain: string;
  series: string;
  primaryColor: string;
  accentColor: string;
  warmCream: string;
}

interface ArticlePhotoEntry {
  id: string;
  batch: number;
  role?: 'cover' | 'inline';
  slug: string;
  outputBase: string;
  badge: string;
  localCandidateKey?: string;
  source: string;
  sourceTitle: string;
  creator: string;
  license: string;
  licenseUrl: string;
  pageUrl: string;
  downloadUrl: string;
  cropPosition?: string;
}

interface Manifest {
  brand: BrandConfig;
  articles: ArticlePhotoEntry[];
}

const WIDTH = 880;
const HEIGHT = 550;
const MAX_WEBP_BYTES = 95 * 1024;
const UA = 'ThucDuongPhucThoEditorial/1.0 (https://thucduongphuctho.net; contact@thucduongphuctho.net)';
const OUT_DIR = path.resolve(process.cwd(), 'public/blog-assets');
const MANIFEST_PATH = path.resolve(process.cwd(), 'scripts/article-photo-sources.json');

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildInlineOverlaySvg(brand: BrandConfig, entry: ArticlePhotoEntry): Buffer {
  const topicBadge = escapeXml(entry.badge);
  const brandDomain = escapeXml(brand.domain);
  const pillW = Math.min(340, Math.max(150, entry.badge.length * 7.6 + 36));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="inlineScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#102B21" stop-opacity="0"/>
      <stop offset="100%" stop-color="#102B21" stop-opacity="0.58"/>
    </linearGradient>
  </defs>

  <!-- Subtle editorial hairline frame -->
  <rect x="9" y="9" width="${WIDTH - 18}" height="${HEIGHT - 18}" rx="7" fill="none" stroke="${brand.warmCream}" stroke-opacity="0.28" stroke-width="1"/>

  <!-- Light bottom gradient only on lowest 54px so 90%+ photo stays crisp -->
  <rect x="0" y="${HEIGHT - 56}" width="${WIDTH}" height="52" fill="url(#inlineScrim)"/>

  <!-- Bottom-left discreet topic label -->
  <g transform="translate(20, ${HEIGHT - 36})">
    <rect x="0" y="0" width="${pillW}" height="24" rx="4" fill="${brand.primaryColor}" fill-opacity="0.78" stroke="${brand.warmCream}" stroke-opacity="0.38" stroke-width="0.9"/>
    <circle cx="11" cy="12" r="2.6" fill="${brand.accentColor}"/>
    <text x="20" y="15.8" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="11" font-weight="600" fill="#FFFFFF">${topicBadge}</text>
  </g>

  <!-- Bottom-right compact brand watermark seal -->
  <g transform="translate(${WIDTH - 20}, ${HEIGHT - 36})">
    <rect x="-176" y="0" width="176" height="24" rx="4" fill="#102B21" fill-opacity="0.72" stroke="${brand.warmCream}" stroke-opacity="0.42" stroke-width="0.9"/>
    <circle cx="-164" cy="12" r="6.5" fill="${brand.primaryColor}" stroke="${brand.warmCream}" stroke-width="0.9"/>
    <path d="M-166.5 14.5 C-166.5 11.2, -164 9.2, -161.2 9.2 C-161.2 12.1, -163.2 14.5, -166.5 14.5 Z" fill="none" stroke="${brand.warmCream}" stroke-width="1"/>
    <text x="-152" y="15.8" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="11" font-weight="600" letter-spacing="0.25" fill="${brand.warmCream}">${brandDomain}</text>
  </g>

  <!-- Bottom 4px signature dual-tone ribbon -->
  <rect x="0" y="${HEIGHT - 4}" width="${Math.round(WIDTH * 0.78)}" height="4" fill="${brand.primaryColor}"/>
  <rect x="${Math.round(WIDTH * 0.78)}" y="${HEIGHT - 4}" width="${WIDTH - Math.round(WIDTH * 0.78)}" height="4" fill="${brand.accentColor}"/>
</svg>`;

  return Buffer.from(svg, 'utf8');
}

function buildBrandOverlaySvg(brand: BrandConfig, entry: ArticlePhotoEntry): Buffer {
  if (entry.role === 'inline') {
    return buildInlineOverlaySvg(brand, entry);
  }
  const seriesLabel = escapeXml(`${brand.series} · BÀI ${entry.id}`);
  const topicBadge = escapeXml(entry.badge);
  const brandName = escapeXml(brand.name);
  const brandDomain = escapeXml(brand.domain);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="bottomScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#143528" stop-opacity="0"/>
      <stop offset="40%" stop-color="#143528" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#102B21" stop-opacity="0.88"/>
    </linearGradient>
    <linearGradient id="topVignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#102B21" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#102B21" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Subtle top vignette for crisp edge depth -->
  <rect x="0" y="0" width="${WIDTH}" height="52" fill="url(#topVignette)"/>

  <!-- Subtle inner editorial frame -->
  <rect x="11" y="11" width="${WIDTH - 22}" height="${HEIGHT - 22}" rx="9" fill="none" stroke="${brand.warmCream}" stroke-opacity="0.30" stroke-width="1.2"/>

  <!-- Bottom editorial scrim (compact: bottom 104px only so 81%+ photo is untouched) -->
  <rect x="0" y="${HEIGHT - 108}" width="${WIDTH}" height="104" fill="url(#bottomScrim)"/>

  <!-- Top-left compact domain badge (discreet editorial seal) -->
  <g transform="translate(22, 20)">
    <rect x="0" y="0" width="160" height="27" rx="6" fill="${brand.primaryColor}" fill-opacity="0.84" stroke="${brand.warmCream}" stroke-opacity="0.44" stroke-width="1"/>
    <circle cx="13" cy="13.5" r="3.2" fill="${brand.accentColor}"/>
    <text x="23" y="17.5" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="11" font-weight="600" letter-spacing="0.35" fill="#FFFFFF">${brandDomain}</text>
  </g>

  <!-- Bottom-left article series + concise topic -->
  <g transform="translate(26, ${HEIGHT - 52})">
    <text x="0" y="0" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.3" fill="${brand.warmCream}">${seriesLabel}</text>
    <text x="0" y="23" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="18" font-weight="700" fill="#FFFFFF">${topicBadge}</text>
  </g>

  <!-- Bottom-right refined Thực Dưỡng Phúc Thọ lockup (right-aligned, guaranteed zero clipping) -->
  <g transform="translate(${WIDTH - 26}, ${HEIGHT - 50})">
    <text x="-38" y="11" text-anchor="end" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="13" font-weight="700" letter-spacing="0.8" fill="#FFFFFF">${brandName}</text>
    <text x="-38" y="26" text-anchor="end" font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="10.5" font-weight="500" letter-spacing="0.4" fill="${brand.warmCream}">${brandDomain} · Sống Lành Khoa Học</text>
    <!-- Minimal botanical leaf emblem anchored cleanly on right edge -->
    <g transform="translate(-28, 0)">
      <circle cx="14" cy="14" r="13.5" fill="${brand.primaryColor}" fill-opacity="0.94" stroke="${brand.warmCream}" stroke-opacity="0.72" stroke-width="1.2"/>
      <path d="M9 18.8 C9 12.2, 13.8 8.4, 19.6 8.4 C19.6 14.2, 15.8 18.8, 9 18.8 Z" fill="none" stroke="${brand.warmCream}" stroke-width="1.45" stroke-linejoin="round"/>
      <path d="M9 18.8 L15.6 12.2" stroke="${brand.warmCream}" stroke-width="1.25" stroke-linecap="round"/>
    </g>
  </g>

  <!-- Bottom 5px signature dual-tone accent ribbon -->
  <rect x="0" y="${HEIGHT - 5}" width="${Math.round(WIDTH * 0.76)}" height="5" fill="${brand.primaryColor}"/>
  <rect x="${Math.round(WIDTH * 0.76)}" y="${HEIGHT - 5}" width="${WIDTH - Math.round(WIDTH * 0.76)}" height="5" fill="${brand.accentColor}"/>
</svg>`;

  return Buffer.from(svg, 'utf8');
}

async function loadSourceBuffer(entry: ArticlePhotoEntry): Promise<Buffer> {
  if (entry.localCandidateKey) {
    const candidates = entry.localCandidateKey.includes('/')
      ? [
          path.join(
            '/tmp',
            `pt_candidates_${entry.localCandidateKey.split('/')[0]}`,
            `${entry.localCandidateKey.split('/')[1]}.jpg`,
          ),
        ]
      : [path.join('/tmp/pt_candidates', `${entry.localCandidateKey}.jpg`)];
    for (const cached of candidates) {
      if (fs.existsSync(cached)) {
        return fs.readFileSync(cached);
      }
    }
  }
  const res = await fetch(entry.downloadUrl, { headers: { 'User-Agent': UA } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${entry.downloadUrl}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function processArticle(brand: BrandConfig, entry: ArticlePhotoEntry) {
  const rawBuf = await loadSourceBuffer(entry);
  const overlaySvg = buildBrandOverlaySvg(brand, entry);

  const base = sharp(rawBuf)
    .rotate()
    .resize(WIDTH, HEIGHT, {
      fit: 'cover',
      position: entry.cropPosition || 'attention',
    })
    .modulate({ saturation: 1.05, brightness: 1.01 })
    .composite([{ input: overlaySvg, top: 0, left: 0 }]);

  const webpPath = path.join(OUT_DIR, `${entry.outputBase}.webp`);
  const jpgPath = path.join(OUT_DIR, `${entry.outputBase}.jpg`);

  // Adaptive WebP compression targeting crisp visuals under 95 KB
  let chosenQuality = 76;
  let webpBuf = await base
    .clone()
    .webp({ quality: chosenQuality, effort: 6, smartSubsample: true })
    .toBuffer();

  for (const q of [68, 60, 54]) {
    if (webpBuf.length <= MAX_WEBP_BYTES) break;
    chosenQuality = q;
    webpBuf = await base
      .clone()
      .webp({ quality: q, effort: 6, smartSubsample: true })
      .toBuffer();
  }
  fs.writeFileSync(webpPath, webpBuf);

  await base
    .clone()
    .jpeg({ quality: 74, progressive: true, mozjpeg: true })
    .toFile(jpgPath);

  const webpKb = (webpBuf.length / 1024).toFixed(1);
  const jpgKb = (fs.statSync(jpgPath).size / 1024).toFixed(1);
  console.log(
    `[OK] Bài ${entry.id} -> ${entry.outputBase}.webp (${webpKb} KB, q=${chosenQuality}) | .jpg (${jpgKb} KB) | ${entry.source} (${entry.license}, ${entry.creator})`,
  );
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const batchArg = process.argv.find((a) => a.startsWith('--batch='));
  const idsArg = process.argv.find((a) => a.startsWith('--ids='));

  let targets = manifest.articles;
  if (batchArg) {
    const batchNum = Number(batchArg.split('=')[1]);
    targets = targets.filter((a) => a.batch === batchNum);
  } else if (idsArg) {
    const idSet = new Set(idsArg.split('=')[1].split(',').map((s) => s.trim()));
    targets = targets.filter((a) => idSet.has(a.id));
  }

  console.log(`Processing ${targets.length} branded article photos (${WIDTH}x${HEIGHT})...`);
  for (const entry of targets) {
    await processArticle(manifest.brand, entry);
  }
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

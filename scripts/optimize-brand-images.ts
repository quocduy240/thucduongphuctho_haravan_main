import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC_IMAGES_DIR = path.resolve(process.cwd(), 'src/assets/images');
const PUBLIC_BLOG_DIR = path.resolve(process.cwd(), 'public/blog-assets');

const HERO_PATTERNS = [
  /hero_/i,
  /blog_macrobiotic_meal_/i,
  /category_herbal_drink_/i,
];

function getMaxWidth(filename: string, isHeroEligible: boolean): number {
  if (isHeroEligible && HERO_PATTERNS.some((re) => re.test(filename))) {
    return 1400;
  }
  return 960;
}

async function optimizeDir(dir: string, isHeroEligible: boolean, quality: number) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return { count: 0, before: 0, after: 0 };
  }

  let count = 0;
  let before = 0;
  let after = 0;

  for (const entry of entries) {
    if (!entry.isFile() || !/\.(jpe?g|png)$/i.test(entry.name)) continue;
    const srcPath = path.join(dir, entry.name);
    const destPath = srcPath.replace(/\.(jpe?g|png)$/i, '.webp');
    const srcStat = await fs.stat(srcPath);
    before += srcStat.size;

    let skip = false;
    try {
      const destStat = await fs.stat(destPath);
      if (destStat.mtimeMs >= srcStat.mtimeMs && destStat.size > 0) {
        after += destStat.size;
        skip = true;
      }
    } catch {
      skip = false;
    }

    if (!skip) {
      const maxWidth = getMaxWidth(entry.name, isHeroEligible);
      const info = await sharp(srcPath)
        .resize({ width: maxWidth, withoutEnlargement: true })
        .webp({ quality, effort: 5 })
        .toFile(destPath);
      after += info.size;
      count += 1;
    }
  }

  return { count, before, after };
}

async function main() {
  const srcRes = await optimizeDir(SRC_IMAGES_DIR, true, 80);
  const blogRes = await optimizeDir(PUBLIC_BLOG_DIR, false, 78);

  const fmt = (b: number) => `${(b / 1024).toFixed(1)} KB`;
  const pct = (before: number, after: number) =>
    before > 0 ? Math.round((1 - after / before) * 100) : 0;

  console.log(
    `[optimize-images] src/assets/images: ${srcRes.count} generated | ${fmt(srcRes.before)} -> ${fmt(srcRes.after)} (-${pct(srcRes.before, srcRes.after)}%)`
  );
  console.log(
    `[optimize-images] public/blog-assets: ${blogRes.count} generated | ${fmt(blogRes.before)} -> ${fmt(blogRes.after)} (-${pct(blogRes.before, blogRes.after)}%)`
  );
}

main().catch((err) => {
  console.error('[optimize-images] Failed:', err);
  process.exit(1);
});

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PRODUCTS_MEDIA_DIR = path.resolve(process.cwd(), 'public/media/products');
const TARGET_WIDTHS = [400, 800] as const;
const WEBP_QUALITY = 78;

async function collectOriginalWebps(dir: string): Promise<string[]> {
  const results: string[] = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectOriginalWebps(fullPath)));
    } else if (
      entry.isFile() &&
      entry.name.toLowerCase().endsWith('.webp') &&
      !/-400\.webp$/i.test(entry.name) &&
      !/-800\.webp$/i.test(entry.name)
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

function formatKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function run() {
  const files = await collectOriginalWebps(PRODUCTS_MEDIA_DIR);
  if (files.length === 0) {
    console.log('[build-thumbs] No source .webp files found in public/media/products');
    return;
  }

  let totalOriginalBytes = 0;
  let total400Bytes = 0;
  let total800Bytes = 0;
  let generatedCount = 0;
  let skippedCount = 0;

  for (const srcPath of files) {
    const srcStat = await fs.stat(srcPath);
    totalOriginalBytes += srcStat.size;
    const basePath = srcPath.replace(/\.webp$/i, '');

    for (const width of TARGET_WIDTHS) {
      const destPath = `${basePath}-${width}.webp`;
      let shouldGenerate = true;
      try {
        const destStat = await fs.stat(destPath);
        if (destStat.mtimeMs >= srcStat.mtimeMs && destStat.size > 0) {
          shouldGenerate = false;
          if (width === 400) total400Bytes += destStat.size;
          if (width === 800) total800Bytes += destStat.size;
          skippedCount += 1;
        }
      } catch {
        shouldGenerate = true;
      }

      if (shouldGenerate) {
        const info = await sharp(srcPath)
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY })
          .toFile(destPath);
        if (width === 400) total400Bytes += info.size;
        if (width === 800) total800Bytes += info.size;
        generatedCount += 1;
      }
    }
  }

  const avgOriginal = totalOriginalBytes / files.length;
  const avg400 = total400Bytes / files.length;
  console.log(
    `[build-thumbs] Scanned ${files.length} source product images (${generatedCount} generated, ${skippedCount} up-to-date).`
  );
  console.log(
    `[build-thumbs] Total size: original ${formatKB(totalOriginalBytes)} -> 400w ${formatKB(total400Bytes)} (-${Math.round(
      (1 - total400Bytes / Math.max(1, totalOriginalBytes)) * 100
    )}%) | 800w ${formatKB(total800Bytes)}`
  );
  console.log(
    `[build-thumbs] Avg per image: original ${formatKB(avgOriginal)} -> 400w ${formatKB(avg400)} (12 cards ≈ ${formatKB(
      avg400 * 12
    )})`
  );
}

run().catch((err) => {
  console.error('[build-thumbs] Failed:', err);
  process.exit(1);
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {
              recursive: true,
              force: true,
              filter: (srcPath: string) => {
                // Exclude legacy raster duplicates when an optimized sibling .webp exists
                if (/\.(jpe?g|png)$/i.test(srcPath)) {
                  const webpSibling = srcPath.replace(/\.(jpe?g|png)$/i, '.webp');
                  if (fs.existsSync(webpSibling)) return false;
                }
                return true;
              },
            });
          }
        },
      },
      // Injects LCP hero preload after Vite HTML asset rewriting so the preloaded URL
      // matches the runtime <img src="/src/assets/images/..."> string verbatim in both dev and prod.
      {
        name: 'preload-lcp-hero-webp',
        transformIndexHtml: {
          order: 'post',
          handler(html: string) {
            const preloadTag =
              '\n    <link rel="preload" as="image" type="image/webp" href="/src/assets/images/blog_macrobiotic_meal_1796523892100.webp" fetchpriority="high" />';
            if (html.includes('blog_macrobiotic_meal_1796523892100.webp')) return html;
            return html.replace(
              '<meta name="theme-color" content="#1E4D3B" />',
              `<meta name="theme-color" content="#1E4D3B" />${preloadTag}`
            );
          },
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-lucide',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

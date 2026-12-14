import React, { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  FileText,
  BookOpen,
  Image as ImageIcon,
  ImagePlus,
  Building2,
  QrCode,
  UserCog,
  ShieldAlert,
  Cloud,
  Copy,
  RefreshCw,
  Search,
  ExternalLink,
  HardDrive,
  KeyRound,
} from 'lucide-react';
import type {
  Article,
  StaticPage,
  SiteMediaRecord,
  StoreSettings,
  CartReward,
  AdminUser,
  AdminRole,
  AdminAuditLog,
} from '../../types/commerce';
import { isFullPrivilegedRole } from '../../data/adminUsers';
import { canAdminResetTargetPassword } from '../../utils/adminPassword';
import { buildVietQrInfo, DEFAULT_BANK_CONFIG } from '../../utils/vietqr';
import { DEFAULT_CART_REWARDS } from '../../utils/cartRewards';
import { resolveProductImageSrc } from '../../data/catalogMedia';
import { PhucThoApi } from '../../services/api';
import { ChangePasswordModal } from './ChangePasswordModal';

// ============================================================================
// MODULE 8: CMS (ARTICLES, 5 STATIC POLICY PAGES, HERO 3 SLIDES & R2 MEDIA)
// ============================================================================

interface AdminCmsTabProps {
  adminToken: string;
  articles: Article[];
  pages: StaticPage[];
  mediaSlots: SiteMediaRecord[];
  settings: StoreSettings | null;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AdminCmsTab: React.FC<AdminCmsTabProps> = ({
  adminToken,
  articles,
  pages,
  mediaSlots,
  settings,
  onReload,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'articles' | 'pages' | 'media'>('articles');

  // Article editor state
  const [editingArticleId, setEditingArticleId] = useState<number | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState('Cẩm nang Thực dưỡng');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artCover, setArtCover] = useState('');
  const [artContent, setArtContent] = useState('');
  const [savingArt, setSavingArt] = useState(false);

  // Static page editor state
  const [selectedPageSlug, setSelectedPageSlug] = useState<string>(pages[0]?.handle || '');
  const activePage = pages.find((p) => p.handle === selectedPageSlug) || pages[0];
  const [pageTitle, setPageTitle] = useState(activePage?.title || '');
  const [pageHtml, setPageHtml] = useState(activePage?.body_html || '');

  // Hero slides state
  const [slides, setSlides] = useState(settings?.hero_slides || []);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Live Cloudflare R2 Bucket Explorer state
  const [r2Loading, setR2Loading] = useState(false);
  const [r2Syncing, setR2Syncing] = useState(false);
  const [r2SyncProgress, setR2SyncProgress] = useState('');
  const [r2Search, setR2Search] = useState('');
  const [r2BucketData, setR2BucketData] = useState<{
    bucket_bound: boolean;
    bucket_name: string;
    total_objects: number;
    r2_objects_count?: number;
    truncated: boolean;
    objects: Array<{
      key: string;
      size: number;
      uploaded: string;
      public_url: string;
      in_r2?: boolean;
    }>;
  } | null>(null);

  const loadR2Objects = React.useCallback(async () => {
    setR2Loading(true);
    try {
      const data = await PhucThoApi.listAdminR2Objects(adminToken);
      setR2BucketData(data);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể kết nối danh sách ảnh Cloudflare R2.');
    } finally {
      setR2Loading(false);
    }
  }, [adminToken, onNotify]);

  const handleSyncBundledToR2 = async () => {
    setR2Syncing(true);
    setR2SyncProgress('Đang bắt đầu đồng bộ...');
    let offset = 0;
    let totalUploaded = 0;
    let totalSkipped = 0;
    try {
      while (true) {
        const step = await PhucThoApi.syncBundledMediaToR2(adminToken, offset, 20);
        totalUploaded += step.uploaded;
        totalSkipped += step.skipped;
        setR2SyncProgress(`Đã xử lý ${Math.min(step.next_offset, step.total)}/${step.total} ảnh...`);
        if (step.done || step.next_offset <= offset) break;
        offset = step.next_offset;
      }
      onNotify(`Đồng bộ R2 hoàn tất: tải mới ${totalUploaded} ảnh, giữ nguyên ${totalSkipped} ảnh.`);
      await loadR2Objects();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi đồng bộ ảnh lên Cloudflare R2.');
    } finally {
      setR2Syncing(false);
      setR2SyncProgress('');
    }
  };

  React.useEffect(() => {
    if (subTab === 'media' && !r2BucketData && !r2Loading) {
      loadR2Objects();
    }
  }, [subTab, r2BucketData, r2Loading, loadR2Objects]);

  React.useEffect(() => {
    if (activePage) {
      setSelectedPageSlug(activePage.handle);
      setPageTitle(activePage.title);
      setPageHtml(activePage.body_html);
    }
  }, [activePage?.handle]);

  React.useEffect(() => {
    if (settings?.hero_slides) setSlides(settings.hero_slides);
  }, [settings]);

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim()) return;
    setSavingArt(true);
    try {
      const payload: Partial<Article> = {
        title: artTitle.trim(),
        blog_handle: artCategory.trim() || 'cam-nang-thuc-duong',
        excerpt: artExcerpt.trim(),
        cover_image: artCover.trim(),
        body_html: artContent,
      };
      if (editingArticleId) {
        await PhucThoApi.updateAdminArticle(adminToken, editingArticleId, payload);
        onNotify('Đã cập nhật bài viết.');
      } else {
        await PhucThoApi.createAdminArticle(adminToken, payload);
        onNotify('Đã đăng bài viết mới.');
      }
      setEditingArticleId(null);
      setArtTitle('');
      setArtExcerpt('');
      setArtCover('');
      setArtContent('');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu bài viết.');
    } finally {
      setSavingArt(false);
    }
  };

  const handleDeleteArticle = async (id: number) => {
    try {
      await PhucThoApi.deleteAdminArticle(adminToken, id);
      onNotify('Đã xóa bài viết.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xóa bài viết.');
    }
  };

  const handleSavePage = async () => {
    if (!selectedPageSlug) return;
    try {
      await PhucThoApi.updateAdminPage(adminToken, selectedPageSlug, {
        title: pageTitle,
        content_html: pageHtml,
      });
      onNotify(`Đã lưu trang chính sách "${pageTitle}".`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu trang chính sách.');
    }
  };

  const handleUploadMediaSlot = async (slotKey: string, file: File) => {
    setUploadingKey(slotKey);
    try {
      const uploaded = await PhucThoApi.uploadAdminR2Image(adminToken, file, 'banners');
      await PhucThoApi.updateAdminMediaSlot(adminToken, slotKey, {
        r2_key: uploaded.r2_key,
        public_url: uploaded.url,
      });
      onNotify(`Đã cập nhật ảnh R2 cho vị trí ${slotKey}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi tải ảnh R2.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleUploadSlideImage = async (idx: number, file: File) => {
    setUploadingKey(`slide-${idx}`);
    try {
      const uploaded = await PhucThoApi.uploadAdminR2Image(adminToken, file, 'banners');
      setSlides((prev) =>
        prev.map((s, i) => (i === idx ? { ...s, image_url: uploaded.url } : s))
      );
      onNotify(`Đã tải ảnh Slide #${idx + 1} lên R2.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi tải ảnh Slide.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSaveHeroSlides = async () => {
    try {
      await PhucThoApi.updateAdminSettings(adminToken, { hero_slides: slides });
      onNotify('Đã lưu 3 banner Hero Carousel trang chủ.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu Hero Carousel.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('articles')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'articles' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Bài viết Blog ({articles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('pages')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'pages' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Trang chính sách ({pages.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('media')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'media' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Hero Banner &amp; Ảnh R2 ({mediaSlots.length})</span>
        </button>
      </div>

      {subTab === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSaveArticle} className="bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
            <h3 className="font-bold uppercase text-[#2D4A3E]">
              {editingArticleId ? `Sửa bài viết #${editingArticleId}` : 'Soạn bài viết mới'}
            </h3>
            <input
              type="text"
              required
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              placeholder="Tiêu đề bài viết *"
              className="w-full h-9 px-2.5 border border-[#D8D3C8]"
            />
            <input
              type="text"
              value={artCategory}
              onChange={(e) => setArtCategory(e.target.value)}
              placeholder="Chuyên mục"
              className="w-full h-9 px-2.5 border border-[#D8D3C8]"
            />
            <input
              type="text"
              value={artCover}
              onChange={(e) => setArtCover(e.target.value)}
              placeholder="URL ảnh bìa (/media/articles/...)"
              className="w-full h-9 px-2.5 border border-[#D8D3C8]"
            />
            <textarea
              rows={2}
              value={artExcerpt}
              onChange={(e) => setArtExcerpt(e.target.value)}
              placeholder="Đoạn tóm tắt ngắn..."
              className="w-full p-2.5 border border-[#D8D3C8]"
            />
            <textarea
              rows={6}
              value={artContent}
              onChange={(e) => setArtContent(e.target.value)}
              placeholder="Nội dung HTML bài viết..."
              className="w-full p-2.5 font-mono border border-[#D8D3C8]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingArt}
                className="flex-1 h-9 bg-[#2D4A3E] text-white font-bold cursor-pointer"
              >
                {savingArt ? 'Đang lưu...' : editingArticleId ? 'Cập nhật bài viết' : 'Đăng bài mới'}
              </button>
              {editingArticleId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingArticleId(null);
                    setArtTitle('');
                    setArtExcerpt('');
                    setArtCover('');
                    setArtContent('');
                  }}
                  className="px-3 h-9 border border-[#D8D3C8] cursor-pointer"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-2 bg-white border border-[#E5E2DC] divide-y divide-[#F0ECE4]">
            {articles.map((a) => (
              <div key={a.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-[#2C2A26]">{a.title}</p>
                  <p className="text-[11px] text-[#78716C] mt-0.5">
                    {a.blog_handle || 'cam-nang'} · /blogs/{a.handle}
                  </p>
                  <p className="text-[#57534E] mt-1 line-clamp-2">{a.excerpt}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingArticleId(a.id);
                      setArtTitle(a.title);
                      setArtCategory(a.blog_handle || 'cam-nang-thuc-duong');
                      setArtExcerpt(a.excerpt || '');
                      setArtCover(a.cover_image || '');
                      setArtContent(a.body_html || '');
                    }}
                    className="px-2.5 py-1 border border-[#D8D3C8] font-semibold cursor-pointer"
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteArticle(a.id)}
                    className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E2DC] divide-y divide-[#F0ECE4]">
            {pages.map((p) => (
              <button
                key={p.handle}
                type="button"
                onClick={() => {
                  setSelectedPageSlug(p.handle);
                  setPageTitle(p.title);
                  setPageHtml(p.body_html);
                }}
                className={`w-full text-left px-4 py-3 text-xs font-semibold cursor-pointer ${
                  selectedPageSlug === p.handle
                    ? 'bg-[#EAF3EE] text-[#2D4A3E] border-l-3 border-[#2D4A3E]'
                    : 'text-[#57534E] hover:bg-[#FAF7F2]'
                }`}
              >
                <p>{p.title}</p>
                <p className="text-[10px] font-mono text-[#78716C] mt-0.5">/pages/{p.handle}</p>
              </button>
            ))}
          </div>
          <div className="lg:col-span-3 bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Tiêu đề trang</label>
              <input
                type="text"
                value={pageTitle}
                onChange={(e) => setPageTitle(e.target.value)}
                className="w-full h-9 px-3 border border-[#D8D3C8]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Nội dung HTML</label>
              <textarea
                rows={12}
                value={pageHtml}
                onChange={(e) => setPageHtml(e.target.value)}
                className="w-full p-3 font-mono border border-[#D8D3C8]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSavePage}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2D4A3E] text-white font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu trang chính sách</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'media' && (
        <div className="space-y-5">
          {/* Hero 3 Slides */}
          <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase text-[#2D4A3E]">
                Hero Carousel Trang Chủ (3 Slide)
              </h3>
              <button
                type="button"
                onClick={handleSaveHeroSlides}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2D4A3E] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu 3 Slide</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {slides.map((s, idx) => (
                <div key={s.id || idx} className="border border-[#E5E2DC] p-3 bg-[#FAF7F2] space-y-2">
                  <img
                    src={s.image_url || '/media/defaults/product-placeholder.svg'}
                    alt={s.title}
                    className="w-full h-28 object-cover bg-white border border-[#E5E2DC]"
                  />
                  <input
                    type="text"
                    value={s.title}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                    placeholder="Tiêu đề slide"
                    className="w-full h-8 px-2 bg-white border border-[#D8D3C8]"
                  />
                  <input
                    type="text"
                    value={s.cta_link}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, cta_link: e.target.value } : x))
                      )
                    }
                    placeholder="Đường dẫn đích (/collections/...)"
                    className="w-full h-8 px-2 bg-white border border-[#D8D3C8] font-mono text-[11px]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] font-semibold cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-[#2D4A3E]" />
                    <span>
                      {uploadingKey === `slide-${idx}` ? 'Đang tải R2...' : 'Thay ảnh R2'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadSlideImage(idx, f);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* R2 Media Slots */}
          <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase text-[#2D4A3E]">
              Quản lý Slot Ảnh Trang Chủ (Cloudflare R2)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {mediaSlots.map((slot) => (
                <div key={slot.slot_key} className="border border-[#E5E2DC] p-3 flex gap-3 items-center">
                  <img
                    src={slot.public_url || '/media/defaults/product-placeholder.svg'}
                    alt={slot.title}
                    className="w-16 h-16 object-cover border border-[#E5E2DC] shrink-0 bg-[#FAF7F2]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-bold text-[#2C2A26] truncate">{slot.title}</p>
                    <p className="font-mono text-[10px] text-[#78716C] truncate">{slot.slot_key}</p>
                    <label className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FAF7F2] border border-[#D8D3C8] hover:border-[#2D4A3E] text-[11px] font-semibold cursor-pointer">
                      <ImagePlus className="w-3 h-3" />
                      <span>
                        {uploadingKey === slot.slot_key ? 'Đang tải...' : 'Đổi ảnh R2'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadMediaSlot(slot.slot_key, f);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Cloudflare R2 Bucket Explorer */}
          <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0ECE4] pb-2.5">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#2D4A3E]" />
                <h3 className="text-xs font-bold uppercase text-[#2D4A3E]">
                  Thư viện Ảnh Cloudflare R2 (Live Bucket Explorer)
                </h3>
                {r2BucketData && (
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                      r2BucketData.bucket_bound
                        ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    {r2BucketData.bucket_bound ? 'Đã kết nối R2' : 'Chế độ Local Preview'} ·{' '}
                    {r2BucketData.total_objects} tệp
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncBundledToR2}
                  disabled={r2Syncing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#FAF7F2] border border-[#2D4A3E] hover:bg-[#EAF3EE] text-xs font-semibold text-[#2D4A3E] cursor-pointer disabled:opacity-60"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>{r2Syncing ? r2SyncProgress || 'Đang đẩy lên R2...' : 'Đẩy 158 ảnh lên R2'}</span>
                </button>
                <button
                  type="button"
                  onClick={loadR2Objects}
                  disabled={r2Loading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${r2Loading ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-bold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{uploadingKey === 'r2-quick' ? 'Đang tải...' : 'Tải ảnh mới lên R2'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingKey('r2-quick');
                      try {
                        const up = await PhucThoApi.uploadAdminR2Image(adminToken, f, 'products');
                        onNotify(`Đã tải lên R2: ${up.url}`);
                        await loadR2Objects();
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Lỗi tải ảnh lên R2.');
                      } finally {
                        setUploadingKey(null);
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={r2Search}
                  onChange={(e) => setR2Search(e.target.value)}
                  placeholder="Tìm kiếm ảnh theo key (vd: products/gao-lut, homepage/hero)..."
                  className="w-full h-8 pl-8 pr-3 border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>
              {r2BucketData && (
                <p className="text-[11px] text-[#57534E]">
                  Bucket: <span className="font-mono font-semibold">{r2BucketData.bucket_name}</span>
                  {r2BucketData.bucket_bound && r2BucketData.total_objects === 0 && (
                    <span className="ml-2 text-[#C2410C] font-semibold">
                      (Bucket đang trống — kiểm tra Binding R2 hoặc tải ảnh lên)
                    </span>
                  )}
                </p>
              )}
            </div>

            {r2Loading && !r2BucketData ? (
              <p className="text-xs text-[#78716C] py-6 text-center">Đang tải danh sách ảnh trong Cloudflare R2...</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {(r2BucketData?.objects || [])
                  .filter((o) => {
                    const q = r2Search.trim().toLowerCase();
                    return !q || o.key.toLowerCase().includes(q);
                  })
                  .slice(0, 72)
                  .map((obj) => (
                    <div
                      key={obj.key}
                      className="border border-[#E5E2DC] bg-[#FAF7F2] p-2 flex flex-col justify-between gap-1.5"
                    >
                      <a
                        href={obj.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block relative group"
                        title={`Mở ảnh ${obj.key} ở tab mới`}
                      >
                        <img
                          src={obj.public_url}
                          alt={obj.key}
                          loading="lazy"
                          className="w-full h-24 object-cover bg-white border border-[#E5E2DC]"
                        />
                        <span className="absolute top-1 right-1 p-1 bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </a>
                      <p className="font-mono text-[10px] text-[#57534E] truncate" title={obj.key}>
                        {obj.key}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(obj.public_url).catch(() => null);
                          onNotify(`Đã sao chép đường dẫn: ${obj.public_url}`);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1 py-1 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] text-[10px] font-semibold text-[#2C2A26] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy URL</span>
                      </button>
                    </div>
                  ))}
                {r2BucketData && r2BucketData.objects.length === 0 && (
                  <p className="col-span-full text-xs text-[#78716C] py-6 text-center">
                    Chưa có tệp ảnh nào được liệt kê trong bucket R2.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MODULE 10: SETTINGS (STORE INFO, VIETQR BIDV, RBAC USERS, AUDIT LOGS, CF)
// ============================================================================

interface AdminSettingsTabProps {
  adminToken: string;
  currentAdmin: AdminUser;
  settings: StoreSettings | null;
  adminUsers: AdminUser[];
  auditLogs: AdminAuditLog[];
  cfBlueprint: {
    project_dir: string;
    d1: { binding: string; database_name: string; database_id: string; tables_count: number };
    kv: { binding: string; namespace_name: string; id: string };
    r2: { binding: string; bucket_name: string };
    live_sql_dump: string;
  } | null;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenSelfPasswordModal?: () => void;
}

const ROLE_OPTIONS: Array<{ value: AdminRole; label: string }> = [
  { value: 'owner', label: 'Chủ cửa hàng (Owner)' },
  { value: 'manager', label: 'Quản lý vận hành (Manager)' },
  { value: 'admin', label: 'Quản lý cửa hàng (Admin)' },
  { value: 'editor', label: 'Biên tập nội dung (Editor)' },
  { value: 'staff', label: 'Nhân viên xử lý đơn (Staff)' },
];

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  adminToken,
  currentAdmin,
  settings,
  adminUsers,
  auditLogs,
  cfBlueprint,
  onReload,
  onNotify,
  onOpenSelfPasswordModal,
}) => {
  const [subTab, setSubTab] = useState<'store' | 'bank' | 'users' | 'audit' | 'cloudflare'>('store');
  const [resetPasswordTarget, setResetPasswordTarget] = useState<AdminUser | null>(null);
  const isPrivileged = isFullPrivilegedRole(currentAdmin.role);

  // Store & Bank config local state
  const [brandName, setBrandName] = useState(settings?.brand_name || 'Thực Dưỡng Hiện Đại Phúc Thọ');
  const [legalEntity, setLegalEntity] = useState(
    settings?.legal_entity || 'Hộ Kinh Doanh Cửa Hàng Phúc Thọ'
  );
  const [license, setLicense] = useState(settings?.business_license || '089185004882');
  const [topbarText, setTopbarText] = useState(settings?.topbar_text || '');
  const [hotlines, setHotlines] = useState(settings?.hotlines || '0767.518.592 - 0858.816.070');
  const [address, setAddress] = useState(settings?.address || '');
  const [email, setEmail] = useState(settings?.email || '');
  const [freeship, setFreeship] = useState(String(settings?.freeship_threshold ?? 500000));
  const [deliveryEstimateText, setDeliveryEstimateText] = useState(
    settings?.delivery_estimate_text || ''
  );
  const [copyright, setCopyright] = useState(
    settings?.copyright_text || 'Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.'
  );

  // BIDV VietQR
  const [bankBin, setBankBin] = useState(settings?.bank_config?.bank_bin || DEFAULT_BANK_CONFIG.bank_bin);
  const [bankShort, setBankShort] = useState(
    settings?.bank_config?.bank_id || DEFAULT_BANK_CONFIG.bank_id
  );
  const [bankName, setBankName] = useState(
    settings?.bank_config?.bank_name || DEFAULT_BANK_CONFIG.bank_name
  );
  const [accountNumber, setAccountNumber] = useState(
    settings?.bank_config?.account_no || DEFAULT_BANK_CONFIG.account_no
  );
  const [accountHolder, setAccountHolder] = useState(
    settings?.bank_config?.account_name || DEFAULT_BANK_CONFIG.account_name
  );
  // Measurement & Pixel IDs (GA4 / Meta / TikTok / Clarity)
  const [ga4Id, setGa4Id] = useState(settings?.tracking?.ga4_id || '');
  const [metaPixelId, setMetaPixelId] = useState(settings?.tracking?.meta_pixel_id || '');
  const [tiktokPixelId, setTiktokPixelId] = useState(settings?.tracking?.tiktok_pixel_id || '');
  const [clarityId, setClarityId] = useState(settings?.tracking?.clarity_id || '');
  const [cartRewards, setCartRewards] = useState<CartReward[]>(
    settings?.cart_rewards && settings.cart_rewards.length > 0
      ? settings.cart_rewards
      : DEFAULT_CART_REWARDS
  );
  const [savingSettings, setSavingSettings] = useState(false);

  React.useEffect(() => {
    if (!settings) return;
    setGa4Id(settings.tracking?.ga4_id || '');
    setMetaPixelId(settings.tracking?.meta_pixel_id || '');
    setTiktokPixelId(settings.tracking?.tiktok_pixel_id || '');
    setClarityId(settings.tracking?.clarity_id || '');
    setDeliveryEstimateText(settings.delivery_estimate_text || '');
    if (settings.cart_rewards && settings.cart_rewards.length > 0) {
      setCartRewards(settings.cart_rewards);
    }
  }, [settings]);

  // New Admin User form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('staff');

  const previewQr = buildVietQrInfo({
    orderCode: 'PT2026PREVIEW',
    customerPhone: '0767518592',
    amount: 500000,
    bankConfig: {
      bank_id: bankShort,
      bank_bin: bankBin,
      bank_name: bankName,
      account_no: accountNumber,
      account_name: accountHolder,
    },
    qrSvgDataUri: '/media/defaults/product-placeholder.svg',
  });

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await PhucThoApi.updateAdminSettings(adminToken, {
        brand_name: brandName,
        legal_entity: legalEntity,
        business_license: license,
        topbar_text: topbarText,
        hotlines,
        address,
        email,
        copyright_text: copyright,
        freeship_threshold: Number(freeship) || 500000,
        delivery_estimate_text: deliveryEstimateText.trim().slice(0, 120),
        bank_config: {
          bank_id: bankShort,
          bank_bin: bankBin,
          bank_name: bankName,
          account_no: accountNumber,
          account_name: accountHolder,
        },
        tracking: {
          ga4_id: ga4Id.trim() || undefined,
          meta_pixel_id: metaPixelId.trim() || undefined,
          tiktok_pixel_id: tiktokPixelId.trim() || undefined,
          clarity_id: clarityId.trim() || undefined,
        },
        cart_rewards: cartRewards,
      });
      onNotify('Đã lưu cấu hình cửa hàng, thang quà tặng, đo lường & tài khoản BIDV VietQR.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu cấu hình.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await PhucThoApi.createAdminUser(adminToken, {
        full_name: newName,
        email: newEmail,
        phone: newPhone || undefined,
        password: newPassword,
        role: newRole,
      });
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      onNotify(`Đã tạo tài khoản quản trị ${newEmail}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi tạo tài khoản quản trị.');
    }
  };

  const handleChangeUserRole = async (u: AdminUser, role: AdminRole) => {
    try {
      await PhucThoApi.updateAdminUser(adminToken, u.id, { role });
      onNotify(`Đã đổi vai trò của ${u.full_name} thành ${role}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật vai trò.');
    }
  };

  const handleToggleUserActive = async (u: AdminUser) => {
    try {
      await PhucThoApi.updateAdminUser(adminToken, u.id, { is_active: u.is_active !== 1 });
      onNotify(`Đã ${u.is_active === 1 ? 'khóa' : 'mở khóa'} tài khoản ${u.full_name}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái tài khoản.');
    }
  };

  const handleDeleteUser = async (u: AdminUser) => {
    try {
      await PhucThoApi.deleteAdminUser(adminToken, u.id);
      onNotify(`Đã xóa tài khoản ${u.email}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xóa tài khoản.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('store')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'store' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Thông tin cửa hàng &amp; Freeship</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bank')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'bank' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Ngân hàng BIDV &amp; VietQR</span>
        </button>
        {isPrivileged && (
          <>
            <button
              type="button"
              onClick={() => setSubTab('users')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                subTab === 'users' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
              }`}
            >
              <UserCog className="w-3.5 h-3.5" />
              <span>Phân quyền nhân sự ({adminUsers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('audit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                subTab === 'audit' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Nhật ký thao tác ({auditLogs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('cloudflare')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                subTab === 'cloudflare' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Hạ tầng Cloudflare (D1/KV/R2)</span>
            </button>
          </>
        )}
      </div>

      {subTab === 'store' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-[#E5E2DC] p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Tên thương hiệu</label>
              <input type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Pháp nhân kinh doanh</label>
              <input type="text" value={legalEntity} onChange={(e) => setLegalEntity(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Số GPKD</label>
              <input type="text" value={license} onChange={(e) => setLicense(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Ngưỡng Freeship toàn quốc (₫)</label>
              <input type="number" value={freeship} onChange={(e) => setFreeship(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Hotline / Zalo tư vấn</label>
              <input type="text" value={hotlines} onChange={(e) => setHotlines(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block font-semibold text-[#57534E] mb-1">Email chăm sóc khách hàng</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#57534E] mb-1">Địa chỉ cửa hàng</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#57534E] mb-1">Thanh thông báo đầu trang (Topbar)</label>
              <input type="text" value={topbarText} onChange={(e) => setTopbarText(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#57534E] mb-1">
                Thời gian giao hàng dự kiến (hiển thị trên trang sản phẩm &amp; trang cảm ơn, tối đa 120 ký tự)
              </label>
              <input
                type="text"
                maxLength={120}
                value={deliveryEstimateText}
                onChange={(e) => setDeliveryEstimateText(e.target.value)}
                placeholder="TP.HCM 1–2 ngày · Tỉnh khác 2–4 ngày"
                className="w-full h-9 px-3 border border-[#D8D3C8]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#57534E] mb-1">Dòng bản quyền chân trang (Footer Copyright)</label>
              <input type="text" value={copyright} onChange={(e) => setCopyright(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
            </div>
          </div>

          <div className="border-t border-[#E5E2DC] pt-4 space-y-3">
            <div>
              <h4 className="font-bold uppercase text-[#2D4A3E]">
                Đo lường &amp; Pixel (GA4 · Meta · TikTok · Clarity)
              </h4>
              <p className="text-[11px] text-[#78716C] mt-0.5">
                Chỉ tải script sau khi khách bấm Đồng ý cookie. Để trống nếu không sử dụng nền tảng tương ứng.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">
                  GA4 Measurement ID (VD: G-ABC123XYZ0)
                </label>
                <input
                  type="text"
                  value={ga4Id}
                  onChange={(e) => setGa4Id(e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full h-9 px-3 font-mono border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">
                  Meta Pixel ID (10–20 chữ số)
                </label>
                <input
                  type="text"
                  value={metaPixelId}
                  onChange={(e) => setMetaPixelId(e.target.value)}
                  placeholder="123456789012345"
                  className="w-full h-9 px-3 font-mono border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">
                  TikTok Pixel ID (10–30 ký tự chữ hoa/số)
                </label>
                <input
                  type="text"
                  value={tiktokPixelId}
                  onChange={(e) => setTiktokPixelId(e.target.value)}
                  placeholder="C1234567890ABCDEF"
                  className="w-full h-9 px-3 font-mono border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">
                  Microsoft Clarity Project ID (8–20 ký tự thường/số)
                </label>
                <input
                  type="text"
                  value={clarityId}
                  onChange={(e) => setClarityId(e.target.value)}
                  placeholder="abcd1234ef"
                  className="w-full h-9 px-3 font-mono border border-[#D8D3C8]"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#E5E2DC] pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold uppercase text-[#2D4A3E]">
                  Thang Quà Tặng &amp; Freeship (Cart Rewards)
                </h4>
                <p className="text-[11px] text-[#78716C] mt-0.5">
                  Tự động hiển thị thanh tiến độ trên Giỏ hàng và lưu snapshot ưu đãi vào đơn hàng khi khách đặt.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCartRewards((prev) => [
                    ...prev,
                    {
                      id: `tier-${Date.now()}`,
                      threshold: 700000,
                      type: 'gift',
                      label: 'Quà tặng mới',
                      gift_value: 45000,
                      is_active: true,
                    },
                  ])
                }
                disabled={cartRewards.length >= 10}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FAF7F2] border border-[#2D4A3E] text-[#2D4A3E] font-bold hover:bg-[#EAF3EE] cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm mốc ưu đãi</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {cartRewards.map((tier, idx) => (
                <div
                  key={tier.id}
                  className="border border-[#E5E2DC] bg-[#FAF7F2] p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
                >
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-[#57534E] mb-1">Mốc tiền (₫)</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={tier.threshold}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setCartRewards((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, threshold: val } : item))
                        );
                      }}
                      className="w-full h-8 px-2 bg-white border border-[#D8D3C8] tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-[#57534E] mb-1">Loại ưu đãi</label>
                    <select
                      value={tier.type}
                      onChange={(e) => {
                        const nextType = e.target.value as CartReward['type'];
                        setCartRewards((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  type: nextType,
                                  discount_amount:
                                    nextType === 'discount_amount'
                                      ? item.discount_amount || 30000
                                      : item.discount_amount,
                                }
                              : item
                          )
                        );
                      }}
                      className="w-full h-8 px-2 bg-white border border-[#D8D3C8]"
                    >
                      <option value="gift">Quà tặng kèm</option>
                      <option value="freeship">Miễn phí ship</option>
                      <option value="discount_amount">Giảm tiền (₫)</option>
                    </select>
                  </div>
                  <div className="md:col-span-4">
                    <label className="block font-semibold text-[#57534E] mb-1">Nhãn hiển thị</label>
                    <input
                      type="text"
                      value={tier.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCartRewards((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                        );
                      }}
                      placeholder="VD: Tặng Trà Lá Sen (20 gói)"
                      className="w-full h-8 px-2 bg-white border border-[#D8D3C8]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    {tier.type === 'discount_amount' ? (
                      <>
                        <label className="block font-semibold text-[#57534E] mb-1">Số tiền giảm (₫)</label>
                        <input
                          type="number"
                          min={1000}
                          step={5000}
                          value={tier.discount_amount || 0}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setCartRewards((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, discount_amount: val } : item
                              )
                            );
                          }}
                          className="w-full h-8 px-2 bg-white border border-[#D8D3C8] tabular-nums"
                        />
                      </>
                    ) : tier.type === 'gift' ? (
                      <>
                        <label className="block font-semibold text-[#57534E] mb-1">Giá trị quà (₫)</label>
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={tier.gift_value || 0}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setCartRewards((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, gift_value: val } : item))
                            );
                          }}
                          className="w-full h-8 px-2 bg-white border border-[#D8D3C8] tabular-nums"
                        />
                      </>
                    ) : (
                      <div className="h-8 flex items-center text-[11px] text-[#57534E]">
                        Tự động 0₫ phí ship
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2 flex items-center justify-end gap-2 h-8">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2D4A3E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tier.is_active}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setCartRewards((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, is_active: checked } : item))
                          );
                        }}
                        className="accent-[#2D4A3E]"
                      />
                      <span>Bật</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCartRewards((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Xóa mốc ${tier.label}`}
                      className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingSettings} className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2D4A3E] text-white font-bold cursor-pointer">
              <Save className="w-3.5 h-3.5" />
              <span>{savingSettings ? 'Đang lưu...' : 'Lưu cấu hình cửa hàng'}</span>
            </button>
          </div>
        </form>
      )}

      {subTab === 'bank' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSaveSettings} className="lg:col-span-2 bg-white border border-[#E5E2DC] p-5 space-y-3 text-xs">
            <h3 className="font-bold uppercase text-[#2D4A3E]">
              Cấu hình tài khoản nhận chuyển khoản chuẩn Napas VietQR
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Mã BIN Ngân hàng (BIDV: 970418)</label>
                <input type="text" value={bankBin} onChange={(e) => setBankBin(e.target.value)} className="w-full h-9 px-3 font-mono border border-[#D8D3C8]" />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Tên viết tắt ngân hàng</label>
                <input type="text" value={bankShort} onChange={(e) => setBankShort(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#57534E] mb-1">Tên đầy đủ ngân hàng</label>
                <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full h-9 px-3 border border-[#D8D3C8]" />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Số tài khoản nhận tiền</label>
                <input type="text" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="w-full h-9 px-3 font-mono font-bold border border-[#D8D3C8]" />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Tên chủ tài khoản (Không dấu)</label>
                <input type="text" value={accountHolder} onChange={(e) => setAccountHolder(e.target.value)} className="w-full h-9 px-3 uppercase border border-[#D8D3C8]" />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={savingSettings} className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2D4A3E] text-white font-bold cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>Lưu cấu hình VietQR</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#E5E2DC] p-5 text-center space-y-2">
            <p className="text-xs font-bold uppercase text-[#2D4A3E]">Xem trước mã VietQR thực tế</p>
            <img
              src={previewQr.qr_image_url}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = previewQr.qr_svg_data_uri;
              }}
              alt="VietQR Preview"
              className="w-48 h-48 mx-auto object-contain border border-[#E5E2DC] bg-white p-1"
            />
            <p className="text-xs font-bold text-[#2C2A26]">{previewQr.bank_id} · {previewQr.account_no}</p>
            <p className="text-[11px] text-[#57534E]">{previewQr.account_name}</p>
          </div>
        </div>
      )}

      {subTab === 'users' && isPrivileged && (
        <div className="space-y-4">
          <form onSubmit={handleCreateAdminUser} className="bg-white border border-[#E5E2DC] p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs items-end">
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">Họ tên *</label>
              <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full h-9 px-2.5 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">Email *</label>
              <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full h-9 px-2.5 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">SĐT</label>
              <input type="text" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full h-9 px-2.5 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">Mật khẩu (≥8 ký tự) *</label>
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full h-9 px-2.5 border border-[#D8D3C8]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">Vai trò RBAC</label>
              <select value={newRole} onChange={(e) => setNewRole(e.target.value as AdminRole)} className="w-full h-9 px-2 border border-[#D8D3C8] bg-white">
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="h-9 bg-[#2D4A3E] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>Thêm</span>
            </button>
          </form>

          <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                  <th className="py-2.5 px-4 font-bold">Nhân sự</th>
                  <th className="py-2.5 px-3 font-bold">Email / SĐT</th>
                  <th className="py-2.5 px-3 font-bold">Vai trò RBAC</th>
                  <th className="py-2.5 px-3 font-bold">Trạng thái</th>
                  <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {adminUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-4 font-semibold text-[#2C2A26]">{u.full_name}</td>
                    <td className="py-2.5 px-3 text-[#57534E]">
                      {u.email} {u.phone ? `· ${u.phone}` : ''}
                    </td>
                    <td className="py-2.5 px-3">
                      {u.role === 'superadmin' ? (
                        <span className="px-2 py-0.5 bg-[#FEF3C7] text-[#92400E] font-bold text-[10px] uppercase">
                          SuperAdmin
                        </span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeUserRole(u, e.target.value as AdminRole)}
                          className="h-7 px-2 border border-[#D8D3C8] bg-white text-[11px]"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={u.is_active === 1 ? 'text-[#2D4A3E] font-semibold' : 'text-[#991B1B]'}>
                        {u.is_active === 1 ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {u.id === currentAdmin.id ? (
                          <button
                            type="button"
                            onClick={() => onOpenSelfPasswordModal?.()}
                            className="inline-flex items-center gap-1 px-2 py-1 border border-[#1E4D3B]/40 bg-[#EAF3EE] text-[#1E4D3B] hover:bg-[#DCECE3] text-[11px] font-semibold cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Đổi mật khẩu</span>
                          </button>
                        ) : (
                          canAdminResetTargetPassword(currentAdmin.role, u.role) && (
                            <button
                              type="button"
                              onClick={() => setResetPasswordTarget(u)}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-[#D8D3C8] hover:border-[#1E4D3B] text-[#2C2A26] text-[11px] font-semibold cursor-pointer"
                            >
                              <KeyRound className="w-3 h-3 text-[#1E4D3B]" />
                              <span>Đổi mật khẩu</span>
                            </button>
                          )
                        )}
                        {u.role !== 'superadmin' && u.id !== currentAdmin.id && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u)}
                              className="px-2 py-1 border border-[#D8D3C8] text-[11px] font-semibold cursor-pointer"
                            >
                              {u.is_active === 1 ? 'Khóa' : 'Mở khóa'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'audit' && isPrivileged && (
        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Thời gian</th>
                <th className="py-2.5 px-3 font-bold">Người thao tác</th>
                <th className="py-2.5 px-3 font-bold">Hành động</th>
                <th className="py-2.5 px-3 font-bold">Đối tượng</th>
                <th className="py-2.5 px-4 font-bold">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 text-[11px] text-[#78716C] whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('vi-VN')}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#2C2A26]">{log.admin_name}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#2D4A3E]">{log.action}</td>
                  <td className="py-2.5 px-3 text-[#57534E]">
                    {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                  </td>
                  <td className="py-2.5 px-4 text-[#2C2A26]">{log.payload_summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'cloudflare' && isPrivileged && cfBlueprint && (
        <div className="bg-white border border-[#E5E2DC] p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 bg-[#FAF7F2] border border-[#E5E2DC]">
              <p className="font-bold text-[#2D4A3E]">Cloudflare D1 Database</p>
              <p className="font-mono mt-1">{cfBlueprint.d1.database_name}</p>
              <p className="text-[11px] text-[#6B665F] mt-0.5">
                {cfBlueprint.d1.tables_count} bảng · ID: {cfBlueprint.d1.database_id}
              </p>
            </div>
            <div className="p-3.5 bg-[#FAF7F2] border border-[#E5E2DC]">
              <p className="font-bold text-[#2D4A3E]">Cloudflare KV Cache</p>
              <p className="font-mono mt-1">{cfBlueprint.kv.namespace_name}</p>
              <p className="text-[11px] text-[#6B665F] mt-0.5">ID: {cfBlueprint.kv.id}</p>
            </div>
            <div className="p-3.5 bg-[#FAF7F2] border border-[#E5E2DC]">
              <p className="font-bold text-[#2D4A3E]">Cloudflare R2 Storage</p>
              <p className="font-mono mt-1">{cfBlueprint.r2.bucket_name}</p>
              <p className="text-[11px] text-[#6B665F] mt-0.5">Binding: {cfBlueprint.r2.binding}</p>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="font-bold text-[#2C2A26]">SQL Blueprint Dump</p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(cfBlueprint.live_sql_dump).catch(() => null);
                  onNotify('Đã sao chép SQL dump.');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] font-semibold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Sao chép SQL</span>
              </button>
            </div>
            <pre className="p-3 bg-[#1C1917] text-[#E7E5E4] text-[11px] overflow-x-auto max-h-64">
              {cfBlueprint.live_sql_dump}
            </pre>
          </div>
        </div>
      )}

      {resetPasswordTarget && (
        <ChangePasswordModal
          open={Boolean(resetPasswordTarget)}
          mode="admin-reset"
          adminToken={adminToken}
          targetUser={resetPasswordTarget}
          onClose={() => setResetPasswordTarget(null)}
          onSuccess={async (msg) => {
            onNotify(msg);
            await onReload();
          }}
        />
      )}
    </div>
  );
};

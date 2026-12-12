import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Star,
  CheckCircle2,
  MapPin,
  MessageSquarePlus,
  X,
  Send,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { CartItem, Product, ProductReview } from '../types/commerce';
import { formatProductTitle } from '../utils/commerceRules';
import { PhucThoApi, type StorefrontReviewsResponse } from '../services/api';

interface CustomerReviewsSectionProps {
  allProducts: Product[];
  cartItems?: CartItem[];
  onNavigate: (path: string) => void;
}

const SOURCE_LABELS: Record<string, string> = {
  zalo: 'Từ Zalo',
  facebook: 'Từ Facebook',
  shopee: 'Từ Shopee',
  tiktok: 'Từ TikTok',
  lazada: 'Từ Lazada',
  google: 'Từ Google',
};

function renderStars(rating: number, sizeClass = 'w-4 h-4') {
  const clamped = Math.max(1, Math.min(5, Math.round(rating || 5)));
  return (
    <span className="inline-flex items-center gap-0.5 text-[#C89B3C]" aria-label={`${clamped} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${sizeClass} ${
            i <= clamped ? 'fill-[#C89B3C] text-[#C89B3C]' : 'text-[#D8D3C8]'
          }`}
        />
      ))}
    </span>
  );
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  allProducts,
  onNavigate,
}) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [summary, setSummary] = useState<StorefrontReviewsResponse['summary']>({
    count: 0,
    average: 0,
    verified_count: 0,
  });
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string>('all');
  const [selectedRating, setSelectedRating] = useState<number>(0);

  // Submission modal
  const [modalOpen, setModalOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorLocation, setAuthorLocation] = useState('');
  const [formProductId, setFormProductId] = useState<number>(0);
  const [formRating, setFormRating] = useState<number>(5);
  const [formContent, setFormContent] = useState('');
  const [formOrderCode, setFormOrderCode] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);

  const fetchReviews = useCallback(
    async (nextPage: number, append: boolean, prodFilter: string) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const scope =
          prodFilter === 'all' ? 'all' : prodFilter === '0' ? 'store' : 'product';
        const res = await PhucThoApi.getStorefrontReviews({
          scope,
          product_id: scope === 'product' ? Number(prodFilter) : undefined,
          page: nextPage,
          limit: 12,
        });
        setSummary(res.summary);
        setPage(res.page);
        setHasMore(res.has_more);
        setReviews((prev) => (append ? [...prev, ...res.reviews] : res.reviews));
      } catch {
        if (!append) {
          setReviews([]);
          setSummary({ count: 0, average: 0, verified_count: 0 });
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchReviews(1, false, selectedProductId);
  }, [fetchReviews, selectedProductId]);

  const displayedReviews = useMemo(() => {
    if (selectedRating === 0) return reviews;
    return reviews.filter((r) => Math.round(r.rating) === selectedRating);
  }, [reviews, selectedRating]);

  const productById = useMemo(() => {
    const map = new Map<number, Product>();
    for (const p of allProducts) map.set(p.id, p);
    return map;
  }, [allProducts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const trimmedName = authorName.trim();
    const trimmedContent = formContent.trim();
    if (!trimmedName) {
      setSubmitError('Vui lòng nhập họ tên của bạn.');
      return;
    }
    if (trimmedContent.length < 15) {
      setSubmitError('Nội dung cảm nhận vui lòng có tối thiểu 15 ký tự để hữu ích cho người đọc.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await PhucThoApi.submitProductReview({
        product_id: formProductId,
        author_name: trimmedName,
        author_phone: formPhone.trim() || undefined,
        author_location: authorLocation.trim() || undefined,
        order_code: formOrderCode.trim() || undefined,
        rating: formRating,
        content: trimmedContent,
        review_type: 'REVIEW',
      });
      setSubmitNotice(
        res.message ||
          'Cảm ơn Quý khách! Đánh giá đã được ghi nhận và sẽ hiển thị sau khi Phúc Thọ kiểm duyệt.'
      );
      setAuthorName('');
      setAuthorLocation('');
      setFormProductId(0);
      setFormRating(5);
      setFormContent('');
      setFormOrderCode('');
      setFormPhone('');
      setModalOpen(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Không thể gửi đánh giá lúc này. Vui lòng thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isCompactLowCount = summary.count < 5;

  return (
    <section
      id="khach-hang-danh-gia"
      aria-label="Đánh giá từ khách hàng Thực Dưỡng Phúc Thọ"
      className={`${isCompactLowCount ? 'py-6 sm:py-9' : 'py-10 sm:py-14'} bg-[#FAF8F4] border-y border-[#E7E1D5]`}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-4 sm:space-y-6">
        {/* Compact invitation block (<= 280px) when < 5 reviews and empty */}
        {!loading && isCompactLowCount && displayedReviews.length === 0 ? (
          <div className="bg-white border border-[#E7E1D5] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 max-h-[280px] overflow-hidden">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B8863B]">
                Cảm Nhận Khách Hàng Thật
              </p>
              <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[#1E4D3B] leading-snug">
                Đánh Giá Từ Khách Hàng Phúc Thọ
              </h2>
              <p className="text-[13.5px] text-[#57534E] leading-snug line-clamp-2 max-w-2xl">
                Phúc Thọ chỉ đăng phản hồi thật đã kiểm duyệt. Hãy là khách hàng đầu tiên chia sẻ trải nghiệm gạo lứt, gia vị và thức uống dưỡng sinh.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmitError(null);
                setModalOpen(true);
              }}
              className="tap-44 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1E4D3B] hover:bg-[#163B2D] text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4 shrink-0" />
              <span>Viết cảm nhận của bạn</span>
            </button>
          </div>
        ) : (
          <>
            {/* Header & Honest Rating Summary */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 border-b border-[#E7E1D5] pb-4 sm:pb-5">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B8863B]">
                  Cảm Nhận Khách Hàng Thật
                </p>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1E4D3B]">
                  Đánh Giá Từ Khách Hàng Phúc Thọ
                </h2>
                {summary.count >= 5 ? (
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-[#4B5563]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1E4D3B]">
                      {renderStars(summary.average)}
                      <span className="tabular-nums">{summary.average.toFixed(1)}/5</span>
                    </span>
                    <span>·</span>
                    <span>{summary.count} đánh giá đã kiểm duyệt</span>
                    {summary.verified_count > 0 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[#1E4D3B] font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{summary.verified_count} đã xác thực đơn hàng</span>
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-[13.5px] text-[#57534E] line-clamp-2">
                    Mọi đánh giá đều được kiểm duyệt minh bạch theo đơn hàng thực tế.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSubmitError(null);
                  setModalOpen(true);
                }}
                className="tap-44 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1E4D3B] hover:bg-[#163B2D] text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Viết cảm nhận của bạn</span>
              </button>
            </div>
          </>
        )}

        {/* Moderation confirmation banner */}
        {submitNotice && (
          <div
            role="status"
            className="p-4 bg-[#EAF3EE] border border-[#1E4D3B]/30 text-sm text-[#1E4D3B] flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">{submitNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setSubmitNotice(null)}
              aria-label="Đóng thông báo"
              className="p-1 text-[#1E4D3B] hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filters (Product & Rating — shown when >= 5 reviews) */}
        {summary.count >= 5 && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <select
              aria-label="Lọc theo sản phẩm"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="min-h-[44px] px-3 bg-white border border-[#D8D3C8] text-[#2C2A26] focus:outline-none focus:border-[#1E4D3B]"
            >
              <option value="all">Tất cả đánh giá</option>
              <option value="0">Cửa hàng Thực Dưỡng Phúc Thọ</option>
              {allProducts.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {formatProductTitle(p.title)}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              {[0, 5, 4, 3].map((stars) => (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setSelectedRating(stars)}
                  className={`min-h-[44px] px-3.5 text-xs font-bold border transition-colors cursor-pointer ${
                    selectedRating === stars
                      ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                      : 'bg-white text-[#57534E] border-[#D8D3C8] hover:border-[#1E4D3B]'
                  }`}
                >
                  {stars === 0 ? 'Tất cả sao' : `${stars} sao`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="bg-white border border-[#E7E1D5] p-5 space-y-2.5 animate-pulse">
            <div className="h-4 w-32 bg-[#EEEAE1]" />
            <div className="h-10 w-full bg-[#F5F2EB]" />
          </div>
        )}

        {/* Filtered Empty State (when >= 5 reviews exist, just none match filter) */}
        {!loading && !isCompactLowCount && displayedReviews.length === 0 && (
          <div className="bg-white border border-[#E7E1D5] p-6 text-center space-y-3">
            <Store className="w-8 h-8 text-[#1E4D3B] mx-auto opacity-80" />
            <h3 className="font-serif-display text-lg font-bold text-[#1E4D3B]">
              Không có đánh giá nào khớp bộ lọc bạn chọn
            </h3>
            <button
              type="button"
              onClick={() => {
                setSelectedProductId('all');
                setSelectedRating(0);
              }}
              className="tap-44 inline-flex items-center gap-2 px-5 py-2.5 bg-[#1E4D3B] hover:bg-[#163B2D] text-white text-sm font-bold cursor-pointer"
            >
              <span>Xem tất cả đánh giá</span>
            </button>
          </div>
        )}

        {/* Real D1 Reviews Grid */}
        {!loading && displayedReviews.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedReviews.map((rev) => {
                const linkedProduct =
                  rev.product_id > 0 ? productById.get(rev.product_id) : undefined;
                const productTitle =
                  rev.product_title ||
                  (linkedProduct ? formatProductTitle(linkedProduct.title) : null);
                const productHandle = rev.product_handle || linkedProduct?.handle || null;
                const channelLabel =
                  rev.source && rev.source !== 'website'
                    ? SOURCE_LABELS[rev.source] || `Từ ${rev.source}`
                    : null;

                return (
                  <article
                    key={rev.id}
                    className="bg-white border border-[#E7E1D5] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {renderStars(rev.rating)}
                        <span className="text-xs text-[#78716C]">
                          {new Date(rev.created_at).toLocaleDateString('vi-VN')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {rev.is_verified_buyer === 1 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#EAF3EE] text-[#1E4D3B] text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đã mua hàng</span>
                          </span>
                        )}
                        {channelLabel && (
                          <span className="px-2 py-0.5 bg-[#F5F2EB] border border-[#E5DEC9] text-[#57534E] text-[11px] font-semibold">
                            {channelLabel}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-[#2C2A26] leading-relaxed">{rev.content}</p>

                      {rev.admin_reply && (
                        <div className="p-3 bg-[#FAF8F4] border-l-2 border-[#1E4D3B] text-xs space-y-1">
                          <p className="font-bold text-[#1E4D3B]">
                            Phản hồi từ Thực Dưỡng Phúc Thọ:
                          </p>
                          <p className="text-[#44403C] leading-relaxed">{rev.admin_reply}</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#F0ECE4] space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#1E4D3B] text-sm">{rev.author_name}</span>
                        {rev.author_location && (
                          <span className="inline-flex items-center gap-0.5 text-[#78716C]">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{rev.author_location}</span>
                          </span>
                        )}
                      </div>
                      {productTitle && productHandle ? (
                        <a
                          href={`/products/${productHandle}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/products/${productHandle}`);
                          }}
                          className="inline-block text-[#8F6322] hover:text-[#1E4D3B] font-semibold underline-offset-2 hover:underline"
                        >
                          {productTitle}
                        </a>
                      ) : (
                        <span className="text-[#78716C]">
                          {rev.product_id === 0 ? 'Đánh giá chung về cửa hàng' : productTitle || ''}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void fetchReviews(page + 1, true, selectedProductId)}
                  className="min-h-[44px] px-6 py-2.5 bg-white border border-[#1E4D3B] text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loadingMore ? 'Đang tải thêm...' : 'Xem thêm đánh giá'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Review Submission Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gửi đánh giá khách hàng"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-[#D8D3C8] w-full max-w-lg max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#1E4D3B] text-white flex items-center justify-between">
              <h3 className="font-serif-display text-lg font-bold">Chia Sẻ Cảm Nhận Của Bạn</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng cửa sổ"
                className="w-9 h-9 flex items-center justify-center text-white/85 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#2C2A26]">Mức độ hài lòng</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormRating(star)}
                      aria-label={`${star} sao`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= formRating
                            ? 'fill-[#C89B3C] text-[#C89B3C]'
                            : 'text-[#D8D3C8]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="VD: Chị Lan Anh"
                    className="w-full min-h-[44px] px-3 border border-[#D8D3C8] focus:outline-none focus:border-[#1E4D3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1">
                    Tỉnh / Thành phố (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={authorLocation}
                    onChange={(e) => setAuthorLocation(e.target.value)}
                    placeholder="VD: TP.HCM, Đà Nẵng..."
                    className="w-full min-h-[44px] px-3 border border-[#D8D3C8] focus:outline-none focus:border-[#1E4D3B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">
                  Sản phẩm đã dùng
                </label>
                <select
                  value={formProductId}
                  onChange={(e) => setFormProductId(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 bg-white border border-[#D8D3C8] focus:outline-none focus:border-[#1E4D3B]"
                >
                  <option value={0}>Cửa hàng Thực Dưỡng Phúc Thọ nói chung</option>
                  {allProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {formatProductTitle(p.title)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">
                  Nội dung cảm nhận (tối thiểu 15 ký tự) *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={15}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Chia sẻ hương vị, cách nấu hoặc trải nghiệm giao hàng thực tế của bạn..."
                  className="w-full p-3 border border-[#D8D3C8] focus:outline-none focus:border-[#1E4D3B]"
                />
              </div>

              <div className="p-3.5 bg-[#FAF8F4] border border-[#E7E1D5] space-y-2.5">
                <p className="text-xs font-bold text-[#1E4D3B]">
                  Xác thực &ldquo;Đã mua hàng&rdquo; (tùy chọn)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={formOrderCode}
                    onChange={(e) => setFormOrderCode(e.target.value)}
                    placeholder="Mã đơn hàng (VD: PT2026...)"
                    className="w-full min-h-[42px] px-3 bg-white border border-[#D8D3C8] text-xs focus:outline-none focus:border-[#1E4D3B]"
                  />
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="SĐT đặt hàng"
                    className="w-full min-h-[42px] px-3 bg-white border border-[#D8D3C8] text-xs focus:outline-none focus:border-[#1E4D3B]"
                  />
                </div>
                <p className="text-[11px] text-[#57534E] leading-relaxed">
                  Nhập mã đơn và số điện thoại đặt hàng để gắn nhãn &ldquo;Đã mua hàng&rdquo; — thông tin này được bảo mật hoàn toàn và không bao giờ hiển thị công khai.
                </p>
              </div>

              {submitError && (
                <p className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B] font-semibold">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] bg-[#1E4D3B] hover:bg-[#163B2D] disabled:opacity-50 text-white font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Đang gửi...' : 'Gửi đánh giá để kiểm duyệt'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
